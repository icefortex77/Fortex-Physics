/** Simulasi Keseimbangan: papan jungkat-jungkit, torsi τ = m·g·x, dan 3 misi. */
import { h } from '../core/ui.js';
import { G } from '../physics/constants.js';
import {
  MAX_ANGLE, GRID_STEP, X_LIMIT, netTorque, sideTorques, torque, snapToGrid, stepBeam
} from '../physics/torque.js';
import {
  ensureCss, prepCanvas, pointerPos, slider, toggle, button, group, fmt, simLayout, labPanel,
  createMissionPanel, watchEnv, readColors, arrow, tag
} from './shared.js';

export const id = 'balance';
export const title = 'Keseimbangan';

const W = 800, H = 440, S = 80, PX = 400, PY = 240, PH = 14;
const MIN_GAP = 0.5;

const MISI = [
  {
    judul: 'Seimbangkan dengan dua beban', level: 'mudah',
    cerita: 'Pedagang itu bersumpah timbangannya jujur. Uji dulu papan ini: beban 10 kg sudah terkunci di 2 m sebelah kiri tumpu.',
    prediksi: {
      pertanyaan: 'Di mana beban 20 kg harus diletakkan (sebelah kanan) agar papan seimbang?',
      pilihan: ['0,5 m dari tumpu', '1 m dari tumpu', '2 m dari tumpu', '4 m dari tumpu'], benar: 1
    },
    tugas: 'Seret beban 20 kg dari laci ke papan (atau pilih dengan Tab lalu tekan Enter dan geser dengan panah). Atur posisinya sampai Στ = 0 dan papan datar.',
    petunjuk: [
      'Torsi = massa × g × jarak dari tumpu. Papan seimbang bila torsi kiri sama besar dengan torsi kanan.',
      'Sisi kiri: 10 × 2 = 20 (satuan kg·m). Sisi kanan: 20 × jarak. Cari jaraknya.'
    ],
    setup(a) { a.setLoads([{ m: 10, x: -2, fixed: true }, { m: 20 }, { m: 5 }]); },
    cek(a) {
      if (a.onPlank().length < 2) return { ok: false, pesan: 'Letakkan beban 20 kg di papan dulu.' };
      const t = a.net();
      return Math.abs(t) < 0.5 ? { ok: true } : { ok: false, pesan: `Papan belum seimbang: Στ = ${fmt(t, 1)} N·m. Geser bebannya.` };
    },
    penjelasan: 'Torsi bergantung pada massa DAN jarak dari tumpu. Beban 20 kg cukup di 1 m karena 20 × 1 = 10 × 2. Beban yang lebih berat boleh lebih dekat ke tumpu. Miskonsepsi umum: "beban yang lebih berat selalu menang". Yang menentukan adalah hasil kali massa dan lengan.'
  },
  {
    judul: 'Seimbangkan dengan tiga beban', level: 'sedang',
    cerita: 'Bukti kedua: beban 20 kg terkunci di 2 m kiri. Di laci ada beban 10 kg dan 5 kg untuk sisi kanan.',
    prediksi: {
      pertanyaan: 'Susunan mana yang membuat papan seimbang (beban 10 kg dan 5 kg di kanan)?',
      pilihan: ['10 kg di 3 m dan 5 kg di 2 m', '10 kg di 2 m dan 5 kg di 2 m', '10 kg di 3 m dan 5 kg di 3 m', '10 kg di 1 m dan 5 kg di 3 m'], benar: 0
    },
    tugas: 'Letakkan kedua beban di sisi kanan sampai Στ = 0. Bandingkan torsi kiri dan kanan di panel pengukuran.',
    petunjuk: [
      'Torsi kiri = 20 × 2 = 40 kg·m. Torsi kanan harus 40 kg·m juga.',
      'Jumlahkan torsi tiap beban di kanan: (10 × jarak₁) + (5 × jarak₂) = 40.'
    ],
    setup(a) { a.setLoads([{ m: 20, x: -2, fixed: true }, { m: 10 }, { m: 5 }]); },
    cek(a) {
      if (a.onPlank().length < 3) return { ok: false, pesan: 'Letakkan beban 10 kg dan 5 kg di papan.' };
      const t = a.net();
      return Math.abs(t) < 0.5 ? { ok: true } : { ok: false, pesan: `Belum seimbang: Στ = ${fmt(t, 1)} N·m.` };
    },
    penjelasan: 'Syarat keseimbangan rotasi: Στ = 0. Bila ada banyak beban, jumlahkan torsi tiap beban (kanan positif, kiri negatif). Di sini 10 × 3 + 5 × 2 = 40 = 20 × 2. Banyak susunan lain juga seimbang. Syaratnya hanya jumlah torsi nol.'
  },
  {
    judul: 'Timbang barang bukti misterius', level: 'sulit',
    cerita: 'Di TKP ditemukan kotak misterius. Massanya dirahasiakan, dan tidak ada timbangan. Tapi ada papan jungkat-jungkit dan beban bermassa pasti.',
    prediksi: {
      pertanyaan: 'Sebuah kotak di 2 m kiri seimbang dengan beban 10 kg di 3 m kanan. Berapa kira-kira massa kotak?',
      pilihan: ['7 kg', '10 kg', '15 kg', '30 kg'], benar: 2
    },
    tugas: 'Letakkan kotak misterius di papan, seimbangkan dengan beban pasti, lalu hitung massa kotak dari torsi. Isi hasilnya.',
    petunjuk: [
      'Saat seimbang: massa kotak × jaraknya = Σ(massa beban × jaraknya) di sisi lawan.',
      'Coba kotak di 1,25 m kiri dengan beban 10 kg di 1,5 m kanan, lalu hitung m = (10 × 1,5) / 1,25.'
    ],
    angka: { label: 'Massa kotak misterius', satuan: 'kg', benar: (a) => a.mystery().m, toleransi: 0.6 },
    setup(a) { a.setLoads([{ m: 12, hidden: true, label: 'Kotak misterius' }, { m: 5 }, { m: 10 }, { m: 20 }]); },
    cek(a) {
      const my = a.mystery();
      if (!my || my.x === null) return { ok: false, pesan: 'Letakkan kotak misterius di papan.' };
      if (a.onPlank().length < 2) return { ok: false, pesan: 'Tambahkan beban pasti di sisi lawan.' };
      const t = a.net();
      return Math.abs(t) < 0.5 ? { ok: true } : { ok: false, pesan: `Papan belum seimbang (Στ = ${fmt(t, 1)} N·m). Seimbangkan dulu agar hitunganmu valid.` };
    },
    penjelasan: 'Saat papan seimbang, torsi kotak sama dengan torsi beban pasti, jadi massa tak dikenal dapat dihitung: m = Σ(m·x) / x. Inilah prinsip timbangan tuas. Timbangan curang biasanya memanipulasi panjang lengannya, bukan massanya.'
  }
];

