import { useRef } from 'react';

export default function PageSlider({ remaining, pages, onChange, offset = 0 }) {
  const last = useRef(0);
  const sheet = useRef(null);
  const value = Math.min(remaining, Math.max(0, Math.floor(Number(pages) || 0)));
  const progress = value / remaining;
  function change(e) {
    const next = e.target.valueAsNumber;
    const page = sheet.current;
    if (page.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const current = page.getAnimations()[0];
      const forward = next > value;
      if (!current || forward !== last.current) {
        current?.cancel();
        page.animate([
          { transform: 'rotateY(0deg)' },
          { transform: 'rotateY(-90deg) skewY(-9deg)', offset: .48 },
          { transform: 'rotateY(-180deg)' },
        ], { duration: 260, direction: forward ? 'normal' : 'reverse', easing: 'ease-in-out' });
      }
      last.current = forward;
    }
    onChange(String(next));
  }
  return (
    <label className="page-slider" style={{ '--amount': (100 * progress) + '%' }}>
      <span className="paper-book" aria-hidden="true">
        <span className="paper-half paper-left"><i />{offset ? `${offset}쪽부터` : '읽은 위치'}</span>
        <span className="paper-half paper-right"><b>{(offset + value).toLocaleString()}</b>쪽까지</span>
        <span className="turning-sheet" ref={sheet} />
      </span>
      <span className="page-rail"><i /></span>
      <span className="row-between"><span>{offset}쪽</span><span>밀어서 페이지 넘기기</span><span>{(offset + remaining).toLocaleString()}쪽</span></span>
      <input type="range" min="0" max={remaining} step="1" aria-label="읽은 위치 슬라이더"
        aria-valuetext={(offset + value) + '쪽까지'} value={value} onChange={change} />
    </label>
  );
}
