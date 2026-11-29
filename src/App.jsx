import { StoryCard, STORY } from './Story.jsx';
import { AsykGame } from './Asyk.jsx';
import { musicOn, musicOff } from './music.js';
import { TALKERS } from './dialogs.js';
import { FINDS } from './three/Finds.jsx';
import { About } from './About.jsx';
import { FactCheck } from './Check.jsx';
import { KarizExplainer } from './Kariz.jsx';
import { QuestPanel } from './Quests.jsx';
import { Opening } from './Opening.jsx';
import { KnowLayers } from './Layers.jsx';
import { FindCard } from './FindCard.jsx';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
const City = lazy(() => import('./three/City.jsx'));

// ---------- тілдер ----------
const T = {
  kk: { title: 'Сауран', tag: 'шын тарих', aiWeb: 'Бұл — онлайн-нұсқа: ИИ-гид ноутбукта офлайн жұмыс істейді. Демо-бейнені қараңыз немесе жобаны README бойынша іске қосыңыз.', lead: 'Интернет пен ИИ тарихты жиі ойдан шығарады. Мұнда XV–XVI ғасырдағы Сауранның әр бөлігі дереккөзге сілтемемен келеді, ал ИИ Сауран туралы тұжырымды біздің дереккөздер базасымен тексереді. Не қазылған, не жазба дерек, не болжам — бәрі ашық көрсетілген.', enter: 'Қалаға кіру', map: 'Карта', guide: 'Гид', layer: 'Не дәлелденген?', layerOn: 'Дәлел қабаты қосулы', legendNote: 'Түс бөліктің қалай белгілі екенін көрсетеді (Лондон хартиясы, Севилья қағидалары). Кез келген бөлікті бас.', ex: 'Қазбамен дәлелденген', tx: 'Жазба дерек', hy: 'Болжам', walkHint: 'WASD — жүру · Shift — жүгіру · тышқанның оң батырмасы — айналу · дөңгелек — жақындату · M — карта', clickHint: 'басып толық ақпарат ал', purpose: 'Не үшін салынған', evidence: 'Дәлелдер', part: 'Таңдалған бөлік', material: 'Материал', size: 'Өлшемі', what: 'Түсініктеме', source: 'Дереккөз (түпнұсқа тілінде)', close: 'Жабу', open: 'дереккөзді ашу ↗', mapTitle: 'Сауран картасы', mapNote: 'Нүктені бас — сол жерге бірден барасың.', inside: 'Киіз үйдің ішіндесің · тышқанмен айнала қара', out: 'Сыртқа шығу', enterYurt: 'киіз үйге кіру', enterIn: 'ішіне кіру', check: 'Тексер', cmp: 'Жай ИИ-мен салыстыру', plainAI: 'Жай ИИ (дереккөзсіз)', ourAI: 'Біздің гид (дереккөзбен)', plainWarn: 'Тексерілмеген — ойдан шығаруы мүмкін', askAbout: 'Гидтен сұрау', askTpl: '{x} туралы не белгілі? Дереккөзімен айтшы.', fragment: 'Көрсетілгені — қаланың солтүстік бөлігі (қақпа + Регистан). Бүкіл қала ≈850 × 660 м.', qTitle: 'Графика сапасы', qAuto: 'Авто', q: ['Жылдам', 'Қалыпты', 'Әдемі'], foundK: 'Олжа табылды!', journal: 'Олжалар күнделігі', journalNote: 'Археологтар тапқан 10 нақты зат әлемге жасырылған. Жылтыраған жерге жақында — жинап ал.', notYet: 'әлі табылмады', talk: 'сөйлесу', more: 'әрі қарай', bye: 'сау бол', music: 'Әуен', musicNote: 'Жайлы генеративті әуен — кодпен жазылған, тарихи музыка емес', asyk: 'Асық ату', next: 'Әрі қарай', skip: 'Өткізу', xray: 'Жер асты суы', xrT: 'Кәріз: жер асты суы қалай шыққан', xrSteps: ['Сауран маңында 20×20 км аумақта 261 кәріз сызығы табылған: жалпы ұзындығы 124 км, 9000-нан астам құдық.', 'Құдықтар бір сызыққа 12–15 м сайын қазылған, тереңдігі көбіне 3–4 м. Әр құдықтың айналасында топырақ үйіндісі (Ø ~6 м).', 'Жер астында: үстінде жартылай су өткізбейтін саз, астында су жиналатын қабат. Қысым болғандықтан су құдықта өздігінен көтеріледі.', 'Sala мен Deom бойынша құдықтар малтатас қабаттары арқылы «байланысқан ыдыстар» сияқты жұмыс істейді, туннельсіз. Смағұлов жер асты галереялары болған деп санайды — мәселе даулы (S08).', 'Сызықтардың жартысынан көбінде қатар ашық арық болған: су сол арқылы егістік пен шығырға ағады.'], xrNote: 'Зерттеушілер бұл жергілікті, ұмытылған білім деп санайды: «қолдан жасалған бұлақтар».', insideK: 'Ішінде', insideHint: 'Тышқанмен айналдыр · дөңгелек — жақындат · заттарды бас — дереккөзі ашылады · Esc — шығу', ask: 'Сұрақ қой', askPh: 'Мысалы: медресе мұнаралары қандай биік болған?', guideHello: 'Сәлем! Мен Сауран гидімін. Тек ғылыми дереккөзде бар нәрсені айтамын; білмесем — «дерек жоқ» деймін.', loading: 'Сауран тұрғызылып жатыр…', dyk: 'Білесің бе?', legTr: 'Қазба орындары (жасыл бағана)', legQt: 'Тұрғын кварталдар — шартты тор (болжам)', karkhanaT: '25-зал (хана немесе ерте медресе деп саналатын кешен) — XVI ғ. кархана кезеңінде', aiOff: '⚠ ИИ-гид қазір қосылмаған (Ollama іске қосылмаған немесе жауап бермеді). Бұл офлайн модель — компьютерде «ollama serve» іске қосылуы керек. Қалған ойын жұмыс істей береді.' },
  ru: { title: 'Сауран', tag: 'правдивая история', aiWeb: 'Это онлайн-версия: ИИ-гид работает офлайн на ноутбуке. Смотрите демо-видео или запустите проект по README.', lead: 'Интернет и ИИ часто выдумывают историю. Здесь каждая часть Саурана XV–XVI веков снабжена ссылкой на источник, а ИИ сверяет утверждение о Сауране с нашей базой источников. Что раскопано, что из письменных источников, а что гипотеза — показано открыто.', enter: 'Войти в город', map: 'Карта', guide: 'Гид', layer: 'Что доказано?', layerOn: 'Слой доказательств включён', legendNote: 'Цвет показывает, откуда известна часть (Лондонская хартия, Севильские принципы). Нажми на любую часть.', ex: 'Раскопано, есть обмеры', tx: 'Письменный источник', hy: 'Гипотеза', walkHint: 'WASD — ходьба · Shift — бег · правая кнопка мыши — поворот · колесо — зум · M — карта', clickHint: 'нажми — полная информация', purpose: 'Для чего', evidence: 'Доказательства', part: 'Выбранная часть', material: 'Материал', size: 'Размер', what: 'Пояснение', source: 'Источник (на языке оригинала)', close: 'Закрыть', open: 'открыть источник ↗', mapTitle: 'Карта Саурана', mapNote: 'Нажми на точку — мгновенно окажешься там.', inside: 'Ты внутри юрты · осмотрись мышью', out: 'Выйти', enterYurt: 'войти в юрту', enterIn: 'войти внутрь', check: 'Проверить факт', cmp: 'Сравнить с обычным ИИ', plainAI: 'Обычный ИИ (без источников)', ourAI: 'Наш гид (с источниками)', plainWarn: 'Не проверено — может выдумывать', askAbout: 'Спросить гида', askTpl: 'Что известно про «{x}»? Ответь с источником.', fragment: 'Показана северная часть города (ворота + Регистан). Весь город ≈850 × 660 м.', qTitle: 'Качество графики', qAuto: 'Авто', q: ['Быстро', 'Обычно', 'Красиво'], foundK: 'Находка!', journal: 'Дневник находок', journalNote: 'В мире спрятаны 10 настоящих находок археологов. Подходи к сияющим местам — и собирай.', notYet: 'ещё не найдено', talk: 'поговорить', more: 'дальше', bye: 'пока!', music: 'Музыка', musicNote: 'Уютная генеративная музыка — написана кодом, это не историческая музыка', asyk: 'Асык ату', next: 'Дальше', skip: 'Пропустить', xray: 'Подземная вода', xrT: 'Кяриз: как вода выходила из-под земли', xrSteps: ['Вокруг Саурана на участке 20×20 км найдена 261 линия кяриза: 124 км, более 9000 колодцев.', 'Колодцы копали в линию каждые 12–15 м, глубиной обычно 3–4 м. Вокруг каждого — отвал земли Ø ~6 м.', 'Под землёй: сверху полуводоупорная глина, ниже водоносный слой. Из-за давления вода сама поднимается в колодце.', 'По Sala и Deom, колодцы связаны прослоями гальки и работают как «сообщающиеся сосуды», без туннеля. Смагулов считал, что подземные галереи были, — вопрос спорный (S08).', 'У большинства линий рядом шёл открытый канал: по нему вода текла к полям и к чигирю.'], xrNote: 'Исследователи считают это местным, забытым знанием: «рукотворные родники».', insideK: 'Внутри', insideHint: 'Крути мышью · колесо — ближе · нажми на предмет — откроется источник · Esc — выйти', ask: 'Задай вопрос', askPh: 'Например: какой высоты были минареты медресе?', guideHello: 'Привет! Я гид по Саурану. Говорю только то, что есть в научных источниках; если не знаю — скажу «данных нет».', loading: 'Сауран строится…', dyk: 'А ты знал?', legTr: 'Места раскопок (зелёные столбики)', legQt: 'Жилые кварталы — условная сетка (гипотеза)', karkhanaT: 'Зал № 25 комплекса (ханака или раннее медресе) в период работы карханы, XVI в.', aiOff: '⚠ ИИ-гид сейчас недоступен (Ollama не запущена или не ответила). Это офлайн-модель — на компьютере должен работать «ollama serve». Остальная игра работает.' },
  en: { title: 'Sauran', tag: 'true history', aiWeb: 'This is the online version: the AI guide runs offline on a laptop. See the demo video or run the project from the README.', lead: 'The internet and AI often make history up. Here every part of 15th–16th-century Sauran links to its source, and the AI checks a claim about Sauran against our source base. What is excavated, what is written and what is hypothesis is shown openly.', enter: 'Enter the city', map: 'Map', guide: 'Guide', layer: 'What is proven?', layerOn: 'Evidence layer on', legendNote: 'Colour shows how each part is known (London Charter, Seville Principles). Click any part.', ex: 'Excavated & measured', tx: 'Written source', hy: 'Hypothesis', walkHint: 'WASD — walk · Shift — run · right mouse — look around · wheel — zoom · M — map', clickHint: 'click for full information', purpose: 'Purpose', evidence: 'Evidence', part: 'Selected part', material: 'Material', size: 'Size', what: 'Notes', source: 'Source (original language)', close: 'Close', open: 'open source ↗', mapTitle: 'Map of Sauran', mapNote: 'Click a point to travel there instantly.', inside: 'You are inside the yurt · look around with the mouse', out: 'Go outside', enterYurt: 'enter the yurt', enterIn: 'go inside', check: 'Check a fact', cmp: 'Compare with a plain AI', plainAI: 'Plain AI (no sources)', ourAI: 'Our guide (with sources)', plainWarn: 'Unchecked — may make things up', askAbout: 'Ask the guide', askTpl: 'What is known about "{x}"? Answer with a source.', fragment: 'Shown: the northern part of the city (gate + Registan). The whole city is ≈850 × 660 m.', qTitle: 'Graphics quality', qAuto: 'Auto', q: ['Fast', 'Normal', 'Beautiful'], foundK: 'Find!', journal: 'Finds journal', journalNote: '10 real archaeological finds are hidden around the world. Walk up to the glowing spots to collect them.', notYet: 'not found yet', talk: 'talk', more: 'next', bye: 'bye!', music: 'Music', musicNote: 'Cozy generative music written in code — not historical music', asyk: 'Asyk atu', next: 'Next', skip: 'Skip', xray: 'Underground water', xrT: 'Karez: how water came up from the ground', xrSteps: ['Around Sauran, 261 karez lines were found in a 20×20 km area: 124 km and over 9,000 wells.', 'Wells were dug in a line every 12–15 m, usually 3–4 m deep, each ringed by a spoil mound about 6 m across.', 'Underground: semi-impermeable clay on top, a water-bearing layer below. Pressure makes water rise in the well by itself.', 'According to Sala and Deom, pebble lenses link the wells like connected vessels, with no tunnel. Smagulov thought underground galleries existed — the question is debated (S08).', 'Most lines had an open canal alongside, carrying water to the fields and the chigir.'], xrNote: 'Researchers see this as a forgotten local knowledge: "man-made springs".', insideK: 'Inside', insideHint: 'Drag to look around · wheel to zoom · click objects to see sources · Esc to leave', ask: 'Ask a question', askPh: 'E.g.: how tall were the madrasa minarets?', guideHello: 'Hello! I am the Sauran guide. I only say what scholarly sources say; if I do not know, I say "no data".', loading: 'Building Sauran…', dyk: 'Did you know?', legTr: 'Excavated spots (green posts)', legQt: 'Residential quarters — schematic grid (hypothesis)', karkhanaT: 'Hall 25 of the complex (khanaka or early madrasa) when it housed a karkhana, 16th c.', aiOff: '⚠ The AI guide is not available right now (Ollama is not running or did not answer). It is an offline model — "ollama serve" must run on this computer. The rest of the game still works.' },
};
const ST = { excavated: 'ex', text: 'tx', hypothesis: 'hy' };
const ENTERABLE = { aul: 'aul', house: 'house', houses: 'house', madrasa: 'madrasa', mosque: 'mosque', khanaka: 'khanaka' };
const ROOM_BID = { aul: 'aul', house: 'houses', madrasa: 'madrasa', mosque: 'mosque', khanaka: 'khanaka' };
const PLACES = [
  { id: 'gate', x: 228, z: 0 }, { id: 'madrasa', x: 24, z: 4 }, { id: 'khanaka', x: 34, z: -6 }, { id: 'mosque', x: 10, z: -88 },
  { id: 'houses', x: 120, z: 8 }, { id: 'wall', x: 200, z: -30 }, { id: 'kariz', x: 291, z: -68 }, { id: 'aul', x: 256, z: -7 },
];

