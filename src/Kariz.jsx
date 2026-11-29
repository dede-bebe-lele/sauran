// Кәріз — интерактивті кесінді (SVG), 6 қадам. Сандар: Sala & Deom 2008; Sala, Deom, Clarke 2010; Смағұлов (S08) — дау.
import React, { useEffect, useState } from 'react';

const STEPS = {
  kk: [
    ['Қайда және қанша', 'Сауран маңында 261 кәріз сызығы табылған: шамамен 124 км, 9000-нан астам құдық. Оларды жер бетіндегі тізбек-тізбек дөңгелек үйінділерден табады. Су Қаратаудан келеді.'],
    ['Құдықтар тізбегі', 'Құдықтар бір сызықпен көбіне 15 м сайын (орташа 12 м) қазылған, тереңдігі шамамен 3–4 м (бағалау). Айналасында Ø ~6 м, биіктігі 1 м-ге дейін үйінді.'],
    ['Жер асты қабаттары', 'Үстінде — қалыңдығы 3–5 м, суды нашар өткізетін қабат («қақпақ»). Астында, 5–25 м тереңдікте — Қаратаудан келген суы бар құм мен малтатас. Қақпақ суды басып тұрады — су қысым астында.'],
    ['Су өздігінен көтеріледі', 'Құдық қақпақты тескенде, қысымдағы су өздігінен көтеріледі: сынақ құдығында бір тәулікте −5 м-ден −4 м-ге дейін. Сосын еңіспен (0,1–0,5%) құдықтан құдыққа ағады.'],
    ['Ғалымдар дауласады', 'Смағұлов: құдықтардың астында жер асты галереялары болған. Sala мен Deom: 10-нан астам қазылған құдықтан бірде-бір галерея табылмады — олардың болжамы бойынша, бұл жергілікті өнертабыс. Бірақ 1889 жылы Дингельштедт 5 сызықтың екеуінде галерея көрген. Ауыстырып салыстыр.'],
    ['Судан — егінге', 'Сызықтың ортасынан су қатар жүрген ашық арыққа шығады (сызықтардың жартысынан көбінде). Сауран маңында кәріз ауыз су берген (SD08), B09 бойынша бақтарды да суарған. Уасыфи өгіз айналдыратын шығырларды жазған.'],
  ],
  ru: [
    ['Где и сколько', 'Вокруг Саурана найдена 261 линия кяриза: около 124 км и более 9000 колодцев. Их находят по цепочкам круглых холмиков-отвалов. Вода приходит с гор Каратау.'],
    ['Цепочка колодцев', 'Колодцы шли в линию чаще всего через 15 м (в среднем 12 м), глубиной около 3–4 м (это оценка). Вокруг каждого — отвал Ø ~6 м и высотой до 1 м.'],
    ['Слои под землёй', 'Сверху — полунепроницаемый слой толщиной 3–5 м, «крышка». Ниже, на глубине 5–25 м, — песок и галька с водой, пришедшей с Каратау. Крышка прижимает воду — она под напором.'],
    ['Вода поднимается сама', 'Когда колодец пробивает крышку, вода под напором сама поднимается: в пробном колодце за сутки — с −5 до −4 м. Дальше она перетекает от колодца к колодцу по уклону 0,1–0,5%.'],
    ['Учёные спорят', 'Смагулов: под цепочками колодцев шли подземные галереи. Sala и Deom: в 10+ раскопанных колодцах галерей нет — по их гипотезе, это местное изобретение. Но Дингельштедт в 1889 г. видел галереи у 2 из 5 линий в крае. Переключи и сравни.'],
    ['От воды — к полям', 'С середины линии вода выходит в параллельный открытый канал (так у больше чем половины линий). У Саурана кяризы давали питьевую воду (SD08), по B09 — поили и сады. Васифи пишет о чигирях, которые крутили быки.'],
  ],
  en: [
    ['Where and how many', 'Around Sauran, 261 karez lines were found: about 124 km and over 9,000 wells. They are traced by chains of round spoil mounds. The water comes from the Karatau mountains.'],
    ['A chain of wells', 'Wells ran in a line, most often every 15 m (12 m on average), about 3–4 m deep (an estimate). Each is ringed by a spoil mound about 6 m across and up to 1 m high.'],
    ['Layers underground', 'On top is a semi-impermeable layer 3–5 m thick — a "lid". Below, 5–25 m deep, are sand and pebbles holding water from the Karatau. The lid presses down, so the water is under pressure.'],
    ['Water rises by itself', 'When a well pierces the lid, the pressurised water rises by itself: in a test well from −5 to −4 m in a day. Then it flows from well to well down a gentle slope of 0.1–0.5%.'],
    ['Scholars disagree', 'Smagulov: underground galleries ran beneath the wells. Sala & Deom: none of 10+ excavated wells had a gallery — in their hypothesis, a local invention. Yet in 1889 Dingelshtedt saw galleries in 2 of 5 lines in the region. Switch and compare.'],
    ['From water to fields', 'From mid-line the water enters a parallel open canal (true for over half the lines). Near Sauran the karez gave drinking water (SD08); B09 says they also watered gardens. Vasifi wrote of chigirs turned by oxen.'],
  ],
};
const UI = {
  kk: { t: 'Кәріз: су жер астынан қалай шыққан', prev: '← Артқа', next: 'Әрі қарай →', a: 'Sala & Deom: туннельсіз', b: 'Смағұлов: галерея бар', clay: 'саз «қақпақ»', aq: 'сулы қабат (малтатас)', mound: 'үйінді Ø6 м', well: 'құдық 3–4 м', step: '≈15 м', canal: 'арық', field: 'егістік', show: '3D-да көрсету' },
  ru: { t: 'Кяриз: как вода выходила из-под земли', prev: '← Назад', next: 'Дальше →', a: 'Sala & Deom: без туннеля', b: 'Смагулов: с галереей', clay: 'глина-«крышка»', aq: 'водоносный слой (галька)', mound: 'отвал Ø6 м', well: 'колодец 3–4 м', step: '≈15 м', canal: 'канал', field: 'поле/сад', show: 'показать в 3D' },
  en: { t: 'Karez: how water came up from the ground', prev: '← Back', next: 'Next →', a: 'Sala & Deom: no tunnel', b: 'Smagulov: with a gallery', clay: 'clay "lid"', aq: 'water-bearing gravel', mound: 'mound Ø6 m', well: 'well 3–4 m', step: '≈15 m', canal: 'canal', field: 'field', show: 'show in 3D' },
};

