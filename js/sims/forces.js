/** Simulasi Gaya dan Gerak: gesekan statis/kinetik, a = ΣF/m, grafik v–t dan x–t, serta tarik tambang. */
import { h } from '../core/ui.js';
import { G } from '../physics/constants.js';
import { stepBody, accelerationKinetic, stoppingDistance, tugNet } from '../physics/motion.js';
import {
  ensureCss, prepCanvas, slider, toggle, select, button, group, fmt, simLayout, labPanel,
  createMissionPanel, watchEnv, readColors, arrow, tag
} from './shared.js';

export const id = 'forces';
export const title = 'Gaya dan Gerak';

const W = 800, H = 330, GW = 800, GH = 210;
const SURF = {
  es: { nama: 'Es', muS: 0.08, muK: 0.05 },
  kayu: { nama: 'Kayu', muS: 0.4, muK: 0.3 },
  karpet: { nama: 'Karpet', muS: 0.8, muK: 0.6 }
};
const OBJ = {
  peti: { nama: 'Peti kayu', m: 50, w: 64, h: 54 },
  kulkas: { nama: 'Kulkas', m: 80, w: 56, h: 104 },
  mobil: { nama: 'Mobil mainan', m: 5, w: 92, h: 42 }
};
const ROPE_M = 20, PULL = 100, WIN = 3, GROUND = 252, PPM = 16, TUG_PPM = 70;

