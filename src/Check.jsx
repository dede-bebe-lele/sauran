// «Тексер» — кез келген тұжырымды (интернеттен, ChatGPT жауабынан) Сауранның ғылыми дереккөз базасымен ИИ салыстырады.
import React, { useState } from 'react';

const TX = {
  kk: { web: 'Бұл — онлайн-нұсқа (GitHub Pages): ИИ-модель ноутбукта офлайн жұмыс істейді, сондықтан мұнда тексеру жоқ. ИИ жұмысын демо-бейнеден көріңіз немесе жобаны README бойынша іске қосыңыз.', retry: '↻ Қайта тексеру', t: 'Фактіні тексер', sub: 'Интернеттен, әлеуметтік желіден не ChatGPT жауабынан алынған тұжырымды енгіз — ИИ оны ғылыми дереккөздермен салыстырады.', ph: 'Мысалы: Сауранның жеті қабырғасы болған', go: 'Тексеру', busy: 'Дереккөздерден іздеп жатыр…', ex: 'Жиі айтылатын тұжырымдар:', show: '3D-де көрсету', v: { confirmed: 'Расталды', refuted: 'Расталмады', unproven: 'Дәлелденбеген', disputed: 'Даулы', nodata: 'Дерек жоқ', timeout: 'Уақыт бітті' }, src: 'Дәлелдер', err: 'ИИ қазір жауап бере алмайды (Ollama іске қосылмаған болуы мүмкін).', bad: '⚠ Техникалық ақау: модель жауабын оқу мүмкін болмады. Бұл тарихи қорытынды ЕМЕС — қайталап көр.', off: '⚠ Техникалық ақау: ИИ-модель қосылмаған немесе 90 с ішінде жауап бермеді. Бұл тарихи қорытынды ЕМЕС — тексеру жасалмады. «ollama serve» іске қосып, қайталап көр.',
    samples: ['Сауранның жеті қабырғасы болған', 'Медресе мұнаралары 50 метр болған', 'Медресе 1515 жылы салынып біткен', 'Сауранда үлкен керуен-сарай болған', 'Кәріздер — жер асты туннельдері', 'Қаланың ортасында хауз болған'] },
  ru: { web: 'Это онлайн-версия (GitHub Pages): ИИ-модель работает офлайн на ноутбуке, поэтому здесь проверка недоступна. Работу ИИ смотрите в демо-видео или запустите проект по README.', retry: '↻ Проверить ещё раз', t: 'Проверь факт', sub: 'Вставь утверждение из интернета, соцсетей или ответа ChatGPT — ИИ сверит его с научными источниками о Сауране.', ph: 'Например: у Саурана было семь стен', go: 'Проверить', busy: 'Ищу в источниках…', ex: 'Частые утверждения:', show: 'Показать в 3D', v: { confirmed: 'Подтверждено', refuted: 'Не подтверждается', unproven: 'Не доказано', disputed: 'Спорно', nodata: 'Данных нет', timeout: 'Не успел' }, src: 'Доказательства', err: 'ИИ сейчас не отвечает (возможно, не запущена Ollama).', bad: '⚠ Технический сбой: ответ модели не удалось разобрать. Это НЕ исторический вывод — попробуй ещё раз.', off: '⚠ Технический сбой: ИИ-модель не запущена или не ответила за 90 с. Это НЕ исторический вывод — проверка не выполнена. Запусти «ollama serve» и повтори.',
    samples: ['У Саурана было семь стен', 'Минареты медресе были высотой 50 метров', 'Медресе достроили в 1515 году', 'В Сауране был большой караван-сарай', 'Кяриз Саурана — подземные туннели', 'В центре города был хауз'] },
  en: { web: 'This is the online version (GitHub Pages): the AI model runs offline on a laptop, so fact-checking is not available here. See the demo video or run the project from the README.', retry: '↻ Try again', t: 'Check a fact', sub: 'Paste a claim from the internet, social media or a ChatGPT answer — the AI will check it against scholarly sources on Sauran.', ph: 'E.g.: Sauran had seven walls', go: 'Check', busy: 'Searching the sources…', ex: 'Common claims:', show: 'Show in 3D', v: { confirmed: 'Confirmed', refuted: 'Not supported', unproven: 'Not proven', disputed: 'Disputed', nodata: 'No data', timeout: 'Timed out' }, src: 'Evidence', err: 'The AI is not responding right now (Ollama may not be running).', bad: '⚠ Technical failure: the model answer could not be read. This is NOT a historical verdict — try again.', off: '⚠ Technical failure: the AI model is not running or did not answer within 90 s. This is NOT a historical verdict — no check was made. Start "ollama serve" and try again.',
    samples: ['Sauran had seven walls', 'The madrasa minarets were 50 metres tall', 'The madrasa was completed in 1515', 'Sauran had a large caravanserai', 'The Sauran karez are underground tunnels', 'There was a hauz in the city centre'] },
};
const VC = { confirmed: '#34a853', refuted: '#d64532', unproven: '#4c8df6', disputed: '#f29900', nodata: '#9a8f80', timeout: '#8e8e93' };
const ST = { excavated: 'ex', text: 'tx', hypothesis: 'hy' };
const ONLINE = typeof location !== 'undefined' && /github\.io$/.test(location.hostname); // статикалық хостинг — сервер мен ИИ жоқ
export function FactCheck({ lang, L, onClose, onShow, onChecked }) {
  const t = TX[lang] || TX.ru; const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [res, setRes] = useState(null); const [err, setErr] = useState(null);
  async function run(text) {
    const claim = (text ?? q).trim(); if (!claim || busy) return; setQ(claim); setBusy(true); setRes(null); setErr(null);
    try { const r = await fetch('/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: claim, lang }) }).then((r) => r.json()); if (r.error) setErr(ONLINE ? t.web : r.error === 'offline' ? t.off : t.bad || t.err); else { setRes(r); if (r.verdict !== 'timeout') onChecked && onChecked(); } } catch { setErr(ONLINE ? t.web : t.err); }
    setBusy(false);
  }
  return (
    <aside className="card check" onPointerDown={(e) => e.stopPropagation()}>
      <div className="pp-head"><div><p className="kicker">ISSAI Qwen-Kazakh · offline · RAG</p><h2>🔎 {t.t}</h2></div><button className="x" onClick={onClose}>✕</button></div>
      <p className="muted">{t.sub}</p>
      <form onSubmit={(e) => { e.preventDefault(); run(); }} className="checkform"><textarea rows={2} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.ph} /><button className="primary" disabled={busy}>{t.go}</button></form>
      {!res && !busy && <><h4>{t.ex}</h4><div className="samples">{t.samples.map((s) => <button key={s} className="chip" onClick={() => run(s)}>{s}</button>)}</div></>}
      {busy && <p className="lead">⏳ {t.busy}</p>}
      {err && <><p className="lead">{err}</p><button className="ghost" onClick={() => run(q)}>{t.retry}</button></>}
      {res && (
        <div className="verdict">
          <div className="vbadge" style={{ background: VC[res.verdict] }}>{t.v[res.verdict]}</div>
          <p className="lead">{res.explain}</p>
          {res.verdict === 'timeout' && <button className="primary" onClick={() => run(q)}>{t.retry}</button>}
          {res.bid && <button className="ghost" onClick={() => onShow(res.bid)}>🧭 {t.show}</button>}
          <h4>{t.src}</h4>
          <ul className="facts">{res.sources.map((s, i) => <li key={i}><span className={'st ' + ST[s.status]}>{L[ST[s.status]]}</span> <b>{s.title}</b><p>{s.text}</p><cite>{s.source}</cite></li>)}</ul>
        </div>
      )}
    </aside>
  );
}
