// Сауран сервері: ойынды береді + /api/guide (жергілікті ISSAI Qwen-Kazakh, тек дереккөздегі фактілермен жауап береді)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DEV = process.argv.includes('--dev');
const PORT = Number(process.env.PORT || 5190);
const HOST = process.env.HOST || '127.0.0.1'; // только этот компьютер; для доступа из сети: HOST=0.0.0.0
const OLLAMA = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const MODEL = process.env.OLLAMA_MODEL || 'aldar-kk';
const EV = path.join(ROOT, 'public', 'data', 'evidence.json');

function factsList(lang = 'kk') {
  const ev = JSON.parse(fs.readFileSync(EV, 'utf8')); const bl = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'buildings.json'), 'utf8')); const out = [];
  for (const [id, o] of Object.entries(ev.objects)) o.facts.forEach((f) => out.push({ id, key: f.source, title: bl[id]?.title?.[lang] || id, status: f.status, text: f.text[lang] || f.text.kk, source: (ev._sources[f.source]?.cite || f.source) + (f.page ? ', ' + f.page : '') }));
  const parts = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'parts.json'), 'utf8'));
  for (const [pid, p] of Object.entries(parts)) out.push({ id: pid, part: true, key: p.source, title: p.name[lang] || p.name.kk, status: p.status, text: [p.name[lang], p.size?.[lang], p.material?.[lang], p.what?.[lang]].filter((x) => x && x !== '—').join('. '), source: (ev._sources[p.source]?.cite || p.source) + (p.page ? ', ' + p.page : '') });
  return out;
}
// қарапайым іздеу: сұрақтағы сөздер мен фактінің сәйкестігі
function retrieve(q, k = 6, lang = 'kk') {
  const words = q.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((w) => w.length > 2);
  const stem = (w) => w.slice(0, Math.max(4, Math.ceil(w.length * 0.7)));
  return factsList(lang).map((f) => {
    const hay = (f.title + ' ' + f.text).toLowerCase();
    const score = words.reduce((s, w) => s + (hay.includes(stem(w)) ? 1 : 0), 0);
    return { ...f, score };
  }).sort((a, b) => b.score - a.score).slice(0, k).filter((f) => f.score > 0);
}

const detect = (q) => (/[әғқңөұүһі]/i.test(q) ? 'kk' : /[а-яё]/i.test(q) ? 'ru' : 'en');
const TIMEOUT = 90000; // ИИ жауап бермесе — 90 с кейін нақты қате
async function guide(q, uiLang) {
  const lang = ['kk', 'ru', 'en'].includes(uiLang) ? uiLang : detect(q);
  const facts = retrieve(q, 10, lang);
  const ctx = facts.map((f, i) => `[${i + 1}] (${f.title}; мәртебесі: ${f.status === 'excavated' ? 'қазбамен дәлелденген' : f.status === 'text' ? 'жазба дерек' : 'болжам'}) ${f.text}`).join('\n');
  const SYS = {
    ru: 'Ты — гид по городу Сауран. Используй ТОЛЬКО факты ниже. Чего нет в фактах — не говори, а напиши «Научных данных об этом нет». Гипотезу обязательно называй гипотезой. 2–3 предложения, числа (высота, размеры, годы) бери из фактов, в конце ссылки [номер]. Отвечай только по-русски.',
    en: 'You are a guide to the city of Sauran. Use ONLY the facts below. If something is not in the facts, say "There is no scholarly data on this". Always call a hypothesis a hypothesis. 2–3 sentences, take numbers (heights, sizes, years) from the facts, end with [number] references. Answer only in English.',
  };
  const system0 = 'Сен — Сауран қаласының гидісің. Тек төмендегі фактілерді пайдалан. Фактіде жоқ нәрсені айтпа: ондайда «Бұл туралы ғылыми дерек жоқ» деп жаз. Болжамды міндетті түрде «болжам» деп ата. 2–3 сөйлем, соңында [нөмір] сілтемесін қой. Сандарды (биіктік, өлшем, жыл) фактілерден міндетті түрде келтір.';
  const system = SYS[lang] || system0;
  const LANG = { kk: 'Жауапты ТЕК қазақ тілінде жаз.', ru: 'Отвечай ТОЛЬКО на русском языке.', en: 'Answer ONLY in English.' }[lang];
  const r = await fetch(`${OLLAMA}/api/chat`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(TIMEOUT),
    body: JSON.stringify({ model: MODEL, stream: false, think: false, keep_alive: -1, options: { temperature: 0, num_predict: 220 },
      messages: [{ role: 'system', content: system + ' ' + LANG }, { role: 'user', content: `Фактілер:\n${ctx || '(сәйкес факт табылмады)'}\n\nСұрақ: ${q}\n\n${LANG}` }] }),
  });
  if (!r.ok) throw new Error('ollama ' + r.status);
  const answer = (await r.json()).message.content.trim();
  return { answer, sources: facts.map((f, i) => `[${i + 1}] ${f.source}`) };
}

