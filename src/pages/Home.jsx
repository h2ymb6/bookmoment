import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { bookProgress, pagesOn, pagesRead, readingStreak } from '../utils/calc';
import CountUp from '../components/CountUp';
import Tilt from '../components/Tilt';
import { STATUS } from '../utils/constants';
import { addDays, formatKDate, todayStr } from '../utils/date';
import ProgressBar from '../components/ProgressBar';
import EmptyState from '../components/EmptyState';
import RecordForm from '../components/RecordForm';
import { Jacket as BookCover } from '../components/Jacket';
import { BookIcon, PlusIcon } from '../components/Icons';

export default function Home() {
  const { books, records, profile } = useData();
  const [recordFor, setRecordFor] = useState(null);
  const today = todayStr();
  const todayPages = pagesOn(records, today);
  const reading = books.filter((b) => b.status === STATUS.READING);
  const streak = readingStreak(records);
  const readDays = new Set(records.map((r) => r.date));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, on: readDays.has(date), pages: pagesOn(records, date), label: '일월화수목금토'[new Date(date + 'T00:00').getDay()] };
  });
  const weekMax = Math.max(...week.map((d) => d.pages));
  const weekTotal = week.reduce((s, d) => s + d.pages, 0);
  const hour = new Date().getHours();
  const greet = hour < 6 ? '고요한 새벽, 한 페이지 어때요?' : hour < 12 ? '좋은 아침이에요 ☀️' : hour < 18 ? '오후의 독서 한 조각 📖' : '오늘 하루도 수고했어요 🌙';

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">{formatKDate(today)}</p>
          <h1>{profile.name ? `${profile.name}님, ` : ''}{greet}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setRecordFor('')}>
          <PlusIcon /> 독서 기록
        </button>
      </div>

      <section className="today-pair">
        <div className="card today-block">
          <div className="today-block-head">
            <div className="stat-icon"><BookIcon width={18} height={18} /></div>
            <p className="today-block-label">오늘 읽은 페이지</p>
          </div>
          <p className="today-block-value"><CountUp value={todayPages} /><small>쪽</small></p>
          <div className="today-block-foot">
            <span className="week-bars" aria-label="최근 7일 읽은 쪽수">
              {week.map((d) => <i key={d.date} className={d.date === today ? 'today' : ''} style={{ '--h': `${weekMax ? Math.max(6, (d.pages / weekMax) * 100) : 6}%` }} title={`${d.date} · ${d.pages}쪽`}>{d.pages ? <em /> : null}</i>)}
            </span>
            <span className="muted small">최근 7일 {weekTotal}쪽</span>
          </div>
        </div>
        <Link to="/calendar" className={`card today-block streak-block ${streak >= 7 ? 'hot' : ''} ${streak === 0 ? 'off' : ''}`} title="캘린더에서 자세히 보기">
          <div className="today-block-head">
            <div className="stat-icon"><span className="flame">🔥</span></div>
            <p className="today-block-label">연속 독서</p>
            <span className="today-block-more muted small">캘린더 보기 ›</span>
          </div>
          <p className="today-block-value"><CountUp value={streak} /><small>일</small></p>
          <div className="today-block-foot">
            <span className="week-dots">
              {week.map((d) => <i key={d.date} className={`${d.on ? 'on' : ''} ${d.date === today ? 'today' : ''}`} title={d.date}><b>{d.label}</b></i>)}
            </span>
            <span className="muted small">{streak === 0 ? '오늘 한 페이지로 시작해요' : '최근 7일'}</span>
          </div>
        </Link>
      </section>

      <section className="card">
        <div className="section-head">
          <h2>읽는 중인 책</h2>
        </div>
        {reading.length === 0 ? (
          <EmptyState title="읽는 중인 책이 없어요" desc="서재에서 책을 고르고 첫 기록을 남겨 보세요." action={<Link to="/library" className="btn btn-secondary">내 서재로</Link>} />
        ) : (
          <ul className="reading-list">
            {reading.map((b, i) => (
              <li key={b.id} className="stagger" style={{ '--i': i }}>
                <Link to={`/books/${b.id}`} className="reading-item">
                  <Tilt max={18}><BookCover book={b} compact /></Tilt>
                  <div className="grow">
                    <p className="title-md">{b.title}</p>
                    <p className="muted small">{b.author} · {pagesRead(records, b.id)}/{b.totalPages}쪽</p>
                    <ProgressBar value={bookProgress(b, records)} small />
                  </div>
                </Link>
                <button className="btn btn-ghost btn-sm" onClick={() => setRecordFor(b.id)}>기록</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recordFor !== null && <RecordForm defaultBookId={recordFor} onClose={() => setRecordFor(null)} />}
    </div>
  );
}