const MISI = [
  {
    judul: 'Rekonstruksi percepatan', level: 'mudah',
    cerita: 'Sebuah peti 50 kg didorong dengan gaya 250 N di lantai kayu (μk = 0,3). Saksi mengaku petinya "melesat". Seberapa cepat sebenarnya percepatannya?',
    prediksi: {
      pertanyaan: 'Berapa percepatan peti? (g = 9,8 m/s²)',
      pilihan: ['5,0 m/s²', '2,1 m/s²', '0 m/s² (peti tidak bergerak)', '4,7 m/s²'], benar: 1
    },
    tugas: 'Atur benda Peti (50 kg), permukaan Kayu, gaya 250 N, lalu jalankan eksperimen minimal 1 detik. Baca percepatan di panel pengukuran dan isi di bawah.',
    petunjuk: [
      'Hukum II Newton: a = ΣF / m, dengan ΣF = gaya dorong − gaya gesek kinetik.',
      'Gaya gesek kinetik f = μk × m × g = 0,3 × 50 × 9,8 = 147 N. Lalu a = (250 − 147) / 50.'
    ],
    angka: { label: 'Percepatan peti', satuan: 'm/s²', benar: () => accelerationKinetic(250, 50, 0.3, G), toleransi: 0.15 },
    setup(a) { a.configure({ mode: 'dorong', obj: 'peti', m: 50, surface: 'kayu', F: 250, v0: 0 }); },
    cek(a) {
      const p = a.params(), s = a.state();
      if (p.mode !== 'dorong' || Math.abs(p.m - 50) > 0.5 || p.surface !== 'kayu' || Math.abs(p.F - 250) > 1) {
        return { ok: false, pesan: 'Atur dulu: Peti 50 kg, permukaan Kayu, gaya 250 N.' };
      }
      return s.t >= 1 && s.v > 0.1 ? { ok: true } : { ok: false, pesan: 'Jalankan eksperimen sedikitnya 1 detik sampai peti bergerak.' };
    },
    penjelasan: 'Percepatan ditentukan oleh gaya NETO, bukan gaya dorong saja: a = (F − μk·m·g)/m = (250 − 147)/50 ≈ 2,06 m/s². Gesekan kinetik tidak bergantung pada kecepatan. Miskonsepsi umum: "benda yang bergerak butuh gaya terus-menerus". Gaya dibutuhkan untuk MENGUBAH kecepatan, dan di sini sebagian gaya dipakai melawan gesekan.'
  },
  {
    judul: 'Jarak berhenti jejak rem', level: 'sedang',
    cerita: 'Mobil mainan melaju 10 m/s lalu rem mengunci di lantai kayu (μk = 0,3), tanpa gaya dorong. Berapa panjang jejak remnya?',
    prediksi: {
      pertanyaan: 'Kira-kira berapa jarak berhenti mobil?',
      pilihan: ['sekitar 8,5 m', 'sekitar 17 m', 'sekitar 34 m', 'sekitar 51 m'], benar: 1
    },
    tugas: 'Atur benda Mobil mainan, permukaan Kayu, gaya 0 N, kecepatan awal 10 m/s, lalu tekan "Luncurkan". Tunggu sampai berhenti, lalu isi jarak yang tertera.',
    petunjuk: [
      'Setelah diluncurkan, hanya gesekan yang memperlambat: a = −μk × g.',
      'Jarak berhenti d = v₀² / (2 × μk × g) = 100 / (2 × 0,3 × 9,8).'
    ],
    angka: { label: 'Jarak berhenti', satuan: 'm', benar: () => stoppingDistance(10, 0.3, G), toleransi: 1 },
    setup(a) { a.configure({ mode: 'dorong', obj: 'mobil', m: 5, surface: 'kayu', F: 0, v0: 10 }); },
    cek(a) {
      const p = a.params(), s = a.state();
      if (p.surface !== 'kayu' || Math.abs(s.launchV0 - 10) > 0.01 || Math.abs(p.F) > 0.5) {
        return { ok: false, pesan: 'Gunakan permukaan Kayu, gaya 0 N, dan luncurkan dengan kecepatan awal 10 m/s.' };
      }
      return s.stopped ? { ok: true } : { ok: false, pesan: 'Tunggu sampai mobil benar-benar berhenti.' };
    },
    penjelasan: 'Jarak berhenti d = v₀²/(2μk·g) ≈ 17 m. Massa tidak muncul di rumus: gesekan (μk·m·g) dan kelembaman (m) sama-sama sebanding dengan massa, jadi saling meniadakan. Kecepatan dua kali lipat membuat jarak berhenti empat kali lipat. Inilah sebabnya batas kecepatan penting. Polisi memakai panjang jejak rem untuk memperkirakan kecepatan awal.'
  },
  {
    judul: 'Tarik tambang antar tim', level: 'sulit',
    cerita: 'Dua tim tarik tambang di atas karpet. Tali dan bendera (20 kg) menyentuh lantai. Tim kiri 4 orang, tim kanan 3 orang, tiap orang menarik 100 N.',
    prediksi: {
      pertanyaan: 'Pada karpet (μs = 0,8), apa yang terjadi pada tali dengan susunan 4 lawan 3 itu?',
      pilihan: ['Tali bergerak ke kiri', 'Tali bergerak ke kanan', 'Tali diam di tempat', 'Tali bergerak ke kiri lalu berbalik'], benar: 2
    },
    tugas: 'Jalankan 4 lawan 3 dan amati. Lalu ubah jumlah anggota tim sampai tali bergerak. Isi gesekan statis maksimum yang tertera di panel pengukuran.',
    petunjuk: [
      'Bandingkan selisih gaya kedua tim (100 N) dengan gesekan statis maksimum pada tali.',
      'Gesekan statis maksimum = μs × m × g = 0,8 × 20 × 9,8. Selisih gaya harus melebihi nilai ini.'
    ],
    angka: { label: 'Gesekan statis maksimum', satuan: 'N', benar: () => SURF.karpet.muS * ROPE_M * G, toleransi: 6 },
    setup(a) { a.configure({ mode: 'tarik', surface: 'karpet', nL: 4, nR: 3 }); },
    cek(a) {
      const p = a.params();
      if (p.mode !== 'tarik' || p.surface !== 'karpet') return { ok: false, pesan: 'Gunakan mode Tarik tambang dan permukaan Karpet.' };
      return a.maxMove() >= 1 ? { ok: true } : { ok: false, pesan: 'Buat tali bergerak dulu: ubah jumlah anggota tim lalu jalankan eksperimen.' };
    },
    penjelasan: 'Selisih gaya 100 N lebih kecil dari gesekan statis maksimum 156,8 N, jadi gesekan statis menahan tali. Gesekan statis menyesuaikan diri sebesar gaya yang melawannya, sampai batas μs·N. Tali baru bergerak bila selisih gaya melampaui batas itu. Tim yang lebih banyak tidak otomatis menang, selisih gayanya harus cukup besar.'
  }
];

