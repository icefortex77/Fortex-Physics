/** Simulasi Balon dan Listrik Statis: menggosok balon, polarisasi dinding, gaya Coulomb, serpihan kertas, dan balon kedua. */
import { h } from '../core/ui.js';
import { G } from '../physics/constants.js';
import { frictionForce } from '../physics/motion.js';
import {
  chargeC, netUnits, totalUnits, electronsFromRub, rub, coulombVector, coulombMagnitude, wallAttraction,
  inducedFraction, paperForce, stepParticle, RUB_RATE
} from '../physics/electrostatics.js';
import {
  ensureCss, prepCanvas, pointerPos, toggle, select, button, group, fmt, simLayout, labPanel,
  createMissionPanel, watchEnv, readColors, tag, clamp
} from './shared.js';

export const id = 'balloon';
export const title = 'Balon dan Listrik Statis';

const W = 800, H = 440, PPM = 400;
const R = 0.1, WALL_X = 1.85, FLOOR = 1.0;
const SW = { x0: 0.04, x1: 0.5, y0: 0.3, y1: 0.95 };
const SW_C = { x: 0.27, y: 0.62 };
const BM = 0.0025, B_DRAG = 0.01, PM = 0.0004, P_DRAG = 0.004, PR = 0.012;
const N_PAIRS_B = 30, N_PAIRS_S = 60;
const MINUS = '−';

