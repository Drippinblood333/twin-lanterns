// Twin Lanterns — hand-drawn scenes.
// Every scene is painted by ONE function; the `v` argument (0 = left, 1 = right)
// flips only the declared differences, so the two pictures are pixel-identical
// everywhere else. Logical stage: 560 x 420 (rendered at 2x for crispness).

export const W = 560, H = 420;

// ---------- tiny drawing kit ----------
function grad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function circ(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } }
function ell(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } }
function rect(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
function tri(g, x1, y1, x2, y2, x3, y3, fill) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath();
  g.fillStyle = fill; g.fill();
}
function line(g, x1, y1, x2, y2, color, w = 2) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.stroke();
}
function text(g, s, x, y, size, color, font = 'Georgia, serif', align = 'center', weight = 'bold') {
  g.fillStyle = color; g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
// deterministic pseudo-random from a seed, so both variants share texture
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function lantern(g, x, y, r, color, glow = true) {
  if (glow) { const gr = g.createRadialGradient(x, y, 2, x, y, r * 3.2);
    gr.addColorStop(0, 'rgba(255,205,110,.55)'); gr.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 3.2, 0, 7); g.fill(); }
  ell(g, x, y, r, r * 0.82, color);
  g.strokeStyle = 'rgba(90,30,10,.35)'; g.lineWidth = 1.2;
  for (const k of [-0.55, 0, 0.55]) { g.beginPath(); g.ellipse(x, y, Math.abs(r * k) + 2, r * 0.82, 0, 0, 7); g.stroke(); }
  rect(g, x - r * 0.32, y - r * 0.95, r * 0.64, 4, '#7a2d1d');
  rect(g, x - r * 0.32, y + r * 0.82, r * 0.64, 4, '#7a2d1d');
  line(g, x, y + r * 0.86 + 4, x, y + r * 0.86 + 14, '#c0392b', 2.5);
}
function cat(g, x, y, s, color, flip = 1) {
  g.save(); g.translate(x, y); g.scale(flip * s, s);
  ell(g, 0, 0, 20, 13, color);                       // body
  circ(g, 18, -12, 11, color);                       // head
  tri(g, 10, -20, 13, -30, 17, -20, color);          // ears
  tri(g, 20, -21, 25, -30, 27, -19, color);
  g.beginPath(); g.moveTo(-18, -4); g.quadraticCurveTo(-34, -16, -28, -30);
  g.strokeStyle = color; g.lineWidth = 6; g.lineCap = 'round'; g.stroke(); // tail
  circ(g, 21, -13, 1.8, '#222'); circ(g, 15, -13, 1.8, '#222');
  line(g, 26, -8, 34, -9, 'rgba(0,0,0,.4)', 1); line(g, 26, -6, 34, -4, 'rgba(0,0,0,.4)', 1);
  g.restore();
}
function tree(g, x, y, s, leaf, trunk = '#6b4423') {
  rect(g, x - 4 * s, y - 46 * s, 8 * s, 46 * s, trunk);
  circ(g, x, y - 78 * s, 34 * s, leaf); circ(g, x - 26 * s, y - 58 * s, 24 * s, leaf);
  circ(g, x + 26 * s, y - 58 * s, 24 * s, leaf); circ(g, x, y - 104 * s, 24 * s, leaf);
}
function cloud(g, x, y, s, color = 'rgba(255,255,255,.92)') {
  ell(g, x, y, 34 * s, 15 * s, color); ell(g, x - 24 * s, y + 5 * s, 22 * s, 11 * s, color);
  ell(g, x + 25 * s, y + 5 * s, 24 * s, 12 * s, color); ell(g, x + 2 * s, y - 10 * s, 22 * s, 13 * s, color);
}
function windowPane(g, x, y, w, h, lit) {
  rect(g, x - 3, y - 3, w + 6, h + 6, '#5a3d22');
  rect(g, x, y, w, h, lit ? grad(g, x, y, x, y + h, [[0, '#ffe6a8'], [1, '#f5b95e']]) : '#9fc4d8');
  line(g, x + w / 2, y, x + w / 2, y + h, '#5a3d22', 3);
  line(g, x, y + h / 2, x + w, y + h / 2, '#5a3d22', 3);
  if (lit) { const gr = g.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, w);
    gr.addColorStop(0, 'rgba(255,214,130,.35)'); gr.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = gr; g.fillRect(x - w / 2, y - h / 2, w * 2, h * 2); }
}
function roofTiles(g, x, y, w, color) {
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.4;
  for (let i = 0; i < w; i += 14) { g.beginPath(); g.arc(x + i + 7, y, 7, 0, Math.PI); g.stroke(); }
  rect(g, x, y - 3, w, 4, color);
}

// ============================ SCENE 1 · TEA HOUSE ============================
function drawTeaHouse(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#f9d976'], [0.55, '#f6b17a'], [1, '#e88ca0']]));
  circ(g, 472, 66, 30, '#fff3c4'); circ(g, 472, 66, 42, 'rgba(255,240,190,.35)');
  cloud(g, 110, 58, 0.9, 'rgba(255,244,220,.9)'); cloud(g, 330, 40, 0.65, 'rgba(255,244,220,.8)');
  // distant hills + pagoda silhouette
  g.beginPath(); g.moveTo(0, 250); g.quadraticCurveTo(120, 180, 260, 238);
  g.quadraticCurveTo(400, 292, 560, 226); g.lineTo(560, 420); g.lineTo(0, 420); g.closePath();
  g.fillStyle = '#b56a7a'; g.fill();
  g.fillStyle = '#8e4a63';
  for (let i = 0; i < 3; i++) { const w = 46 - i * 11, y = 196 - i * 26;
    tri(g, 66 - w / 2, y, 66 + w / 2, y, 66, y - 13, '#8e4a63'); rect(g, 66 - w / 2 + 7, y, w - 14, 14, '#8e4a63'); }
  line(g, 66, 118, 66, 104, '#8e4a63', 3); circ(g, 66, 101, 3.5, '#8e4a63');
  // ground
  rect(g, 0, 330, W, 90, grad(g, 0, 330, 0, 420, [[0, '#8a9a5b'], [1, '#66743f']]));
  const r = rng(7); g.fillStyle = 'rgba(255,255,220,.5)';
  for (let i = 0; i < 60; i++) g.fillRect(r() * W, 336 + r() * 78, 3, 2);
  // tea house body
  rect(g, 150, 196, 280, 142, '#f3e2c2');
  rect(g, 150, 196, 280, 10, '#d9bd8f');
  for (let x = 162; x < 430; x += 24) line(g, x, 206, x, 338, 'rgba(160,120,70,.25)', 2);
  tri(g, 128, 200, 452, 200, 290, 128, '#7a3b2e');           // roof
  tri(g, 150, 196, 430, 196, 290, 138, '#93503c');
  roofTiles(g, 150, 196, 280, '#5f2d22');
  rect(g, 282, 116, 16, 16, '#5f2d22'); circ(g, 290, 112, 6, '#d9a441');
  // sign board — DIFF: character changes
  rr(g, 238, 158, 104, 34, 6); g.fillStyle = '#5a2d12'; g.fill();
  g.strokeStyle = '#d9a441'; g.lineWidth = 2.5; g.stroke();
  text(g, v === 0 ? '茶 館' : '酒 館', 290, 176, 24, '#ffe9bd');
  // windows — DIFF: right window lit only on right picture
  windowPane(g, 172, 226, 52, 62, true);
  windowPane(g, 356, 226, 52, 62, v === 1);
  // door + curtain
  rect(g, 262, 240, 56, 98, '#6b3a22'); rect(g, 268, 246, 44, 92, '#8a5433');
  rect(g, 262, 240, 56, 20, '#c0392b');
  for (let i = 0; i < 4; i++) circ(g, 274 + i * 11, 250, 3.2, '#ffe9bd');
  circ(g, 306, 292, 4, '#d9a441');
  // hanging lanterns — DIFF: middle lantern colour
  line(g, 140, 196, 440, 196, 'rgba(90,45,18,.6)', 2);
  lantern(g, 196, 222, 15, '#e74c3c');
  lantern(g, 290, 226, 17, v === 0 ? '#e74c3c' : '#27ae60');
  lantern(g, 384, 222, 15, '#e74c3c');
  // table, teapot, cups — DIFF: one cup missing on right
  ell(g, 108, 356, 52, 10, 'rgba(0,0,0,.18)');
  rect(g, 66, 330, 84, 8, '#7a4a21'); rect(g, 76, 338, 7, 26, '#5f3a18'); rect(g, 133, 338, 7, 26, '#5f3a18');
  ell(g, 96, 320, 17, 12, '#14635d'); circ(g, 96, 308, 5, '#0e4a45');
  g.beginPath(); g.moveTo(110, 316); g.quadraticCurveTo(124, 312, 126, 304);
  g.strokeStyle = '#14635d'; g.lineWidth = 5; g.stroke();
  g.beginPath(); g.arc(80, 318, 9, Math.PI * 0.6, Math.PI * 1.5); g.stroke();
  rect(g, 120, 322, 13, 9, '#fff8ea'); rect(g, 120, 322, 13, 3, '#c98a4b');
  if (v === 0) { rect(g, 70, 322, 13, 9, '#fff8ea'); rect(g, 70, 322, 13, 3, '#c98a4b'); }
  // steam curls
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.4;
  for (const sx of [92, 102]) { g.beginPath(); g.moveTo(sx, 300);
    g.bezierCurveTo(sx - 5, 288, sx + 6, 282, sx, 270); g.stroke(); }
  // stone lantern + bamboo — DIFF: bamboo stalk count
  rect(g, 474, 330, 10, 34, '#8d8d84'); rect(g, 462, 318, 34, 14, '#a5a59a');
  rect(g, 470, 300, 18, 18, '#ffe6a8'); tri(g, 458, 302, 500, 302, 479, 284, '#8d8d84');
  circ(g, 479, 309, 5, '#f39c3c');
  const stalks = v === 0 ? [36, 50, 64] : [36, 50];
  for (const bx of stalks) {
    rect(g, bx, 236, 7, 150, '#4e7a3a');
    for (let y = 256; y < 380; y += 30) line(g, bx, y, bx + 7, y, '#3a5c2b', 2.5);
    for (let i = 0; i < 5; i++) { const ly = 244 + i * 22;
      ell(g, bx + (i % 2 ? 16 : -10), ly, 13, 4.5, '#5d8f45'); }
  }
  // cat on the step — DIFF: cat present only on left
  rect(g, 252, 338, 76, 8, '#b8a888');
  if (v === 0) cat(g, 428, 330, 0.85, '#e8913a');
  // stepping stones + flowers
  for (const [sx, sy, sr] of [[290, 372, 26], [284, 396, 32], [196, 386, 20], [392, 388, 22]])
    ell(g, sx, sy, sr, sr * 0.36, '#cbb98f');
  const r2 = rng(21);
  for (let i = 0; i < 26; i++) { const fx = 20 + r2() * 520, fy = 348 + r2() * 62;
    circ(g, fx, fy, 3, ['#e77fa2', '#f6d365', '#ffffff'][i % 3]); circ(g, fx, fy, 1.2, '#e67e22'); }
}

