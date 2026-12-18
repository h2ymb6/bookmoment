import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { STATUS, STATUS_LABEL, STATUS_ORDER } from '../utils/constants';
import { todayStr } from '../utils/date';
import { pagesRead } from '../utils/calc';
import { finishDateError } from '../utils/readingYear';
import { Jacket } from './Jacket';
import useOpenBook from './useOpenBook';
import Modal, { ConfirmDialog } from './Modal';
import Field from './Field';
import { useToast } from './Toast';
import '../styles/board.css';

function FinishBook({ book, onClose }) {
  const { updateBook, addRecord, records } = useData();
  const [date, setDate] = useState(todayStr);
  const [logRest, setLogRest] = useState(false);
  const minimum = records.filter(r => r.bookId === book.id)
    .reduce((latest, r) => r.date > latest ? r.date : latest, book.startDate || '');
  const error = finishDateError(date, minimum);
  const rest = book.totalPages - pagesRead(records, book.id);

  function finish() {
    if (error) return;
    updateBook(book.id, { status: STATUS.DONE, endDate: date });
    if (logRest && rest > 0) addRecord({ bookId: book.id, date, pages: rest });
    onClose();
  }

  return <Modal title="언제 다 읽으셨나요?" onClose={onClose} size="sm" footer={<>
    <button className="btn btn-secondary" onClick={onClose}>취소</button>
    <button className="btn btn-primary" disabled={!!error} onClick={finish}>완독하기</button>
  </>}>
    <div className="form">
      <div className="finish-book"><Jacket book={book} compact/><div><b>{book.title}</b><p className="small muted">{book.author}</p></div></div>
      <Field label="완독일" error={error} required>
        <input type="date" value={date} min={minimum} max={todayStr()} onChange={e => setDate(e.target.value)} autoFocus/>
      </Field>
      {rest > 0 && <label className="log-rest">
        <input type="checkbox" checked={logRest} onChange={e => setLogRest(e.target.checked)}/>
        남은 {rest.toLocaleString()}쪽을 이날의 독서 기록에 추가
      </label>}
    </div>
  </Modal>;
}

export default function ReadingBoard({ books }) {
  const { updateBook, records } = useData();
  const [pending, setPending] = useState(null);
  const [drag, setDrag] = useState(null);
  const gesture = useRef(null);
  const ghost = useRef(null);
  const suppressClick = useRef(false);
  const toast = useToast();
  const openBook = useOpenBook();

  function commit(book, status) {
    updateBook(book.id, { status });
    toast(`‘${book.title}’ → ${STATUS_LABEL[status]}`);
    setPending(null);
  }
  function move(book, status) {
    if (!status || status === book.status) return;
    if (status === STATUS.DONE || book.status === STATUS.DONE || book.rating) {
      setPending({ book, status });
    } else commit(book, status);
  }

  // Capture on the card so touch and mouse use the same drag, including empty lanes.
  function start(e, book) {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('select')) return;
    suppressClick.current = false;
    gesture.current = { id: e.pointerId, book, x: e.clientX, y: e.clientY, node: e.currentTarget };
  }
  function track(e) {
    const g = gesture.current;
    if (g?.id !== e.pointerId) return;
    if (!g.moving) {
      if (Math.hypot(e.clientX-g.x, e.clientY-g.y) < 6) return;
      g.moving = true;
      g.node.setPointerCapture(e.pointerId);
      suppressClick.current = true;
      setDrag({ book: g.book });
    }
    g.x = e.clientX;
    g.y = e.clientY;
  }
  function end(e) {
    const g = gesture.current;
    if (g?.id !== e.pointerId) return;
    gesture.current = null;
    setDrag(null);
    if (g.moving && e.type === 'pointerup') move(g.book, laneAt(e.clientX, e.clientY));
  }
  function laneAt(x,y) {
    return document.elementFromPoint(x,y)?.closest('[data-lane]')?.dataset.lane;
  }
  const dragging = !!drag;
  useEffect(() => {
    if (!dragging) return;
    let raf;
    function position() {
      const g = gesture.current;
      if (!g || !ghost.current) return;
      ghost.current.style.transform = `translate3d(${g.x+8}px,${g.y-28}px,0) rotate(5deg)`;
      if (g.y < 105) window.scrollBy(0,-10);
      else if (g.y > innerHeight-80) window.scrollBy(0,10);
      const target = laneAt(g.x, g.y);
      if (g.target !== target) {
        g.target = target;
        setDrag({ book: g.book, target });
      }
      raf = requestAnimationFrame(position);
    }
    position();
    const cancel = e => {
      if (e.key !== 'Escape' && e.type !== 'blur') return;
      setDrag(null);
      gesture.current = null;
    };
    window.addEventListener('keydown', cancel);
    window.addEventListener('blur', cancel);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('blur', cancel);
    };
  }, [dragging]);

  return <>
    <div className="board" aria-label="독서 칸반">
      {STATUS_ORDER.map(status => {
        const items = books.filter(b => b.status === status);
        return <section key={status} data-lane={status}
          className={`lane ${drag?.target === status && drag.book.status !== status ? 'drop-here' : ''}`}>
          <h2><i />{STATUS_LABEL[status]} <span>{items.length}</span></h2>
          <div className="lane-body">
            {items.map(book => <article key={book.id}
              className={`board-item ${drag?.book === book ? 'moving' : ''}`}
              onPointerDown={e => start(e,book)} onPointerMove={track}
              onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
              onPointerLeave={e => { if (!gesture.current?.moving) end(e); }}
              onClickCapture={e => { if (e.detail && suppressClick.current) { e.preventDefault(); e.stopPropagation(); } }}>
              <Link draggable="false" to={`/books/${book.id}`} onClick={e => openBook(e,book.id)}>
                <Jacket book={book} compact />
                <div>
                  <h3>{book.title}</h3>
                  <p>{book.author}</p>
                  <small>{book.status === STATUS.DONE ? book.endDate : `${pagesRead(records,book.id)} / ${book.totalPages}쪽`}</small>
                </div>
              </Link>
              <select aria-label={`${book.title} 상태 변경`} value={status} onChange={e => move(book,e.target.value)}>
                {STATUS_ORDER.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </article>)}
            {!items.length && <p className="drop-empty">여기에 놓기</p>}
          </div>
        </section>;
      })}
      {drag && <div className="drag-ghost" ref={ghost} aria-hidden="true"><Jacket book={drag.book} compact/>{drag.book.title}</div>}
    </div>
    <p className="board-help">책을 끌어서 옮기거나 카드 아래에서 상태를 선택하세요. 표지를 누르면 상세 화면이 열려요.</p>
    {pending && (pending.status === STATUS.DONE
      ? <FinishBook book={pending.book} onClose={() => setPending(null)} />
      : <ConfirmDialog title={`${STATUS_LABEL[pending.status]} 상태로 옮길까요?`}
          message={`이동하면 ${[pending.book.endDate && '완독일', pending.book.rating && pending.status !== STATUS.STOPPED && '별점'].filter(Boolean).join('과 ')}이 지워져요. 읽은 페이지와 메모는 그대로 남아요.`}
          confirmLabel="옮기기" onCancel={() => setPending(null)} onConfirm={() => commit(pending.book,pending.status)} />)}
  </>;
}
