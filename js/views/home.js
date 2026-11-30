/** Beranda "Markas Detektif": ringkasan progres, papan bukti berbenang merah, papan lencana. */
import { h, svg } from '../core/ui.js';
import { announce } from '../core/a11y.js';
import { CASES, LINKS, LEVELS, LEVEL_LABEL, LEVEL_STARS, MISSIONS_PER_CASE, TOTAL_MISSIONS, getCase } from '../core/cases.js';
import { caseIcon, badgeIcon, pin } from '../core/art.js';

/** Dialog konfirmasi reset (Batal, Escape, atau Ya). */
function confirmReset(trigger, onYes) {
  const finish = () => { onYes(); };
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) {
    if (window.confirm('Hapus semua poin dan lencana? Tindakan ini tidak bisa dibatalkan.')) finish();
    return;
  }
  const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'dlg-title', 'aria-describedby': 'dlg-desc' },
    h('h2', { id: 'dlg-title' }, 'Reset progres?'),
    h('p', { id: 'dlg-desc' }, 'Semua poin dan lencana akan dihapus dari perangkat ini. Tindakan ini tidak bisa dibatalkan.'),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn btn--secondary', autofocus: true, onClick: () => dlg.close('batal') }, 'Batal'),
      h('button', { type: 'button', class: 'btn btn--danger', onClick: () => dlg.close('ya') }, 'Ya, hapus progres')));
  dlg.addEventListener('close', () => {
    const yes = dlg.returnValue === 'ya';
    dlg.remove();
    if (yes) finish();
    else if (trigger.isConnected) trigger.focus();
  });
  document.body.append(dlg);
  dlg.showModal();
}

function caseCard(kasus, store) {
  const done = store.missionsDone(kasus.id);
  const solved = store.isCaseSolved(kasus.id);
  return h('li', { class: ['case-card', solved && 'is-solved'], 'data-case': kasus.id },
    pin(),
    h('div', { class: 'case-card__icon' }, caseIcon(kasus.sim, 56)),
    h('p', { class: 'kicker' }, `Berkas ${kasus.no} · ${kasus.simulasi}`),
    h('h3', {}, h('a', { href: `#/kasus/${kasus.id}`, class: 'stretched' }, kasus.judul)),
    h('p', { class: 'case-card__sum' }, kasus.ringkas),
    h('p', { class: 'case-card__meta' },
      `${done} dari ${MISSIONS_PER_CASE} misi selesai`,
      solved ? h('span', { class: 'stamp' }, 'Terpecahkan') : null));
}

function badgeBoard(store) {
  return h('ul', { class: 'badge-board' }, CASES.map((kasus) =>
    h('li', { class: 'badge-row' },
      h('h3', {}, `Berkas ${kasus.no}: ${kasus.judul}`),
      h('ul', { class: 'badge-list' }, kasus.misi.map((m, i) => {
        const earned = store.isMissionDone(kasus.id, i + 1);
        return h('li', { class: ['badge', earned && 'is-earned'] },
          badgeIcon(m.level, earned),
          h('span', { class: 'badge__name' }, m.judul),
          h('span', { class: 'badge__state' },
            `${LEVEL_LABEL[m.level]} ${LEVEL_STARS[m.level]} · ${earned ? `Diraih (+${store.missionPoints(kasus.id, i + 1)} poin)` : 'Belum diraih'}`));
      })))));
}