// ============================ SCENE 2 · NIGHT MARKET ============================
function drawNightMarket(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#1d2440'], [0.6, '#33355e'], [1, '#4a3a63']]));
  const r = rng(31); g.fillStyle = '#fff8d6';
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.35 + r() * 0.65; g.fillRect(r() * W, r() * 190, 2, 2); }
  g.globalAlpha = 1;
  // moon — DIFF: crescent vs full
  circ(g, 492, 56, 26, '#f7ead0');
  if (v === 0) circ(g, 480, 48, 22, '#232a4a');
  circ(g, 492, 56, 40, 'rgba(247,234,208,.14)');
  // rooftops silhouette
  g.fillStyle = '#232038';
  g.beginPath(); g.moveTo(0, 210); g.lineTo(70, 210); g.lineTo(70, 176); g.lineTo(150, 176);
  g.lineTo(150, 200); g.lineTo(260, 200); g.lineTo(260, 168); g.lineTo(350, 168); g.lineTo(350, 204);
  g.lineTo(450, 204); g.lineTo(450, 182); g.lineTo(560, 182); g.lineTo(560, 420); g.lineTo(0, 420);
  g.closePath(); g.fill();
  const r3 = rng(9);
  for (let i = 0; i < 26; i++) rect(g, 12 + r3() * 530, 186 + r3() * 26, 7, 9, r3() > 0.4 ? '#ffd98a' : '#3a3a5e');
  // string lights — DIFF: one bulb colour in the middle string
  function stringLights(y0, sag, seed, special) {
    const pts = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, x = 16 + t * 528;
      const y = y0 + Math.sin(t * Math.PI) * sag; pts.push([x, y]); }
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts) g.lineTo(x, y);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.8; g.stroke();
    const cols = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff9f45'];
    pts.forEach(([x, y], i) => {
      if (i === 0 || i === 14) return;
      line(g, x, y, x, y + 7, 'rgba(0,0,0,.6)', 1.6);
      const c = special && i === 7 ? (v === 0 ? '#ff6b6b' : '#4d96ff') : cols[(i + seed) % 5];
      circ(g, x, y + 12, 9, 'rgba(255,220,150,.28)'); circ(g, x, y + 12, 5, c);
    });
  }
  stringLights(96, 34, 0, false);
  stringLights(140, 40, 2, true);
  // ground
  rect(g, 0, 348, W, 72, grad(g, 0, 348, 0, 420, [[0, '#3d3358'], [1, '#2b2342']]));
  g.strokeStyle = 'rgba(255,220,160,.14)'; g.lineWidth = 2;
  for (let x = -40; x < 600; x += 56) line(g, x, 420, x + 60, 350, 'rgba(255,220,160,.12)', 2);
  // stalls
  function stall(x, awn, sign, goods) {
    rect(g, x, 268, 150, 84, '#5a4030');
    rect(g, x + 6, 300, 138, 10, '#7a5638');
    for (let i = 0; i < 6; i++) rect(g, x - 6 + i * 27, 232, 27, 30, i % 2 ? '#f3e2c2' : awn);
    g.beginPath(); g.moveTo(x - 10, 262);
    for (let i = 0; i < 6; i++) g.arc(x + 3 + i * 27, 262, 13.5, Math.PI, 0, true);
    g.closePath(); g.fillStyle = awn; g.fill();
    rect(g, x + 8, 240, 8, 112, '#4a3325'); rect(g, x + 134, 240, 8, 112, '#4a3325');
    rr(g, x + 38, 196, 74, 30, 5); g.fillStyle = '#2b2118'; g.fill();
    g.strokeStyle = '#d9a441'; g.lineWidth = 2; g.stroke();
    text(g, sign, x + 75, 212, 19, '#ffd98a');
    goods(x);
    lantern(g, x + 16, 282, 10, '#e74c3c'); lantern(g, x + 134, 282, 10, '#e67e22');
  }
  // fruit stall — DIFF: watermelon count
  stall(28, '#c0392b', 'FRUIT', (x) => {
    for (let i = 0; i < 5; i++) { circ(g, x + 30 + i * 16, 292, 8, '#e67e22'); circ(g, x + 38 + i * 16, 280, 8, '#f39c3c'); }
    const melons = v === 0 ? 3 : 2;
    for (let i = 0; i < melons; i++) { ell(g, x + 108, 294 - i * 17, 17, 12, '#2e7d4f');
      g.strokeStyle = '#1e5c38'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(x + 108, 294 - i * 17, 9, 11, 0, 0, 7); g.stroke(); }
    rect(g, x + 18, 318, 52, 26, '#8a6a42');
    for (let i = 0; i < 4; i++) circ(g, x + 28 + i * 12, 322, 6.5, '#c0392b');
  });
  // noodle stall — DIFF: price on the board
  stall(205, '#14635d', 'NOODLES', (x) => {
    ell(g, x + 46, 292, 26, 12, '#3a3a3a'); ell(g, x + 46, 288, 24, 9, '#f6d365');
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.2;
    for (const sx of [x + 36, x + 48, x + 58]) { g.beginPath(); g.moveTo(sx, 278);
      g.bezierCurveTo(sx - 5, 266, sx + 6, 260, sx, 248); g.stroke(); }
    line(g, x + 58, 282, x + 82, 258, '#8a6a42', 3); line(g, x + 64, 284, x + 88, 262, '#8a6a42', 3);
    rr(g, x + 92, 314, 46, 32, 4); g.fillStyle = '#f3e2c2'; g.fill();
    text(g, v === 0 ? '$6' : '$9', x + 115, 331, 19, '#c0392b');
    for (let i = 0; i < 3; i++) { rect(g, x + 22 + i * 20, 326, 15, 18, '#dfe6ea');
      rect(g, x + 22 + i * 20, 326, 15, 5, '#e77fa2'); }
  });
  // toy stall — DIFF: kite tail bows / pinwheel
  stall(382, '#7d4a9e', 'TOYS', (x) => {
    for (let i = 0; i < 4; i++) { circ(g, x + 28 + i * 22, 290, 10, ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff'][i]);
      line(g, x + 28 + i * 22, 280, x + 28 + i * 22, 268, 'rgba(255,255,255,.5)', 1.4); }
    // pinwheel — DIFF: blade count 6 vs 4
    const px = x + 118, py = 322, blades = v === 0 ? 6 : 4;
    line(g, px, py, px, py + 26, '#8a6a42', 3);
    for (let i = 0; i < blades; i++) { const a = (i / blades) * Math.PI * 2 + 0.4;
      tri(g, px, py, px + Math.cos(a) * 17, py + Math.sin(a) * 17,
          px + Math.cos(a + 0.7) * 10, py + Math.sin(a + 0.7) * 10,
          ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff9f45', '#e77fa2'][i % 6]); }
    circ(g, px, py, 3.5, '#fff8ea');
    for (let i = 0; i < 3; i++) { rr(g, x + 20 + i * 26, 322, 20, 20, 3);
      g.fillStyle = ['#e74c3c', '#2980b9', '#27ae60'][i]; g.fill();
      text(g, 'ABC'[i], x + 30 + i * 26, 333, 14, '#fff'); }
  });
  // crowd silhouettes + dog — DIFF: dog faces other way
  function person(x, y, s, coat, hat) {
    circ(g, x, y - 34 * s, 9 * s, '#e8b98a');
    if (hat) { ell(g, x, y - 41 * s, 13 * s, 4 * s, hat); rect(g, x - 8 * s, y - 52 * s, 16 * s, 11 * s, hat); }
    else { g.beginPath(); g.arc(x, y - 36 * s, 9 * s, Math.PI, 0); g.fillStyle = '#3a2a1c'; g.fill(); }
    rr(g, x - 11 * s, y - 26 * s, 22 * s, 34 * s, 8 * s); g.fillStyle = coat; g.fill();
    rect(g, x - 9 * s, y + 6 * s, 7 * s, 20 * s, '#3a3a4a'); rect(g, x + 3 * s, y + 6 * s, 7 * s, 20 * s, '#3a3a4a');
  }
  person(150, 384, 0.95, '#c0392b', '#f6d365'); person(196, 392, 0.8, '#2980b9');
  person(352, 386, 0.92, '#27ae60', '#e77fa2'); person(402, 394, 0.72, '#e67e22');
  cat(g, 96, 398, 0.62, '#4a4a5e', v === 0 ? 1 : -1); // market cat turns around
}

// ============================ SCENE 3 · HARBOR ============================
function drawHarbor(g, v) {
  rect(g, 0, 0, W, 250, grad(g, 0, 0, 0, 250, [[0, '#aee2f5'], [1, '#e8f7fd']]));
  circ(g, 70, 58, 26, '#ffd93d'); circ(g, 70, 58, 40, 'rgba(255,217,61,.3)');
  cloud(g, 210, 52, 0.85); cloud(g, 430, 84, 0.7); cloud(g, 520, 38, 0.55);
  // gulls — DIFF: one gull missing
  g.strokeStyle = '#4a6a7a'; g.lineWidth = 2.4; g.lineCap = 'round';
  const gulls = v === 0 ? [[150, 96], [196, 78], [330, 110], [384, 66]] : [[150, 96], [330, 110], [384, 66]];
  for (const [gx, gy] of gulls) { g.beginPath();
    g.moveTo(gx - 11, gy); g.quadraticCurveTo(gx - 4, gy - 7, gx, gy);
    g.quadraticCurveTo(gx + 4, gy - 7, gx + 11, gy); g.stroke(); }
  // far shore + lighthouse — DIFF: stripe colour
  g.beginPath(); g.moveTo(0, 238); g.quadraticCurveTo(180, 206, 360, 232);
  g.quadraticCurveTo(480, 248, 560, 234); g.lineTo(560, 262); g.lineTo(0, 262); g.closePath();
  g.fillStyle = '#7fae8e'; g.fill();
  const lx = 496;
  for (let i = 0; i < 4; i++) rect(g, lx - 13 + i * 1.6, 196 - i * 26, 26 - i * 3.2, 26,
    i % 2 ? '#f7f3ea' : (v === 0 ? '#d94f3d' : '#2980b9'));
  rect(g, lx - 10, 78, 20, 16, '#2b3a4a'); circ(g, lx, 86, 5.5, '#ffe6a8');
  tri(g, lx - 14, 80, lx + 14, 80, lx, 62, '#2b3a4a');
  rect(g, lx - 4, 158, 8, 12, '#2b3a4a');
  // sea
  rect(g, 0, 250, W, 170, grad(g, 0, 250, 0, 420, [[0, '#3d9db8'], [1, '#1d6a8a']]));
  const r = rng(5); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2;
  for (let i = 0; i < 42; i++) { const wx = r() * 540, wy = 262 + r() * 146, wl = 14 + r() * 30;
    g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + wl / 2, wy - 4, wx + wl, wy); g.stroke(); }
  // big sailboat — DIFF: sail emblem / flag
  const bx = 196, by = 318;
  ell(g, bx, by + 34, 96, 10, 'rgba(255,255,255,.35)');
  g.beginPath(); g.moveTo(bx - 84, by); g.lineTo(bx + 84, by); g.lineTo(bx + 58, by + 30);
  g.lineTo(bx - 52, by + 30); g.closePath(); g.fillStyle = '#8a4a2b'; g.fill();
  rect(g, bx - 84, by - 6, 168, 9, '#a55f38');
  line(g, bx, by - 4, bx, by - 128, '#6b4423', 5);
  tri(g, bx + 6, by - 124, bx + 6, by - 14, bx + 72, by - 14, '#fff8ea');   // main sail
  tri(g, bx - 6, by - 112, bx - 6, by - 14, bx - 58, by - 14, '#f3e2c2');   // jib
  g.strokeStyle = 'rgba(160,120,70,.4)'; g.lineWidth = 1.6;
  for (let i = 1; i < 4; i++) line(g, bx + 6, by - 14 - i * 27, bx + 6 + (72 - 6) * (1 - i / 4.2), by - 14 - i * 27, 'rgba(160,120,70,.4)', 1.6);
  if (v === 0) { circ(g, bx + 30, by - 56, 13, '#e74c3c'); circ(g, bx + 30, by - 56, 6, '#fff8ea'); }
  else { tri(g, bx + 18, by - 70, bx + 44, by - 70, bx + 31, by - 44, '#2980b9'); }
  // flag at mast top — DIFF: direction
  const fd = v === 0 ? 1 : -1;
  tri(g, bx, by - 128, bx, by - 114, bx + 26 * fd, by - 121, '#e74c3c');
  // crates & barrels on boat — DIFF: barrel count
  rect(g, bx - 66, by - 26, 24, 20, '#c98a4b'); line(g, bx - 66, by - 16, bx - 42, by - 16, '#8a5a2b', 2);
  const barrels = v === 0 ? 2 : 3;
  for (let i = 0; i < barrels; i++) { const px = bx + 44 + i * 0; // stacked pair + optional
    if (i < 2) { rr(g, bx + 38 + i * 22, by - 28, 19, 22, 5); g.fillStyle = '#a55f38'; g.fill();
      line(g, bx + 38 + i * 22, by - 21, bx + 57 + i * 22, by - 21, '#6b3a1e', 2.4); }
    else { rr(g, bx + 49, by - 50, 19, 22, 5); g.fillStyle = '#b56a3c'; g.fill();
      line(g, bx + 49, by - 43, bx + 68, by - 43, '#6b3a1e', 2.4); } }
  // small fishing boat — DIFF: lantern lit/unlit + fisherman hat
  const sx = 430, sy = 356;
  ell(g, sx, sy + 22, 62, 8, 'rgba(255,255,255,.3)');
  g.beginPath(); g.moveTo(sx - 54, sy); g.lineTo(sx + 54, sy); g.lineTo(sx + 36, sy + 20);
  g.lineTo(sx - 36, sy + 20); g.closePath(); g.fillStyle = '#14635d'; g.fill();
  rect(g, sx - 54, sy - 5, 108, 7, '#1b7a72');
  circ(g, sx - 14, sy - 26, 9, '#e8b98a');
  ell(g, sx - 14, sy - 33, 15, 4.5, v === 0 ? '#f6d365' : '#e74c3c');
  rect(g, sx - 21, sy - 44, 14, 11, v === 0 ? '#f6d365' : '#e74c3c');
  rr(g, sx - 24, sy - 18, 20, 20, 6); g.fillStyle = '#e67e22'; g.fill();
  line(g, sx - 6, sy - 12, sx + 44, sy - 34, '#6b4423', 3);
  line(g, sx + 44, sy - 34, sx + 44, sy - 6, 'rgba(255,255,255,.75)', 1.4);
  circ(g, sx + 44, sy - 4, 3, '#e74c3c');
  lantern(g, sx + 34, sy - 22, 9, v === 0 ? '#f39c3c' : '#8d99ae', v === 0);
  // buoys — DIFF: one buoy moved
  function buoy(x, y) { tri(g, x - 10, y, x + 10, y, x, y - 22, '#e74c3c');
    rect(g, x - 7, y - 13, 14, 5, '#fff8ea'); ell(g, x, y + 3, 16, 4, 'rgba(255,255,255,.4)'); }
  buoy(66, 352); buoy(v === 0 ? 330 : 356, 392); buoy(516, 398);
  // dock foreground
  rect(g, 0, 392, 190, 28, '#7a5638');
  for (let x = 6; x < 190; x += 30) line(g, x, 392, x, 420, 'rgba(0,0,0,.25)', 2.5);
  rect(g, 22, 362, 12, 34, '#5f3a18'); rect(g, 150, 362, 12, 34, '#5f3a18');
  circ(g, 28, 360, 8, '#8a6a42'); circ(g, 156, 360, 8, '#8a6a42');
  // rope coil + bucket of fish
  g.strokeStyle = '#c9a45c'; g.lineWidth = 4;
  for (const rad of [16, 11, 6]) { g.beginPath(); g.ellipse(96, 388, rad, rad * 0.45, 0, 0, 7); g.stroke(); }
  tri(g, 118, 396, 146, 396, 141, 368, '#7d8a94'); tri(g, 118, 396, 141, 368, 123, 368, '#95a5ae');
  ell(g, 132, 366, 12, 5, '#b8c8d0'); tri(g, 138, 362, 150, 354, 148, 368, '#7fb3c8');
}

// ============================ SCENE 4 · GARDEN ============================
function drawGarden(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#bfe8f7'], [0.5, '#e6f7e9'], [1, '#cdeac0']]));
  circ(g, 500, 54, 27, '#ffd93d'); circ(g, 500, 54, 42, 'rgba(255,217,61,.3)');
  cloud(g, 120, 50, 0.8); cloud(g, 320, 76, 0.6);
  // hedge + fence
  rect(g, 0, 196, W, 66, '#5d8f45');
  const r = rng(13);
  for (let i = 0; i < 130; i++) circ(g, r() * W, 200 + r() * 58, 7 + r() * 8,
    ['#4e7a3a', '#6ba354', '#5d8f45'][i % 3]);
  for (let x = 14; x < W; x += 44) { rect(g, x, 238, 9, 52, '#f3e9d2');
    tri(g, x - 1, 240, x + 10, 240, x + 4.5, 230, '#f3e9d2'); }
  rect(g, 0, 254, W, 7, '#e8dcc0'); rect(g, 0, 274, W, 7, '#e8dcc0');
  // lawn
  rect(g, 0, 290, W, 130, grad(g, 0, 290, 0, 420, [[0, '#8fce6e'], [1, '#5da34a']]));
  const r2 = rng(4); g.strokeStyle = 'rgba(40,100,40,.35)'; g.lineWidth = 1.6;
  for (let i = 0; i < 90; i++) { const gx = r2() * W, gy = 300 + r2() * 112;
    line(g, gx, gy, gx - 2, gy - 7, 'rgba(40,100,40,.35)', 1.6);
    line(g, gx + 3, gy, gx + 5, gy - 6, 'rgba(40,100,40,.35)', 1.6); }
  // big tree with swing — DIFF: apples count
  rect(g, 84, 190, 20, 140, '#6b4423');
  g.beginPath(); g.moveTo(94, 220); g.quadraticCurveTo(150, 196, 196, 200);
  g.strokeStyle = '#6b4423'; g.lineWidth = 13; g.lineCap = 'round'; g.stroke();
  circ(g, 94, 150, 62, '#4e7a3a'); circ(g, 44, 182, 42, '#5d8f45'); circ(g, 146, 178, 44, '#5d8f45');
  circ(g, 94, 108, 42, '#6ba354');
  const apples = [[66, 138], [118, 122], [140, 168], [52, 176], [96, 162], [124, 196]];
  apples.forEach(([ax, ay], i) => { if (v === 1 && i === 4) return;
    circ(g, ax, ay, 7, '#e74c3c'); line(g, ax, ay - 7, ax + 2, ay - 12, '#5f3a18', 2);
    ell(g, ax + 6, ay - 10, 5, 2.6, '#4e7a3a'); circ(g, ax - 2.5, ay - 2.5, 2, 'rgba(255,255,255,.7)'); });
  // swing — DIFF: seat colour
  line(g, 176, 202, 168, 292, '#8a6a42', 3); line(g, 196, 202, 204, 292, '#8a6a42', 3);
  rect(g, 158, 292, 56, 9, v === 0 ? '#c98a4b' : '#2980b9');
  // flower beds — DIFF: tulip colour row
  function bed(x, y, w, cols, seed) {
    ell(g, x + w / 2, y + 16, w / 2, 20, '#6b4a2f'); ell(g, x + w / 2, y + 12, w / 2 - 6, 16, '#7d5836');
    const rr2 = rng(seed);
    for (let i = 0; i < 16; i++) { const fx = x + 12 + rr2() * (w - 24), fy = y - 4 + rr2() * 22;
      line(g, fx, fy + 12, fx, fy, '#3a7a34', 2.4);
      for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2;
        ell(g, fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 4.6, 4.6, cols[i % cols.length]); }
      circ(g, fx, fy, 3.4, '#f6d365'); }
  }
  bed(240, 330, 150, v === 0 ? ['#e77fa2', '#ffffff', '#c39bd3'] : ['#e77fa2', '#ffffff', '#f39c3c'], 8);
  bed(404, 356, 140, ['#e74c3c', '#f6d365', '#ffffff'], 19);
  bed(24, 366, 130, ['#c39bd3', '#e77fa2', '#ffffff'], 27);
  // birdhouse — DIFF: hole shape (round vs heart-ish square)
  rect(g, 470, 252, 9, 84, '#8a6a42');
  rect(g, 446, 196, 56, 58, '#e8913a');
  tri(g, 438, 198, 510, 198, 474, 166, '#c0392b');
  if (v === 0) circ(g, 474, 222, 11, '#4a2c14');
  else { rr(g, 463, 211, 22, 22, 4); g.fillStyle = '#4a2c14'; g.fill(); }
  line(g, 462, 242, 486, 242, '#8a6a42', 4);
  // bird on fence — DIFF: present/absent
  if (v === 0) { const bx = 330, by = 240;
    ell(g, bx, by, 13, 10, '#4d96ff'); circ(g, bx + 11, by - 8, 8, '#4d96ff');
    tri(g, bx + 18, by - 8, bx + 27, by - 5, bx + 18, by - 3, '#f39c3c');
    circ(g, bx + 13, by - 10, 2, '#222'); ell(g, bx - 2, by - 1, 8, 5.5, '#3570c4');
    tri(g, bx - 12, by - 2, bx - 26, by - 10, bx - 13, by + 5, '#3570c4');
    line(g, bx - 2, by + 9, bx - 2, by + 16, '#8a6a42', 2); line(g, bx + 5, by + 9, bx + 5, by + 16, '#8a6a42', 2); }
  // watering can + pots — DIFF: can colour
  const canC = v === 0 ? '#27ae60' : '#e74c3c';
  rr(g, 226, 282, 38, 30, 6); g.fillStyle = canC; g.fill();
  g.beginPath(); g.moveTo(226, 296); g.lineTo(202, 278); g.lineTo(196, 286); g.lineTo(224, 306);
  g.closePath(); g.fillStyle = canC; g.fill(); ell(g, 198, 282, 8, 5, '#2b3a2b');
  g.beginPath(); g.arc(264, 297, 13, -1.2, 1.2); g.strokeStyle = canC; g.lineWidth = 5; g.stroke();
  for (const [px, py] of [[292, 300], [322, 306]]) {
    tri(g, px - 13, py, px + 13, py, px + 9, py + 20, '#b5651d');
    tri(g, px - 13, py, px + 9, py + 20, px - 9, py + 20, '#c97a3a');
    circ(g, px, py - 8, 10, '#5d8f45'); circ(g, px - 4, py - 14, 3.4, '#e77fa2'); circ(g, px + 5, py - 12, 3.4, '#f6d365'); }
  // butterflies — DIFF: one butterfly wing colour
  function butterfly(x, y, c1, c2) {
    ell(g, x - 9, y - 5, 10, 7, c1); ell(g, x + 9, y - 5, 10, 7, c1);
    ell(g, x - 8, y + 6, 8, 5.5, c2); ell(g, x + 8, y + 6, 8, 5.5, c2);
    ell(g, x, y, 3, 10, '#3a2a1c'); circ(g, x, y - 11, 3.6, '#3a2a1c');
    line(g, x, y - 13, x - 7, y - 21, '#3a2a1c', 1.6); line(g, x, y - 13, x + 7, y - 21, '#3a2a1c', 1.6);
  }
  butterfly(196, 120, '#c39bd3', '#e77fa2');
  butterfly(398, 150, v === 0 ? '#f39c3c' : '#4d96ff', '#f6d365');
  butterfly(300, 96, '#6bcb77', '#b8e6c8');
  // stepping path + gnome — DIFF: gnome hat stripes
  for (const [sx, sy, sr] of [[420, 330, 24], [446, 362, 28], [478, 396, 32]])
    ell(g, sx, sy, sr, sr * 0.38, '#d8cdb4');
  const gx = 168, gy = 372;
  rr(g, gx - 14, gy - 26, 28, 30, 9); g.fillStyle = '#2980b9'; g.fill();
  circ(g, gx, gy - 34, 12, '#f0c8a0');
  ell(g, gx, gy - 22, 11, 13, '#f7f3ea'); circ(g, gx, gy - 33, 4.5, '#e8a87a');
  tri(g, gx - 14, gy - 42, gx + 14, gy - 42, gx + 3, gy - 78, '#c0392b');
  if (v === 1) { g.save(); g.beginPath();
    g.moveTo(gx - 14, gy - 42); g.lineTo(gx + 14, gy - 42); g.lineTo(gx + 3, gy - 78);
    g.closePath(); g.clip(); rect(g, gx - 16, gy - 56, 32, 7, '#f7f3ea'); g.restore(); }
  rect(g, gx - 14, gy + 2, 11, 8, '#3a2a1c'); rect(g, gx + 3, gy + 2, 11, 8, '#3a2a1c');
}

