import '../styles/jacket.css';

// Paper, ink, accent. Keep the same binding in every view, including after a reload.
const bindings = {
  sea: ['#f4ecd9', '#183f51', '#d5724a'],
  city: ['#b44d35', '#fff1cf', '#f5bd75'],
  orbit: ['#182946', '#f9eacb', '#eabb75'],
  garden: ['#19463c', '#f9eed6', '#dcbd76'],
  sun: ['#eed7b6', '#693321', '#cc592c'],
  steps: ['#ecd98c', '#382f29', '#be583c'],
  market: ['#405a72', '#f9f0dd', '#efb079'],
};
const samples = {
  'b-1': 'garden', 'b-2': 'sun', 'b-3': 'orbit', 'b-4': 'steps',
  'b-5': 'market', 'b-6': 'city', 'b-7': 'sea',
};

function binding(book) {
  const keys = Object.keys(bindings);
  let seed = 0;
  for (const ch of String(book.id)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const design = Object.hasOwn(samples, book.id) ? samples[book.id] : keys[seed % keys.length];
  const [paper, ink, accent] = bindings[design];
  return { design, style: { '--paper': paper, '--print': ink, '--accent': accent } };
}

function Print({ design }) {
  const lines = Array.from({ length: 12 }, (_, i) => i);
  switch (design) {
    case 'sea':
      return <>
        <circle cx="175" cy="70" r="38" fill="var(--accent)" />
        <path fill="#97bfc0" d="M0 38Q58 52 92 93L180 120H0Z" />
        <path fill="#568a96" d="M300 69L247 77L223 89L152 100L84 122H300Z" />
        <path fill="#305d6d" d="M0 62L46 74L81 96L139 111H0Z" />
        <path fill="#508995" d="M0 106H300V240H0Z" />
        <path fill="#256174" d="M0 123Q84 108 160 133T300 123V240H0Z" />
        <path fill="#123f56" d="M0 168Q90 196 184 156T300 147V240H0Z" />
        {lines.map(i => <path key={i} stroke="#fae9bc" opacity=".8" strokeWidth="1.6"
          d={`M${147 + (i*17)%21} ${109+i*4}h${54-i*3}`}/>)}
        {lines.map(i => <path key={i} stroke="#fdf7df" fill="none" opacity=".42"
          d={`M0 ${138+i*9}q80 ${-18+i*5} 158 1t160 -6`}/>)}
        <path fill="#fff9df" d="M91 149h-31l31-51zm4-37 16 37H95zm-39 41h60l-10 8H67Z" />
        <path d="M192 15q6-3 11 3 3-7 12-7M216 25q4-3 10 1 2-6 8-6" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </>;
    case 'city':
      return <>
        <circle cx="188" cy="66" r="33" fill="var(--accent)" />
        <path fill="#883c2b" d="M0 62h53V39h33v65h81V78h53V45h80v195H0Z" />
        <path fill="#e69966" d="M0 88h65v35h53V92h54v39h54v-31h74v140H0Z"/>
        {[0, 1, 2, 3].map(i => <path key={i} transform={`translate(${i*80-10} 0)`}
          fill="#572e2b" d="M0 240v-65a40 40 0 0 1 80 0v65H64v-64a24 24 0 0 0-48 0v64Z"/>)}
        <path fill="#f3cf98" d="M0 0h300v240h-54V115a96 96 0 0 0-192 0v125H0Z"/>
        <path fill="var(--paper)" d="M0 0h300v240h-38V118a112 112 0 0 0-224 0v122H0Z"/>
      </>;
    case 'orbit':
      return <>
        {lines.map(i => <circle key={i} cx={20+(i*89)%264} cy={5+(i*59)%230} r={i%3+0.6} fill="currentColor"/>)}
        <circle cx="151" cy="123" r="68" fill="#556893" />
        <path fill="var(--accent)" d="M130 58a68 68 0 1 0 65 117Q110 154 130 58" />
        <g transform="rotate(-32 150 123)" stroke="currentColor" fill="none">
          {lines.map(i => <ellipse key={i} cx="150" cy="123" rx={106+i*4} ry={15+i*4} opacity={1-i*.062}/>)}
        </g>
        <circle cx="237" cy="40" r="13" fill="var(--accent)"/>
      </>;
    case 'garden':
      return <>
        <circle cx="150" cy="108" r="88" fill="#417164" stroke="var(--accent)" strokeWidth="2" />
        <circle cx="150" cy="108" r="74" fill="#153f37" stroke="var(--accent)"/>
        <g stroke="var(--accent)" strokeWidth="3">
          {lines.map(i => <path key={i} d="M150 40v10" transform={`rotate(${i*30} 150 108)`}/>)}
          <path d="M115 86l35 22 27-41" fill="none"/>
        </g>
        {[0, 1].map(side => <g key={side} transform={side ? 'translate(300) scale(-1 1)' : ''}>
          {lines.map(i => <path key={i} fill={['#82a080','#2d6754','#0c332d'][i%3]}
            d="M0 0Q-60-68-9-120Q33-59 0 0" transform={`translate(${i*14} ${136+i*11}) rotate(${i%2? -34 : 26})`}/>)}
        </g>)}
      </>;
    case 'sun':
      return <>
        <circle cx="150" cy="105" r="90" fill="var(--accent)"/>
        <path fill="#fff4dc" d="M0 122h300v118H0Z"/>
        {lines.map(i => <path key={i} d={`M0 ${126+i*10}h300`} stroke="#b55c42" strokeWidth={i*.5+1}/>)}
        <path fill="#67392c" d="M75 109h136a68 68 0 0 1-136 0M60 181h170l-25 7H85Z"/>
        <circle cx="213" cy="133" r="19" fill="none" stroke="#67392c" strokeWidth="9"/>
      </>;
    case 'steps':
      return <>
        <circle fill="var(--accent)" cx="99" cy="74" r="47" />
        <path fill="#35594b" d="M0 220h40v-30h40v-30h40v-30h40v-30h40V70h40V40h60v200H0Z"/>
        {lines.slice(0,7).map(i => <path key={i} fill="#578070" d={`M${40*i} ${220-30*i}l40 24v-24Z`}/>)}
      </>;
    default:
      return <>
        {lines.map(i => <path key={i} stroke="#9cb1bb" strokeWidth="1" opacity=".65" d={`M0 ${i*20}h300M${i*25} 0v240`}/>)}
        {lines.map(i => <path key={i} fill={i%2===0?'var(--accent)':'currentColor'}
          d={`M${i*26} 240v-${45+i*13+(i%3)*15}h19V240Z`}/>)}
        <path fill="none" stroke="#fff5e1" strokeWidth="3" d="M0 142l77-67 68 15 77-70 78-10"/>
      </>;
  }
}

export function Jacket({ book, compact = false }) {
  const { design, style } = binding(book);
  // 직접 올린 표지 사진이 있으면 그림 대신 사진을 쓴다
  if (book.cover) {
    return (
      <span className={`cover cover-photo ${compact ? 'cover-compact' : ''}`} style={style}>
        <img src={book.cover} alt="" draggable="false" />
      </span>
    );
  }
  return (
    <span className={`cover ${compact ? 'cover-compact' : ''}`} style={style}>
      <svg className="jacket-print" viewBox="0 0 300 240" aria-hidden="true">
        <Print design={design} />
      </svg>
      <span className="cover-title" style={{ fontSize: book.title.length > 14 ? '7cqw' : undefined }}>{book.title}</span>
      {!compact && <span className="cover-author">{book.author}</span>}
    </span>
  );
}

// Six faces rotate as a single object. The page block grows with the page count.
export function Hardcover({ book }) {
  const { style } = binding(book);
  const thickness = Math.min(23, 10 + book.totalPages / 40);
  return (
    <span className="hardcover" aria-hidden="true" style={{ ...style, '--depth': `${thickness}em` }}>
      <span className="binding-front"><Jacket book={book} /></span>
      <span className="binding-back" />
      <span className="binding-spine"><b>{book.title}</b><i>✦</i></span>
      <span className="leaves leaves-edge" />
      <span className="leaves leaves-top" />
      <span className="leaves leaves-bottom" />
    </span>
  );
}
