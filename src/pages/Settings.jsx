import { useRef, useState } from 'react';
import { useData } from '../context/DataContext';
import { STATUS } from '../utils/constants';
import { validateGenreName } from '../utils/validate';
import Field from '../components/Field';
import { ConfirmDialog } from '../components/Modal';
import Avatar from '../components/Avatar';
import { CheckIcon, CloseIcon, EditIcon, PlusIcon, TrashIcon } from '../components/Icons';

export default function Settings() {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">프로필 · 장르</p>
          <h1>설정</h1>
        </div>
      </div>
      <div className="two-col">
        <ProfileSection />
        <GenreSection />
      </div>
    </div>
  );
}

function ProfileSection() {
  const { profile, setProfile } = useData();
  const [form, setForm] = useState({ name: profile.name, photo: profile.photo });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);

  // 고른 사진을 가운데 기준 정사각형 256px로 줄여서 저장 공간을 아낀다
  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('이미지 파일만 올릴 수 있어요.'); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      setForm((f) => ({ ...f, photo: c.toDataURL('image/jpeg', 0.85) }));
      setError('');
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { setError('사진을 읽지 못했어요. 다른 파일을 골라 주세요.'); URL.revokeObjectURL(url); };
    img.src = url;
  };

  const submit = (e) => {
    e.preventDefault();
    if (form.name.trim().length > 20) { setError('이름은 20자 이하로 입력해 주세요.'); return; }
    setError('');
    setProfile(form);
    setMsg('프로필을 저장했어요.');
    setTimeout(() => setMsg(''), 1800);
  };
  const changed = form.name.trim() !== profile.name || form.photo !== profile.photo;

  return (
    <section className="card">
      <div className="section-head"><h2>프로필</h2></div>
      <form className="profile-form" onSubmit={submit} noValidate>
        <div className="profile-photo">
          <button type="button" className="profile-photo-btn" onClick={() => fileRef.current?.click()} aria-label="프로필 사진 변경">
            <Avatar profile={form} size={96} />
            <span className="profile-photo-edit"><EditIcon width={14} height={14} /></span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          <div className="row gap-8">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>사진 변경</button>
            {form.photo && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm((f) => ({ ...f, photo: '' }))}>삭제</button>}
          </div>
        </div>
        <Field label="이름" error={error} hint="홈 인사말과 상단 프로필에 보여요 (20자 이하)">
          <input value={form.name} maxLength={20} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="예: 북모먼트" />
        </Field>
        <div className="row gap-8 end">
          {msg && <span className="saved-msg">{msg}</span>}
          <button className="btn btn-primary btn-sm" type="submit" disabled={!changed}>저장</button>
        </div>
      </form>
    </section>
  );
}

function GenreSection() {
  const { genres, books, addGenre, renameGenre, deleteGenre } = useData();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState(null);

  const add = (e) => {
    e.preventDefault();
    const err = validateGenreName(name, genres);
    setError(err);
    if (err) return;
    addGenre(name);
    setName('');
  };
  const saveEdit = () => {
    const err = validateGenreName(editName, genres, editId);
    setEditError(err);
    if (err) return;
    renameGenre(editId, editName);
    setEditId(null);
  };
  const tryDelete = (g) => {
    const count = books.filter((b) => b.genreId === g.id).length;
    if (count > 0) {
      setNotice(`'${g.name}' 장르에 등록된 책이 ${count}권 있어 삭제할 수 없습니다. 책의 장르를 먼저 변경해 주세요.`);
      return;
    }
    setNotice('');
    setConfirm(g);
  };

  return (
    <section className="card">
      <div className="section-head"><h2>장르 관리</h2></div>
      <form className="row gap-8 genre-add" onSubmit={add} noValidate>
        <Field label="새 장르" error={error}>
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="장르 이름 (1~20자)" />
        </Field>
        <button className="btn btn-primary btn-sm" type="submit"><PlusIcon width={16} height={16} /> 추가</button>
      </form>
      {notice && <p className="alert">{notice}</p>}
      <ul className="genre-list">
        {genres.map((g) => {
          const total = books.filter((b) => b.genreId === g.id).length;
          const done = books.filter((b) => b.genreId === g.id && b.status === STATUS.DONE).length;
          return (
            <li key={g.id}>
              <i className="dot lg" style={{ background: g.color }} />
              {editId === g.id ? (
                <div className="grow">
                  <div className="row gap-8">
                    <input className="input-sm grow" value={editName} maxLength={20} onChange={(e) => setEditName(e.target.value)} autoFocus onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditId(null); }} />
                    <button className="icon-btn sm" aria-label="저장" onClick={saveEdit}><CheckIcon width={16} height={16} /></button>
                    <button className="icon-btn sm" aria-label="취소" onClick={() => setEditId(null)}><CloseIcon width={16} height={16} /></button>
                  </div>
                  {editError && <span className="field-error">{editError}</span>}
                </div>
              ) : (
                <>
                  <span className="grow">{g.name}</span>
                  <span className="muted small">책 {total}권 · 완독 {done}권</span>
                  <span className="row-actions">
                    <button className="icon-btn sm" aria-label="이름 변경" onClick={() => { setEditId(g.id); setEditName(g.name); setEditError(''); }}><EditIcon width={16} height={16} /></button>
                    <button className="icon-btn sm" aria-label="삭제" onClick={() => tryDelete(g)}><TrashIcon width={16} height={16} /></button>
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {confirm && (
        <ConfirmDialog title="장르 삭제" message={`'${confirm.name}' 장르를 삭제할까요?`} danger confirmLabel="삭제"
          onCancel={() => setConfirm(null)} onConfirm={() => { deleteGenre(confirm.id); setConfirm(null); }} />
      )}
    </section>
  );
}
