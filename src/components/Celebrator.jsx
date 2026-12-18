import { useEffect, useRef } from 'react';
import { useData } from '../context/DataContext';
import { STATUS } from '../utils/constants';
import { fireConfetti } from './Confetti';
import { useToast } from './Toast';

// 책이 완독으로 바뀌는 순간을 감지해 축하한다.
export default function Celebrator() {
  const { books } = useData();
  const toast = useToast();
  const prev = useRef(null);

  useEffect(() => {
    const statuses = Object.fromEntries(books.map((b) => [b.id, b.status]));
    const p = prev.current;
    prev.current = { statuses, count: books.length };
    if (!p || p.count !== books.length) return;

    const finished = books.filter((b) => b.status === STATUS.DONE && p.statuses[b.id] && p.statuses[b.id] !== STATUS.DONE);
    if (finished.length === 1) {
      fireConfetti({ count: 220, spread: 1.2 });
      toast(`'${finished[0].title}' 완독을 축하해요!`, '🎉');
    }
  }, [books, toast]);

  return null;
}
