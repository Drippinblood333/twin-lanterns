// Twin Lanterns — game logic: levels, timer, combo scoring, hints, magnifier,
// particles, stars, campaign report, localStorage progress, staged screenshots.
import { LEVELS, W, H } from './scenes.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const SCALE = 2; // canvas backing store is 1120x840 for a 560x420 stage
const SAVE_KEY = 'twin-lanterns-v1';

// ---------- persistent progress ----------
function loadSave() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; }
}
let save = loadSave();           // { levels: {id:{stars,best,time}}, unlocked: n }
save.levels = save.levels || {};
save.unlocked = Math.max(1, save.unlocked || 1);
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} }
const totalScore = () => LEVELS.reduce((s, l) => s + (save.levels[l.id]?.best || 0), 0);
const totalStars = () => LEVELS.reduce((s, l) => s + (save.levels[l.id]?.stars || 0), 0);

// ---------- state ----------
let cur = null;        // current level index
let found = new Set(); // diff indices found
let score = 0, combo = 0, bestCombo = 0, mistakes = 0;
let hintsLeft = 3, hintReadyAt = 0, hintsUsed = 0;
let timeLeft = 0, timerId = null, playing = false, paused = false;
let lensOn = false, hintPulse = null; // {diff, until}
let particles = [], rings = [], crosses = [];
let rafId = null, lastTickSec = -1;

const sceneL = $('sceneL'), sceneR = $('sceneR'), fxL = $('fxL'), fxR = $('fxR');

function paint(canvas, level, variant) {
  const g = canvas.getContext('2d');
  g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  g.clearRect(0, 0, W, H);
  level.draw(g, variant);
}

// ---------- cover ----------
function starRow(n, cls = 'stars') {
  return `<span class="${cls}">${'★'.repeat(n)}<span class="off">${'★'.repeat(3 - n)}</span></span>`;
}
function renderCover() {
  paint($('heroCanvas'), LEVELS[0], 0);
  $('totalPill').innerHTML = `Campaign score <b>${totalScore()}</b> · ★ ${totalStars()}/${LEVELS.length * 3}`;
  const nextIdx = LEVELS.findIndex((l, i) => i < save.unlocked && !save.levels[l.id]);
  const cont = nextIdx === -1 ? Math.min(save.unlocked, LEVELS.length) - 1 : nextIdx;
  $('continueBtn').textContent = totalStars() === LEVELS.length * 3
    ? '🏮 Perfect campaign — play again'
    : `▶ ${save.levels[LEVELS[cont].id] ? 'Replay' : 'Start'} — ${LEVELS[cont].name}`;
  $('continueBtn').onclick = () => { sfx.click(); startLevel(cont); };

  const grid = $('levelGrid');
  grid.innerHTML = '';
  LEVELS.forEach((level, i) => {
    const locked = i >= save.unlocked;
    const rec = save.levels[level.id];
    const card = document.createElement('button');
    card.className = 'level-card'; card.disabled = locked;
    card.setAttribute('role', 'listitem');
    card.innerHTML = `<canvas width="560" height="420"></canvas>
      <div class="lname">${level.name}</div>
      <div class="lmeta"><span>${level.diffs.length} differences · ${fmtTime(level.time)}</span>${starRow(rec?.stars || 0)}</div>
      <div class="lmeta"><span>${level.sub}</span><span>${rec ? 'Best ' + rec.best : ''}</span></div>
      ${locked ? '<div class="lock">🔒 Clear the previous scene</div>' : ''}`;
    const g = card.querySelector('canvas').getContext('2d');
    level.draw(g, 0);
    if (!locked) card.onclick = () => { sfx.click(); startLevel(i); };
    grid.appendChild(card);
  });
}
function fmtTime(s) { return `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, '0')}`; }

