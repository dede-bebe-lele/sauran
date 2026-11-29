// Олжа карточкасы — мұражай жапсырмасы сияқты: нақты фото (лицензиясы рұқсат етсе) немесе түпнұсқа есептегі фотоға сілтеме,
// табылған жылы, орны (қазба), кім қазды, қазір қайда сақталады, жарияланым. Деректер: public/data/finds.json (sources/FINDS_NOTES.md).
import React, { useState } from 'react';

const TL = {
  kk: { found: 'Олжа табылды', year: 'Табылған жылы', where: 'Қай жерден', who: 'Кім қазды', kept: 'Қазір қайда', mat: 'Материал', size: 'Өлшемі', src: 'Жарияланым', orig: 'Түпнұсқа фото — қазба есебінде ↗', page: 'Есеп беті ↗', noPhoto: 'Бұл заттың ашық лицензиялы фотосы жоқ — суретті авторлық құқықпен қорғалған есептен көшірмейміз, сілтеме береміз.', close: 'Күнделікке салу', q: 'Бұл туралы біз қайдан білеміз?', opts: { excavated: 'Қазбадан', text: 'Жазба деректен', hypothesis: 'Бұл — болжам' }, yes: 'Дұрыс!', no: 'Жоқ. Дұрыс жауабы:', why: { excavated: 'Археологтар оны жерден тауып, өлшеп, есепте жариялаған.', text: 'Ол туралы ескі жазба дерек айтады — затты ешкім қазып алмаған.', hypothesis: 'Тікелей дәлел жоқ — бұл ғалымдардың немесе біздің жорамалымыз.' }, unk: 'белгісіз', spot: 'Ойындағы табылған орны — шартты; нақты орны жоғарыда жазылған.' },
  ru: { found: 'Находка!', year: 'Год находки', where: 'Где найдено', who: 'Кто раскопал', kept: 'Где хранится', mat: 'Материал', size: 'Размер', src: 'Публикация', orig: 'Оригинальное фото — в отчёте раскопок ↗', page: 'Страница отчёта ↗', noPhoto: 'Открыто лицензированного фото этой вещи нет — мы не копируем снимки из защищённого отчёта, а даём ссылку.', close: 'В дневник', q: 'Откуда мы об этом знаем?', opts: { excavated: 'Из раскопок', text: 'Из письменного источника', hypothesis: 'Это гипотеза' }, yes: 'Верно!', no: 'Нет. Правильный ответ:', why: { excavated: 'Археологи нашли это в земле, обмерили и опубликовали в отчёте.', text: 'Об этом говорит старый письменный источник — саму вещь никто не выкопал.', hypothesis: 'Прямых доказательств нет — это предположение учёных или наше.' }, unk: 'неизвестно', spot: 'Место находки в игре — условное; настоящее место указано выше.' },
  en: { found: 'You found it!', year: 'Year found', where: 'Where', who: 'Excavated by', kept: 'Kept at', mat: 'Material', size: 'Size', src: 'Publication', orig: 'Original photo — in the excavation report ↗', page: 'Report page ↗', noPhoto: 'There is no openly licensed photo of this object — we do not copy images from copyrighted reports, we link to them.', close: 'Add to journal', q: 'How do we know about it?', opts: { excavated: 'From excavation', text: 'From a written source', hypothesis: 'It is a hypothesis' }, yes: 'Right!', no: 'No. The right answer:', why: { excavated: 'Archaeologists found it in the ground, measured it and published it in a report.', text: 'An old written source tells us — nobody dug the object up.', hypothesis: 'There is no direct evidence — it is a guess by scholars or by us.' }, unk: 'unknown', spot: 'The spot in the game is symbolic; the real find spot is given above.' },
};
const short = (c) => { const t = String(c).replace(/https?:\/\/\S+/g, '').replace(/\s+—\s*$/, '').trim(); const first = t.split(/(?<=[.»])\s/)[0]; return first.length > 170 ? first.slice(0, 167) + '…' : first; };
const host = (u) => { try { return new URL(u).hostname.replace('www.', ''); } catch { return u; } };
const tx = (o, lang) => (o == null ? null : typeof o === 'string' ? o : o[lang] || o.ru || o.kk || o.en);

export function FindCard({ id, lang, part, d = {}, ev, n, onClose }) {
  const t = TL[lang] || TL.ru; const p = part || {}; d = d || {};
  const src = ev?._sources?.[d.source || p.source];
  const yr = [d.year, tx(d.year_note, lang)].filter(Boolean).join(' — ');
  const [guess, setGuess] = useState(null); const truth = p.status || 'excavated';
  const rows = [[t.year, yr || t.unk], [t.where, tx(d.where, lang)], [t.who, d.who], [t.kept, tx(d.kept, lang)], [t.mat, tx(p.material, lang)], [t.size, tx(p.size, lang)]].filter(([, v]) => v && v !== '—');
  return (
    <div className="find-bg" onPointerDown={(e) => e.stopPropagation()} onClick={onClose}>
      <article className="find-card" onClick={(e) => e.stopPropagation()}>
        <p className="kicker">✦ {t.found} · {n}/10</p>
        <h2>{tx(p.name, lang) || id}</h2>
        <div className="find-quiz">
          <b>{t.q}</b>
          <div className="row">{['excavated', 'text', 'hypothesis'].map((k) => <button key={k} className={'chip ' + (guess ? (k === truth ? 'ok' : k === guess ? 'bad' : '') : '')} disabled={!!guess} onClick={() => setGuess(k)}>{t.opts[k]}</button>)}</div>
          {guess && <p className={guess === truth ? 'good' : 'warn'}>{guess === truth ? t.yes : `${t.no} ${t.opts[truth]}.`} {t.why[truth]}</p>}
        </div>
        <figure className="find-photo">
          {d.photo ? (<>
            <img src={d.photo.file} alt={tx(p.name, lang) || ''} />
            <figcaption>{d.photo.is_context && <b className="ctx">{tx(d.photo.caption, lang)} </b>}📷 {d.photo.author}, {d.photo.license} · <a href={d.photo.url} target="_blank" rel="noreferrer">{host(d.photo.url)} ↗</a></figcaption>
          </>) : (
            <div className="find-nophoto">
                            <small>{t.noPhoto}</small>
              {d.report_url && <a className="chip" href={d.report_url} target="_blank" rel="noreferrer">{t.orig}</a>}
              {d.report_caption && <small className="muted">«{short(d.report_caption)}»</small>}
            </div>
          )}
        </figure>
        {tx(d.fact, lang) && <p className="lead">{tx(d.fact, lang)}</p>}
        {!tx(d.fact, lang) && tx(p.what, lang) && <p className="lead">{tx(p.what, lang)}</p>}
        {guess && <p className="find-src"><b>{t.src}:</b> {src?.cite || d.source || p.source}{d.page ? ' — ' + d.page : p.page ? ' — ' + p.page : ''}{src?.url ? <> · <a href={src.url} target="_blank" rel="noreferrer">{t.page}</a></> : null}{d.report_url && d.photo ? <> · <a href={d.report_url} target="_blank" rel="noreferrer">{t.orig}</a></> : null}</p>}
        {guess && <dl className="find-dl">{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>}
        <p className="muted find-note">{t.spot}</p>
        <div className="row find-foot"><button className="primary" onClick={onClose}>{t.close}</button></div>
      </article>
    </div>
  );
}
