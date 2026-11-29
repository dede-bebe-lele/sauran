// «Жоба туралы»: әдіс (Лондон хартиясы, Севилья қағидалары), реконструкция паспорты (статистика), толық библиография, даму жоспары.
import React, { useMemo, useState } from 'react';

const TX = {
  kk: { t: 'Жоба туралы', tabs: ['Мәселе', 'Әдіс', 'Паспорт', 'Дереккөздер', 'Жоспар'], problem: ['Жалпы ИИ Сауран туралы сенімді түрде ойдан шығарады: біздің сынақта дереккөзсіз модель медресе мұнарасын «шамамен 30 м» деді, ал дерек — ~15 м (Лерх, 1867).', 'Әлеуметтік желіде «ежелгі қазақ қалалары» туралы ИИ салған суреттер тарап жүр — шындық пен қиялды ажырату мүмкін емес.', 'Қазба деректері — орыс тіліндегі PDF есептерде; мектеп оқушысы мен туристке қолжетімсіз, қазақ тілінде іс жүзінде жоқ.', 'Шешім: әр бөлігінде дәлелі бар 3D қала + дереккөзге ғана сүйенетін қазақ тіліндегі ИИ + кез келген тұжырымды тексеретін құрал.'],
    method: ['Әр бөлік үш мәртебенің бірін алады: қазбамен дәлелденген (жасыл), жазба дерек (сары), болжам (көк). Бұл — Лондон хартиясы (2.1) мен Севилья қағидаларының талабы: көрермен шындық пен болжамды ажырата алуы керек.', 'Өлшемдер мен орналасу — тек ғылыми басылымдардан: Смағұлов 2016, қазба есептері (archaeology.kz), Sala & Deom 2008, Рұзбихан 1509. Уикипедия қолданылмаған.', 'Гид — жергілікті қазақ тіліндегі ИИ (ISSAI Qwen-Kazakh, интернетсіз). Тек дереккөздегі мәтінге сүйеніп жауап береді, білмесе «дерек жоқ» дейді.', 'Көрсетілгені — қаланың бір бөлігі: солтүстік қақпа мен Регистан. Бүкіл қала ≈850 × 660 м, ауданы 44 га.'],
    credits: 'Ассеттер мен құралдар (7.3)', pass: 'Реконструкция паспорты', parts: 'бөлік', facts: 'дерек', src: 'дереккөз', ex: 'Қазба', tx: 'Жазба', hy: 'Болжам',
    plan: ['Отырар, Сығанақ, Түркістан — сол әдіспен (бір қозғалтқыш, жаңа деректер).', 'Мектеп сабағына арналған режим: мұғалім тапсырма береді, оқушы дереккөзбен тексереді.', 'Музейге AR: Сауран қалашығында, қазба орнында телефоннан реконструкцияны көру.', 'Ашық деректер: evidence.json — басқа зерттеушілер толықтыра алады.'] },
  ru: { t: 'О проекте', tabs: ['Проблема', 'Метод', 'Паспорт', 'Источники', 'Дальше'], problem: ['Обычный ИИ уверенно выдумывает про Сауран: в нашем тесте модель без источников назвала высоту минарета медресе «около 30 м», а по источнику — ~15 м (Лерх, 1867).', 'В соцсетях расходятся сгенерированные ИИ картинки «древних казахских городов» — отличить правду от фантазии невозможно.', 'Данные раскопок лежат в русскоязычных PDF-отчётах: школьнику и туристу недоступны, на казахском их почти нет.', 'Решение: 3D-город, где у каждой части есть доказательство, + казахоязычный ИИ, отвечающий только по источникам, + инструмент проверки любых утверждений.'],
    method: ['Каждая часть получает один из трёх статусов: раскопано (зелёный), письменный источник (жёлтый), гипотеза (синий). Так требуют Лондонская хартия (2.1) и Севильские принципы: зритель должен отличать факт от догадки.', 'Размеры и расположение — только из научных изданий: Смагулов 2016, отчёты о раскопках (archaeology.kz), Sala & Deom 2008, Рузбихан 1509. Википедия не использовалась.', 'Гид — локальный казахоязычный ИИ (ISSAI Qwen-Kazakh, без интернета). Отвечает только по текстам источников, а если не знает — говорит «данных нет».', 'Показана часть города: северные ворота и Регистан. Весь город ≈850 × 660 м, площадь 44 га.'],
    credits: 'Ассеты и инструменты (7.3)', pass: 'Паспорт реконструкции', parts: 'частей', facts: 'фактов', src: 'источников', ex: 'Раскопано', tx: 'Письменный', hy: 'Гипотеза',
    plan: ['Отрар, Сыгнак, Туркестан — тем же методом (один движок, новые данные).', 'Режим для школьного урока: учитель даёт задание, ученик проверяет его по источнику.', 'AR для музея: на месте раскопа навести телефон и увидеть реконструкцию.', 'Открытые данные: evidence.json могут дополнять другие исследователи.'] },
  en: { t: 'About', tabs: ['Problem', 'Method', 'Passport', 'Sources', 'Next'], problem: ['Plain AI confidently makes things up about Sauran: in our test a model without sources put the madrasa minaret at "about 30 m"; the source says ~15 m (Lerkh, 1867).', 'AI-generated pictures of "ancient Kazakh cities" circulate on social media — fact and fantasy cannot be told apart.', 'Excavation data sits in Russian-language PDF reports: out of reach for students and tourists, and almost absent in Kazakh.', 'Solution: a 3D city where every part carries its evidence + a Kazakh-language AI that answers only from sources + a tool to check claims about Sauran against our source base.'],
    method: ['Every part has one of three statuses: excavated (green), written source (amber), hypothesis (blue). This follows the London Charter (2.1) and the Seville Principles: viewers must be able to tell fact from conjecture.', 'Sizes and layout come only from scholarly publications: Smagulov 2016, excavation reports (archaeology.kz), Sala & Deom 2008, Ruzbihan 1509. No Wikipedia.', 'The guide is a local Kazakh-language AI (ISSAI Qwen-Kazakh, offline). It answers only from source texts and says "no data" when it does not know.', 'Shown is part of the city: the north gate and the Registan. The whole city is ≈850 × 660 m, 44 ha.'],
    credits: 'Assets and tools (7.3)', pass: 'Reconstruction passport', parts: 'parts', facts: 'facts', src: 'sources', ex: 'Excavated', tx: 'Written', hy: 'Hypothesis',
    plan: ['Otrar, Sygnak, Turkestan — same method (one engine, new data).', 'A school-lesson mode: the teacher sets a task, students check it against a source.', 'Museum AR: point a phone at the excavation and see the reconstruction.', 'Open data: evidence.json can be extended by other researchers.'] },
};
const CREDITS = [
  ['3D models of the city, hero, townspeople, courtyard, camel, stall, garden: own Blender 5.3 scripts (blender/*.py)', 'own work', null],
  ['Photos: Yakov Fedorov (Sauran 1, 3)', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Sauran_1.jpg'],
  ['Photos: Man77 (Sawran, Kazakhstan 01, 03, 04, 06)', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Sawran,_Kazakhstan_01.jpg'],
  ['Photos 1866, 1871: N. V. Bogaevskii, Turkestan Album (World Digital Library)', 'Public domain', 'https://commons.wikimedia.org/wiki/File:Syr-Darya_Oblast._Ruins_of_the_City_of_Sauran._Taken_in_1866_WDL3601.png'],
  ['Textures: Poly Haven — clay_plaster, brown_mud_dry, dirt_floor, plastered_wall_02', 'CC0 1.0', 'https://polyhaven.com/a/clay_plaster'],
  ['Props: Kenney Food Kit, Survival Kit (mortar, bucket, sacks, stones)', 'CC0 1.0', 'https://kenney.nl/assets/food-kit'],
  ['Animals: Quaternius — sheep, bull, horse (via poly.pizza)', 'CC0 1.0', 'https://poly.pizza/u/Quaternius'],
  ['Fonts: Inter, Nunito, PT Serif (Google Fonts / Fontsource)', 'SIL OFL 1.1', 'https://fonts.google.com/specimen/Inter'],
  ['three.js', 'MIT', 'https://github.com/mrdoob/three.js/blob/dev/LICENSE'],
  ['React; React Three Fiber; drei', 'MIT', 'https://github.com/pmndrs/react-three-fiber/blob/master/LICENSE'],
  ['postprocessing; @react-three/postprocessing', 'Zlib / MIT', 'https://github.com/pmndrs/postprocessing/blob/main/LICENSE.md'],
  ['Vite', 'MIT', 'https://github.com/vitejs/vite/blob/main/LICENSE'],
  ['glTF-Transform (meshopt + WebP compression)', 'MIT', 'https://github.com/donmccurdy/glTF-Transform/blob/main/LICENSE.md'],
  ['Blender 5.3 (modelling tool)', 'GPL', 'https://www.blender.org/about/license/'],
  ['In-game AI: ISSAI Qwen-3.5-9B-Kazakh, run offline via Ollama', 'see model card', 'https://huggingface.co/issai'],
  ['Music: cozy generative music written in code (src/cozy.js, src/music.js) — no AI music tool, no recordings', 'own work', null],
  ['Development AI (5.3): Claude Code (Anthropic) — wrote code and Blender scripts, gathered facts from the project sources; OpenAI Codex CLI — read-only critic (3 reviews). Project idea, direction and final decisions — the author.', 'AI tools', null],
];
export function About({ lang, ev, parts, onClose }) {
  const t = TX[lang] || TX.ru; const [tab, setTab] = useState(0);
  const stats = useMemo(() => {
    const c = { excavated: 0, text: 0, hypothesis: 0 }; Object.values(parts).forEach((p) => (c[p.status] = (c[p.status] || 0) + 1));
    const f = { excavated: 0, text: 0, hypothesis: 0 }; Object.values(ev.objects).forEach((o) => o.facts.forEach((x) => (f[x.status] = (f[x.status] || 0) + 1)));
    const uses = {}; Object.values(parts).forEach((p) => (uses[p.source] = (uses[p.source] || 0) + 1)); Object.values(ev.objects).forEach((o) => o.facts.forEach((x) => (uses[x.source] = (uses[x.source] || 0) + 1)));
    return { c, f, uses, nParts: Object.keys(parts).length, nFacts: Object.values(ev.objects).reduce((a, o) => a + o.facts.length, 0) };
  }, [ev, parts]);
  const bar = (o) => { const tot = o.excavated + o.text + o.hypothesis; return (
    <div className="pbar">{[['excavated', '#34a853'], ['text', '#f29900'], ['hypothesis', '#4c8df6']].map(([k, col]) => <span key={k} style={{ width: (o[k] / tot * 100) + '%', background: col }} title={k}>{Math.round(o[k] / tot * 100)}%</span>)}</div>); };
  return (
    <aside className="card about" onPointerDown={(e) => e.stopPropagation()}>
      <div className="pp-head"><div><p className="kicker">London Charter · Seville Principles</p><h2>{t.t}</h2></div><button className="x" onClick={onClose}>✕</button></div>
      <div className="tabs">{t.tabs.map((n, i) => <button key={i} className={'chip ' + (i === tab ? 'on' : '')} onClick={() => setTab(i)}>{n}</button>)}</div>
      {tab === 0 && <ul className="facts">{t.problem.map((m, i) => <li key={i}><p>{m}</p></li>)}</ul>}
      {tab === 1 && <ul className="facts">{t.method.map((m, i) => <li key={i}><p>{m}</p></li>)}</ul>}
      {tab === 2 && (<div>
        <h4>{t.pass}</h4>
        <p className="lead">{stats.nParts} {t.parts} · {stats.nFacts} {t.facts} · {Object.keys(ev._sources).length} {t.src}</p>
        <p className="muted">{t.parts}</p>{bar(stats.c)}
        <p className="muted">{t.facts}</p>{bar(stats.f)}
        <p className="legendrow"><i className="ex" />{t.ex} <i className="tx" />{t.tx} <i className="hy" />{t.hy}</p>
      </div>)}
      {tab === 3 && <><ol className="biblio">{Object.entries(ev._sources).sort((a, b) => (stats.uses[b[0]] || 0) - (stats.uses[a[0]] || 0)).map(([k, s]) => <li key={k}><b>{k}</b> · {s.cite}{s.url ? <> · <a href={s.url} target="_blank" rel="noreferrer">↗</a></> : null} <small>({stats.uses[k] || 0})</small></li>)}</ol>
        <h4>{t.credits}</h4>
        <ul className="biblio">{CREDITS.map(([name, lic, url]) => <li key={name}>{name} · <small>{lic}</small>{url ? <> · <a href={url} target="_blank" rel="noreferrer">↗</a></> : null}</li>)}</ul></>}
      {tab === 4 && <ul className="facts">{t.plan.map((m, i) => <li key={i}><p>{m}</p></li>)}</ul>}
    </aside>
  );
}
