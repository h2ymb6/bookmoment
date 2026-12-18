import ReadingBoard from '../components/ReadingBoard';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { STATUS_LABEL, STATUS_ORDER } from '../utils/constants';
import BookCard from '../components/BookCard';
import BookForm from '../components/BookForm';
import EmptyState from '../components/EmptyState';
import Bookshelf from '../components/Bookshelf';
import { LibraryIcon, PlusIcon, SearchIcon, GridIcon, BoardIcon } from '../components/Icons';

export default function Library() {
  const { books, genres } = useData();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(false);
  const searchRef = useRef(null);

  // '/' 키로 검색창 바로 가기
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !adding && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [adding]);
  const navigate = useNavigate();
  const board = params.get('view') === 'board';
  const grid = params.get('view') === 'grid';
  const q = params.get('q') || '';
  const status = board ? '' : params.get('status') || '';
  const genre = params.get('genre') || '';

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (['q', 'genre', 'status'].includes(k)) next.delete('book');
    if (k === 'view' && v === 'board') next.delete('status');
    v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return books
      .filter((b) => (!s || b.title.toLowerCase().includes(s) || b.author.toLowerCase().includes(s)))
      .filter((b) => !status || b.status === status)
      .filter((b) => !genre || b.genreId === genre)
      .slice()
      .reverse();
  }, [books, q, status, genre]);

  return (
    <div className="page">
      <div className="page-head library-head">
        <h1>내 서재 <span>총 {books.length}권</span></h1>
        <div className="row gap-8">
          <button className="btn btn-primary" onClick={() => setAdding(true)}><PlusIcon /> 책 등록</button>
        </div>
      </div>

      <div className="library-tools">
        {!board && <div className="chips">
          <button className={`chip ${!status ? 'active' : ''}`} onClick={() => setParam('status', '')}>전체</button>
          {STATUS_ORDER.map((s) => (
            <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setParam('status', s)}>
              {STATUS_LABEL[s]} <span className="chip-count">{books.filter((b) => b.status === s).length}</span>
            </button>
          ))}
        </div>}
        <div className="toolbar">
          <div className="search-pill">
            <SearchIcon />
            <input ref={searchRef} value={q} onChange={(e) => setParam('q', e.target.value)} placeholder="제목 또는 저자로 검색" aria-label="검색" />
            <kbd className="kbd">/</kbd>
          </div>
          <select value={genre} onChange={(e) => setParam('genre', e.target.value)} aria-label="장르 필터" className="select-pill">
            <option value="">모든 장르</option>
            {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div className="view-switch" role="group" aria-label="서재 보기 방식">
          <button title="3D 책장" aria-label="3D 책장" aria-pressed={!grid && !board} onClick={() => setParam('view', '')}><LibraryIcon /></button>
          <button title="카드 보기" aria-label="카드 보기" aria-pressed={grid} onClick={() => setParam('view', 'grid')}><GridIcon /></button>
          <button className="board-toggle" title="칸반 보기" aria-label="칸반 보기" aria-pressed={board} onClick={() => setParam('view', 'board')}><BoardIcon /> 칸반</button>
        </div>
      </div>

      {books.length === 0 ? (
        <EmptyState icon={<LibraryIcon width={32} height={32} />} title="아직 등록된 책이 없어요" desc="첫 번째 책을 등록하고 독서 기록을 시작해 보세요." action={<button className="btn btn-primary" onClick={() => setAdding(true)}>책 등록하기</button>} />
      ) : filtered.length === 0 && (board || grid) ? (
        <EmptyState icon={<SearchIcon width={32} height={32} />} title="조건에 맞는 책이 없어요" desc="검색어나 필터를 바꿔 보세요." action={<button className="btn btn-secondary" onClick={() => setParams({})}>필터 초기화</button>} />
      ) : board ? (
        <ReadingBoard books={filtered} />
      ) : !grid ? (
        <Bookshelf books={filtered} selectedId={params.get('book')} onSelect={id => setParam('book', id)} onReset={() => setParams({})} />
      ) : (
        <div className="book-grid">
          {filtered.map((b, i) => <BookCard key={b.id} book={b} index={i} />)}
        </div>
      )}

      {adding && <BookForm onClose={() => setAdding(false)} onSaved={(id) => navigate(`/books/${id}`)} />}
    </div>
  );
}