// Қазақ оюы (қошқар мүйіз) — SVG жолақ
function Ornament() {
  return (
    <svg className="orn" viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden>
      <defs><pattern id="qm" width="40" height="24" patternUnits="userSpaceOnUse">
        <path d="M20 22 V12 C20 2 8 2 9 10 C10 15 15 14 15 10 M20 12 C20 2 32 2 31 10 C30 15 25 14 25 10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </pattern></defs>
      <rect width="240" height="24" fill="url(#qm)" />
    </svg>
  );
}

// Фото авторлары мен лицензиялары (7.3): Wikimedia Commons
const WC = 'https://commons.wikimedia.org/wiki/File:';
const PHOTO_CREDIT = {
  'Sauran_1_jpg.jpg': ['Yakov Fedorov', 'CC BY-SA 4.0', WC + 'Sauran_1.jpg'], 'Sauran_3_jpg.jpg': ['Yakov Fedorov', 'CC BY-SA 4.0', WC + 'Sauran_3.jpg'],
  'Sawran_Kazakhstan_01_jpg.jpg': ['Man77', 'CC BY-SA 3.0', WC + 'Sawran,_Kazakhstan_01.jpg'], 'Sawran_Kazakhstan_03_jpg.jpg': ['Man77', 'CC BY-SA 3.0', WC + 'Sawran,_Kazakhstan_03.jpg'], 'Sawran_Kazakhstan_04_jpg.jpg': ['Man77', 'CC BY-SA 3.0', WC + 'Sawran,_Kazakhstan_04.jpg'],
  'turkestan_album_1866.jpg': ['Н. В. Богаевский, «Туркестанский альбом»', 'Public domain', WC + 'Syr-Darya_Oblast._Ruins_of_the_City_of_Sauran._Taken_in_1866_WDL3601.png'],
  'turkestan_album_1871.jpg': ['Н. В. Богаевский, «Туркестанский альбом»', 'Public domain', WC + 'Syr-Darya_Oblast._Ruins_of_the_City_of_Sauran._Taken_in_1871_WDL3602.png'],
};
function Src({ ev, k, page, L }) {
  const s = ev._sources[k] || { cite: k, url: '' };
  return <cite>{s.cite}{page ? ' — ' + page : ''}{s.url ? <> · <a href={s.url} target="_blank" rel="noreferrer">{L.open}</a></> : null}</cite>;
}
function Card({ L, lang, bid, part, ev, bld, parts, onClose, onAsk }) {
  const b = bld[bid]; const o = ev.objects[bid]; const p = part && parts[part];
  const [ph, setPh] = useState(0);
  return (
    <aside className="card" onPointerDown={(e) => e.stopPropagation()}>
      <div className="pp-head">
        <div><p className="kicker">{o?.period}</p><h2>{b?.title[lang]}</h2></div>
        <button className="x" onClick={onClose} aria-label={L.close}>✕</button>
      </div>
      {onAsk && <button className="ghost sm askbtn" onClick={() => onAsk((p ? p.name[lang] : b?.title[lang]) || '')}>💬 {L.askAbout}</button>}
      {p && (
        <section className="partbox">
          <div className="partrow"><h4>{L.part}</h4><span className={'st ' + ST[p.status]}>{L[ST[p.status]]}</span></div>
          <p className="partname">{p.name[lang]}</p>
          <dl><dt>{L.material}</dt><dd>{p.material[lang]}</dd><dt>{L.size}</dt><dd>{p.size[lang]}</dd><dt>{L.what}</dt><dd>{p.what[lang]}</dd></dl>
          <Src ev={ev} k={p.source} page={p.page} L={L} />
        </section>
      )}
      {b?.photos?.length > 0 && (
        <figure className="photo">
          <img src={`photos/${b.photos[ph].file}`} alt="" />
          <figcaption>{b.photos[ph].cap[lang]}{PHOTO_CREDIT[b.photos[ph].file] && <small className="pcred"> · 📷 {PHOTO_CREDIT[b.photos[ph].file][0]}, {PHOTO_CREDIT[b.photos[ph].file][1]} · <a href={PHOTO_CREDIT[b.photos[ph].file][2]} target="_blank" rel="noreferrer">Wikimedia Commons ↗</a></small>}</figcaption>
          {b.photos.length > 1 && <div className="dots">{b.photos.map((_, i) => <button key={i} className={i === ph ? 'on' : ''} onClick={() => setPh(i)} />)}</div>}
        </figure>
      )}
      {b && <><h4>{L.purpose}</h4><p className="lead">{b.purpose[lang]}</p><p className="muted">{b.summary[lang]}</p></>}
      {o && (<>
        <h4>{L.evidence}</h4>
        <ul className="facts">{o.facts.map((f, i) => (
          <li key={i}><span className={'st ' + ST[f.status]}>{L[ST[f.status]]}</span><p>{f.text[lang]}</p><Src ev={ev} k={f.source} page={f.page} L={L} /></li>
        ))}</ul>
      </>)}
    </aside>
  );
}