// ============================ SCENE 5 · SNOW VILLAGE ============================
function drawSnowVillage(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#2e3d5e'], [0.55, '#5a6d94'], [1, '#93a8c4']]));
  circ(g, 84, 60, 24, '#f7ead0'); circ(g, 76, 52, 20, '#33456a');
  const r = rng(41); g.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.fillRect(r() * W, r() * 170, 2, 2); }
  g.globalAlpha = 1;
  // mountains
  tri(g, -30, 250, 170, 96, 330, 250, '#6d84a8');
  tri(g, 240, 250, 420, 84, 590, 250, '#7d94b8');
  tri(g, 128, 138, 170, 96, 212, 138, '#eef4fb'); tri(g, 376, 128, 420, 84, 464, 128, '#eef4fb');
  // snow ground
  g.beginPath(); g.moveTo(0, 296); g.quadraticCurveTo(180, 272, 360, 292);
  g.quadraticCurveTo(480, 306, 560, 294); g.lineTo(560, 420); g.lineTo(0, 420); g.closePath();
  g.fillStyle = grad(g, 0, 280, 0, 420, [[0, '#f4f8fd'], [1, '#cfdff2']]); g.fill();
  // cabins
  function cabin(x, y, w, wall, roofC, litWin) {
    rect(g, x, y, w, 74, wall);
    for (let i = 1; i < 4; i++) line(g, x, y + i * 18, x + w, y + i * 18, 'rgba(0,0,0,.16)', 2.4);
    tri(g, x - 12, y + 4, x + w + 12, y + 4, x + w / 2, y - 44, roofC);
    tri(g, x - 12, y + 4, x + w + 12, y + 4, x + w / 2, y - 44, 'rgba(255,255,255,.0)');
    g.beginPath(); g.moveTo(x - 12, y + 4); g.lineTo(x + w / 2, y - 44); g.lineTo(x + w + 12, y + 4);
    g.strokeStyle = '#f4f8fd'; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke();
    rect(g, x + w - 30, y - 52, 15, 30, '#7a6a5e'); rect(g, x + w - 33, y - 56, 21, 7, '#f4f8fd');
    windowPane(g, x + 14, y + 20, 30, 34, litWin);
    rect(g, x + w - 42, y + 26, 28, 48, '#5a3d22'); circ(g, x + w - 20, y + 50, 3.4, '#d9a441');
    ell(g, x + w / 2, y + 78, w * 0.62, 9, 'rgba(140,165,200,.45)');
  }
  cabin(52, 252, 138, '#8a5a3a', '#5f3a2b', true);
  cabin(352, 246, 150, '#7a4a34', '#4a3226', v === 0);   // DIFF: right cabin window dark on right
  // smoke — DIFF: smoke puffs from left chimney only on left
  if (v === 0) for (let i = 0; i < 4; i++)
    circ(g, 168 + i * 9, 192 - i * 17, 8 + i * 3.4, `rgba(240,244,250,${0.75 - i * 0.15})`);
  for (let i = 0; i < 3; i++)
    circ(g, 480 + i * 8, 186 - i * 16, 7 + i * 3, `rgba(240,244,250,${0.7 - i * 0.16})`);
  // pines — DIFF: star on the big tree
  function pine(x, y, s, snow = true) {
    rect(g, x - 4 * s, y - 16 * s, 8 * s, 18 * s, '#5f3a18');
    for (let i = 0; i < 3; i++) { const w = (52 - i * 13) * s, ty = y - 14 * s - i * 30 * s;
      tri(g, x - w / 2, ty, x + w / 2, ty, x, ty - 42 * s, ['#2e5c40', '#35704c', '#2e5c40'][i]);
      if (snow) { g.beginPath(); g.moveTo(x - w / 2 + 6 * s, ty - 4 * s);
        g.lineTo(x, ty - 42 * s); g.lineTo(x + w / 2 - 6 * s, ty - 4 * s);
        g.strokeStyle = 'rgba(244,248,253,.85)'; g.lineWidth = 4.5 * s; g.stroke(); } }
  }
  pine(240, 336, 1.25); pine(298, 348, 0.95); pine(28, 352, 0.9); pine(532, 344, 1.05);
  // decorated tree between cabins
  pine(262, 368, 1.5, false);
  const baubles = [[238, 316], [282, 308], [252, 288], [274, 272], [246, 344], [288, 340], [262, 322]];
  baubles.forEach(([bx2, by2], i) => circ(g, bx2, by2, 5.5,
    ['#e74c3c', '#f6d365', '#4d96ff', '#e77fa2'][i % 4]));
  if (v === 0) { // DIFF: golden star topper
    g.save(); g.translate(262, 226); g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 6 : 14;
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); }
    g.closePath(); g.fillStyle = '#f6d365'; g.fill();
    g.strokeStyle = '#d9a441'; g.lineWidth = 1.6; g.stroke(); g.restore();
    circ(g, 262, 226, 26, 'rgba(246,211,101,.25)');
  }
  // snowman — DIFF: carrot nose direction / scarf colour
  const sx = 120, sy = 388;
  ell(g, sx, sy + 16, 44, 8, 'rgba(140,165,200,.5)');
  circ(g, sx, sy, 27, '#fbfdff'); circ(g, sx, sy - 42, 19, '#fbfdff');
  g.strokeStyle = '#c4d6ec'; g.lineWidth = 2;
  g.beginPath(); g.arc(sx, sy, 27, 0, 7); g.stroke();
  g.beginPath(); g.arc(sx, sy - 42, 19, 0, 7); g.stroke();
  circ(g, sx - 6, sy - 47, 2.6, '#2b3a4a'); circ(g, sx + 6, sy - 47, 2.6, '#2b3a4a');
  const nd = v === 0 ? 1 : -1;
  tri(g, sx, sy - 42, sx, sy - 37, sx + 24 * nd, sy - 39, '#e67e22');
  g.beginPath(); g.arc(sx, sy - 36, 9, 0.25, Math.PI - 0.25);
  g.strokeStyle = '#2b3a4a'; g.lineWidth = 2; g.stroke();
  rect(g, sx - 17, sy - 66, 34, 6, '#2b3a4a'); rect(g, sx - 11, sy - 88, 22, 23, '#2b3a4a');
  rect(g, sx - 11, sy - 70, 22, 6, '#c0392b');
  const scarf = v === 0 ? '#c0392b' : '#27ae60';
  rr(g, sx - 16, sy - 28, 32, 10, 5); g.fillStyle = scarf; g.fill();
  rect(g, sx + 6, sy - 20, 10, 24, scarf);
  circ(g, sx, sy - 8, 3.2, '#2b3a4a'); circ(g, sx, sy + 6, 3.2, '#2b3a4a');
  line(g, sx - 24, sy - 14, sx - 52, sy - 34, '#6b4423', 4.5);
  line(g, sx + 24, sy - 14, sx + 50, sy - 38, '#6b4423', 4.5);
  // sled + gifts — DIFF: gift ribbon
  const gx = 392, gy = 382;
  g.beginPath(); g.moveTo(gx - 44, gy + 18); g.lineTo(gx + 40, gy + 18);
  g.quadraticCurveTo(gx + 58, gy + 16, gx + 56, gy + 2);
  g.strokeStyle = '#c0392b'; g.lineWidth = 5; g.stroke();
  rect(g, gx - 38, gy, 76, 9, '#a55f38');
  line(g, gx - 28, gy + 9, gx - 28, gy + 17, '#7a4a21', 4);
  line(g, gx + 26, gy + 9, gx + 26, gy + 17, '#7a4a21', 4);
  rect(g, gx - 30, gy - 26, 30, 26, '#2980b9');
  rect(g, gx - 18, gy - 26, 6, 26, v === 0 ? '#f6d365' : '#e77fa2');
  rect(g, gx - 30, gy - 16, 30, 6, v === 0 ? '#f6d365' : '#e77fa2');
  rect(g, gx + 6, gy - 20, 24, 20, '#27ae60');
  rect(g, gx + 15, gy - 20, 6, 20, '#f6d365');
  // footprints + falling snow dots
  g.fillStyle = 'rgba(150,175,210,.65)';
  for (let i = 0; i < 6; i++) ell(g, 190 + i * 26, 398 - (i % 2) * 9, 7, 4, 'rgba(150,175,210,.65)');
  const r2 = rng(77); g.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 80; i++) circ(g, r2() * W, r2() * H, 1.6 + r2() * 1.8, 'rgba(255,255,255,.85)');
  // lamp post — DIFF: lamp on/off
  rect(g, 330, 322, 6, 62, '#2b3a4a'); line(g, 333, 322, 333, 306, '#2b3a4a', 5);
  if (v === 0) { circ(g, 333, 298, 30, 'rgba(255,214,130,.4)'); circ(g, 333, 298, 11, '#ffe6a8'); }
  else circ(g, 333, 298, 11, '#5a6d84');
  tri(g, 318, 292, 348, 292, 333, 278, '#2b3a4a'); rect(g, 320, 284, 26, 5, '#f4f8fd');
}

