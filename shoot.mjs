// Twin Lanterns — screenshot + play-test tool.
// Usage: node shoot.mjs <baseUrl> <outDir>
// Takes the four staged shots in shots.json at 1280x720 via CDP, then play-tests
// the real game with genuine mouse clicks (hit a difference, miss once, use a
// hint, clear the scene) and fails loudly on any console error.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const [base, outDir] = process.argv.slice(2);
const CANDIDATES = [
  process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',
  process.env.HOME + '/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
];
const CHROME = CANDIDATES.find((p) => existsSync(p));
if (!CHROME) { console.error('no chromium found'); process.exit(1); }
const PORT = 9357;
const chrome = spawn(CHROME, [
  '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      let res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
      if (!res.ok) res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`);
      const j = await res.json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('chrome devtools not up');
}

let msgId = 0;
const pending = new Map();
let ws;
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
  return r.result?.value;
}
async function shot(url, file) {
  await send('Page.navigate', { url });
  await sleep(1100);
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log('shot', file, Math.round(data.length * 0.75 / 1024) + 'KiB');
}
async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await sleep(70);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(160);
}
// click a logical stage point (560x420) on the left or right board, for real
async function clickStage(side, lx, ly) {
  const pt = await evalJs(`(() => { const c = document.getElementById('${side === 0 ? 'sceneL' : 'sceneR'}');
    const r = c.getBoundingClientRect();
    return { x: r.left + r.width * ${lx} / 560, y: r.top + r.height * ${ly} / 420 }; })()`);
  await clickAt(pt.x, pt.y);
}

let failed = false;
const check = (name, cond, extra = '') => {
  console.log((cond ? 'PASS' : 'FAIL'), name, extra);
  if (!cond) failed = true;
};

try {
  ws = new WebSocket(await wsUrl());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      if (m.error) p.reject(new Error(JSON.stringify(m.error))); else p.resolve(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push('exception: ' + JSON.stringify(m.params).slice(0, 300));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push('console: ' + JSON.stringify(m.params.args).slice(0, 300));
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      errors.push('log: ' + m.params.entry.text);
    }
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  mkdirSync(outDir, { recursive: true });
  const shots = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url), 'utf8'));
  for (const s of shots) await shot(`${base}/index.html${s.query}`, `${outDir}/${s.name}`);

  // ---- real play-test ----
  await send('Page.navigate', { url: `${base}/index.html` });
  await sleep(900);
  await evalJs('localStorage.clear(); window.__game.startLevel(0)');
  await sleep(400);
  let st = await evalJs('window.__game.state()');
  check('level starts', st.playing && st.cur === 0 && st.found.length === 0, JSON.stringify(st));

  const diffs = await evalJs('window.__game.LEVELS[0].diffs.map(d => ({x:d.x, y:d.y}))');
  await clickStage(0, diffs[0].x, diffs[0].y);           // real hit on left board
  st = await evalJs('window.__game.state()');
  check('click finds difference', st.found.length === 1 && st.score >= 100, JSON.stringify(st));

  await clickStage(1, 290, 380);                          // real miss on right board
  st = await evalJs('window.__game.state()');
  check('wrong click penalised', st.mistakes === 1 && st.combo === 0, JSON.stringify(st));

  await evalJs('window.__game.useHint()');
  st = await evalJs('window.__game.state()');
  check('hint consumed', st.hintsLeft === 2, JSON.stringify(st));

  for (let i = 1; i < diffs.length; i++) await clickStage(i % 2, diffs[i].x, diffs[i].y);
  await sleep(1100);
  st = await evalJs('window.__game.state()');
  const resultOpen = await evalJs("document.getElementById('resultOverlay').classList.contains('open')");
  check('scene cleared + result shown', st.found.length === diffs.length && !st.playing && resultOpen,
    JSON.stringify(st) + ' overlay=' + resultOpen);
  const saved = await evalJs("JSON.parse(localStorage.getItem('twin-lanterns-v1') || '{}')");
  check('progress saved + next unlocked', saved.unlocked >= 2 && !!saved.levels['tea-house'],
    JSON.stringify(saved).slice(0, 200));

  check('zero console errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.error('shoot failed:', e.message);
  failed = true;
} finally {
  chrome.kill();
}
process.exit(failed ? 1 : 0);
