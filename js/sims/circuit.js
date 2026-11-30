/** Simulasi Rangkaian Listrik DC: papan rangkaian bergrid dengan snapping, solver MNA, sekring, amperemeter, voltmeter, dan 3 misi. */
import { h, svg } from '../core/ui.js';
import { settleFuses, lampBrightness } from '../physics/circuit.js';
import {
  COLS, ROWS, DIRS, DEF, PRESET, PRESET_PADAM, PRESET_SERI_PARALEL, PRESET_SEKRING, terminals, toSolverList, nextId
} from './circuit-model.js';
import {
  ensureCss, slider, toggle, select, button, group, fmt, simLayout, labPanel,
  createMissionPanel, watchEnv, clamp
} from './shared.js';

export const id = 'circuit';
export const title = 'Rangkaian Listrik DC';

const S = 52, OX = 44, OY = 40, VW = 764, VH = 444;
const DIR_NAME = ['kanan', 'bawah', 'kiri', 'atas'];
const NAMA = { battery: 'Baterai', lamp: 'Lampu', resistor: 'Resistor', switch: 'Saklar', fuse: 'Sekring', ammeter: 'Amperemeter', voltmeter: 'Voltmeter', wire: 'Kabel' };
const PALETTE = [
  ['battery', 2, 'Baterai'], ['lamp', 2, 'Lampu'], ['resistor', 2, 'Resistor'], ['switch', 2, 'Saklar'], ['fuse', 2, 'Sekring'],
  ['ammeter', 2, 'Amperemeter'], ['voltmeter', 2, 'Voltmeter'], ['wire', 1, 'Kabel 1'], ['wire', 2, 'Kabel 2'], ['wire', 4, 'Kabel 4']
];