// ============================ SCENE 6 · THE STUDY ============================
function drawStudy(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#6d4c41'], [1, '#4e342e']]));
  const r = rng(3);
  g.fillStyle = 'rgba(255,220,170,.06)';
  for (let i = 0; i < 40; i++) g.fillRect(r() * W, r() * 300, 26, 14);
  rect(g, 0, 348, W, 72, '#3e2723');
  for (let x = 0; x < W; x += 70) line(g, x, 348, x - 26, 420, 'rgba(0,0,0,.35)', 3);
  // rug — DIFF: rug medallion shape
  ell(g, 280, 392, 190, 30, '#7a2d3a'); ell(g, 280, 392, 168, 24, '#93505e');
  ell(g, 280, 392, 120, 16, '#7a2d3a');
  if (v === 0) { g.save(); g.translate(280, 392); g.rotate(Math.PI / 4);
    rect(g, -13, -7, 26, 14, '#d9a441'); g.restore(); }
  else ell(g, 280, 392, 17, 8, '#d9a441');
  // bookshelf
  rect(g, 30, 52, 196, 296, '#4a2f22'); rect(g, 38, 60, 180, 280, '#5d3d2a');
  const bookCols = ['#a93226', '#1a5276', '#1e8449', '#b7950b', '#6c3483', '#ba4a00', '#117a65', '#7d3c4a'];
  const rb = rng(12);
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 66 + shelf * 70;
    rect(g, 38, sy + 56, 180, 8, '#4a2f22');
    let bx = 44, bookIdx = 0;
    while (bx < 200) { bookIdx++;
      const bw = 11 + rb() * 9, bh = 40 + rb() * 13;
      const isTarget = shelf === 1 && bookIdx === 6;   // DIFF book
      const bookCol = bookCols[Math.floor(rb() * 8)];
      rect(g, bx, sy + 56 - bh, bw, bh, isTarget && v === 1 ? '#f6d365' : bookCol);
      rect(g, bx + 2, sy + 56 - bh + 6, bw - 4, 3, 'rgba(255,240,200,.55)');
      rect(g, bx + 2, sy + 56 - bh + 13, bw - 4, 2, 'rgba(255,240,200,.4)');
      bx += bw + 2.5;
      if (rb() > 0.86) bx += 12; // gap
    }
  }
  // globe on shelf top — DIFF: continent blob
  circ(g, 128, 34, 24, '#5dade2');
  ell(g, 116, 26, 11, 8, '#58d68d'); ell(g, 140, 42, 9, 7, '#58d68d');
  if (v === 0) ell(g, 146, 24, 7, 5.5, '#58d68d');
  g.beginPath(); g.arc(128, 34, 27, -0.4, Math.PI * 0.75);
  g.strokeStyle = '#b7950b'; g.lineWidth = 3.4; g.stroke();
  rect(g, 122, 56, 12, 8, '#7a5a1e'); ell(g, 128, 66, 20, 4.5, '#7a5a1e');
  // window with night sky — DIFF: moon phase in window
  rect(g, 392, 46, 132, 168, '#3a2618');
  rect(g, 400, 54, 116, 152, grad(g, 400, 54, 400, 206, [[0, '#1d2440'], [1, '#3a4a75']]));
  const rs = rng(23); g.fillStyle = '#fff8d6';
  for (let i = 0; i < 34; i++) g.fillRect(404 + rs() * 108, 58 + rs() * 140, 2, 2);
  circ(g, 478, 92, 17, '#f7ead0');
  if (v === 0) circ(g, 470, 86, 14.5, '#232c4c');
  line(g, 458, 54, 458, 206, '#3a2618', 6); line(g, 400, 130, 516, 130, '#3a2618', 6);
  // curtains — DIFF: right curtain tie-back
  g.fillStyle = '#7a2d3a';
  g.beginPath(); g.moveTo(392, 42); g.lineTo(428, 42);
  g.quadraticCurveTo(416, 130, 424, 218); g.lineTo(392, 218); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(524, 42); g.lineTo(488, 42);
  if (v === 0) g.quadraticCurveTo(500, 130, 492, 218);
  else g.quadraticCurveTo(514, 140, 520, 218);
  g.lineTo(524, 218); g.closePath(); g.fill();
  rect(g, 386, 36, 144, 9, '#b7950b'); circ(g, 384, 40, 7, '#b7950b'); circ(g, 532, 40, 7, '#b7950b');
  // wall clock — DIFF: time 4:05 vs 7:20
  circ(g, 310, 96, 40, '#f7f0dc'); g.beginPath(); g.arc(310, 96, 40, 0, 7);
  g.strokeStyle = '#4a2f22'; g.lineWidth = 6; g.stroke();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6;
    line(g, 310 + Math.sin(a) * 31, 96 - Math.cos(a) * 31,
            310 + Math.sin(a) * 36, 96 - Math.cos(a) * 36, '#4a2f22', i % 3 ? 2 : 3.6); }
  const hourA = (v === 0 ? 4.08 : 7.33) * Math.PI / 6;
  const minA = (v === 0 ? 1 : 4) * Math.PI / 6;
  line(g, 310, 96, 310 + Math.sin(hourA) * 20, 96 - Math.cos(hourA) * 20, '#2b2118', 5);
  line(g, 310, 96, 310 + Math.sin(minA) * 29, 96 - Math.cos(minA) * 29, '#2b2118', 3.4);
  circ(g, 310, 96, 4, '#c0392b');
  // framed picture — DIFF: ship vs lighthouse in frame
  rect(g, 258, 158, 104, 78, '#b7950b'); rect(g, 264, 164, 92, 66, '#aee2f5');
  rect(g, 264, 204, 92, 26, '#3d9db8'); circ(g, 336, 178, 9, '#ffd93d');
  if (v === 0) { tri(g, 296, 196, 296, 176, 314, 196, '#fff8ea');
    g.beginPath(); g.moveTo(286, 204); g.lineTo(322, 204); g.lineTo(314, 214); g.lineTo(292, 214);
    g.closePath(); g.fillStyle = '#8a4a2b'; g.fill(); }
  else { rect(g, 298, 178, 13, 32, '#f7f3ea'); rect(g, 298, 186, 13, 7, '#d94f3d');
    rect(g, 298, 199, 13, 7, '#d94f3d'); tri(g, 295, 180, 314, 180, 304.5, 168, '#2b3a4a'); }
  // desk
  rect(g, 246, 292, 268, 14, '#5d3d2a');
  rect(g, 258, 306, 14, 52, '#4a2f22'); rect(g, 488, 306, 14, 52, '#4a2f22');
  rect(g, 400, 306, 96, 40, '#54382a'); rect(g, 412, 318, 72, 7, '#3e2723');
  circ(g, 448, 322, 4, '#d9a441');
  // open book + quill — DIFF: page text lines count
  g.beginPath(); g.moveTo(330, 292); g.quadraticCurveTo(306, 282, 282, 290);
  g.lineTo(282, 268); g.quadraticCurveTo(306, 260, 330, 270); g.closePath();
  g.fillStyle = '#fdf6e0'; g.fill();
  g.beginPath(); g.moveTo(330, 292); g.quadraticCurveTo(354, 282, 378, 290);
  g.lineTo(378, 268); g.quadraticCurveTo(354, 260, 330, 270); g.closePath();
  g.fillStyle = '#f7ecc8'; g.fill();
  line(g, 330, 270, 330, 292, '#c9b183', 2.4);
  g.strokeStyle = 'rgba(90,70,50,.65)'; g.lineWidth = 2;
  const linesL = v === 0 ? 4 : 3;
  for (let i = 0; i < linesL; i++) line(g, 290, 272 + i * 5.4, 322, 276 + i * 5.4, 'rgba(90,70,50,.65)', 2);
  for (let i = 0; i < 4; i++) line(g, 338, 276 + i * 5.4, 370, 272 + i * 5.4, 'rgba(90,70,50,.65)', 2);
  // inkwell + candle — DIFF: candle flame
  rect(g, 388, 278, 16, 14, '#2b3a4a'); circ(g, 396, 278, 6, '#141c26');
  rect(g, 438, 258, 15, 34, '#f7f0dc'); rect(g, 432, 290, 27, 5, '#b7950b');
  if (v === 0) { ell(g, 445.5, 246, 6, 11, '#f39c3c'); ell(g, 445.5, 250, 3, 6, '#ffe6a8');
    circ(g, 445, 248, 34, 'rgba(255,196,96,.3)'); }
  else { line(g, 445, 258, 445, 250, '#3a2a1c', 2.4);
    g.strokeStyle = 'rgba(200,200,210,.7)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(445, 248); g.bezierCurveTo(440, 238, 450, 232, 445, 222); g.stroke(); }
  // desk lamp — DIFF: shade colour
  line(g, 272, 292, 258, 238, '#2b3a4a', 6); line(g, 258, 238, 284, 222, '#2b3a4a', 6);
  ell(g, 272, 294, 20, 6, '#2b3a4a');
  g.save(); g.translate(292, 224); g.rotate(0.6);
  tri(g, -20, 12, 20, 12, 9, -16, v === 0 ? '#14635d' : '#c0392b');
  rect(g, -9, -20, 18, 6, '#2b3a4a'); g.restore();
  circ(g, 300, 238, 30, 'rgba(255,230,168,.28)');
  // armchair + cat — DIFF: cushion colour
  rr(g, 96, 282, 104, 66, 16); g.fillStyle = '#7a2d3a'; g.fill();
  rr(g, 86, 306, 26, 48, 12); g.fillStyle = '#8e3a48'; g.fill();
  rr(g, 184, 306, 26, 48, 12); g.fillStyle = '#8e3a48'; g.fill();
  rr(g, 112, 316, 72, 30, 10); g.fillStyle = '#93505e'; g.fill();
  rr(g, 128, 292, 40, 34, 8); g.fillStyle = v === 0 ? '#d9a441' : '#14635d'; g.fill();
  cat(g, 148, 344, 0.8, '#3a3a4a');
  // stacked books on floor — DIFF: top book colour
  rect(g, 468, 338, 56, 13, '#1a5276'); rect(g, 474, 326, 46, 12, '#a93226');
  rect(g, 480, 314, 36, 12, v === 0 ? '#1e8449' : '#6c3483');
  // teacup on desk — DIFF: steam
  rect(g, 478, 278, 24, 14, '#fdf6e0'); ell(g, 490, 294, 17, 3.6, '#d8cdb4');
  g.beginPath(); g.arc(504, 285, 6, -1.2, 1.2); g.strokeStyle = '#fdf6e0'; g.lineWidth = 3.4; g.stroke();
  if (v === 0) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.2;
    for (const sx2 of [486, 494]) { g.beginPath(); g.moveTo(sx2, 272);
      g.bezierCurveTo(sx2 - 4, 262, sx2 + 5, 256, sx2, 246); g.stroke(); } }
}