const MISI = [
  {
    judul: 'Mengapa balon menempel?', level: 'mudah',
    cerita: 'Sebuah balon ditemukan menempel di dinding tanpa lem. Di bawahnya berserakan serpihan kertas. Pelakunya tidak meninggalkan sidik jari, hanya muatan listrik.',
    prediksi: {
      pertanyaan: 'Balon bermuatan negatif didekatkan ke dinding netral. Apa yang terjadi pada muatan di dinding?',
      pilihan: [
        'Muatan positif dinding bergeser mendekati balon (polarisasi)',
        'Seluruh dinding menjadi bermuatan positif',
        'Elektron berpindah dari balon ke dinding',
        'Tidak terjadi apa-apa pada dinding'
      ], benar: 0
    },
    tugas: 'Gosokkan balon ke sweater (seret di atasnya, atau tombol "Gosokkan ke sweater"), lalu tempelkan ke dinding. Tunggu sampai menempel diam sedikitnya 2 detik. Isi jumlah elektron berlebih pada balon.',
    petunjuk: [
      'Balon yang kurang bermuatan akan jatuh. Gosok lebih banyak sampai tarikan dinding cukup kuat menahan berat balon lewat gesekan.',
      'Nyalakan tampilan muatan "Selisih saja" untuk membaca kelebihan elektron dengan mudah.'
    ],
    angka: { label: 'Elektron berlebih pada balon', satuan: 'buah', benar: (a) => a.surplus(a.b1()), toleransi: 1.5 },
    setup(a) { a.reset(); a.setSecond(false); },
    cek(a) {
      return a.b1().stuckTime >= 1.5 ? { ok: true } : { ok: false, pesan: 'Balon belum menempel di dinding. Tambah muatan dengan menggosok, lalu tempelkan ke dinding dan tunggu 2 detik.' };
    },
    penjelasan: 'Balon yang bermuatan negatif mendorong elektron dinding menjauh, sehingga permukaan dinding dekat balon menjadi positif. Muatan lawan jenis yang lebih dekat menarik lebih kuat daripada muatan sejenis yang lebih jauh, jadi ada gaya tarik neto. Dinding tetap netral secara total. Gaya tarik ini menekan balon ke dinding, dan gesekan menahan beratnya. Miskonsepsi umum: "dinding bermuatan positif".'
  },
  {
    judul: 'Ke mana elektron pergi?', level: 'sedang',
    cerita: 'Balon dan sweater milik tersangka sama-sama netral sebelum digosok. Setelah digosok, keduanya bisa saling menarik. Siapa kehilangan, siapa mendapat?',
    prediksi: {
      pertanyaan: 'Setelah balon digosok ke sweater, bagaimana muatan balon dan sweater?',
      pilihan: ['Balon negatif, sweater positif', 'Balon positif, sweater negatif', 'Keduanya negatif', 'Keduanya tetap netral'], benar: 0
    },
    tugas: 'Gosok balon sampai punya sedikitnya 10 elektron berlebih. Lihat muatan balon dan sweater di panel pengukuran, lalu isi muatan TOTAL (balon + sweater).',
    petunjuk: [
      'Hanya elektron yang berpindah. Proton terikat di inti dan tidak berpindah.',
      'Jumlahkan muatan balon dan muatan sweater. Bandingkan dengan jumlah sebelum digosok.'
    ],
    angka: { label: 'Muatan total balon + sweater', satuan: 'satuan', benar: 0, toleransi: 0.01 },
    setup(a) { a.reset(); a.setSecond(false); },
    cek(a) {
      return a.surplus(a.b1()) >= 10 ? { ok: true } : { ok: false, pesan: 'Gosok balon dulu sampai punya sedikitnya 10 elektron berlebih.' };
    },
    penjelasan: 'Menggosok memindahkan elektron dari sweater ke balon. Balon kelebihan elektron (negatif), sweater kekurangan (positif). Jumlah muatan keduanya sama besar dan berlawanan, sehingga muatan total tetap nol. Inilah kekekalan muatan: muatan tidak tercipta atau musnah, hanya berpindah.'
  },
  {
    judul: 'Dua balon saling menolak', level: 'sulit',
    cerita: 'Dua balon ditemukan saling menjauh di TKP. Jarak antara keduanya menyimpan petunjuk tentang besar muatannya.',
    prediksi: {
      pertanyaan: 'Dua balon bermuatan negatif didekatkan. Bila jarak antar pusatnya dibuat setengah, gaya tolaknya menjadi...',
      pilihan: ['2 kali', '4 kali', '1/2 kali', 'tetap sama'], benar: 1
    },
    tugas: 'Gosok kedua balon sampai masing-masing sedikitnya 10 elektron berlebih, lalu dekatkan hingga terlihat tolak-menolak. Perhatikan gaya dan jarak di panel. Isi: berapa kali lipat gaya saat jarak menjadi setengah?',
    petunjuk: [
      'Gosok balon 1, lalu pilih balon 2 (tombol atau seret) dan gosok juga.',
      'Hukum Coulomb: F = k·q₁·q₂ / r². Bandingkan F pada r dan pada r/2.'
    ],
    angka: { label: 'Perbandingan gaya pada jarak setengah', satuan: 'kali', benar: 4, toleransi: 0.3 },
    setup(a) { a.reset(); a.setSecond(true); },
    cek(a) {
      if (!a.b2()) return { ok: false, pesan: 'Balon kedua belum ada.' };
      if (a.surplus(a.b1()) < 10 || a.surplus(a.b2()) < 10) return { ok: false, pesan: 'Gosok kedua balon sampai masing-masing punya sedikitnya 10 elektron berlebih.' };
      return a.maxRepel() > 0.0005 ? { ok: true } : { ok: false, pesan: 'Dekatkan kedua balon sampai terlihat saling menolak.' };
    },
    penjelasan: 'Gaya Coulomb berbanding terbalik dengan kuadrat jarak: F = k·q₁·q₂/r². Jarak setengah berarti (1/(1/2))² = 4 kali gaya. Muatan sejenis tolak-menolak, lawan jenis tarik-menarik. Karena gaya melemah cepat dengan jarak, balon yang berjauhan hampir tidak saling memengaruhi.'
  }
];

