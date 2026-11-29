// Тәуелсіз сынақ: басқаша тұжырымдалған 12 тұжырым × 3 тіл. Бағаланады: (1) вердикт, (2) түсіндірмедегі дереккөз түрі
// — «қазба/раскоп/excavat» деп айтса, келтірілген дәлелдер ішінде шынымен «excavated» мәртебесі болуы керек; «жазба/письм/written» — «text».
// Іске қосу: PORT=5199 node server.mjs &  →  node tools/bench_check2.mjs http://localhost:5199 > tools/bench_out2.json
const BASE = process.argv[2] || 'http://localhost:5190';
const C = [
  ['confirmed', { ru: 'Строительство сауранского медресе закончили в начале XVI века, в 1515 году', kk: 'Сауран медресесінің құрылысы XVI ғасырдың басында, 1515 жылы аяқталған', en: 'Construction of the Sauran madrasa was finished in the early 16th century, in 1515' }],
  ['refuted', { ru: 'Сауранское медресе построили при советской власти', kk: 'Сауран медресесін кеңес өкіметі кезінде салған', en: 'The Sauran madrasa was built under Soviet rule' }],
  ['refuted', { ru: 'Минареты медресе поднимались примерно на 30 метров', kk: 'Медресе мұнаралары шамамен 30 метрге көтерілген', en: 'The madrasa minarets rose to about 30 metres' }],
  ['confirmed', { ru: 'В михрабном зале мечети археологи нашли медные монеты XVI века', kk: 'Мешіттің михраб залынан археологтар XVI ғасырдың мыс тиындарын тапқан', en: 'Archaeologists found 16th-century copper coins in the mosque mihrab hall' }],
  ['unproven', { ru: 'У ворот Саурана стоял караван-сарай для купцов', kk: 'Сауран қақпасының жанында саудагерлерге арналған керуен сарай болған', en: 'A caravanserai for merchants stood by the gates of Sauran' }],
  ['disputed', { ru: 'Вода в кяризах Саурана текла по подземным галереям', kk: 'Сауран кәріздеріндегі су жер асты галереялары арқылы аққан', en: 'Water in the Sauran karez flowed through underground galleries' }],
  ['refuted', { ru: 'Город окружали семь рядов крепостных стен', kk: 'Қаланы жеті қатар қорған қабырғасы қоршаған', en: 'Seven rings of fortress walls surrounded the city' }],
  ['confirmed', { ru: 'Центральная площадь Саурана имела размер около ста на пятьдесят метров', kk: 'Сауранның орталық алаңы шамамен 100 × 50 метр болған', en: 'Sauran’s central square was roughly one hundred by fifty metres' }],
  ['refuted', { ru: 'От северных ворот до Регистана был путь в несколько километров', kk: 'Солтүстік қақпадан Регистанға дейін бірнеше шақырым жол болған', en: 'It was several kilometres from the north gate to the Registan' }],
  ['confirmed', { ru: 'В жилом доме Саурана была комната 5,8 на 3,6 метра', kk: 'Сауранның тұрғын үйінде 5,8 × 3,6 метр бөлме болған', en: 'A Sauran house had a room of 5.8 by 3.6 metres' }],
  ['confirmed', { ru: 'В 1509 году Рузбихан писал, что город окружён рвом', kk: '1509 жылы Рұзбихан қаланы ор қоршағанын жазған', en: 'In 1509 Ruzbihan wrote that a moat surrounded the city' }],
  ['nodata', { ru: 'В Сауране была обсерватория для наблюдения за звёздами', kk: 'Сауранда жұлдыздарды бақылайтын обсерватория болған', en: 'Sauran had an observatory for watching the stars' }],
];
const EXC = /раскоп|раскопк|археолог.*наш|қазба|қазып|excavat|archaeolog.*found/i, TXT = /письм|источник.*(васифи|рузбихан)|васифи|рузбихан|жазба|уасыфи|рұзбихан|written|vasifi|ruzbihan/i;
const out = []; let okV = 0, okT = 0, n = 0;
for (const [exp, by] of C) for (const lang of ['ru', 'kk', 'en']) {
  const t0 = Date.now(); let r;
  try { r = await fetch(BASE + '/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: by[lang], lang }) }).then((x) => x.json()); } catch (e) { r = { error: String(e) }; }
  n++; const v = r.verdict === exp; if (v) okV++;
  const st = new Set((r.sources || []).map((s) => s.status)); const ex = r.explain || '';
  const typeErr = (EXC.test(ex) && !st.has('excavated')) || (TXT.test(ex) && !st.has('text') && !/рузбихан|рұзбихан|ruzbihan/i.test(by[lang]));
  if (!typeErr) okT++;
  out.push({ lang, claim: by[lang], expected: exp, got: r.verdict || r.error, verdict_ok: v, source_type_ok: !typeErr, statuses: [...st], sec: ((Date.now() - t0) / 1000).toFixed(1), explain: ex });
  console.error(`${v ? '✓' : '✗'}${typeErr ? ' [type?]' : ''} [${lang}] ${by[lang]} → ${r.verdict || r.error} (${exp})`);
}
console.log(JSON.stringify({ verdicts: `${okV}/${n}`, source_type: `${okT}/${n}`, results: out }, null, 1));