export function mount(root, ctx) {
  ensureCss();
  const cleanup = [];
  const { announce } = ctx;
  let col = readColors(ctx.readToken);

  const p = { mode: 'dorong', obj: 'peti', m: 50, surface: 'kayu', F: 0, v0: 10, nL: 4, nR: 3 };
  let s = fresh();
  let hist = [];
  let histAcc = 0;
  let maxMove = 0;
  let skid = [];
  let opts = { arrows: true, sum: true, vel: true, acc: false, graph: true };
  let lastMoving = false;
  let moveTimer = 0;
  let lastDesc = '';

  function fresh() {
    return { x: 0, v: 0, a: 0, t: 0, x0: 0, net: 0, friction: 0, F: 0, regime: 'statis', launchV0: 0, stopped: false, winner: null, launched: false };
  }
  const surf = () => SURF[p.surface];
  const mass = () => (p.mode === 'tarik' ? ROPE_M : p.m);

  function update(dt) {
    if (s.winner) return;
    const F = p.mode === 'dorong' ? p.F : tugNet(Array(p.nL).fill(PULL), Array(p.nR).fill(PULL));
    const r = stepBody({ x: s.x, v: s.v }, F, { m: mass(), muS: surf().muS, muK: surf().muK }, dt);
    const prevX = s.x;
    s.x = r.x; s.v = r.v; s.a = r.a; s.net = r.net; s.friction = r.friction; s.regime = r.regime; s.F = F;
    s.t += dt;
    if (s.launched && s.t > 0.2 && Math.abs(s.v) === 0 && r.regime === 'statis') s.stopped = true;
    if (p.mode === 'dorong' && r.regime === 'kinetik' && Math.abs(s.v) > 0.05) {
      const last = skid[skid.length - 1];
      if (last && Math.abs(last.b - prevX) < 0.05) last.b = s.x; else skid.push({ a: prevX, b: s.x });
    }
    if (p.mode === 'tarik') {
      maxMove = Math.max(maxMove, Math.abs(s.x));
      if (Math.abs(s.x) >= WIN) {
        s.x = Math.sign(s.x) * WIN; s.v = 0; s.a = 0;
        s.winner = s.x < 0 ? 'kiri' : 'kanan';
        announce(`Tim ${s.winner} menang!`, { assertive: true });
      }
    }
    histAcc += dt;
    if (histAcc >= 1 / 30) {
      histAcc = 0;
      hist.push({ t: s.t, v: s.v, x: s.x - s.x0 });
      if (hist.length > 1200) hist.shift();
    }
  }

  const canvas = h('canvas', { class: 'sim-canvas', width: W, height: H, role: 'img', 'aria-label': 'Lintasan gerak benda. Memuat deskripsi.' });
  const gcan = h('canvas', { class: 'sim-canvas sim-canvas--graph', width: GW, height: GH, role: 'img', 'aria-label': 'Grafik kecepatan terhadap waktu dan posisi terhadap waktu.' });
  let g = prepCanvas(canvas, W, H);
  let gg = prepCanvas(gcan, GW, GH);
  const statusEl = h('p', { class: 'status', role: 'status', 'aria-live': 'polite' }, '');

  const out = {};
  const rows = [
    ['F', 'Gaya dorong / tarik'], ['f', 'Gaya gesek'], ['net', 'Resultan ΣF'], ['a', 'Percepatan a'],
    ['v', 'Kecepatan v'], ['d', 'Jarak dari titik awal'], ['reg', 'Keadaan'], ['fs', 'Gesekan statis maks (μs·N)'], ['t', 'Waktu']
  ];
  const readout = h('dl', { class: 'readout', 'aria-label': 'Pengukuran' });
  for (const [k, lab] of rows) { out[k] = h('output', {}); readout.append(h('dt', {}, lab), h('dd', {}, out[k])); }

  const modeSel = select({
    label: 'Skenario', value: p.mode, options: [{ value: 'dorong', text: 'Dorong satu benda' }, { value: 'tarik', text: 'Tarik tambang 2 tim' }],
    onChange: (v) => { p.mode = v; resetSim(); syncVisibility(); }
  });
  const objSel = select({
    label: 'Benda', value: p.obj, options: Object.entries(OBJ).map(([value, o]) => ({ value, text: `${o.nama} (${o.m} kg)` })),
    onChange: (v) => { p.obj = v; p.m = OBJ[v].m; mSl.set(p.m); resetSim(); }
  });
  const surfSel = select({
    label: 'Permukaan', value: p.surface,
    options: Object.entries(SURF).map(([value, o]) => ({ value, text: `${o.nama} (μs ${fmt(o.muS, 2)} · μk ${fmt(o.muK, 2)})` })),
    onChange: (v) => { p.surface = v; draw(); updateText(); }
  });
  const mSl = slider({ label: 'Massa', min: 1, max: 150, step: 1, value: p.m, unit: 'kg', onInput: (v) => { p.m = v; updateText(); } });
  const fSl = slider({ label: 'Gaya dorong (+ kanan, − kiri)', min: -500, max: 500, step: 10, value: p.F, unit: 'N', onInput: (v) => { p.F = v; updateText(); } });
  const vSl = slider({ label: 'Kecepatan awal', min: 0, max: 15, step: 0.5, value: p.v0, digits: 1, unit: 'm/s', onInput: (v) => { p.v0 = v; } });
  const nLSl = slider({ label: 'Anggota tim kiri (100 N/orang)', min: 0, max: 6, step: 1, value: p.nL, onInput: (v) => { p.nL = v; updateText(); } });
  const nRSl = slider({ label: 'Anggota tim kanan (100 N/orang)', min: 0, max: 6, step: 1, value: p.nR, onInput: (v) => { p.nR = v; updateText(); } });

  const launchBtn = button('Luncurkan', () => {
    s.x0 = s.x; s.v = p.v0; s.launchV0 = p.v0; s.launched = true; s.stopped = false; hist = []; skid = [];
    loop.setPlaying(true); syncPlay();
    announce(`Benda diluncurkan dengan kecepatan ${fmt(p.v0, 1)} meter per detik.`);
  });
  const playBtn = button('Jalankan eksperimen', () => { loop.setPlaying(!loop.isPlaying()); syncPlay(); });
  const stepBtn = button('Langkah', () => { if (!loop.isPlaying()) loop.stepOnce(); });
  const resetBtn = button('Reset', () => { resetSim(); announce('Simulasi direset.'); });
  function syncPlay() {
    playBtn.textContent = loop.isPlaying() ? 'Jeda' : 'Jalankan eksperimen';
    stepBtn.disabled = loop.isPlaying();
  }

  const tg = (label, key) => toggle({ label, checked: opts[key], onChange: (v) => { opts[key] = v; gcan.hidden = !opts.graph; draw(); } }).el;
  const wrapPush = h('div', {}, mSl.el, fSl.el, h('div', { class: 'ctl' }, vSl.el, launchBtn));
  const wrapTug = h('div', {}, nLSl.el, nRSl.el);
  function syncVisibility() {
    wrapPush.hidden = p.mode !== 'dorong';
    objSel.el.hidden = p.mode !== 'dorong';
    wrapTug.hidden = p.mode !== 'tarik';
    updateText();
  }

  function resetSim() {
    s = fresh(); hist = []; histAcc = 0; skid = [];
    if (loop) { loop.setPlaying(false); loop.resetClock(); syncPlay(); }
    draw(); updateText();
  }

  const api = {
    state: () => s, params: () => p, maxMove: () => maxMove,
    configure(o) {
      maxMove = 0;
      Object.assign(p, o);
      if (o.mode) modeSel.input.value = p.mode;
      if (o.obj) objSel.input.value = p.obj;
      if (o.surface) surfSel.input.value = p.surface;
      if (o.m !== undefined) mSl.set(p.m);
      if (o.F !== undefined) fSl.set(p.F);
      if (o.v0 !== undefined) vSl.set(p.v0);
      if (o.nL !== undefined) nLSl.set(p.nL);
      if (o.nR !== undefined) nRSl.set(p.nR);
      resetSim(); syncVisibility();
    }
  };

  const stage = h('div', {}, canvas, statusEl, gcan);
  const side = [];
  let loop = null;
  const controls = h('div', { class: 'sim-controls' },
    group('Pengaturan', modeSel.el, objSel.el, surfSel.el, wrapPush, wrapTug),
    group('Kendali', h('div', { class: 'btn-row' }, playBtn, stepBtn, resetBtn)),
    group('Tampilan', tg('Panah gaya', 'arrows'), tg('Jumlah gaya (ΣF)', 'sum'), tg('Kecepatan', 'vel'), tg('Percepatan', 'acc'), tg('Grafik v–t dan x–t', 'graph')));
  if (ctx.mode === 'misi') side.push(createMissionPanel({ ctx, missions: MISI, api }).el);
  else side.push(labPanel([
    'Coba dorong peti dengan gaya kecil: apakah bergerak? Bandingkan dengan gesekan statis maksimum.',
    'Setelah bergerak, kurangi gaya hingga nol dan lihat benda melambat karena gesekan.',
    'Luncurkan mobil di es, kayu, dan karpet, lalu bandingkan jejak rem.',
    'Pada tarik tambang, cari selisih gaya minimum agar tali bergerak.']));
  side.push(h('section', { class: 'panel' }, h('h2', {}, 'Pengukuran'), readout), controls);
  root.replaceChildren(simLayout(stage, side));

  loop = ctx.createLoop({
    update,
    render() { draw(); drawGraph(); updateText(); }
  });
  loop.setPlaying(false);
  loop.start();
  syncPlay(); syncVisibility();
  if (ctx.mode === 'misi') {  }

  function updateText() {
    const N = mass() * G;
    const F = p.mode === 'dorong' ? p.F : (p.nR - p.nL) * PULL;
    out.F.textContent = `${fmt(F, 0)} N`;
    out.f.textContent = `${fmt(s.friction, 1)} N`;
    out.net.textContent = `${fmt(s.net, 1)} N`;
    out.a.textContent = `${fmt(s.a, 2)} m/s²`;
    out.v.textContent = `${fmt(s.v, 2)} m/s`;
    out.d.textContent = `${fmt(s.x - s.x0, 2)} m`;
    out.reg.textContent = s.winner ? `Tim ${s.winner} menang` : Math.abs(s.v) > 1e-4 ? 'Bergerak (gesekan kinetik)' : s.regime === 'statis' ? 'Diam (gesekan statis menahan)' : 'Mulai bergerak';
    out.fs.textContent = `${fmt(surf().muS * N, 1)} N`;
    out.t.textContent = `${fmt(s.t, 2)} s`;
    const desc = p.mode === 'dorong'
      ? `${OBJ[p.obj].nama} ${fmt(p.m, 0)} kilogram di permukaan ${surf().nama}. Gaya dorong ${fmt(p.F, 0)} newton. Kecepatan ${fmt(s.v, 2)} meter per detik, percepatan ${fmt(s.a, 2)}, jarak ${fmt(s.x - s.x0, 1)} meter.`
      : `Tarik tambang: tim kiri ${p.nL} orang, tim kanan ${p.nR} orang. Posisi bendera ${fmt(s.x, 2)} meter dari tengah.${s.winner ? ` Tim ${s.winner} menang.` : ''}`;
    if (desc !== lastDesc && Math.abs(s.t * 4 - Math.round(s.t * 4)) < 0.05 || !lastDesc) { canvas.setAttribute('aria-label', desc); lastDesc = desc; }
    const moving = Math.abs(s.v) > 1e-4;
    if (moving !== lastMoving) {
      lastMoving = moving;
      window.clearTimeout(moveTimer);
      moveTimer = window.setTimeout(() => { if (s.t > 0) statusEl.textContent = moving ? 'Benda mulai bergerak.' : 'Benda berhenti.'; }, 300);
    }
  }

  function groundPattern(y0, x0, x1) {
    g.fillStyle = col.sunken; g.fillRect(x0, y0, x1 - x0, H - y0);
    g.strokeStyle = col.gridStrong; g.lineWidth = 2;
    g.beginPath();
    if (p.surface === 'es') {
      for (let x = x0 - 40; x < x1; x += 34) { g.moveTo(x, y0 + 40); g.lineTo(x + 40, y0 + 4); }
    } else if (p.surface === 'kayu') {
      for (let y = y0 + 14; y < H; y += 18) { g.moveTo(x0, y); g.lineTo(x1, y); }
    } else {
      for (let x = x0; x < x1; x += 9) for (let y = y0 + 8; y < H; y += 14) { g.moveTo(x, y); g.lineTo(x, y + 5); }
    }
    g.stroke();
    g.strokeStyle = col.text; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
  }

  function drawObject(o, cx, base) {
    g.save();
    g.fillStyle = col.panel; g.strokeStyle = col.text; g.lineWidth = 3;
    const x = cx - o.w / 2, y = base - o.h;
    if (p.obj === 'mobil') {
      g.beginPath(); g.roundRect(x, y + 12, o.w, o.h - 20, 8); g.fill(); g.stroke();
      g.beginPath(); g.roundRect(x + 20, y, o.w - 40, 18, 6); g.fill(); g.stroke();
      for (const wx of [x + 18, x + o.w - 18]) { g.fillStyle = col.text; g.beginPath(); g.arc(wx, base - 6, 8, 0, Math.PI * 2); g.fill(); }
    } else {
      g.beginPath(); g.roundRect(x, y, o.w, o.h, 4); g.fill(); g.stroke();
      g.lineWidth = 2;
      g.beginPath();
      if (p.obj === 'peti') { g.moveTo(x, y); g.lineTo(x + o.w, base); g.moveTo(x + o.w, y); g.lineTo(x, base); }
      else { g.moveTo(x, y + 38); g.lineTo(x + o.w, y + 38); g.moveTo(x + o.w - 10, y + 12); g.lineTo(x + o.w - 10, y + 30); g.moveTo(x + o.w - 10, y + 48); g.lineTo(x + o.w - 10, y + 76); }
      g.stroke();
    }
    g.restore();
    g.fillStyle = col.text; g.font = '700 13px Inter, sans-serif'; g.textAlign = 'center';
    g.fillText(`${fmt(p.m, 0)} kg`, cx, p.obj === 'mobil' ? base - 24 : base - o.h + 18);
  }

  function drawPush() {
    const o = OBJ[p.obj];
    const camX = Math.max(0, s.x - 15);
    const sx = (xm) => 60 + (xm - camX) * PPM;
    groundPattern(GROUND, 0, W);
    g.fillStyle = col.text; g.font = '600 11px Inter, sans-serif'; g.textAlign = 'center';
    for (let m = Math.floor(camX); m < camX + W / PPM + 1; m++) {
      const x = sx(m); g.strokeStyle = col.text; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, GROUND); g.lineTo(x, GROUND + (m % 5 === 0 ? 14 : 6)); g.stroke();
      if (m % 5 === 0) g.fillText(`${m} m`, x, GROUND + 28);
    }
    g.strokeStyle = '#111'; g.lineWidth = 5; g.setLineDash([]);
    for (const k of skid) { g.beginPath(); g.moveTo(sx(k.a), GROUND + 4); g.lineTo(sx(k.b), GROUND + 4); g.stroke(); }
    if (skid.length) tag(g, 'jejak rem', sx(skid[0].a) + 4, GROUND + 56, col, { align: 'left', size: 11 });
    const cx = sx(s.x), top = GROUND - o.h;
    drawObject(o, cx, GROUND);
    tag(g, `Permukaan: ${surf().nama}`, W - 8, GROUND + 56, col, { align: 'right', size: 12, bold: true });
    const k = 0.2, cap = 150, cy = GROUND - o.h / 2;
    const L = (f) => Math.max(-cap, Math.min(cap, f * k));
    if (opts.arrows) {
      const dir = Math.sign(p.F) || 1;
      if (p.F !== 0) { arrow(g, cx - dir * o.w / 2, cy - 14, cx - dir * o.w / 2 + L(p.F), cy - 14, col.force, 5); tag(g, `F = ${fmt(p.F, 0)} N`, cx - dir * o.w / 2 + L(p.F), cy - 24, col, { size: 12 }); }
      if (Math.abs(s.friction) > 0.01) { const fx = s.friction; arrow(g, cx - Math.sign(fx) * o.w / 2, cy + 14, cx - Math.sign(fx) * o.w / 2 + L(fx), cy + 14, col.warn, 5); tag(g, `f = ${fmt(Math.abs(fx), 0)} N`, cx - Math.sign(fx) * o.w / 2 + L(fx), cy + 40, col, { size: 12 }); }
    }
    if (opts.sum && Math.abs(s.net) > 0.01) { arrow(g, cx, top - 22, cx + L(s.net), top - 22, col.torque, 6); tag(g, `ΣF = ${fmt(s.net, 0)} N`, cx + L(s.net), top - 34, col, { size: 12, bold: true }); }
    if (opts.vel && Math.abs(s.v) > 0.01) { const l = Math.max(-170, Math.min(170, s.v * 10)); arrow(g, cx, top - 56, cx + l, top - 56, col.ok, 5); tag(g, `v = ${fmt(s.v, 1)} m/s`, cx + l, top - 68, col, { size: 12 }); }
    if (opts.acc && Math.abs(s.a) > 0.01) { const l = Math.max(-170, Math.min(170, s.a * 14)); arrow(g, cx, top - 88, cx + l, top - 88, col.pos, 5); tag(g, `a = ${fmt(s.a, 2)} m/s²`, cx + l, top - 100, col, { size: 12 }); }
  }

  function drawFigure(x, dir, y) {
    g.strokeStyle = col.text; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.arc(x - dir * 8, y - 52, 8, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(x - dir * 8, y - 44); g.lineTo(x, y - 18); g.lineTo(x - dir * 14, y);
    g.moveTo(x, y - 18); g.lineTo(x + dir * 12, y); g.moveTo(x - dir * 6, y - 38); g.lineTo(x + dir * 14, y - 30); g.stroke();
  }

  function drawTug() {
    const sx = (xm) => 400 + xm * TUG_PPM;
    groundPattern(GROUND, 0, W);
    const winL = sx(-WIN), winR = sx(WIN);
    g.setLineDash([8, 6]); g.strokeStyle = col.text; g.lineWidth = 2;
    for (const x of [winL, winR]) { g.beginPath(); g.moveTo(x, 80); g.lineTo(x, GROUND); g.stroke(); }
    g.setLineDash([]);
    tag(g, 'garis menang kiri', winL, 70, col, { size: 11 }); tag(g, 'garis menang kanan', winR, 70, col, { size: 11 });
    const cx = sx(s.x), ry = GROUND - 30;
    for (let i = 0; i < p.nL; i++) drawFigure(cx - 90 - i * 46, 1, GROUND);
    for (let i = 0; i < p.nR; i++) drawFigure(cx + 90 + i * 46, -1, GROUND);
    const left = p.nL ? cx - 90 - (p.nL - 1) * 46 : cx - 40, right = p.nR ? cx + 90 + (p.nR - 1) * 46 : cx + 40;
    g.strokeStyle = col.plank; g.lineWidth = 5;
    g.beginPath(); g.moveTo(left, ry); g.lineTo(right, ry); g.stroke();
    g.fillStyle = col.force; g.strokeStyle = col.text; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx, ry); g.lineTo(cx, ry - 40); g.lineTo(cx + 26, ry - 30); g.lineTo(cx, ry - 20); g.closePath(); g.fill(); g.stroke();
    tag(g, `Tim kiri: ${p.nL} × 100 N = ${p.nL * PULL} N`, 20, 24, col, { align: 'left', size: 12, bold: true });
    tag(g, `Tim kanan: ${p.nR} × 100 N = ${p.nR * PULL} N`, W - 20, 24, col, { align: 'right', size: 12, bold: true });
    tag(g, `Permukaan: ${surf().nama}`, W - 8, GROUND + 56, col, { align: 'right', size: 12, bold: true });
    if (opts.arrows) {
      const k = 0.2;
      if (p.nL) arrow(g, cx, ry - 56, cx - p.nL * PULL * k, ry - 56, col.force, 5);
      if (p.nR) arrow(g, cx, ry - 70, cx + p.nR * PULL * k, ry - 70, col.torque, 5);
      if (Math.abs(s.friction) > 0.01) arrow(g, cx, ry + 20, cx + s.friction * k, ry + 20, col.warn, 5);
    }
    if (opts.sum) tag(g, `Selisih gaya ${fmt(Math.abs(p.nR - p.nL) * PULL, 0)} N · gesekan statis maks ${fmt(surf().muS * ROPE_M * G, 1)} N`, W / 2, 120, col, { size: 12, bold: true });
    if (s.winner) tag(g, `TIM ${s.winner.toUpperCase()} MENANG`, W / 2, 160, col, { size: 18, bold: true });
  }

  function draw() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = col.panel; g.fillRect(0, 0, W, H);
    if (p.mode === 'dorong') drawPush(); else drawTug();
  }

  function plot(x0, y0, w, hh, key, label, unit, color) {
    gg.strokeStyle = col.border; gg.lineWidth = 1; gg.strokeRect(x0, y0, w, hh);
    const tMax = Math.max(10, s.t), tMin = Math.max(0, tMax - 20);
    let lo = 0, hi = 1;
    for (const q of hist) { lo = Math.min(lo, q[key]); hi = Math.max(hi, q[key]); }
    if (key === 'v') { hi = Math.max(hi, 2); lo = Math.min(lo, 0); } else { hi = Math.max(hi, 5); }
    hi += (hi - lo) * 0.12;
    const sy = (v) => y0 + hh - ((v - lo) / (hi - lo)) * hh;
    const sxx = (t) => x0 + ((t - tMin) / (tMax - tMin)) * w;
    gg.strokeStyle = col.grid;
    for (let i = 0; i <= 4; i++) { const v = lo + ((hi - lo) * i) / 4; gg.beginPath(); gg.moveTo(x0, sy(v)); gg.lineTo(x0 + w, sy(v)); gg.stroke(); gg.fillStyle = col.muted; gg.font = '11px Inter, sans-serif'; gg.textAlign = 'right'; gg.fillText(fmt(v, hi - lo > 8 ? 0 : 1), x0 - 4, sy(v) + 4); }
    gg.fillStyle = col.text; gg.font = '700 12px Inter, sans-serif'; gg.textAlign = 'left';
    gg.fillText(`${label} (${unit}) terhadap waktu (s)`, x0 + 6, y0 + 15);
    gg.strokeStyle = color; gg.lineWidth = 3; gg.beginPath();
    let first = true;
    for (const q of hist) { if (q.t < tMin) continue; const X = sxx(q.t), Y = sy(q[key]); if (first) { gg.moveTo(X, Y); first = false; } else gg.lineTo(X, Y); }
    gg.stroke();
  }
  function drawGraph() {
    if (!opts.graph) return;
    gg.clearRect(0, 0, GW, GH);
    gg.fillStyle = col.panel; gg.fillRect(0, 0, GW, GH);
    plot(40, 12, 340, GH - 34, 'v', 'v', 'm/s', col.ok);
    plot(430, 12, 340, GH - 34, 'x', 'x', 'm', col.torque);
  }

  cleanup.push(() => loop.stop(), () => window.clearTimeout(moveTimer), watchEnv(() => { col = readColors(ctx.readToken); draw(); drawGraph(); }));
  draw(); drawGraph(); updateText();
  mount._cleanup = cleanup;
}

export function unmount() {
  if (mount._cleanup) mount._cleanup.forEach((fn) => fn());
  mount._cleanup = null;
}
