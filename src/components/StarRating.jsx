// 0.5점 단위 별점. 왼쪽 절반 클릭 = .5
import { useState } from 'react';

export default function StarRating({ value, onChange, readOnly, size = 22 }) {
  const [hover, setHover] = useState(null);
  const [pop, setPop] = useState(0);
  const v = hover ?? (value || 0);
  const pick = (n) => {
    onChange(n);
    setPop(n);
    setTimeout(() => setPop(0), 400);
  };
  return (
    <div onMouseLeave={() => setHover(null)} className={`stars ${readOnly ? 'readonly' : ''} ${hover ? 'previewing' : ''}`} role={readOnly ? 'img' : 'radiogroup'} aria-label={`별점 ${v}점`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = v >= n ? 1 : v >= n - 0.5 ? 0.5 : 0;
        return (
          <span key={n} className={`star ${pop && n <= Math.ceil(pop) ? 'pop' : ''}`} style={{ width: size, height: size, animationDelay: `${n * 40}ms` }}>
            <svg viewBox="0 0 24 24" width={size} height={size}>
              <defs>
                <linearGradient id={`sg-${n}-${fill}`}>
                  <stop offset={`${fill * 100}%`} stopColor="var(--primary)" />
                  <stop offset={`${fill * 100}%`} stopColor="var(--hairline)" />
                </linearGradient>
              </defs>
              <path fill={`url(#sg-${n}-${fill})`} d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
            </svg>
            {!readOnly && (
              <>
                <button type="button" className="star-half left" aria-label={`${n - 0.5}점`} onMouseEnter={() => setHover(n - 0.5)} onClick={() => pick(n - 0.5)} />
                <button type="button" className="star-half right" aria-label={`${n}점`} onMouseEnter={() => setHover(n)} onClick={() => pick(n)} />
              </>
            )}
          </span>
        );
      })}
      {!readOnly && (
        <span className="stars-meta">
          {v ? `${v}점` : '미입력'}
          {!hover && value > 0 && <button type="button" className="link-btn" onClick={() => onChange(null)}>지우기</button>}
        </span>
      )}
    </div>
  );
}