// ---------- play ----------
function startLevel(i) {
  cur = i; found = new Set(); score = 0; combo = 0; bestCombo = 0; mistakes = 0;
  hintsLeft = 3; hintsUsed = 0; hintReadyAt = 0; hintPulse = null;
  particles = []; rings = []; crosses = [];
  timeLeft = LEVELS[i].time; playing = true; paused = false; lastTickSec = -1;
  $('cover').style.display = 'none';
  $('play').style.display = 'block';
  $('resultOverlay').classList.remove('open');
  $('pauseOverlay').classList.remove('open');
  paint(sceneL, LEVELS[i], 0); paint(sceneR, LEVELS[i], 1);
  $('levelTitle').textContent = LEVELS[i].name;
  setStatus(`Find <b>${LEVELS[i].diffs.length} differences</b> — click either picture.`);
  buildDots(); updateHud();
  clearInterval(timerId);
  timerId = setInterval(tick, 100);
  cancelAnimationFrame(rafId); rafLoop();
  window.scrollTo({ top: 0 });
}
function buildDots() {
  $('foundDots').innerHTML = LEVELS[cur].diffs.map(() => '<div class="dot"></div>').join('');
}
function updateHud() {
  $('timeVal').textContent = fmtTime(Math.ceil(timeLeft));
  $('timeStat').classList.toggle('warn', timeLeft <= 30);
  $('scoreVal').textContent = score;
  $('comboVal').textContent = '×' + combo;
  $('foundVal').textContent = `${found.size} / ${LEVELS[cur].diffs.length}`;
  $('progressFill').style.width = (found.size / LEVELS[cur].diffs.length * 100) + '%';
  [...$('foundDots').children].forEach((d, i) => d.classList.toggle('found', found.has(i)));
  const cd = Math.ceil((hintReadyAt - performance.now()) / 1000);
  $('hintBtn').textContent = hintsLeft === 0 ? '💡 No hints left'
    : cd > 0 ? `💡 Hint in ${cd}s (${hintsLeft})` : `💡 Hint (${hintsLeft})`;
  $('hintBtn').disabled = hintsLeft === 0 || cd > 0 || !playing;
}
function setStatus(html) { $('statusLine').innerHTML = html; }

function tick() {
  if (!playing || paused) return;
  timeLeft -= 0.1;
  const sec = Math.ceil(timeLeft);
  if (sec <= 10 && sec !== lastTickSec && sec > 0) { lastTickSec = sec; sfx.tick(); }
  if (timeLeft <= 0) { timeLeft = 0; updateHud(); endLevel(false); return; }
  updateHud();
}

// ---------- clicking ----------
function stagePos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
}
function onBoardClick(side, ev) {
  if (!playing || paused) return;
  const { x, y } = stagePos(side === 0 ? sceneL : sceneR, ev);
  guess(x, y, side);
}
function guess(x, y, side = 0) {
  const diffs = LEVELS[cur].diffs;
  let hit = -1, best = 1e9;
  diffs.forEach((d, i) => {
    if (found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= Math.max(d.hit || d.r, 26) && dist < best) { best = dist; hit = i; }
  });
  if (hit >= 0) {
    found.add(hit); combo++; bestCombo = Math.max(bestCombo, combo);
    const pts = 100 + Math.min(50, (combo - 1) * 10);
    score += pts;
    const d = diffs[hit];
    rings.push({ x: d.x, y: d.y, r: d.r, t0: performance.now() });
    burst(d.x, d.y);
    sfx.found(combo - 1);
    setStatus(`<span class="good">✔ +${pts}</span> ${d.label}. ${diffs.length - found.size} to go.`);
    if (hintPulse && hintPulse.diff === hit) hintPulse = null;
    updateHud();
    if (found.size === diffs.length) endLevel(true);
    return true;
  }
  // already-found spot? be gentle
  const again = diffs.some((d, i) => found.has(i) && Math.hypot(x - d.x, y - d.y) <= Math.max(d.hit || d.r, 26));
  if (again) { setStatus('Already ringed — keep looking.'); return false; }
  mistakes++; combo = 0; score = Math.max(0, score - 25); timeLeft = Math.max(0, timeLeft - 5);
  crosses.push({ x, y, side, t0: performance.now() });
  const board = side === 0 ? $('boardL') : $('boardR');
  board.classList.remove('shake'); void board.offsetWidth; board.classList.add('shake');
  sfx.wrong();
  setStatus('<span class="bad">✘ Not a difference</span> — −25 pts, −5s. Combo reset.');
  updateHud();
  if (timeLeft <= 0) endLevel(false);
  return false;
}
sceneL.addEventListener('pointerdown', (e) => onBoardClick(0, e));
sceneR.addEventListener('pointerdown', (e) => onBoardClick(1, e));

