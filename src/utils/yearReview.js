import { STATUS } from './constants';
import { addDays } from './date';

// 한 해의 독서 기록을 '무비'용 숫자로 요약한다.
export function yearReview({ books, records, quotes, genres }, year) {
  const y = String(year);
  const yr = records.filter((r) => r.date.startsWith(y));
  const totalPages = yr.reduce((s, r) => s + r.pages, 0);
  const monthly = Array(12).fill(0);
  yr.forEach((r) => (monthly[Number(r.date.slice(5, 7)) - 1] += r.pages));
  const maxMonth = Math.max(...monthly);
  const topMonth = maxMonth > 0 ? monthly.indexOf(maxMonth) : -1;

  const done = books.filter((b) => b.status === STATUS.DONE && b.endDate?.startsWith(y));
  const ids = new Set([...yr.map((r) => r.bookId), ...done.map((b) => b.id)]);
  const touched = books.filter((b) => ids.has(b.id));

  const genreCount = {};
  touched.forEach((b) => (genreCount[b.genreId] = (genreCount[b.genreId] || 0) + 1));
  const genreRank = genres
    .map((g) => ({ ...g, count: genreCount[g.id] || 0 }))
    .filter((g) => g.count > 0)
    .sort((a, b) => b.count - a.count);

  const days = [...new Set(yr.map((r) => r.date))].sort();
  let streak = 0;
  let run = 0;
  days.forEach((d, i) => {
    run = i > 0 && addDays(days[i - 1], 1) === d ? run + 1 : 1;
    streak = Math.max(streak, run);
  });

  const pool = quotes.filter((q) => ids.has(q.bookId));
  const list = pool.length ? pool : quotes;
  const q = list.length ? list[Math.floor(Math.random() * list.length)] : null;
  const quote = q
    ? { text: q.text, page: q.page, title: books.find((b) => b.id === q.bookId)?.title || '' }
    : { text: '아직 담아 둔 문장이 없어요. 내년엔 마음에 남은 문장을 모아 보세요.', page: null, title: '' };

  return {
    year,
    totalPages,
    monthly,
    topMonth,
    readingDays: days.length,
    avg: days.length ? Math.round(totalPages / days.length) : 0,
    done: done.length,
    touched,
    genreRank,
    streak,
    quote,
    genreColor: Object.fromEntries(genres.map((g) => [g.id, g.color])),
  };
}
