'use strict';
// State, language and saving. G is what the player keeps, L is this loop only.
const $ = (id) => document.getElementById(id);
const SAVE = 'ten-to-midnight-1', END = 600, LAST_BRAKE = 550;
let lang = 'en';
const t = (a) => (Array.isArray(a) ? a[lang === 'lt' ? 1 : 0] : typeof a === 'function' ? t(a()) : a ?? '');
const L2 = (en, lt) => [en, lt];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clockText = (T, sec = true) => { const s = Math.floor(clamp(T, 0, 660)), m = 50 + Math.floor(s / 60), h = m >= 60 ? '00' : '23'; return `${h}:${String(m % 60).padStart(2, '0')}${sec ? ':' + String(s % 60).padStart(2, '0') : ''}`; };

const freshG = () => ({ v: 1, lang: null, sound: true, slow: false, big: false, started: false, loops: 0, ms: 0, facts: {}, fresh: {}, heard: {}, sc: {}, ends: {}, help: {}, tried: {}, seen: {}, seenEv: {}, been: {}, tut: {}, notes: '', quiet: 0, learned: 0, chap: 1, done: null, last: 0, L: null });
const freshL = () => ({ T: 0, place: 'a', plans: {}, moved: {}, f: {}, items: {}, said: {}, sc: {}, ev: {} });
let G = freshG(), L = freshL(), wiped = false;

const has = (k) => !!(G.facts[k] || G.tried[k]);
const know = (s) => !s || s.split(' ').every((k) => (k[0] === '!' ? !has(k.slice(1)) : k.split('|').some(has)));

let noSave = false; try { localStorage.setItem(SAVE + '?', '1'); localStorage.removeItem(SAVE + '?'); } catch { noSave = true; }
function save() {
  if (wiped || !G.started) return;
  try { G.L = L; G.last = Date.now(); G.lang = lang; localStorage.setItem(SAVE, JSON.stringify(G)); noSave = false; } catch { noSave = true; /* no room, or not allowed: play on, and tell the player once */ }
}
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
function mend(o, model) { // keeps what is usable of a saved object, fills in the rest
  const r = {}; for (const k in model) { const m = model[k], v = isObj(o) ? o[k] : undefined;
    r[k] = v === undefined || v === null ? m : m === null ? v : typeof m === 'number' ? (Number.isFinite(v) ? v : m) : isObj(m) ? (isObj(v) ? v : m) : typeof v === typeof m ? v : m; } return r;
}
function load() {
  let raw = null; try { raw = JSON.parse(localStorage.getItem(SAVE)); } catch { /* damaged */ }
  if (!isObj(raw) || raw.v !== 1) return false;
  G = mend(raw, freshG()); const l = isObj(raw.L) ? mend(raw.L, freshL()) : freshL();
  for (const k in G.facts) if (!FACTS[k]) delete G.facts[k];
  l.T = clamp(l.T, 0, END - 1); if (!PLACES[l.place]) l.place = 'a'; L = l; checkPlans();
  if (G.lang === 'lt' || G.lang === 'en') lang = G.lang; return true;
}
function wipe() { wiped = true; try { localStorage.removeItem(SAVE); } catch { /* fine */ } }
