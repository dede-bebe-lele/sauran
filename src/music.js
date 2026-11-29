// Генеративная музыка «в духе домбры»: синтез щипковой струны (Karplus–Strong), два струнных голоса
// (мелодия + бурдон на квинте), ритм «қағыс» (вниз-вверх), лад — дорийский от D. Плюс тихий ветер и птицы.
// Это НЕ исторический кюй — честно подписано в интерфейсе.
let ctx, master, rev, timer, wind, on = false;
const cache = new Map();
function pluckBuffer(freq) {
  const key = Math.round(freq); if (cache.has(key)) return cache.get(key);
  const sr = ctx.sampleRate, len = Math.floor(sr * 1.6), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
  const N = Math.max(2, Math.round(sr / freq)); const ring = new Float32Array(N);
  for (let i = 0; i < N; i++) ring[i] = (Math.random() * 2 - 1) * 0.8;
  let idx = 0;
  for (let i = 0; i < len; i++) { const a = ring[idx], b = ring[(idx + 1) % N]; const v = 0.4985 * (a + b); ring[idx] = v; d[i] = a; idx = (idx + 1) % N; }
  cache.set(key, buf); return buf;
}
function pluck(freq, t, gain = 0.3, pan = 0) {
  const src = ctx.createBufferSource(); src.buffer = pluckBuffer(freq);
  const g = ctx.createGain(); g.gain.value = gain; const p = ctx.createStereoPanner(); p.pan.value = pan;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
  src.connect(lp).connect(g).connect(p); p.connect(master); p.connect(rev); src.start(t);
}
function impulse(sec = 2.2) { const sr = ctx.sampleRate, len = sr * sec, b = ctx.createBuffer(2, len, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } return b; }
const D = 146.83; const SCALE = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15]; const hz = (st) => D * Math.pow(2, st / 12);
let step = 0, phrase = [], pi = 0;
function newPhrase() { const p = []; let n = 4 + Math.floor(Math.random() * 3); for (let i = 0; i < 8; i++) { n = Math.max(0, Math.min(SCALE.length - 1, n + Math.round((Math.random() - 0.5) * 3))); p.push(i % 4 === 3 && Math.random() < 0.4 ? -1 : n); } p[7] = Math.random() < 0.5 ? 0 : 4; return p; }
function schedule() {
  const now = ctx.currentTime; const beat = 0.21;
  for (let k = 0; k < 6; k++) {
    const t = now + 0.05 + k * beat; const s = step++;
    if (s % 16 === 0) { if (!phrase.length || Math.random() < 0.5) phrase = newPhrase(); pi = 0; }
    // қағыс: бурдон (D3 + A3) екі ішекпен
    const strong = s % 3 === 0; pluck(hz(-12), t, strong ? 0.16 : 0.08, -0.15); pluck(hz(-5), t + 0.012, strong ? 0.12 : 0.06, 0.1);
    if (s % 2 === 0) { const n = phrase[pi++ % phrase.length]; if (n >= 0) pluck(hz(SCALE[n]), t + 0.02, 0.22, 0.05); }
  }
  // кейде құс үні
  if (Math.random() < 0.08) { const t = now + Math.random(); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(2400 + Math.random() * 900, t); o.frequency.exponentialRampToValueAtTime(3600 + Math.random() * 600, t + 0.09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 0.02); g.gain.linearRampToValueAtTime(0, t + 0.12); o.connect(g).connect(master); o.start(t); o.stop(t + 0.15); }
}
function startWind() {
  const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.6;
  const g = ctx.createGain(); g.gain.value = 0.025; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.018; lfo.connect(lg).connect(g.gain); lfo.start();
  src.connect(bp).connect(g).connect(master); src.start(); wind = [src, lfo];
}
export function musicOn() {
  if (on) return; on = true;
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination); rev = ctx.createConvolver(); rev.buffer = impulse(); const rg = ctx.createGain(); rg.gain.value = 0.35; rev.connect(rg).connect(ctx.destination); }
  ctx.resume(); master.gain.setTargetAtTime(0.55, ctx.currentTime, 0.4); startWind(); schedule(); timer = setInterval(schedule, 6 * 210);
}
export function musicOff() { if (!on) return; on = false; clearInterval(timer); if (wind) wind.forEach((n) => n.stop()); master.gain.setTargetAtTime(0, ctx.currentTime, 0.3); }