export function mount(root, ctx) {
  ensureCss();
  const cleanup = [];
  const { announce } = ctx;
  let col = readColors(ctx.readToken);
  let loads = [];
  let nid = 0;
  let beam = { theta: 0, omega: 0 };
  let sel = null;
  let drag = null;
  let opts = { arrows: true, torques: true, ruler: true, level: true, support: false };
  let lastCat = '';
  let catTimer = 0;
  let lastDesc = '';

  const size = (l) => 28 + Math.sqrt(l.m) * 5;
  const onPlank = () => loads.filter((l) => l.x !== null);
  const label = (l) => (l.hidden && !l.revealed ? 'Kotak misterius (massa ?)' : l.hidden ? `Kotak misterius (${fmt(l.m, 0)} kg)` : `${fmt(l.m, 0)} kg`);

  function freeNear(l, x) {
    const base = snapToGrid(x);
    const others = loads.filter((o) => o !== l && o.x !== null);
    for (let k = 0; k <= Math.round((2 * X_LIMIT) / GRID_STEP); k++) {
      for (const sgn of k === 0 ? [1] : [1, -1]) {
        const raw = base + sgn * k * GRID_STEP;
        const c = snapToGrid(raw);
        if (Math.abs(c - raw) > 1e-9) continue;
        if (others.every((o) => Math.abs(o.x - c) >= MIN_GAP - 1e-9)) return c;
      }
    }
    return null;
  }
  function place(l, x) {
    const c = freeNear(l, x);
    if (c === null) { announce('Papan penuh, tidak ada tempat kosong.'); return false; }
    l.x = c;
    return true;
  }
  function moveBy(l, dir) {
    let c = l.x;
    const others = loads.filter((o) => o !== l && o.x !== null);
    for (let i = 0; i < 40; i++) {
      c = snapToGrid(c + dir * GRID_STEP);
      if (Math.abs(c) >= X_LIMIT - 1e-9 && i > 0 && c === l.x) return false;
      if (others.every((o) => Math.abs(o.x - c) >= MIN_GAP - 1e-9)) { l.x = c; return true; }
      if (Math.abs(c) >= X_LIMIT) return false;
    }
    return false;
  }
  function sendToTray(l) { l.x = null; }

  const api = {
    setLoads(list) {
      loads = list.map((s) => ({
        id: `b${++nid}`, m: s.m, x: s.x === undefined ? null : s.x,
        hidden: Boolean(s.hidden), revealed: false, fixed: Boolean(s.fixed), name: s.label || null
      }));
      beam = { theta: 0, omega: 0 };
      sel = null;
      refreshAll();
    },
    onPlank, net: () => netTorque(onPlank()), mystery: () => loads.find((l) => l.hidden),
    afterSuccess() { const m = api.mystery(); if (m) { m.revealed = true; refreshAll(); } }
  };

  const canvas = h('canvas', {
    class: 'sim-canvas', width: W, height: H, role: 'img',
    'aria-label': 'Papan jungkat-jungkit. Memuat deskripsi.'
  });
  let g = prepCanvas(canvas, W, H);
  const chipsEl = h('div', { class: 'chips', role: 'group', 'aria-label': 'Daftar beban' });
  const help = h('p', { class: 'note help' },
    'Seret beban dari laci ke papan. Tanpa mouse: Tab ke beban, Enter untuk meletakkan, panah kiri/kanan untuk menggeser 0,25 m, Delete untuk mengembalikan ke laci.');
  const statusEl = h('p', { class: 'status', role: 'status', 'aria-live': 'polite' }, '');
  const rOut = {
    left: h('output', {}), right: h('output', {}), net: h('output', {}), angle: h('output', {})
  };
  const readout = h('dl', { class: 'readout', 'aria-label': 'Pengukuran torsi' },
    h('dt', {}, 'Torsi kiri (↺)'), h('dd', {}, rOut.left),
    h('dt', {}, 'Torsi kanan (↻)'), h('dd', {}, rOut.right),
    h('dt', {}, 'Total Στ'), h('dd', {}, rOut.net),
    h('dt', {}, 'Sudut papan'), h('dd', {}, rOut.angle));

  const tg = (label, key, checked = opts[key]) => toggle({ label, checked, onChange: (v) => { opts[key] = v; draw(); } }).el;
  const toggles = group('Tampilan',
    tg('Panah gaya berat', 'arrows'), tg('Nilai torsi', 'torques'), tg('Penggaris', 'ruler'),
    tg('Indikator level', 'level'), tg('Ganjal papan (tahan datar)', 'support', false));
  const actions = h('div', { class: 'btn-row' });
  let mysteryToggle = null;

  if (ctx.mode === 'lab') {
    mysteryToggle = toggle({
      label: 'Sertakan kotak misterius', checked: false,
      onChange: (v) => { labLoads(v); }
    });
    actions.append(
      button('Reset beban', () => { mysteryToggle.input.checked = false; labLoads(false); announce('Beban direset.'); }),
      button('Ungkap massa kotak', () => { const m = api.mystery(); if (m) { m.revealed = true; refreshAll(); announce(`Massa kotak misterius ${fmt(m.m, 0)} kg.`); } else announce('Kotak misterius belum disertakan.'); }));
  }

  const stage = h('div', {}, canvas, statusEl, help, chipsEl);
  const side = [];
  if (ctx.mode === 'misi') side.push(createMissionPanel({ ctx, missions: MISI, api }).el);
  else side.push(labPanel([
    'Seimbangkan papan: torsi kiri harus sama dengan torsi kanan.',
    'Coba satu beban berat dekat tumpu melawan beban ringan jauh dari tumpu.',
    'Nyalakan "Nilai torsi" dan "Penggaris" untuk melihat hitungannya.',
    'Sertakan kotak misterius, seimbangkan, lalu hitung massanya sebelum mengungkapnya.']));
  side.push(h('section', { class: 'panel' }, h('h2', {}, 'Pengukuran'), readout), toggles,
    mysteryToggle ? mysteryToggle.el : null, actions);
  root.replaceChildren(simLayout(stage, side));

  function labLoads(withMystery) {
    const list = [5, 5, 10, 10, 20, 20].map((m) => ({ m }));
    if (withMystery) list.unshift({ m: 3 + Math.floor(Math.random() * 28), hidden: true, label: 'Kotak misterius' });
    api.setLoads(list);
  }
  if (ctx.mode === 'lab') labLoads(false);

  function chipText(l) {
    const pos = l.x === null ? 'di laci' : `x = ${fmt(l.x, 2)} m`;
    return `${label(l)} · ${pos}${l.fixed ? ' · terkunci' : ''}`;
  }
  function renderChips() {
    const focusId = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.id : null;
    chipsEl.replaceChildren(...loads.map((l) => h('button', {
      type: 'button', class: ['chip', sel === l.id && 'is-sel', l.fixed && 'is-fixed'],
      dataset: { id: l.id }, 'aria-pressed': String(sel === l.id), 'aria-disabled': l.fixed ? 'true' : false,
      onClick: () => chipClick(l), onKeydown: (e) => chipKey(e, l)
    }, h('span', { class: 'chip__box', 'aria-hidden': 'true' }, l.hidden && !l.revealed ? '?' : fmt(l.m, 0)), chipText(l))));
    if (focusId) { const el = chipsEl.querySelector(`[data-id="${focusId}"]`); if (el) el.focus(); }
  }
  function chipClick(l) {
    sel = l.id;
    if (!l.fixed && l.x === null && place(l, 0)) announce(`${label(l)} diletakkan di ${fmt(l.x, 2)} meter.`);
    refreshAll();
  }
  function chipKey(e, l) {
    if (l.fixed) return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault();
      sel = l.id;
      if (l.x === null) place(l, 0);
      else moveBy(l, k === 'ArrowRight' ? 1 : -1);
      announce(`${fmt(l.x, 2)} meter dari tumpu`);
      refreshAll();
    } else if (k === 'Delete' || k === 'Backspace' || k === 'Escape') {
      e.preventDefault();
      sendToTray(l); announce(`${label(l)} dikembalikan ke laci.`); refreshAll();
    }
  }

  function trayPos(l) {
    const i = loads.filter((o) => o.x === null && o !== drag?.load).indexOf(l);
    return { x: 80 + i * 92, y: 398 };
  }
  function worldOf(l) {
    if (l.x === null) return trayPos(l);
    const lx = l.x * S, ly = -PH / 2 - size(l) / 2;
    const c = Math.cos(beam.theta), s = Math.sin(beam.theta);
    return { x: PX + lx * c - ly * s, y: PY + lx * s + ly * c };
  }

  function drawBox(l, cx, cy, rot) {
    const sz = size(l);
    g.save();
    g.translate(cx, cy); g.rotate(rot);
    g.fillStyle = l.hidden ? col.sunken : col.panel;
    g.strokeStyle = sel === l.id ? col.focus : col.text;
    g.lineWidth = sel === l.id ? 4 : 2;
    if (l.hidden) g.setLineDash([6, 4]);
    g.beginPath(); g.roundRect(-sz / 2, -sz / 2, sz, sz, 5); g.fill(); g.stroke();
    g.setLineDash([]);
    g.fillStyle = col.text;
    g.font = '700 15px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(l.hidden && !l.revealed ? '?' : `${fmt(l.m, 0)} kg`, 0, 0);
    if (l.fixed) { g.font = '12px Inter, sans-serif'; g.fillText('🔒', sz / 2 - 9, -sz / 2 + 10); }
    g.restore();
  }

  function draw() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = col.panel; g.fillRect(0, 0, W, H);
    g.fillStyle = col.sunken; g.fillRect(0, 346, W, 8);
    g.strokeStyle = col.gridStrong; g.lineWidth = 1;
    for (let x = -10; x < W; x += 16) { g.beginPath(); g.moveTo(x, 354); g.lineTo(x + 8, 346); g.stroke(); }
    g.setLineDash([8, 6]); g.strokeStyle = col.muted; g.lineWidth = 2;
    g.beginPath(); g.roundRect(14, 362, W - 28, 66, 8); g.stroke(); g.setLineDash([]);
    g.fillStyle = col.muted; g.font = '600 12px Inter, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
    g.fillText('LACI BARANG', W - 26, 378);
    g.fillStyle = col.pivot;
    g.beginPath(); g.moveTo(PX, PY); g.lineTo(PX - 46, 346); g.lineTo(PX + 46, 346); g.closePath(); g.fill();
    g.save(); g.translate(PX, PY); g.rotate(beam.theta);
    g.fillStyle = col.plank; g.strokeStyle = col.text; g.lineWidth = 2;
    g.beginPath(); g.roundRect(-4 * S, -PH / 2, 8 * S, PH, 3); g.fill(); g.stroke();
    g.strokeStyle = col.text; g.lineWidth = 1;
    for (let x = -3.75; x <= 3.76; x += GRID_STEP) {
      const major = Math.abs(x * 2 - Math.round(x * 2)) < 1e-6;
      g.beginPath(); g.moveTo(x * S, PH / 2); g.lineTo(x * S, PH / 2 + (major ? 7 : 3)); g.stroke();
    }
    if (opts.ruler) {
      g.fillStyle = col.text; g.font = '600 12px Inter, sans-serif'; g.textAlign = 'center';
      for (let x = -3; x <= 3; x++) g.fillText(x === 0 ? '0' : String(Math.abs(x)), x * S, PH / 2 + 21);
      g.fillText('m', 3.75 * S + 8, PH / 2 + 21);
    }
    g.restore();
    for (const l of loads) {
      if (l.x === null || l === drag?.load) continue;
      const w = worldOf(l);
      drawBox(l, w.x, w.y, beam.theta);
    }
    g.fillStyle = col.pivot; g.strokeStyle = col.panel; g.lineWidth = 3;
    g.beginPath(); g.arc(PX, PY, 9, 0, Math.PI * 2); g.fill(); g.stroke();
    for (const l of onPlank()) {
      if (l === drag?.load) continue;
      const w = worldOf(l);
      const sz = size(l);
      if (opts.arrows) {
        const len = Math.min(90, l.m * G * 0.45);
        arrow(g, w.x, w.y + sz / 2, w.x, w.y + sz / 2 + len, col.force, 3);
        tag(g, `${fmt(l.m * G, 0)} N`, w.x, w.y + sz / 2 + len + 18, col, { size: 12 });
      }
      if (opts.torques) {
        const t = torque(l.m, l.x);
        tag(g, `τ = ${t > 0 ? '+' : ''}${fmt(t, 0)} N·m`, w.x, w.y - sz / 2 - 8, col, { size: 12, bold: true });
      }
    }
    for (const l of loads) {
      if (l.x !== null || l === drag?.load) continue;
      const p = trayPos(l);
      drawBox(l, p.x, p.y, 0);
    }
    if (opts.level) {
      const flat = Math.abs(beam.theta) < 0.01;
      g.save(); g.translate(W / 2, 30);
      g.fillStyle = col.panel; g.strokeStyle = col.text; g.lineWidth = 2;
      g.beginPath(); g.roundRect(-90, -15, 180, 30, 15); g.fill(); g.stroke();
      g.strokeStyle = col.muted; g.beginPath(); g.moveTo(-8, -15); g.lineTo(-8, 15); g.moveTo(8, -15); g.lineTo(8, 15); g.stroke();
      const bx = Math.max(-1, Math.min(1, beam.theta / MAX_ANGLE)) * 70;
      g.fillStyle = flat ? col.ok : col.warn; g.beginPath(); g.arc(bx, 0, 9, 0, Math.PI * 2); g.fill();
      g.restore();
      tag(g, flat ? 'DATAR ✔' : `MIRING ${beam.theta > 0 ? '↘ kanan' : '↙ kiri'}`, W / 2, 68, col, { bold: true });
    }
    if (drag) drawBox(drag.load, drag.x + drag.dx, drag.y + drag.dy, 0);
  }

  function describe() {
    const on = onPlank();
    const parts = on.map((l) => `${label(l)} di ${fmt(l.x, 2)} meter`);
    const tilt = Math.abs(beam.theta) < 0.01 ? 'datar' : `miring ke ${beam.theta > 0 ? 'kanan' : 'kiri'} ${fmt(Math.abs(beam.theta) * 57.2958, 1)} derajat`;
    return `Papan jungkat-jungkit ${tilt}. ${on.length ? `Beban di papan: ${parts.join('; ')}.` : 'Belum ada beban di papan.'} Di laci ada ${loads.length - on.length} beban.`;
  }

  function updateReadouts() {
    const on = onPlank();
    const s = sideTorques(on);
    const net = netTorque(on);
    rOut.left.textContent = `${fmt(s.left, 1)} N·m`;
    rOut.right.textContent = `${fmt(s.right, 1)} N·m`;
    rOut.net.textContent = `${fmt(net, 1)} N·m`;
    rOut.angle.textContent = `${fmt(beam.theta * 57.2958, 1)}°`;
    const desc = describe();
    if (desc !== lastDesc) { canvas.setAttribute('aria-label', desc); lastDesc = desc; }
    const cat = !on.length ? 'kosong' : Math.abs(net) < 0.5 ? 'seimbang' : net > 0 ? 'kanan' : 'kiri';
    if (cat !== lastCat) {
      lastCat = cat;
      window.clearTimeout(catTimer);
      catTimer = window.setTimeout(() => {
        const txt = { kosong: '', seimbang: 'Papan seimbang. Στ = 0.', kanan: 'Sisi kanan lebih berat, papan miring ke kanan.', kiri: 'Sisi kiri lebih berat, papan miring ke kiri.' }[cat];
        statusEl.textContent = txt;
      }, 500);
    }
  }

  function refreshAll() { renderChips(); updateReadouts(); draw(); }

  function hit(p) {
    for (let i = loads.length - 1; i >= 0; i--) {
      const l = loads[i];
      const w = worldOf(l), sz = size(l) / 2 + 4;
      if (Math.abs(p.x - w.x) <= sz && Math.abs(p.y - w.y) <= sz) return l;
    }
    return null;
  }
  function onDown(e) {
    const p = pointerPos(canvas, e, W, H);
    const l = hit(p);
    if (!l) return;
    sel = l.id;
    if (l.fixed) { announce('Beban ini terkunci dan tidak bisa dipindahkan.'); refreshAll(); return; }
    const w = worldOf(l);
    drag = { load: l, x: p.x, y: p.y, dx: w.x - p.x, dy: w.y - p.y };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    e.preventDefault();
    draw();
  }
  function onMove(e) {
    if (!drag) return;
    const p = pointerPos(canvas, e, W, H);
    drag.x = p.x; drag.y = p.y;
    draw();
  }
  function onUp(e) {
    if (!drag) return;
    const l = drag.load;
    const p = pointerPos(canvas, e, W, H);
    const cx = p.x + drag.dx, cy = p.y + drag.dy;
    const c = Math.cos(beam.theta), s = Math.sin(beam.theta);
    const lx = (cx - PX) * c + (cy - PY) * s;
    const ly = -(cx - PX) * s + (cy - PY) * c;
    drag = null;
    canvas.style.cursor = '';
    if (ly > -150 && ly < 40 && Math.abs(lx) <= (X_LIMIT + 0.5) * S) {
      if (place(l, lx / S)) announce(`${label(l)} diletakkan di ${fmt(l.x, 2)} meter dari tumpu.`);
      else sendToTray(l);
    } else {
      if (l.x !== null) announce(`${label(l)} dikembalikan ke laci.`);
      sendToTray(l);
    }
    refreshAll();
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  let acc = 0;
  const loop = ctx.createLoop({
    update(dt) {
      if (opts.support) { beam = { theta: 0, omega: 0 }; return; }
      const r = stepBeam(beam, onPlank(), {}, dt);
      beam = { theta: r.theta, omega: r.omega };
    },
    render() {
      draw();
      acc++;
      if (acc % 6 === 0) updateReadouts();
    }
  });
  loop.start();

  cleanup.push(() => loop.stop(), () => window.clearTimeout(catTimer),
    watchEnv(() => { col = readColors(ctx.readToken); draw(); }));
  refreshAll();
  mount._cleanup = cleanup;
}

export function unmount() {
  if (mount._cleanup) mount._cleanup.forEach((fn) => fn());
  mount._cleanup = null;
}
