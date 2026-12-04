// ETH CVG cards: method comparison bars and half-pixel toy.

// 1. My method vs the usual 400 strongest (19 held-out flights, RaCo + LightGlue).
const METRICS = [
  { label: 'Failed poses, near-flat views', unit: '%', base: 8.0, mine: 6.2, fmt: v => v.toFixed(1) + ' %' },
  { label: 'Map size', unit: 'MB', base: 12.9, mine: 3.2, fmt: v => v.toFixed(1) + ' MB' },
  { label: 'Time per query (CPU)', unit: 'ms', base: 398, mine: 165, fmt: v => Math.round(v) + ' ms' },
];

const cmp = document.querySelector('#eth-mine .cmp');
if (cmp) {
  const rows = cmp.querySelector('.cmp-rows');
  rows.innerHTML = METRICS.map(m => `
    <div class="cmp-row">
      <span class="cmp-label">${m.label}</span>
      <span class="cmp-track"><span class="cmp-bar"></span></span>
      <span class="cmp-val"></span>
    </div>`).join('');
  const show = arm => {
    cmp.dataset.arm = arm;
    cmp.querySelectorAll('.cmp-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.arm === arm)));
    rows.querySelectorAll('.cmp-row').forEach((row, i) => {
      const m = METRICS[i], v = m[arm], max = Math.max(m.base, m.mine);
      row.querySelector('.cmp-bar').style.width = (100 * v / max) + '%';
      row.querySelector('.cmp-val').textContent = m.fmt(v);
    });
  };
  cmp.querySelectorAll('.cmp-btn').forEach(b => b.addEventListener('click', () => show(b.dataset.arm)));
  show('base');
}

// 2. Half-pixel offset: mean label shift on a view turned by 180 degrees.
const SHIFT = { 0: [0.56, 0.65], 1: [-0.06, -0.03] };
const hp = document.querySelector('#eth-depth .hp');
if (hp) {
  const svg = hp.querySelector('.hp-svg');
  const cap = hp.querySelector('.hp-cap');
  const P = 40, X0 = 40, Y0 = 15; // pixel size and grid origin in svg units
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
    el('rect', { x: X0 + i * P, y: Y0 + j * P, width: P, height: P, fill: (i + j) % 2 ? '#f6f6f9' : '#ececf1', stroke: '#d3d5dc', 'stroke-width': 1 });
  // true corner position: centre of pixel (1, 1)
  const cx = X0 + 1.5 * P, cy = Y0 + 1.5 * P;
  el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#1f2547', 'stroke-width': 2 });
  el('text', { x: cx - 6, y: cy - 12, 'font-size': 10, fill: '#1f2547', 'text-anchor': 'end' }).textContent = 'true point';
  const arrow = el('line', { x1: cx, y1: cy, x2: cx, y2: cy, stroke: '#3f9a94', 'stroke-width': 2 });
  const lab = el('circle', { cx, cy, r: 5, fill: '#3f9a94' });
  const lt = el('text', { 'font-size': 10, fill: '#3f9a94' });
  lt.textContent = 'label';
  const show = fix => {
    const [dx, dy] = SHIFT[fix];
    const x = cx + dx * P, y = cy + dy * P;
    arrow.setAttribute('x2', x); arrow.setAttribute('y2', y);
    lab.setAttribute('cx', x); lab.setAttribute('cy', y);
    lt.setAttribute('x', x + 8); lt.setAttribute('y', y + 14);
    hp.querySelectorAll('.hp-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fix === String(fix))));
    cap.textContent = fix
      ? `Fixed: mean offset (${dx}, ${dy}) px.`
      : `View rotated 180°: mean label offset (${dx}, ${dy}) px.`;
  };
  hp.querySelectorAll('.hp-btn').forEach(b => b.addEventListener('click', () => show(Number(b.dataset.fix))));
  show(0);
}

// Canvas helper: size to CSS width at device pixel ratio.
function fitCanvas(cv, h) {
  const w = cv.clientWidth || cv.parentElement.clientWidth;
  const r = window.devicePixelRatio || 1;
  cv.width = Math.round(w * r); cv.height = Math.round(h * r);
  cv.style.height = h + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0);
  return { ctx, w };
}
function gridLayout(n, w, cell = 11, gap = 2) {
  const cols = Math.max(10, Math.floor((w + gap) / (cell + gap)));
  return { cols, rows: Math.ceil(n / cols), cell, gap };
}

// 3. Waffle: every near-flat held-out view, strongest-100 vs my method.
const wf = document.querySelector('#eth-mine .wf');
if (wf) {
  const cv = wf.querySelector('.wf-canvas'), cap = wf.querySelector('.wf-cap');
  let data = null, arm = 'a';
  const draw = () => {
    if (!data) return;
    const n = data.a.length;
    const L = gridLayout(n, cv.parentElement.clientWidth);
    const { ctx } = fitCanvas(cv, L.rows * (L.cell + L.gap));
    let saved = 0, lost = 0;
    for (let i = 0; i < n; i++) {
      const fa = data.a[i] === '1', fb = data.b[i] === '1';
      const x = (i % L.cols) * (L.cell + L.gap), y = Math.floor(i / L.cols) * (L.cell + L.gap);
      const fail = arm === 'a' ? fa : fb;
      if (fa && !fb) saved++;
      if (fb && !fa) lost++;
      ctx.fillStyle = fail ? '#e2554f' : '#e4e4ea';
      ctx.fillRect(x, y, L.cell, L.cell);
      if (arm === 'b' && fa && !fb) {
        ctx.fillStyle = '#fff'; ctx.fillRect(x, y, L.cell, L.cell);
        ctx.strokeStyle = '#3f9a94'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, L.cell - 2, L.cell - 2);
      }
    }
    const fails = [...(arm === 'a' ? data.a : data.b)].filter(c => c === '1').length;
    const pct = (100 * fails / n).toFixed(1);
    cap.textContent = arm === 'a'
      ? `${fails} of ${n} failed (${pct}%).`
      : `${fails} of ${n} failed (${pct}%). Green outline: ${saved} fixed. ${lost} new failures.`;
    wf.querySelectorAll('.wf-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.arm === arm)));
  };
  wf.querySelectorAll('.wf-btn').forEach(b => b.addEventListener('click', () => { arm = b.dataset.arm; draw(); }));
  fetch('eth/flat_views.json').then(r => r.json()).then(d => { data = d; draw(); });
  window.addEventListener('resize', draw);
}
