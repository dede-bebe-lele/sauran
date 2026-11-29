// «Асық ату» шағын ойыны: кондағы асықтарды сақамен ұрып шығар. Қой асықтары қазбада табылған (Шагирбаев 2021),
// ойынның ережесі — этнографиядан (болжам). Тартып, жібер: қашықтық = күш.
import React, { useEffect, useRef, useState } from 'react';

const TXT = {
  kk: { t: 'Асық ату', h: 'Сақаны артқа тартып жібер — кондағы асықтарды сызықтан шығар. 5 ату.', s: 'Ұтқан асық', again: 'Қайта ойнау', close: 'Жабу', end: 'Ойын бітті!', note: 'Қой асықтары (астрагал) қазбаларда көп табылған. Ойын ережесі — этнографиядан, сондықтан болжам.' },
  ru: { t: 'Асык ату', h: 'Оттяни сақа назад и отпусти — выбей асыки из ряда за линию. 5 бросков.', s: 'Выиграно асыков', again: 'Ещё раз', close: 'Закрыть', end: 'Игра окончена!', note: 'Бараньи астрагалы (асыки) часто находят при раскопках. Правила игры — из этнографии, поэтому это гипотеза.' },
  en: { t: 'Asyk atu', h: 'Pull the saqa back and release — knock the asyks out of the row past the line. 5 shots.', s: 'Asyks won', again: 'Play again', close: 'Close', end: 'Game over!', note: 'Sheep astragali (asyks) are often found in excavations. The rules come from ethnography, so they are a hypothesis.' },
};
const W = 640, H = 400, R = 11, SR = 15, LINE = 120;

export function AsykGame({ lang = 'ru', onClose }) {
  const t = TXT[lang] || TXT.ru; const cv = useRef(); const st = useRef(null); const [score, setScore] = useState(0); const [shots, setShots] = useState(5); const [ver, setVer] = useState(0);
  useEffect(() => {
    const asyks = Array.from({ length: 9 }, (_, i) => ({ x: W / 2 - 4 * 30 + i * 30, y: LINE, vx: 0, vy: 0, r: R, out: false, rot: Math.random() * 6 }));
    st.current = { asyks, saqa: null, drag: null, shots: 5, won: 0, moving: false };
    const c = cv.current, g = c.getContext('2d'); let raf;
    const ground = g.createLinearGradient(0, 0, 0, H); ground.addColorStop(0, '#d9bf95'); ground.addColorStop(1, '#c9a979');
    const drawAsyk = (a, saqa) => { g.save(); g.translate(a.x, a.y); g.rotate(a.rot); g.fillStyle = 'rgba(60,40,20,.18)'; g.beginPath(); g.ellipse(2, 4, a.r * 1.05, a.r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = saqa ? '#c0503a' : '#f3ead8'; g.beginPath(); g.moveTo(-a.r, -a.r * 0.5); g.quadraticCurveTo(0, -a.r * 1.3, a.r, -a.r * 0.5); g.quadraticCurveTo(a.r * 1.2, 0, a.r, a.r * 0.6); g.quadraticCurveTo(0, a.r * 1.2, -a.r, a.r * 0.6); g.quadraticCurveTo(-a.r * 1.2, 0, -a.r, -a.r * 0.5); g.fill();
      g.strokeStyle = saqa ? '#8a3324' : '#cbbb9c'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = saqa ? '#8a3324' : '#d8c9a8'; g.beginPath(); g.ellipse(0, 0, a.r * 0.35, a.r * 0.18, 0, 0, 7); g.fill(); g.restore(); };
    const start = () => ({ x: W / 2, y: H - 50, vx: 0, vy: 0, r: SR, rot: 0 });
    st.current.saqa = start();
    const step = () => {
      const S = st.current; const all = [S.saqa, ...S.asyks.filter((a) => !a.out || a.vx || a.vy)];
      all.forEach((a) => { a.x += a.vx; a.y += a.vy; a.vx *= 0.975; a.vy *= 0.975; a.rot += (a.vx + a.vy) * 0.05; if (Math.hypot(a.vx, a.vy) < 0.05) { a.vx = 0; a.vy = 0; } if (a.x < a.r || a.x > W - a.r) { a.vx *= -0.6; a.x = Math.max(a.r, Math.min(W - a.r, a.x)); } if (a.y < a.r || a.y > H - a.r) { a.vy *= -0.6; a.y = Math.max(a.r, Math.min(H - a.r, a.y)); } });
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r; if (d > 0 && d < m) { const nx = dx / d, ny = dy / d, p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (p > 0) { a.vx -= p * nx * 0.9; a.vy -= p * ny * 0.9; b.vx += p * nx * 0.9; b.vy += p * ny * 0.9; } const o = (m - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; } }
      S.asyks.forEach((a) => { if (!a.out && Math.abs(a.y - LINE) > 34) { a.out = true; S.won++; setScore(S.won); } });
      const moving = all.some((a) => a.vx || a.vy);
      if (S.moving && !moving) { S.moving = false; S.shots--; setShots(S.shots); if (S.shots > 0) S.saqa = start(); }
      // сурет
      g.fillStyle = ground; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,90,50,${0.05 + ((i * 37) % 10) / 100})`; g.fillRect((i * 97) % W, (i * 53) % H, 2, 2); }
      g.strokeStyle = 'rgba(120,80,40,.45)'; g.setLineDash([8, 8]); g.lineWidth = 2; g.strokeRect(W / 2 - 160, LINE - 34, 320, 68); g.setLineDash([]);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(40, H - 90); g.lineTo(W - 40, H - 90); g.stroke();
      S.asyks.forEach((a) => drawAsyk(a, false)); if (S.shots > 0 || moving) drawAsyk(S.saqa, true);
      if (S.drag) { g.strokeStyle = 'rgba(40,30,20,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(S.saqa.x, S.saqa.y); g.lineTo(S.saqa.x - (S.drag.x - S.saqa.x), S.saqa.y - (S.drag.y - S.saqa.y)); g.stroke(); }
      raf = requestAnimationFrame(step);
    };
    const pos = (e) => { const b = c.getBoundingClientRect(); return { x: (e.clientX - b.left) * W / b.width, y: (e.clientY - b.top) * H / b.height }; };
    const down = (e) => { const S = st.current; if (S.moving || S.shots <= 0) return; S.drag = pos(e); };
    const move = (e) => { if (st.current.drag) st.current.drag = pos(e); };
    const up = () => { const S = st.current; if (!S.drag) return; const dx = S.saqa.x - S.drag.x, dy = S.saqa.y - S.drag.y; const k = Math.min(1, Math.hypot(dx, dy) / 140); const L = Math.hypot(dx, dy) || 1; S.saqa.vx = dx / L * k * 16; S.saqa.vy = dy / L * k * 16; S.drag = null; S.moving = true; };
    c.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    step();
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [ver]);
  return (
    <div className="asyk-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="asyk">
        <div className="pp-head"><div><p className="kicker">{t.s}: {score} · {shots > 0 ? `${shots} / 5` : t.end}</p><h2>{t.t}</h2></div><button className="x" onClick={onClose}>✕</button></div>
        <p className="muted">{t.h}</p>
        <canvas ref={cv} width={W} height={H} />
        <p className="note">{t.note}</p>
        {shots <= 0 && <button className="primary" onClick={() => { setScore(0); setShots(5); setVer(ver + 1); }}>{t.again}</button>}
      </div>
    </div>
  );
}
