import * as THREE from 'three';

// ===== 진행도(0~1)에 따라 장면을 계산하는 시네마틱 3D 엔진 =====
// 0.00 인트로(닫힌 책) → 0.10 책이 열리고 페이지가 넘어감 → 0.27 책들이 날아와 책장에 꽂힘
// → 0.46 월별 막대 → 0.60 장르 링 → 0.77 올해의 문장(책 속으로) → 0.90 엔딩(책이 닫히며 멀어짐)

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const es = (p, a, b) => ease(seg(p, a, b));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const SANS = `-apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif`;
const SERIF = `'Apple Myungjo', 'AppleMyungjo', 'Noto Serif KR', 'Nanum Myeongjo', serif`;
const GREEN = '#1f5f3f';
const GOLD = '#d9b56a';
const CREAM = '#f6f1e6';

function canvasTex(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, ctx, canvas };
}

function wrapText(ctx, text, maxW) {
  const lines = [];
  text.split('\n').forEach((para) => {
    let line = '';
    for (const ch of para) {
      if (ctx.measureText(line + ch).width > maxW && line) {
        // 단어 중간이 잘리지 않도록 마지막 공백에서 끊는다
        const cut = line.lastIndexOf(' ');
        if (cut > 0 && line.length - cut < 8) {
          lines.push(line.slice(0, cut));
          line = line.slice(cut + 1) + ch;
        } else {
          lines.push(line);
          line = ch;
        }
      } else line += ch;
    }
    lines.push(line);
  });
  return lines;
}

// 카메라 키프레임 [진행도, 위치, 바라보는 점]
const CAM = [
  [0.0, [0, 0.25, 6.6], [0, 0, 0]],
  [0.1, [0.9, 0.35, 5.2], [0, 0, 0]],
  [0.25, [0, 0.15, 4.3], [0, 0, 0]],
  [0.33, [0, 1.1, 8.4], [0, 0.4, 0]],
  [0.45, [0, 0.7, 7.2], [0, 0.2, 0]],
  [0.53, [0, 1.6, 8.6], [0, 0.6, 0]],
  [0.6, [2.6, 2.4, 7.6], [0, 0.6, 0]],
  [0.69, [0, 5.2, 7.2], [0, -0.3, 0]],
  [0.77, [0, 3.2, 7.4], [0, 0, 0]],
  [0.85, [0.35, 0.05, 2.75], [0.35, 0, 0]],
  [0.9, [0.35, 0.02, 2.55], [0.35, 0, 0]],
  [1.0, [0, 1.4, 13], [0, 0.2, 0]],
];

function camAt(p) {
  let i = 0;
  while (i < CAM.length - 2 && p > CAM[i + 1][0]) i++;
  const [p0, a0, l0] = CAM[i];
  const [p1, a1, l1] = CAM[i + 1];
  const t = ease(seg(p, p0, p1));
  return { pos: lerp3(a0, a1, t), look: lerp3(l0, l1, t) };
}

function framesAt(frames, p) {
  let i = 0;
  while (i < frames.length - 2 && p > frames[i + 1].p) i++;
  const a = frames[i];
  const b = frames[i + 1];
  const t = ease(seg(p, a.p, b.p));
  return { pos: lerp3(a.pos, b.pos, t), rot: lerp3(a.rot, b.rot, t) };
}