// ============================ SCENE 7 · BAKERY STREET ============================
function drawBakery(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#ffe3b3'], [0.6, '#ffd9a0'], [1, '#f7c489']]));
  circ(g, 66, 54, 25, '#ffdf6b'); circ(g, 66, 54, 40, 'rgba(255,223,107,.35)');
  cloud(g, 250, 44, 0.75, 'rgba(255,248,230,.95)'); cloud(g, 470, 70, 0.6, 'rgba(255,248,230,.9)');
  // background houses
  function house(x, y, w, h, wall, roofC) {
    rect(g, x, y, w, h, wall);
    tri(g, x - 8, y + 2, x + w + 8, y + 2, x + w / 2, y - 34, roofC);
    windowPane(g, x + 14, y + 22, 26, 32, false);
    if (w > 110) windowPane(g, x + w - 40, y + 22, 26, 32, false);
  }
  house(16, 150, 118, 150, '#f2c9a0', '#a55f38');
  house(428, 142, 120, 158, '#e8b4b8', '#7a4a5e');
  // bakery building
  rect(g, 150, 128, 262, 196, '#fdf0d8');
  tri(g, 138, 132, 424, 132, 281, 66, '#b5651d');
  tri(g, 160, 128, 402, 128, 281, 80, '#c97a3a');
  roofTiles(g, 160, 128, 242, '#8a4a1d');
  rect(g, 356, 84, 20, 34, '#b08a6a'); rect(g, 352, 78, 28, 8, '#8a6a4a');
  // sign — DIFF: wheat sheaf vs croissant icon / text
  rr(g, 196, 140, 170, 40, 8); g.fillStyle = '#5a3a1e'; g.fill();
  g.strokeStyle = '#d9a441'; g.lineWidth = 2.5; g.stroke();
  text(g, v === 0 ? 'BAKERY' : 'BAKREY', 292, 161, 27, '#ffe9bd');
  // wheat icon left of sign
  g.strokeStyle = '#f6d365'; g.lineWidth = 2.6;
  line(g, 214, 172, 214, 150, '#f6d365', 2.6);
  for (let i = 0; i < 3; i++) { ell(g, 207, 154 + i * 7, 6, 3.4, '#f6d365');
    ell(g, 221, 154 + i * 7, 6, 3.4, '#f6d365'); }
  // awning — DIFF: stripe count/colour swap
  for (let i = 0; i < 8; i++)
    rect(g, 168 + i * 28.5, 196, 28.5, 26, (i % 2 === 0) === (v === 0) ? '#c0392b' : '#fdf0d8');
  g.beginPath(); g.moveTo(168, 222);
  for (let i = 0; i < 8; i++) g.arc(182.25 + i * 28.5, 222, 14.25, Math.PI, 0, true);
  g.closePath(); g.fillStyle = '#a93226'; g.fill();
  // shop window with bread — DIFF: croissant count
  rect(g, 176, 232, 150, 76, '#7a4a21'); rect(g, 182, 238, 138, 64, '#ffe9c4');
  rect(g, 182, 268, 138, 5, '#c98a4b');
  function loaf(x, y, s, c = '#d99a4e') {
    ell(g, x, y, 17 * s, 10 * s, c);
    g.strokeStyle = 'rgba(120,70,20,.55)'; g.lineWidth = 2;
    for (const o of [-8, 0, 8]) { g.beginPath();
      g.moveTo(x + o * s - 3, y - 6 * s); g.lineTo(x + o * s + 3, y - 1 * s); g.stroke(); }
  }
  loaf(208, 258, 1); loaf(246, 258, 1.1); loaf(286, 258, 0.95);
  const croissants = v === 0 ? 3 : 2;
  for (let i = 0; i < croissants; i++) { const cx = 206 + i * 42, cy = 290;
    g.beginPath(); g.arc(cx, cy, 13, Math.PI * 0.15, Math.PI * 0.85, true);
    g.strokeStyle = '#c97a2e'; g.lineWidth = 9; g.lineCap = 'round'; g.stroke();
    g.beginPath(); g.arc(cx, cy, 13, Math.PI * 0.15, Math.PI * 0.85, true);
    g.strokeStyle = 'rgba(120,70,20,.5)'; g.lineWidth = 2; g.stroke(); }
  // door + OPEN sign — DIFF: OPEN/CLOSED
  rect(g, 344, 226, 52, 98, '#7a4a21'); rect(g, 350, 232, 40, 52, '#bfe3f0');
  line(g, 370, 232, 370, 284, '#7a4a21', 4);
  circ(g, 386, 296, 4, '#d9a441');
  rr(g, 352, 246, 36, 20, 4); g.fillStyle = '#fdf6e0'; g.fill();
  text(g, v === 0 ? 'OPEN' : 'SHUT', 370, 257, 12.5, v === 0 ? '#1e8449' : '#c0392b', 'Arial, sans-serif');
  // street
  rect(g, 0, 324, W, 96, grad(g, 0, 324, 0, 420, [[0, '#c9b18c'], [1, '#a98f66']]));
  g.strokeStyle = 'rgba(90,70,40,.3)'; g.lineWidth = 2;
  for (let x = -20; x < 580; x += 48) line(g, x, 420, x + 34, 326, 'rgba(90,70,40,.3)', 2);
  for (const y of [348, 376, 404]) line(g, 0, y, W, y, 'rgba(90,70,40,.22)', 2);
  // bicycle — DIFF: basket flowers present
  const bx = 96, by = 368;
  g.strokeStyle = '#2b3a4a'; g.lineWidth = 3.4;
  circ(g, bx - 34, by, 21); g.stroke(); circ(g, bx + 38, by, 21); g.stroke();
  g.strokeStyle = '#c0392b'; g.lineWidth = 4;
  line(g, bx - 34, by, bx - 6, by - 30, '#c0392b', 4);
  line(g, bx - 6, by - 30, bx + 30, by - 32, '#c0392b', 4);
  line(g, bx + 30, by - 32, bx + 38, by, '#c0392b', 4);
  line(g, bx - 6, by - 30, bx + 2, by, '#c0392b', 4);
  line(g, bx + 2, by, bx - 34, by, '#c0392b', 4);
  line(g, bx - 6, by - 30, bx - 10, by - 40, '#2b3a4a', 3.4);
  ell(g, bx - 12, by - 42, 11, 4.5, '#5a3a1e');
  line(g, bx + 30, by - 32, bx + 34, by - 44, '#2b3a4a', 3.4);
  line(g, bx + 26, by - 46, bx + 42, by - 44, '#2b3a4a', 3.6);
  // basket
  tri(g, bx + 40, by - 38, bx + 66, by - 38, bx + 60, by - 18, '#c98a4b');
  tri(g, bx + 40, by - 38, bx + 60, by - 18, bx + 46, by - 18, '#b57a3a');
  if (v === 0) for (const [fx, fy, fc] of [[46, -44, '#e77fa2'], [54, -48, '#f6d365'], [61, -43, '#e74c3c']]) {
    circ(g, bx + fx, by + fy, 5.5, fc); circ(g, bx + fx, by + fy, 2, '#fff3c4'); }
  else loaf(bx + 53, by - 42, 0.85);
  // cafe table + umbrella — DIFF: umbrella stripes
  const ux = 452, uy = 330;
  line(g, ux, uy, ux, uy + 58, '#7a6a5e', 4.5);
  for (let i = 0; i < 6; i++) { const a0 = Math.PI + i * Math.PI / 6, a1 = Math.PI + (i + 1) * Math.PI / 6;
    g.beginPath(); g.moveTo(ux, uy - 34);
    g.lineTo(ux + Math.cos(a0) * 66, uy + Math.sin(a0) * 30);
    g.lineTo(ux + Math.cos(a1) * 66, uy + Math.sin(a1) * 30);
    g.closePath(); g.fillStyle = i % 2 ? '#fdf0d8' : (v === 0 ? '#14635d' : '#c0392b'); g.fill(); }
  circ(g, ux, uy - 38, 5, '#d9a441');
  ell(g, ux, uy + 34, 40, 9, '#fdf6e0'); rect(g, ux - 4, uy + 36, 8, 34, '#8a6a42');
  ell(g, ux, uy + 72, 22, 5, '#8a6a42');
  rect(g, ux - 22, uy + 22, 15, 10, '#ffffff'); rect(g, ux + 8, uy + 22, 15, 10, '#ffffff');
  loaf(ux, uy + 24, 0.55);
  // pigeons — DIFF: pigeon count
  function pigeon(x, y, flip) {
    ell(g, x, y, 13, 9, '#8d99ae'); circ(g, x + 11 * flip, y - 8, 6.5, '#6d7a8e');
    tri(g, x + 16 * flip, y - 8, x + 23 * flip, y - 6, x + 16 * flip, y - 4, '#e67e22');
    ell(g, x - 2, y - 1, 8, 5.5, '#a5b3c4');
    tri(g, x - 12 * flip, y - 2, x - 24 * flip, y - 8, x - 13 * flip, y + 4, '#6d7a8e');
    line(g, x - 3, y + 8, x - 3, y + 14, '#c0392b', 2); line(g, x + 4, y + 8, x + 4, y + 14, '#c0392b', 2);
  }
  pigeon(238, 384, 1); pigeon(282, 396, -1);
  if (v === 0) pigeon(326, 382, 1);
  // chalkboard menu — DIFF: price
  rr(g, 168, 336, 52, 62, 4); g.fillStyle = '#2f3e36'; g.fill();
  g.strokeStyle = '#8a6a42'; g.lineWidth = 4; g.stroke();
  text(g, 'MENU', 194, 350, 13, '#fdf6e0', 'Arial, sans-serif');
  g.strokeStyle = 'rgba(253,246,224,.75)'; g.lineWidth = 2;
  line(g, 178, 362, 204, 362, 'rgba(253,246,224,.75)', 2);
  line(g, 178, 372, 198, 372, 'rgba(253,246,224,.75)', 2);
  text(g, v === 0 ? '$4' : '$5', 194, 388, 16, '#f6d365', 'Arial, sans-serif');
  // planters
  for (const px of [36, 516]) {
    tri(g, px - 18, 330, px + 18, 330, px + 12, 358, '#b5651d');
    tri(g, px - 18, 330, px + 12, 358, px - 12, 358, '#c97a3a');
    circ(g, px, 318, 17, '#5d8f45'); circ(g, px - 12, 326, 11, '#4e7a3a'); circ(g, px + 12, 326, 11, '#6ba354');
    for (const [fx, fy] of [[-8, 312], [6, 308], [12, 322], [-14, 324]])
      circ(g, px + fx, fy, 3.6, '#e77fa2');
  }
}

