/** Helper bersama modul simulasi: CSS, canvas, kontrol, dan mesin misi (prediksi → eksperimen → barang bukti → penjelasan). */
import { h } from '../core/ui.js';
import { playSound } from '../core/sound.js';
import { announce } from '../core/a11y.js';
import { LEVEL_LABEL, LEVEL_STARS, MISSIONS_PER_CASE } from '../core/cases.js';
import { MAX_HINTS, HINT_PENALTY, hitungPoin } from '../core/store.js';

let uidN = 0;
export const uid = (p = 'id') => `${p}-${++uidN}`;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Format angka gaya Indonesia (koma desimal). */
export function fmt(n, d = 1) {
  if (!Number.isFinite(n)) return '∞';
  const v = Math.abs(n) < 0.5 * 10 ** -d ? 0 : n;
  return v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
}

/** Muat css/sims.css sekali. */
export function ensureCss() {
  if (document.getElementById('sims-css')) return;
  document.head.append(h('link', {
    id: 'sims-css', rel: 'stylesheet', href: new URL('../../css/sims.css', import.meta.url).href
  }));
}

/** Siapkan canvas beresolusi tinggi dengan koordinat logis W×H. */
export function prepCanvas(canvas, W, H) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return g;
}

/** Posisi pointer dalam koordinat logis canvas. */
export function pointerPos(canvas, e, W, H) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
}

/** Warna gambar dari design tokens (dibaca ulang saat tema berganti). */
export function readColors(readToken) {
  const t = (n) => readToken(n);
  return {
    panel: t('--bg-panel'), sunken: t('--bg-sunken'), work: t('--bg-work'), text: t('--text'), muted: t('--text-muted'),
    border: t('--border'), plank: t('--sim-plank'), pivot: t('--sim-pivot'), force: t('--sim-force'),
    torque: t('--sim-torque'), pos: t('--sim-charge-pos'), neg: t('--sim-charge-neg'), grid: t('--sim-grid'),
    gridStrong: t('--sim-grid-strong'), ok: t('--ok'), warn: t('--warn'), focus: t('--focus-ring'), info: t('--info')
  };
}

/** Panah di canvas. */
export function arrow(g, x1, y1, x2, y2, color, w = 3) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const hs = Math.min(11, len * 0.6);
  g.save();
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * hs * 0.6, y2 - Math.sin(a) * hs * 0.6); g.stroke();
  g.beginPath(); g.moveTo(x2, y2);
  g.lineTo(x2 - hs * Math.cos(a - 0.45), y2 - hs * Math.sin(a - 0.45));
  g.lineTo(x2 - hs * Math.cos(a + 0.45), y2 - hs * Math.sin(a + 0.45));
  g.closePath(); g.fill();
  g.restore();
}

/** Label teks berlatar (kontras tinggi di atas gambar). */
export function tag(g, text, x, y, c, { align = 'center', bold = false, size = 13 } = {}) {
  g.save();
  g.font = `${bold ? '700 ' : '600 '}${size}px Inter, system-ui, sans-serif`;
  const w = g.measureText(text).width + 10;
  const x0 = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w;
  g.fillStyle = c.panel; g.strokeStyle = c.border; g.lineWidth = 1;
  g.beginPath(); g.roundRect(x0, y - size - 1, w, size + 8, 4); g.fill(); g.stroke();
  g.fillStyle = c.text; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillText(text, x0 + 5, y + 2);
  g.restore();
}

/** Slider dengan label dan keluaran nilai (keyboard bawaan input range). */
export function slider({ label, min, max, step, value, unit = '', digits = 0, onInput }) {
  const id = uid('sl');
  const input = h('input', { type: 'range', id, min, max, step, value });
  const out = h('output', { for: id, class: 'ctl__out' });
  const show = () => {
    out.textContent = `${fmt(Number(input.value), digits)} ${unit}`.trim();
    input.setAttribute('aria-valuetext', out.textContent);
  };
  input.addEventListener('input', () => { show(); if (onInput) onInput(Number(input.value)); });
  show();
  return {
    el: h('div', { class: 'ctl' }, h('label', { for: id }, label), input, out),
    input,
    set(v) { input.value = v; show(); },
    get() { return Number(input.value); }
  };
}

/** Kotak centang dengan label. */
export function toggle({ label, checked = false, onChange }) {
  const id = uid('tg');
  const input = h('input', { type: 'checkbox', id, checked });
  input.addEventListener('change', () => onChange && onChange(input.checked));
  return { el: h('div', { class: 'ctl ctl--check' }, input, h('label', { for: id }, label)), input };
}

