/** Halaman simulasi: memuat modul simulasi secara dinamis dan memasangnya dengan konteks (ctx). */
import { h } from '../core/ui.js';
import { announce } from '../core/a11y.js';
import { createLoop } from '../core/loop.js';
import { getCase, LEVEL_LABEL, LEVEL_STARS, MISSIONS_PER_CASE } from '../core/cases.js';
import { renderNotFound } from './pages.js';

const LOADERS = {
  balance: () => import('../sims/balance.js'),
  circuit: () => import('../sims/circuit.js'),
  forces: () => import('../sims/forces.js'),
  balloon: () => import('../sims/balloon.js')
};

/** Buat view simulasi untuk mode "lab" atau "misi". */
export function simView(mode) {
  return async function renderSim({ params, outlet, app }) {
    const kasus = getCase(params.id);
    const n = mode === 'misi' ? Number(params.n) : 0;
    if (!kasus || (mode === 'misi' && (!Number.isInteger(n) || n < 1 || n > MISSIONS_PER_CASE))) {
      return renderNotFound({ outlet, app });
    }
    const m = mode === 'misi' ? kasus.misi[n - 1] : null;
    const heading = mode === 'misi' ? `Misi ${n}: ${m.judul}` : 'Mode Lab Bebas';
    const root = h('div', { class: 'sim-root', id: 'sim-root' }, h('p', { class: 'note', role: 'status' }, 'Memuat simulasi…'));

    outlet.replaceChildren(h('div', { class: 'page sim-page' },
      h('nav', { class: 'crumbs', 'aria-label': 'Jejak halaman' },
        h('a', { href: '#/' }, 'Markas Detektif'), ' / ',
        h('a', { href: `#/kasus/${kasus.id}` }, kasus.judul), ' / ',
        h('span', { 'aria-current': 'page' }, mode === 'misi' ? `Misi ${n}` : 'Lab Bebas')),
      h('header', { class: 'sim-head' },
        h('p', { class: 'kicker' }, mode === 'misi' ? `Mode Penyelidikan · ${LEVEL_LABEL[m.level]} ${LEVEL_STARS[m.level]}` : `Berkas ${kasus.no} · ${kasus.simulasi}`),
        h('h1', {}, heading)),
      root));

    const loops = [];
    let mod = null;
    let disposed = false;
    const cleanup = () => {
      disposed = true;
      loops.forEach((l) => l.stop());
      if (mod && mod.unmount) { try { mod.unmount(); } catch (e) { console.error(e); } }
    };

    try {
      mod = await LOADERS[kasus.sim]();
      if (disposed) return { title: heading, cleanup };
      const ctx = {
        kasus: { id: kasus.id, judul: kasus.judul },
        mode, misiIndex: n, store: app.store,
        notify: app.notify, announce,
        readToken: (name) => getComputedStyle(root).getPropertyValue(name).trim(),
        createLoop: (o) => { const l = createLoop(o); loops.push(l); return l; },
        isReducedMotion: () => app.isReducedMotion()
      };
      mod.mount(root, ctx);
    } catch (e) {
      console.error(e);
      root.replaceChildren(h('div', { class: 'panel', role: 'alert' },
        h('h2', {}, 'Simulasi gagal dimuat'),
        h('p', {}, 'Periksa koneksi internetmu dan pastikan peramban sudah versi terbaru, lalu coba lagi.'),
        h('button', { type: 'button', class: 'btn btn--primary', onClick: () => location.reload() }, 'Muat ulang')));
    }
    return { title: heading, cleanup };
  };
}
