// Кіріспе мини-презентация: 7 слайд, камера әр жерге ұшады. Мәтін мен сандар — sources/INTRO_FACTS.md (әр сөйлемнің дереккөзі бар).
import React from 'react';

export const STORY = [
  { focus: [138, 0, -2, 74, 250, -330], src: 'R04; S08; AS; S16, с. 93; SD08 §5.1',
    stats: [['40–45', { kk: 'км Түркістаннан СБ-қа', ru: 'км к СЗ от Туркестана', en: 'km NW of Turkestan' }], ['XIV–XVIII', { kk: 'ғасырлар', ru: 'века', en: 'centuries' }], ['≈44', { kk: 'га қабырға ішінде', ru: 'га внутри стен', en: 'ha inside the walls' }]],
    kk: ['Сауран — дала шетіндегі қала', 'Түркістаннан 40–45 км солтүстік-батыста тұрған қала. Қабырға ішіндегі қала XIV–XVIII ғасырларда өмір сүрген. Бүкіл қалашық — сопақ, ≈850 × 660 м; экранда — оның солтүстік бөлігі. Басты көшеден басқа көшелер мен үйлердің орны — типологияға негізделген болжам.'],
    ru: ['Сауран — город на краю степи', 'Город в 40–45 км к северо-западу от Туркестана. Город в стенах жил в XIV–XVIII веках. Всё городище — овал ≈850 × 660 м; на экране — его северная часть. Улицы, кроме главной, и расстановка домов — гипотеза по типологии.'],
    en: ['Sauran — a city on the edge of the steppe', 'A city 40–45 km north-west of Turkestan. The walled city lived in the 14th–18th centuries. The whole site is an oval of ≈850 × 660 m; the screen shows its northern part. Streets other than the main one and the house layout are a typological hypothesis.'] },
  { focus: [20, 6, -30, 70, 50, 70], src: 'S16, с. 95, 110, 113; SD08',
    stats: [['XIV', { kk: 'ғ. — кейде Ақ Орда астанасы', ru: 'в. — временами столица Ак-Орды', en: 'c. — at times capital of the Ak Orda' }], ['1515', { kk: 'медресе салынды', ru: 'построено медресе', en: 'madrasa completed' }], ['261', { kk: 'кәріз сызығы', ru: 'линия кяриза', en: 'karez lines' }]],
    kk: ['Неге атақты?', 'XIV ғасырда Сауран кейде Ақ Орданың астанасы болған. Регистан алаңында — мешіт, хана және медресе (Уасыфи бойынша 1515 жылы аяқталған). Қала маңынан 261 кәріз сызығы табылған.'],
    ru: ['Чем знаменит?', 'В XIV веке Сауран временами был столицей Ак-Орды. На площади Регистан — мечеть, ханака и медресе (по Васифи, завершено в 1515 г.). Вокруг города найдена 261 линия кяриза.'],
    en: ['Why is it famous?', 'In the 14th century Sauran was at times the capital of the Ak Orda. On the Registan square stand a mosque, a khanaka and a madrasa (completed in 1515, according to Vasifi). 261 karez lines were found around the city.'] },
  { focus: [212, 4, 0, 40, 16, 34], src: 'Рұзбихан 1976, с. 140',
    stats: [['1509', { kk: 'наурыз', ru: 'март', en: 'March' }], ['9', { kk: 'күн қалада', ru: 'дней в городе', en: 'days in the city' }]],
    kk: ['1509 жылғы қонақ', 'Тарихшы Рұзбихан Сауранда тоғыз күн тұрды. Айнала — тегіс дала, жабайы ешкілер, әдемі ағаштар. Қаланы «тез алуға болмайтын» биік қабырға мен терең ор қоршаған.'],
    ru: ['Гость 1509 года', 'Историк Рузбихан девять дней прожил в Сауране. Вокруг — ровная степь, дикие козы, красивые деревья. Город окружала высокая стена, которую «нельзя быстро взять», и неприступный ров.'],
    en: ['A guest in 1509', 'The historian Ruzbihan spent nine days in Sauran. Around it: a level steppe, wild goats, beautiful trees. A high wall that "cannot be taken quickly" and an impregnable moat surrounded the city.'] },
  { focus: [196, 3, 0, 34, 16, 30], src: 'R04; B09; AS; S16, с. 93',
    stats: [['3–6', { kk: 'м — қабырғаның қалған биіктігі', ru: 'м — высота стен сегодня', en: 'm — walls today' }], ['2004', { kk: 'үлкен қазба басталды', ru: 'начались большие раскопки', en: 'large excavations began' }]],
    kk: ['Бүгін не қалды', 'Мүжілген қабырғалар 3–6 м биіктікте тұр. Мешіт, хана және медресе қазылып, консервацияланды; солтүстік қақпа, ор мен көпір қазылып, қалпына келтірілді. Үлкен қазба 2004 жылы басталды.'],
    ru: ['Что осталось сегодня', 'Оплывшие стены стоят на высоту 3–6 м. Мечеть, ханаку и медресе раскопали и законсервировали, а северные ворота, ров и мост раскопали и восстановили. Большие раскопки начались в 2004 году.'],
    en: ['What survives today', 'Weathered walls stand 3–6 m high. The mosque, khanaka and madrasa were excavated and conserved; the north gate, moat and bridge were excavated and restored. Large excavations began in 2004.'] },
  { focus: [24, 6, 4, 40, 26, 34], src: 'S16, с. 96, 104, 110; PARTS §11',
    stats: [['1867 · 1878', { kk: 'мұнаралар құлады', ru: 'рухнули минареты', en: 'the minarets fell' }], ['2,45', { kk: 'м — хана 25-залының аркасы: жарияланған жалғыз биіктік', ru: 'м — арка зала 25 ханаки: единственная опубликованная высота', en: 'm — arch of khanaka hall 25: the only published height' }]],
    kk: ['Неге толық қалпына келтірілмеген', 'Мешіттің кірпішін қаланың соңғы кезеңінде құрылысқа бөлшектеп алған. Медресе мұнаралары 1867 және 1878 жылдары құлады. Қабырға мен күмбездердің биіктігі жарияланбаған. Жеке ғимараттардың нұсқалары бар, бірақ қаланың бәрін «не қазылған, не болжам» деп белгілейтін моделін біз таппадық.'],
    ru: ['Почему нет полной реконструкции', 'Кирпич мечети разбирали на стройку ещё в поздний период города. Минареты медресе рухнули в 1867 и 1878 годах. Высоты стен и куполов не опубликованы. Есть реконструкции отдельных зданий, но модели всего города с пометкой «что раскопано, а что догадка» мы не нашли.'],
    en: ['Why there is no full reconstruction', 'The mosque bricks were taken for building already in the late city. The madrasa minarets fell in 1867 and 1878. Heights of walls and domes are not published. Single buildings have been reconstructed, but we found no model of the whole city that marks what is excavated and what is a guess.'] },
  { focus: [196, 4, 0, 62, 26, 46], src: 'London Charter 2009; Seville Principles 2011', layer: true,
    legend: true,
    kk: ['Бұл ойынды қалай оқу керек', 'Артта — солтүстік қақпа: төменгі бөлігі жасыл (қазба), жоғарғысы көк (болжам). Жасыл — археологтар қазып тапқан. Сары — жазба дерекке сүйенген. Көк — ғалымдардың немесе біздің болжам. Кез келген бөлікті бас — дереккөзі ашылады. Интернеттегі ИИ-суреттер дерек пен қиялды араластырады; мұнда шекарасы көрініп тұр. Ойында «Не дәлелденген?» → «▶ Қаланы жина»: қала бүгінгі төбешіктерден бастап қабат-қабат тұрғызылады.'],
    ru: ['Как читать эту игру', 'За карточкой — северные ворота: низ зелёный (раскопано), верх синий (гипотеза). Зелёный — раскопано археологами. Янтарный — так написано в письменном источнике. Синий — гипотеза учёных или наша. Нажми на любую часть — откроется источник. ИИ-картинки в интернете смешивают факт и фантазию; здесь граница видна. В игре нажми «Что доказано?» → «▶ Собрать город»: город соберётся слоями — от сегодняшних холмов до полной реконструкции.'],
    en: ['How to read this game', 'Behind the card is the north gate: its lower part green (excavated), its top blue (hypothesis). Green — excavated by archaeologists. Amber — written in a historical source. Blue — a hypothesis by scholars or by us. Click any part to open its source. AI pictures online mix fact and fantasy; here the line is visible. In the game, press «What is proven?» → «▶ Build the city»: the city rises layer by layer, from today\'s mounds to the full reconstruction.'] },
  { focus: [262, 1, -12, 26, 12, 26], src: '',
    kk: ['Енді — өзің', 'WASD — жүру, Shift — жүгіру, тышқанның оң батырмасы — айналу. Үйге, мешітке, киіз үйге жақындап E бас. Сол жақтағы «Тапсырмалар» жолды көрсетеді. 🔎 «Тексер» — интернеттен көрген Сауран туралы тұжырымды ИИ біздің дереккөз базасымен салыстырады.'],
    ru: ['Теперь — ты', 'WASD — ходьба, Shift — бег, правая кнопка мыши — поворот. Подойди к дому, мечети или юрте и нажми E. «Задания» слева покажут путь. 🔎 «Проверить факт» — ИИ сверит утверждение о Сауране из интернета с нашей базой источников.'],
    en: ['Now it is your turn', 'WASD to walk, Shift to run, right mouse to look around. Walk up to a house, the mosque or a yurt and press E. The "Quests" panel on the left shows the way. 🔎 "Check a fact" — the AI checks a claim about Sauran from the internet against our source base.'] },
];
const LEG = { kk: ['Қазба', 'Жазба дерек', 'Болжам'], ru: ['Раскопано', 'Письменный источник', 'Гипотеза'], en: ['Excavated', 'Written source', 'Hypothesis'] };

export function StoryCard({ i, lang, onNext, onBack, onSkip, L }) {
  const s = STORY[i]; const [t, body] = s[lang] || s.ru; const last = i === STORY.length - 1;
  return (
    <div className="story pres">
      <div className="story-dots">{STORY.map((_, k) => <i key={k} className={k === i ? 'on' : k < i ? 'done' : ''} />)}</div>
      <p className="kicker">{i + 1} / {STORY.length}{s.src ? ' · ' + s.src : ''}</p>
      <h2>{t}</h2>
      {s.stats && <div className="pres-stats">{s.stats.map(([n, l]) => <div key={n} className="pres-stat"><b>{n}</b><small>{l[lang] || l.ru}</small></div>)}</div>}
      {s.legend && <div className="pres-legend">{['ex', 'tx', 'hy'].map((k, j) => <span key={k}><i className={k} />{(LEG[lang] || LEG.ru)[j]}</span>)}</div>}
      <p>{body}</p>
      <div className="row">
        {i > 0 && <button className="ghost" onClick={onBack}>←</button>}
        <button className="primary big" onClick={onNext}>{last ? L.enter : L.next}</button>
        {!last && <button className="ghost" onClick={onSkip}>{L.skip}</button>}
      </div>
    </div>
  );
}