const MISI = [
  {
    judul: 'Mengapa lampu padam?', level: 'mudah',
    cerita: 'Lampu di ruang arsip padam mendadak. Baterai masih baru. Teknisi menduga ada satu kabel yang terlepas.',
    prediksi: {
      pertanyaan: 'Lampu tidak menyala padahal baterai baik. Penyebab paling mungkin?',
      pilihan: ['Baterai habis', 'Rangkaian terbuka (ada celah di jalur)', 'Hambatan lampu terlalu kecil', 'Tegangan baterai terlalu besar'], benar: 1
    },
    tugas: 'Temukan celah pada jalur kabel (di sisi atas, antara kolom 6 dan 8). Tambahkan Kabel 2 dari palet, lalu pindahkan ke celah itu (seret, atau Tab ke kabel lalu panah). Lampu harus menyala.',
    petunjuk: [
      'Arus hanya mengalir bila jalur dari kutub + ke kutub − tertutup rapat tanpa putus.',
      'Celah ada di baris atas, dari kotak kolom 6 ke kolom 8. Kabel 2 harus berawal di kolom 6 dan mendatar ke kanan.'
    ],
    setup(a) { a.load(PRESET_PADAM()); },
    cek(a) {
      if (a.blownAny()) return { ok: false, pesan: 'Ada sekring putus. Ganti sekring dulu.' };
      return a.lit('lp') ? { ok: true } : { ok: false, pesan: 'Lampu belum menyala. Pastikan jalur kabel tertutup rapat, ujung tiap komponen bertemu di titik yang sama.' };
    },
    penjelasan: 'Arus listrik mengalir hanya dalam rangkaian TERTUTUP. Satu celah saja membuat hambatan jalur tak hingga, sehingga arus nol di seluruh rangkaian. Bukan hanya di dekat celah. Itulah mengapa saklar bekerja: membuka saklar = membuat celah.'
  },
  {
    judul: 'Seri atau paralel?', level: 'sedang',
    cerita: 'Dua rangkaian di meja kerja memakai baterai 9 V dan dua lampu 6 Ω yang sama. Rangkaian A seri, rangkaian B paralel. Mana yang membuat lampu lebih terang?',
    prediksi: {
      pertanyaan: 'Dua lampu identik pada baterai 9 V. Susunan mana yang membuat tiap lampu lebih terang?',
      pilihan: ['Seri', 'Paralel', 'Sama saja'], benar: 1
    },
    tugas: 'Tutup kedua saklar (klik saklar, atau Tab lalu Enter). Bandingkan kecerahan dan baca amperemeter. Isi arus total pada rangkaian B (paralel).',
    petunjuk: [
      'Pada susunan paralel setiap lampu terhubung langsung ke 9 V. Pada seri, tegangan terbagi.',
      'Hambatan setara paralel dua lampu 6 Ω adalah 3 Ω, jadi I = V/R = 9/3.'
    ],
    angka: { label: 'Arus total rangkaian B (paralel)', satuan: 'A', benar: (a) => Math.abs(a.res('amB')?.I ?? 0), toleransi: 0.15 },
    setup(a) { a.load(PRESET_SERI_PARALEL()); },
    cek(a) {
      const ia = Math.abs(a.res('amA')?.I ?? 0), ib = Math.abs(a.res('amB')?.I ?? 0);
      return ia > 0.1 && ib > 0.1 ? { ok: true } : { ok: false, pesan: 'Tutup kedua saklar dulu supaya kedua rangkaian menyala.' };
    },
    penjelasan: 'Seri: arus sama, tegangan terbagi. Dua lampu 6 Ω seri = 12 Ω, I = 0,75 A, tiap lampu hanya 3,4 W. Paralel: tegangan sama (9 V) di tiap lampu, tiap lampu menarik 1,5 A dan berdaya 13,5 W. Lampu paralel lebih terang, tetapi total arus dari baterai 4 kali lebih besar (3 A vs 0,75 A), sehingga baterai lebih cepat habis.'
  },
  {
    judul: 'Cegah sekring putus', level: 'sulit',
    cerita: 'Empat lampu 12 Ω dipasang paralel pada baterai 12 V lewat sekring 2,5 A. Tiap lampu punya saklar sendiri. Sekring itu pernah putus gara-gara terlalu banyak lampu menyala.',
    prediksi: {
      pertanyaan: 'Berapa lampu paling banyak yang bisa menyala bersamaan tanpa memutus sekring 2,5 A?',
      pilihan: ['1 lampu', '2 lampu', '3 lampu', '4 lampu'], benar: 1
    },
    tugas: 'Nyalakan lampu satu per satu dengan saklarnya dan amati amperemeter. Cari jumlah maksimum yang aman, lalu biarkan tepat jumlah itu menyala dengan sekring utuh. Isi arus total saat itu. (Sekring putus? Pakai tombol "Ganti sekring".)',
    petunjuk: [
      'Tiap lampu 12 Ω pada 12 V menarik I = V/R = 1 A. Arus total = jumlah arus tiap cabang paralel.',
      'Sekring putus bila arus total lebih dari 2,5 A. Dua lampu = 2 A (aman). Tiga lampu = 3 A (melebihi).'
    ],
    angka: { label: 'Arus total saat lampu menyala', satuan: 'A', benar: 2, toleransi: 0.1 },
    setup(a) { a.load(PRESET_SEKRING()); },
    cek(a) {
      if (a.blownAny()) return { ok: false, pesan: 'Sekring putus. Tekan "Ganti sekring", lalu nyalakan lampu lebih sedikit.' };
      const n = ['l1', 'l2', 'l3', 'l4'].filter((i) => a.lit(i)).length;
      return n === 2 ? { ok: true } : { ok: false, pesan: `Sekarang ${n} lampu menyala. Biarkan tepat 2 lampu menyala dengan sekring utuh.` };
    },
    penjelasan: 'Pada rangkaian paralel, arus tiap cabang menjumlah: menambah lampu menambah arus total. Sekring putus bila arus total melebihi batasnya (I > 2,5 A), melindungi kabel dari panas berlebih. Itulah penyebab korsleting dan kebakaran listrik: terlalu banyak beban pada satu jalur, atau hubung singkat yang hambatannya hampir nol.'
  }
];