// ---------- fx overlay ----------
function burst(x, y) {
  const cols = ['#e74c3c', '#f6d365', '#27ae60', '#4d96ff', '#e77fa2'];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0.7 + Math.random() * 0.5, t0: performance.now(), c: cols[i % 5], s: 2.5 + Math.random() * 3.5 });
  }
}
function drawFx(canvas, side, now) {
  const g = canvas.getContext('2d');
  g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  g.clearRect(0, 0, W, H);
  // found rings (both boards)
  for (const i of found) {
    const d = LEVELS[cur].diffs[i];
    g.beginPath(); g.arc(d.x, d.y, Math.max(d.r, 24), 0, 7);
    g.strokeStyle = '#c0392b'; g.lineWidth = 4; g.stroke();
    g.beginPath(); g.arc(d.x, d.y, Math.max(d.r, 24) + 4, 0, 7);
    g.strokeStyle = 'rgba(255,248,234,.85)'; g.lineWidth = 2; g.stroke();
    // tick badge
    circ2(g, d.x + Math.max(d.r, 24) * 0.72, d.y - Math.max(d.r, 24) * 0.72, 11, '#27ae60');
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round';
    const bx = d.x + Math.max(d.r, 24) * 0.72, by = d.y - Math.max(d.r, 24) * 0.72;
    g.beginPath(); g.moveTo(bx - 5, by); g.lineTo(bx - 1.5, by + 4); g.lineTo(bx + 5.5, by - 4); g.stroke();
  }
  // expanding ring animation
  rings = rings.filter((r) => now - r.t0 < 550);
  for (const r of rings) {
    const t = (now - r.t0) / 550;
    g.beginPath(); g.arc(r.x, r.y, Math.max(r.r, 24) + t * 34, 0, 7);
    g.strokeStyle = `rgba(192,57,43,${1 - t})`; g.lineWidth = 4 * (1 - t) + 1; g.stroke();
  }
  // wrong-click crosses (only on the clicked board)
  crosses = crosses.filter((c) => now - c.t0 < 650);
  for (const c of crosses) {
    if (c.side !== side) continue;
    const t = (now - c.t0) / 650, s = 13;
    g.strokeStyle = `rgba(192,57,43,${1 - t * 0.6})`; g.lineWidth = 4.5; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(c.x - s, c.y - s); g.lineTo(c.x + s, c.y + s);
    g.moveTo(c.x + s, c.y - s); g.lineTo(c.x - s, c.y + s); g.stroke();
  }
  // hint pulse (both boards)
  if (hintPulse && now < hintPulse.until) {
    const d = LEVELS[cur].diffs[hintPulse.diff];
    const t = (now % 900) / 900;
    for (const [rad, alpha] of [[52 - t * 22, 0.9], [70 - t * 30, 0.45]]) {
      g.beginPath(); g.arc(d.x, d.y, rad, 0, 7);
      g.strokeStyle = `rgba(217,164,65,${alpha})`; g.lineWidth = 4;
      g.setLineDash([10, 7]); g.stroke(); g.setLineDash([]);
    }
    const gr = g.createRadialGradient(d.x, d.y, 4, d.x, d.y, 58);
    gr.addColorStop(0, 'rgba(255,214,130,.4)'); gr.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(d.x, d.y, 58, 0, 7); g.fill();
  } else if (hintPulse) hintPulse = null;
  // particles (both boards)
  particles = particles.filter((p) => now - p.t0 < p.life * 1000);
  for (const p of particles) {
    const dt = (now - p.t0) / 1000;
    const x = p.x + p.vx * dt, y = p.y + p.vy * dt + 190 * dt * dt;
    g.globalAlpha = Math.max(0, 1 - dt / p.life);
    circ2(g, x, y, p.s, p.c);
  }
  g.globalAlpha = 1;
}
function circ2(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); }
function rafLoop() {
  if (cur === null) return;
  const now = performance.now();
  drawFx(fxL, 0, now); drawFx(fxR, 1, now);
  rafId = requestAnimationFrame(rafLoop);
}

