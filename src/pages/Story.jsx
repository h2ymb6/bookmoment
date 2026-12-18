import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { yearReview } from '../utils/yearReview';
import { currentYear } from '../utils/date';
import StoryScene, { seg, ease } from '../components/story/StoryScene';
import { fireConfetti } from '../components/Confetti';
import '../styles/story.css';

const DURATION = 20; // 자동 재생 시 전체 길이(초)
const CHAPTERS = [
  { key: 'intro', label: '인트로', a: 0, b: 0.09 },
  { key: 'pages', label: '페이지', a: 0.115, b: 0.25 },
  { key: 'shelf', label: '책장', a: 0.345, b: 0.455 },
  { key: 'month', label: '월별', a: 0.52, b: 0.605 },
  { key: 'genre', label: '장르', a: 0.685, b: 0.775 },
  { key: 'quote', label: '문장', a: 0.83, b: 0.905 },
  { key: 'end', label: '엔딩', a: 0.93, b: 1.01 },
];
const fade = (p, a, b, w = 0.018) => Math.min(seg(p, a, a + w), 1 - seg(p, b - w, b));
const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function Story() {
  const navigate = useNavigate();
  const data = useData();
  const year = currentYear();
  const review = useMemo(() => yearReview(data, year), []); // eslint-disable-line react-hooks/exhaustive-deps
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [p, setP] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hideUi, setHideUi] = useState(false);
  const playingRef = useRef(false);
  const celebrated = useRef(false);
  const scrubRef = useRef(null);

  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  const seekTo = useCallback((frac) => window.scrollTo({ top: Math.max(0, Math.min(1, frac)) * maxScroll(), behavior: 'instant' }), []);

  // 3D 장면 생성
  useEffect(() => {
    const scene = new StoryScene(canvasRef.current, review);
    sceneRef.current = scene;
    let last = -1;
    scene.onProgress = (v) => {
      const r = Math.round(v * 2000) / 2000;
      if (r !== last) {
        last = r;
        setP(r);
      }
    };
    const prevBg = document.body.style.background;
    document.body.style.background = '#0a1310';
    window.scrollTo(0, 0);
    return () => {
      scene.dispose();
      document.body.style.background = prevBg;
    };
  }, [review]);

  // 스크롤 → 진행도, 자동 재생
  useEffect(() => {
    // Keep time in fractional frames. Reading scrollY back every frame loses
    // fractions of a pixel and changes the duration on high-refresh displays.
    let progress = 0;
    const onScroll = () => {
      const limit = Math.max(1, maxScroll());
      if (playingRef.current && Math.abs(window.scrollY-progress*limit) <= 1) return;
      progress = Math.max(0, Math.min(1, window.scrollY/limit));
      sceneRef.current?.setTarget(progress);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    let raf;
    let prev = performance.now();
    const tick = (t) => {
      const dt = (t - prev) / 1000;
      prev = t;
      if (playingRef.current) {
        const limit = Math.max(1, maxScroll());
        if (Math.abs(window.scrollY-progress*limit) > 1) progress = window.scrollY/limit;
        progress = Math.min(1, progress + dt/DURATION);
        window.scrollTo({ top: progress*limit, behavior: 'instant' });
        sceneRef.current?.setTarget(progress, true);
        if (progress >= 1) {
          playingRef.current = false;
          setPlaying(false);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const next = !playingRef.current;
    if (next && window.scrollY >= maxScroll() - 2) window.scrollTo({ top: 0, behavior: 'instant' });
    playingRef.current = next;
    setPlaying(next);
  }, []);

  // 키보드: Space 재생/정지, ←/→ 챕터 이동, Esc 닫기
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const cur = window.scrollY / Math.max(1, maxScroll());
        const starts = CHAPTERS.map((c) => c.a + 0.02);
        const target = e.key === 'ArrowRight' ? starts.find((s) => s > cur + 0.01) ?? 1 : [...starts].reverse().find((s) => s < cur - 0.01) ?? 0;
        seekTo(target);
      } else if (e.key === 'Escape') navigate('/');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, seekTo, navigate]);

  // 사용자가 가만히 있으면 컨트롤을 숨긴다
  useEffect(() => {
    let t;
    const wake = () => {
      setHideUi(false);
      clearTimeout(t);
      t = setTimeout(() => setHideUi(true), 2600);
    };
    wake();
    ['pointermove', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
    return () => {
      clearTimeout(t);
      ['pointermove', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.removeEventListener(ev, wake));
    };
  }, []);

  useEffect(() => {
    if (p > 0.955 && !celebrated.current) {
      celebrated.current = true;
      fireConfetti({ count: 240, spread: 1.3 });
    }
    if (p < 0.9) celebrated.current = false;
  }, [p]);

  // 스크러버 드래그
  const onScrub = (e) => {
    const r = scrubRef.current.getBoundingClientRect();
    const move = (ev) => seekTo((ev.clientX - r.left) / r.width);
    move(e);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const r = review;
  const count = (v, a, b) => Math.round(v * ease(seg(p, a, b))).toLocaleString();
  const empty = r.totalPages === 0;
  const op = (key) => {
    const c = CHAPTERS.find((x) => x.key === key);
    return fade(p, c.a, c.b);
  };
  const style = (key) => {
    const o = op(key);
    return { opacity: o, transform: `translateY(${(1 - o) * 24}px)`, visibility: o < 0.01 ? 'hidden' : 'visible' };
  };
  const current = [...CHAPTERS].reverse().find((c) => p >= c.a - 0.01) || CHAPTERS[0];

  return (
    <div className={`story ${hideUi && playing ? 'ui-hidden' : ''}`}>
      <canvas ref={canvasRef} className="story-canvas" />
      <div className="story-vignette" />
      <div className="story-grain" />
      <div className="letterbox top" />
      <div className="letterbox bottom" />

      <header className="story-top">
        <div className="story-brand">
          <span className="rec" />BOOKMOMENT <b>· {year} 나의 독서 무비</b>
        </div>
        <button className="story-close" onClick={() => navigate('/')} aria-label="닫기">✕</button>
      </header>

      <div className="story-overlay">
        <section className="cap center" style={style('intro')}>
          <p className="cap-eyebrow">BOOKMOMENT PRESENTS</p>
          <h1 className="cap-title">{year},<br />당신이 읽은 시간</h1>
          <p className="cap-sub">스크롤하거나 <kbd>Space</kbd>를 눌러 재생하세요</p>
          <div className="scroll-hint"><span /></div>
        </section>

        <section className="cap left" style={style('pages')}>
          <p className="cap-eyebrow">CHAPTER 1 · PAGES</p>
          <p className="cap-label">올해 넘긴 페이지</p>
          <p className="cap-num">{count(r.totalPages, 0.12, 0.21)}<small>쪽</small></p>
          <p className="cap-sub">
            {empty ? '아직 올해의 첫 페이지를 기다리고 있어요.' : `${r.readingDays}일 동안 · 하루 평균 ${r.avg}쪽`}
          </p>
        </section>

        <section className="cap left" style={style('shelf')}>
          <p className="cap-eyebrow">CHAPTER 2 · BOOKSHELF</p>
          <p className="cap-label">함께한 책</p>
          <p className="cap-num">{count(r.touched.length, 0.35, 0.4)}<small>권</small></p>
          <p className="cap-sub">{r.touched.length ? `그중 ${r.done}권을 끝까지 읽었어요` : '올해 펼친 책이 아직 없어요'}</p>
        </section>

        <section className="cap left" style={style('month')}>
          <p className="cap-eyebrow">CHAPTER 3 · MONTHLY</p>
          {r.topMonth >= 0 ? (
            <>
              <p className="cap-label">가장 뜨거웠던 달</p>
              <p className="cap-num">{r.topMonth + 1}<small>월</small></p>
              <p className="cap-sub">{r.monthly[r.topMonth].toLocaleString()}쪽을 읽었어요</p>
            </>
          ) : (
            <p className="cap-label">월별 기록이 아직 없어요</p>
          )}
        </section>

        <section className="cap left" style={style('genre')}>
          <p className="cap-eyebrow">CHAPTER 4 · GENRE</p>
          {r.genreRank.length ? (
            <>
              <p className="cap-label">당신의 최애 장르</p>
              <p className="cap-num genre" style={{ color: lighten(r.genreRank[0].color) }}>{r.genreRank[0].name}</p>
              <ul className="cap-chips">
                {r.genreRank.slice(0, 4).map((g) => (
                  <li key={g.id}><i style={{ background: g.color }} />{g.name} {g.count}권</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="cap-label">장르 기록이 아직 없어요</p>
          )}
        </section>

        <section className="cap top-left" style={style('quote')}>
          <p className="cap-eyebrow">CHAPTER 5 · QUOTE</p>
          <p className="cap-label">올해 마음에 남은 문장</p>
        </section>

        <section className="cap center" style={style('end')}>
          <p className="cap-eyebrow">THE END</p>
          <h2 className="cap-title">{year}, 수고했어요</h2>
          <div className="end-stats">
            <div><b>{r.totalPages.toLocaleString()}</b><span>쪽</span></div>
            <div><b>{r.done}</b><span>권 완독</span></div>
            <div><b>{r.streak}</b><span>일 최장 연속</span></div>
          </div>
          <p className="cap-sub">내년에도 한 페이지씩, 함께 읽어요 🌱</p>
          <div className="end-actions">
            <button className="sbtn ghost" onClick={() => { seekTo(0); playingRef.current = true; setPlaying(true); }}>↺ 다시 보기</button>
            <button className="sbtn" onClick={() => navigate('/')}>홈으로</button>
          </div>
        </section>
      </div>

      <div className="story-controls">
        <button className="play" onClick={togglePlay} aria-label={playing ? '일시정지' : '재생'}>
          {playing ? (
            <svg viewBox="0 0 24 24" width="22" height="22"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>
          )}
        </button>
        <span className="time">{fmtTime(p * DURATION)} / {fmtTime(DURATION)}</span>
        <div className="scrub" ref={scrubRef} onPointerDown={onScrub}>
          <div className="scrub-track">
            <div className="scrub-fill" style={{ width: `${p * 100}%` }} />
            <div className="scrub-head" style={{ left: `${p * 100}%` }} />
          </div>
          {CHAPTERS.map((c) => (
            <button
              key={c.key}
              className={`tick ${current.key === c.key ? 'on' : ''}`}
              style={{ left: `${c.a * 100}%` }}
              onPointerDown={(e) => { e.stopPropagation(); seekTo(c.a + 0.02); }}
              aria-label={`${c.label}로 이동`}
            >
              <span>{c.label}</span>
            </button>
          ))}
        </div>
        <span className="chapter-now">{current.label}</span>
      </div>

      <div className="story-spacer" />
    </div>
  );
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(c + (255 - c) * 0.45);
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}