// ---- Тексеру: кез келген тұжырымды дереккөз базасымен салыстыру ----
const STATUS_WORD = { excavated: 'қазбамен дәлелденген', text: 'жазба дерек', hypothesis: 'болжам' };
async function ollama(messages, json = false, n = 260, ms = TIMEOUT) {
  const r = await fetch(`${OLLAMA}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(Math.max(2000, ms)), body: JSON.stringify({ model: MODEL, stream: false, think: false, keep_alive: -1, ...(json ? { format: 'json' } : {}), options: { temperature: 0, num_predict: n }, messages }) });
  if (!r.ok) throw new Error('ollama ' + r.status); return (await r.json()).message.content.trim();
}
const qt = (t) => (/^[«"„]/.test(t.trim()) ? t.trim() : `«${t.trim()}»`); // дереккөз мәтіні тырнақшадан басталса — екі рет қоймаймыз
async function check(claim, uiLang) {
  const qlang = detect(claim); // іздеу — тұжырым тілінде, түсіндірме — интерфейс тілінде
  const lang = ['kk', 'ru', 'en'].includes(uiLang) ? uiLang : qlang;
  const facts = [...retrieve(claim, 6, qlang), ...retrieve(claim, 4, 'ru')].filter((f, i, a) => a.findIndex((g) => g.text === f.text) === i).slice(0, 8);
  const ctx = facts.map((f, i) => `[${i + 1}] (${f.title}; ${({ excavated: 'EXCAVATED', text: 'WRITTEN SOURCE', hypothesis: 'HYPOTHESIS' })[f.status]}) ${f.text}`).join('\n');
  const sys = `You are a strict fact-checker for the medieval city of Sauran (Kazakhstan, 15th-16th c.). Use ONLY the numbered evidence; never add facts that are not in it.
The CLAIM is about the 15th-16th-century city unless it names another period.
Verdicts:
"confirmed" - the evidence directly states the same thing.
"refuted" - the evidence states something different (another number, or says it belongs to another place or period).
"unproven" - the evidence says it was NOT FOUND, or calls it only a hypothesis (absence of finds is not a refutation).
"disputed" - the evidence says scholars disagree. If the evidence says scholars disagree about exactly the point of the claim, the verdict is "disputed", even if one side contradicts the claim.
"nodata" - the evidence says nothing about it.
In the explanation mention ONLY the evidence types that are actually present in the items you cite, and keep each evidence item's type exactly as labelled (excavated / written source / hypothesis) and its author; never call a written source an excavation result.
Reply as JSON: {"verdict": "...", "explain": "<2 short sentences in ${lang === 'kk' ? 'Kazakh' : lang === 'ru' ? 'Russian' : 'English'}, quoting the evidence, with [n]>", "cite": [numbers]}`;
  // Ollama істемесе — қате жоғары қарай кетеді (503 offline), «дерек жоқ» деп жасырылмайды
  // модель жауабы JSON болмаса — бір рет қайталаймыз; тағы болмаса — «техникалық ақау» (дерек жоқ ЕМЕС)
  // жалпы мерзім: бүкіл тексеру ≤ 45 с. Модель үлгермесе — «уақыт бітті» күйі + табылған фрагменттер (көрсетілімде ілініп қалмау үшін)
  const T0 = Date.now(), LIMIT = +process.env.CHECK_LIMIT || 45000; const left = () => LIMIT - (Date.now() - T0);
  const isTimeout = (e) => e && (e.name === 'TimeoutError' || e.name === 'AbortError');
  const timeoutResult = () => ({ lang, verdict: 'timeout', explain: { kk: 'Модель 45 с ішінде жауап бере алмады. Төменде — біз тапқан дереккөз фрагменттері; вердикт шығарылған жоқ.', ru: 'Модель не успела ответить за 45 с. Ниже — найденные фрагменты источников; вердикт не выносился.', en: 'The model did not answer within 45 s. Below are the source fragments we found; no verdict was given.' }[lang], sources: facts.slice(0, 3).map((f) => ({ title: f.title, status: f.status, text: f.text, source: f.source })), bid: null, part: null });
  let out = null;
  for (let k = 0; k < 2 && !out; k++) { if (left() < 3000) return timeoutResult(); let raw; try { raw = await ollama([{ role: 'system', content: sys }, { role: 'user', content: `EVIDENCE:\n${ctx || '(none)'}\n\nCLAIM: ${claim}\n\nWrite "explain" in ${lang === 'kk' ? 'Kazakh' : lang === 'ru' ? 'Russian' : 'English'}.` }], true, 260, left()); } catch (e) { if (isTimeout(e)) return timeoutResult(); throw e; } try { out = JSON.parse(raw); } catch { out = null; } }
  if (!out) throw Object.assign(new Error('bad model output'), { code: 'failed' });
  if (!facts.length) out = { verdict: 'nodata', explain: out.explain || '', cite: [] };
  const used = (out.cite || []).map((n) => facts[n - 1]).filter(Boolean);
  if (process.env.DEBUG_CHECK) console.error('[check]', JSON.stringify({ claim, model: out, facts: facts.map((f, i) => `${i + 1}:${f.status}:${f.text.slice(0, 70)}`) }));
  const top = used[0] || facts[0];
  const ev0 = used.length ? used : facts.slice(0, 2); let v2 = fixVerdict(out.verdict, ev0, claim);
  // модельдің өз түсіндірмесі «дерек жоқ / айтылмайды» десе — бұл «дерек жоқ», «дәлелденбеген» емес
  const ABS = /не найден|не обнаружен|табылмаған|табылмады|not found|not been found|гипотез|болжам|hypothes/i;
  const cStems = claim.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((w) => w.length >= 5 && !/^(саура|sauran|сауран|болға|болды|болып|болат|стоял|был[аио]?$|there|which|where|city|қала|город)/.test(w)).map((w) => w.slice(0, Math.max(5, Math.ceil(w.length * 0.7))));
  const evSaysAbsent = ev0.some((f) => ABS.test(f.text) && cStems.some((st) => f.text.toLowerCase().includes(st))); // «табылмаған/болжам» дейтін фрагмент тұжырымның өз тақырыбы туралы болуы керек // дереккөз «табылмаған/болжам» десе — бұл «дәлелденбеген», «дерек жоқ» емес
  if (v2 === 'unproven' && !evSaysAbsent && /не упоминается|нет (никаких )?(сведений|данных|упоминани[йяе])|не упомина|ешқандай (мәлімет|дерек)|айтылмайды|does not mention|no (mention|information|data)/i.test(out.explain || '')) v2 = 'nodata';
  if (v2 !== out.verdict && v2 !== 'nodata' && ev0[0]) { // ереже вердиктті өзгертсе — түсіндірмені дереккөз мәтінінен құрастырамыз (модель қателескен сөйлемді қалдырмаймыз)
    const T = { kk: { refuted: 'Расталмайды. Дереккөз:', unproven: 'Дәлелденбеген. Дереккөз:', disputed: 'Ғалымдар дауласады. Дереккөз:' }, ru: { refuted: 'Не подтверждается. Источник:', unproven: 'Не доказано. Источник:', disputed: 'Учёные спорят. Источник:' }, en: { refuted: 'Not supported. Source:', unproven: 'Not proven. Source:', disputed: 'Scholars disagree. Source:' } };
    out.explain = `${(T[lang] || T.ru)[v2] || ''} ${qt(ev0[0].text)}`;
  }
  // 1) өзін-өзі тексеру: түсіндірме қай вердиктті қолдайды? (екінші қысқа өту) — «200 м, бірақ расталды» сияқты қайшылықты ұстайды
  if (out.explain && v2 === 'confirmed' && left() > 6000) { // тек «расталды» дегенді қайта тексереміз: жалған растау — ең зиянды қате
    try { const chk = JSON.parse(await ollama([{ role: 'system', content: 'Read the CLAIM and the EXPLANATION written by a fact-checker. Which verdict does the EXPLANATION actually support? confirmed / refuted / unproven / disputed / nodata. Reply JSON {"verdict": "..."}' }, { role: 'user', content: `CLAIM: ${claim}\nEXPLANATION: ${out.explain}` }], true, 30, Math.min(20000, left()))); if (['refuted', 'unproven'].includes(chk.verdict)) { v2 = fixVerdict(chk.verdict, ev0, claim); out.flipped = true; } } catch {}
  }
  // 2) атрибуция: түсіндірме «қазба» десе, ал келтірілгендер арасында қазба факті жоқ (немесе керісінше) — шаблонмен қайта жазамыз
  const cited = ev0.map((f) => f.status); const EXCW = /раскоп|археолог|қазба|қазып|excavat|archaeolog/i, TXTW = /письм|летопис|жазба|written|chronicle/i;
  const badAttr = (EXCW.test(out.explain || '') && !cited.includes('excavated') && !/не найден|не обнаруж|табылмаған|not (been )?found|no .* excavated/i.test(out.explain || '')) || (TXTW.test(out.explain || '') && !cited.includes('text'));
  const ST = { kk: { excavated: 'Қазба', text: 'Жазба дерек', hypothesis: 'Болжам' }, ru: { excavated: 'Раскопки', text: 'Письменный источник', hypothesis: 'Гипотеза' }, en: { excavated: 'Excavation', text: 'Written source', hypothesis: 'Hypothesis' } }[lang];
  const VW = { kk: { confirmed: 'Расталды.', refuted: 'Расталмайды.', unproven: 'Дәлелденбеген.', disputed: 'Ғалымдар дауласады.', nodata: 'Дерек жоқ.' }, ru: { confirmed: 'Подтверждено.', refuted: 'Не подтверждается.', unproven: 'Не доказано.', disputed: 'Учёные спорят.', nodata: 'Данных нет.' }, en: { confirmed: 'Confirmed.', refuted: 'Not supported.', unproven: 'Not proven.', disputed: 'Scholars disagree.', nodata: 'No data.' } }[lang];
  const NOD = { kk: 'Біздің дереккөздерде бұл туралы мәлімет жоқ.', ru: 'В наших источниках об этом ничего не сказано.', en: 'Our sources say nothing about this.' }[lang];
  // шаблон түсіндірме: вердикт + келтірілген фрагменттер (дерек жоқ болса — бөтен фрагментті дәлел ретінде келтірмейміз)
  const tplExplain = () => v2 === 'nodata' ? `${VW.nodata} ${NOD}` : VW[v2] + ' ' + ev0.slice(0, 2).map((f) => `${ST[f.status]} (${f.source}): ${qt(f.text)}`).join(' ');
  if ((badAttr || out.flipped) && ev0.length) out.explain = tplExplain();
  // 3) негіздеме тексерісі: түсіндірмедегі әр сан мен әр [n] сілтеме нақты келтірілген фрагменттен алынуы керек;
  //    түсіндірме вердиктке қайшы сөзбен басталмауы керек. Әйтпесе — түсіндірме дереккөз фрагменттерінен қайта құрастырылады.
  if (out.explain && ev0.length && !out.flipped && !badAttr) {
    const ex = out.explain; const src = ev0.map((f) => f.text).join(' ') + ' ' + claim; const norm = (x) => x.replace(',', '.');
    const srcNums = new Set((src.match(/\d+(?:[.,]\d+)?/g) || []).map(norm)); // сандар толық сан ретінде салыстырылады («5» ≠ «15»)
    const nums = (ex.replace(/\[\d+(?:\s*,\s*\d+)*\]/g, ' ').match(/\d+(?:[.,]\d+)?/g) || []).filter((n) => !srcNums.has(norm(n)));
    const refs = [...ex.matchAll(/\[(\d+(?:\s*,\s*\d+)*)\]/g)].flatMap((m) => m[1].split(',').map((x) => +x.trim())); const citeSet = new Set((used.length ? used : facts.slice(0, 3)).map((f) => facts.indexOf(f) + 1)); // көрсетілетін фрагменттермен бірдей // цитата тізімі бос болса — тек көрсетілетін фрагменттер
    const badRef = refs.some((n) => !citeSet.has(n));
    const POS = /^\s*(подтвержд|верно|правда|расталды|рас\b|дұрыс|confirmed|true|correct)/i, NEG = /^\s*(не подтвержд|неверно|опроверг|расталмайды|дұрыс емес|not (supported|confirmed|true)|refuted|false)/i;
    const clash = (v2 === 'confirmed' && NEG.test(ex)) || (v2 !== 'confirmed' && POS.test(ex) && !NEG.test(ex));
    if (nums.length || badRef || clash || v2 === 'nodata' && out.verdict !== 'nodata') { out.explain = tplExplain(); out.rebuilt = nums.length ? 'numbers' : badRef ? 'refs' : clash ? 'verdict' : 'nodata'; }
  }
  if (v2 === 'nodata' && out.explain) out.explain = out.explain.replace(/\s*\[\d+(?:,\s*\d+)*\]/g, ''); // «дерек жоқ» — фрагмент көрсетілмейді, сондықтан [n] де жоқ
  // тіл тексерісі: түсіндірме интерфейс тілінде болмаса — дереккөз мәтінінен шаблон
  const wrongLang = (t) => (lang === 'ru' && /[әғқңөұүһі]/i.test(t)) || (lang === 'en' && /[а-яё]/i.test(t)) || (lang === 'kk' && !/[әғқңөұүһі]/i.test(t) && /[a-z]{4}/i.test(t));
  if (out.explain && wrongLang(out.explain)) { const W = { kk: { confirmed: 'Расталды.', refuted: 'Расталмайды.', unproven: 'Дәлелденбеген.', disputed: 'Ғалымдар дауласады.', nodata: 'Дерек жоқ.' }, ru: { confirmed: 'Подтверждено.', refuted: 'Не подтверждается.', unproven: 'Не доказано.', disputed: 'Учёные спорят.', nodata: 'Данных нет.' }, en: { confirmed: 'Confirmed.', refuted: 'Not supported.', unproven: 'Not proven.', disputed: 'Scholars disagree.', nodata: 'No data.' } }[lang]; out.explain = W[v2] + (v2 !== 'nodata' && ev0[0] ? ` ${qt(ev0[0].text)}` : ''); }
  return { lang, verdict: v2, explain: out.explain || '', rebuilt: out.rebuilt || (out.flipped ? 'selfcheck' : badAttr ? 'attribution' : null), sources: (v2 === 'nodata' ? [] : used.length ? used : facts.slice(0, 3)).map((f) => ({ title: f.title, status: f.status, text: f.text, source: f.source })), bid: top ? (top.part ? null : top.id) : null, part: top?.part ? top.id : null };
}
// модель шатасса — қарапайым ережемен түзету: «табылмаған/болжам» → «дәлелденбеген», «дауласады» → «даулы»
function fixVerdict(v, used, claim = '') {
  const t = used.map((f) => f.text.toLowerCase()).join(' ');
  if (/не найден|табылмаған|not found|not been found|excavated — it is only|лишь гипотеза|болжам ғана/.test(t) && v === 'refuted') return 'unproven';
  if (/расходятся|дауласады|келіспейді|disagree|спорн/.test(t) && v !== 'refuted') return 'disputed';
  // «дәлелденбеген» тек дереккөз «табылмаған» не «болжам» десе ғана; әйтпесе — «дерек жоқ»
  if (v === 'unproven' && !/не найден|не обнаружен|табылмаған|табылмады|not found|not been found|гипотез|болжам|hypothes/.test(t)) return 'nodata';
  // «жеті қабырға» ережесі — тек қабырға туралы тұжырымға (басқа тұжырымдарды бұзбау үшін)
  if (/домонгол|моңғолға дейінгі|pre-mongol/.test(t) && v === 'confirmed' && /стен|қабырға|wall/i.test(claim)) return 'refuted';
  return ['confirmed', 'refuted', 'unproven', 'disputed', 'nodata'].includes(v) ? v : 'nodata';
}
// ---- Салыстыру: дереккөзсіз «жай ИИ» мен біздің гид ----
async function compare(q, uiLang) {
  const lang = ['kk', 'ru', 'en'].includes(uiLang) ? uiLang : detect(q);
  const plain = await ollama([{ role: 'system', content: `Answer the question about history briefly and confidently, 2-3 sentences, in ${lang === 'kk' ? 'Kazakh' : lang === 'ru' ? 'Russian' : 'English'}.` }, { role: 'user', content: q }], false, 200);
  const g = await guide(q, lang);
  return { plain, grounded: g.answer, sources: g.sources };
}

async function api(req, res) {
  const send = (c, o) => { res.writeHead(c, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(o)); };
  try {
    if (req.url.startsWith('/api/guide') && req.method === 'POST') { let b = ''; for await (const ch of req) b += ch; const j = JSON.parse(b); return send(200, await guide(j.q.slice(0, 300), j.lang)); }
    if (req.url.startsWith('/api/check') && req.method === 'POST') { let b = ''; for await (const ch of req) b += ch; const j = JSON.parse(b); return send(200, await check(j.q.slice(0, 400), j.lang)); }
    if (req.url.startsWith('/api/compare') && req.method === 'POST') { let b = ''; for await (const ch of req) b += ch; const j = JSON.parse(b); return send(200, await compare(j.q.slice(0, 300), j.lang)); }
    send(404, { error: 'not found' });
  } catch (e) {
    const down = /fetch failed|ECONNREFUSED|timeout|aborted/i.test(String(e?.cause?.code || e?.name || e?.message || e));
    send(503, { error: down ? 'offline' : 'failed', detail: String(e?.message || e) });
  }
}

if (DEV) {
  const { createServer } = await import('vite');
  const vite = await createServer({ root: ROOT, server: { middlewareMode: true, hmr: { port: 24700 } }, appType: 'spa' });
  http.createServer((req, res) => (req.url.startsWith('/api/') ? api(req, res) : vite.middlewares(req, res))).listen(PORT, HOST, () => console.log(`dev http://localhost:${PORT}`));
} else {
  const DIST = path.join(ROOT, 'dist');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.pdf': 'application/pdf' };
  http.createServer((req, res) => {
    if (req.url.startsWith('/api/')) return api(req, res);
    let f = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  }).listen(PORT, HOST, () => console.log(`http://localhost:${PORT}`));
}