// ---------- hint / lens / pause ----------
function useHint() {
  if (!playing || paused || hintsLeft === 0 || performance.now() < hintReadyAt) return;
  const remaining = LEVELS[cur].diffs.map((d, i) => i).filter((i) => !found.has(i));
  if (!remaining.length) return;
  const pick = remaining[Math.floor(Math.random() * remaining.length)];
  hintsLeft--; hintsUsed++; hintReadyAt = performance.now() + 20000;
  hintPulse = { diff: pick, until: performance.now() + 3600 };
  sfx.hint();
  setStatus('💡 The lantern glow marks a difference — hurry, it fades!');
  updateHud();
}
$('hintBtn').onclick = useHint;

const lens = $('lens');
function setLens(on) {
  lensOn = on;
  $('lensBtn').classList.toggle('on', on);
  if (!on) lens.style.display = 'none';
}
$('lensBtn').onclick = () => { setLens(!lensOn); sfx.click();
  setStatus(lensOn ? '🔍 Magnifier on — hover either picture to inspect closely.' : 'Magnifier off.'); };
function moveLens(side, ev) {
  if (!lensOn || !playing || paused) { lens.style.display = 'none'; return; }
  const src = side === 0 ? sceneL : sceneR;
  const { x, y } = stagePos(src, ev);
  const ZOOM = 2.4, R = 95;
  lens.style.display = 'block';
  lens.style.left = (ev.clientX - R) + 'px';
  lens.style.top = (ev.clientY - R) + 'px';
  const g = lens.getContext('2d');
  g.clearRect(0, 0, 380, 380);
  const sw = (R * 2 / ZOOM) * SCALE;
  g.drawImage(src, x * SCALE - sw / 2, y * SCALE - sw / 2, sw, sw, 0, 0, 380, 380);
  // ring found diffs inside lens too
  g.save(); g.translate(190, 190); g.scale(ZOOM, ZOOM); g.translate(-x, -y);
  for (const i of found) { const d = LEVELS[cur].diffs[i];
    g.beginPath(); g.arc(d.x, d.y, Math.max(d.r, 24), 0, 7);
    g.strokeStyle = '#c0392b'; g.lineWidth = 4 / ZOOM * 2; g.stroke(); }
  g.restore();
}
for (const [canvas, side] of [[sceneL, 0], [sceneR, 1]]) {
  canvas.addEventListener('pointermove', (e) => moveLens(side, e));
  canvas.addEventListener('pointerleave', () => { lens.style.display = 'none'; });
}

function setPaused(p) {
  if (!playing) return;
  paused = p;
  $('pauseOverlay').classList.toggle('open', p);
  $('pauseBtn').textContent = p ? '▶ Resume' : '⏸ Pause';
  if (p) lens.style.display = 'none';
}
$('pauseBtn').onclick = () => { setPaused(!paused); sfx.click(); };
$('pauseResume').onclick = () => setPaused(false);
$('pauseHome').onclick = () => { setPaused(false); goHome(); };
$('restartBtn').onclick = () => { sfx.click(); startLevel(cur); };
$('quitBtn').onclick = () => { sfx.click(); goHome(); };
function goHome() {
  playing = false; clearInterval(timerId); cancelAnimationFrame(rafId);
  cur = null; setLens(false);
  $('play').style.display = 'none'; $('cover').style.display = 'block';
  renderCover(); window.scrollTo({ top: 0 });
}

