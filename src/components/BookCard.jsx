import useOpenBook from './useOpenBook';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { bookProgress, pagesRead } from '../utils/calc';
import { STATUS_LABEL } from '../utils/constants';
import ProgressBar from './ProgressBar';
import GenreTag, { StatusBadge } from './GenreTag';
import StarRating from './StarRating';
import Tilt from './Tilt';
import { Jacket as BookCover } from './Jacket';

export default function BookCard({ book, index = 0 }) {
  const openBook = useOpenBook();
  const { genres, records } = useData();
  const genre = genres.find((g) => g.id === book.genreId);
  const read = pagesRead(records, book.id);
  return (
    <Link to={`/books/${book.id}`} onClick={e => openBook(e, book.id)} className="book-card" style={{ '--i': index }}>
      <Tilt><BookCover book={book} /></Tilt>
      <div className="book-card-meta">
        <div className="row-between">
          <StatusBadge status={book.status} label={STATUS_LABEL[book.status]} />
          <GenreTag genre={genre} />
        </div>
        <h3 className="book-card-title">{book.title}</h3>
        <p className="muted small">{book.author} · {book.totalPages}쪽</p>
        <ProgressBar value={bookProgress(book, records)} small />
        <div className="row-between small muted">
          <span>{read} / {book.totalPages}쪽</span>
          {book.rating ? <StarRating value={book.rating} readOnly size={14} /> : null}
        </div>
      </div>
    </Link>
  );
}
