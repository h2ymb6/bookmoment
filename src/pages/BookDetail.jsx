import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { bookProgress, pagesRead } from '../utils/calc';
import { STATUS, STATUS_LABEL } from '../utils/constants';
import { formatKDate } from '../utils/date';
import { validateQuote } from '../utils/validate';
import ProgressBar from '../components/ProgressBar';
import StarRating from '../components/StarRating';
import GenreTag, { StatusBadge } from '../components/GenreTag';
import { Jacket as BookCover } from '../components/Jacket';
import BookForm from '../components/BookForm';
import RecordForm from '../components/RecordForm';
import { ConfirmDialog } from '../components/Modal';
import EmptyState from '../components/EmptyState';
import Field from '../components/Field';
import Tilt from '../components/Tilt';
import { useToast } from '../components/Toast';
import { BackIcon, EditIcon, PlusIcon, QuoteIcon, TrashIcon } from '../components/Icons';

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { books, records, genres, quotes, deleteBook, deleteRecord } = useData();
  const book = books.find((b) => b.id === id);
  const [editing, setEditing] = useState(false);
  const [recordModal, setRecordModal] = useState(null); // null | {} | record
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();

  if (!book) return <Navigate to="/library" replace />;
  const genre = genres.find((g) => g.id === book.genreId);
  const bookRecords = records.filter((r) => r.bookId === id).sort((a, b) => b.date.localeCompare(a.date));
  const read = pagesRead(records, id);
  const progress = bookProgress(book, records);
  const bookQuotes = quotes.filter((q) => q.bookId === id);

  return (
    <div className="page">
      <button className="link-btn back" onClick={() => navigate(-1)}><BackIcon width={16} height={16} /> 뒤로</button>

      <section className="card detail-hero">
        <Tilt max={16} className="detail-cover"><BookCover book={book} /></Tilt>
        <div className="detail-info">
          <div className="row gap-8 wrap">
            <StatusBadge status={book.status} label={STATUS_LABEL[book.status]} />
            <GenreTag genre={genre} />
          </div>
          <h1 className="detail-title">{book.title}</h1>
          <p className="muted">{book.author}</p>
          <dl className="meta-list">
            <div><dt>총 페이지</dt><dd>{book.totalPages}쪽</dd></div>
            <div><dt>읽은 페이지</dt><dd>{read}쪽</dd></div>
            <div><dt>시작일</dt><dd>{book.startDate ? formatKDate(book.startDate) : '-'}</dd></div>
            <div><dt>완독일</dt><dd>{book.endDate ? formatKDate(book.endDate) : '-'}</dd></div>
          </dl>
          <p className="stat-label">진행률</p>
          <ProgressBar value={progress} />
          <div className="row gap-8 wrap actions">
            {book.status !== STATUS.DONE && (
              <button className="btn btn-primary" onClick={() => setRecordModal({})}><PlusIcon /> 독서 기록</button>
            )}
            <button className="btn btn-secondary" onClick={() => setEditing(true)}><EditIcon /> 수정</button>
            <button
              className="btn btn-ghost danger-text"
              onClick={() =>
                setConfirm({
                  title: '책 삭제',
                  message: `'${book.title}'을(를) 삭제할까요? 독서 기록 ${bookRecords.length}개, 인상 깊은 문장 ${bookQuotes.length}개가 함께 삭제됩니다. 이 작업은 되돌릴 수 없습니다.`,
                  onConfirm: () => {
                    deleteBook(book.id);
                    toast('책을 삭제했어요', '🗑️');
                    navigate('/library', { replace: true });
                  },
                })
              }
            >
              <TrashIcon /> 삭제
            </button>
          </div>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <div className="section-head">
            <h2>독서 기록 <span className="count">{bookRecords.length}</span></h2>
          </div>
          {bookRecords.length === 0 ? (
            <EmptyState title="아직 독서 기록이 없어요" desc={book.status === STATUS.DONE ? '완독한 책에는 새 기록을 추가할 수 없어요.' : '읽은 페이지를 기록하면 진행률이 자동으로 계산돼요.'} />
          ) : (
            <ul className="record-list">
              {bookRecords.map((r) => (
                <li key={r.id}>
                  <span>{formatKDate(r.date)}</span>
                  <b>{r.pages}쪽</b>
                  <span className="row-actions">
                    <button className="icon-btn sm" aria-label="수정" onClick={() => setRecordModal(r)}><EditIcon width={16} height={16} /></button>
                    <button className="icon-btn sm" aria-label="삭제" onClick={() => setConfirm({ title: '기록 삭제', message: `${formatKDate(r.date)} ${r.pages}쪽 기록을 삭제할까요?`, onConfirm: () => { deleteRecord(r.id); toast('기록을 삭제했어요', '🗑️'); } })}><TrashIcon width={16} height={16} /></button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <MemoSection key={book.id} book={book} />
      </div>

      <QuoteSection book={book} quotes={bookQuotes} setConfirm={setConfirm} />

      {editing && <BookForm book={book} onClose={() => setEditing(false)} />}
      {recordModal && <RecordForm record={recordModal.id ? recordModal : null} defaultBookId={book.id} onClose={() => setRecordModal(null)} />}
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          danger
          confirmLabel="삭제"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            confirm.onConfirm();
            setConfirm(null);
          }}
        />
      )}
    </div>
  );
}

