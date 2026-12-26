'use strict';
// All sounds are made here, nothing is loaded.
let AC = null, master = null, bed = null, fx = null, dst = null; // dst: where new sounds go, fx: the same but louder
const LOUD = 1.15;
function soundOn() {
  if (!AC) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; try { AC = new K(); } catch { return; } master = AC.createGain(); master.gain.value = G.sound ? LOUD : 0; const lim = AC.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = 0.003; master.connect(lim); lim.connect(AC.destination); dst = master; fx = AC.createGain(); fx.gain.value = 2.1; fx.connect(master); startBed(); }
  if (AC.state !== 'running' && AC.state !== 'closed' && !document.hidden) AC.resume().catch(() => {}); // iPhones also say 'interrupted'
}
function soundRest() { if (!AC || AC.state === 'closed') return; if (document.hidden) AC.suspend().catch(() => {}); else soundOn(); } // quiet while the page is out of sight
function setSound(on) { G.sound = on; if (master) master.gain.setTargetAtTime(on ? LOUD : 0, AC.currentTime, 0.05); }
const noiseBuf = () => { const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
let NB = null;
function hiss(at, len, freq, vol, type = 'bandpass', q = 1) { NB = NB || noiseBuf(); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, at + len); s.connect(f).connect(g).connect(dst); s.start(at, Math.random()); s.stop(at + len + 0.05); return f; }
function tone(at, len, freq, vol, type = 'sine', to = 0) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(freq, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, at + len); o.connect(g).connect(dst); o.start(at); o.stop(at + len + 0.05); }
function startBed() { // rumble, and a drone that grows after 23:57
  NB = noiseBuf(); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; s.loop = true; f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start();
  const d = AC.createGain(); d.gain.value = 0; for (const h of [55, 58.3, 82.4]) { const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.value = h; o.connect(d); o.start(); } d.connect(master); bed = { g, d, f, next: AC.currentTime, mus: AC.currentTime + 1, k: 0, n: 4 };
}
// Quiet music: a slow walk over five notes, with a bass that changes every four beats. No two loops sound quite the same.
const NOTES = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392, 440, 523.3], BASS = [73.4, 58.3, 87.3, 65.4];
function music(n) {
  if (bed.mus < n - 2) bed.mus = n; const quiet = L.T > 420 && !ui.cover && !ui.end;
  while (bed.mus < n + 0.3) { const at = Math.max(bed.mus, n), k = bed.k++;
    if (k % 8 === 0) { const b = BASS[(k / 8) % 4]; tone(at, 3.4, b, 0.05, 'triangle'); tone(at, 3, b * 2, 0.016); }
    if (!quiet && (k % 8 === 0 || Math.random() < 0.42)) { bed.n = clamp(bed.n + Math.round(Math.random() * 4 - 2), 0, NOTES.length - 1); const f = NOTES[bed.n]; tone(at, 1.7, f, 0.028, 'triangle'); tone(at + 0.01, 0.5, f * 3, 0.004); if (Math.random() < 0.3) tone(at + 0.03, 1.5, NOTES[Math.max(0, bed.n - 2)], 0.016, 'triangle'); }
    bed.mus = at + 0.46; }
}
const PITCH = { brandt: 118, tomas: 205, marta: 232, voss: 176, kessler: 132, agnes: 262, ott: 104, josef: 96 };
function voice(n, s) { // a few soft syllables, so that you hear who is talking
  if (!AC || AC.state !== 'running' || !G.sound) return; const p = PITCH[n], m = clamp(Math.round(s.length / 13), 2, 9), t0 = AC.currentTime + 0.02;
  for (let i = 0; i < m; i++) { const f = p * (0.9 + Math.random() * 0.28) * (i === m - 1 && /[?]$/.test(s) ? 1.3 : 1); tone(t0 + i * 0.105, 0.085, f, 0.085, 'triangle', f * 0.92); tone(t0 + i * 0.105, 0.05, f * 3.1, 0.014, 'sine'); }
}
// Every carriage has small noises of its own. They mean nothing that isn't also written or drawn somewhere.
function ambient(at, k) {
  const p = L.place, r = Math.random, T = L.T, clack = (n, v) => { for (let i = 0; i < n; i++) hiss(at + i * 0.13 + r() * 0.04, 0.03, 1900 + r() * 500, v, 'bandpass', 3); };
  if ('absd'.includes(p) && r() < 0.09) { const f = 105 + r() * 110, n = 4 + Math.floor(r() * 5); for (let i = 0; i < n; i++) tone(at + i * 0.17 + r() * 0.04, 0.13, f * (0.88 + r() * 0.3), 0.02, 'sine', f * 0.9); } // voices behind a wall
  if (p === 'a') { if (k % 5 === 0) hiss(at, 1.3, 210, 0.17, 'bandpass', 5); if (k % 5 === 2) hiss(at, 1.1, 620, 0.05, 'bandpass', 4); } // somebody snores in number 1
  else if (p === 'b') { if (isInside('kessler') && r() < 0.6) { clack(3 + Math.floor(r() * 5), 0.03); if (r() < 0.2) tone(at + 0.9, 0.25, 2100, 0.008); } if (isInside('ott') && r() < 0.35) hiss(at + r() * 0.5, 0.25 + r() * 0.3, 1500 + r() * 900, 0.012, 'bandpass', 2); } // a typewriter in 7, a radio in 6
  else if (p === 's') { if (r() < 0.25) hiss(at, 1.8, 480 + r() * 300, 0.075, 'bandpass', 7); } // wind at the windows
  else if (p === 'd') { if (r() < 0.3) { const f = 2300 + r() * 900; tone(at + r() * 0.6, 0.16, f, 0.011); tone(at + 0.09 + r() * 0.6, 0.12, f * 1.19, 0.007); } for (let i = 0; i < 3; i++) if (r() < 0.5) tone(at + r() * 0.9, 0.05, 260 + r() * 160, 0.012, 'sine', 420); } // cups, and a pot
  else if (p === 'k') { if (r() < 0.5) hiss(at + r() * 0.4, 0.4, 2200, 0.011, 'bandpass', 2); if (k % 4 === 0 && !L.f.radioDone) tone(at, 0.09, 880, 0.012); } // the radio
}
const isInside = (n) => !!at(n).in;
function soundTick(running) { // called every frame
  if (!AC || AC.state !== 'running') return; const n = AC.currentTime, T = L.T, near = L.place === 'l' || L.place === 'c';
  bed.g.gain.setTargetAtTime(running ? (near ? 0.5 : 0.3) : 0.12, n, 0.3); bed.f.frequency.setTargetAtTime(T > 300 && T < 330 ? 420 : near ? 240 : 170, n, 0.4);
  bed.d.gain.setTargetAtTime(running && T > 420 && !L.f.over ? 0.004 + ((T - 420) / 180) * 0.055 : 0, n, 0.6);
  music(n);
  if (!running) { bed.next = Math.max(bed.next, n + 0.1); return; }
  while (bed.next < n + 0.25) { const at = Math.max(bed.next, n); const v = near ? 0.2 : 0.11; hiss(at, 0.07, 210, v, 'lowpass'); hiss(at + 0.13, 0.08, 170, v * 1.1, 'lowpass'); bed.next = at + 0.92; ambient(at, bed.beat = (bed.beat || 0) + 1); if (L.place === 'l' && Math.random() < 0.9) for (let i = 0; i < 4; i++) tone(at + i * 0.21 + Math.random() * 0.05, 0.02, 2600 + i * 240, 0.012, 'square'); }
}
const SFX = {
  door: (n) => { hiss(n, 0.35, 500, 0.12, 'lowpass'); hiss(n + 0.3, 0.08, 160, 0.4, 'lowpass'); }, take: (n) => { tone(n, 0.12, 1800, 0.05); tone(n + 0.06, 0.2, 2500, 0.04); },
  learn: (n) => { tone(n, 0.35, 523, 0.07, 'triangle'); tone(n + 0.1, 0.45, 784, 0.07, 'triangle'); }, click: (n) => tone(n, 0.03, 900, 0.025, 'square'), no: (n) => tone(n, 0.18, 170, 0.09, 'triangle', 120),
  bell: (n) => { for (let i = 0; i < 9; i++) tone(n + i * 0.07, 0.12, 1900 + (i % 2) * 180, 0.05); }, phone: (n) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 10; j++) tone(n + i * 1.1 + j * 0.05, 0.05, 440, 0.03, 'square'); },
  mew: (n) => tone(n, 0.4, 900, 0.06, 'triangle', 560), hiss: (n) => hiss(n, 1.6, 3000, 0.08, 'highpass'), squeal: (n) => { for (let i = 0; i < 4; i++) tone(n + i * 0.12, 2.4, 1500 + i * 173, 0.022, 'sawtooth', 1200 + i * 130); }, alarm: (n) => { for (let i = 0; i < 26; i++) tone(n + i * 0.09, 0.08, 1700 + (i % 5) * 210, 0.03, 'square'); },
  crash: (n) => { hiss(n, 2.6, 260, 1, 'lowpass'); hiss(n, 1.3, 1800, 0.35); tone(n, 1.8, 90, 0.5, 'sine', 28); }, wake: (n) => { tone(n, 1.6, 196, 0.06, 'triangle'); tone(n + 0.05, 1.8, 294, 0.04, 'triangle'); }, red: (n) => tone(n, 1, 660, 0.05, 'sine', 420),
  stop: (n) => { for (let i = 0; i < 5; i++) tone(n + i * 0.1, 3.2, 1200 + i * 140, 0.026, 'sawtooth', 500 + i * 60); hiss(n + 2.8, 1.8, 2600, 0.08, 'highpass'); }, end: (n) => [262, 330, 392, 523, 659].forEach((f, i) => tone(n + i * 0.22, 1.8, f, 0.06, 'triangle')), tick: (n) => tone(n, 0.04, 1400, 0.05, 'square'), turn: (n) => { tone(n, 3.4, 73.4, 0.1, 'triangle'); tone(n + 0.05, 3, 110, 0.05, 'triangle'); tone(n + 0.5, 2.6, 174.6, 0.045, 'triangle'); tone(n + 1, 2.6, 207.7, 0.035, 'triangle'); },
};
function sfx(k) { if (AC && AC.state === 'running' && G.sound) try { if (k !== 'crash') dst = fx; SFX[k](AC.currentTime + 0.01); } catch { /* no sound then */ } finally { dst = master; } }
