/** Halaman berkas kasus: cerita, konsep, mode Lab Bebas, dan tiga misi. */
import { h } from '../core/ui.js';
import { getCase, LEVEL_LABEL, LEVEL_STARS, MISSIONS_PER_CASE } from '../core/cases.js';
import { BASE_POINTS } from '../core/store.js';
import { caseIcon } from '../core/art.js';
import { renderNotFound } from './pages.js';

export function renderCase({ params, outlet, app }) {
  const kasus = getCase(params.id);
  if (!kasus) return renderNotFound({ outlet, app });
  const { store } = app;

  function build() {
    const solved = store.isCaseSolved(kasus.id);
    return h('div', { class: 'page case' },
      h('nav', { class: 'crumbs', 'aria-label': 'Jejak halaman' }, h('a', { href: '#/' }, 'Markas Detektif'), ' / ', h('span', { 'aria-current': 'page' }, `Berkas ${kasus.no}`)),
      h('header', { class: 'case__head' },
        h('div', { class: 'case__icon' }, caseIcon(kasus.sim, 72)),
        h('div', {},
          h('p', { class: 'kicker' }, `Berkas ${kasus.no} · ${kasus.simulasi}`),
          h('h1', {}, kasus.judul),
          solved ? h('p', {}, h('span', { class: 'stamp' }, 'Terpecahkan')) : null)),
      h('section', { class: 'panel' }, h('h2', {}, 'Latar kasus'), h('p', {}, kasus.cerita)),
      h('section', { class: 'panel', 'aria-labelledby': 'konsep-title' },
        h('h2', { id: 'konsep-title' }, 'Konsep yang kamu selidiki'),
        h('ul', {}, kasus.konsep.map((k) => h('li', {}, k))),
        h('p', { class: 'formula', 'aria-label': `Rumus kunci: ${kasus.rumus}` }, kasus.rumus),
        h('p', { class: 'note' }, h('strong', {}, 'Miskonsepsi yang diuji: '), kasus.miskonsepsi)),
      h('section', { 'aria-labelledby': 'misi-title' },
        h('h2', { id: 'misi-title' }, 'Mode Penyelidikan'),
        h('p', { class: 'note' }, 'Kerjakan berurutan dari yang mudah. Prediksi dikunci dulu, eksperimen wajib dilakukan, dan petunjuk (maksimal 2) mengurangi poin.'),
        h('ol', { class: 'mission-list' }, kasus.misi.map((m, i) => {
          const n = i + 1;
          const done = store.isMissionDone(kasus.id, n);
          return h('li', { class: ['mission-card', done && 'is-done'] },
            h('p', { class: 'kicker' }, `Misi ${n} · ${LEVEL_LABEL[m.level]} ${LEVEL_STARS[m.level]} · maks. ${BASE_POINTS[m.level]} poin`),
            h('h3', {}, h('a', { href: `#/kasus/${kasus.id}/misi/${n}`, class: 'stretched' }, m.judul)),
            h('p', { class: 'mission-card__state' }, done ? `✔ Selesai (+${store.missionPoints(kasus.id, n)} poin)` : 'Belum diselesaikan'));
        })),
        h('p', { class: 'note' }, `${store.missionsDone(kasus.id)} dari ${MISSIONS_PER_CASE} misi selesai.`)),
      h('section', { class: 'panel', 'aria-labelledby': 'lab-title' },
        h('h2', { id: 'lab-title' }, 'Mode Lab Bebas'),
        h('p', {}, 'Sandbox tanpa target dan tanpa poin. Ubah variabel sesuka hati dan lihat hasilnya.'),
        h('a', { class: 'btn btn--secondary', href: `#/kasus/${kasus.id}/lab` }, 'Buka Lab Bebas')));
  }

  outlet.replaceChildren(build());
  return { title: kasus.judul };
}
