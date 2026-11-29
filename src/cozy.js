// Уютная генеративная музыка (своя, кодом): фа мажор, 76 BPM, I–V–vi–IV.
// Мягкий пэд, «музыкальная шкатулка» по пентатонике, мягкий бас. Только тоны аккорда и пентатоника — без диссонансов.
// Один и тот же код играет и в игре (AudioContext), и при офлайн-рендере видео (OfflineAudioContext).
export function makeCozy(ctx, out, seed = 7) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const BPM = 76, BEAT = 60 / BPM, BAR = BEAT * 4;
  const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // аккорды (MIDI): F, C/E, Dm, Bb — и вариант Bb, C, F, F
  const PROG_A = [[53, 57, 60, 65], [52, 55, 60, 64], [50, 57, 62, 65], [46, 58, 62, 65]];
  const PROG_B = [[46, 58, 62, 65], [48, 55, 60, 64], [53, 57, 60, 65], [53, 57, 60, 69]];
  const PENTA = [77, 79, 81, 84, 86, 89, 91, 93]; // F G A C D (верхняя октава)
  // мягкий ревербератор: экспоненциально затухающий, сглаженный шум
  const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { lp += 0.25 * ((rnd() * 2 - 1) - lp); d[i] = lp * Math.exp(-3.2 * i / len); } }
  const rev = ctx.createConvolver(); rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = 0.32; rev.connect(rg).connect(out);
  const dry = ctx.createGain(); dry.gain.value = 0.85; dry.connect(out);
  const send = (node, wet = 1) => { node.connect(dry); if (wet) { const w = ctx.createGain(); w.gain.value = wet; node.connect(w).connect(rev); } };

  function pad(notes, t, dur) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.055, t + 1.1); g.gain.setValueAtTime(0.055, t + dur - 0.2); g.gain.linearRampToValueAtTime(0, t + dur + 1.2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.3; lp.connect(g); send(g, 0.9);
    notes.slice(1).forEach((n) => [-6, 6].forEach((det) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = m2f(n); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 1.3); }));
  }
  function bell(n, t, v = 0.11) { // «шкатулка»: синус + тихая октава, быстрая атака, мягкое затухание
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.6); send(g, 0.6);
    [[1, 1], [2, 0.22], [3, 0.05]].forEach(([h, a]) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = m2f(n) * h; const ga = ctx.createGain(); ga.gain.value = a; o.connect(ga).connect(g); o.start(t); o.stop(t + 1.7); });
  }
  function bass(n, t) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + BEAT * 1.8); send(g, 0.15);
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = m2f(n - 12); o.connect(g); o.start(t); o.stop(t + BEAT * 2);
  }
  let motif = null;
  function newMotif() { const m = []; let i = 2 + Math.floor(rnd() * 3); for (let k = 0; k < 8; k++) { if (k > 0 && rnd() < 0.3) { m.push(null); continue; } i = Math.max(0, Math.min(PENTA.length - 1, i + [-1, 0, 1, 1, -1, 2, -2][Math.floor(rnd() * 7)])); m.push(i); } return m; }
  // одна такт-«клетка»: barIdx → аккорд, пэд, бас, мелодия
  function bar(b, t) {
    const sect = Math.floor(b / 8) % 2; const chord = (sect ? PROG_B : PROG_A)[b % 4];
    pad(chord, t, BAR); bass(chord[0], t); bass(chord[0] + (b % 2 ? 7 : 0), t + BEAT * 2);
    if (b % 4 === 0 && (!motif || rnd() < 0.5)) motif = newMotif();
    const quiet = b < 2; // первые такты — только пэд и бас, мягкий вход
    if (!quiet) motif.forEach((idx, k) => { if (idx == null) return; let n = PENTA[idx]; if ((b % 4 === 3) && k >= 6) n = chord[3] + 12; if ((chord[0] % 12 === 4 || chord[0] % 12 === 0) && n % 12 === 5) n += 2; /* над до-мажором фа → соль (без диссонанса) */ bell(n, t + k * BEAT / 2 + (rnd() - 0.5) * 0.012, k % 2 ? 0.075 : 0.105); });
  }
  return { BAR, bar };
}