// ============================ SCENE 8 · OBSERVATORY ============================
function drawObservatory(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#10142e'], [0.6, '#1e2a52'], [1, '#31457a']]));
  const r = rng(99); g.fillStyle = '#ffffff';
  for (let i = 0; i < 150; i++) { g.globalAlpha = 0.3 + r() * 0.7;
    const s = r() > 0.92 ? 3 : 1.8; g.fillRect(r() * W, r() * 300, s, s); }
  g.globalAlpha = 1;
  // milky way band
  g.save(); g.translate(280, 120); g.rotate(-0.5);
  const mw = g.createLinearGradient(0, -46, 0, 46);
  mw.addColorStop(0, 'rgba(200,215,255,0)'); mw.addColorStop(0.5, 'rgba(200,215,255,.20)');
  mw.addColorStop(1, 'rgba(200,215,255,0)');
  g.fillStyle = mw; g.fillRect(-380, -46, 760, 92); g.restore();
  // constellation — DIFF: one star missing
  const stars = [[70, 70], [118, 48], [164, 84], [210, 60], [246, 102], [296, 84]];
  g.strokeStyle = 'rgba(180,205,255,.55)'; g.lineWidth = 1.6;
  g.beginPath();
  stars.forEach(([sx, sy], i) => { if (v === 1 && i === 3) return;
    i === 0 || (v === 1 && i === 4) ? g.moveTo(sx, sy) : g.lineTo(sx, sy); });
  g.stroke();
  stars.forEach(([sx, sy], i) => { if (v === 1 && i === 3) return;
    circ(g, sx, sy, 9, 'rgba(200,220,255,.3)'); circ(g, sx, sy, 3.6, '#eef4ff'); });
  // ringed planet — DIFF: ring tilt
  const px = 462, py = 86;
  circ(g, px, py, 30, grad(g, px - 30, py - 30, px + 30, py + 30, [[0, '#f2c48d'], [1, '#c97a4a']]));
  g.save(); g.beginPath(); g.arc(px, py, 30, 0, 7); g.clip();
  for (const [oy, c] of [[-14, 'rgba(160,90,40,.5)'], [-2, 'rgba(255,230,190,.55)'], [11, 'rgba(160,90,40,.45)']])
    rect(g, px - 30, py + oy, 60, 7, c);
  g.restore();
  g.save(); g.translate(px, py); g.rotate(v === 0 ? -0.32 : 0.18);
  g.beginPath(); g.ellipse(0, 0, 54, 14, 0, 0, 7);
  g.strokeStyle = 'rgba(240,214,170,.9)'; g.lineWidth = 7; g.stroke();
  g.beginPath(); g.ellipse(0, 0, 66, 17.5, 0, 0, 7);
  g.strokeStyle = 'rgba(240,214,170,.4)'; g.lineWidth = 4; g.stroke();
  g.restore();
  circ(g, px + 66, py + 44, 8, '#c9d4e8'); circ(g, px + 63, py + 41, 2.4, '#a9b8d0');
  // shooting star — DIFF: present only left
  if (v === 0) { const gr = g.createLinearGradient(120, 150, 210, 108);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, '#ffffff');
    g.strokeStyle = gr; g.lineWidth = 3.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(120, 150); g.lineTo(208, 109); g.stroke();
    circ(g, 210, 108, 4, '#ffffff'); circ(g, 210, 108, 10, 'rgba(255,255,255,.35)'); }
  // hills
  g.beginPath(); g.moveTo(0, 330); g.quadraticCurveTo(160, 288, 330, 322);
  g.quadraticCurveTo(470, 348, 560, 326); g.lineTo(560, 420); g.lineTo(0, 420); g.closePath();
  g.fillStyle = '#1c2b47'; g.fill();
  g.beginPath(); g.moveTo(0, 372); g.quadraticCurveTo(220, 342, 560, 368);
  g.lineTo(560, 420); g.lineTo(0, 420); g.closePath(); g.fillStyle = '#152238'; g.fill();
  // observatory dome — DIFF: slit open/closed + telescope angle
  const ox = 178, oy = 330;
  rect(g, ox - 86, oy - 66, 172, 72, '#8d99ae');
  for (let i = 0; i < 5; i++) line(g, ox - 86, oy - 52 + i * 15, ox + 86, oy - 52 + i * 15, 'rgba(40,55,80,.35)', 2.4);
  windowPane(g, ox - 62, oy - 46, 30, 36, true);
  rect(g, ox + 26, oy - 44, 34, 50, '#3a4a63'); circ(g, ox + 52, oy - 18, 3.6, '#d9a441');
  g.beginPath(); g.arc(ox, oy - 66, 88, Math.PI, 0); g.closePath();
  g.fillStyle = grad(g, ox - 88, oy - 154, ox + 88, oy - 66, [[0, '#c9d4e8'], [1, '#7d8fae']]); g.fill();
  g.strokeStyle = 'rgba(50,70,105,.4)'; g.lineWidth = 2;
  for (const a of [0.35, 0.7, 1.05, 1.4, 1.75, 2.1, 2.45]) {
    g.beginPath(); g.moveTo(ox, oy - 66);
    g.lineTo(ox + Math.cos(Math.PI + a) * 88, oy - 66 + Math.sin(Math.PI + a) * 88); g.stroke(); }
  // dome slit
  g.save(); g.beginPath(); g.arc(ox, oy - 66, 88, Math.PI, 0); g.closePath(); g.clip();
  if (v === 0) { g.save(); g.translate(ox + 30, oy - 66); g.rotate(0.42);
    rect(g, -13, -96, 26, 100, '#0d1226'); g.restore(); }
  g.restore();
  // telescope poking out (only when slit open) vs parked silhouette
  g.save(); g.translate(ox + 34, oy - 96); g.rotate(v === 0 ? -0.72 : -0.25);
  rr(g, -12, -58, 24, 72, 8); g.fillStyle = '#d9a441'; g.fill();
  rect(g, -15, -64, 30, 12, '#8a6a1e'); rect(g, -8, 12, 16, 12, '#5a4a2b');
  circ(g, 0, -58, 7, '#aee2f5'); g.restore();
  circ(g, ox + 34, oy - 92, 10, '#3a4a63');
  // small annex + antenna — DIFF: blinking light colour
  rect(g, 330, 306, 96, 52, '#6d7f9e'); tri(g, 322, 308, 434, 308, 378, 278, '#4a5a78');
  windowPane(g, 346, 320, 28, 28, true); windowPane(g, 388, 320, 28, 28, v === 0);
  line(g, 408, 284, 408, 232, '#8d99ae', 3.4);
  line(g, 392, 250, 424, 250, '#8d99ae', 2.6); line(g, 396, 264, 420, 264, '#8d99ae', 2.6);
  circ(g, 408, 228, 5.5, v === 0 ? '#ff5252' : '#69f0ae');
  circ(g, 408, 228, 13, v === 0 ? 'rgba(255,82,82,.3)' : 'rgba(105,240,174,.3)');
  // pines silhouettes
  function pineDark(x, y, s) {
    rect(g, x - 3.4 * s, y - 14 * s, 7 * s, 16 * s, '#0d1830');
    for (let i = 0; i < 3; i++) { const w = (46 - i * 12) * s, ty = y - 12 * s - i * 26 * s;
      tri(g, x - w / 2, ty, x + w / 2, ty, x, ty - 38 * s, '#12233f'); }
  }
  pineDark(36, 388, 1.15); pineDark(78, 402, 0.85); pineDark(478, 392, 1.2);
  pineDark(524, 404, 0.9); pineDark(448, 406, 0.7);
  // path with lanterns — DIFF: one path lantern dark
  g.beginPath(); g.moveTo(238, 420); g.quadraticCurveTo(252, 386, 224, 360);
  g.lineTo(252, 356); g.quadraticCurveTo(282, 388, 296, 420); g.closePath();
  g.fillStyle = '#24365a'; g.fill();
  const pathLamps = [[232, 398], [246, 376], [268, 398]];
  pathLamps.forEach(([lx2, ly2], i) => {
    rect(g, lx2 - 2.4, ly2 - 16, 5, 18, '#0d1830');
    const on = !(v === 1 && i === 1);
    if (on) circ(g, lx2, ly2 - 22, 17, 'rgba(255,214,130,.4)');
    circ(g, lx2, ly2 - 22, 6, on ? '#ffe6a8' : '#43536e');
  });
  // astronomer with tripod scope — DIFF: hat colour
  const ax = 356, ay = 398;
  circ(g, ax, ay - 40, 9, '#e8b98a');
  ell(g, ax, ay - 47, 13, 4, v === 0 ? '#c0392b' : '#f6d365');
  rect(g, ax - 8, ay - 57, 16, 10, v === 0 ? '#c0392b' : '#f6d365');
  rr(g, ax - 10, ay - 32, 20, 30, 7); g.fillStyle = '#31457a'; g.fill();
  rect(g, ax - 9, ay - 3, 7, 16, '#1c2b47'); rect(g, ax + 3, ay - 3, 7, 16, '#1c2b47');
  g.save(); g.translate(ax + 26, ay - 34); g.rotate(-0.6);
  rr(g, -6, -30, 12, 38, 5); g.fillStyle = '#c9d4e8'; g.fill();
  rect(g, -8, -34, 16, 7, '#7d8fae'); g.restore();
  line(g, ax + 26, ay - 26, ax + 14, ay + 12, '#8d99ae', 3);
  line(g, ax + 26, ay - 26, ax + 38, ay + 12, '#8d99ae', 3);
  line(g, ax + 26, ay - 26, ax + 26, ay + 12, '#8d99ae', 3);
  // comet / UFO easter egg — DIFF: saucer lights
  const ux2 = 96, uy2 = 196;
  ell(g, ux2, uy2, 34, 11, '#9fb4d0'); ell(g, ux2, uy2 - 9, 17, 10, '#c9e8f7');
  circ(g, ux2 - 5, uy2 - 12, 4.5, '#7fb3c8');
  for (let i = 0; i < 5; i++)
    circ(g, ux2 - 24 + i * 12, uy2 + 4, 3.4, v === 0 ? '#ffe6a8' : (i % 2 ? '#ff8a80' : '#ffe6a8'));
  const beam = g.createLinearGradient(0, uy2 + 8, 0, uy2 + 66);
  beam.addColorStop(0, 'rgba(190,240,255,.4)'); beam.addColorStop(1, 'rgba(190,240,255,0)');
  g.beginPath(); g.moveTo(ux2 - 14, uy2 + 8); g.lineTo(ux2 + 14, uy2 + 8);
  g.lineTo(ux2 + 30, uy2 + 66); g.lineTo(ux2 - 30, uy2 + 66); g.closePath();
  g.fillStyle = beam; g.fill();
}

// ============================ SCENE 9 · MAPLE STATION ============================
function drawStation(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#a8d8f0'], [0.55, '#f2e2b6'], [1, '#f7c98b']]));
  circ(g, 492, 58, 30, '#ffd66e'); circ(g, 492, 58, 42, 'rgba(255,214,110,.35)');
  cloud(g, 110, 52, 0.9); cloud(g, 330, 38, 0.7);
  // distant hills
  tri(g, -20, 210, 130, 96, 280, 210, '#8fb573'); tri(g, 190, 210, 360, 84, 540, 210, '#7aa763');
  tri(g, 330, 108, 360, 84, 392, 108, '#ffffff');
  tree(g, 42, 238, 0.8, '#4e7d46'); tree(g, 528, 244, 0.7, '#5d8a4f');
  // station building
  rect(g, 92, 150, 250, 128, '#f3e2c2'); rect(g, 92, 150, 250, 10, '#d9b77c');
  tri(g, 76, 152, 217, 92, 358, 152, '#8e3b2f'); roofTiles(g, 96, 146, 242, '#74301f');
  rect(g, 206, 76, 22, 34, '#a0522d'); // chimney
  if (!v) { ell(g, 224, 62, 13, 9, 'rgba(255,255,255,.85)'); ell(g, 240, 48, 17, 11, 'rgba(255,255,255,.7)'); }
  else { ell(g, 224, 62, 13, 9, 'rgba(255,255,255,.85)'); }
  // sign (diff: spelling)
  rr(g, 132, 104, 170, 30, 6); g.fillStyle = '#5a3d22'; g.fill();
  text(g, v ? 'MAPLE STATOIN' : 'MAPLE STATION', 217, 120, 17, '#ffe9bd');
  // clock (diff: time)
  circ(g, 140, 186, 24, '#fff8ea'); g.strokeStyle = '#5a3d22'; g.lineWidth = 4;
  g.beginPath(); g.arc(140, 186, 24, 0, 7); g.stroke();
  const ha = v ? 2.2 : -0.9, ma = v ? 0.6 : 2.4;
  line(g, 140, 186, 140 + Math.sin(ha) * 13, 186 - Math.cos(ha) * 13, '#2b2118', 3.5);
  line(g, 140, 186, 140 + Math.sin(ma) * 18, 186 - Math.cos(ma) * 18, '#2b2118', 2.5);
  circ(g, 140, 186, 3, '#c0392b');
  windowPane(g, 196, 168, 44, 52, true); windowPane(g, 272, 168, 44, 52, false);
  rect(g, 196, 232, 44, 46, '#7a4a21'); circ(g, 232, 256, 3.5, '#ffd66e');
  // poster (diff: price)
  rr(g, 292, 226, 40, 48, 4); g.fillStyle = '#fdf3dc'; g.fill();
  g.strokeStyle = '#c9a45c'; g.lineWidth = 2; g.stroke();
  text(g, 'DAY', 312, 238, 11, '#8e3b2f'); text(g, 'TRIP', 312, 250, 11, '#8e3b2f');
  text(g, v ? '$8' : '$5', 312, 264, 14, '#14635d');
  // platform + tracks
  rect(g, 0, 278, W, 34, '#cbb490'); rect(g, 0, 278, W, 6, '#a98f63');
  rect(g, 0, 348, W, 72, '#8a7355');
  for (let x = 6; x < W; x += 34) rect(g, x, 372, 22, 8, '#6b5136');
  line(g, 0, 368, W, 368, '#d9d9d9', 4); line(g, 0, 388, W, 388, '#d9d9d9', 4);
  // train
  rr(g, 356, 252, 188, 84, 14); g.fillStyle = '#14635d'; g.fill();
  rect(g, 356, 316, 188, 20, '#0e4a45'); rect(g, 356, 252, 188, 12, '#d9a441');
  for (let i = 0; i < 4; i++) {
    const lit = i === 1 ? !v : i % 2 === 0; // diff: middle window dark
    windowPane(g, 372 + i * 44, 274, 32, 34, lit);
  }
  circ(g, 392, 344, 15, '#2b2118'); circ(g, 392, 344, 6, '#9a9a9a');
  circ(g, 508, 344, 15, '#2b2118'); circ(g, 508, 344, 6, '#9a9a9a');
  lantern(g, 352, 238, 11, '#e74c3c');
  // signal (diff: colour)
  rect(g, 508, 168, 7, 86, '#5a3d22'); rr(g, 496, 138, 32, 44, 8); g.fillStyle = '#2b2118'; g.fill();
  circ(g, 512, 150, 8, v ? '#e74c3c' : '#5a2d25'); circ(g, 512, 168, 8, v ? '#274d2d' : '#27ae60');
  // bench, cat (diff: turned), suitcases (diff: one gone)
  rect(g, 404, 330, 92, 8, '#7a4a21'); rect(g, 410, 338, 8, 22, '#5a3d22'); rect(g, 480, 338, 8, 22, '#5a3d22');
  cat(g, 452, 318, 0.72, '#e67e22', v ? -1 : 1);
  rr(g, 52, 322, 42, 34, 6); g.fillStyle = '#8e3b2f'; g.fill(); rect(g, 68, 312, 12, 12, '#5a3d22');
  if (!v) { rr(g, 102, 332, 34, 26, 5); g.fillStyle = '#14635d'; g.fill(); rect(g, 114, 324, 10, 10, '#5a3d22'); }
  // birds
  const bird = (x, y) => { g.strokeStyle = '#4a3a28'; g.lineWidth = 2.2; g.beginPath();
    g.arc(x - 7, y, 7, Math.PI * 1.15, Math.PI * 1.9); g.stroke();
    g.beginPath(); g.arc(x + 7, y, 7, Math.PI * 1.1, Math.PI * 1.85); g.stroke(); };
  bird(404, 74); bird(448, 96); if (!v) bird(368, 52);
}

