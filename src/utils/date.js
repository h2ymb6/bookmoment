// 날짜는 로컬 시간 기준 YYYY-MM-DD 문자열로 다룬다.
const pad = (n) => String(n).padStart(2, '0');

export function toDateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayStr() {
  return toDateStr(new Date());
}

export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(str, n) {
  const d = parseDate(str);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function isValidDateStr(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  return toDateStr(parseDate(str)) === str;
}

export function isFuture(str) {
  return str > todayStr();
}

// 월요일 시작 주의 첫 날
export function weekStart(str) {
  const d = parseDate(str);
  const day = (d.getDay() + 6) % 7; // 월=0
  d.setDate(d.getDate() - day);
  return toDateStr(d);
}

export function monthKey(str) {
  return str.slice(0, 7);
}

export function currentYear() {
  return new Date().getFullYear();
}

export function formatKDate(str) {
  if (!str) return '';
  const d = parseDate(str);
  const w = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} (${w})`;
}

export function formatShort(str) {
  const d = parseDate(str);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
