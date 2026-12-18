import { useState } from 'react';
import PageSlider from './PageSlider';
import Modal from './Modal';
import Field from './Field';
import { useData } from '../context/DataContext';
import { STATUS } from '../utils/constants';
import { validateRecord } from '../utils/validate';
import { todayStr } from '../utils/date';
import { useToast } from './Toast';

export default function RecordForm({ record, defaultBookId, onClose }) {
  const { books, records, addRecord, updateRecord } = useData();
  // 새 기록은 완독 책 제외. 수정 시에는 현재 책은 포함.
  const options = books.filter((b) => b.status !== STATUS.DONE || b.id === record?.bookId);
  const initialBook = record?.bookId ?? (options.some((b) => b.id === defaultBookId) ? defaultBookId : options[0]?.id || '');
  // 이 기록 직전까지 읽은 위치. 새 기록은 지금까지 읽은 전체,
  // 수정은 같은 책에서 이 기록보다 앞선(날짜 순, 같은 날은 입력 순) 기록의 합.
  const startOf = (bookId) => {
    const mine = records.map((r, i) => ({ r, i })).filter(({ r }) => r.bookId === bookId);
    const at = record && record.bookId === bookId ? mine.find(({ r }) => r.id === record.id) : null;
    return mine
      .filter(({ r, i }) => !at || (r.id !== record.id && (r.date < at.r.date || (r.date === at.r.date && i < at.i))))
      .reduce((s, { r }) => s + r.pages, 0);
  };
  const [form, setForm] = useState({
    bookId: initialBook,
    date: record?.date || todayStr(),
    endPage: record ? String(startOf(record.bookId) + record.pages) : '',
  });
  const [errors, setErrors] = useState({});
  const toast = useToast();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const book = books.find((b) => b.id === form.bookId);
  const start = book ? startOf(book.id) : 0;
  // 다른 기록을 모두 뺀 만큼만 이 기록에 쓸 수 있다 → 입력 가능한 마지막 쪽
  const others = book ? records.filter((r) => r.bookId === book.id && r.id !== record?.id).reduce((s, r) => s + r.pages, 0) : 0;
  const remain = book ? book.totalPages - others : 0;
  const maxEnd = start + remain;
  const endNum = Number(form.endPage);
  const pages = form.endPage !== '' && Number.isInteger(endNum) ? endNum - start : NaN;
  const setEnd = (endPage) => {
    setForm((f) => ({ ...f, endPage }));
    setErrors((e) => ({ ...e, pages: '' }));
  };
  const setPages = (p) => setEnd(String(start + Number(p)));

  const submit = (e) => {
    e.preventDefault();
    const data = { bookId: form.bookId, date: form.date, pages: String(pages) };
    const errs = validateRecord(data, { books, records, editingId: record?.id });
    if (book && errs.pages) {
      errs.pages = form.endPage === '' || !Number.isInteger(endNum)
        ? '몇 쪽까지 읽었는지 숫자로 입력해 주세요.'
        : endNum <= start
          ? `지금까지 ${start}쪽까지 읽었어요. ${start + 1}쪽 이상으로 입력해 주세요.`
          : maxEnd === book.totalPages ? `이 책은 ${book.totalPages}쪽까지예요.` : `뒤의 기록을 고려하면 ${maxEnd}쪽까지 입력할 수 있어요.`;
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    record ? updateRecord(record.id, data) : addRecord(data);
    toast(record ? '기록을 수정했어요' : `${endNum}쪽까지 기록 완료! (${pages}쪽 읽음)`, record ? '✏️' : '📖');
    onClose();
  };

  return (
    <Modal
      title={record ? '독서 기록 수정' : '독서 기록 추가'}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>취소</button>
          <button type="submit" form="record-form" className="btn btn-primary" disabled={!options.length}>{record ? '저장' : '기록하기'}</button>
        </>
      }
    >
      {options.length === 0 ? (
        <p className="confirm-msg">기록할 수 있는 책이 없습니다. 내 서재에서 책을 먼저 등록해 주세요. (완독한 책에는 새 기록을 추가할 수 없습니다.)</p>
      ) : (
        <form id="record-form" className="form" onSubmit={submit} noValidate>
          <Field label="책" required error={errors.bookId}>
            <select value={form.bookId} onChange={e => {
              setForm({ ...form, bookId: e.target.value, endPage: '' });
              setErrors({});
            }} disabled={!!record && book?.status === STATUS.DONE}>
              {options.map((b) => <option key={b.id} value={b.id}>{b.title} — {b.author}</option>)}
            </select>
          </Field>
          <Field label="날짜" required error={errors.date}>
            <input type="date" max={todayStr()} value={form.date} onChange={set('date')} />
          </Field>
          {book && remain > 0 && <PageSlider key={book.id} offset={start} remaining={remain} pages={pages > 0 ? pages : 0} onChange={setPages} />}
          <Field label="몇 쪽까지 읽었나요?" required error={errors.pages}
            hint={book ? (pages > 0 && pages <= remain ? `${start}쪽 → ${endNum}쪽 · 이번에 ${pages}쪽 읽음` : `지금까지 ${start}쪽 / 총 ${book.totalPages}쪽`) : ''}>
            <input type="number" inputMode="numeric" min={start + 1} max={maxEnd} value={form.endPage} onChange={(e) => setEnd(e.target.value)} placeholder={book ? `예: ${Math.min(maxEnd, start + 25)}` : ''} autoFocus />
          </Field>
          {book && remain > 0 && (
            <div className="quick-chips">
              {[10, 20, 30, 50].filter((n) => n < remain).map((n) => (
                <button type="button" key={n} className={`chip chip-sm ${pages === n ? 'active' : ''}`} onClick={() => setPages(n)}>+{n}쪽</button>
              ))}
              <button type="button" className={`chip chip-sm finish ${pages === remain ? 'active' : ''}`} onClick={() => setPages(remain)}>🏁 끝까지 ({maxEnd}쪽)</button>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