// ============================ SCENE 10 · THE AQUARIUM ============================
function drawAquarium(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#7fd4e8'], [0.5, '#2e8fb8'], [1, '#14557e']]));
  // light rays
  g.fillStyle = 'rgba(255,255,255,.13)';
  for (const x of [70, 210, 360, 470]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 42, 0);
    g.lineTo(x + 96, H); g.lineTo(x + 6, H); g.closePath(); g.fill(); }
  const R = rng(77);
  for (let i = 0; i < 46; i++) circ(g, R() * W, R() * 330, 1.6 + R() * 2.4, 'rgba(255,255,255,.5)');
  // sand + rocks
  ell(g, 280, 452, 360, 62, '#eed9a4');
  ell(g, 86, 392, 66, 26, '#8d99a6'); ell(g, 486, 398, 78, 30, '#7c8a99'); ell(g, 300, 410, 52, 18, '#9fb0bd');
  // seaweed
  const weed = (x, h, c) => { g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, 420); g.quadraticCurveTo(x - 16, 420 - h * 0.55, x + 8, 420 - h); g.stroke(); };
  weed(40, 120, '#1e8a5a'); weed(62, 88, '#27ae60'); weed(522, 132, '#1e8a5a'); weed(498, 92, '#2ecc71');
  // coral (diff: colour of left coral)
  const coral = (x, y, c) => { g.strokeStyle = c; g.lineWidth = 8; g.lineCap = 'round';
    for (const [dx, dy] of [[-22, -34], [0, -48], [22, -30], [-10, -22], [12, -20]]) {
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.4, y + dy * 0.6, x + dx, y + dy); g.stroke();
      circ(g, x + dx, y + dy, 5, c); } };
  coral(112, 404, v ? '#9b59b6' : '#ff7f6b'); coral(452, 410, '#ff9f43');
  // treasure chest (diff: lid open with gold / shut)
  rr(g, 238, 368, 84, 44, 6); g.fillStyle = '#7a4a21'; g.fill();
  rect(g, 238, 384, 84, 7, '#5a3d22'); rect(g, 272, 368, 16, 44, '#d9a441');
  circ(g, 280, 392, 7, '#ffd66e');
  if (!v) { g.save(); g.translate(238, 368); g.rotate(-0.62); rr(g, 0, -20, 84, 22, 8);
    g.fillStyle = '#8e5a2b'; g.fill(); g.restore();
    for (const [x, y] of [[252, 362], [276, 354], [300, 362], [264, 368], [290, 368]]) circ(g, x, y, 8, '#ffd66e'); }
  else { rr(g, 238, 346, 84, 24, 10); g.fillStyle = '#8e5a2b'; g.fill(); rect(g, 272, 346, 16, 24, '#d9a441'); }
  // starfish (diff: one missing)
  const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.fill(); };
  star(168, 398, 17, '#ff9f43'); if (!v) star(392, 404, 14, '#e77fa2'); star(70, 352, 11, '#f6d365');
  // big striped fish (diff: stripe colour)
  const fish = (x, y, s, body, stripe, flip = 1) => { g.save(); g.translate(x, y); g.scale(flip * s, s);
    ell(g, 0, 0, 34, 20, body); tri(g, -30, 0, -52, -18, -52, 18, stripe);
    g.fillStyle = stripe; for (const dx of [-14, 2, 16]) { g.beginPath();
      g.ellipse(dx, 0, 6, 19 - Math.abs(dx) * 0.35, 0, 0, 7); g.fill(); }
    circ(g, 22, -5, 4, '#123'); circ(g, 23.5, -6.5, 1.4, '#fff');
    ell(g, -2, 12, 10, 5, stripe); g.restore(); };
  fish(150, 150, 1.15, '#ffb84d', v ? '#14635d' : '#e74c3c');
  fish(430, 110, 0.8, '#4d96ff', '#ffe9bd', -1);
  fish(478, 210, 0.62, '#e77fa2', '#fff', -1);
  fish(96, 252, 0.66, '#2ecc71', '#14557e');
  // turtle (diff: shell spots)
  ell(g, 316, 196, 46, 30, '#3d9970'); ell(g, 316, 190, 36, 22, '#2e7d5b');
  if (!v) for (const [x, y] of [[296, 182], [322, 176], [340, 192], [308, 200]]) circ(g, x, y, 6, '#f6d365');
  circ(g, 368, 186, 13, '#57b98a'); circ(g, 372, 182, 2.6, '#123');
  ell(g, 286, 222, 16, 8, '#57b98a'); ell(g, 348, 222, 16, 8, '#57b98a');
  // jellyfish (diff: one missing)
  const jelly = (x, y, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 20, Math.PI, 0); g.fill();
    g.strokeStyle = c; g.lineWidth = 3.4; g.lineCap = 'round';
    for (const dx of [-14, -5, 5, 14]) { g.beginPath(); g.moveTo(x + dx, y + 2);
      g.quadraticCurveTo(x + dx - 6, y + 24, x + dx + 3, y + 44); g.stroke(); }
    circ(g, x - 6, y - 8, 2.4, 'rgba(18,40,60,.65)'); circ(g, x + 6, y - 8, 2.4, 'rgba(18,40,60,.65)'); };
  jelly(252, 76, 'rgba(231,127,162,.9)'); if (!v) jelly(356, 58, 'rgba(155,89,182,.85)');
  // bubble column from chest (diff: stops)
  if (!v) for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.8;
    g.beginPath(); g.arc(280 + (i % 2 ? 9 : -8), 330 - i * 30, 5 + i, 0, 7); g.stroke(); }
  // plaque
  rr(g, 196, 14, 168, 30, 8); g.fillStyle = 'rgba(10,50,80,.72)'; g.fill();
  text(g, v ? 'REEF · 9 SPECIES' : 'REEF · 8 SPECIES', 280, 30, 14, '#dff6ff');
}

// ============================ SCENE 11 · LAKESIDE CAMP ============================
function drawCamp(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#101c3f'], [0.6, '#27406e'], [1, '#3a5a7d']]));
  const R = rng(41);
  for (let i = 0; i < 90; i++) circ(g, R() * W, R() * 240, R() * 1.7 + 0.5, 'rgba(255,255,255,.85)');
  // moon (diff: crescent / full)
  circ(g, 482, 62, 27, '#f7ead0');
  if (!v) circ(g, 496, 54, 23, '#16264d');
  else { circ(g, 472, 56, 5, '#e2d2ae'); circ(g, 490, 72, 4, '#e2d2ae'); }
  tri(g, -30, 262, 150, 118, 330, 262, '#1d3350'); tri(g, 240, 262, 420, 132, 600, 262, '#243d5e');
  tri(g, 128, 140, 150, 118, 174, 140, '#dfeaf5'); tri(g, 400, 152, 420, 132, 442, 152, '#dfeaf5');
  // pines
  const pine = (x, y, s) => { rect(g, x - 4 * s, y - 26 * s, 8 * s, 26 * s, '#4a3220');
    for (let i = 0; i < 3; i++) tri(g, x - (34 - i * 8) * s, y - (18 + i * 26) * s,
      x, y - (66 + i * 26) * s, x + (34 - i * 8) * s, y - (18 + i * 26) * s, i % 2 ? '#1e4d3a' : '#256048'); };
  pine(44, 300, 1.15); pine(104, 286, 0.85); pine(512, 296, 1.05); pine(462, 280, 0.75); pine(150, 272, 0.6);
  // owl on branch (diff: eyes shut)
  line(g, 60, 196, 128, 182, '#4a3220', 7);
  ell(g, 96, 164, 17, 22, '#8a6a4a'); circ(g, 96, 146, 15, '#a07c55');
  tri(g, 84, 136, 88, 124, 94, 134, '#8a6a4a'); tri(g, 98, 134, 105, 124, 108, 136, '#8a6a4a');
  if (!v) { circ(g, 90, 146, 5, '#ffe9bd'); circ(g, 102, 146, 5, '#ffe9bd');
    circ(g, 90, 146, 2.4, '#222'); circ(g, 102, 146, 2.4, '#222'); }
  else { line(g, 85, 146, 95, 146, '#2b2118', 2.6); line(g, 97, 146, 107, 146, '#2b2118', 2.6); }
  tri(g, 92, 152, 100, 152, 96, 158, '#e67e22');
  // ground + lake
  rect(g, 0, 292, W, 128, '#1c3a34');
  ell(g, 420, 386, 168, 40, '#2e6b8f'); ell(g, 420, 380, 150, 30, '#3a86ad');
  if (!v) { ell(g, 482, 372, 20, 6, 'rgba(247,234,208,.75)'); ell(g, 482, 386, 13, 4, 'rgba(247,234,208,.5)'); }
  // canoe (diff: colour)
  g.fillStyle = v ? '#c0392b' : '#b9772e'; g.beginPath();
  g.moveTo(330, 372); g.quadraticCurveTo(420, 404, 512, 372); g.quadraticCurveTo(420, 388, 330, 372);
  g.fill(); rect(g, 396, 368, 48, 7, '#7a4a21');
  line(g, 452, 366, 486, 338, '#7a4a21', 5); ell(g, 490, 334, 8, 13, '#d9a441');
  // tent (diff: door glowing open / shut)
  tri(g, 150, 348, 238, 238, 326, 348, '#d96f32');
  tri(g, 238, 238, 326, 348, 282, 348, '#b95524');
  line(g, 150, 348, 238, 238, '#8e3b2f', 4); line(g, 238, 238, 326, 348, '#8e3b2f', 4);
  if (!v) { tri(g, 214, 348, 238, 282, 262, 348, '#ffd66e');
    const gr = g.createRadialGradient(238, 330, 4, 238, 330, 86);
    gr.addColorStop(0, 'rgba(255,205,110,.5)'); gr.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(238, 330, 86, 0, 7); g.fill(); }
  else tri(g, 214, 348, 238, 282, 262, 348, '#7a3a1e');
  line(g, 238, 238, 238, 224, '#d9d9d9', 3); tri(g, 238, 224, 262, 230, 238, 237, '#e74c3c');
  // campfire + logs + marshmallow
  ell(g, 140, 384, 44, 13, '#3a2c20');
  for (const a of [-0.5, 0.1, 0.6]) { g.save(); g.translate(140, 378); g.rotate(a);
    rr(g, -34, -6, 68, 12, 6); g.fillStyle = '#6b4423'; g.fill(); g.restore(); }
  tri(g, 118, 382, 140, 322, 162, 382, '#e67e22'); tri(g, 128, 382, 140, 340, 152, 382, '#f6d365');
  tri(g, 134, 382, 140, 356, 146, 382, '#fff3d6');
  const gr2 = g.createRadialGradient(140, 366, 4, 140, 366, 92);
  gr2.addColorStop(0, 'rgba(255,170,80,.45)'); gr2.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = gr2; g.beginPath(); g.arc(140, 366, 92, 0, 7); g.fill();
  line(g, 196, 396, 156, 352, '#8a6a4a', 3.4);
  if (!v) { rr(g, 146, 338, 17, 15, 6); g.fillStyle = '#fff8ea'; g.fill(); }
  // backpack (diff: colour), mug
  rr(g, 330, 330, 38, 46, 12); g.fillStyle = v ? '#4d96ff' : '#27ae60'; g.fill();
  rr(g, 338, 350, 22, 18, 6); g.fillStyle = 'rgba(0,0,0,.22)'; g.fill();
  rect(g, 88, 398, 18, 14, '#c0392b'); g.strokeStyle = '#c0392b'; g.lineWidth = 3;
  g.beginPath(); g.arc(109, 405, 6, -1.2, 1.2); g.stroke();
  // deer silhouette (diff: antlers)
  g.fillStyle = '#0f2038'; ell(g, 392, 272, 30, 17, '#0f2038');
  line(g, 416, 264, 432, 240, '#0f2038', 11); ell(g, 438, 236, 13, 8, '#0f2038');
  for (const dx of [-20, -8, 14, 24]) line(g, 392 + dx, 284, 392 + dx, 308, '#0f2038', 6);
  line(g, 364, 262, 352, 248, '#0f2038', 7);
  if (!v) { g.strokeStyle = '#0f2038'; g.lineWidth = 3.4; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(434, 230);
      g.quadraticCurveTo(434 + s * 12, 208, 434 + s * 20, 196); g.stroke();
      line(g, 434 + s * 9, 214, 434 + s * 20, 208, '#0f2038', 3);
      line(g, 434 + s * 15, 204, 434 + s * 26, 200, '#0f2038', 3); } }
  // fireflies (same in both pictures — a decoy sparkle)
  const flies = [[210, 300], [300, 322], [84, 316], [366, 330], [262, 286], [470, 318]];
  flies.forEach(([x, y]) => {
    circ(g, x, y, 7, 'rgba(246,211,101,.35)'); circ(g, x, y, 2.6, '#f6d365'); });
}