/** Pilihan (select) dengan label. */
export function select({ label, options, value, onChange }) {
  const id = uid('se');
  const input = h('select', { id }, options.map((o) =>
    h('option', { value: o.value, selected: o.value === value }, o.text)));
  input.addEventListener('change', () => onChange && onChange(input.value));
  return { el: h('div', { class: 'ctl ctl--select' }, h('label', { for: id }, label), input), input };
}

/** Tombol biasa. */
export function button(text, onClick, cls = 'btn btn--secondary') {
  return h('button', { type: 'button', class: cls, onClick }, text);
}

/** Kelompok kontrol berjudul (fieldset). */
export function group(title, ...children) {
  return h('fieldset', { class: 'ctl-group' }, h('legend', {}, title), children);
}

/** Tata letak dua kolom: panggung + panel samping. */
export function simLayout(stage, side) {
  return h('div', { class: 'sim-layout' },
    h('div', { class: 'sim-stage' }, stage),
    h('aside', { class: 'sim-side', 'aria-label': 'Panel samping' }, side));
}

/** Panel catatan untuk Mode Lab Bebas. */
export function labPanel(tips) {
  return h('section', { class: 'panel lab-tips' },
    h('h2', {}, 'Catatan lab'),
    h('ul', {}, tips.map((t) => h('li', {}, t))));
}

/** Dengarkan perubahan tema atau gerak; mengembalikan fungsi pelepas. */
export function watchEnv(fn) {
  window.addEventListener('fortex:themechange', fn);
  window.addEventListener('fortex:motionchange', fn);
  return () => {
    window.removeEventListener('fortex:themechange', fn);
    window.removeEventListener('fortex:motionchange', fn);
  };
}

