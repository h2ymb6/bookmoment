import { useRef, useState } from 'react';
import Modal from './Modal';
import Field from './Field';
import { useData } from '../context/DataContext';
import { STATUS, STATUS_LABEL, STATUS_ORDER } from '../utils/constants';
import { validateBook } from '../utils/validate';
import { todayStr } from '../utils/date';
import { useToast } from './Toast';
import { Jacket } from './Jacket';
import { resizeImage } from '../utils/image';

export default function BookForm({ book, onClose, onSaved }) {
  const { books, records, genres, addBook, updateBook } = useData();
  const [form, setForm] = useState(
    book
      ? { title: book.title, author: book.author, totalPages: String(book.totalPages), genreId: book.genreId, status: book.status, startDate: book.startDate || '', endDate: book.endDate || '', cover: book.cover || '' }
      : { title: '', author: '', totalPages: '', genreId: genres[0]?.id || '', status: STATUS.WANT, startDate: '', endDate: '', cover: '' }
  );
  const [errors, setErrors] = useState({});
  const toast = useToast();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const fileRef = useRef(null);
  const [coverError, setCoverError] = useState('');
  const onCover = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const cover = await resizeImage(file, { width: 360, height: 540 });
      setForm((f) => ({ ...f, cover }));
      setCoverError('');
    } catch (err) {
      setCoverError(err.message);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = validateBook(form, { books, records, editingId: book?.id });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const data = { ...form, endDate: form.status === STATUS.DONE ? form.endDate : '' };
    if (book) {
      updateBook(book.id, data);
      onSaved?.(book.id);
    } else {
      onSaved?.(addBook(data));
    }
    toast(book ? '책 정보를 저장했어요' : `'${data.title.trim()}'을(를) 서재에 꽂았어요`, book ? '💾' : '📚');
    onClose();
  };

  return (
    <Modal
      title={book ? '책 정보 수정' : '새 책 등록'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>취소</button>
          <button type="submit" form="book-form" className="btn btn-primary">{book ? '저장' : '등록'}</button>
        </>
      }
    >
      <form id="book-form" className="form" onSubmit={submit} noValidate>
        <div className="cover-field">
          <button type="button" className="cover-field-preview" onClick={() => fileRef.current?.click()} aria-label="표지 사진 고르기">
            <Jacket book={{ id: book?.id || 'new', title: form.title.trim() || '제목', author: form.author.trim(), cover: form.cover }} />
          </button>
          <div className="cover-field-side">
            <p className="field-label">표지 사진 <span className="muted small">(선택)</span></p>
            <p className="muted small">사진을 올리지 않으면 제목과 장르 색으로 표지를 그려 드려요. 2:3 비율로 잘라 저장해요.</p>
            <div className="row gap-8">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>{form.cover ? '사진 바꾸기' : '사진 올리기'}</button>
              {form.cover && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm((f) => ({ ...f, cover: '' }))}>삭제</button>}
            </div>
            {coverError && <span className="field-error">{coverError}</span>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onCover} />
        </div>
        <Field label="제목" required error={errors.title}>
          <input value={form.title} onChange={set('title')} maxLength={100} placeholder="책 제목" autoFocus />
        </Field>
        <Field label="저자" required error={errors.author}>
          <input value={form.author} onChange={set('author')} maxLength={50} placeholder="저자 이름" />
        </Field>
        <div className="form-row">
          <Field label="총 페이지 수" required error={errors.totalPages}>
            <input type="number" inputMode="numeric" min={1} max={5000} value={form.totalPages} onChange={set('totalPages')} placeholder="예: 320" />
          </Field>
          <Field label="장르" required error={errors.genreId}>
            <select value={form.genreId} onChange={set('genreId')}>
              {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="독서 상태" required error={errors.status}>
          <div className="seg">
            {STATUS_ORDER.map((s) => (
              <button type="button" key={s} className={`seg-btn ${form.status === s ? 'active' : ''}`} onClick={() => setForm((f) => ({ ...f, status: s }))}>
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </Field>
        <div className="form-row">
          <Field label="시작일" error={errors.startDate}>
            <input type="date" max={todayStr()} value={form.startDate} onChange={set('startDate')} />
          </Field>
          {form.status === STATUS.DONE && (
            <Field label="완독일" required error={errors.endDate}>
              <input type="date" max={todayStr()} value={form.endDate} onChange={set('endDate')} />
            </Field>
          )}
        </div>
        {book && book.status === STATUS.DONE && form.status !== STATUS.DONE && (
          <p className="note">완독이 아닌 상태로 바꾸면 완독일이 지워집니다.</p>
        )}
        {book && book.rating && form.status !== STATUS.DONE && form.status !== STATUS.STOPPED && (
          <p className="note">별점은 '완독' 또는 '중단' 상태에서만 유지되므로 저장 시 별점이 지워집니다.</p>
        )}
      </form>
    </Modal>
  );
}
