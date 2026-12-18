export const STATUS = {
  WANT: 'want',
  READING: 'reading',
  DONE: 'done',
  STOPPED: 'stopped',
};

export const STATUS_LABEL = {
  want: '읽고 싶은 책',
  reading: '읽는 중',
  done: '완독',
  stopped: '중단',
};

export const STATUS_ORDER = ['want', 'reading', 'done', 'stopped'];

export const GENRE_COLORS = [
  '#2f6b4f', '#b4613a', '#4a6fa5', '#8a5a9e', '#3f8f8a', '#c49a2c', '#7a7a7a',
  '#a6465a', '#5b7d2e', '#2e5d7d', '#9c6b3f', '#6b5bb0',
];

export const DEFAULT_GENRES = [
  { id: 'g-novel', name: '소설', color: GENRE_COLORS[0] },
  { id: 'g-essay', name: '에세이', color: GENRE_COLORS[1] },
  { id: 'g-humanities', name: '인문', color: GENRE_COLORS[2] },
  { id: 'g-selfhelp', name: '자기계발', color: GENRE_COLORS[3] },
  { id: 'g-science', name: '과학', color: GENRE_COLORS[4] },
  { id: 'g-business', name: '경제·경영', color: GENRE_COLORS[5] },
  { id: 'g-etc', name: '기타', color: GENRE_COLORS[6] },
];

export const DEFAULT_GOALS = { dailyPages: 20, yearlyBooks: 12 };

export const DEFAULT_PROFILE = { name: '', photo: '' };

export const DATA_VERSION = 1;
