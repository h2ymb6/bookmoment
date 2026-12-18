const background = [
  // x, y, scale, opacity — centres as fractions of the viewport.
  [.08, .23, .29, .37],
  [.17, .86, .23, .31],
  [.51, .16, .26, .35],
  [.88, .82, .34, .32],
  [.94, .23, .24, .4],
];
const mobileBackground = [
  [.12, .17, .37, .35],
  [.09, .6, .26, .29],
  [.66, .12, .22, .28],
  [.86, .91, .29, .34],
  [.92, .55, .32, .35],
];

const mix = (a, b, t) => a + (b-a)*t;

export function setupFloatingBooks(root) {
  const stage = root.querySelector('.entrance-stage');
  const books = [...stage.querySelectorAll('.float-book')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, unit, portrait;
  // Keep drops relative to the viewport, including after an orientation change.
  const drops = new Map();
  const drifting = new Map();
  let driftFrame;
  let drag = null;
  const floatSize = i => Math.max(42,Math.min(unit*(portrait ? mobileBackground : background)[i][2]*1.2,92));
  const bounded = (value,extent,pad) => Math.max(pad,Math.min(extent-pad,value));
  function floatPosition(book,i) {
    const [x,y] = (portrait ? mobileBackground : background)[i];
    const size = floatSize(i);
    const [fx,fy] = drops.get(book) ?? [x,y];
    const cx = bounded(fx*width,width,size*.82);
    const cy = bounded(fy*height,height,size);
    book.style.transform = `translate3d(${cx-width/2}px,${cy-height/2}px,0) scale(${size/unit})`;
    return [cx,cy];
  }

  // Coast briefly, then keep bobbing with independent horizontal and vertical
  // periods. Both offsets start at zero so letting go never snaps the book.
  function drift(now) {
    driftFrame = null;
    if (reduced.matches) {
      drifting.clear();
      return;
    }
    for (const [book,{i,x,y,vx,vy,since}] of drifting) {
      const t = Math.max(0,(now-since)/1000);
      const glide = 1-Math.exp(-t/.24);
      const wave = t * (1.45 + i*.09);
      const sway = (x > .5 ? -1 : 1) * (1-Math.cos(wave*.53));
      const bob = (y < .25 ? 1 : -1) * Math.sin(wave);
      const amplitude = portrait ? 12 : 16;
      // Leave enough room to keep floating even after a drop at an edge.
      const size = floatSize(i);
      const restX = bounded(x*width + vx*.24,width,size*.82);
      const restY = bounded(y*height + vy*.24,height,size+amplitude);
      drops.set(book,[
        mix(x,restX/width,glide) + amplitude*sway/width,
        mix(y,restY/height,glide) + amplitude*bob/height,
      ]);
      floatPosition(book,i);
    }
    if (drifting.size) driftFrame = requestAnimationFrame(drift);
  }

  function grab(e) {
    const book = e.target.closest('.float-book');
    if (!book || drag || e.button !== 0) return;
    const i = books.indexOf(book);
    const [x,y] = floatPosition(book,i);
    drifting.delete(book);
    drag = {book,i,id:e.pointerId,dx:x-e.clientX,dy:y-e.clientY,
      x,y,vx:0,vy:0,stamp:e.timeStamp};
    book.setPointerCapture(e.pointerId);
    book.classList.add('held');
    e.preventDefault();
  }
  function move(e) {
    if (drag?.id !== e.pointerId) return;
    const {book,i,dx,dy} = drag;
    drops.set(book,[(e.clientX+dx)/width,(e.clientY+dy)/height]);
    const [x,y] = floatPosition(book,i);
    const dt = Math.max(8,e.timeStamp-drag.stamp);
    const follow = 1-Math.exp(-dt/55);
    drag.vx = mix(drag.vx,(x-drag.x)*1000/dt,follow);
    drag.vy = mix(drag.vy,(y-drag.y)*1000/dt,follow);
    Object.assign(drag,{x,y,stamp:e.timeStamp});
  }
  function releaseBook(e) {
    if (drag?.id !== e.pointerId) return;
    const {book,i,x,y,vx,vy,stamp} = drag;
    book.classList.remove('held');
    drops.set(book,[x/width,y/height]);
    if (!reduced.matches) {
      const speed = Math.hypot(vx,vy);
      const decay = e.type === 'pointerup' ? Math.exp(-Math.max(0,e.timeStamp-stamp)/80) : 0;
      const gain = decay * Math.min(1, (portrait ? 105 : 155)/Math.max(1,speed));
      drifting.set(book,{i,x:x/width,y:y/height,vx:vx*gain,vy:vy*gain,since:performance.now()});
      driftFrame ??= requestAnimationFrame(drift);
    }
    drag = null;
  }
  const events = { pointerdown:grab, pointermove:move, pointerup:releaseBook,
    pointercancel:releaseBook, lostpointercapture:releaseBook };
  for (const [type,handler] of Object.entries(events)) stage.addEventListener(type,handler);

  function resize() {
    width = root.clientWidth;
    height = root.clientHeight;
    unit = parseFloat(getComputedStyle(books[0]).width);
    portrait = width <= height;
    books.forEach((book,i) => {
      book.style.opacity = (portrait ? mobileBackground : background)[i][3] + .16;
      floatPosition(book,i);
    });
  }

  resize();
  window.addEventListener('resize',resize);
  return () => {
    cancelAnimationFrame(driftFrame);
    window.removeEventListener('resize',resize);
    for (const [type,handler] of Object.entries(events)) stage.removeEventListener(type,handler);
    drag?.book.classList.remove('held');
  };
}
