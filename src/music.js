// Фоновая музыка игры: уютная, генеративная, написана кодом (src/cozy.js) — фа мажор, 76 BPM.
// Плюс очень тихий ветер. Это не историческая музыка — так и подписано в интерфейсе.
import { makeCozy } from './cozy.js';
let ctx, master, cz, timer, wind, nextT = 0, barN = 0, on = false;
function startWind() {
  const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.5;
  const g = ctx.createGain(); g.gain.value = 0.012; src.connect(bp).connect(g).connect(master); src.start(); wind = src;
}
function tick() { // такты планируем на ~2 такта вперёд
  while (nextT < ctx.currentTime + cz.BAR * 2) { cz.bar(barN++, nextT); nextT += cz.BAR; }
}
export function musicOn() {
  if (on) return; on = true;
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); cz = makeCozy(ctx, master, (Date.now() % 1000) + 1); }
  ctx.resume(); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0.7, ctx.currentTime, 0.6);
  nextT = ctx.currentTime + 0.1; startWind(); tick(); timer = setInterval(tick, 500);
}
export function musicOff() {
  if (!on) return; on = false; clearInterval(timer); if (wind) { try { wind.stop(); } catch {} }
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
}
