import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '../context/DataContext';
import { dailySeries, doneInYear, genreDone, monthlyDone, monthlySeries, totalPages, weeklySeries } from '../utils/calc';
import { STATUS } from '../utils/constants';
import { currentYear } from '../utils/date';
import EmptyState from '../components/EmptyState';
import CountUp from '../components/CountUp';

const PRIMARY = '#1f5f3f';
const axis = { fontSize: 12, fill: '#6a6a6a' };

function ChartTip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <p className="muted small">{label}</p>
      <p><b>{payload[0].value}</b>{unit}</p>
    </div>
  );
}

export default function Stats() {
  const { records, books, genres } = useData();
  const yearDone = doneInYear(books);
  const [range, setRange] = useState('daily');
  const [active, setActive] = useState(null);
  const series = useMemo(
    () => (range === 'daily' ? dailySeries(records) : range === 'weekly' ? weeklySeries(records) : monthlySeries(records)),
    [records, range]
  );
  const months = useMemo(() => monthlyDone(books), [books]);
  const genreData = useMemo(() => genreDone(books, genres), [books, genres]);
  const doneTotal = books.filter((b) => b.status === STATUS.DONE).length;
  const rangeSum = series.reduce((s, x) => s + x.pages, 0);
  const desc = { daily: '최근 14일', weekly: '최근 8주 (월요일 시작)', monthly: '최근 12개월' }[range];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">한눈에 보는 나의 독서</p>
          <h1>독서 통계</h1>
        </div>
      </div>

      <Link to="/story" className="movie-banner">
        <div className="movie-glow" />
        <div className="movie-play">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>
        </div>
        <div className="grow">
          <p className="movie-eyebrow">BOOKMOMENT · YEAR IN REVIEW</p>
          <p className="movie-title">{currentYear()} 나의 독서 무비 🎬</p>
          <p className="movie-sub">올해 읽은 책과 기억에 남은 문장을 3D 영상으로 만나보세요</p>
        </div>
        <span className="movie-cta">재생하기 →</span>
      </Link>

      <section className="stat-grid three">
        <div className="card stat-card"><p className="stat-label">전체 읽은 페이지</p><p className="stat-value"><CountUp value={totalPages(records)} /><small>쪽</small></p></div>
        <div className="card stat-card"><p className="stat-label">전체 완독</p><p className="stat-value"><CountUp value={doneTotal} /><small>권</small></p></div>
        <div className="card stat-card"><p className="stat-label">{currentYear()}년 완독</p><p className="stat-value"><CountUp value={yearDone} /><small>권</small></p></div>
      </section>

      <section className="card">
        <div className="section-head wrap">
          <div>
            <h2>읽은 페이지 수</h2>
            <p className="muted small">{desc} · 합계 {rangeSum.toLocaleString()}쪽</p>
          </div>
          <div className="seg seg-sm">
            {[['daily', '일별'], ['weekly', '주별'], ['monthly', '월별']].map(([k, l]) => (
              <button key={k} className={`seg-btn ${range === k ? 'active' : ''}`} onClick={() => setRange(k)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={series} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#ebebeb" />
              <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={{ stroke: '#dddddd' }} interval="preserveStartEnd" minTickGap={8} />
              <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<ChartTip unit="쪽" />} cursor={{ fill: '#f2f2f2' }} />
              <Bar dataKey="pages" fill={PRIMARY} radius={[6, 6, 0, 0]} maxBarSize={36} animationDuration={700} key={range} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <div className="section-head"><h2>{currentYear()}년 월별 완독 권수</h2></div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={months} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#ebebeb" />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={{ stroke: '#dddddd' }} interval={0} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTip unit="권" />} cursor={{ fill: '#f2f2f2' }} />
                <Bar dataKey="count" fill="#4f8a6b" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <div className="section-head"><h2>장르별 완독 비율</h2></div>
          {genreData.length === 0 ? (
            <EmptyState title="아직 완독한 책이 없어요" desc="책을 끝까지 읽으면 장르별 비율을 보여드릴게요." />
          ) : (
            <div className="donut-wrap">
              <div className="donut">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={genreData} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="90%" paddingAngle={2} stroke="none" onMouseEnter={(_, i) => setActive(i)} onMouseLeave={() => setActive(null)} animationDuration={900}>
                      {genreData.map((g, i) => <Cell key={g.id} fill={g.color} style={{ transition: 'opacity .2s', opacity: active == null || active === i ? 1 : 0.3, cursor: 'pointer', outline: 'none' }} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                  {active == null ? (<><b>{doneTotal}</b><span>권</span></>) : (
                    <div className="donut-active" key={active}><span className="muted small">{genreData[active].name}</span><b>{Math.round((genreData[active].value / doneTotal) * 100)}%</b></div>
                  )}
                </div>
              </div>
              <ul className="legend">
                {genreData.map((g, i) => (
                  <li key={g.id} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} className={active === i ? 'on' : ''}>
                    <i style={{ background: g.color }} />
                    <span className="grow">{g.name}</span>
                    <b>{g.value}권</b>
                    <span className="muted small">{Math.round((g.value / doneTotal) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