export function renderHome({ outlet, app }) {
  const { store } = app;
  let ro = null;

  function build() {
    const next = CASES.find((c) => !store.isCaseSolved(c.id)) || CASES[0];
    const started = store.badgeCount() > 0;
    const solved = store.solvedCount();
    const board = h('div', { class: 'board' });
    const strings = svg('svg', { class: 'board__strings', 'aria-hidden': 'true', focusable: 'false' });
    board.append(strings, h('ul', { class: 'board__cards' }, CASES.map((c) => caseCard(c, store))));

    const resetBtn = h('button', {
      type: 'button', class: 'btn btn--secondary',
      onClick: () => confirmReset(resetBtn, () => { store.resetProgress(); announce('Progres direset.'); draw(); resetBtn2Focus(); })
    }, 'Reset progres');
    const resetBtn2Focus = () => { const b = outlet.querySelector('#btn-reset'); if (b) b.focus(); };
    resetBtn.id = 'btn-reset';

    const page = h('div', { class: 'page home' },
      !store.persistent ? h('p', { class: 'banner banner--warn', role: 'note' },
        'Penyimpanan peramban tidak tersedia, jadi progresmu tidak tersimpan setelah halaman ditutup. Simulasi tetap bisa dipakai.') : null,
      h('section', { class: 'hero', 'aria-labelledby': 'home-title' },
        h('p', { class: 'kicker' }, 'Lab fisika virtual untuk siswa SMA'),
        h('h1', { id: 'home-title' }, 'Markas Detektif'),
        h('p', { class: 'lead' }, 'Empat kasus janggal menunggumu. Buat prediksi, jalankan eksperimen, kumpulkan barang bukti, lalu pecahkan kasusnya dengan fisika.'),
        h('div', { class: 'btn-row' },
          h('a', { class: 'btn btn--primary', href: `#/kasus/${next.id}` }, started ? `Lanjutkan: ${next.judul}` : 'Mulai penyelidikan'),
          h('a', { class: 'btn btn--secondary', href: `#/kasus/${next.id}/lab` }, 'Coba Lab Bebas')),
        h('dl', { class: 'stats', 'aria-label': 'Ringkasan progres' },
          h('div', {}, h('dt', {}, 'Poin'), h('dd', {}, String(store.totalPoints()))),
          h('div', {}, h('dt', {}, 'Lencana'), h('dd', {}, `${store.badgeCount()} / ${TOTAL_MISSIONS}`)),
          h('div', {}, h('dt', {}, 'Kasus terpecahkan'), h('dd', {}, `${solved} / ${CASES.length}`)))),
      h('section', { 'aria-labelledby': 'board-title' },
        h('h2', { id: 'board-title' }, 'Papan bukti'),
        h('p', { class: 'note' }, 'Setiap berkas punya satu simulasi dan tiga misi bertingkat. Kasus berstempel TERPECAHKAN bila ketiga misinya selesai.'),
        board,
        h('details', { class: 'links-note' },
          h('summary', {}, 'Benang merah antar kasus'),
          h('ul', {}, LINKS.map((l) => h('li', {}, `${getCase(l.from).judul} ↔ ${getCase(l.to).judul}: ${l.label}.`))))),
      h('section', { 'aria-labelledby': 'badge-title' },
        h('h2', { id: 'badge-title' }, 'Achievement'),
        h('p', { class: 'note' }, 'Lencana hanya didapat bila prediksi benar dan eksperimen terverifikasi. Bentuk lencana menandai tingkat: lingkaran (mudah), segi enam (sedang), bintang (sulit).'),
        badgeBoard(store)),
      h('section', { class: 'panel reset', 'aria-labelledby': 'reset-title' },
        h('h2', { id: 'reset-title' }, 'Mulai dari awal'),
        h('p', { class: 'note' }, 'Menghapus poin dan lencana di perangkat ini. Pengaturan tampilan tidak ikut terhapus.'),
        resetBtn));
    return { page, board, strings };
  }

  let parts = build();

  /** Gambar benang merah di antara kartu (hanya saat papan berlayar lebar). */
  function drawStrings() {
    const { board, strings } = parts;
    strings.replaceChildren();
    if (!board.isConnected || getComputedStyle(strings).display === 'none') return;
    const b = board.getBoundingClientRect();
    strings.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
    for (const l of LINKS) {
      const a = board.querySelector(`[data-case="${l.from}"]`);
      const z = board.querySelector(`[data-case="${l.to}"]`);
      if (!a || !z) continue;
      const ra = a.getBoundingClientRect(), rz = z.getBoundingClientRect();
      const x1 = ra.left - b.left + 22, y1 = ra.top - b.top + 12;
      const x2 = rz.left - b.left + 22, y2 = rz.top - b.top + 12;
      const sag = 14;
      strings.append(svg('path', { class: 'string', d: `M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag} ${x2} ${y2}` }));
    }
  }

  function draw() {
    parts = build();
    outlet.replaceChildren(parts.page);
    if (ro) ro.disconnect();
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(drawStrings);
      ro.observe(parts.board);
    }
    drawStrings();
  }
  draw();

  return { title: 'Markas Detektif', cleanup: () => { if (ro) ro.disconnect(); } };
}
