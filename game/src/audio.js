// Twin Lanterns — tiny WebAudio synth. No assets, everything is oscillators.
let ctx = null, muted = false;

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, t0, dur, type = 'sine', vol = 0.16, slideTo = null) {
  const c = ac(); if (!c || muted) return;
  const o = c.createOscillator(), gn = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + t0 + dur);
  gn.gain.setValueAtTime(0, c.currentTime + t0);
  gn.gain.linearRampToValueAtTime(vol, c.currentTime + t0 + 0.012);
  gn.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
  o.connect(gn).connect(c.destination);
  o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0, 0.07, 'triangle', 0.08); },
  found(combo = 0) { // rising pentatonic chime, brighter with combo
    const base = [523.25, 587.33, 659.25, 783.99, 880, 1046.5][Math.min(combo, 5)];
    tone(base, 0, 0.28, 'sine', 0.18);
    tone(base * 2, 0.02, 0.2, 'sine', 0.07);
    tone(base * 1.5, 0.09, 0.3, 'triangle', 0.1);
  },
  wrong() { tone(180, 0, 0.22, 'sawtooth', 0.07, 120); tone(140, 0.05, 0.2, 'square', 0.04, 100); },
  hint() { tone(880, 0, 0.16, 'sine', 0.1); tone(1174.7, 0.12, 0.22, 'sine', 0.1); tone(1568, 0.24, 0.3, 'sine', 0.08); },
  tick() { tone(1046.5, 0, 0.05, 'square', 0.045); },
  win() { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.15)); },
  lose() { [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(f, i * 0.17, 0.4, 'triangle', 0.12)); },
  unlock() { tone(659.25, 0, 0.18, 'sine', 0.12); tone(987.77, 0.1, 0.3, 'sine', 0.12); },
};
