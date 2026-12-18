import { useEffect, useRef, useState } from 'react';
import { achievements, BADGE_GROUPS } from '../utils/readingYear';
import { useData } from '../context/DataContext';
import { CloseIcon } from './Icons';
import { fireConfetti } from './Confetti';

const FLAME = 'M36 17c-2 13-13 14-10 24 2 6 8 8 10 8-6-6 1-9 1-15 7 7 6 10 3 14 10-4 8-15 3-22l-1 6c-2-7-3-12-6-15';

// 24×24 선 아이콘(메달 가운데에 그린다)
const GLYPH = {
  finish: <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" />,
  finish5: <path d="M4 20h16M5.5 20V7h3v13M10.5 20V5h3v15M15.5 20l1.4-11.5 3 .4-1.4 11.1" />,
  brick: <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6" />,
  streak30: <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4" />,
  month20: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="#fff5d2" /></>,
  pages: <path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z" />,
  pages5k: <path d="M3 20l6-10 4 6 3-4 5 8zM9 10V3.5l5 2-5 2" />,
  bigday: <path d="M13 2 4.5 13.5h6.5L10 22l8.5-11.5H12z" />,
  review: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />,
  quotes: <path d="M4 11h5v7H4v-5c0-3.5 1.2-5.5 4.5-7M14 11h5v7h-5v-5c0-3.5 1.2-5.5 4.5-7" />,
  genres: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
};

function Medal({ badge, unlocked }) {
  return (
    <span aria-hidden="true" className={`medal medal-${badge.group} ${unlocked ? 'earned' : ''}`}>
      <svg viewBox="0 0 72 76">
        <path fill="currentColor" d="M18 43 9 74l14-5 8 7 7-32m16-1 9 31-14-5-8 7-7-32"/>
        <circle cx="36" cy="34" r="32" fill="var(--rim)" stroke="currentColor" strokeWidth="2"/>
        <circle cx="36" cy="34" r="27" fill="currentColor" stroke="#fff4c9" strokeWidth="2"/>
        <circle cx="36" cy="34" r="23" fill="none" stroke="var(--rim)" strokeDasharray="1.5 3"/>
        <path fill="#fff5d2" d="m16 34 2-4 2 4-2 4zm36 0 2-4 2 4-2 4z"/>
        {badge.id === 'streak'
          ? <path fill="#fff5d2" d={FLAME}/>
          : <g transform="translate(23.5 21.5) scale(1.05)" fill="none" stroke="#fff5d2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{GLYPH[badge.id]}</g>}
      </svg>
    </span>
  );
}

export function BadgeCase() {
  const data = useData();
  const all = achievements(data);
  const earned = all.filter(a => data.badges.includes(a.id)).length;
  return (
    <section className="badge-case card">
      <div className="row-between"><h2>업적 배지</h2><span>{earned} / {all.length}</span></div>
      <div className="badge-groups">
        {BADGE_GROUPS.map(g => (
          <div key={g.id} className={`badge-group bg-${g.id}`}>
            <p className="badge-group-label">{g.label}</p>
            <ul>{all.filter(a => a.group === g.id).map((a, i) => {
              const unlocked = data.badges.includes(a.id);
              const ratio = Math.min(1, a.value / a.goal);
              return <li key={a.id} className={`stagger ${unlocked ? 'on' : ''}`} style={{ '--i': i }} title={a.desc}>
                <Medal badge={a} unlocked={unlocked}/>
                <strong>{a.title}</strong>
                <small className="badge-desc">{a.desc}</small>
                {unlocked
                  ? <small className="badge-done">획득 완료</small>
                  : <>
                      <span className="badge-bar"><i style={{ width: `${ratio * 100}%` }} /></span>
                      <small>{Math.min(a.value, a.goal).toLocaleString()} / {a.goal.toLocaleString()}{a.unit}</small>
                    </>}
              </li>;
            })}</ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function BadgePopup() {
  const data = useData();
  const previous = useRef(data.badges);
  const [won, setWon] = useState([]);
  useEffect(() => {
    const added = achievements(data).filter(a => data.badges.includes(a.id) && !previous.current.includes(a.id));
    previous.current = data.badges;
    if (!data.badges.length) setWon(prev => prev.length ? [] : prev);
    if (added.length) {
      setWon(added);
      fireConfetti({ count: 75, spread: .75 });
    }
  }, [data.badges]);
  useEffect(() => {
    if (!won.length) return;
    const timer = setTimeout(() => setWon([]), 6000);
    return () => clearTimeout(timer);
  }, [won]);
  if (!won.length) return null;
  return (
    <aside className="badge-popup" role="status" key={won[0].id}>
      <div>{won.map(a => <Medal key={a.id} badge={a} unlocked />)}</div>
      <div><small>새 배지를 획득했어요!</small><strong>{won.map(a => a.title).join(' · ')}</strong></div>
      <button className="icon-btn" aria-label="배지 알림 닫기" onClick={() => setWon([])}><CloseIcon /></button>
    </aside>
  );
}