// Сенсорлы басқару (планшет/телефон): джойстик → WASD, батырмалар E, жүгіру, айналу
function TouchPad() {
  const st = useRef({ id: null, x: 0, y: 0, keys: {} }); const [knob, setKnob] = useState([0, 0]);
  const send = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  const setKeys = (dx, dy) => { const want = { KeyW: dy < -0.3, KeyS: dy > 0.3, KeyA: dx < -0.3, KeyD: dx > 0.3 }; Object.entries(want).forEach(([k, v]) => { if (!!st.current.keys[k] !== v) { send(k, v); st.current.keys[k] = v; } }); };
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); const dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.min(1, Math.hypot(dx, dy)) / (Math.hypot(dx, dy) || 1); setKnob([dx * l * 34, dy * l * 34]); setKeys(dx, dy); };
  const end = () => { setKnob([0, 0]); setKeys(0, 0); };
  const tap = (code) => ({ onPointerDown: (e) => { e.preventDefault(); send(code, true); }, onPointerUp: () => send(code, false), onPointerLeave: () => send(code, false) });
  return (
    <div className="touch" onPointerDown={(e) => e.stopPropagation()}>
      <div className="joy" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => e.buttons && move(e)} onPointerUp={end} onPointerCancel={end}><i style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }} /></div>
      <div className="tbtns"><button {...tap('KeyQ')}>⟲</button><button {...tap('KeyR')}>⟳</button><button {...tap('ShiftLeft')}>⇧</button><button className="e" {...tap('KeyE')}>E</button></div>
    </div>
  );
}