function Section({ step, hyp, u }) {
  const on = (k) => (k ? 1 : 0.18);
  const wells = [70, 150, 230, 310, 390];
  const rise = step >= 3; // су көтеріледі
  return (
    <svg viewBox="0 0 560 250" className="kz-svg" role="img" aria-label={u.t}>
      <defs>
        <pattern id="kzclay" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#b98b5e" /><path d="M0 10 L10 0" stroke="#a37548" strokeWidth="1.4" /></pattern>
        <pattern id="kzaq" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#9fb7c2" /><circle cx="4" cy="4" r="2.2" fill="#7e98a6" /><circle cx="11" cy="8" r="1.6" fill="#7e98a6" /></pattern>
        <linearGradient id="kzsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfe6f5" /><stop offset="1" stopColor="#fbe9cf" /></linearGradient>
      </defs>
      <rect x="0" y="0" width="560" height="70" fill="url(#kzsky)" />
      {/* жер беті + үйінділер */}
      <rect x="0" y="70" width="560" height="55" fill="#d8b98c" />
      <g opacity={on(step >= 1 || step === 0)}>
        {wells.map((x) => <ellipse key={x} cx={x} cy="70" rx="26" ry="9" fill="#c9a674" stroke="#8a6a44" strokeWidth="1.5" />)}
        {step === 1 && <text x="70" y="52" textAnchor="middle" className="kz-lbl">{u.mound}</text>}
      </g>
      {/* қабаттар */}
      <rect x="0" y="125" width="560" height="40" fill="url(#kzclay)" opacity={on(step >= 2)} />
      <rect x="0" y="165" width="560" height="85" fill="url(#kzaq)" opacity={on(step >= 2)} />
      {step >= 2 && <><text x="548" y="150" textAnchor="end" className="kz-lbl">{u.clay}</text><text x="548" y="240" textAnchor="end" className="kz-lbl">{u.aq}</text></>}
      {/* құдықтар */}
      <g opacity={on(step >= 1)}>
        {wells.map((x) => <rect key={x} x={x - 6} y="70" width="12" height="105" fill="#5b3d27" />)}
        {wells.map((x) => <rect key={'w' + x} x={x - 4} y={rise ? 90 : 168} width="8" height={rise ? 85 : 7} fill="#3d8fd1" className={rise ? 'kz-rise' : ''} />)}
        {step === 1 && <><line x1="70" y1="190" x2="150" y2="190" stroke="#3a2516" strokeWidth="1.5" markerEnd="" /><text x="110" y="205" textAnchor="middle" className="kz-lbl">{u.step}</text><text x="160" y="110" className="kz-lbl">{u.well}</text></>}
      </g>
      {/* қысым көрсеткіштері */}
      {step >= 2 && step <= 3 && wells.map((x) => <path key={'p' + x} d={`M${x + 30} 200 v-18 m-5 5 l5 -5 l5 5`} stroke="#1f5f9a" strokeWidth="2" fill="none" className="kz-arrow" />)}
      {/* дау: галерея */}
      {step === 4 && hyp === 'b' && <rect x="64" y="168" width="332" height="9" rx="4" fill="#2f78c4" stroke="#1f4f8a" strokeDasharray="6 4" />}
      {step === 4 && hyp === 'a' && wells.slice(0, -1).map((x) => <path key={'l' + x} d={`M${x + 6} 172 q40 ${14} 74 0`} stroke="#2f78c4" strokeWidth="3" fill="none" strokeDasharray="3 5" />)}
      {/* арық → егістік */}
      <g opacity={on(step >= 5 || step === 0)}>
        <path d="M396 72 L470 72" stroke="#3d8fd1" strokeWidth="7" strokeLinecap="round" className={step >= 5 ? 'kz-flow' : ''} />
        {[0, 1, 2, 3].map((k) => <path key={k} d={`M${478 + k * 18} 68 q4 -12 8 0`} stroke="#5f9a3a" strokeWidth="4" fill="none" />)}
        {step >= 5 && <><text x="432" y="62" textAnchor="middle" className="kz-lbl">{u.canal}</text><text x="510" y="50" textAnchor="middle" className="kz-lbl">{u.field}</text></>}
      </g>
    </svg>
  );
}

