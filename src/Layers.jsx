// «Білім қабаттары»: қаланы бүгінгі қирандыдан бастап дәлел түрлері бойынша қабат-қабат «жинау».
// 0 Бүгін → 1 Қазылған → 2 + Жазба дерек → 3 + Болжам (толық реконструкция). Лондон хартиясы мен Севилья қағидаттарының ойнайтын түрі.
import React, { useEffect, useRef, useState } from 'react';

const TX = {
  kk: {
    title: 'Білім қабаттары', play: '▶ Қаланы жина', stop: '■ Тоқта',
    steps: ['Бүгін', 'Қазылған', '+ Жазба дерек', '+ Болжам'],
    cap: [
      'Қалашық бүгін осылай көрінеді: қабырға 3–6 м сақталған, Регистан ғимараттарынан — кірпіштің төменгі қатарлары (мешіт — 9–10 қатарға дейін, медресе цоколі ≈1 м), кварталдар — төбешіктер, көшелер — олардың арасындағы ойыстар. Төбешік биіктігі модельде шартты.',
      'Тек археологтар қазып, өлшегені ғана қосылды (жасыл). Бұл — реконструкцияның қаңқасы.',
      'XVI ғасыр куәгерлері сипаттағаны қосылды — Рұзбихан (1509), Уасыфи (сары).',
      'Қалғаны — ұқсастық бойынша болжам (көк): кварталдар, шатырлар, базар, тұрғындар. Толық реконструкция осылай көрінеді.',
    ],
    src: ['S16, 94–110 б.; R04; B09', 'S16; R05–R09', 'Рұзбихан 1976, 140 б.; Уасыфи', 'B09 (Отырар аналогиясы); S08'],
    photo: 'Регистан бүгін: қазылып, консервацияланған іргетастар',
  },
  ru: {
    title: 'Слои знания', play: '▶ Собрать город', stop: '■ Стоп',
    steps: ['Сегодня', 'Раскопано', '+ Письменные', '+ Гипотезы'],
    cap: [
      'Так городище выглядит сейчас: стена сохранилась на 3–6 м, от зданий Регистана — нижние ряды кладки (мечеть — до 9–10 рядов, цоколь медресе ≈1 м), кварталы — холмы, улицы — ложбины между ними. Высота холмов в модели условная.',
      'Добавлено только то, что археологи раскопали и обмерили (зелёный). Это каркас реконструкции.',
      'Добавлено то, что описали очевидцы XVI века — Рузбихан (1509) и Васифи (жёлтый).',
      'Всё остальное — гипотеза по аналогиям (синий): кварталы, крыши, базар, жители. Так выглядит полная реконструкция.',
    ],
    src: ['S16, с. 94–110; R04; B09', 'S16; R05–R09', 'Рузбихан 1976, с. 140; Васифи', 'B09 (аналогия Отрара); S08'],
    photo: 'Регистан сегодня: раскопанные и законсервированные основания',
  },
  en: {
    title: 'Layers of knowledge', play: '▶ Build the city', stop: '■ Stop',
    steps: ['Today', 'Excavated', '+ Written', '+ Hypotheses'],
    cap: [
      'This is the site today: the wall survives 3–6 m high, the Registan buildings only as their lowest brick courses (mosque up to 9–10 courses, madrasa plinth ≈1 m), the quarters as mounds with streets as hollows between them. Mound height in the model is approximate.',
      'Only what archaeologists excavated and measured is added (green). This is the skeleton of the reconstruction.',
      'What 16th-century eyewitnesses described is added — Ruzbihan (1509) and Vasifi (amber).',
      'Everything else is a hypothesis by analogy (blue): quarters, roofs, bazaar, people. This is the full reconstruction.',
    ],
    src: ['S16, pp. 94–110; R04; B09', 'S16; R05–R09', 'Ruzbihan 1976, p. 140; Vasifi', 'B09 (Otrar analogy); S08'],
    photo: 'The Registan today: excavated and conserved foundations',
  },
};
const DOT = ['#b08a5c', '#3f7a4a', '#b5832c', '#5b8fc9'];
// Өзін-өзі тексеру (4 қабаттың бәрі көрілгеннен кейін): дереккөзге сүйенген бір сұрақ (S16, с. 96)
const QZ = {
  kk: { q: 'Тексеріп көр: мешіт порталынан не шынымен қазылған?', a: ['Кашинмен қапталған биік арка', 'Оң пилонның негізі (ені 1,8 м)', 'Айван үстіндегі күмбез'], ok: 'Дұрыс! «Кіреберіс порталдан тек оң пилонның негізі сақталған» (S16, 96 б.). Қалғаны — есеп пен болжам.', no: 'Жоқ — бұл болжам. «Қазылған» қабатын қосып, мешіт порталына қара.', done: '✓ Тапсырма орындалды' },
  ru: { q: 'Проверь себя: что у портала мечети действительно раскопано?', a: ['Высокая арка в изразцах', 'Основание правого пилона (ширина 1,8 м)', 'Купол над айваном'], ok: 'Верно! «От входного портала сохранилось лишь основание правого пилона» (S16, с. 96). Остальное — расчёт и гипотеза.', no: 'Нет — это гипотеза. Включи слой «Раскопано» и посмотри на портал мечети.', done: '✓ Задание выполнено' },
  en: { q: 'Check yourself: what of the mosque portal was actually excavated?', a: ['A tall tiled arch', 'The base of the right pylon (1.8 m wide)', 'A dome over the aivan'], ok: 'Correct! "Of the entrance portal only the base of the right pylon survives" (S16, p. 96). The rest is calculation and hypothesis.', no: 'No — that is a hypothesis. Switch to "Excavated" and look at the mosque portal.', done: '✓ Quest complete' },
};