/** Mesin misi: prediksi → eksperimen (petunjuk bertahap) → pemeriksaan → penjelasan. */
export function createMissionPanel({ ctx, missions, api }) {
  const n = ctx.misiIndex;
  const M = missions[n - 1];
  const st = { phase: 'predict', picked: null, hints: 0, predOk: false, msg: '', answer: '', result: null };
  const el = h('section', { class: 'panel mission', 'aria-labelledby': 'mission-title' });
  M.setup(api);

  const head = () => h('div', { class: 'mission__head' },
    h('p', { class: 'note kicker' }, `Misi ${n} · ${LEVEL_LABEL[M.level]} ${LEVEL_STARS[M.level]}`),
    h('h2', { id: 'mission-title', tabindex: '-1' }, M.judul),
    h('p', { class: 'note' }, M.cerita));

  function render(focusSel = '#mission-title') {
    const parts = [head()];
    if (st.phase === 'predict') parts.push(predictView());
    else if (st.phase === 'experiment') parts.push(experimentView());
    else parts.push(doneView());
    el.replaceChildren(...parts);
    const t = focusSel ? el.querySelector(focusSel) : null;
    if (t) t.focus();
  }

  function predictView() {
    const name = uid('pred');
    const p = M.prediksi;
    return h('form', { class: 'mission__block', onSubmit: (e) => { e.preventDefault(); lockPrediction(); } },
      h('fieldset', { class: 'choices' },
        h('legend', {}, `Langkah 1 · Prediksi: ${p.pertanyaan}`),
        p.pilihan.map((txt, i) => h('label', { class: 'choice' },
          h('input', { type: 'radio', name, value: String(i), checked: st.picked === i,
            onChange: () => { st.picked = i; } }),
          h('span', {}, txt)))),
      st.msg ? h('p', { class: 'feedback feedback--warn', role: 'status' }, st.msg) : null,
      h('button', { type: 'submit', class: 'btn btn--primary' }, 'Kunci prediksi'));
  }

  function lockPrediction() {
    if (st.picked === null) { st.msg = 'Pilih satu jawaban dulu sebelum mengunci prediksi.'; render('.choice input'); return; }
    st.predOk = st.picked === M.prediksi.benar;
    st.phase = 'experiment';
    st.msg = st.predOk
      ? '✔ Prediksi tercatat dan sesuai teori. Buktikan lewat eksperimen.'
      : '✖ Prediksi belum tepat. Tetap jalankan eksperimen untuk melihat alasannya.';
    playSound('klik');
    announce(st.msg);
    render('#mission-title');
  }

  function experimentView() {
    const maxHints = Math.min(MAX_HINTS, M.petunjuk.length);
    const ansId = uid('ans');
    return h('div', { class: 'mission__block' },
      h('p', { class: ['feedback', st.predOk ? 'feedback--ok' : 'feedback--warn'] }, st.msg),
      h('h3', {}, 'Langkah 2 · Eksperimen'),
      h('p', {}, M.tugas),
      st.hints > 0 ? h('ol', { class: 'hints' }, M.petunjuk.slice(0, st.hints).map((t) => h('li', {}, t))) : null,
      h('button', {
        type: 'button', class: 'btn btn--secondary', disabled: st.hints >= maxHints,
        onClick: () => { st.hints++; announce(`Petunjuk ${st.hints}: ${M.petunjuk[st.hints - 1]}`); render('.hints li:last-child'); }
      }, st.hints >= maxHints ? 'Petunjuk habis' : `Buka petunjuk (−${HINT_PENALTY} poin)`),
      h('h3', {}, 'Langkah 3 · Barang bukti'),
      M.angka ? h('div', { class: 'ctl ctl--answer' },
        h('label', { for: ansId }, `${M.angka.label} (${M.angka.satuan})`),
        h('input', { id: ansId, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: st.answer,
          onInput: (e) => { st.answer = e.target.value; } })) : null,
      h('button', { type: 'button', id: 'btn-cek', class: 'btn btn--primary', onClick: check }, 'Periksa barang bukti'),
      h('p', { class: ['feedback', 'feedback--warn'], role: 'status', id: 'cek-msg' }, st.result || ''));
  }

  function check() {
    const res = M.cek(api);
    if (!res.ok) return fail(res.pesan || 'Keadaan simulasi belum memenuhi syarat misi.');
    if (M.angka) {
      const raw = st.answer.trim().replace(',', '.');
      const val = Number(raw);
      if (raw === '' || !Number.isFinite(val)) return fail('Isi angka hasil pengukuranmu dulu.');
      const target = typeof M.angka.benar === 'function' ? M.angka.benar(api) : M.angka.benar;
      if (Math.abs(val - target) > M.angka.toleransi) {
        return fail('Angkamu belum sesuai dengan hasil eksperimen. Baca ulang nilai di panel pengukuran, lalu coba lagi.');
      }
    }
    success();
  }

  function fail(msg) {
    st.result = msg;
    playSound('salah');
    announce(msg);
    const box = el.querySelector('#cek-msg');
    if (box) box.textContent = msg;
  }

  function success() {
    st.phase = 'done';
    if (st.predOk) {
      const r = ctx.store.completeMission(ctx.kasus.id, n, { hintsUsed: st.hints });
      st.result = hitungPoin(M.level, st.hints);
      playSound('lencana');
      announce(`Barang bukti terkumpul. Lencana dan ${st.result} poin diraih.`, { assertive: true });
      if (r && r.caseSolved) ctx.notify(`Kasus "${ctx.kasus.judul}" TERPECAHKAN!`, { tone: 'ok' });
      if (api.afterSuccess) api.afterSuccess();
    } else {
      playSound('benar');
      announce('Eksperimen terbukti, tetapi prediksimu belum tepat. Baca penjelasan lalu ulangi misi.');
    }
    render('#mission-title');
  }

  function doneView() {
    const next = n < MISSIONS_PER_CASE ? `#/kasus/${ctx.kasus.id}/misi/${n + 1}` : `#/kasus/${ctx.kasus.id}`;
    const nextText = n < MISSIONS_PER_CASE ? 'Misi berikutnya' : 'Kembali ke berkas kasus';
    return h('div', { class: 'mission__block' },
      st.predOk
        ? h('p', { class: 'feedback feedback--ok' }, h('span', { class: 'stamp' }, 'Terbukti'), ` Barang bukti terkumpul! +${st.result} poin dan satu lencana.`)
        : h('p', { class: 'feedback feedback--warn' }, 'Eksperimenmu benar, tetapi prediksi awalmu belum tepat, jadi lencana belum didapat. Baca penjelasan, lalu ulangi misi dengan prediksi baru.'),
      h('h3', {}, 'Langkah 4 · Penjelasan konsep'),
      h('p', { class: 'note' }, M.penjelasan),
      h('div', { class: 'mission__actions' },
        st.predOk ? h('a', { class: 'btn btn--primary', href: next }, nextText)
          : h('button', { type: 'button', class: 'btn btn--primary', onClick: retry }, 'Ulangi misi'),
        st.predOk ? h('button', { type: 'button', class: 'btn btn--secondary', onClick: retry }, 'Main lagi')
          : h('a', { class: 'btn btn--secondary', href: `#/kasus/${ctx.kasus.id}` }, 'Ke berkas kasus')));
  }

  function retry() {
    Object.assign(st, { phase: 'predict', picked: null, hints: 0, predOk: false, msg: '', answer: '', result: null });
    M.setup(api);
    render('#mission-title');
  }

  render(null);
  return { el };
}