// ---------- end of level ----------
function endLevel(won) {
  if (!playing) return;
  playing = false; clearInterval(timerId);
  const level = LEVELS[cur];
  const timeBonus = won ? Math.ceil(timeLeft) * 2 : 0;
  const hintBonus = won ? hintsLeft * 50 : 0;
  const perfectBonus = won && mistakes === 0 ? 200 : 0;
  const finalScore = score + timeBonus + hintBonus + perfectBonus;
  let stars = 0;
  if (won) {
    stars = 1;
    if (mistakes <= 3 && hintsUsed <= 1) stars = 2;
    if (mistakes === 0 && hintsUsed === 0 && timeLeft > level.time * 0.25) stars = 3;
    else if (mistakes <= 1 && hintsUsed === 0) stars = Math.max(stars, 2);
  }
  const prev = save.levels[level.id] || { stars: 0, best: 0, time: null };
  const elapsed = level.time - timeLeft;
  if (won) {
    save.levels[level.id] = {
      stars: Math.max(prev.stars, stars),
      best: Math.max(prev.best, finalScore),
      time: prev.time === null ? Math.round(elapsed) : Math.min(prev.time, Math.round(elapsed)),
    };
    if (cur + 1 < LEVELS.length && save.unlocked < cur + 2) { save.unlocked = cur + 2; sfx.unlock(); }
    persist();
  }
  won ? sfx.win() : sfx.lose();
  // reveal remaining diffs with rings
  if (!won) level.diffs.forEach((d, i) => { if (!found.has(i)) rings.push({ x: d.x, y: d.y, r: d.r, t0: performance.now() }); });
  $('resultTitle').textContent = won
    ? (cur === LEVELS.length - 1 ? '🏮 Campaign complete!' : `${level.name.split('·')[1].trim()} — clear!`)
    : '⏳ The lanterns dimmed…';
  $('resultStars').innerHTML = '★'.repeat(stars) + `<span class="off">${'★'.repeat(3 - stars)}</span>`;
  const rows = [
    [`Differences found`, `${found.size} / ${level.diffs.length}`],
    [`Find points`, score],
    [`Best combo`, '×' + bestCombo],
    [`Mistakes`, mistakes],
    ...(won ? [[`Time bonus (${fmtTime(Math.ceil(timeLeft))} left)`, '+' + timeBonus],
               [`Unused hints bonus`, '+' + hintBonus],
               ...(perfectBonus ? [[`Flawless bonus`, '+' + perfectBonus]] : [])] : []),
  ];
  $('resultTable').innerHTML = rows.map(([k, val]) => `<tr><td>${k}</td><td>${val}</td></tr>`).join('')
    + `<tr class="total"><td>${won ? 'Scene score' : 'Score'}</td><td>${finalScore}</td></tr>`
    + (won ? `<tr><td>Campaign total</td><td>${totalScore()} · ★ ${totalStars()}/${LEVELS.length * 3}</td></tr>` : '');
  $('resultNext').style.display = won && cur + 1 < LEVELS.length ? '' : 'none';
  $('resultNext').textContent = cur + 1 < LEVELS.length ? `Next: ${LEVELS[cur + 1].name.split('·')[1].trim()} ▶` : '';
  setTimeout(() => $('resultOverlay').classList.add('open'), won ? 650 : 900);
  if (won) for (let i = 0; i < 5; i++)
    setTimeout(() => burst(80 + Math.random() * 400, 90 + Math.random() * 200), i * 160);
  updateHud();
}
$('resultReplay').onclick = () => { sfx.click(); startLevel(cur); };
$('resultHome').onclick = () => { sfx.click(); $('resultOverlay').classList.remove('open'); goHome(); };
$('resultNext').onclick = () => { sfx.click(); startLevel(Math.min(cur + 1, LEVELS.length - 1)); };

