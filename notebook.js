// Research notebook: a window with a sidebar of pages (how I work, the benchmark,
// hypotheses, pitfalls, open ideas). Each page may draw a small visual when shown.

const STATUS = {
  method: ['how I work', 'st--method'],
  bench: ['benchmark', 'st--method'],
  confirmed: ['confirmed', 'st--ok'],
  false: ['did not hold', 'st--dead'],
  killed: ['killed', 'st--dead'],
  null: ['no effect', 'st--dead'],
  pitfall: ['pitfall caught', 'st--pit'],
  open: ['open', 'st--open'],
};

const chip = s => `<span class="st ${STATUS[s][1]}">${STATUS[s][0]}</span>`;
const block = (label, html) => `<div class="nbp-block"><h4>${label}</h4>${html}</div>`;
const NS = 'http://www.w3.org/2000/svg';

function fitCanvas(cv, h) {
  const w = cv.parentElement.clientWidth, r = window.devicePixelRatio || 1;
  cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.height = h + 'px';
  const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0);
  return { ctx, w };
}

const PAGES = [
  // ---------- start here
  {
    id: 'how', group: 'Start here', title: 'How I work', status: 'method',
    html: () => `
      <p class="nbp-lede">Before a test runs, I write down what I expect and which result kills the idea. Then a quick test on tuning data, and one run on held-out data.</p>
      <ol class="loop"></ol>
      ${block('Rules I keep', `<ul class="nbp-list">
        <li>Compare per flight, not per frame. Frames of one flight fail together.</li>
        <li>Test a metric on a case with a known answer before using it.</li>
        <li>Write up failed tests with their numbers.</li>
      </ul>`)}
      <p class="nbp-note">In one week I tested 22 variants of one idea against a threshold set in advance. None passed.</p>`,
    render(root) {
      const steps = [
        ['Question', ''],
        ['Prediction', 'and what would kill it'],
        ['Quick test', 'tuning flights'],
        ['One final run', 'held-out flights'],
        ['Decide', 'continue, change or drop'],
        ['Write it down', ''],
      ];
      root.querySelector('.loop').innerHTML = steps.map(([t, s], i) =>
        `<li><span class="loop-n">${i + 1}</span><b>${t}</b><small>${s}</small></li>`).join('');
    },
  },
  {
    id: 'bench', group: 'Start here', title: 'The benchmark', status: 'bench',
    html: () => `
      <p class="nbp-lede">A benchmark for drone localisation without GPS, built on TartanAir: <b>31 flights</b> in three simulated environments (old town, hospital, factory), <b>18,571 views</b>.</p>
      <svg class="bn-svg" viewBox="0 0 520 170" aria-label="Diagram: a map of keyframes along the flight, a query view, and its estimated pose compared to the true pose"></svg>
      ${block('Per view', `<ol class="nbp-steps">
        <li>Detect keypoints.</li>
        <li>Match them to a map of keyframes with known 3D points.</li>
        <li>Estimate the camera pose (PnP + RANSAC).</li>
        <li>Failure: no pose, or off by more than <b>25 cm</b> or <b>2°</b>.</li>
      </ol>`)}
      ${block('Flatness label', `
        <p>Share of the scene's points on one plane.</p>
        <div class="bn-views">
          <figure><img src="eth/view_ordinary.jpg" width="160" height="120" alt="Old town street with trees and façades"><figcaption>ordinary · 29% on one plane</figcaption></figure>
          <figure><img src="eth/view_flat.jpg" width="160" height="120" alt="Tiled hospital floor filling the view"><figcaption>near-flat · 100% on one plane</figcaption></figure>
        </div>
        <div class="bn-bins"></div>`)}
      <p class="nbp-note">Near-flat views are 10% of the data but fail about 20 times as often (16.3% vs 0.7% with the 100 strongest points), so I report them separately. 12 flights for tuning, 19 held out.</p>`,
    render(root) {
      const svg = root.querySelector('.bn-svg');
      const cam = (x, y, a, fill, stroke) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0 L-16 -10 L-16 10 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/></g>`;
      let g = '<path d="M20 130 C 120 60, 220 150, 330 90 S 470 60, 505 70" fill="none" stroke="#d3d5dc" stroke-width="2" stroke-dasharray="5 4"/>';
      [[40, 118], [95, 92], [150, 100], [205, 118], [260, 112]].forEach(([x, y]) => { g += cam(x, y, -20, '#e4e4ea', '#9a9aa5'); });
      g += '<text x="110" y="155" font-size="11" fill="#74747f">map: keyframes with known 3D points</text>';
      for (let i = 0; i < 26; i++) { const x = 60 + (i * 37) % 230, y = 22 + (i * 23) % 44; g += `<circle cx="${x}" cy="${y}" r="2.2" fill="#3f9a94" opacity=".7"/>`; }
      g += '<text x="62" y="16" font-size="10" fill="#3f9a94">3D points</text>';
      g += cam(400, 84, -10, '#fff', '#1f2547') + cam(414, 97, -4, '#e2554f', '#e2554f');
      g += '<text x="372" y="62" font-size="11" fill="#1f2547">true pose</text><text x="424" y="122" font-size="11" fill="#e2554f">estimate</text>';
      g += '<text x="356" y="150" font-size="11" fill="#55555f">fail if &gt; 25 cm or &gt; 2° apart</text>';
      svg.innerHTML = g;
      const bins = [['ordinary', 12474, '#d3d5dc'], ['in between', 4284, '#a9c9c6'], ['near-flat', 1813, '#3f9a94']];
      const n = bins.reduce((a, b) => a + b[1], 0);
      root.querySelector('.bn-bins').innerHTML = '<div class="bn-stack">' + bins.map(([l, v, c]) =>
        `<span style="flex:${v};background:${c}" title="${l}: ${v.toLocaleString('en')}"></span>`).join('') + '</div><div class="bn-legend">' +
        bins.map(([l, v, c]) => `<span><i style="background:${c}"></i>${l} ${(100 * v / n).toFixed(1)}%</span>`).join('') + '</div>';
    },
  },

  // ---------- hypotheses
  {
    id: 'depth', group: 'Hypotheses', title: 'Depth labels improve RaCo', status: 'confirmed',
    html: () => `
      ${block('Hypothesis', '<p>Training RaCo on real photo pairs with depth-checked matches, instead of synthetic warps, gives better poses.</p>')}
      ${block('Pass rule (set before the runs)', '<p>Beat the released weights and a control trained the old way, 95% interval above zero. Valid only if keypoint offset &lt; 0.15 px and rotated repeatability drops ≤ 3 points.</p>')}
      ${block('Result: pose AUC@10° gain, 95% intervals', '<div class="ci"></div>')}
      ${block('What I learned', '<p>The first version had a half-pixel bug (two pixel-centre conventions), visible only on rotated views. A variant trained without rotations had the same pose gain but lost 9 points of rotated repeatability.</p>')}`,
    render(root) {
      const rows = [['vs released weights', 2.14, 1.26, 3.06], ['vs control (old labels)', 1.24, 0.36, 2.11], ['unseen test pairs', 1.49, 0.77, 2.22]];
      const X = v => 30 + v / 3.5 * 300;
      let g = `<line x1="${X(0)}" y1="6" x2="${X(0)}" y2="${rows.length * 30 + 4}" stroke="#74747f" stroke-dasharray="3 3"/>`;
      rows.forEach(([l, m, lo, hi], i) => {
        const y = 20 + i * 30;
        g += `<text x="${X(hi) + 10}" y="${y + 4}" font-size="11" fill="#55555f">${l}: +${m.toFixed(2)}</text>` +
          `<line x1="${X(lo)}" y1="${y}" x2="${X(hi)}" y2="${y}" stroke="#3f9a94" stroke-width="3" stroke-linecap="round"/>` +
          `<circle cx="${X(m)}" cy="${y}" r="5" fill="#1f2547"/>`;
      });
      g += `<text x="${X(0) - 4}" y="${rows.length * 30 + 18}" font-size="10" fill="#74747f">0</text>`;
      root.querySelector('.ci').innerHTML = `<svg viewBox="0 0 520 ${rows.length * 30 + 24}" class="ci-svg">${g}</svg>`;
    },
  },
  {
    id: 'ellipse', group: 'Hypotheses', title: 'Predicted uncertainty is calibrated', status: 'false',
    html: () => `
      ${block('Hypothesis', '<p>The 95% uncertainty ellipse a detector predicts contains the true point 95% of the time.</p>')}
      ${block('How I tested it', '<p>Measured coverage at 90, 95 and 99%, split by viewpoint vs lighting change and by point strength.</p>')}
      ${block('Result', '<div class="pr"></div>')}
      ${block('What I learned', '<p>The gap is about 20 points at every level and in every group. That points to a mixture, not overconfidence: about 1 in 5 matches are wrong or re-detected elsewhere and fall outside any ellipse. Wider ellipses do not fix that. I changed project direction after this.</p>')}`,
    render(root) {
      root.querySelector('.pr').innerHTML = [[90, 67.8], [95, 72.3], [99, 79.2]].map(([p, r]) => `
        <div class="pr-row"><span>promise ${p}%</span>
          <span class="pr-track"><span class="pr-real" style="width:${r}%"></span><span class="pr-promise" style="left:${p}%"></span><span class="pr-txt">real ${r}%</span></span></div>`).join('') +
        '<p class="nbp-cap">Bar: measured coverage. Tick: promised.</p>';
    },
  },
  {
    id: 'transfer', group: 'Hypotheses', title: 'MegaDepth gains transfer to drones', status: 'killed',
    html: () => `
      ${block('Hypothesis', '<p>Retraining the detector scores on MegaDepth pairs (20 buckets by overlap and angle) makes points more repeatable, and this carries over to drone flights.</p>')}
      ${block('How I tested it', '<p>Held-out MegaDepth pairs, then a pre-registered transfer test on 6 drone scenes.</p>')}
      ${block('Result', '<div class="tr"><div class="tr-bars"></div><div class="tr-scenes"></div></div>')}
      ${block('What I learned', '<p>Gains on the training domain did not transfer. Also: a ranking retrain got worse because a 3 px label marked about half of all keypoints as positive.</p>')}`,
    render(root) {
      root.querySelector('.tr-bars').innerHTML = [['original scores', 14.9, ''], ['retrained', 25.2, ' tr-row--new']].map(([l, v, c]) => `
        <div class="tr-row${c}"><span>${l}</span><span class="tr-track"><span class="tr-fill" style="width:${v / 30 * 100}%"></span></span><b>${v}%</b></div>`).join('') +
        '<p class="nbp-cap">MegaDepth repeatability, better in all 20 buckets</p>';
      root.querySelector('.tr-scenes').innerHTML = '<div class="tr-dots">' +
        [1, 1, 0, 0, 0, 0].map(w => `<span class="tr-dot${w ? ' is-win' : ''}"></span>`).join('') + '</div><span>drone scenes<br>helped: 2 of 6</span>';
    },
  },
  {
    id: 'ahead', group: 'Hypotheses', title: 'Motion-aware keypoint selection', status: 'killed',
    html: () => `
      ${block('Hypothesis', '<p>If the camera motion is roughly known, keeping the keypoints most informative about that motion beats keeping the highest-scoring ones.</p>')}
      ${block('How I tested it', '<p>10 TUM RGB-D sequences and 6 TartanAir flights, against detector scores and a placebo using a random motion.</p>')}
      ${block('Result', '<div class="ah"></div>')}
      ${block('What I learned', '<p>It only helps for small motions. I also looked at these results before writing predictions, so they do not count as a test. Since then I write predictions first.</p>')}`,
    render(root) {
      root.querySelector('.ah').innerHTML = `
        <div class="ah-col"><b>small motion</b><p>ties scores (median 0.1-0.3°), beats placebo by ~1°</p></div>
        <div class="ah-col"><b>large motion</b><div class="ah-dots">${'<i></i>'.repeat(10)}</div><p>loses to scores in 10 of 10 TUM sequences</p></div>`;
    },
  },
  {
    id: 'finetune', group: 'Hypotheses', title: 'A short fine-tune is enough', status: 'null',
    html: () => `
      ${block('Hypothesis', '<p>A short fine-tune with a depth-consistency loss improves the detector, no full retrain needed.</p>')}
      ${block('Result', '<div class="ft"><div class="tr-row"><span>before</span><span class="tr-track"><span class="tr-fill" style="width:57.6%"></span></span><b>57.6</b></div><div class="tr-row tr-row--new"><span>after fine-tune</span><span class="tr-track"><span class="tr-fill" style="width:57.4%"></span></span><b>57.4</b></div><p class="nbp-cap">HPatches</p></div>')}
      ${block('What I learned', '<p>No effect. Full retraining with depth labels did work (previous pages).</p>')}`,
  },

  // ---------- pitfalls
  {
    id: 'ruler', group: 'Pitfalls', title: 'A broken position metric', status: 'pitfall',
    html: () => `
      <p class="nbp-lede">My first position error compared translation vectors in camera coordinates. These include rotation, so a small rotation error times the distance to the world origin showed up as metres of position error (about 25 m in one environment).</p>
      <svg class="ru-svg" viewBox="0 0 520 120" aria-hidden="true"></svg>
      <label class="nbp-slider">Rotation error <input type="range" class="ru-rot" min="0" max="2" step="0.1" value="2"><span class="ru-rv"></span></label>
      <label class="nbp-slider">Distance to world origin <input type="range" class="ru-d" min="0" max="1000" step="10" value="700"><span class="ru-dv"></span></label>
      <p class="nbp-cap ru-cap" aria-live="polite"></p>
      ${block('Fix', '<p>Distance between camera centres. All earlier runs archived and rerun.</p>')}`,
    render(root) {
      const rot = root.querySelector('.ru-rot'), dist = root.querySelector('.ru-d'), svg = root.querySelector('.ru-svg');
      const draw = () => {
        const th = Number(rot.value) * Math.PI / 180, d = Number(dist.value);
        const wrong = 2 * d * Math.sin(th / 2);
        root.querySelector('.ru-rv').textContent = `${Number(rot.value).toFixed(1)}°`;
        root.querySelector('.ru-dv').textContent = `${d} m`;
        const W = Math.min(440, wrong / 40 * 440);
        svg.innerHTML = `
          <text x="10" y="28" font-size="12" fill="#55555f">real position error</text>
          <rect x="160" y="16" width="2" height="16" fill="#3f9a94"/><text x="170" y="29" font-size="12" font-weight="600" fill="#3f9a94">0 cm</text>
          <text x="10" y="78" font-size="12" fill="#55555f">old measure said</text>
          <rect x="160" y="64" width="${Math.max(2, W * 0.75)}" height="18" rx="4" fill="#e2554f"/>
          <text x="${170 + Math.max(2, W * 0.75)}" y="78" font-size="12" font-weight="600" fill="#e2554f">${wrong.toFixed(1)} m</text>`;
        root.querySelector('.ru-cap').textContent = 'Camera in the right place, rotation slightly off.';
      };
      rot.addEventListener('input', draw); dist.addEventListener('input', draw); draw();
    },
  },
  {
    id: 'device', group: 'Pitfalls', title: 'GPU and CPU disagree', status: 'pitfall',
    html: () => `
      <p class="nbp-lede">LightGlue gives slightly different matches on GPU and CPU. On 393 near-flat views, 12-13 flip between success and failure.</p>
      <canvas class="dv-canvas" aria-hidden="true"></canvas>
      <p class="nbp-cap"><span class="sw sw--flip"></span>flips between GPU and CPU · 13 of 393 views (positions illustrative)</p>
      ${block('What I learned', '<p>Reruns on the same node type are identical (0 of 10,298 rows differ), but small method changes flip 11-20 near-flat views, so that is the noise floor. I only compare runs from the same device.</p>')}`,
    render(root) {
      const cv = root.querySelector('.dv-canvas'), N = 393;
      const FLIP = new Set([17, 58, 71, 102, 139, 166, 201, 238, 259, 297, 318, 352, 377]);
      const w = cv.parentElement.clientWidth;
      const cell = 10, gap = 2, cols = Math.max(10, Math.floor((w + gap) / (cell + gap))), rows = Math.ceil(N / cols);
      const f = fitCanvas(cv, rows * (cell + gap));
      for (let i = 0; i < N; i++) {
        f.ctx.fillStyle = FLIP.has(i) ? '#e8a33d' : '#e4e4ea';
        f.ctx.fillRect((i % cols) * (cell + gap), Math.floor(i / cols) * (cell + gap), cell, cell);
      }
    },
  },
  {
    id: 'cycle', group: 'Pitfalls', title: 'Forward-backward error hides bias', status: 'pitfall',
    html: () => `
      <p class="nbp-lede">A forward-backward check (image 1 → 2 → 1) reads zero when a match is off by the same amount both ways. Distance to the epipolar line does not cancel, so we used that instead.</p>
      <svg class="cy-svg" viewBox="0 0 300 130" aria-hidden="true"></svg>
      <label class="nbp-slider">Match error <input type="range" class="cy-range" min="0" max="8" step="1" value="5"></label>
      <p class="nbp-cap cy-cap" aria-live="polite"></p>`,
    render(root) {
      const svg = root.querySelector('.cy-svg'), range = root.querySelector('.cy-range'), cap = root.querySelector('.cy-cap');
      const S = 5;
      const draw = () => {
        const d = Number(range.value);
        const lx = 110, ly = -80, len = Math.hypot(lx, ly), nx = -ly / len, ny = lx / len;
        const tx = 230, ty = 65, mx = tx + nx * d * S, my = ty + ny * d * S;
        svg.innerHTML = `
          <defs><marker id="cyA" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#74747f"/></marker></defs>
          <rect x="8" y="10" width="128" height="110" rx="6" fill="#f6f6f9" stroke="#d3d5dc"/>
          <rect x="164" y="10" width="128" height="110" rx="6" fill="#f6f6f9" stroke="#d3d5dc"/>
          <text x="14" y="24" font-size="10" fill="#74747f">image 1</text><text x="170" y="24" font-size="10" fill="#74747f">image 2</text>
          <line x1="175" y1="105" x2="285" y2="25" stroke="#1f2547" stroke-dasharray="4 3" stroke-width="1.2"/>
          <text x="226" y="114" font-size="9" fill="#1f2547">epipolar line</text>
          <path d="M72 62 Q 150 ${my - 40} ${mx - 5} ${my - 3}" fill="none" stroke="#74747f" stroke-width="1.2" marker-end="url(#cyA)"/>
          <path d="M${mx - 4} ${my + 5} Q 150 ${my + 45} 76 70" fill="none" stroke="#74747f" stroke-width="1.2" marker-end="url(#cyA)"/>
          <circle cx="72" cy="66" r="5" fill="#1f2547"/><text x="20" y="106" font-size="9.5" fill="#1f2547">start = end of round trip</text>
          <circle cx="${tx}" cy="${ty}" r="5" fill="none" stroke="#1f2547" stroke-width="1.6"/>
          ${d ? `<line x1="${tx}" y1="${ty}" x2="${mx}" y2="${my}" stroke="#e2554f" stroke-width="1.6"/>` : ''}
          <circle cx="${mx}" cy="${my}" r="4.5" fill="#e2554f"/>`;
        cap.innerHTML = `Forward-backward: <b>0 px</b>. Epipolar distance: <b>${d} px</b>.`;
      };
      range.addEventListener('input', draw); draw();
    },
  },
  {
    id: 'unit', group: 'Pitfalls', title: 'Overlapping error bars', status: 'pitfall',
    html: () => `
      <p class="nbp-lede">Two methods, six flights. The error bars overlap, but B is better on every flight. A paired comparison shows it.</p>
      <svg class="un-svg" viewBox="0 0 520 190" aria-hidden="true"></svg>
      <p class="nbp-cap">Toy numbers.</p>
      ${block('What I learned', '<p>Pair by flight and put the interval on the difference.</p>')}`,
    render(root) {
      const A = [3.1, 1.2, 4.0, 0.8, 2.6, 1.9], B = [2.4, 0.9, 3.2, 0.5, 1.9, 1.3];
      const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
      const sd = v => { const m = mean(v); return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); };
      const Y = v => 170 - v / 4.5 * 150;
      let g = '<text x="20" y="14" font-size="11" fill="#55555f">averages ± spread</text><text x="290" y="14" font-size="11" fill="#55555f">same flights, paired</text>';
      [[A, 70, '#9a9aa5', 'A'], [B, 150, '#3f9a94', 'B']].forEach(([v, x, c, l]) => {
        const m = mean(v), s = sd(v);
        g += `<rect x="${x - 22}" y="${Y(m)}" width="44" height="${170 - Y(m)}" rx="4" fill="${c}" opacity=".35"/>` +
          `<line x1="${x}" y1="${Y(m + s)}" x2="${x}" y2="${Y(Math.max(0, m - s))}" stroke="${c}" stroke-width="2"/>` +
          `<line x1="${x - 8}" y1="${Y(m + s)}" x2="${x + 8}" y2="${Y(m + s)}" stroke="${c}" stroke-width="2"/>` +
          `<text x="${x - 4}" y="186" font-size="12" fill="#1f2547">${l}</text>`;
      });
      A.forEach((a, i) => {
        g += `<line x1="320" y1="${Y(a)}" x2="460" y2="${Y(B[i])}" stroke="#3f9a94" stroke-width="1.6"/>` +
          `<circle cx="320" cy="${Y(a)}" r="4" fill="#9a9aa5"/><circle cx="460" cy="${Y(B[i])}" r="4" fill="#3f9a94"/>`;
      });
      g += '<text x="316" y="186" font-size="12" fill="#1f2547">A</text><text x="456" y="186" font-size="12" fill="#1f2547">B</text>';
      g += '<text x="350" y="40" font-size="11" fill="#3f9a94">B lower on 6 of 6</text>';
      root.querySelector('.un-svg').innerHTML = g;
    },
  },

  // ---------- open ideas
  {
    id: 'open', group: 'Open ideas', title: 'Open ideas', status: 'open',
    html: () => `
      <p class="nbp-lede">Not tested, or parked.</p>
      <ul class="nbp-list">
        <li><b>Do learned keypoint covariances help pose estimation?</b> An old question, worth revisiting now that uncertainty is learned from real errors.</li>
        <li><b>Two-frame detector.</b> Seeing the previous frame might make detections more stable.</li>
        <li><b>Ignore moving objects.</b> Points on cars and people hurt the pose.</li>
        <li><b>Train on motion blur.</b> Under blur RaCo snaps to strong edges; blur-trained, it might fire on streak ends instead.</li>
      </ul>`,
  },
];

const dlg = document.getElementById('nbw');
const launch = document.querySelector('.nbw-launch');
if (dlg && launch) {
  const nav = dlg.querySelector('.nbw-nav'), page = dlg.querySelector('.nbw-page');
  // teaser in the closed window
  launch.querySelector('.nbw-teaser').innerHTML = PAGES.filter(p => p.group !== 'Start here').slice(0, 7)
    .map(p => `<span class="nbw-t-row">${chip(p.status)}<span>${p.title}</span></span>`).join('');
  // sidebar
  let html = '', last = '';
  PAGES.forEach((p, i) => {
    if (p.group !== last) { html += `<span class="nbw-group">${p.group}</span>`; last = p.group; }
    html += `<button type="button" class="nbw-link" data-i="${i}"><span class="dot ${STATUS[p.status][1]}"></span>${p.title}</button>`;
  });
  nav.innerHTML = html;
  let seq = 0;
  const show = i => {
    const p = PAGES[i];
    page.innerHTML = `<header class="nbp-head">${chip(p.status)}<h3>${p.title}</h3></header>${p.html()}
      <footer class="nbp-foot">
        ${i > 0 ? `<button type="button" class="nbp-go" data-i="${i - 1}">← ${PAGES[i - 1].title}</button>` : '<span></span>'}
        ${i < PAGES.length - 1 ? `<button type="button" class="nbp-go" data-i="${i + 1}">${PAGES[i + 1].title} →</button>` : ''}
      </footer>`;
    nav.querySelectorAll('.nbw-link').forEach(b => b.setAttribute('aria-current', String(Number(b.dataset.i) === i)));
    page.scrollTop = 0;
    const cur = nav.querySelector('[aria-current="true"]');
    if (cur && dlg.open) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const token = ++seq;
    if (p.render) requestAnimationFrame(() => { if (token === seq) p.render(page); });
    page.querySelectorAll('.nbp-go').forEach(b => b.addEventListener('click', () => show(Number(b.dataset.i))));
  };
  nav.addEventListener('click', e => { const b = e.target.closest('.nbw-link'); if (b) show(Number(b.dataset.i)); });
  launch.addEventListener('click', () => { dlg.showModal(); show(0); });
  dlg.querySelector('.nbw-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}