function MemoSection({ book }) {
  const { updateBook } = useData();
  const toast = useToast();
  const [oneLine, setOneLine] = useState(book.oneLine || '');
  const [review, setReview] = useState(book.review || '');
  const [saved, setSaved] = useState(false);
  const canRate = book.status === STATUS.DONE || book.status === STATUS.STOPPED;
  const dirty = oneLine !== (book.oneLine || '') || review !== (book.review || '');

  const save = () => {
    updateBook(book.id, { oneLine: oneLine.slice(0, 100), review: review.slice(0, 5000) });
    setSaved(true);
    toast('감상을 저장했어요', '💬');
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <section className="card">
      <div className="section-head"><h2>나의 감상</h2></div>
      <div className="form">
        <div className="field">
          <span className="field-label">별점</span>
          {canRate ? (
            <StarRating value={book.rating} onChange={(v) => updateBook(book.id, { rating: v })} />
          ) : (
            <span className="field-hint">별점은 '완독' 또는 '중단' 상태에서 입력할 수 있어요.</span>
          )}
        </div>
        <Field label="한줄평" hint={`${oneLine.length}/100`}>
          <input value={oneLine} maxLength={100} onChange={(e) => setOneLine(e.target.value)} placeholder="이 책을 한 줄로 표현한다면?" />
        </Field>
        <Field label="독후감" hint={`${review.length}/5000`}>
          <textarea rows={6} value={review} maxLength={5000} onChange={(e) => setReview(e.target.value)} placeholder="읽으며 느낀 점을 자유롭게 기록해 보세요." />
        </Field>
        <div className="row gap-8 end">
          {saved && <span className="saved-msg">저장되었습니다</span>}
          {dirty && <button className="btn btn-secondary btn-sm" onClick={() => { setOneLine(book.oneLine || ''); setReview(book.review || ''); }}>되돌리기</button>}
          <button className="btn btn-primary btn-sm" disabled={!dirty} onClick={save}>감상 저장</button>
        </div>
      </div>
    </section>
  );
}

function QuoteSection({ book, quotes, setConfirm }) {
  const { addQuote, updateQuote, deleteQuote } = useData();
  const toast = useToast();
  const empty = { text: '', page: '' };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [errors, setErrors] = useState({});
  const [open, setOpen] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const errs = validateQuote(form, book.totalPages);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    editId ? updateQuote(editId, form) : addQuote(book.id, form);
    toast(editId ? '문장을 수정했어요' : '문장을 담았어요', '✍️');
    setForm(empty);
    setEditId(null);
    setOpen(false);
  };

  const startEdit = (q) => {
    setEditId(q.id);
    setForm({ text: q.text, page: q.page ? String(q.page) : '' });
    setErrors({});
    setOpen(true);
  };

  return (
    <section className="card">
      <div className="section-head">
        <h2>인상 깊은 문장 <span className="count">{quotes.length}</span></h2>
        {!open && <button className="btn btn-secondary btn-sm" onClick={() => { setOpen(true); setEditId(null); setForm(empty); setErrors({}); }}><PlusIcon width={16} height={16} /> 문장 추가</button>}
      </div>
      {open && (
        <form className="form quote-form" onSubmit={submit} noValidate>
          <Field label="문장" required error={errors.text} hint={`${form.text.length}/500`}>
            <textarea rows={3} maxLength={500} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="기억하고 싶은 문장을 적어 주세요." autoFocus />
          </Field>
          <div className="row gap-8 end wrap">
            <Field label="페이지 (선택)" error={errors.page}>
              <input type="number" min={1} max={book.totalPages} value={form.page} onChange={(e) => setForm({ ...form, page: e.target.value })} className="input-sm" />
            </Field>
            <div className="grow" />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setOpen(false); setEditId(null); setForm(empty); }}>취소</button>
            <button type="submit" className="btn btn-primary btn-sm">{editId ? '수정 저장' : '추가'}</button>
          </div>
        </form>
      )}
      {quotes.length === 0 && !open ? (
        <EmptyState icon={<QuoteIcon width={28} height={28} />} title="기록한 문장이 없어요" desc="마음에 남은 문장을 모아 두세요." />
      ) : (
        <ul className="quote-list">
          {quotes.map((q, i) => (
            <li key={q.id} className="stagger" style={{ '--i': i }}>
              <blockquote>{q.text}</blockquote>
              <div className="row-between">
                <span className="muted small">{q.page ? `p.${q.page}` : '페이지 미입력'}</span>
                <span className="row-actions">
                  <button className="icon-btn sm" aria-label="수정" onClick={() => startEdit(q)}><EditIcon width={16} height={16} /></button>
                  <button className="icon-btn sm" aria-label="삭제" onClick={() => setConfirm({ title: '문장 삭제', message: '이 문장을 삭제할까요?', onConfirm: () => deleteQuote(q.id) })}><TrashIcon width={16} height={16} /></button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