export default class StoryScene {
  constructor(canvas, data) {
    this.data = data;
    this.p = 0;
    this.target = 0;
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.clock = new THREE.Clock();
    this.disposables = [];

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a1310');
    scene.fog = new THREE.Fog('#0a1310', 9, 24);
    this.scene = scene;

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

    scene.add(new THREE.HemisphereLight('#dfffee', '#0b1a12', 0.55));
    const key = new THREE.DirectionalLight('#fff4e0', 2.2);
    key.position.set(4, 6, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -8;
    scene.add(key);
    const rim = new THREE.PointLight('#4fd18b', 18, 14, 1.6);
    rim.position.set(-4, 2, -3);
    scene.add(rim);
    this.rim = rim;
    const warm = new THREE.PointLight(GOLD, 0, 6, 2);
    warm.position.set(0.4, 0.4, 1.6);
    scene.add(warm);
    this.warm = warm;

    this.buildParticles();
    this.buildFloor();
    this.buildHeroBook();
    this.buildSpines();
    this.buildBars();

    this.resize();
    this.onResize = () => this.resize();
    this.onPointer = (e) => {
      this.pointer.tx = (e.clientX / innerWidth) * 2 - 1;
      this.pointer.ty = (e.clientY / innerHeight) * 2 - 1;
    };
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointer);
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  track(...items) {
    this.disposables.push(...items);
    return items[0];
  }

  // ---------- 빌드 ----------
  buildParticles() {
    const n = 1400;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const geo = this.track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const { tex } = canvasTex(64, 64, (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.3, 'rgba(255,255,255,.5)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    });
    const mat = this.track(new THREE.PointsMaterial({
      size: 0.09, map: tex, color: '#bfe8cf', transparent: true, opacity: 0.55,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }), tex);
    this.particles = new THREE.Points(geo, mat);
    this.scene.add(this.particles);
  }

  buildFloor() {
    const { tex } = canvasTex(512, 512, (ctx) => {
      const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
      g.addColorStop(0, 'rgba(80,170,120,.35)');
      g.addColorStop(0.5, 'rgba(40,110,75,.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(160,230,190,.12)';
      for (let r = 40; r < 256; r += 36) {
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    const mat = this.track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }), tex);
    const geo = this.track(new THREE.PlaneGeometry(14, 14));
    this.floor = new THREE.Mesh(geo, mat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -1.01;
    this.scene.add(this.floor);

    const shadowMat = this.track(new THREE.ShadowMaterial({ opacity: 0.35 }));
    this.shadowFloor = new THREE.Mesh(this.track(new THREE.PlaneGeometry(30, 30)), shadowMat);
    this.shadowFloor.rotation.x = -Math.PI / 2;
    this.shadowFloor.position.y = -1.02;
    this.shadowFloor.receiveShadow = true;
    this.scene.add(this.shadowFloor);
  }

  buildHeroBook() {
    const { year } = this.data;
    const W = 1.4, H = 2, D = 0.3;
    const book = new THREE.Group();
    this.hero = book;

    const front = canvasTex(700, 1000, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1d5a3c');
      g.addColorStop(1, '#0f3322');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.strokeRect(40, 40, w - 80, h - 80);
      ctx.lineWidth = 1;
      ctx.strokeRect(54, 54, w - 108, h - 108);
      ctx.fillStyle = GOLD;
      ctx.textAlign = 'center';
      ctx.font = `600 30px ${SANS}`;
      ctx.letterSpacing = '12px';
      ctx.fillText('BOOKMOMENT', w / 2, 170);
      ctx.letterSpacing = '0px';
      ctx.font = `700 230px ${SERIF}`;
      ctx.fillText(String(year), w / 2, 560);
      ctx.font = `500 44px ${SERIF}`;
      ctx.fillText('나의 독서 기록', w / 2, 680);
      ctx.beginPath();
      ctx.arc(w / 2, 840, 22, 0, Math.PI * 2);
      ctx.stroke();
    });
    const inside = canvasTex(700, 1000, (ctx, w, h) => {
      ctx.fillStyle = '#efe6d2';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = GREEN;
      ctx.textAlign = 'center';
      ctx.font = `600 26px ${SANS}`;
      ctx.letterSpacing = '8px';
      ctx.fillText('BOOKMOMENT', w / 2, h / 2 - 20);
      ctx.letterSpacing = '0px';
      ctx.font = `400 30px ${SERIF}`;
      ctx.fillStyle = '#6b5f48';
      ctx.fillText(`${year}년, 한 페이지씩`, w / 2, h / 2 + 40);
    });
    const edge = canvasTex(64, 512, (ctx, w, h) => {
      ctx.fillStyle = '#efe7d6';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 3) {
        ctx.fillStyle = `rgba(120,100,70,${0.08 + Math.random() * 0.1})`;
        ctx.fillRect(x, 0, 1, h);
      }
    });
    this.track(front.tex, inside.tex, edge.tex);

    const coverColor = this.track(new THREE.MeshStandardMaterial({ color: '#174a31', roughness: 0.55 }));
    const coverMats = [coverColor, coverColor, coverColor, coverColor,
      this.track(new THREE.MeshStandardMaterial({ map: front.tex, roughness: 0.45, metalness: 0.1 })),
      this.track(new THREE.MeshStandardMaterial({ map: inside.tex, roughness: 0.9 }))];
    const coverGeo = this.track(new THREE.BoxGeometry(W + 0.06, H + 0.06, 0.035));

    // 앞표지 (책등 쪽 경첩에서 회전)
    this.coverPivot = new THREE.Group();
    this.coverPivot.position.set(-W / 2 - 0.02, 0, D / 2 + 0.018);
    const cover = new THREE.Mesh(coverGeo, coverMats);
    cover.position.x = W / 2 + 0.03;
    cover.castShadow = true;
    this.coverPivot.add(cover);
    book.add(this.coverPivot);

    const back = new THREE.Mesh(coverGeo, coverColor);
    back.position.set(0.01, 0, -D / 2 - 0.018);
    back.castShadow = true;
    book.add(back);
    const spine = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.04, H + 0.06, D + 0.07)), coverColor);
    spine.position.x = -W / 2 - 0.02;
    book.add(spine);

    // 종이 뭉치
    const paper = this.track(new THREE.MeshStandardMaterial({ color: CREAM, roughness: 0.95 }));
    const edgeMat = this.track(new THREE.MeshStandardMaterial({ map: edge.tex, roughness: 1 }));
    const block = new THREE.Mesh(this.track(new THREE.BoxGeometry(W - 0.04, H - 0.04, D)), [edgeMat, paper, edgeMat, edgeMat, paper, paper]);
    block.castShadow = true;
    book.add(block);

    // 넘어가는 낱장들
    this.sheets = [];
    const sheetGeo = this.track(new THREE.PlaneGeometry(W - 0.06, H - 0.06, 12, 1));
    // 종이가 살짝 휘도록 정점을 구부린다
    const pa = sheetGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i);
      const t = (x + (W - 0.06) / 2) / (W - 0.06);
      pa.setZ(i, Math.sin(t * Math.PI) * 0.05);
    }
    sheetGeo.computeVertexNormals();
    const sheetMat = this.track(new THREE.MeshStandardMaterial({ color: '#fbf7ee', roughness: 0.95, side: THREE.DoubleSide }));
    for (let i = 0; i < 7; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(-W / 2 + 0.02, 0, D / 2 + 0.004 + i * 0.0015);
      const s = new THREE.Mesh(sheetGeo, sheetMat);
      s.position.x = (W - 0.06) / 2;
      pivot.add(s);
      book.add(pivot);
      this.sheets.push(pivot);
    }

    // 올해의 문장이 타이핑되는 페이지
    this.quoteCanvas = canvasTex(700, 1000, () => {});
    this.track(this.quoteCanvas.tex);
    this.quoteChars = -1;
    this.drawQuote(0, true);
    const qMat = this.track(new THREE.MeshStandardMaterial({ map: this.quoteCanvas.tex, roughness: 0.95 }));
    const qPlane = new THREE.Mesh(this.track(new THREE.PlaneGeometry(W - 0.08, H - 0.08)), qMat);
    qPlane.position.z = D / 2 + 0.002;
    book.add(qPlane);

    book.traverse((o) => o.isMesh && (o.castShadow = true));
    this.scene.add(book);
  }

  drawQuote(chars, cursor) {
    const { ctx, canvas } = this.quoteCanvas;
    const { quote } = this.data;
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#fbf7ee';
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 60, 0);
    g.addColorStop(0, 'rgba(0,0,0,.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 60, h);
    ctx.fillStyle = GREEN;
    ctx.font = `600 24px ${SANS}`;
    ctx.letterSpacing = '6px';
    ctx.fillText('QUOTE OF THE YEAR', 80, 120);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = 'rgba(31,95,63,.25)';
    ctx.font = `700 180px ${SERIF}`;
    ctx.fillText('“', 64, 290);

    ctx.font = `500 46px ${SERIF}`;
    const lines = wrapText(ctx, quote.text, w - 170);
    let left = chars;
    let y = 330;
    let cx = 85, cy = 330;
    ctx.fillStyle = '#2b2a26';
    for (const line of lines) {
      if (left <= 0) break;
      const part = line.slice(0, left);
      ctx.fillText(part, 85, y);
      cx = 85 + ctx.measureText(part).width;
      cy = y;
      left -= line.length;
      y += 72;
    }
    if (cursor) {
      ctx.fillStyle = GREEN;
      ctx.fillRect(cx + 6, cy - 40, 4, 50);
    }
    if (chars >= quote.text.length && quote.title) {
      ctx.fillStyle = '#7a705c';
      ctx.font = `400 30px ${SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(`— ${quote.title}${quote.page ? `, p.${quote.page}` : ''}`, w - 80, Math.min(h - 90, y + 60));
      ctx.textAlign = 'left';
    }
    this.quoteCanvas.tex.needsUpdate = true;
  }

  buildSpines() {
    const { touched, genreColor, genreRank } = this.data;
    this.spineGroup = new THREE.Group();
    this.scene.add(this.spineGroup);
    this.spines = [];
    const n = touched.length;
    const topGenre = genreRank[0]?.id;

    const dims = touched.map((b, i) => {
      const h = 1.45 + ((b.title.length * 37 + i * 13) % 10) / 22;
      const t = clamp(0.14 + b.totalPages / 1300, 0.16, 0.48);
      return { h, t };
    });
    const totalW = dims.reduce((s, d) => s + d.t + 0.03, 0);
    this.shelfW = totalW;
    let x = -totalW / 2;
    const R = Math.max(2.2, n * 0.26);
    const rnd = (s) => {
      const v = Math.sin(s * 9301 + 49297) * 233280;
      return v - Math.floor(v);
    };

    touched.forEach((b, i) => {
      const { h, t } = dims[i];
      const color = genreColor[b.genreId] || '#7a7a7a';
      const tex = canvasTex(128, 1024, (ctx, w, hh) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, w, hh);
        const sh = ctx.createLinearGradient(0, 0, w, 0);
        sh.addColorStop(0, 'rgba(0,0,0,.25)');
        sh.addColorStop(0.35, 'rgba(255,255,255,.12)');
        sh.addColorStop(1, 'rgba(0,0,0,.3)');
        ctx.fillStyle = sh;
        ctx.fillRect(0, 0, w, hh);
        ctx.fillStyle = GOLD;
        ctx.fillRect(0, 60, w, 6);
        ctx.fillRect(0, hh - 66, w, 6);
        ctx.save();
        ctx.translate(w / 2, hh / 2);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let size = 56;
        ctx.font = `700 ${size}px ${SANS}`;
        while (ctx.measureText(b.title).width > hh - 220 && size > 22) {
          size -= 2;
          ctx.font = `700 ${size}px ${SANS}`;
        }
        ctx.fillText(b.title, 0, -6);
        ctx.restore();
      });
      this.track(tex.tex);
      const base = this.track(new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
      const paper = this.track(new THREE.MeshStandardMaterial({ color: '#efe7d6', roughness: 1 }));
      const face = this.track(new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.5, emissive: new THREE.Color(color), emissiveIntensity: 0 }));
      const mesh = new THREE.Mesh(this.track(new THREE.BoxGeometry(t, h, 1.05)), [base, base, paper, paper, face, base]);
      mesh.castShadow = true;
      this.spineGroup.add(mesh);

      const shelf = [x + t / 2, h / 2 - 1, 0];
      x += t + 0.03;
      const a = (i / n) * Math.PI * 2;
      const ring = [Math.sin(a) * R, h / 2 - 1, Math.cos(a) * R];
      const far = () => {
        const th = rnd(i + 1) * Math.PI * 2;
        return [Math.cos(th) * 13, (rnd(i + 7) - 0.3) * 9, Math.sin(th) * 13 - 4];
      };
      const A = far();
      const B = [A[0] * -1, A[1] + 6, A[2]];
      const tumble = [rnd(i + 3) * 6, rnd(i + 5) * 6, rnd(i + 9) * 6];
      const st = (i / Math.max(1, n)) * 0.035;
      const frames = [
        { p: 0, pos: A, rot: tumble },
        { p: 0.27 + st, pos: A, rot: tumble },
        { p: 0.36 + st, pos: shelf, rot: [0, 0, 0] },
        { p: 0.455, pos: shelf, rot: [0, 0, 0] },
        { p: 0.51 + st * 0.6, pos: [shelf[0], shelf[1] - 9, shelf[2]], rot: [0, 0, 0] },
        { p: 0.6, pos: [ring[0], ring[1] - 9, ring[2]], rot: [0, a, 0] },
        { p: 0.68 + st, pos: ring, rot: [0, a, 0] },
        { p: 0.775, pos: ring, rot: [0, a, 0] },
        { p: 0.84 + st, pos: B, rot: [tumble[0], a + 3, tumble[2]] },
        { p: 1, pos: B, rot: [tumble[0], a + 3, tumble[2]] },
      ];
      this.spines.push({ mesh, frames, face, top: b.genreId === topGenre });
    });

    const plankScale = Math.max(1, totalW + 0.5);
    this.plank = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1, 0.08, 1.35)),
      this.track(new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.7 }))
    );
    this.plankW = plankScale;
    this.plank.receiveShadow = true;
    this.plank.castShadow = true;
    this.scene.add(this.plank);

    // 책장이 너무 넓으면 그룹 전체를 줄인다
    this.spineScale = Math.min(1, 7.5 / Math.max(totalW, 0.01));
  }

  buildBars() {
    const { monthly, topMonth } = this.data;
    this.barGroup = new THREE.Group();
    this.scene.add(this.barGroup);
    this.bars = [];
    const max = Math.max(1, ...monthly);
    const geo = this.track(new THREE.BoxGeometry(0.42, 1, 0.42));
    geo.translate(0, 0.5, 0);
    monthly.forEach((v, m) => {
      const isTop = m === topMonth;
      const mat = this.track(new THREE.MeshStandardMaterial({
        color: isTop ? '#3fbf7f' : '#2c7a53', roughness: 0.35, metalness: 0.15,
        emissive: new THREE.Color(isTop ? '#3fbf7f' : '#0d2a1c'), emissiveIntensity: isTop ? 0.6 : 0.3,
      }));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((m - 5.5) * 0.58, -1, 0);
      mesh.castShadow = true;
      this.barGroup.add(mesh);
      const label = this.makeLabel(`${m + 1}월`, isTop ? '#9ff0c3' : '#8fb5a0', 30);
      label.position.set(mesh.position.x, -1.3, 0.3);
      label.scale.set(0.5, 0.25, 1);
      this.barGroup.add(label);
      let value = null;
      if (isTop) {
        value = this.makeLabel(`${v.toLocaleString()}쪽`, '#ffffff', 34, true);
        value.scale.set(0.9, 0.38, 1);
        this.barGroup.add(value);
      }
      this.bars.push({ mesh, label, value, h: Math.max(0.04, (v / max) * 3.1), m, mat, isTop });
    });
  }

  makeLabel(text, color, size, pill) {
    const { tex } = canvasTex(256, 112, (ctx, w, h) => {
      if (pill) {
        ctx.fillStyle = 'rgba(31,95,63,.92)';
        ctx.beginPath();
        ctx.roundRect(8, 16, w - 16, h - 32, 40);
        ctx.fill();
      }
      ctx.fillStyle = color;
      ctx.font = `700 ${size * 1.6}px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 2);
    });
    const mat = this.track(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }), tex);
    return new THREE.Sprite(mat);
  }

  // ---------- 매 프레임 ----------
  setTarget(p, immediate = false) {
    this.target = clamp(p);
    if (immediate) this.p = this.target;
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 62 : w / h < 1.2 ? 52 : 42;
    this.camera.updateProjectionMatrix();
  }

  loop() {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    const time = this.clock.elapsedTime;
    // 스크롤을 부드럽게 따라가며 '영상'처럼 보간
    this.p += (this.target - this.p) * (1 - Math.pow(0.0015, dt));
    const p = this.p;
    this.onProgress?.(p);

    // 카메라 + 마우스 패럴랙스
    this.pointer.x += (this.pointer.tx - this.pointer.x) * 0.05;
    this.pointer.y += (this.pointer.ty - this.pointer.y) * 0.05;
    const cam = camAt(p);
    this.camera.position.set(cam.pos[0] + this.pointer.x * 0.35, cam.pos[1] - this.pointer.y * 0.22, cam.pos[2]);
    this.camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);

    // 파티클
    this.particles.rotation.y = time * 0.02 + p * 1.2;
    this.particles.rotation.x = Math.sin(time * 0.05) * 0.05;
    this.particles.material.size = 0.09 + es(p, 0.9, 1) * 0.08;
    this.particles.material.opacity = 0.45 + es(p, 0.9, 1) * 0.4;

    // 히어로 책
    const out = es(p, 0.27, 0.34);
    const back = es(p, 0.77, 0.83);
    const heroVis = p < 0.34 || p > 0.77;
    this.hero.visible = heroVis;
    const s = p < 0.5 ? 1 - out : back;
    this.hero.scale.setScalar(Math.max(0.001, s));
    const float = Math.sin(time * 1.2) * 0.05;
    this.hero.position.set(0, float * (1 - es(p, 0.8, 0.85)) + (p < 0.5 ? out * 2.5 : -(1 - back) * 2), 0);
    const spinEnd = es(p, 0.92, 1);
    this.hero.rotation.y = (1 - es(p, 0, 0.1)) * 0.55 + Math.sin(time * 0.6) * 0.04 * (1 - es(p, 0.08, 0.12)) + spinEnd * (Math.PI * 2 + 0.4);
    this.hero.rotation.x = (1 - es(p, 0, 0.1)) * -0.12 + spinEnd * -0.15;
    const close = es(p, 0.9, 0.96);
    const open = es(p, 0.105, 0.17) * (1 - close);
    this.coverPivot.rotation.y = -open * Math.PI * 0.985;
    this.sheets.forEach((sh, i) => {
      const f = es(p, 0.15 + i * 0.011, 0.215 + i * 0.011) * (1 - close);
      sh.rotation.y = -f * Math.PI * (0.975 - i * 0.004);
    });
    this.warm.intensity = es(p, 0.8, 0.86) * (1 - es(p, 0.9, 0.95)) * 6;

    // 타이핑되는 문장
    const len = this.data.quote.text.length;
    const chars = Math.floor(len * seg(p, 0.835, 0.885));
    const blink = Math.floor(time * 2.2) % 2 === 0 && chars < len;
    const key = chars * 2 + (blink ? 1 : 0);
    if (key !== this.quoteChars) {
      this.quoteChars = key;
      this.drawQuote(chars, blink);
    }

    // 책장 & 링
    this.spineGroup.scale.setScalar(this.spineScale);
    this.spineGroup.rotation.y = es(p, 0.6, 0.84) * Math.PI * 0.9;
    const glow = es(p, 0.69, 0.72) * (1 - es(p, 0.77, 0.8));
    this.spines.forEach(({ mesh, frames, face, top }) => {
      const f = framesAt(frames, p);
      mesh.position.set(...f.pos);
      mesh.rotation.set(...f.rot);
      if (top) {
        face.emissiveIntensity = glow * (0.35 + Math.sin(time * 4) * 0.15);
        mesh.position.y += glow * 0.25;
      }
      mesh.visible = p > 0.2 && p < 0.92;
    });
    const plankIn = es(p, 0.3, 0.36);
    const plankOut = es(p, 0.455, 0.5);
    this.plank.visible = plankIn > 0.001 && plankOut < 0.999;
    this.plank.scale.set(Math.max(0.001, plankIn * this.plankW * this.spineScale), 1, this.spineScale);
    this.plank.position.set(0, -1.04 * this.spineScale - plankOut * 9, 0);

    // 월별 막대
    this.bars.forEach(({ mesh, label, value, h, m, mat, isTop }) => {
      const grow = es(p, 0.49 + m * 0.006, 0.555 + m * 0.006) * (1 - es(p, 0.6, 0.65));
      mesh.visible = grow > 0.001;
      mesh.scale.y = Math.max(0.001, h * grow);
      label.material.opacity = grow;
      if (isTop) {
        mat.emissiveIntensity = 0.5 + Math.sin(time * 3) * 0.25;
        value.position.set(mesh.position.x, -1 + h * grow + 0.4, 0.2);
        value.material.opacity = es(p, 0.56, 0.58) * (1 - es(p, 0.6, 0.63));
      }
    });

    // 바닥
    this.floor.material.opacity = es(p, 0.3, 0.36) * (1 - es(p, 0.78, 0.82)) * 0.9;
    this.floor.rotation.z = time * 0.05;
    this.rim.intensity = 14 + Math.sin(time * 0.8) * 4 + es(p, 0.9, 1) * 20;

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointer);
    this.disposables.forEach((d) => d.dispose?.());
    this.renderer.dispose();
  }
}
