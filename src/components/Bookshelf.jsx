import useOpenBook from './useOpenBook';
import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { STATUS_LABEL } from '../utils/constants';
import { bookProgress, pagesRead } from '../utils/calc';
import { Hardcover } from './Jacket';
import { ChevronLeft, ChevronRight, SearchIcon } from './Icons';
import GenreTag, { StatusBadge } from './GenreTag';
import ProgressBar from './ProgressBar';
import '../styles/bookshelf.css';

export default function Bookshelf({ books, selectedId, onSelect, onReset }) {
  const { genres, records } = useData();
  const openBook = useOpenBook();
  const activeButton = useRef(null);
  const moveFocus = useRef(false);
  const gesture = useRef(null);
  const swiped = useRef(false);
  const count = books.length;
  const index = Math.max(0, books.findIndex(b => b.id === selectedId));
  const selected = books[index];
  const at = offset => books[(index + offset + count) % count];
  const step = offset => onSelect(at(offset).id);

  useLayoutEffect(() => {
    if (moveFocus.current) activeButton.current?.focus({ preventScroll: true });
    moveFocus.current = false;
  }, [selected?.id]);

  // Mount only the visible neighbourhood. Two books share the centre of the shelf.
  const left = Math.min(3, Math.floor((count - 1) / 2));
  const slots = Array.from({ length: Math.min(count, 7) }, (_, i) => i - left);

  function endGesture(e) {
    const start = gesture.current;
    gesture.current = null;
    if (start?.id !== e.pointerId || count === 1) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > Math.max(32, Math.abs(e.clientY - start.y))) {
      swiped.current = true;
      step(dx < 0 ? 1 : -1);
    }
  }

  // 검색 결과가 없으면 책장 틀은 그대로 두고 책과 상세 정보만 비운다 (높이가 바뀌지 않게)
  if (count === 0) {
    return (
      <section className="shelf shelf-is-empty" aria-label="3D 책장">
        <div className="shelf-stage">
          <div className="shelf-plank" />
          <div className="shelf-empty" role="status">
            <SearchIcon width={28} height={28} />
            <p>조건에 맞는 책이 없어요</p>
          </div>
        </div>
        <div className="shelf-info shelf-info-empty">
          {/* 실제 상세 줄과 같은 구조를 보이지 않게 깔아 높이를 똑같이 맞춘다 */}
          <div className="shelf-ghost" aria-hidden="true">
            <div className="shelf-copy">
              <div className="row gap-8"><StatusBadge status="want" label="&nbsp;" /></div>
              <h2>&nbsp;</h2>
              <p className="muted small">&nbsp;</p>
            </div>
            <div className="shelf-progress">
              <p className="muted small">&nbsp;</p>
              <ProgressBar small value={0} />
            </div>
            <span className="btn btn-primary">책 상세 보기 <ChevronRight /></span>
          </div>
          <div className="shelf-empty-row">
            <p className="muted small grow">검색어나 필터를 바꿔 보세요.</p>
            <button type="button" className="btn btn-secondary" onClick={onReset}>필터 초기화</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="shelf" aria-label="3D 책장"
      onKeyDown={e => {
        if (count < 2 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        moveFocus.current = e.target.classList.contains('shelf-slot');
        e.preventDefault();
        step(e.key === 'ArrowLeft' ? -1 : 1);
      }}>
      <div className="shelf-stage" data-count={count}
        onPointerDown={e => {
          swiped.current = false;
          if (!e.isPrimary || e.button !== 0) return;
          gesture.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          e.target.setPointerCapture(e.pointerId);
        }}
        onPointerUp={endGesture}
        onPointerCancel={() => { gesture.current = null; }}
        onClickCapture={e => {
          if (swiped.current && e.detail) {
            e.stopPropagation();
            swiped.current = false;
          }
        }}>
        <div className="shelf-plank" />
        {slots.map(offset => {
          const book = at(offset);
          const active = offset === 0;
          const distance = Math.abs(offset);
          const side = Math.sign(offset);
          const x = count === 2 ? (offset ? 58 : -42) : side * [0, 91, 154, 210][distance];
          return (
            <button type="button" key={book.id} className={`shelf-slot slot-${distance}`}
              aria-label={`${book.title} ${active ? '상세 보기' : '꺼내기'}`}
              aria-current={active ? 'true' : undefined}
              ref={active ? activeButton : null}
              tabIndex={active ? 0 : -1}
              title={book.title}
              style={{
                '--shift': `${x}em`, '--scale': [1, .79, .73, .68][distance],
                '--yaw': `${active ? 16 : -side * (34 + distance * 4)}deg`,
                zIndex: 5 - distance,
              }}
              onClick={e => active ? openBook(e, book.id) : step(offset)}>
              <Hardcover book={book} />
            </button>
          );
        })}
        {count > 1 && <>
          <button className="shelf-arrow prev" aria-label="이전 책" onClick={() => step(-1)}><ChevronLeft /></button>
          <button className="shelf-arrow next" aria-label="다음 책" onClick={() => step(1)}><ChevronRight /></button>
        </>}
      </div>
      <div className="shelf-info">
        <div className="shelf-copy" aria-live="polite" aria-atomic="true">
          <div className="row gap-8">
            <StatusBadge status={selected.status} label={STATUS_LABEL[selected.status]} />
            <GenreTag genre={genres.find(g => g.id === selected.genreId)} />
          </div>
          <h2>{selected.title}</h2>
          <p className="muted small">{selected.author} · {selected.totalPages}쪽</p>
        </div>
        <div className="shelf-progress">
          <p className="muted small">{pagesRead(records, selected.id)} / {selected.totalPages}쪽</p>
          <ProgressBar small value={bookProgress(selected, records)} />
        </div>
        <Link onClick={e => openBook(e, selected.id, activeButton.current)} to={`/books/${selected.id}`} className="btn btn-primary">책 상세 보기 <ChevronRight /></Link>
      </div>
      <div className="shelf-counter">{index + 1} <span>/</span> {count}</div>
    </section>
  );
}
