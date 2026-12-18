import { useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import { addDays, toDateStr, todayStr } from '../utils/date';
import { longestStreak, readingStreak } from '../utils/calc';
import ReadingGrass from '../components/ReadingGrass';
import { ChevronLeft, ChevronRight } from '../components/Icons';

const WEEK = ['월', '화', '수', '목', '금', '토', '일'];

export default function CalendarPage() {
  const { records } = useData();
  const [slide, setSlide] = useState('');
  const today = todayStr();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [selected, setSelected] = useState(today);

  const pagesByDate = useMemo(() => {
    const map = {};
    records.forEach((r) => (map[r.date] = (map[r.date] || 0) + r.pages));
    return map;
  }, [records]);
  // 지금 이어지고 있는 연속 독서 날짜들 (오늘 안 읽었으면 어제까지)
  const streak = readingStreak(records);
  const best = longestStreak(records);
  const streakDays = useMemo(() => {
    if (!streak) return new Set();
    const end = pagesByDate[today] ? today : addDays(today, -1);
    return new Set(Array.from({ length: streak }, (_, i) => addDays(end, -i)));
  }, [streak, pagesByDate, today]);
  const streakEnd = streak ? [...streakDays][0] : null;

  const cells = useMemo(() => {
    const first = new Date(cursor.y, cursor.m, 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= days; d++) out.push(toDateStr(new Date(cursor.y, cursor.m, d)));
    while (out.length % 7) out.push(null);
    return out;
  }, [cursor]);

  const move = (n) => {
    setSlide(n > 0 ? 'from-right' : 'from-left');
    setCursor(({ y, m }) => {
    const d = new Date(y, m + n, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  };
  const heat = (pages) => (pages ? Math.min(1, pages / 40) : 0);
  const goToday = () => {
    const d = new Date();
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
    setSelected(today);
  };

  const monthPrefix = `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}`;
  const monthPages = Object.entries(pagesByDate).filter(([d]) => d.startsWith(monthPrefix)).reduce((s, [, v]) => s + v, 0);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">이번 달 {monthPages.toLocaleString()}쪽 읽음</p>
          <h1>캘린더</h1>
        </div>
      </div>

      <div className="cal-layout">
        <section className="card cal-card">
          <div className="cal-head">
            <button className="icon-btn" onClick={() => move(-1)} aria-label="이전 달"><ChevronLeft /></button>
            <h2>{cursor.y}년 {cursor.m + 1}월</h2>
            <button className="icon-btn" onClick={() => move(1)} aria-label="다음 달"><ChevronRight /></button>
            <button className="btn btn-secondary btn-sm today-btn" onClick={goToday}>오늘</button>
          </div>
          <div className="cal-grid" key={`${cursor.y}-${cursor.m}`} data-slide={slide}>
            {WEEK.map((w, i) => <div key={w} className={`cal-week ${i === 6 ? 'sun' : i === 5 ? 'sat' : ''}`}>{w}</div>)}
            {cells.map((d, i) =>
              d ? (
                <button
                  key={d}
                  className={`cal-cell ${d === selected ? 'selected' : ''} ${d === today ? 'today' : ''} ${streakDays.has(d) ? `in-streak ${!streakDays.has(addDays(d, -1)) || i % 7 === 0 ? 'run-start' : ''} ${!streakDays.has(addDays(d, 1)) || i % 7 === 6 ? 'run-end' : ''}` : ''}`}
                  onClick={() => setSelected(d)}
                  style={{ '--heat': heat(pagesByDate[d]) }}
                  data-tip={pagesByDate[d] ? `${pagesByDate[d]}쪽 읽음` : undefined}
                >
                  <span className="cal-day">{Number(d.slice(8))}</span>
                  {d === streakEnd && <span className="cal-flame" aria-label={`${streak}일 연속`}>🔥</span>}
                  {pagesByDate[d] ? <span className="cal-pages">{pagesByDate[d]}쪽</span> : null}
                </button>
              ) : (
                <div key={`e-${i}`} className="cal-cell empty" />
              )
            )}
          </div>
          <div className="cal-legend muted small">
            <span><i className="lg-heat" /> 진할수록 많이 읽은 날</span>
            <span><i className="lg-streak" /> 지금 이어지는 연속 독서</span>
          </div>
        </section>

        <section className="card streak-card">
          <div className="section-head"><h2>독서 스트릭</h2></div>
          <div className="streak-card-stats">
            <div className={`streak-card-now ${streak >= 7 ? 'hot' : ''} ${streak === 0 ? 'off' : ''}`}>
              <span className="flame">🔥</span>
              <div>
                <p className="stat-label">지금 연속</p>
                <p className="stat-value sm">{streak}<small>일</small></p>
              </div>
            </div>
            <div>
              <p className="stat-label">최장 연속</p>
              <p className="stat-value sm">{best}<small>일</small></p>
            </div>
          </div>
          <ReadingGrass records={records} rows />
        </section>
      </div>
    </div>
  );
}
