import { useEffect, useMemo, useRef, useState } from 'react';
import { toDateStr, todayStr } from '../utils/date';
import { ChevronLeft, ChevronRight } from './Icons';

const WEEK = ['월', '화', '수', '목', '금', '토', '일'];

// 깃허브 잔디처럼 1년을 월 단위 블록(세로 7칸=요일, 가로=주)으로 보여준다.
// 색 농도는 그날 읽은 쪽수 (10쪽 미만 / 20쪽 미만 / 40쪽 미만 / 40쪽 이상).
// rows: 4달씩 3줄로 1년을 한 번에 보여준다(가로 스크롤 없음).
export default function ReadingGrass({ records, rows = false }) {
  const today = todayStr();
  const thisYear = Number(today.slice(0, 4));
  const firstYear = useMemo(
    () => Math.min(thisYear, ...records.map((r) => Number(r.date.slice(0, 4)))),
    [records, thisYear]
  );
  const [year, setYear] = useState(thisYear);
  const scroller = useRef(null);

  const pagesByDate = useMemo(() => {
    const map = {};
    records.forEach((r) => (map[r.date] = (map[r.date] || 0) + r.pages));
    return map;
  }, [records]);

  const level = (p) => (!p ? 0 : p < 10 ? 1 : p < 20 ? 2 : p < 40 ? 3 : 4);

  const months = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) => {
        const offset = (new Date(year, m, 1).getDay() + 6) % 7;
        const days = new Date(year, m + 1, 0).getDate();
        const cells = Array(offset).fill(null);
        for (let d = 1; d <= days; d++) cells.push(toDateStr(new Date(year, m, d)));
        while (cells.length % 7) cells.push(null);
        const readDays = cells.filter((d) => d && pagesByDate[d]).length;
        return { m, cells, readDays };
      }),
    [year, pagesByDate]
  );

  const yearPrefix = String(year);
  const yearDays = Object.keys(pagesByDate).filter((d) => d.startsWith(yearPrefix));
  const yearPages = yearDays.reduce((s, d) => s + pagesByDate[d], 0);

  // 모바일에서 이번 달이 보이도록 가로 스크롤을 맞춘다
  useEffect(() => {
    const el = scroller.current;
    if (!el || year !== thisYear) return;
    const fit = () => {
      const cur = el.querySelector('.grass-month.current');
      if (cur) el.scrollLeft = cur.offsetLeft - el.clientWidth + cur.offsetWidth + 8;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [year, thisYear]);

  const renderMonth = ({ m, cells, readDays }) => {
    const current = year === thisYear && m === Number(today.slice(5, 7)) - 1;
    return (
      <div key={m} className={`grass-month ${current ? 'current' : ''}`}>
        <span className="grass-label">{m + 1}월{readDays ? <em>{readDays}</em> : null}</span>
        <div className="grass-cells" key={year}>
          {cells.map((d, i) =>
            d ? (
              <span
                key={d}
                className={`g g${level(pagesByDate[d])} ${d === today ? 'today' : ''} ${d > today ? 'future' : ''}`}
                style={{ '--i': i }}
                data-tip={`${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 · ${pagesByDate[d] ? `${pagesByDate[d]}쪽` : '기록 없음'}`}
              />
            ) : (
              <span key={`e${i}`} className="g blank" />
            )
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`grass ${rows ? 'grass-grid' : ''}`}>
      <div className="grass-head">
        <p className="small">
          <b>{year}년</b> <span className="muted">{yearDays.length}일 읽음 · {yearPages.toLocaleString()}쪽</span>
        </p>
        <div className="grass-year">
          <button className="icon-btn sm" aria-label="이전 해" disabled={year <= firstYear} onClick={() => setYear((y) => y - 1)}><ChevronLeft width={16} height={16} /></button>
          <span>{year}</span>
          <button className="icon-btn sm" aria-label="다음 해" disabled={year >= thisYear} onClick={() => setYear((y) => y + 1)}><ChevronRight width={16} height={16} /></button>
        </div>
      </div>

      {rows ? (
        <div className="grass-rows">
          {[0, 1, 2].map((r) => (
            <div key={r} className="grass-row">{months.slice(r * 4, r * 4 + 4).map(renderMonth)}</div>
          ))}
        </div>
      ) : (
        <div className="grass-body">
          <div className="grass-weekdays" aria-hidden="true">
            {WEEK.map((w, i) => <span key={w}>{i % 2 === 0 ? w : ''}</span>)}
          </div>
          <div className="grass-scroll" ref={scroller}>
            {months.map(renderMonth)}
          </div>
        </div>
      )}

      <div className="grass-legend muted small">
        <span>적게</span>
        {[0, 1, 2, 3, 4].map((l) => <i key={l} className={`g g${l}`} />)}
        <span>많이</span>
      </div>
    </div>
  );
}