export function KnowLayers({ lang = 'ru', stage, setStage, onClose, onPlay, done, onDone, onQuiz }) {
  const t = TX[lang] || TX.ru; const z = QZ[lang] || QZ.ru; const [seen, setSeen] = useState(() => new Set([stage])); const [ans, setAns] = useState(null);
  useEffect(() => { setSeen((p) => (p.has(stage) ? p : new Set([...p, stage]))); }, [stage]);
  const quiz = seen.size === 4 && !done; useEffect(() => { onQuiz && onQuiz(quiz); }, [quiz]); const [playing, setPlaying] = useState(false); const timer = useRef(); // сұрақ кезінде камера мешіт порталына бұрылады
  useEffect(() => () => clearInterval(timer.current), []);
  const play = () => {
    if (playing) { clearInterval(timer.current); setPlaying(false); onPlay && onPlay(false); return; }
    setPlaying(true); onPlay && onPlay(true); setStage(0); let k = 0; // камера бүкіл аралды көрсетеді
    timer.current = setInterval(() => { k++; if (k > 3) { clearInterval(timer.current); setPlaying(false); setTimeout(() => onPlay && onPlay(false), 6000); return; } setStage(k); }, 3600); // соңында 6 с толық қаланы көрсетіп, камера кейіпкерге қайтады
  };
  return (
    <div className="layers">
      <div className="lay-head">
        <b>{t.title}</b>
        <button className="primary sm" onClick={play}>{playing ? t.stop : t.play}</button>
        {onClose && <button className="x" aria-label="close" onClick={onClose}>✕</button>}
      </div>
      <div className="lay-seg" role="tablist">
        {t.steps.map((s, i) => <button key={i} role="tab" aria-selected={stage === i} className={stage === i ? 'on' : i < stage ? 'past' : ''} onClick={() => { clearInterval(timer.current); setPlaying(false); setStage(i); }}><i style={{ background: DOT[i] }} />{s}</button>)}
      </div>
      <div className="lay-body">
        {stage === 0 && <figure className="lay-photo"><img src="photos/Sawran_Kazakhstan_06_jpg.jpg" alt={t.photo} /><figcaption>{t.photo} · 📷 Man77, CC BY-SA 3.0</figcaption></figure>}
        <p>{t.cap[stage]}<small>{t.src[stage]}</small></p>
      </div>
      {seen.size === 4 && !done && <div className="lay-quiz">
        <b>{z.q}</b>
        <div className="lay-ans">{z.a.map((x, i) => <button key={i} className={'chip sm ' + (ans === i ? (i === 1 ? 'ok' : 'bad') : '')} onClick={() => { setAns(i); if (i === 1) setTimeout(() => onDone && onDone(), 2600); }}>{x}</button>)}</div>
        {ans != null && <p className={ans === 1 ? 'ok' : 'bad'}>{ans === 1 ? z.ok : z.no}</p>}
      </div>}
      {done && seen.size === 4 && <p className="lay-done">{z.done}</p>}
    </div>
  );
}
