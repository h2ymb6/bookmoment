import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { load, save, isInitialized, markInitialized, uid } from '../utils/storage';
import { DEFAULT_GENRES, DEFAULT_GOALS, DEFAULT_PROFILE, DATA_VERSION, GENRE_COLORS, STATUS } from '../utils/constants';
import { applyAutoStatus, normalizeRating } from '../utils/calc';
import { withBadges } from '../utils/readingYear';
import { buildSample } from '../utils/sample';
import { todayStr } from '../utils/date';

const DataContext = createContext(null);

function initialState() {
  if (!isInitialized()) {
    const s = buildSample();
    const state = { ...s, genres: DEFAULT_GENRES, goals: DEFAULT_GOALS, profile: DEFAULT_PROFILE };
    Object.entries(state).forEach(([k, v]) => save(k, v));
    markInitialized();
    return state;
  }
  return {
    badges: load('badges', []),
    books: load('books', []),
    records: load('records', []),
    quotes: load('quotes', []),
    plans: load('plans', []),
    genres: load('genres', DEFAULT_GENRES),
    goals: load('goals', DEFAULT_GOALS),
    profile: load('profile', DEFAULT_PROFILE),
  };
}

export function DataProvider({ children }) {
  const [state, setState] = useState(() => withBadges(initialState()));
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let ok = true;
    Object.entries(state).forEach(([k, v]) => (ok = save(k, v) && ok));
    setSaveError(!ok);
  }, [state]);

  const update = useCallback((fn) => setState((s) => {
    const changes = fn(s);
    const next = { ...s, ...changes };
    return changes.books || changes.records || changes.quotes ? withBadges(next) : next;
  }), []);

  // 기록 변경 후 해당 책 상태 자동 전환
  const withAuto = (books, records, bookIds) =>
    books.map((b) => (bookIds.includes(b.id) ? applyAutoStatus(b, records) : b));

  const actions = useMemo(
    () => ({
      // ----- 책 -----
      addBook(form) {
        const id = uid('b');
        update((s) => ({
          books: [...s.books, normalizeRating(cleanBook({ ...form, id, rating: null, oneLine: '', review: '' }))],
        }));
        return id;
      },
      updateBook(id, patch) {
        update((s) => ({
          books: s.books.map((b) => (b.id === id ? normalizeRating(cleanBook({ ...b, ...patch })) : b)),
        }));
      },
      deleteBook(id) {
        update((s) => ({
          books: s.books.filter((b) => b.id !== id),
          records: s.records.filter((r) => r.bookId !== id),
          quotes: s.quotes.filter((q) => q.bookId !== id),
          plans: s.plans.map((p) => (p.bookId === id ? { ...p, bookId: null } : p)),
        }));
      },
      // ----- 독서 기록 -----
      addRecord({ bookId, date, pages }) {
        update((s) => {
          const records = [...s.records, { id: uid('r'), bookId, date, pages: +pages }];
          return { records, books: withAuto(s.books, records, [bookId]) };
        });
      },
      updateRecord(id, { bookId, date, pages }) {
        update((s) => {
          const prev = s.records.find((r) => r.id === id);
          const records = s.records.map((r) => (r.id === id ? { ...r, bookId, date, pages: +pages } : r));
          return { records, books: withAuto(s.books, records, [bookId, prev?.bookId]) };
        });
      },
      deleteRecord(id) {
        update((s) => {
          const prev = s.records.find((r) => r.id === id);
          const records = s.records.filter((r) => r.id !== id);
          return { records, books: withAuto(s.books, records, [prev?.bookId]) };
        });
      },
      // ----- 문장 메모 -----
      addQuote(bookId, { text, page }) {
        update((s) => ({ quotes: [...s.quotes, { id: uid('q'), bookId, date: todayStr(), text: text.trim(), page: page === '' ? null : +page }] }));
      },
      updateQuote(id, { text, page }) {
        update((s) => ({
          quotes: s.quotes.map((q) => (q.id === id ? { ...q, text: text.trim(), page: page === '' ? null : +page } : q)),
        }));
      },
      deleteQuote(id) {
        update((s) => ({ quotes: s.quotes.filter((q) => q.id !== id) }));
      },
      // ----- 독서 계획 -----
      addPlan(form) {
        update((s) => ({ plans: [...s.plans, { id: uid('p'), date: form.date, bookId: form.bookId || null, content: form.content.trim(), done: false }] }));
      },
      updatePlan(id, patch) {
        update((s) => ({
          plans: s.plans.map((p) =>
            p.id === id ? { ...p, ...patch, ...(patch.content != null && { content: patch.content.trim() }), ...(patch.bookId !== undefined && { bookId: patch.bookId || null }) } : p
          ),
        }));
      },
      deletePlan(id) {
        update((s) => ({ plans: s.plans.filter((p) => p.id !== id) }));
      },
      // ----- 장르 -----
      addGenre(name) {
        update((s) => {
          const used = new Set(s.genres.map((g) => g.color));
          const color = GENRE_COLORS.find((c) => !used.has(c)) || GENRE_COLORS[s.genres.length % GENRE_COLORS.length];
          return { genres: [...s.genres, { id: uid('g'), name: name.trim(), color }] };
        });
      },
      renameGenre(id, name) {
        update((s) => ({ genres: s.genres.map((g) => (g.id === id ? { ...g, name: name.trim() } : g)) }));
      },
      deleteGenre(id) {
        update((s) => ({ genres: s.genres.filter((g) => g.id !== id) }));
      },
      // ----- 프로필 -----
      setProfile(profile) {
        update(() => ({ profile: { name: profile.name.trim(), photo: profile.photo || '' } }));
      },
      // ----- 목표 -----
      setGoals(goals) {
        update(() => ({ goals: { dailyPages: +goals.dailyPages, yearlyBooks: +goals.yearlyBooks } }));
      },
      // ----- 데이터 관리 -----
      exportData() {
        return { app: 'bookmoment', version: DATA_VERSION, exportedAt: new Date().toISOString(), ...state };
      },
      importData(data) {
        setState(withBadges({
          badges: data.badges || [],
          books: data.books,
          records: data.records,
          quotes: data.quotes,
          plans: data.plans,
          genres: data.genres,
          goals: { dailyPages: +data.goals.dailyPages, yearlyBooks: +data.goals.yearlyBooks },
        }));
      },
      resetAll() {
        setState({ badges: [], books: [], records: [], quotes: [], plans: [], genres: DEFAULT_GENRES, goals: DEFAULT_GOALS });
      },
    }),
    [state, update]
  );

  return <DataContext.Provider value={{ ...state, ...actions, saveError }}>{children}</DataContext.Provider>;
}

function cleanBook(b) {
  const book = {
    ...b,
    title: b.title.trim(),
    author: b.author.trim(),
    totalPages: +b.totalPages,
    startDate: b.startDate || '',
    endDate: b.status === STATUS.DONE ? b.endDate || todayStr() : '',
  };
  return book;
}

export function useData() {
  return useContext(DataContext);
}