// ============================ SCENE 12 · LANTERN FESTIVAL ============================
function drawFestival(g, v) {
  rect(g, 0, 0, W, H, grad(g, 0, 0, 0, H, [[0, '#2b1b4d'], [0.55, '#6d2a5e'], [1, '#c65b4e']]));
  const R = rng(99);
  for (let i = 0; i < 70; i++) circ(g, R() * W, R() * 200, R() * 1.5 + 0.5, 'rgba(255,255,255,.8)');
  circ(g, 70, 56, 24, '#f7ead0'); circ(g, 62, 50, 4.5, '#e2d2ae');
  // fireworks (diff: big burst colour)
  const burst = (x, y, r, c) => { g.strokeStyle = c; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2;
      line(g, x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35,
        x + Math.cos(a) * r, y + Math.sin(a) * r, c, 3);
      circ(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 3, c); }
    circ(g, x, y, 5, '#fff3d6'); };
  burst(392, 84, 52, v ? '#2ecc71' : '#f6d365'); burst(512, 150, 34, '#e77fa2'); burst(196, 66, 30, '#4d96ff');
  // pagoda
  const tier = (x, y, w) => { rect(g, x - w / 2 + 12, y, w - 24, 34, '#7a2d3a');
    tri(g, x - w / 2, y + 4, x, y - 20, x + w / 2, y + 4, '#3a2340');
    lantern(g, x - w / 2 + 4, y + 12, 7, '#e74c3c', false);
    lantern(g, x + w / 2 - 4, y + 12, 7, '#e74c3c', false); };
  tier(96, 236, 118); tier(96, 186, 96); tier(96, 140, 74);
  line(g, 96, 120, 96, 98, '#d9a441', 4); circ(g, 96, 94, 6, '#ffd66e');
  windowPane(g, 82, 248, 28, 20, true);
  windowPane(g, 82, 198, 28, 20, !v); // diff: middle window dark
  windowPane(g, 84, 152, 24, 18, true);
  // banner between poles (diff: spelling)
  rect(g, 196, 150, 7, 118, '#4a2c3a'); rect(g, 478, 150, 7, 118, '#4a2c3a');
  rr(g, 228, 158, 224, 40, 8); g.fillStyle = '#c0392b'; g.fill();
  g.strokeStyle = '#ffd66e'; g.lineWidth = 2.4; g.stroke();
  text(g, v ? 'LANTERN FESTIVEL' : 'LANTERN FESTIVAL', 340, 179, 19, '#ffe9bd');
  lantern(g, 214, 172, 13, '#f39c3c'); lantern(g, 466, 172, 13, '#f39c3c');
  // string lanterns
  g.strokeStyle = 'rgba(255,233,189,.55)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(150, 214); g.quadraticCurveTo(340, 252, 530, 214); g.stroke();
  const cols = ['#e74c3c', '#f6d365', '#27ae60', '#e77fa2', '#4d96ff'];
  for (let i = 0; i < 9; i++) { const t = i / 8, x = 168 + t * 344;
    const y = 222 + Math.sin(t * Math.PI) * 17;
    lantern(g, x, y + 12, 10, i === 4 && v ? '#8e44ad' : cols[i % 5], false); } // diff: centre lantern
  // river
  rect(g, 0, 318, W, 102, grad(g, 0, 318, 0, H, [[0, '#7d3a63'], [1, '#2b1b4d']]));
  for (let i = 0; i < 26; i++) { const x = R() * W, y = 330 + R() * 80;
    line(g, x, y, x + 16 + R() * 26, y, 'rgba(255,205,150,.4)', 2.4); }
  // arched bridge + crowd
  g.fillStyle = '#4a2c3a'; g.beginPath();
  g.moveTo(120, 330); g.quadraticCurveTo(340, 252, 560, 330); g.lineTo(560, 348);
  g.quadraticCurveTo(340, 276, 120, 348); g.closePath(); g.fill();
  g.strokeStyle = '#ffd66e'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(120, 330); g.quadraticCurveTo(340, 252, 560, 330); g.stroke();
  for (let i = 0; i < 7; i++) { const t = 0.12 + i * 0.13, x = 120 + t * 440;
    const y = 330 - Math.sin(t * Math.PI) * 52;
    circ(g, x, y - 16, 7, '#2b1b2e'); rect(g, x - 6, y - 10, 12, 16, ['#c0392b', '#14635d', '#d9a441'][i % 3]); }
  // dragon boat (diff: sail emblem + dragon eye)
  g.fillStyle = '#8e3b2f'; g.beginPath();
  g.moveTo(196, 378); g.quadraticCurveTo(300, 408, 408, 378); g.quadraticCurveTo(300, 392, 196, 378); g.fill();
  rect(g, 294, 306, 7, 66, '#5a3d22');
  tri(g, 301, 308, 301, 368, 356, 368, '#fdf3dc');
  if (!v) { lantern(g, 326, 344, 15, '#e74c3c', false); }
  else { circ(g, 326, 344, 15, '#14635d'); text(g, '福', 326, 345, 17, '#ffe9bd'); }
  ell(g, 196, 366, 22, 13, '#27ae60'); tri(g, 182, 354, 172, 336, 192, 348, '#f6d365');
  tri(g, 198, 352, 198, 334, 210, 348, '#e74c3c');
  circ(g, 188, 362, 5, '#fff'); circ(g, 188, 362, v ? 1.4 : 2.8, '#222');
  line(g, 176, 374, 158, 380, '#e74c3c', 4);
  lantern(g, 412, 366, 11, '#f39c3c');
  // floating lanterns (diff: one missing)
  const float1 = (x, y, s) => { ell(g, x, y, 17 * s, 8 * s, '#f7c98b');
    ell(g, x, y - 5 * s, 9 * s, 9 * s, '#ffd66e'); circ(g, x, y - 6 * s, 3.4 * s, '#ff9f43');
    ell(g, x, y + 10 * s, 13 * s, 3.4 * s, 'rgba(255,214,110,.45)'); };
  float1(96, 372, 1); float1(478, 392, 1.15); float1(150, 402, 0.8);
  if (!v) float1(516, 352, 0.85);
}

// ============================ LEVEL TABLE ============================
// diffs: centre + radius in logical coords, label shown when found.
export const LEVELS = [
  { id: 'tea-house', name: '1 · The Tea House', sub: 'Sunset, steam & one sly cat', time: 180,
    draw: drawTeaHouse, diffs: [
      { x: 290, y: 176, r: 34, label: 'The sign now reads “wine house”' },
      { x: 290, y: 226, r: 30, label: 'Middle lantern turned green' },
      { x: 382, y: 257, r: 36, label: 'Right window lit up' },
      { x: 76, y: 326, r: 24, label: 'A teacup vanished' },
      { x: 428, y: 322, r: 34, label: 'The ginger cat slipped away' },
      { x: 64, y: 296, r: 56, hit: 88, label: 'One bamboo stalk is gone' },
    ] },
  { id: 'night-market', name: '2 · Night Market', sub: 'Neon, noodles & pinwheels', time: 180,
    draw: drawNightMarket, diffs: [
      { x: 492, y: 56, r: 34, label: 'Crescent moon became full' },
      { x: 280, y: 192, r: 26, label: 'A string-light bulb changed colour' },
      { x: 136, y: 262, r: 30, label: 'One watermelon fewer' },
      { x: 320, y: 330, r: 30, label: 'Noodle price jumped $6 → $9' },
      { x: 500, y: 322, r: 30, label: 'Pinwheel lost two blades' },
      { x: 96, y: 392, r: 32, label: 'Market cat turned around' },
    ] },
  { id: 'harbor', name: '3 · The Harbor', sub: 'Sails, gulls & salty air', time: 170,
    draw: drawHarbor, diffs: [
      { x: 196, y: 78, r: 26, label: 'A gull flew off' },
      { x: 496, y: 152, r: 60, label: 'Lighthouse stripes turned blue' },
      { x: 226, y: 262, r: 30, label: 'Sail emblem changed' },
      { x: 208, y: 197, r: 26, label: 'Mast flag flipped direction' },
      { x: 254, y: 282, r: 30, label: 'An extra barrel appeared' },
      { x: 416, y: 322, r: 26, label: 'Fisherman swapped his hat' },
      { x: 464, y: 334, r: 32, label: 'Boat lantern went out' },
      { x: 343, y: 384, r: 30, label: 'A buoy drifted sideways' },
    ] },
  { id: 'garden', name: '4 · The Garden', sub: 'Apples, bees & a gnome', time: 170,
    draw: drawGarden, diffs: [
      { x: 96, y: 162, r: 24, label: 'One apple was picked' },
      { x: 186, y: 296, r: 32, label: 'Swing seat painted blue' },
      { x: 474, y: 222, r: 26, label: 'Birdhouse hole changed shape' },
      { x: 330, y: 238, r: 30, label: 'The bluebird flew away' },
      { x: 245, y: 296, r: 34, label: 'Watering can turned red' },
      { x: 398, y: 150, r: 30, label: 'Butterfly wings changed colour' },
      { x: 168, y: 330, r: 34, label: 'Gnome hat gained a stripe' },
      { x: 315, y: 342, r: 52, label: 'Flower bed colours shifted' },
    ] },
  { id: 'snow-village', name: '5 · Snow Village', sub: 'Cabins, cocoa & a snowman', time: 160,
    draw: drawSnowVillage, diffs: [
      { x: 396, y: 282, r: 34, label: 'Cabin window went dark' },
      { x: 182, y: 168, r: 40, label: 'Chimney smoke stopped' },
      { x: 262, y: 226, r: 28, label: 'Tree-top star is missing' },
      { x: 132, y: 348, r: 30, label: 'Snowman nose points the other way' },
      { x: 120, y: 364, r: 30, label: 'Scarf changed colour' },
      { x: 377, y: 366, r: 30, label: 'Gift ribbon changed colour' },
      { x: 333, y: 298, r: 28, label: 'Street lamp went out' },
    ] },
  { id: 'study', name: '6 · The Study', sub: 'Old books & candlelight', time: 160,
    draw: drawStudy, diffs: [
      { x: 148, y: 164, r: 34, label: 'One book turned gold' },
      { x: 146, y: 24, r: 24, label: 'A continent vanished from the globe' },
      { x: 478, y: 92, r: 28, label: 'Moon in the window is full now' },
      { x: 310, y: 96, r: 40, label: 'Clock shows a different time' },
      { x: 310, y: 197, r: 42, label: 'Painting swapped ship for lighthouse' },
      { x: 445, y: 248, r: 28, label: 'Candle blew out' },
      { x: 292, y: 224, r: 32, label: 'Lamp shade turned red' },
      { x: 503, y: 124, r: 46, hit: 82, label: 'Curtain pulled wider open' },
      { x: 490, y: 262, r: 30, label: 'Teacup stopped steaming' },
      { x: 306, y: 278, r: 30, label: 'A line vanished from the book' },
      { x: 498, y: 320, r: 28, label: 'Top floor book changed colour' },
      { x: 280, y: 392, r: 32, label: 'Rug medallion changed shape' },
      { x: 148, y: 309, r: 32, label: 'Cushion changed colour' },
    ] },
  { id: 'bakery', name: '7 · Bakery Street', sub: 'Croissants & pigeons', time: 150,
    draw: drawBakery, diffs: [
      { x: 292, y: 161, r: 54, label: 'Sign misspelled: BAKREY' },
      { x: 281, y: 209, r: 60, hit: 108, label: 'Awning stripes swapped' },
      { x: 290, y: 290, r: 30, label: 'One croissant fewer' },
      { x: 370, y: 257, r: 28, label: 'OPEN became SHUT' },
      { x: 149, y: 326, r: 32, label: 'Basket flowers became a loaf' },
      { x: 452, y: 312, r: 52, label: 'Umbrella stripes turned red' },
      { x: 326, y: 382, r: 28, label: 'A pigeon wandered off' },
      { x: 194, y: 388, r: 28, label: 'Menu price rose $4 → $5' },
    ] },
  { id: 'observatory', name: '8 · The Observatory', sub: 'Stars, rings & a visitor', time: 150,
    draw: drawObservatory, diffs: [
      { x: 210, y: 60, r: 28, label: 'A constellation star is missing' },
      { x: 462, y: 86, r: 62, label: 'Planet rings tilted the other way' },
      { x: 168, y: 128, r: 44, label: 'Shooting star faded' },
      { x: 212, y: 214, r: 58, hit: 128, label: 'Dome slit closed, telescope parked' },
      { x: 402, y: 334, r: 30, label: 'Annex window went dark' },
      { x: 408, y: 228, r: 26, label: 'Antenna light turned green' },
      { x: 246, y: 354, r: 26, label: 'A path lantern went out' },
      { x: 356, y: 350, r: 28, label: 'Astronomer swapped hat colour' },
      { x: 96, y: 200, r: 40, label: 'Saucer lights blink red now' },
    ] },
  { id: 'maple-station', name: '9 · Maple Station', sub: 'Last train to the hills', time: 160,
    draw: drawStation, diffs: [
      { x: 217, y: 120, r: 52, label: 'The sign is misspelled: STATOIN' },
      { x: 140, y: 186, r: 28, label: 'Station clock tells another hour' },
      { x: 512, y: 160, r: 30, label: 'Signal turned red' },
      { x: 423, y: 291, r: 30, hit: 46, label: 'A carriage window went dark' },
      { x: 119, y: 345, r: 28, label: 'The green suitcase is gone' },
      { x: 452, y: 318, r: 34, label: 'Bench cat turned around' },
      { x: 312, y: 250, r: 30, label: 'Day-trip price rose $5 → $8' },
      { x: 240, y: 52, r: 30, label: 'A puff of chimney smoke faded' },
    ] },
  { id: 'aquarium', name: '10 · The Aquarium', sub: 'Coral, turtles & buried gold', time: 160,
    draw: drawAquarium, diffs: [
      { x: 150, y: 150, r: 44, label: 'Big fish stripes turned teal' },
      { x: 316, y: 190, r: 46, label: 'Turtle lost its golden spots' },
      { x: 356, y: 70, r: 34, label: 'A jellyfish drifted away' },
      { x: 280, y: 366, r: 46, hit: 66, label: 'Treasure chest slammed shut' },
      { x: 392, y: 404, r: 26, label: 'Pink starfish is missing' },
      { x: 280, y: 270, r: 40, hit: 86, label: 'Bubble column stopped' },
      { x: 112, y: 380, r: 38, label: 'Coral turned purple' },
      { x: 280, y: 30, r: 52, label: 'Plaque now counts 9 species' },
    ] },
  { id: 'lakeside-camp', name: '11 · Lakeside Camp', sub: 'Campfire under a paper moon', time: 150,
    draw: drawCamp, diffs: [
      { x: 482, y: 62, r: 34, label: 'Crescent moon became full' },
      { x: 238, y: 318, r: 40, hit: 84, label: 'Tent door zipped shut, light out' },
      { x: 96, y: 152, r: 32, label: 'The owl fell asleep' },
      { x: 420, y: 380, r: 52, label: 'Canoe painted red' },
      { x: 349, y: 352, r: 32, label: 'Backpack turned blue' },
      { x: 434, y: 218, r: 40, hit: 72, label: 'The deer lost its antlers' },
      { x: 154, y: 346, r: 28, label: 'Marshmallow dropped in the fire' },
      { x: 482, y: 380, r: 32, label: 'Moon reflection vanished' },
    ] },
  { id: 'lantern-festival', name: '12 · Lantern Festival', sub: 'Fireworks over the river', time: 150,
    draw: drawFestival, diffs: [
      { x: 392, y: 84, r: 54, hit: 64, label: 'Firework burst turned green' },
      { x: 340, y: 179, r: 62, label: 'Banner misspelled: FESTIVEL' },
      { x: 340, y: 251, r: 30, label: 'Centre string lantern turned purple' },
      { x: 96, y: 208, r: 30, label: 'Pagoda window went dark' },
      { x: 326, y: 344, r: 34, label: 'Sail lantern became a fortune mark' },
      { x: 188, y: 362, r: 30, label: 'Dragon is squinting now' },
      { x: 516, y: 352, r: 30, label: 'A floating lantern drifted off' },
    ] },
];
