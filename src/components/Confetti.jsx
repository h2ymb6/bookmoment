import { useEffect, useRef } from 'react';

// 어디서든 fireConfetti() 를 호출하면 화면 전체에 축하 폭죽이 터진다.
export function fireConfetti(opts = {}) {
  window.dispatchEvent(new CustomEvent('bm:confetti', { detail: opts }));
}

const COLORS = ['#1f5f3f', '#4f8a6b', '#9fd3b5', '#c49a2c', '#b4613a', '#4a6fa5', '#8a5a9e', '#ffffff'];

export default function Confetti() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let parts = [];
    let raf = 0;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
      parts.forEach((p) => {
        p.vx *= 0.99;
        p.vy = p.vy * 0.99 + 0.18;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= 1;
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / 40);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'leaf') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size / 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * Math.abs(Math.cos(p.rot * 2)) + 1);
        }
        ctx.restore();
      });
      raf = parts.length ? requestAnimationFrame(tick) : 0;
    };

    const burst = (e) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const { x = innerWidth / 2, y = innerHeight / 2.4, count = 140, spread = 1 } = e.detail || {};
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (4 + Math.random() * 9) * spread;
        parts.push({
          x, y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 6,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.3,
          size: 6 + Math.random() * 8,
          color: COLORS[(Math.random() * COLORS.length) | 0],
          shape: ['rect', 'circle', 'leaf'][(Math.random() * 3) | 0],
          life: 120 + Math.random() * 80,
        });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('bm:confetti', burst);
    return () => {
      window.removeEventListener('bm:confetti', burst);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