export function mount(root, ctx) {
  ensureCss();
  const cleanup = [];
  const { announce } = ctx;
  let els = [];
  let sel = null;
  let sol = null;
  let views = {};
  let drag = null;
  let electron = false;
  let showVals = true;
  let lastStatus = '';

  const byId = (i) => els.find((e) => e.id === i);
  const px = (c) => OX + c * S;
  const py = (r) => OY + r * S;
  const term = terminals;
  const inBounds = (e) => term(e).every((t) => t.c >= 0 && t.c < COLS && t.r >= 0 && t.r < ROWS);
  const nodeId = (t) => t.r * COLS + t.c;
  const toSolver = () => toSolverList(els);

  const gridLayer = svg('g', { 'aria-hidden': 'true' });
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) gridLayer.append(svg('circle', { cx: px(c), cy: py(r), r: 2.5, class: 'c-grid' }));
  const compLayer = svg('g', {});
  const flowLayer = svg('g', { 'aria-hidden': 'true' });
  const labelLayer = svg('g', { 'aria-hidden': 'true' });
  const svgEl = svg('svg', {
    class: 'circuit-svg', viewBox: `0 0 ${VW} ${VH}`, role: 'group',
    'aria-label': 'Papan rangkaian listrik. Tab untuk memilih komponen, panah untuk menggeser, R untuk memutar, Delete untuk menghapus.'
  }, gridLayer, compLayer, flowLayer, labelLayer);

  const statusEl = h('p', { class: 'status status--big', role: 'status', 'aria-live': 'polite' }, '');
  const summaryEl = h('ul', { class: 'summary' });
  const propsEl = h('div', { class: 'props' });

  function freeSpot(span) {
    const taken = (c, r) => els.some((e) => e.c === c && e.r === r && e.o === 0);
    const order = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 5; c <= COLS - 1 - span; c++) order.push([c, r]);
      for (let c = 0; c < 5 && c <= COLS - 1 - span; c++) order.push([c, r]);
    }
    return order.find(([c, r]) => !taken(c, r)) || [5, 0];
  }
  function addEl(type, span) {
    const [c, r] = freeSpot(span);
    const e = { ...DEF[type], id: nextId('u'), type, c, r, o: 0, span };
    els.push(e);
    sel = e.id;
    rebuild(); solve(); renderProps();
    focusEl(e.id);
    announce(`${NAMA[type]} ditambahkan di kolom ${c + 1}, baris ${r + 1}. Geser dengan tombol panah.`);
  }
  function moveEl(e, dc, dr) {
    const c0 = e.c, r0 = e.r;
    e.c += dc; e.r += dr;
    if (!inBounds(e)) { e.c = c0; e.r = r0; return false; }
    return true;
  }
  function removeEl(e) {
    els = els.filter((x) => x !== e);
    sel = null;
    rebuild(); solve(); renderProps();
    announce(`${e._name} dihapus.`);
  }
  function focusEl(i) { const v = views[i]; if (v) v.g.focus({ preventScroll: true }); }
  function selectEl(i) { sel = i; rebuild(); renderProps(); }

  function symbol(e, L, ang) {
    const m = L / 2;
    const out = [];
    const line = (x1, y1, x2, y2, cls = 'c-line') => svg('line', { x1, y1, x2, y2, class: cls });
    const txt = (x, y, s, cls = 'c-text') => svg('text', { x, y, class: cls, 'text-anchor': 'middle', transform: `rotate(${-ang} ${x} ${y})` }, s);
    const leads = (hw) => { out.push(line(0, 0, m - hw, 0), line(m + hw, 0, L, 0)); };
    switch (e.type) {
      case 'wire': out.push(line(0, 0, L, 0)); break;
      case 'resistor': leads(26); out.push(svg('rect', { x: m - 26, y: -10, width: 52, height: 20, class: 'c-fill' }), txt(m, 5, 'Ω')); break;
      case 'lamp': leads(17); out.push(svg('circle', { cx: m, cy: 0, r: 17, class: 'c-fill' }), line(m - 12, -12, m + 12, 12), line(m - 12, 12, m + 12, -12)); break;
      case 'battery':
        leads(7);
        out.push(line(m - 7, -17, m - 7, 17, 'c-line c-line--plate'), line(m + 7, -9, m + 7, 9, 'c-line c-line--thick'), txt(m - 20, -12, '+', 'c-text c-text--lg'), txt(m + 20, -12, MINUSS, 'c-text c-text--lg'));
        break;
      case 'switch':
        leads(18);
        out.push(svg('circle', { cx: m - 18, cy: 0, r: 3.5, class: 'c-fill' }), svg('circle', { cx: m + 18, cy: 0, r: 3.5, class: 'c-fill' }),
          e.closed ? line(m - 18, 0, m + 18, 0, 'c-line c-line--thick') : line(m - 18, 0, m + 14, -20, 'c-line c-line--thick'), txt(m, 22, e.closed ? 'tertutup' : 'terbuka', 'c-text c-text--sm'));
        break;
      case 'fuse':
        leads(20);
        out.push(svg('rect', { x: m - 20, y: -8, width: 40, height: 16, class: e.blown ? 'c-fill c-fill--dash' : 'c-fill' }));
        if (e.blown) out.push(line(m - 20, 0, m - 6, 0), line(m + 6, 0, m + 20, 0), txt(m, 22, 'putus', 'c-text c-text--sm'));
        else out.push(line(m - 20, 0, m + 20, 0, 'c-line c-line--thin'));
        break;
      case 'ammeter': case 'voltmeter':
        leads(17); out.push(svg('circle', { cx: m, cy: 0, r: 17, class: 'c-fill' }), txt(m, 6, e.type === 'ammeter' ? 'A' : 'V', 'c-text c-text--lg'));
        break;
      default: break;
    }
    return out;
  }
  const MINUSS = '−';

  function buildView(e) {
    const L = e.span * S, ang = e.o * 90;
    const A = { x: px(e.c), y: py(e.r) };
    const glow = svg('circle', { cx: L / 2, cy: 0, r: 30, class: 'c-glow', opacity: 0 });
    const g = svg('g', {
      class: ['comp', sel === e.id && 'is-sel'], 'data-id': e.id, tabindex: '0', role: 'button',
      transform: `translate(${A.x} ${A.y}) rotate(${ang})`
    },
    svg('rect', { x: -10, y: -28, width: L + 20, height: 56, rx: 10, class: 'c-ring' }),
    svg('rect', { x: -10, y: -28, width: L + 20, height: 56, class: 'c-hit' }),
    e.type === 'lamp' ? glow : null,
    ...symbol(e, L, ang),
    svg('circle', { cx: 0, cy: 0, r: 4.5, class: 'c-term' }), svg('circle', { cx: L, cy: 0, r: 4.5, class: 'c-term' }));
    compLayer.append(g);
    const dots = [0, 1, 2].map(() => svg('circle', { r: 3.6, class: 'c-dot', visibility: 'hidden' }));
    const arrow = svg('path', { d: 'M-7 -6 L7 0 L-7 6 Z', class: 'c-arrow', visibility: 'hidden' });
    flowLayer.append(...dots, arrow);
    const horizontal = e.o % 2 === 0;
    const mx = A.x + (DIRS[e.o][0] * L) / 2, my = A.y + (DIRS[e.o][1] * L) / 2;
    const l1 = svg('text', { x: horizontal ? mx : mx + 28, y: horizontal ? my + 40 : my - 2, class: 'c-label', 'text-anchor': horizontal ? 'middle' : 'start' });
    const l2 = svg('text', { x: horizontal ? mx : mx + 28, y: horizontal ? my + 54 : my + 12, class: 'c-label c-label--sub', 'text-anchor': horizontal ? 'middle' : 'start' });
    labelLayer.append(l1, l2);
    views[e.id] = { g, glow, dots, arrow, l1, l2, A, L, phase: Math.random(), I: 0 };
  }

  function rebuild() {
    compLayer.replaceChildren(); flowLayer.replaceChildren(); labelLayer.replaceChildren();
    views = {};
    const counts = {};
    for (const e of els) { counts[e.type] = (counts[e.type] || 0) + 1; e._name = e.type === 'wire' ? 'Kabel' : `${NAMA[e.type]} ${counts[e.type]}`; }
    for (const e of els) buildView(e);
    applyResults();
  }

  function solve() {
    const out = settleFuses(toSolver());
    const newly = [];
    for (const fid of out.blown) { const e = byId(fid); if (e && !e.blown) { e.blown = true; newly.push(e); } }
    sol = out.result;
    if (newly.length) rebuild(); else applyResults();
    const msg = statusText(newly, out.shortCircuit);
    statusEl.textContent = msg;
    if (msg !== lastStatus) { lastStatus = msg; if (newly.length) announce(msg, { assertive: true }); }
    if (newly.length) renderProps();
  }

  function statusText(newly, shortFirst) {
    if (!sol.ok) return `⚠ ${sol.error}`;
    const bats = els.filter((e) => e.type === 'battery');
    if (!bats.length) return 'Belum ada baterai. Tambahkan baterai dari palet.';
    if (newly.length) return `⚠ ${shortFirst ? 'Hubung singkat! ' : ''}Sekring putus karena arus melebihi batasnya. Perbaiki rangkaian lalu ganti sekring.`;
    if (sol.shortCircuit) return '⚠ Hubung singkat! Arus sangat besar karena tidak ada hambatan di jalur.';
    if (sol.open) return '○ Rangkaian terbuka: ada celah, jadi tidak ada arus mengalir.';
    const total = bats.reduce((s, e) => s + Math.max(0, sol.byId[e.id].I), 0);
    return `✔ Rangkaian tertutup. Arus dari baterai: ${fmt(total, 2)} A.`;
  }

  const lampLevel = (e) => { const r = sol && sol.byId[e.id]; return r ? lampBrightness(r.P, e.pn) : 0; };

  function applyResults() {
    const lines = [];
    for (const e of els) {
      const v = views[e.id];
      const r = sol && sol.byId[e.id];
      if (!v) continue;
      const I = r ? r.I : 0, V = r ? r.V : 0;
      v.I = I;
      let a = '', b = '';
      if (e.type === 'ammeter') a = `${fmt(Math.abs(I), 2)} A`;
      else if (e.type === 'voltmeter') a = `${fmt(Math.abs(V), 2)} V`;
      else if (e.type === 'battery') { a = `${e.V} V`; b = `${fmt(Math.max(0, I), 2)} A keluar`; }
      else if (e.type === 'lamp') { a = `${fmt(lampLevel(e) * 100, 0)}% terang`; b = showVals ? `${fmt(Math.abs(I), 2)} A · ${fmt(Math.abs(V), 1)} V` : ''; }
      else if (e.type === 'wire') { a = ''; }
      else if (showVals) {
        a = e.type === 'resistor' ? `${e.R} Ω` : e.type === 'fuse' ? `maks ${e.rating} A` : '';
        b = `${fmt(Math.abs(I), 2)} A · ${fmt(Math.abs(V), 1)} V`;
      } else if (e.type === 'resistor') a = `${e.R} Ω`;
      else if (e.type === 'fuse') a = `maks ${e.rating} A`;
      v.l1.textContent = a; v.l2.textContent = b;
      v.glow.setAttribute('opacity', e.type === 'lamp' ? String(lampLevel(e) > 0.02 ? 0.15 + 0.85 * lampLevel(e) : 0) : '0');
      const t0 = term(e)[0];
      const desc = `${e._name}${e.type === 'switch' ? (e.closed ? ', tertutup' : ', terbuka') : ''}${e.type === 'fuse' && e.blown ? ', putus' : ''}. ${a} ${b}`.trim();
      v.g.setAttribute('aria-label', `${desc}. Posisi kolom ${t0.c + 1}, baris ${t0.r + 1}, arah ${DIR_NAME[e.o]}.`);
      if (e.type !== 'wire') lines.push(h('li', {}, `${e._name}: ${[a, b].filter(Boolean).join(', ')}`));
    }
    summaryEl.replaceChildren(...lines);
  }

  function renderProps() {
    const e = sel && byId(sel);
    if (!e) { propsEl.replaceChildren(h('p', { class: 'note' }, 'Pilih komponen di papan (klik atau Tab) untuk mengubah nilainya.')); return; }
    const kids = [h('h3', {}, e._name)];
    const upd = (k, v) => { e[k] = v; solve(); };
    if (e.type === 'battery') kids.push(slider({ label: 'Tegangan', min: 1.5, max: 24, step: 0.5, value: e.V, digits: 1, unit: 'V', onInput: (v) => upd('V', v) }).el,
      slider({ label: 'Hambatan dalam', min: 0, max: 2, step: 0.1, value: e.rint, digits: 1, unit: 'Ω', onInput: (v) => upd('rint', v) }).el);
    if (e.type === 'resistor') kids.push(slider({ label: 'Hambatan', min: 1, max: 30, step: 1, value: e.R, unit: 'Ω', onInput: (v) => { e.R = v; solve(); } }).el);
    if (e.type === 'lamp') kids.push(slider({ label: 'Hambatan lampu', min: 2, max: 24, step: 1, value: e.R, unit: 'Ω', onInput: (v) => upd('R', v) }).el);
    if (e.type === 'fuse') kids.push(slider({ label: 'Batas arus sekring', min: 0.5, max: 10, step: 0.5, value: e.rating, digits: 1, unit: 'A', onInput: (v) => upd('rating', v) }).el);
    if (e.type === 'switch') kids.push(toggle({ label: 'Saklar tertutup', checked: e.closed, onChange: (v) => { e.closed = v; rebuild(); solve(); renderProps(); } }).el);
    if (kids.length === 1) kids.push(h('p', { class: 'note' }, 'Komponen ini tidak punya nilai yang bisa diubah.'));
    propsEl.replaceChildren(...kids);
  }

  const api = {
    load(list) { els = list; sel = null; rebuild(); solve(); renderProps(); },
    res: (i) => sol && sol.byId[i],
    el: byId,
    lit: (i) => { const e = byId(i); return Boolean(e) && lampLevel(e) > 0.1; },
    blownAny: () => els.some((e) => e.type === 'fuse' && e.blown)
  };

  const palette = h('div', { class: 'palette', role: 'group', 'aria-label': 'Palet komponen' },
    PALETTE.map(([type, span, text]) => button(`+ ${text}`, () => addEl(type, span), 'btn btn--secondary btn--sm')));
  const presetSel = select({
    label: 'Muat contoh rangkaian', value: '',
    options: [{ value: '', text: 'Pilih contoh...' }, { value: 'seri', text: 'Dua lampu seri' }, { value: 'paralel', text: 'Dua lampu paralel' }, { value: 'singkat', text: 'Hubung singkat + sekring' }, { value: 'kosong', text: 'Papan kosong' }],
    onChange: (v) => { if (!v) return; api.load(PRESET[v]()); announce(`Contoh rangkaian dimuat.`); presetSel.input.value = ''; }
  });
  const flowSel = select({
    label: 'Arah aliran', value: 'konv',
    options: [{ value: 'konv', text: 'Arus konvensional (+ ke −)' }, { value: 'elek', text: 'Aliran elektron (− ke +)' }],
    onChange: (v) => { electron = v === 'elek'; }
  });
  const valsToggle = toggle({ label: 'Tampilkan arus dan tegangan tiap komponen', checked: true, onChange: (v) => { showVals = v; applyResults(); } });
  const rotBtn = button('Putar', () => rotateSel());
  const delBtn = button('Hapus', () => { const e = sel && byId(sel); if (e) removeEl(e); }, 'btn btn--danger');
  const fuseBtn = button('Ganti sekring', () => {
    els.forEach((e) => { if (e.type === 'fuse') e.blown = false; });
    rebuild(); solve(); renderProps(); announce('Sekring diganti.');
  });

  function rotateSel() {
    const e = sel && byId(sel);
    if (!e) { announce('Pilih komponen dulu.'); return; }
    const o0 = e.o;
    e.o = (e.o + 1) % 4;
    if (!inBounds(e)) { e.o = o0; announce('Tidak muat: komponen akan keluar papan.'); return; }
    rebuild(); solve(); focusEl(e.id);
    announce(`${e._name} menghadap ${DIR_NAME[e.o]}.`);
  }

  const stage = h('div', {}, svgEl, statusEl,
    h('p', { class: 'note help' }, 'Seret komponen ke titik grid. Ujung komponen yang bertemu di satu titik otomatis tersambung. Tanpa mouse: Tab ke komponen, panah menggeser, R memutar, Enter menekan saklar, Delete menghapus.'),
    h('details', { class: 'panel' }, h('summary', {}, 'Ringkasan rangkaian (teks)'), summaryEl));
  const side = [];
  if (ctx.mode === 'misi') side.push(createMissionPanel({ ctx, missions: MISI, api }).el);
  else side.push(labPanel([
    'Bangun rangkaian: baterai, lampu, dan kabel membentuk lingkaran tertutup.',
    'Bandingkan dua lampu seri dan paralel lewat menu contoh. Perhatikan kecerahan dan arus.',
    'Pasang amperemeter SERI dan voltmeter PARALEL dengan komponen yang diukur.',
    'Coba hubung singkat dengan sekring: lihat arus melonjak dan sekring putus.']));
  side.push(group('Palet komponen', palette),
    h('section', { class: 'panel' }, h('h2', {}, 'Komponen terpilih'), propsEl,
      h('div', { class: 'btn-row' }, rotBtn, delBtn, fuseBtn)),
    group('Pengaturan', presetSel.el, flowSel.el, valsToggle.el));
  root.replaceChildren(simLayout(stage, side));

  const cellOf = (ev) => {
    const r = svgEl.getBoundingClientRect();
    const x = ((ev.clientX - r.left) * VW) / r.width, y = ((ev.clientY - r.top) * VH) / r.height;
    return { c: clamp(Math.round((x - OX) / S), 0, COLS - 1), r: clamp(Math.round((y - OY) / S), 0, ROWS - 1) };
  };
  svgEl.addEventListener('pointerdown', (ev) => {
    const gEl = ev.target.closest('[data-id]');
    if (!gEl) { if (sel) { sel = null; rebuild(); renderProps(); } return; }
    const e = byId(gEl.dataset.id);
    const cell = cellOf(ev);
    drag = { id: e.id, offC: cell.c - e.c, offR: cell.r - e.r, moved: false };
    svgEl.setPointerCapture(ev.pointerId);
    if (sel !== e.id) { sel = e.id; rebuild(); renderProps(); }
    ev.preventDefault();
  });
  svgEl.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const e = byId(drag.id);
    const cell = cellOf(ev);
    const nc = cell.c - drag.offC, nr = cell.r - drag.offR;
    if (nc === e.c && nr === e.r) return;
    const c0 = e.c, r0 = e.r;
    e.c = nc; e.r = nr;
    if (!inBounds(e)) { e.c = c0; e.r = r0; return; }
    drag.moved = true;
    rebuild(); solve();
  });
  const endDrag = () => {
    if (!drag) return;
    const e = byId(drag.id);
    const wasMoved = drag.moved;
    drag = null;
    if (e && !wasMoved && e.type === 'switch') {
      e.closed = !e.closed;
      rebuild(); solve(); renderProps();
      announce(`Saklar ${e.closed ? 'ditutup' : 'dibuka'}. ${statusEl.textContent}`);
    } else if (e && wasMoved) announce(`${e._name} dipindah ke kolom ${e.c + 1}, baris ${e.r + 1}.`);
  };
  svgEl.addEventListener('pointerup', endDrag);
  svgEl.addEventListener('pointercancel', endDrag);

  svgEl.addEventListener('keydown', (ev) => {
    const gEl = ev.target.closest('[data-id]');
    if (!gEl) return;
    const e = byId(gEl.dataset.id);
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (step) {
      ev.preventDefault();
      if (moveEl(e, step[0], step[1])) { sel = e.id; rebuild(); solve(); renderProps(); focusEl(e.id); announce(`Kolom ${e.c + 1}, baris ${e.r + 1}`); }
      else announce('Sudah di tepi papan.');
    } else if (ev.key === 'r' || ev.key === 'R') { ev.preventDefault(); sel = e.id; rotateSel(); }
    else if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); removeEl(e); }
    else if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      if (e.type === 'switch') { e.closed = !e.closed; sel = e.id; rebuild(); solve(); renderProps(); focusEl(e.id); announce(`Saklar ${e.closed ? 'ditutup' : 'dibuka'}. ${statusEl.textContent}`); }
      else { selectEl(e.id); focusEl(e.id); }
    }
  });
  svgEl.addEventListener('focusin', (ev) => {
    const gEl = ev.target.closest && ev.target.closest('[data-id]');
    if (gEl && sel !== gEl.dataset.id && !drag) { sel = gEl.dataset.id; renderProps(); }
  });

  const loop = ctx.createLoop({
    update(dt) {
      for (const e of els) {
        const v = views[e.id];
        if (!v || Math.abs(v.I) < 1e-3) continue;
        const dirSign = (v.I > 0 ? 1 : -1) * (electron ? -1 : 1);
        v.phase += dt * dirSign * (0.25 + 0.12 * Math.min(Math.abs(v.I), 6));
      }
    },
    render() {
      const reduced = ctx.isReducedMotion();
      for (const e of els) {
        const v = views[e.id];
        if (!v) continue;
        const active = Math.abs(v.I) >= 1e-3;
        const dirSign = (v.I > 0 ? 1 : -1) * (electron ? -1 : 1);
        const [dx, dy] = DIRS[e.o];
        const along = (t) => [v.A.x + dx * t * v.L, v.A.y + dy * t * v.L];
        v.dots.forEach((d, i) => {
          if (!active || reduced) { d.setAttribute('visibility', 'hidden'); return; }
          const t = (((v.phase + i / 3) % 1) + 1) % 1;
          const [x, y] = along(t);
          d.setAttribute('cx', x); d.setAttribute('cy', y); d.setAttribute('visibility', 'visible');
          d.setAttribute('class', electron ? 'c-dot c-dot--e' : 'c-dot');
        });
        if (!active) { v.arrow.setAttribute('visibility', 'hidden'); continue; }
        const [ax, ay] = along(e.type === 'wire' ? 0.5 : 0.2);
        const rot = e.o * 90 + (dirSign < 0 ? 180 : 0);
        v.arrow.setAttribute('transform', `translate(${ax} ${ay}) rotate(${rot})`);
        v.arrow.setAttribute('visibility', 'visible');
      }
    }
  });

  if (ctx.mode === 'lab') api.load(PRESET.seri());
  loop.start();
  cleanup.push(() => loop.stop(), watchEnv(() => {}));
  mount._cleanup = cleanup;
}

export function unmount() {
  if (mount._cleanup) mount._cleanup.forEach((fn) => fn());
  mount._cleanup = null;
}