// ---------- chrome ----------
$('muteBtn').onclick = () => {
  setMuted(!isMuted());
  $('muteBtn').textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
  if (!isMuted()) sfx.click();
};
$('helpBtn').onclick = () => { $('helpOverlay').classList.add('open'); sfx.click(); };
$('helpClose').onclick = () => $('helpOverlay').classList.remove('open');
$('reportBtn').onclick = () => { renderReport(); $('reportOverlay').classList.add('open'); sfx.click(); };
$('reportClose').onclick = () => $('reportOverlay').classList.remove('open');
$('reportReset').onclick = () => {
  save = { levels: {}, unlocked: 1 }; persist(); renderReport(); renderCover();
  setStatus('Progress reset.');
};
function renderReport() {
  const rows = LEVELS.map((l, i) => {
    const rec = save.levels[l.id];
    return `<tr><td>${l.name}</td><td>${rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : (i < save.unlocked ? '—' : '🔒')}</td>
      <td>${rec ? rec.best : '—'}</td><td>${rec?.time != null ? fmtTime(rec.time) : '—'}</td></tr>`;
  }).join('');
  $('reportRows').innerHTML = `<table class="score-table" style="min-width:440px">
    <tr><td><b>Scene</b></td><td><b>Stars</b></td><td><b>Best</b></td><td><b>Fastest</b></td></tr>${rows}
    <tr class="total"><td>Campaign</td><td>★ ${totalStars()}/${LEVELS.length * 3}</td><td>${totalScore()}</td><td></td></tr></table>`;
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open'));
    if (paused) setPaused(false); else if (cur !== null && playing) goHome();
    return;
  }
  if (cur === null) return;
  const k = e.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'm') $('lensBtn').click();
  else if (k === 'p') setPaused(!paused);
  else if (k === 'r' && (playing || $('resultOverlay').classList.contains('open'))) startLevel(cur);
});

// ---------- staged screenshots (?shot=cover|play|hint|result) ----------
function stageShot(name) {
  if (name === 'cover') {
    // show a believable mid-campaign cover
    save.unlocked = 6;
    [0, 1, 2, 3].forEach((i) => { save.levels[LEVELS[i].id] = { stars: [3, 3, 2, 3][i], best: [1180, 1240, 990, 1310][i], time: 74 + i * 9 }; });
    save.levels[LEVELS[4].id] = { stars: 2, best: 1045, time: 96 };
    renderCover();
  } else if (name === 'play') {
    startLevel(11);
    clearInterval(timerId);
    [0, 1, 4].forEach((i) => { const d = LEVELS[11].diffs[i]; guess(d.x, d.y, 0); });
    score = 340; combo = 3; timeLeft = 118; updateHud();
    setStatus('<span class="good">✔ +120</span> Sail lantern became a fortune mark. 4 to go.');
  } else if (name === 'hint') {
    startLevel(4);
    clearInterval(timerId);
    [3, 4].forEach((i) => { const d = LEVELS[4].diffs[i]; guess(d.x, d.y, 1); });
    score = 210; combo = 2; timeLeft = 96; hintsLeft = 2; hintsUsed = 1;
    hintPulse = { diff: 2, until: performance.now() + 60000 };
    setLens(true);
    // park the magnifier over the snowman for the shot
    const r = sceneL.getBoundingClientRect();
    moveLens(0, { clientX: r.left + r.width * (120 / W), clientY: r.top + r.height * (350 / H) });
    setStatus('💡 The lantern glow marks a difference — hurry, it fades!');
    updateHud();
  } else if (name === 'result') {
    save.unlocked = 12;
    LEVELS.forEach((l, i) => { save.levels[l.id] = { stars: [3, 3, 3, 2, 3, 2, 3, 3, 3, 2, 3, 3][i], best: 1150 + i * 47, time: 68 + i * 7 }; });
    startLevel(11);
    clearInterval(timerId);
    LEVELS[11].diffs.forEach((d) => { found.add(LEVELS[11].diffs.indexOf(d)); });
    score = 980; bestCombo = 9; mistakes = 0; hintsLeft = 2; hintsUsed = 1; timeLeft = 64;
    playing = true; endLevel(true);
    $('resultOverlay').classList.add('open');
  }
}

// test hooks for the screenshot / play-test script
window.__game = {
  startLevel, guess, useHint, LEVELS,
  state: () => ({ cur, found: [...found], score, combo, mistakes, hintsLeft, timeLeft, playing }),
};

const shot = new URLSearchParams(location.search).get('shot');
renderCover();
if (shot) stageShot(shot);