export function mount(root, ctx) {
  ensureCss();
  const cleanup = [];
  const { announce } = ctx;
  let col = readColors(ctx.readToken);
  let mode = 'all';
  let sweater = { pos: N_PAIRS_S, neg: N_PAIRS_S };
  let balloons = [];
  let bits = [];
  let sel = 0;
  let dragging = null;
  let maxRepel = 0;
  let lastDesc = '';
  let lastAnn = 0;

  const newBalloon = (n, x, y) => ({ n, x, y, vx: 0, vy: 0, pos: N_PAIRS_B, neg: N_PAIRS_B, stuck: false, stuckTime: 0, rubAcc: 0 });
  const surplus = (b) => b.neg - b.pos;
  const fmtU = (u) => (u > 0 ? '+' : u < 0 ? MINUS : '') + Math.abs(u);

  function resetAll() {
    sweater = { pos: N_PAIRS_S, neg: N_PAIRS_S };
    const had2 = balloons.length > 1;
    balloons = [newBalloon(1, 1.0, FLOOR - R)];
    if (had2) balloons.push(newBalloon(2, 1.3, FLOOR - R));
    bits = Array.from({ length: 8 }, (_, i) => ({ x: 1.0 + i * 0.08, y: FLOOR - PR, vx: 0, vy: 0, att: null, ang: (i * 37) % 180 }));
    sel = 0; maxRepel = 0;
    refresh();
  }

  function setSecond(on) {
    secondToggle.input.checked = on;
    if (on && balloons.length < 2) balloons.push(newBalloon(2, 1.3, FLOOR - R));
    if (!on && balloons.length > 1) {
      sweater = { pos: sweater.pos, neg: sweater.neg + surplus(balloons[1]) };
      balloons.pop();
      if (sel > 0) sel = 0;
    }
    refresh();
  }

  const inSweater = (x, y) => x <= SW.x1 + R * 0.8 && y >= SW.y0 - R * 0.5 && y <= SW.y1 + R * 0.5;
  function applyRub(b, dist) {
    b.rubAcc += dist;
    const n = electronsFromRub(b.rubAcc);
    if (n <= 0) return;
    b.rubAcc -= n / RUB_RATE;
    const r = rub(b, sweater, n);
    b.pos = r.balloon.pos; b.neg = r.balloon.neg; sweater = r.sweater;
    if (r.moved === 0) b.rubAcc = 0;
    const now = performance.now();
    if (now - lastAnn > 1500) {
      lastAnn = now;
      announce(r.moved === 0 ? `Balon ${b.n} sudah penuh muatan.` : `Balon ${b.n}: muatan ${fmtU(-surplus(b))}.`);
    }
  }
  function moveBalloon(b, nx, ny) {
    const x = clamp(nx, R, WALL_X - R), y = clamp(ny, R, FLOOR - R);
    const d = Math.hypot(x - b.x, y - b.y);
    if (inSweater(x, y) && inSweater(b.x, b.y)) applyRub(b, d);
    b.x = x; b.y = y; b.vx = 0; b.vy = 0; b.stuck = false; b.stuckTime = 0;
  }

  function update(dt) {
    balloons.forEach((b, i) => {
      if (dragging === b) return;
      const q = chargeC(b);
      let Fx = 0, Fy = BM * G;
      const o = balloons[1 - i];
      if (o) {
        const f = coulombVector(b, o, q, chargeC(o), 0.03, 0.5);
        Fx += f.x; Fy += f.y;
        if (surplus(b) >= 10 && surplus(o) >= 10) maxRepel = Math.max(maxRepel, coulombMagnitude(q, chargeC(o), Math.hypot(b.x - o.x, b.y - o.y), 0.03));
      }
      const fs = coulombVector(b, SW_C, q, chargeC(sweater), 0.15, 0.1);
      Fx += fs.x; Fy += fs.y;
      const D = WALL_X - b.x;
      if (q !== 0 && D > 0.01) Fx += wallAttraction(q, D);
      const atWall = b.x >= WALL_X - R - 1e-6;
      const atFloor = b.y >= FLOOR - R - 1e-6;
      const weightLike = Fy;
      b.stuck = false;
      if (atWall && Fx > 0) {
        const fr = frictionForce({ F: Fy, v: b.vy, m: BM, muS: 0.6, muK: 0.5, N: Fx });
        Fy = fr.net; Fx = 0; b.vx = 0;
        b.stuck = fr.regime === 'statis' && Math.abs(b.vy) < 1e-3 && !atFloor;
      }
      if (atFloor) {
        const fr = frictionForce({ F: Fx, v: b.vx, m: BM, muS: 0.5, muK: 0.4, N: Math.max(0, weightLike) });
        Fx = fr.net;
        if (Fy > 0) { Fy = 0; b.vy = 0; }
      }
      const r = stepParticle(b, { x: Fx, y: Fy }, BM, B_DRAG, dt);
      b.x = r.x; b.y = r.y; b.vx = r.vx; b.vy = r.vy;
      if (b.x < R) { b.x = R; b.vx = Math.max(0, b.vx); }
      if (b.x > WALL_X - R) { b.x = WALL_X - R; b.vx = Math.min(0, b.vx); }
      if (b.y < R) { b.y = R; b.vy = Math.max(0, b.vy); }
      if (b.y > FLOOR - R) { b.y = FLOOR - R; b.vy = Math.min(0, b.vy); }
      b.stuckTime = b.stuck ? b.stuckTime + dt : 0;
    });
    if (balloons.length > 1) {
      const [a, b] = balloons;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < 2 * R && d > 0) {
        const push = (2 * R - d) / 2;
        const ux = dx / d, uy = dy / d;
        if (dragging !== a) { a.x -= ux * push; a.y -= uy * push; }
        if (dragging !== b) { b.x += ux * push; b.y += uy * push; }
        a.vx = b.vx = a.vy = b.vy = 0;
      }
    }
    updateBits(dt);
  }

  function updateBits(dt) {
    const wBit = PM * G;
    for (const t of bits) {
      if (t.att) {
        const b = t.att;
        if (!balloons.includes(b) || paperForce(chargeC(b), R + PR) < wBit) { t.att = null; t.vx = 0; t.vy = 0; }
        else { t.x = b.x + (R + PR) * Math.cos(t.ang); t.y = b.y + (R + PR) * Math.sin(t.ang); continue; }
      }
      let Fx = 0, Fy = wBit;
      for (const b of balloons) {
        const dx = b.x - t.x, dy = b.y - t.y, r = Math.hypot(dx, dy);
        if (r === 0) continue;
        const f = paperForce(chargeC(b), r);
        Fx += (f * dx) / r; Fy += (f * dy) / r;
        if (r <= R + PR + 0.004 && f >= wBit) { t.att = b; t.ang = Math.atan2(t.y - b.y, t.x - b.x); }
        else if (r < R + PR) { t.x = b.x - (dx / r) * (R + PR); t.y = b.y - (dy / r) * (R + PR); }
      }
      if (t.att) continue;
      const atFloor = t.y >= FLOOR - PR - 1e-6;
      if (atFloor) {
        const fr = frictionForce({ F: Fx, v: t.vx, m: PM, muS: 0.6, muK: 0.5, N: Math.max(0, Fy) });
        Fx = fr.net;
        if (Fy > 0) { Fy = 0; t.vy = 0; }
      }
      const r = stepParticle(t, { x: Fx, y: Fy }, PM, P_DRAG, dt);
      t.x = clamp(r.x, PR, WALL_X - PR); t.y = Math.min(r.y, FLOOR - PR); t.vx = r.vx; t.vy = r.vy;
      if (t.y >= FLOOR - PR && t.vy > 0) t.vy = 0;
    }
  }

  const canvas = h('canvas', { class: 'sim-canvas', width: W, height: H, role: 'img', 'aria-label': 'Balon, sweater, dinding, dan serpihan kertas. Memuat deskripsi.' });
  let g = prepCanvas(canvas, W, H);
  const statusEl = h('p', { class: 'status', role: 'status', 'aria-live': 'polite' }, '');
  const out = {};
  const rows = [['b1', 'Muatan balon 1'], ['b2', 'Muatan balon 2'], ['sw', 'Muatan sweater'], ['tot', 'Muatan total'], ['st', 'Keadaan balon 1'], ['d', 'Jarak antar balon'], ['f', 'Gaya Coulomb antar balon']];
  const readout = h('dl', { class: 'readout', 'aria-label': 'Pengukuran muatan' });
  for (const [k, l] of rows) { out[k] = h('output', {}); readout.append(h('dt', {}, l), h('dd', {}, out[k])); }

  const modeSel = select({
    label: 'Tampilan muatan', value: mode,
    options: [{ value: 'all', text: 'Semua muatan' }, { value: 'diff', text: 'Selisih saja' }, { value: 'none', text: 'Tidak ada' }],
    onChange: (v) => { mode = v; draw(); }
  });
  const secondToggle = toggle({ label: 'Tambahkan balon kedua', checked: false, onChange: (v) => setSecond(v) });

  const selBtns = h('div', { class: 'chips', role: 'group', 'aria-label': 'Pilih balon' });
  function renderSel() {
    selBtns.replaceChildren(...balloons.map((b, i) => h('button', {
      type: 'button', class: ['chip', sel === i && 'is-sel'], 'aria-pressed': String(sel === i),
      onClick: () => { sel = i; renderSel(); draw(); },
      onKeydown: (e) => keyMove(e, b, i)
    }, `Balon ${b.n}: ${fmtU(-surplus(b))} muatan`)));
  }
  function keyMove(e, b, i) {
    const step = e.shiftKey ? 0.12 : 0.03;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    sel = i;
    const focusIdx = i;
    moveBalloon(b, b.x + d[0], b.y + d[1]);
    refresh();
    selBtns.children[focusIdx]?.focus();
  }

  const rubBtn = button('Gosokkan ke sweater', () => {
    const b = balloons[sel];
    b.x = SW.x1 - 0.04; b.y = 0.62; b.vx = b.vy = 0; b.stuck = false;
    applyRub(b, 0.4);
    refresh();
    announce(`Balon ${b.n} digosok. Muatan ${fmtU(-surplus(b))}.`);
  });
  const wallBtn = button('Tempelkan ke dinding', () => {
    const b = balloons[sel];
    b.x = WALL_X - R; b.y = clamp(b.y, R, FLOOR - R - 0.2); b.vx = b.vy = 0;
    announce(`Balon ${b.n} ditempelkan ke dinding.`);
    refresh();
  });
  const releaseBtn = button('Lepas dari dinding', () => {
    const b = balloons[sel];
    b.x = WALL_X - R - 0.12; b.vx = -0.05; b.vy = 0; b.stuck = false; b.stuckTime = 0;
    announce(`Balon ${b.n} dilepas dari dinding.`);
    refresh();
  });
  const resetBtn = button('Reset', () => { resetAll(); announce('Simulasi direset. Semua benda netral.'); });

  const api = {
    b1: () => balloons[0], b2: () => balloons[1], surplus, reset: resetAll, setSecond,
    maxRepel: () => maxRepel, total: () => totalUnits(...balloons, sweater)
  };

  const stage = h('div', {}, canvas, statusEl, h('p', { class: 'note help' },
    'Seret balon dengan mouse atau jari. Tanpa mouse: pilih balon di bawah, gerakkan dengan tombol panah (Shift = lebih jauh), atau pakai tombol aksi.'), selBtns);
  const side = [];
  if (ctx.mode === 'misi') side.push(createMissionPanel({ ctx, missions: MISI, api }).el);
  else side.push(labPanel([
    'Seret balon bolak-balik di atas sweater: makin jauh digosok, makin banyak elektron berpindah (ada batas maksimum).',
    'Tempelkan balon bermuatan ke dinding netral, lalu lepaskan. Lihat muatan di dinding bergeser.',
    'Dekatkan balon bermuatan ke serpihan kertas. Coba juga dengan balon netral.',
    'Tambahkan balon kedua, gosok keduanya, lalu dekatkan: muatan sejenis tolak-menolak.']));
  side.push(h('section', { class: 'panel' }, h('h2', {}, 'Pengukuran'), readout),
    group('Pengaturan', modeSel.el, secondToggle.el),
    group('Aksi (alternatif keyboard)', h('div', { class: 'btn-row' }, rubBtn, wallBtn, releaseBtn, resetBtn)));
  root.replaceChildren(simLayout(stage, side));

  function updateText() {
    const b1 = balloons[0], b2 = balloons[1];
    out.b1.textContent = `${fmtU(-surplus(b1))} (${Math.abs(surplus(b1))} elektron ${surplus(b1) >= 0 ? 'berlebih' : 'kurang'})`;
    out.b2.textContent = b2 ? `${fmtU(-surplus(b2))} (${Math.abs(surplus(b2))} elektron ${surplus(b2) >= 0 ? 'berlebih' : 'kurang'})` : 'tidak ada';
    out.sw.textContent = `${fmtU(netUnits(sweater))}`;
    out.tot.textContent = `${totalUnits(...balloons, sweater)} (tetap)`;
    out.st.textContent = b1.stuck ? 'Menempel di dinding' : dragging === b1 ? 'Sedang dipegang' : b1.y >= FLOOR - R - 0.001 ? 'Di lantai' : 'Bebas';
    if (b2) {
      const d = Math.hypot(b1.x - b2.x, b1.y - b2.y);
      out.d.textContent = `${fmt(d, 2)} m`;
      out.f.textContent = `${fmt(coulombMagnitude(chargeC(b1), chargeC(b2), d, 0.03) * 1000, 2)} mN ${chargeC(b1) * chargeC(b2) > 0 ? '(tolak)' : chargeC(b1) * chargeC(b2) < 0 ? '(tarik)' : ''}`;
    } else { out.d.textContent = '-'; out.f.textContent = '-'; }
    const desc = `Balon 1 bermuatan ${fmtU(-surplus(b1))}${b1.stuck ? ', menempel di dinding' : ''}. ${b2 ? `Balon 2 bermuatan ${fmtU(-surplus(b2))}. ` : ''}Sweater bermuatan ${fmtU(netUnits(sweater))}. ${bits.filter((t) => t.att).length} dari 8 serpihan kertas menempel pada balon.`;
    if (desc !== lastDesc) { lastDesc = desc; canvas.setAttribute('aria-label', desc); }
  }
  let lastStuck = false;
  function refresh() { renderSel(); updateText(); draw(); }

  function px(m) { return m * PPM; }
  function glyph(x, y, sign, color) {
    g.strokeStyle = color; g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y);
    if (sign > 0) { g.moveTo(x, y - 3); g.lineTo(x, y + 3); }
    g.stroke();
  }
  function spiral(i, radius) {
    const r = radius * Math.sqrt((i + 0.5) / 120);
    const a = i * 2.39996;
    return [r * Math.cos(a), r * Math.sin(a)];
  }
  function drawBalloon(b, i) {
    const cx = px(b.x), cy = px(b.y), rr = px(R);
    g.save();
    g.fillStyle = col.panel; g.strokeStyle = col.text; g.lineWidth = 3;
    g.beginPath(); g.ellipse(cx, cy, rr * 0.93, rr, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = col.text;
    g.beginPath(); g.moveTo(cx, cy + rr); g.lineTo(cx - 6, cy + rr + 9); g.lineTo(cx + 6, cy + rr + 9); g.closePath(); g.fill();
    if (sel === i) {
      g.setLineDash([6, 5]); g.strokeStyle = col.focus; g.lineWidth = 3;
      g.beginPath(); g.ellipse(cx, cy, rr + 7, rr + 7, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    }
    g.restore();
    if (mode === 'all') {
      for (let k = 0; k < b.pos; k++) { const [dx, dy] = spiral(2 * k, rr * 0.82); glyph(cx + dx, cy + dy, 1, col.pos); }
      for (let k = 0; k < b.neg; k++) { const [dx, dy] = spiral(2 * k + 1, rr * 0.82); glyph(cx + dx, cy + dy, -1, col.neg); }
    } else if (mode === 'diff') {
      const s = surplus(b);
      for (let k = 0; k < Math.abs(s); k++) { const [dx, dy] = spiral(k * 2, rr * 0.82); glyph(cx + dx, cy + dy, s < 0 ? 1 : -1, s < 0 ? col.pos : col.neg); }
    }
    tag(g, `Balon ${b.n}`, cx, cy - rr - 10, col, { size: 12, bold: true });
    if (b.stuck) tag(g, 'menempel', cx, cy + rr + 28, col, { size: 11 });
  }
  function drawWall() {
    g.fillStyle = col.sunken; g.fillRect(px(WALL_X), 0, W - px(WALL_X), px(FLOOR));
    g.strokeStyle = col.text; g.lineWidth = 3;
    g.beginPath(); g.moveTo(px(WALL_X), 0); g.lineTo(px(WALL_X), px(FLOOR)); g.stroke();
    g.strokeStyle = col.gridStrong; g.lineWidth = 1;
    for (let y = 0; y < px(FLOOR); y += 28) { g.beginPath(); g.moveTo(px(WALL_X) + 4, y); g.lineTo(W, y); g.stroke(); }
    tag(g, 'Dinding netral', W - 6, 16, col, { align: 'right', size: 11, bold: true });
    if (mode === 'none') return;
    for (let y = 22; y < px(FLOOR); y += 28) {
      let ind = 0;
      for (const b of balloons) {
        const q = chargeC(b);
        if (q === 0) continue;
        const dy = (y / PPM - b.y) / 0.2;
        ind += -Math.sign(q) * inducedFraction(q, WALL_X - b.x) * Math.exp(-dy * dy);
      }
      const xp = px(WALL_X) + 14 - ind * 14, xn = px(WALL_X) + 40 + ind * 8;
      if (mode === 'all') { glyph(xp, y, 1, col.pos); glyph(xn, y, -1, col.neg); }
      else if (Math.abs(ind) > 0.12) { if (ind > 0) glyph(xp, y, 1, col.pos); else glyph(xn, y, -1, col.neg); }
    }
  }
  function drawSweater() {
    const x0 = px(SW.x0), y0 = px(SW.y0), w = px(SW.x1 - SW.x0), hh = px(SW.y1 - SW.y0);
    g.save();
    g.fillStyle = col.sunken; g.strokeStyle = col.text; g.lineWidth = 3;
    g.beginPath(); g.roundRect(x0, y0, w, hh, 14); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(x0, y0, w, hh, 14); g.clip();
    g.strokeStyle = col.grid; g.lineWidth = 2;
    for (let y = y0 + 8; y < y0 + hh; y += 10) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); }
    g.restore();
    tag(g, 'Sweater', x0 + w / 2, y0 - 8, col, { size: 12, bold: true });
    const at = (k) => [x0 + 12 + (k % 13) * 13.5, y0 + 14 + Math.floor(k / 13) * 13.5];
    if (mode === 'all') {
      for (let k = 0; k < sweater.pos; k++) { const [x, y] = at(2 * k); glyph(x, y, 1, col.pos); }
      for (let k = 0; k < sweater.neg; k++) { const [x, y] = at(2 * k + 1); glyph(x, y, -1, col.neg); }
    } else if (mode === 'diff') {
      const n = netUnits(sweater);
      for (let k = 0; k < Math.abs(n); k++) { const [x, y] = at(k); glyph(x, y, n > 0 ? 1 : -1, n > 0 ? col.pos : col.neg); }
    }
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = col.panel; g.fillRect(0, 0, W, H);
    drawWall();
    g.fillStyle = col.sunken; g.fillRect(0, px(FLOOR), W, H - px(FLOOR));
    g.strokeStyle = col.text; g.lineWidth = 3; g.beginPath(); g.moveTo(0, px(FLOOR)); g.lineTo(W, px(FLOOR)); g.stroke();
    tag(g, 'Lantai', 50, px(FLOOR) + 28, col, { size: 11 });
    drawSweater();
    for (const t of bits) {
      g.save(); g.translate(px(t.x), px(t.y)); g.rotate(t.att ? t.ang + Math.PI / 2 : (t.ang * Math.PI) / 180);
      g.fillStyle = col.panel; g.strokeStyle = col.text; g.lineWidth = 1.5;
      g.fillRect(-6, -3, 12, 6); g.strokeRect(-6, -3, 12, 6); g.restore();
    }
    balloons.forEach(drawBalloon);
  }

  let lastPos = null;
  canvas.addEventListener('pointerdown', (e) => {
    const p = pointerPos(canvas, e, W, H);
    let best = -1, bd = Infinity;
    balloons.forEach((b, i) => { const d = Math.hypot(p.x - px(b.x), p.y - px(b.y)); if (d <= px(R) + 8 && d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    sel = best; dragging = balloons[best]; lastPos = p;
    dragging.vx = dragging.vy = 0; dragging.stuck = false; dragging.stuckTime = 0;
    canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
    e.preventDefault(); renderSel();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const p = pointerPos(canvas, e, W, H);
    moveBalloon(dragging, p.x / PPM, p.y / PPM);
    lastPos = p;
    updateText(); draw();
  });
  const endDrag = () => { if (dragging) { dragging = null; canvas.style.cursor = ''; refresh(); } };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  let frame = 0;
  const loop = ctx.createLoop({
    update,
    render() {
      draw();
      if (++frame % 6 === 0) {
        updateText();
        const st = balloons[0].stuck;
        if (st !== lastStuck) {
          lastStuck = st;
          statusEl.textContent = st ? 'Balon 1 menempel di dinding.' : 'Balon 1 tidak lagi menempel.';
        }
      }
    }
  });

  resetAll();
  if (ctx.mode === 'lab') setSecond(false);
  loop.start();
  cleanup.push(() => loop.stop(), watchEnv(() => { col = readColors(ctx.readToken); draw(); }));
  mount._cleanup = cleanup;
}

export function unmount() {
  if (mount._cleanup) mount._cleanup.forEach((fn) => fn());
  mount._cleanup = null;
}
