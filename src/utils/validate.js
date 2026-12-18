import { STATUS } from './constants';
import { isFuture, isValidDateStr } from './date';

const norm = (s) => s.trim().toLowerCase();
const isInt = (v) => /^\d+$/.test(String(v).trim());

export function validateBook(form, { books, records, editingId }) {
  const e = {};
  const title = form.title.trim();
  const author = form.author.trim();
  if (title.length < 1 || title.length > 100) e.title = '제목은 1~100자로 입력해 주세요.';
  if (author.length < 1 || author.length > 50) e.author = '저자는 1~50자로 입력해 주세요.';
  if (!isInt(form.totalPages) || +form.totalPages < 1 || +form.totalPages > 5000) {
    e.totalPages = '총 페이지 수는 1~5000 사이의 정수로 입력해 주세요.';
  } else if (editingId) {
    const read = records.filter((r) => r.bookId === editingId).reduce((s, r) => s + r.pages, 0);
    if (+form.totalPages < read) e.totalPages = `이미 ${read}페이지가 기록되어 있어 그보다 작게 수정할 수 없습니다.`;
  }
  if (!form.genreId) e.genreId = '장르를 선택해 주세요.';
  if (!form.status) e.status = '상태를 선택해 주세요.';
  if (form.startDate) {
    if (!isValidDateStr(form.startDate)) e.startDate = '올바른 날짜를 입력해 주세요.';
    else if (isFuture(form.startDate)) e.startDate = '시작일은 미래 날짜일 수 없습니다.';
  }
  if (form.status === STATUS.DONE) {
    if (!form.endDate) e.endDate = '완독 상태에서는 완독일을 입력해야 합니다.';
    else if (!isValidDateStr(form.endDate)) e.endDate = '올바른 날짜를 입력해 주세요.';
    else if (isFuture(form.endDate)) e.endDate = '완독일은 미래 날짜일 수 없습니다.';
    else if (form.startDate && form.endDate < form.startDate) e.endDate = '완독일은 시작일보다 앞설 수 없습니다.';
  }
  if (!e.title && !e.author) {
    const dup = books.find((b) => b.id !== editingId && norm(b.title) === norm(title) && norm(b.author) === norm(author));
    if (dup) e.title = '같은 제목과 저자의 책이 이미 등록되어 있습니다.';
  }
  return e;
}

export function validateRecord(form, { books, records, editingId }) {
  const e = {};
  const book = books.find((b) => b.id === form.bookId);
  if (!book) e.bookId = '책을 선택해 주세요.';
  if (!form.date || !isValidDateStr(form.date)) e.date = '날짜를 입력해 주세요.';
  else if (isFuture(form.date)) e.date = '미래 날짜에는 기록할 수 없습니다.';
  if (!isInt(form.pages) || +form.pages < 1) e.pages = '읽은 페이지 수는 1 이상의 정수로 입력해 주세요.';
  else if (book) {
    const others = records
      .filter((r) => r.bookId === book.id && r.id !== editingId)
      .reduce((s, r) => s + r.pages, 0);
    const remain = book.totalPages - others;
    if (+form.pages > remain) e.pages = `총 페이지를 넘을 수 없습니다. 남은 페이지는 ${remain}쪽입니다.`;
  }
  return e;
}

export function validateGenreName(name, genres, editingId) {
  const n = name.trim();
  if (n.length < 1 || n.length > 20) return '장르 이름은 1~20자로 입력해 주세요.';
  if (genres.some((g) => g.id !== editingId && norm(g.name) === norm(n))) return '이미 같은 이름의 장르가 있습니다.';
  return '';
}

export function validateGoal(v) {
  return isInt(v) && +v >= 1 ? '' : '목표는 1 이상의 정수로 입력해 주세요.';
}

export function validateQuote(form, totalPages) {
  const e = {};
  const t = form.text.trim();
  if (t.length < 1 || t.length > 500) e.text = '문장은 1~500자로 입력해 주세요.';
  if (form.page !== '' && form.page != null) {
    if (!isInt(form.page) || +form.page < 1 || +form.page > totalPages)
      e.page = `페이지 번호는 1~${totalPages} 사이의 정수로 입력해 주세요.`;
  }
  return e;
}

export function validatePlan(form, books) {
  const e = {};
  if (!form.date || !isValidDateStr(form.date)) e.date = '날짜를 입력해 주세요.';
  const c = form.content.trim();
  if (c.length < 1 || c.length > 100) e.content = '내용은 1~100자로 입력해 주세요.';
  if (form.bookId && !books.some((b) => b.id === form.bookId)) e.bookId = '존재하지 않는 책입니다.';
  return e;
}

// ===== 백업 파일 검증 =====
export function validateBackup(data, version) {
  if (!data || typeof data !== 'object') return '올바른 JSON 객체가 아닙니다.';
  if (data.app !== 'bookmoment') return '북모먼트 백업 파일이 아닙니다.';
  if (data.version !== version) return `지원하지 않는 버전입니다. (파일 버전: ${data.version ?? '없음'})`;
  const arrs = ['books', 'records', 'quotes', 'plans', 'genres'];
  for (const k of arrs) if (!Array.isArray(data[k])) return `'${k}' 데이터 형식이 올바르지 않습니다.`;
  if (data.badges != null && (!Array.isArray(data.badges) || data.badges.some(id => typeof id !== 'string')))
    return '업적 배지 데이터가 올바르지 않습니다.';
  if (data.quotes.some(q => q.date != null && !isValidDateStr(q.date))) return '문장 저장일이 올바르지 않습니다.';
  const g = data.goals;
  if (!g || !isInt(g.dailyPages) || +g.dailyPages < 1 || !isInt(g.yearlyBooks) || +g.yearlyBooks < 1)
    return '목표 데이터 형식이 올바르지 않습니다.';
  const genreIds = new Set(data.genres.map((x) => x.id));
  if (data.genres.some((x) => typeof x.id !== 'string' || typeof x.name !== 'string')) return '장르 데이터가 올바르지 않습니다.';
  const bookIds = new Set();
  for (const b of data.books) {
    if (typeof b.id !== 'string' || typeof b.title !== 'string' || typeof b.author !== 'string') return '책 데이터가 올바르지 않습니다.';
    if (!Number.isInteger(b.totalPages) || b.totalPages < 1) return '책의 총 페이지 수가 올바르지 않습니다.';
    if (!genreIds.has(b.genreId)) return '책이 존재하지 않는 장르를 참조합니다.';
    if (!Object.values(STATUS).includes(b.status)) return '책 상태 값이 올바르지 않습니다.';
    bookIds.add(b.id);
  }
  for (const r of data.records) {
    if (!bookIds.has(r.bookId) || !isValidDateStr(r.date) || !Number.isInteger(r.pages) || r.pages < 1)
      return '독서 기록 데이터가 올바르지 않습니다.';
  }
  for (const q of data.quotes) if (!bookIds.has(q.bookId) || typeof q.text !== 'string') return '문장 메모 데이터가 올바르지 않습니다.';
  for (const p of data.plans) if (!isValidDateStr(p.date) || typeof p.content !== 'string') return '독서 계획 데이터가 올바르지 않습니다.';
  return '';
}
