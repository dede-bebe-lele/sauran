// ИИ-тексерушінің 3 тілдегі сынағы: күтілген вердикт + дәлел мәтінін қолмен тексеру үшін шығару.
// Іске қосу: PORT=5199 node server.mjs &  →  node tools/bench_check.mjs http://localhost:5199 > tools/bench_out.json
const BASE = process.argv[2] || 'http://localhost:5190';
const C = [
  ['confirmed', { ru: 'Медресе в Сауране достроено в 1515 году', kk: 'Сауран медресесі 1515 жылы салынып бітті', en: 'The Sauran madrasa was completed in 1515' }],
  ['refuted', { ru: 'Медресе построено в 1915 году', kk: 'Медресе 1915 жылы салынған', en: 'The madrasa was built in 1915' }],
  ['refuted', { ru: 'Минареты медресе были высотой 50 метров', kk: 'Медресе мұнараларының биіктігі 50 метр болған', en: 'The madrasa minarets were 50 metres tall' }],
  ['confirmed', { ru: 'Двор пятничной мечети имел размер 15,3 на 17,8 м', kk: 'Жұма мешітінің ауласы 15,3 × 17,8 м болған', en: 'The Friday mosque courtyard measured 15.3 by 17.8 m' }],
  ['confirmed', { ru: 'Под полом мечети нашли клад медных монет', kk: 'Мешіт еденінің астынан мыс тиындар қазынасы табылған', en: 'A hoard of copper coins was found under the mosque floor' }],
  ['unproven', { ru: 'В Сауране был большой караван-сарай', kk: 'Сауранда үлкен керуен сарай болған', en: 'Sauran had a large caravanserai' }],
  ['refuted', { ru: 'У Саурана XVI века было семь стен', kk: 'XVI ғасырдағы Сауранның жеті қабырғасы болған', en: '16th-century Sauran had seven walls' }],
  ['disputed', { ru: 'Кяриз Саурана — подземные туннели', kk: 'Сауран кәрізі — жер асты туннельдері', en: 'The Sauran karez were underground tunnels' }],
  ['confirmed', { ru: 'Площадь Регистан была около 100 на 50 метров', kk: 'Регистан алаңы шамамен 100 × 50 метр болған', en: 'The Registan square was about 100 by 50 metres' }],
  ['refuted', { ru: 'От ворот до площади было 2 километра', kk: 'Қақпадан алаңға дейін 2 шақырым болған', en: 'It was 2 kilometres from the gate to the square' }],
  ['confirmed', { ru: 'Город в стенах занимал около 44 гектаров', kk: 'Қабырға ішіндегі қала шамамен 44 гектар болған', en: 'The walled city covered about 44 hectares' }],
  ['nodata', { ru: 'В Сауране стояла статуя хана', kk: 'Сауранда ханның мүсіні тұрған', en: 'There was a statue of the khan in Sauran' }],
];
const out = []; let ok = 0, n = 0;
for (const [exp, by] of C) for (const lang of ['ru', 'kk', 'en']) {
  const t0 = Date.now(); let r;
  try { r = await fetch(BASE + '/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: by[lang], lang }) }).then((x) => x.json()); } catch (e) { r = { error: String(e) }; }
  n++; const hit = r.verdict === exp; if (hit) ok++;
  out.push({ lang, claim: by[lang], expected: exp, got: r.verdict || r.error, ok: hit, sec: ((Date.now() - t0) / 1000).toFixed(1), explain: r.explain, evidence: (r.sources || [])[0]?.text?.slice(0, 160) });
  console.error(`${hit ? '✓' : '✗'} [${lang}] ${by[lang]} → ${r.verdict || r.error} (${exp})`);
}
console.log(JSON.stringify({ score: `${ok}/${n}`, results: out }, null, 1));
