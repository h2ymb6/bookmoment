import { STATUS } from './constants';
import { addDays, monthKey, todayStr, weekStart, currentYear, formatShort } from './date';

export const pct = (num, den) => (den > 0 ? Math.round((num / den) * 100) : 0);

export function pagesRead(records, bookId) {
  return records.filter((r) => r.bookId === bookId).reduce((s, r) => s + r.pages, 0);
}

export function bookProgress(book, records) {
  return pct(pagesRead(records, book.id), book.totalPages);
}

export function pagesOn(records, date) {
  return records.filter((r) => r.date === date).reduce((s, r) => s + r.pages, 0);
}

export function totalPages(records) {
  return records.reduce((s, r) => s + r.pages, 0);
}

export function doneInYear(books, year = currentYear()) {
  return books.filter((b) => b.status === STATUS.DONE && b.endDate && b.endDate.startsWith(String(year))).length;
}

/**
 * 독서 기록 추가·수정·삭제 시 적용되는 자동 상태 전환 (PLAN 세부 규칙 순서대로).
 */
export function applyAutoStatus(book, allRecords) {
  const recs = allRecords.filter((r) => r.bookId === book.id);
  const next = { ...book };
  if (recs.length === 0) {
    next.status = STATUS.WANT;
    next.startDate = '';
    next.endDate = '';
  } else {
    const sum = recs.reduce((s, r) => s + r.pages, 0);
    const dates = recs.map((r) => r.date).sort();
    if (sum === book.totalPages) {
      next.status = STATUS.DONE;
      next.endDate = dates[dates.length - 1];
      if (!next.startDate) next.startDate = dates[0];
    } else if (book.status === STATUS.DONE) {
      next.status = STATUS.READING;
      next.endDate = '';
    } else if (book.status === STATUS.WANT || book.status === STATUS.STOPPED) {
      next.status = STATUS.READING;
    }
    if (next.status === STATUS.READING && !next.startDate) next.startDate = dates[0];
  }
  return normalizeRating(next);
}

export function normalizeRating(book) {
  if (book.status !== STATUS.DONE && book.status !== STATUS.STOPPED) return { ...book, rating: null };
  return book;
}

// ===== 통계 =====
export function dailySeries(records, days = 14) {
  const today = todayStr();
  const map = {};
  records.forEach((r) => (map[r.date] = (map[r.date] || 0) + r.pages));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(today, -i);
    out.push({ label: formatShort(d), pages: map[d] || 0 });
  }
  return out;
}

export function weeklySeries(records, weeks = 8) {
  const thisWeek = weekStart(todayStr());
  const map = {};
  records.forEach((r) => {
    const w = weekStart(r.date);
    map[w] = (map[w] || 0) + r.pages;
  });
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const w = addDays(thisWeek, -7 * i);
    out.push({ label: `${formatShort(w)}~`, pages: map[w] || 0 });
  }
  return out;
}

export function monthlySeries(records, months = 12) {
  const now = new Date();
  const map = {};
  records.forEach((r) => {
    const k = monthKey(r.date);
    map[k] = (map[k] || 0) + r.pages;
  });
  const out = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ label: `${String(d.getFullYear()).slice(2)}.${d.getMonth() + 1}월`, pages: map[k] || 0 });
  }
  return out;
}

export function monthlyDone(books, year = currentYear()) {
  const out = Array.from({ length: 12 }, (_, i) => ({ label: `${i + 1}월`, count: 0 }));
  books.forEach((b) => {
    if (b.status === STATUS.DONE && b.endDate && b.endDate.startsWith(String(year))) {
      out[Number(b.endDate.slice(5, 7)) - 1].count += 1;
    }
  });
  return out;
}

export function genreDone(books, genres) {
  return genres
    .map((g) => ({
      id: g.id,
      name: g.name,
      color: g.color,
      value: books.filter((b) => b.status === STATUS.DONE && b.genreId === g.id).length,
    }))
    .filter((g) => g.value > 0);
}

// 연속 독서 일수: 오늘(또는 오늘 기록이 없으면 어제)부터 거꾸로 기록이 이어진 날 수
export function readingStreak(records) {
  const days = new Set(records.map((r) => r.date));
  let d = todayStr();
  if (!days.has(d)) d = addDays(d, -1);
  let n = 0;
  while (days.has(d)) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

// 전체 기간 중 가장 길게 이어진 연속 독서 일수
export function longestStreak(records) {
  const days = [...new Set(records.map((r) => r.date))].sort();
  let best = 0;
  let run = 0;
  days.forEach((d, i) => {
    run = i > 0 && addDays(days[i - 1], 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}
