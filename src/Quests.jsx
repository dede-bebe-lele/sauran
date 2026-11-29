// Тапсырмалар (квест): ойыншыға бағыт береді және жобаның негізгі мүмкіндіктерін ретімен көрсетеді.
import React, { useState } from 'react';

export const QUESTS = [
  { id: 'gate', ico: '🚪', kk: 'Солтүстік қақпадан қалаға кір', ru: 'Войди в город через северные ворота', en: 'Enter the city through the north gate', to: 'gate' },
  { id: 'registan', ico: '🕌', kk: 'Регистан алаңына жет (қақпадан 200 м)', ru: 'Дойди до площади Регистан (200 м от ворот)', en: 'Reach the Registan square (200 m from the gate)', to: 'madrasa' },
  { id: 'layer', ico: '🟢', kk: '«Не дәлелденген?»: қаланы 4 қабатпен жина және сұраққа жауап бер', ru: '«Что доказано?»: пройди все 4 слоя и ответь на вопрос', en: '"What is proven?": go through all 4 layers and answer the question' },
  { id: 'house', ico: '🏠', kk: 'Тұрғын үйдің ішіне кір (E)', ru: 'Зайди внутрь жилого дома (E)', en: 'Go inside a house (E)', to: 'houses' },
  { id: 'talk', ico: '💬', kk: 'Екі тұрғынмен сөйлес', ru: 'Поговори с двумя жителями', en: 'Talk to two townspeople' },
  { id: 'kariz', ico: '💧', kk: 'Кәріз: екі ғылыми нұсқаны салыстырып, сұраққа жауап бер', ru: 'Кяриз: сравни две научные версии и ответь на вопрос', en: 'Karez: compare the two scholarly versions and answer the question' },
  { id: 'check', ico: '🔎', kk: 'Интернеттен бір тұжырымды ИИ-мен тексер', ru: 'Проверь одно утверждение из интернета с ИИ', en: 'Check one claim from the internet with the AI' },
  { id: 'finds', ico: '✦', kk: '3 археологиялық олжа тап', ru: 'Найди 3 археологические находки', en: 'Find 3 archaeological finds' },
];
const H = { kk: ['Тапсырмалар', 'Бәрі орындалды! Енді өзің зертте.', 'апару'], ru: ['Задания', 'Всё выполнено! Теперь исследуй сам.', 'туда'], en: ['Quests', 'All done! Now explore on your own.', 'go'] };

export function QuestPanel({ lang, done, onGo }) {
  const [open, setOpen] = useState(true); const h = H[lang] || H.ru;
  const n = QUESTS.filter((q) => done.includes(q.id)).length; const next = QUESTS.find((q) => !done.includes(q.id));
  return (
    <div className={'quests ' + (open ? 'open' : '')} onPointerDown={(e) => e.stopPropagation()}>
      <button className="q-head" onClick={() => setOpen(!open)}><b>📜 {h[0]}</b><span className="q-bar"><i style={{ width: (100 * n) / QUESTS.length + '%' }} /></span><small>{n}/{QUESTS.length}</small></button>
      {open && (next ? (
        <ul>{QUESTS.map((q) => { const ok = done.includes(q.id); const cur = q === next; return (
          <li key={q.id} className={(ok ? 'ok ' : '') + (cur ? 'cur' : '')}><span>{ok ? '✓' : q.ico}</span><p>{q[lang] || q.ru}</p>{cur && q.to && <button className="chip sm" onClick={() => onGo(q.to)}>{h[2]} →</button>}</li>); })}</ul>
      ) : <p className="q-done">{h[1]}</p>)}
    </div>
  );
}
