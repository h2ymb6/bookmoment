// 최초 실행 시 한 번만 생성되는 가상의 샘플 데이터 (제목·저자·문장 모두 가상).
import { addDays, todayStr } from './date';

export function buildSample() {
  const t = todayStr();
  const d = (n) => addDays(t, n);
  const books = [
    { id: 'b-1', title: '안개 정원의 시계공', author: '한서윤', totalPages: 320, genreId: 'g-novel', status: 'reading', startDate: d(-15), endDate: '', rating: null, oneLine: '', review: '' },
    { id: 'b-2', title: '느린 아침의 기술', author: '박도현', totalPages: 220, genreId: 'g-essay', status: 'done', startDate: d(-28), endDate: d(-17), rating: 4.5, oneLine: '하루를 천천히 시작하는 법을 알려준 책', review: '바쁜 출근길에 조금씩 읽었다. 거창한 변화보다 작은 루틴이 쌓이는 과정을 담담하게 그려서 좋았다.' },
    { id: 'b-3', title: '별을 세는 물리학', author: '김하람', totalPages: 280, genreId: 'g-science', status: 'reading', startDate: d(-14), endDate: '', rating: null, oneLine: '', review: '' },
    { id: 'b-4', title: '작은 습관의 지도', author: '이준서', totalPages: 180, genreId: 'g-selfhelp', status: 'done', startDate: d(-60), endDate: d(-45), rating: 3.5, oneLine: '실천 체크리스트가 유용했다', review: '' },
    { id: 'b-5', title: '숫자로 읽는 시장', author: '정유나', totalPages: 350, genreId: 'g-business', status: 'stopped', startDate: d(-29), endDate: '', rating: 2.5, oneLine: '지금 나에겐 조금 어려웠다', review: '' },
    { id: 'b-6', title: '잊혀진 도시의 언어', author: '최민결', totalPages: 400, genreId: 'g-humanities', status: 'want', startDate: '', endDate: '', rating: null, oneLine: '', review: '' },
    { id: 'b-7', title: '바다가 보이는 편지', author: '윤가을', totalPages: 240, genreId: 'g-novel', status: 'want', startDate: '', endDate: '', rating: null, oneLine: '', review: '' },
  ];
  const raw = {
    'b-1': [[-15, 25], [-13, 30], [-11, 20], [-9, 25], [-7, 30], [-5, 20], [-3, 15], [-1, 15], [0, 12]],
    'b-2': [[-28, 30], [-26, 40], [-24, 35], [-21, 45], [-19, 30], [-17, 40]],
    'b-3': [[-14, 15], [-10, 20], [-6, 18], [-4, 22], [-2, 20]],
    'b-5': [[-29, 20], [-27, 25], [-25, 15]],
  };
  const records = [];
  let i = 0;
  Object.entries(raw).forEach(([bookId, list]) =>
    list.forEach(([n, pages]) => records.push({ id: `r-${++i}`, bookId, date: d(n), pages }))
  );
  const quotes = [
    { id: 'q-1', bookId: 'b-2', text: '아침의 첫 십 분은 하루 전체의 온도를 정한다.', page: 34 },
    { id: 'q-2', bookId: 'b-2', text: '서두르지 않는 것도 하나의 기술이다.', page: 152 },
    { id: 'q-3', bookId: 'b-1', text: '멈춘 시계도 하루에 두 번은 누군가의 시간을 정확히 가리킨다.', page: 88 },
  ];
  const plans = [
    { id: 'p-1', date: d(-2), bookId: 'b-3', content: '3장까지 읽기', done: true },
    { id: 'p-2', date: d(0), bookId: 'b-1', content: '20쪽 읽기', done: false },
    { id: 'p-3', date: d(2), bookId: 'b-3', content: '4장 정리 노트 쓰기', done: false },
    { id: 'p-4', date: d(5), bookId: null, content: '다음 달 읽을 책 고르기', done: false },
  ];
  return { books, records, quotes, plans };
}
