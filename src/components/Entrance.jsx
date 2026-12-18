import { useLayoutEffect, useRef } from 'react';
import { Hardcover } from './Jacket';
import { setupFloatingBooks } from './entranceMotion';
import '../styles/entrance.css';

// Only fictional jackets appear before the reader enters their private library.
const covers = [
  ['b-2','느린 아침의 기술','박도현',220],
  ['b-1','안개 정원의 시계공','한서윤',320],
  ['b-4','작은 습관의 지도','이준서',180],
  ['b-5','숫자로 읽는 시장','정유나',350],
  ['b-3','별을 세는 물리학','김하람',280],
  ['b-6','잊혀진 도시의 언어','최민결',400],
  ['b-7','바다가 보이는 편지','윤가을',240],
].map(([id,title,author,totalPages]) => ({ id,title,author,totalPages }));

export default function Entrance({ onEnter }) {
  const root = useRef(null);
  useLayoutEffect(() => setupFloatingBooks(root.current), []);

  return <main ref={root} className="entrance">
    <header>
      <div className="entrance-brand">
        <svg viewBox="0 0 40 36" width="38" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M20 31Q12 25 2 26V8Q12 8 20 14Q28 8 38 8V26Q28 25 20 31ZM20 14V31M7 8V3Q15 5 20 12Q25 5 33 3V8"/>
        </svg>BOOKMOMENT
      </div>
    </header>
    <div className="entrance-stage" aria-hidden="true">
      {covers.map((book,i) => <div className={i < covers.length-2 ? "flight float-book" : "flight"} key={i}>
        <Hardcover book={book} />
      </div>)}
    </div>
    <div className="entrance-copy">
      <h1>BookMoment</h1>
      <button className="enter-app" onClick={onEnter}>이용하러 가기
        <svg width="28" height="17" viewBox="0 0 28 17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 8.5H26M19 2l7 6.5-7 6.5"/></svg>
      </button>
    </div>
  </main>;
}