const QUIZ = {
  kk: { q: 'Ғалымдар кәріз туралы неге дауласады?', need: 'Алдымен 5-қадамда екі нұсқаны да қарап шық.', o: ['Қазылған 10-нан астам құдықтан галерея табылмады, бірақ 1889 жылы басқа сызықтарда галерея көрген', 'Кәріздерді ешкім қазып көрмеген', 'Құдықтардағы су тұзды болған'], yes: 'Дұрыс! Дау — дәлелдерде: қазба нәтижесі мен ескі сипаттама сәйкес келмейді.', no: 'Жоқ. 5-қадамды қайта қара: дау қазба нәтижелері мен 1889 жылғы сипаттамаға қатысты.' },
  ru: { q: 'Почему учёные спорят о кяризе?', need: 'Сначала сравни обе версии на шаге 5.', o: ['В 10+ раскопанных колодцах галерей нет, но в 1889 г. галереи видели в других линиях', 'Кяризы никто не раскапывал', 'Вода в колодцах была солёной'], yes: 'Верно! Спор — о доказательствах: раскопки и старое описание расходятся.', no: 'Нет. Вернись к шагу 5: спор — между раскопками и описанием 1889 года.' },
  en: { q: 'Why do scholars disagree about the karez?', need: 'First compare both versions on step 5.', o: ['10+ excavated wells had no gallery, yet in 1889 galleries were seen in other lines', 'Nobody has ever excavated a karez', 'The water in the wells was salty'], yes: 'Right! The dispute is about evidence: excavations and an old description disagree.', no: 'No. Go back to step 5: the dispute is between excavations and the 1889 description.' },
};
export function KarizExplainer({ lang, onClose, Src, onDone }) {
  const [i, setI] = useState(0); const [hyp, setHyp] = useState('a');
  const S = STEPS[lang] || STEPS.ru; const u = UI[lang] || UI.ru;
  const [seen, setSeen] = useState({ a: false, b: false }); const [ans, setAns] = useState(null);
  useEffect(() => { if (i === 4) setSeen((v) => ({ ...v, [hyp]: true })); }, [i, hyp]);
  const Qz = QUIZ[lang] || QUIZ.ru; const both = seen.a && seen.b;
  useEffect(() => { if (ans === 0 && both && onDone) onDone(); }, [ans, both]);
  useEffect(() => { const k = (e) => { if (e.code === 'ArrowRight') setI((x) => Math.min(S.length - 1, x + 1)); if (e.code === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [S.length]);
  return (
    <aside className="card xr kz" onPointerDown={(e) => e.stopPropagation()}>
      <div className="pp-head"><div><p className="kicker">{i + 1} / {S.length} · Sala & Deom 2008 · Sala, Deom, Clarke 2010</p><h2>{u.t}</h2></div><button className="x" onClick={onClose}>✕</button></div>
      <Section step={i} hyp={hyp} u={u} />
      <div className="kz-dots">{S.map((_, k) => <button key={k} className={k === i ? 'on' : k < i ? 'done' : ''} onClick={() => setI(k)} aria-label={String(k + 1)} />)}</div>
      <h3>{S[i][0]}</h3>
      <p>{S[i][1]}</p>
      {i === 4 && <div className="kz-hyp"><button className={'chip ' + (hyp === 'a' ? 'on' : '')} onClick={() => setHyp('a')}>{u.a}</button><button className={'chip ' + (hyp === 'b' ? 'on' : '')} onClick={() => setHyp('b')}>{u.b}</button></div>}
      {i === S.length - 1 && (
        <div className="kz-quiz">
          <b>{Qz.q}</b>
          {!both && <small className="warn">{Qz.need}</small>}
          {Qz.o.map((o, k) => <button key={k} className={'chip ' + (ans === k ? (k === 0 ? 'ok' : 'bad') : '')} disabled={!both} onClick={() => setAns(k)}>{o}</button>)}
          {ans !== null && <p className={ans === 0 ? 'good' : 'warn'}>{ans === 0 ? Qz.yes : Qz.no}</p>}
        </div>
      )}
      <div className="row kz-nav"><button className="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>{u.prev}</button><button className="primary" disabled={i === S.length - 1} onClick={() => setI(i + 1)}>{u.next}</button></div>
      {Src}
    </aside>
  );
}
