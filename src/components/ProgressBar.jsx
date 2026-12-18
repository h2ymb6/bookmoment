import { useEffect, useState } from 'react';

export default function ProgressBar({ value, label, small }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = requestAnimationFrame(() => setW(Math.max(0, Math.min(100, value))));
    return () => cancelAnimationFrame(t);
  }, [value]);
  return (
    <div className={`progress ${small ? 'progress-sm' : ''} ${value >= 100 ? 'progress-full' : ''}`}>
      <div className="progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${w}%` }} />
      </div>
      <span className="progress-num">{label ?? `${value}%`}</span>
    </div>
  );
}
