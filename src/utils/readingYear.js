import { addDays, todayStr, isValidDateStr } from './date.js';
import { STATUS } from './constants.js';

export function bestRun(records) {
  const dates = [...new Set(records.map(r => r.date))].sort();
  let best = { count: 0 };
  let start, previous, count = 0;
  for (const date of dates) {
    if (!previous || addDays(previous, 1) !== date) {
      start = date;
      count = 0;
    }
    count++;
    if (count > best.count) best = { start, end: date, count };
    previous = date;
  }
  return best;
}

export const BADGE_GROUPS = [
  { id: 'finish', label: '완독' },
  { id: 'habit', label: '꾸준함' },
  { id: 'volume', label: '분량' },
  { id: 'note', label: '기록' },
];

export function achievements({ books, records, quotes = [] }) {
  const done = books.filter(b => b.status === STATUS.DONE);
  const total = records.reduce((n, r) => n + r.pages, 0);
  const byDay = {};
  records.forEach(r => (byDay[r.date] = (byDay[r.date] || 0) + r.pages));
  const dayValues = Object.values(byDay);
  const maxDay = dayValues.length ? Math.max(...dayValues) : 0;
  const perMonth = {};
  Object.keys(byDay).forEach(d => (perMonth[d.slice(0, 7)] = (perMonth[d.slice(0, 7)] || 0) + 1));
  const bestMonth = Math.max(0, ...Object.values(perMonth));
  const run = bestRun(records).count;
  const touched = new Set(records.map(r => r.bookId));
  const genresRead = new Set(books.filter(b => touched.has(b.id) || b.status === STATUS.DONE).map(b => b.genreId)).size;
  const reviews = books.filter(b => (b.review || '').trim()).length;
  const brick = done.filter(b => b.totalPages >= 500).length;

  return [
    { id: 'finish', group: 'finish', title: '첫 완독', desc: '책 한 권을 끝까지 읽기', value: done.length, goal: 1, unit: '권' },
    { id: 'finish5', group: 'finish', title: '다섯 권의 서가', desc: '완독 5권 달성', value: done.length, goal: 5, unit: '권' },
    { id: 'brick', group: 'finish', title: '벽돌책 정복', desc: '500쪽 이상 책 완독', value: brick, goal: 1, unit: '권' },
    { id: 'streak', group: 'habit', title: '7일 연속', desc: '7일 연속 독서', value: run, goal: 7, unit: '일' },
    { id: 'streak30', group: 'habit', title: '한 달의 습관', desc: '30일 연속 독서', value: run, goal: 30, unit: '일' },
    { id: 'month20', group: 'habit', title: '부지런한 한 달', desc: '한 달에 20일 이상 읽기', value: bestMonth, goal: 20, unit: '일' },
    { id: 'pages', group: 'volume', title: '1,000쪽 돌파', desc: '누적 1,000쪽 읽기', value: total, goal: 1000, unit: '쪽' },
    { id: 'pages5k', group: 'volume', title: '5,000쪽 여행자', desc: '누적 5,000쪽 읽기', value: total, goal: 5000, unit: '쪽' },
    { id: 'bigday', group: 'volume', title: '몰입의 하루', desc: '하루에 100쪽 읽기', value: maxDay, goal: 100, unit: '쪽' },
    { id: 'review', group: 'note', title: '첫 독후감', desc: '독후감 한 편 쓰기', value: reviews, goal: 1, unit: '편' },
    { id: 'quotes', group: 'note', title: '문장 수집가', desc: '인상 깊은 문장 10개 모으기', value: quotes.length, goal: 10, unit: '개' },
    { id: 'genres', group: 'note', title: '장르 탐험가', desc: '서로 다른 장르 4가지 읽기', value: genresRead, goal: 4, unit: '개' },
  ];
}

export function withBadges(state) {
  const earned = achievements(state).filter(a => a.value >= a.goal).map(a => a.id);
  return { ...state, badges: [...new Set([...(state.badges || []), ...earned])] };
}

export function finishDateError(date, minimum) {
  if (!isValidDateStr(date)) return '완독일을 선택해 주세요.';
  if (date > todayStr()) return '미래 날짜는 선택할 수 없어요.';
  if (minimum && date < minimum) return '시작일이나 마지막 독서 기록보다 앞설 수 없어요.';
  return '';
}