// Ойын стиліндегі диалог: аты, мәтін әріптеп шығады (typewriter), ▼ — жалғасы
function Dialog({ t, i, lang, L, onNext }) {
  const line = t.lines[i]; const full = line[lang] || line.ru; const [n, setN] = useState(0);
  useEffect(() => { setN(0); const id = setInterval(() => setN((k) => { if (k >= full.length) { clearInterval(id); return k; } return k + 1; }), 22); return () => clearInterval(id); }, [full]);
  const done = n >= full.length; const last = i + 1 >= t.lines.length;
  return (
    <div className="dlg" onPointerDown={(e) => e.stopPropagation()} onClick={() => (done ? onNext() : setN(full.length))}>
      <div className="dlg-name">{t.name[lang]}</div>
      <p>{full.slice(0, n)}<span className="caret" /></p>
      <div className="dlg-foot"><small>📜 {line.src}</small>{done && <span className="dlg-next">{last ? L.bye : L.more} <b>E</b> ▼</span>}</div>
    </div>
  );
}

function Guide({ L, lang, onClose, initial }) {
  const [msgs, setMsgs] = useState([{ who: 'g', text: L.guideHello }]);
  const [q, setQ] = useState(initial || ''); const [busy, setBusy] = useState(false);
  const [cmp, setCmp] = useState(false);
  async function ask(e) {
    e.preventDefault(); if (!q.trim() || busy) return; const text = q.trim(); setQ(''); setMsgs((m) => [...m, { who: 'u', text }]); setBusy(true);
    if (cmp) { try { const r = await fetch('/api/compare', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: text, lang }) }).then((r) => r.json()); if (r.error) throw new Error(r.error); setMsgs((m) => [...m, { who: 'g plain', text: r.plain, label: L.plainAI, warn: L.plainWarn }, { who: 'g', text: r.grounded, label: L.ourAI, src: r.sources }]); } catch { setMsgs((m) => [...m, { who: 'g err', text: /github\.io$/.test(location.hostname) ? L.aiWeb : L.aiOff }]); } setBusy(false); return; }
    try { const r = await fetch('/api/guide', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: text, lang }) }).then((r) => r.json()); if (r.error) throw new Error(r.error); setMsgs((m) => [...m, { who: 'g', text: r.answer, src: r.sources }]); }
    catch { setMsgs((m) => [...m, { who: 'g err', text: /github\.io$/.test(location.hostname) ? L.aiWeb : L.aiOff }]); }
    setBusy(false);
  }
  return (
    <aside className="card guide">
      <div className="pp-head"><div><p className="kicker">ISSAI Qwen-Kazakh · offline</p><h3>{L.ask}</h3></div><button className="x" onClick={onClose}>×</button></div>
      <label className="cmp"><input type="checkbox" checked={cmp} onChange={(e) => setCmp(e.target.checked)} /> ⚖ {L.cmp}</label>
      <div className="msgs">{msgs.map((m, i) => <div key={i} className={'msg ' + m.who}>{m.label && <b className="mlabel">{m.label}</b>}{m.text}{m.warn && <small className="warn">⚠ {m.warn}</small>}{m.src?.length ? <small>{m.src.join('; ')}</small> : null}</div>)}{busy && <div className="msg g">…</div>}</div>
      <form onSubmit={ask}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.askPh} /><button className="primary">→</button></form>
    </aside>
  );
}

