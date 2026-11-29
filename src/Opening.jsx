// Кинематографиялық кіріспе: «Ерте, ерте, ертеде…» — қазақ ертегісінің дәстүрлі басталуы.
// Камера бұлттардан қалаға түседі (CameraRig, mode 'opening'); мәтін кезең-кезеңімен шығады. Кез келген уақытта өткізіп жіберуге болады.
import React, { useEffect, useState } from 'react';

const TX = {
  kk: ['Ерте, ерте, ертеде…', 'Қаратау мен Сырдарияның арасындағы кең далада Сауран деген қала болыпты.', 'Бүгін одан мүжілген қабырғалар мен қазылған ғимарат іргетастары қалды. Біз оның қандай болуы мүмкін екенін көрсетеміз — және дәлел қай жерде бітетінін.', 'XIV–XVIII ғасырлар · Түркістан өңірі', 'Бастау', 'Өткізу'],
  ru: ['Давным-давно…', 'В широкой степи между Каратау и Сырдарьёй стоял город Сауран.', 'Сегодня от него остались оплывшие стены и раскопанные основания зданий. Мы показываем, каким он мог быть, — и где кончаются доказательства.', 'XIV–XVIII века · Туркестанский край', 'Начать', 'Пропустить'],
  en: ['Long, long ago…', 'On the wide steppe between the Karatau mountains and the Syr Darya stood a city called Sauran.', 'Today weathered walls and excavated foundations remain. We show what it may have looked like — and where the evidence ends.', '14th–18th centuries · Turkestan region', 'Begin', 'Skip'],
};
function Orn({ w = 360 }) {
  return (
    <svg className="op-orn" viewBox="0 0 240 24" width={w} height={w / 10} aria-hidden>
      <defs><pattern id="opqm" width="40" height="24" patternUnits="userSpaceOnUse">
        <path d="M20 22 V12 C20 2 8 2 9 10 C10 15 15 14 15 10 M20 12 C20 2 32 2 31 10 C30 15 25 14 25 10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </pattern></defs>
      <rect width="240" height="24" fill="url(#opqm)" />
    </svg>
  );
}
export function Opening({ lang, onDone }) {
  const t = TX[lang] || TX.ru; const [st, setSt] = useState(0);
  useEffect(() => { const ids = [1800, 5200, 9400, 12600].map((ms, k) => setTimeout(() => setSt(k + 1), ms)); return () => ids.forEach(clearTimeout); }, []);
  return (
    <div className={'opening st' + st} onClick={() => (st < 4 ? setSt(4) : null)}>
      <div className="op-sky" />
      <div className="op-stars" />
      <div className="op-text">
        <p className={'op-l l0 ' + (st >= 0 && st < 4 ? 'on' : '')}>{t[0]}</p>
        <p className={'op-l l1 ' + (st >= 1 && st < 4 ? 'on' : '')}>{t[1]}</p>
        <p className={'op-l l2 ' + (st >= 2 && st < 4 ? 'on' : '')}>{t[2]}</p>
      </div>
      <div className={'op-title ' + (st >= 4 ? 'on' : '')}>
        <Orn />
        <h1>{lang === 'en' ? 'SAURAN' : 'САУРАН'}</h1>
        <Orn />
        <p>{t[3]}</p>
        <div className="row"><button className="primary big" onClick={(e) => { e.stopPropagation(); onDone(); }}>{t[4]}</button></div>
      </div>
      {st < 4 && <button className="ghost op-skip" onClick={(e) => { e.stopPropagation(); setSt(4); }}>{t[5]} →</button>}
    </div>
  );
}
