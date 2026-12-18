import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { HomeIcon, LibraryIcon, ChartIcon, CalendarIcon, TrophyIcon, SettingsIcon } from './Icons';
import Avatar from './Avatar';
import { useData } from '../context/DataContext';

const NAV = [
  { to: '/', label: '홈', icon: HomeIcon, end: true },
  { to: '/library', label: '내 서재', icon: LibraryIcon },
  { to: '/calendar', label: '캘린더', icon: CalendarIcon },
  { to: '/stats', label: '통계', icon: ChartIcon },
  { to: '/achievements', label: '업적', icon: TrophyIcon },
  { to: '/settings', label: '설정', icon: SettingsIcon },
];

export default function Layout() {
  const { pathname } = useLocation();
  const { saveError, profile } = useData();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // 버튼을 누르면 물결이 퍼지는 리플 효과
  useEffect(() => {
    const onDown = (e) => {
      const btn = e.target.closest('.btn, .chip, .seg-btn, .tab, .nav-link');
      if (!btn || btn.disabled) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2;
      const span = document.createElement('span');
      span.className = 'ripple';
      span.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      btn.appendChild(span);
      setTimeout(() => span.remove(), 600);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  // 스크롤하면 상단바에 그림자
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="app">
      <header className={`topnav ${scrolled ? 'scrolled' : ''}`}>
        <div className="topnav-inner">
          <NavLink to="/" className="brand">
            <span className="brand-mark">
              <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#1f4a3c" /><g fill="none" stroke="#e9c97e" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M9 9.6c2.6-1 5.2-.6 7 1.1 1.8-1.7 4.4-2.1 7-1.1"/><path d="M16 12.4c-2.6-1.9-6.2-2.2-9.4-.9v11.2c3.2-1.3 6.8-1 9.4.9 2.6-1.9 6.2-2.2 9.4-.9V11.5c-3.2-1.3-6.8-1-9.4.9zM16 12.4v11.2"/></g></svg>
            </span>
            <span className="brand-text">BookMoment</span>
          </NavLink>
          <nav className="nav">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Icon />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="top-profile" title={profile.name || '설정에서 프로필을 등록해 보세요'}>
            <Avatar profile={profile} size={32} />
            <span className="top-profile-name">{profile.name || '프로필 없음'}</span>
          </div>
        </div>
      </header>
      {saveError && <div className="banner-error">브라우저 저장 공간에 데이터를 저장하지 못했습니다. 용량을 확인하고 데이터를 백업해 주세요.</div>}
      <main className="container">
        <div key={pathname} className="page-anim">
          <Outlet />
        </div>
      </main>
      <nav className="tabbar">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
