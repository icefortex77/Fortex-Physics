/** Titik masuk: menyiapkan store, tema, gerak, suara, header/footer, dan router. */
import { createStore } from './core/store.js';
import { h, notify } from './core/ui.js';
import { announce, applyTheme, applyMotion, systemPrefersReducedMotion } from './core/a11y.js';
import { setSoundEnabled, playSound } from './core/sound.js';
import { createRouter } from './core/router.js';
import { renderHome } from './views/home.js';
import { renderCase } from './views/case.js';
import { simView } from './views/sim.js';
import { renderAbout, renderNotFound } from './views/pages.js';

/** localStorage bila bisa dipakai, selain itu null (data hanya di memori). */
function safeStorage() {
  try {
    const s = window.localStorage;
    const k = '__fortex_test__';
    s.setItem(k, '1');
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}

const store = createStore(safeStorage());
const isReducedMotion = () => {
  const v = store.getSetting('reducedMotion');
  return v === null ? systemPrefersReducedMotion() : v;
};
const app = { store, notify, isReducedMotion };

applyTheme(store.getSetting('theme'));
applyMotion(isReducedMotion());
setSoundEnabled(store.getSetting('sound'));

function renderChrome() {
  const header = document.getElementById('site-header');
  const footer = document.getElementById('site-footer');

  const themeSel = h('select', { id: 'theme-select', 'aria-label': 'Tema tampilan' },
    [['auto', 'Tema: Otomatis'], ['light', 'Tema: Terang'], ['dark', 'Tema: Gelap']].map(([v, t]) =>
      h('option', { value: v, selected: store.getSetting('theme') === v }, t)));
  themeSel.addEventListener('change', () => {
    store.setSetting('theme', themeSel.value);
    applyTheme(themeSel.value);
    announce(`Tema ${themeSel.selectedOptions[0].textContent.replace('Tema: ', '')}.`);
  });

  const motionBtn = h('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'motion-btn' });
  const soundBtn = h('button', { type: 'button', class: 'btn btn--ghost btn--sm', id: 'sound-btn' });
  const syncBtns = () => {
    const reduce = isReducedMotion();
    motionBtn.setAttribute('aria-pressed', String(reduce));
    motionBtn.textContent = `Kurangi gerak: ${reduce ? 'nyala' : 'mati'}`;
    const snd = store.getSetting('sound');
    soundBtn.setAttribute('aria-pressed', String(snd));
    soundBtn.textContent = `Suara: ${snd ? 'nyala' : 'mati'}`;
  };
  motionBtn.addEventListener('click', () => {
    const next = !isReducedMotion();
    store.setSetting('reducedMotion', next);
    applyMotion(next);
    syncBtns();
    announce(next ? 'Gerak dikurangi.' : 'Gerak penuh.');
  });
  soundBtn.addEventListener('click', () => {
    const next = !store.getSetting('sound');
    store.setSetting('sound', next);
    setSoundEnabled(next);
    syncBtns();
    if (next) playSound('klik');
    announce(next ? 'Suara dinyalakan.' : 'Suara dimatikan.');
  });
  syncBtns();
  if (window.matchMedia) {
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
      if (store.getSetting('reducedMotion') === null) { applyMotion(isReducedMotion()); syncBtns(); }
    });
  }

  const nav = h('nav', { class: 'site-nav', 'aria-label': 'Navigasi utama' },
    h('a', { href: '#/', 'data-nav': '/' }, 'Beranda'),
    h('a', { href: '#/tentang', 'data-nav': '/tentang' }, 'Tentang'));

  header.replaceChildren(h('div', { class: 'site-header__in' },
    h('a', { class: 'brand', href: '#/' },
      h('span', { class: 'brand__tape', 'aria-hidden': 'true' }),
      h('span', { class: 'brand__name' }, 'Fortex Physics')),
    nav,
    h('div', { class: 'site-tools' }, themeSel, motionBtn, soundBtn)));
  header.append(h('div', { class: 'tape', 'aria-hidden': 'true' }));

    footer.replaceChildren(h('div', { class: 'site-footer__in' },
    h('p', {}, 'Fortex Physics : Pecahkan Kasus dengan Simulasi yang interaktif. Belajar fisika dengan bereksperimen, bukan hanya sekadar menghafal rumus saja.')));
}

function markNav() {
  const path = (location.hash.replace(/^#/, '') || '/').split('?')[0];
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === path;
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

renderChrome();
const router = createRouter({
  outlet: document.getElementById('main'),
  app,
  notFound: renderNotFound,
  routes: [
    { path: '/', view: renderHome },
    { path: '/tentang', view: renderAbout },
    { path: '/kasus/:id', view: renderCase },
    { path: '/kasus/:id/lab', view: simView('lab') },
    { path: '/kasus/:id/misi/:n', view: simView('misi') }
  ]
});
window.addEventListener('hashchange', markNav);
router.start().then(markNav);
document.documentElement.classList.add('js-ready');