// 3D қате болса — ақ экран емес, «қайта қосу» батырмасы
class Safe extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(e) { console.error('3D error', e); this.props.onError && this.props.onError(); }
  render() { return this.state.err ? <div className="loading"><div style={{ textAlign: 'center' }}><p>⚠️ 3D</p><button className="primary" onClick={() => location.reload()}>↻</button></div></div> : this.props.children; }
}

// «Білесің бе?» — жүктелу экранындағы фактілер (sources/INTRO_FACTS.md §5)
const DYK = {
  kk: ['1515 жылғы медресенің екі мұнарасы ұзақ тұрды: біреуі 1867 жылы, екіншісі 1878 жылы құлады (S16, с. 110).', 'Мешіттің михраб залының кірпіш еденінің астынан қазына табылды: XVI ғасырдың мыс тиындары салынған он екі түйіншек (S16, с. 96).', 'Қала қақпасы жапқышының табан тасы құлпытастың сынығынан жасалған — оны маңайдағы зираттан алған болуы мүмкін (R05g).'],
  ru: ['Два минарета медресе 1515 года долго стояли над руинами: один рухнул в 1867 году, второй — в 1878-м (S16, с. 110).', 'Под кирпичным полом михрабного зала мечети нашли клад: двенадцать узелков медных монет XVI века (S16, с. 96).', 'Подпятник городских ворот сделали из обломка надгробного камня — возможно, взятого с окрестного могильника (R05g).'],
  en: ['The two minarets of the 1515 madrasa stood over the ruins for a long time: one fell in 1867, the other in 1878 (S16, p. 110).', 'Under the brick floor of the mosque mihrab hall lay a hoard: twelve bundles of 16th-century copper coins (S16, p. 96).', 'A pivot stone of the city gate was made from a broken gravestone, perhaps taken from a nearby cemetery (R05g).'],
};
const dykI = Math.floor(Math.random() * 3);
export default function App() {
  const [lang, setLang] = useState(() => { const q = new URLSearchParams(location.search).get('lang'); if (['kk', 'ru', 'en'].includes(q)) return q; try { return localStorage.getItem('lang') || 'kk'; } catch { return 'kk'; } });
  useEffect(() => { try { localStorage.setItem('lang', lang); } catch {} }, [lang]);
  const L = T[lang];
  const [ev, setEv] = useState(null), [bld, setBld] = useState({}), [parts, setParts] = useState({}), [findsData, setFindsData] = useState({}), [findOpen, setFindOpen] = useState(null);
  useEffect(() => {
    fetch('data/evidence.json').then((r) => r.json()).then(setEv);
    fetch('data/buildings.json').then((r) => r.json()).then(setBld);
    fetch('data/parts.json').then((r) => r.json()).then(setParts);
    fetch('data/finds.json').then((r) => (r.ok ? r.json() : {})).then(setFindsData).catch(() => {});
  }, []);
  const Q = new URLSearchParams(location.search);
  const [mode, setMode] = useState(Q.get('room') ? 'inside' : Q.get('story') ? 'story' : location.search.includes('at=') ? 'walk' : 'opening');
  const [layer, setLayer] = useState(false); const [stage, setStage] = useState(3); const [layerCam, setLayerCam] = useState(false); const [quizCam, setQuizCam] = useState(false); // «білім қабаттары» сырғытпасы
  const [near, setNear] = useState(null);
  const [sel, setSel] = useState(null); // { bid, part }
  const [hover, setHover] = useState(null); // building id
  const [guide, setGuide] = useState(false);
  const [tele, setTele] = useState(null);
  const [room, setRoom] = useState(Q.get('room'));
  const [xray, setXray] = useState(false);
  const [story, setStory] = useState(() => Math.min(STORY.length - 1, Math.max(0, (+Q.get('story') || 1) - 1)));
  const [game, setGame] = useState(false);
  const [ready, setReady] = useState(false);
  const [found, setFound] = useState(() => { try { const ids = FINDS.map((f) => f.id); return JSON.parse(localStorage.getItem('finds') || '[]').filter((x) => ids.includes(x)); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('finds', JSON.stringify(found)); } catch {} }, [found]);
  const [toast, setToast] = useState(null); const [journal, setJournal] = useState(false); const [about, setAbout] = useState(false); const [checkOpen, setCheckOpen] = useState(false);
  const [askQ, setAskQ] = useState(null); const [legendOff, setLegendOff] = useState(false);
  const [quests, setQuests] = useState(() => { try { return JSON.parse(localStorage.getItem('quests') || '[]'); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('quests', JSON.stringify(quests)); } catch {} }, [quests]);
  const mark = (id) => setQuests((q) => (q.includes(id) ? q : [...q, id]));
  const talked = useRef(new Set());
  const touch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const [talk, setTalk] = useState(null); // { id, i }
  const talkRef = useRef(null); talkRef.current = talk;
  const [music, setMusic] = useState(false);
  const pixel = false;
  // сапа: 'auto' | 0 | 1 | 2 (жылдам / қалыпты / әдемі)
  const [qMode, setQMode] = useState(() => { try { const v = localStorage.getItem('quality'); return v === null ? 'auto' : v === 'auto' ? 'auto' : +v; } catch { return 'auto'; } });
  const [qAuto, setQAuto] = useState(1);
  useEffect(() => { try { localStorage.setItem('quality', String(qMode)); } catch {} }, [qMode]);
  const quality = qMode === 'auto' ? qAuto : qMode;
  useEffect(() => { music ? musicOn() : musicOff(); }, [music]);
  const nearRef = useRef(null); nearRef.current = near;
  const modeRef = useRef(mode); modeRef.current = mode;
  // тапсырмаларды бақылау
  useEffect(() => { const id = setInterval(() => { const p = window.__p; if (!p || modeRef.current !== 'walk') return; if (p.x < 186 && Math.abs(p.z) < 60) mark('gate'); if (Math.hypot(p.x - 24, p.z) < 45) mark('registan'); }, 600); return () => clearInterval(id); }, []);
  useEffect(() => { if (mode === 'inside' && room === 'house') mark('house'); }, [mode, room]);
  // «layer» тапсырмасы: 4 қабаттың бәрін көріп, тексеру сұрағына дұрыс жауап бергенде (KnowLayers → onDone)
  useEffect(() => { if (talk && talk.i === 0) { talked.current.add(talk.id); if (talked.current.size >= 2) mark('talk'); } }, [talk]);
  useEffect(() => { if (found.length >= 3) mark('finds'); }, [found]);
  useEffect(() => {
    const k = (e) => { if (e.target.tagName === 'INPUT') return; if (e.code === 'KeyM') setMode((m) => (m === 'map' ? 'walk' : 'map')); if (e.code === 'Escape') { setSel(null); setTalk(null); if (modeRef.current === 'map' || modeRef.current === 'inside') setMode('walk'); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const api = useMemo(() => ({
    setNear,
    inspect: (part, bid) => setSel({ part, bid }),
    hover: (bid) => setHover(bid),
    ready: () => setReady(true),
    quality: (d) => setQAuto((q) => Math.max(0, Math.min(2, q + d))),
    collect: (id) => { setFound((f) => (f.includes(id) ? f : [...f, id])); setToast({ id, t: Date.now() }); setFindOpen(id); setTimeout(() => setToast((x) => (x && x.id === id ? null : x)), 4200); },
    interact: () => { const tk = talkRef.current; if (tk) { const T = TALKERS[tk.id]; if (tk.i + 1 < T.lines.length) setTalk({ id: tk.id, i: tk.i + 1 }); else setTalk(null); return; } const n = nearRef.current; if (!n) return; if (n.startsWith('talk:')) { setSel(null); setTalk({ id: n.slice(5), i: 0 }); return; } if (ENTERABLE[n]) { setSel(null); setRoom(ENTERABLE[n]); setMode('inside'); } else setSel({ bid: n }); },
  }), []);
  const state = { mode, layer: layer || (mode === 'story' && !!STORY[story].layer), stage: layer ? stage : 2, layerHide: layer, selected: sel?.part, hovered: hover, built: () => true, open: ['gate', 'mosque', 'madrasa', 'khanaka'], yurtStage: 9, tele, lang, room, xray, pixel, found, quality, autoQ: qMode === 'auto', focus: mode === 'story' ? STORY[story].focus : xray ? [304, -4, -50, 125, 18, 4] : layer && quizCam ? [6, 1, -88, -24, 20, 8] : layer && layerCam ? [138, 0, -2, 74, 250, -330] : null, labels: Object.fromEntries(Object.entries(bld).map(([k, v]) => [k, v.title[lang]])) };
  if (!ev) return <div className="loading">{L.loading}</div>;
  return (
    <div className="app">
      {Q.get('no3d') ? <div className="no3d" /> : <Safe onError={() => setReady(true)}><Suspense fallback={<div className="loading">{L.loading}</div>}><City state={state} api={api} onMiss={() => setSel(null)} /></Suspense></Safe>}
      {!ready && !Q.get('no3d') && <div className="loading boot"><div><div className="spin" />{L.loading}<p className="dyk"><b>{L.dyk}</b> {DYK[lang][dykI]}</p></div></div>}
      {mode === 'opening' && ready && <Opening lang={lang} onDone={() => { setStory(0); setMode('story'); }} />}
      {mode !== 'opening' && <header>
        <div className="brand"><span className="logo">{L.title}</span><span className="tag">{L.tag}</span></div>
        <div className="tools">
          {mode !== 'overview' && mode !== 'story' && <button className={'chip ' + (mode === 'map' ? 'on' : '')} onClick={() => setMode(mode === 'map' ? 'walk' : 'map')}>{L.map}</button>}
          <button className={'chip ' + (layer ? 'on' : '')} onClick={() => { if (!layer) setStage(0); setLayer(!layer); }}>{layer ? L.layerOn : L.layer}</button>
          {mode !== 'inside' && <button className={'chip ' + (xray ? 'on' : '')} onClick={() => { setXray(!xray); if (mode === 'overview' || mode === 'map') setMode('walk'); }}>{L.xray}</button>}
          <button className={'chip ' + (journal ? 'on' : '')} onClick={() => setJournal(!journal)}>📔 {found.length}/{FINDS.length}</button>
          <button className={'chip hot ' + (checkOpen ? 'on' : '')} onClick={() => { setCheckOpen(!checkOpen); setGuide(false); }}>🔎 {L.check}</button>
          <button className={'chip ' + (guide ? 'on' : '')} onClick={() => { setGuide(!guide); setCheckOpen(false); }}>{L.guide}</button>
          <button className={'chip icon ' + (about ? 'on' : '')} title="About" onClick={() => setAbout(!about)}>ⓘ</button>
          <button className="chip icon" title={L.qTitle + ': ' + (qMode === 'auto' ? L.qAuto : L.q[qMode])} onClick={() => setQMode((m) => (m === 'auto' ? 0 : m === 2 ? 'auto' : m + 1))}>⚙︎</button>
          <button className={'chip icon ' + (music ? 'on' : '')} title={L.musicNote} onClick={() => setMusic(!music)}>{music ? '♫' : '♪'}</button>
          <div className="langs">{['kk', 'ru', 'en'].map((l) => <button key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)}>{l === 'kk' ? 'ҚАЗ' : l === 'ru' ? 'РУС' : 'ENG'}</button>)}</div>
        </div>
      </header>}
      {layer && <KnowLayers lang={lang} stage={stage} setStage={setStage} onPlay={setLayerCam} onQuiz={setQuizCam} done={quests.includes('layer')} onDone={() => mark('layer')} onClose={() => { setLayer(false); setLayerCam(false); setQuizCam(false); }} />}
      {false && (
        <div className="legend">
              <span><i className="ex" />{L.ex}</span><span><i className="tx" />{L.tx}</span><span><i className="hy" />{L.hy}</span>
          <small>{L.legendNote}</small>
        </div>
      )}
      {mode === 'overview' && (
        <div className="title-card">
              <p className="kicker">Түркістан · XV–XVI</p>
          <h1>{L.title}</h1>
          <p>{L.lead}</p>
          <div className="row"><button className="primary big" onClick={() => { setStory(0); setMode('story'); }}>{L.enter}</button><button className="ghost" onClick={() => setMode('map')}>{L.map}</button></div>
        </div>
      )}
      {mode === 'story' && <StoryCard i={story} lang={lang} L={L} onBack={() => setStory(Math.max(0, story - 1))} onNext={() => { if (story < STORY.length - 1) setStory(story + 1); else setMode('walk'); }} onSkip={() => setMode('walk')} />}
      {(mode === 'map' || (mode === 'story' && story === 0)) && !legendOff && <div className={'plan-legend ' + (mode === 'map' ? 'left' : '')}><div className="pl-rows"><span><i className="tr" />{L.legTr}</span><span><i className="qt" />{L.legQt}</span></div><button className="x" aria-label={L.close} onClick={() => setLegendOff(true)}>✕</button></div>}
      {mode === 'map' && (
        <div className="map-ui">
          <div className="map-card"><h3>{L.mapTitle}</h3><p>{L.mapNote}</p></div>
          <div className="map-list">{PLACES.map((p) => <button key={p.id} className="chip" onClick={() => { setTele([p.x, 0, p.z, Date.now()]); setMode('walk'); }}>{bld[p.id]?.title[lang] || p.id}</button>)}</div>
        </div>
      )}
      {hover && !sel && mode === 'walk' && <div className="hover-tip">{bld[hover]?.title[lang]} · {L.clickHint}</div>}
      {mode === 'walk' && near === 'aul' && !sel && <button className="chip asyk-chip" onClick={() => setGame(true)}>🦴 {L.asyk}</button>}
      {mode === 'walk' && near && !sel && !talk && !layer && <div className="near">{near.startsWith('talk:') ? TALKERS[near.slice(5)].name[lang] : bld[near === 'house' ? 'houses' : near]?.title[lang]} · <b>E</b> — {near.startsWith('talk:') ? L.talk : ENTERABLE[near] ? L.enterIn : L.clickHint}</div>}
      {talk && <Dialog key={talk.id + talk.i} t={TALKERS[talk.id]} i={talk.i} lang={lang} L={L} onNext={() => api.interact()} />}
      {mode === 'walk' && !near && !sel && !hover && !layer && <div className="hint-bar">{L.walkHint}</div>}
      {mode === 'inside' && <div className="room-bar"><div><p className="kicker">{L.insideK}</p><h3>{room === 'khanaka' ? L.karkhanaT : bld[ROOM_BID[room]]?.title[lang]}</h3><small>{L.insideHint}</small></div>{room === 'aul' && <button className="ghost" onClick={() => setGame(true)}>{L.asyk}</button>}<button className="primary" onClick={() => { setSel(null); setMode('walk'); }}>{L.out}</button></div>}
      {sel && sel.bid && <Card key={sel.bid + sel.part} L={L} lang={lang} bid={sel.bid} part={sel.part} ev={ev} bld={bld} parts={parts} onClose={() => setSel(null)} onAsk={(name) => { setAskQ(L.askTpl.replace('{x}', name)); setGuide(true); }} />}
      {xray && mode !== 'inside' && <KarizExplainer lang={lang} onDone={() => mark('kariz')} onClose={() => setXray(false)} Src={<><Src ev={ev} k="SD08" page="§3–4" L={L} /><Src ev={ev} k="SDC10" page="" L={L} /></>} />}
      {guide && <Guide key={askQ || 'g'} L={L} lang={lang} initial={askQ} onClose={() => { setGuide(false); setAskQ(null); }} />}
      {game && <AsykGame lang={lang} onClose={() => setGame(false)} />}
      {checkOpen && <FactCheck lang={lang} L={L} onChecked={() => mark('check')} onClose={() => setCheckOpen(false)} onShow={(bid) => { const P = PLACES.find((p) => p.id === bid) || { wall: PLACES[5], city: PLACES[0], nature: PLACES[7], estate: PLACES[7] }[bid]; if (P) { setTele([P.x, 0, P.z, Date.now()]); setMode('walk'); } setCheckOpen(false); setSel({ bid }); }} />}
      {findOpen && <FindCard id={findOpen} lang={lang} L={L} part={parts[findOpen]} d={findsData[findOpen]} ev={ev} n={found.length} onClose={() => setFindOpen(null)} />}
      {about && <About lang={lang} ev={ev} parts={parts} onClose={() => setAbout(false)} />}
      {mode === 'map' && (
        <div className="compass" aria-hidden>
          <svg viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="29" fill="#fff6e4" stroke="#5b3d27" strokeWidth="3" /><path d="M32 32 L54 32" stroke="#c0392b" strokeWidth="5" strokeLinecap="round" /><path d="M32 32 L12 32" stroke="#5b3d27" strokeWidth="3" strokeLinecap="round" /><text x="50" y="22" fontSize="12" fontWeight="900" fill="#c0392b">{lang === 'en' ? 'N' : lang === 'kk' ? 'С' : 'С'}</text></svg>
          <div className="scalebar"><span style={{ width: Math.round(50 / (2 * Math.hypot(500, 38) * Math.tan(17 * Math.PI / 180)) * window.innerHeight) }} /><small>50 {lang === 'en' ? 'm' : 'м'}</small></div>
          <small className="frag">{L.fragment}</small>
        </div>
      )}
      {mode === 'walk' && !xray && !sel && <QuestPanel lang={lang} done={quests} onGo={(to) => { const P = PLACES.find((p) => p.id === to); if (P) setTele([P.x, 0, P.z, Date.now()]); }} />}
      {touch && mode === 'walk' && <TouchPad />}
      {toast && <div className="toast" key={toast.t} onClick={() => setFindOpen(toast.id)}><span className="toast-ico">✦</span><div><small>{L.foundK} · {found.length}/{FINDS.length}</small><b>{parts[toast.id]?.name[lang]}</b></div></div>}
      {journal && (
        <aside className="card journal" onPointerDown={(e) => e.stopPropagation()}>
          <div className="pp-head"><div><p className="kicker">{found.length} / {FINDS.length}</p><h2>{L.journal}</h2></div><button className="x" onClick={() => setJournal(false)}>✕</button></div>
          <p className="muted">{L.journalNote}</p>
          <div className="jgrid">{FINDS.map((f) => { const ok = found.includes(f.id); const p = parts[f.id]; return (
            <button key={f.id} className={'jcell ' + (ok ? 'ok' : '')} onClick={() => ok && setFindOpen(f.id)}>
              <span className="jdot" style={{ background: ok ? f.color : '#d9c8ad' }} /><b>{ok ? p?.name[lang] : '???'}</b><small>{ok ? (p?.size[lang] !== '—' ? p?.size[lang] : p?.material[lang]) : L.notYet}</small>
            </button>); })}</div>
        </aside>
      )}
    </div>
  );
}
