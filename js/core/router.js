/** Router berbasis hash (#/kasus/...). */
import { announce, focusEl } from './a11y.js';

/** Ubah pola "/kasus/:id/misi/:n" menjadi regex + nama parameter. */
export function compile(pattern) {
  const names = [];
  const src = pattern.replace(/\/:([a-zA-Z]+)/g, (_, n) => { names.push(n); return '/([^/]+)'; });
  return { re: new RegExp(`^${src}/?$`), names };
}

/** Ambil path dari hash, mis. "#/kasus/x?y=1" → "/kasus/x". */
export function pathFromHash(hash) {
  const p = String(hash || '').replace(/^#/, '').split('?')[0];
  return p ? (p.startsWith('/') ? p : `/${p}`) : '/';
}

/** Cari rute yang cocok dengan path; mengembalikan handler dan parameternya. */
export function match(routes, path) {
  for (const route of routes) {
    const m = route.c.re.exec(path);
    if (m) {
      const params = {};
      try { route.c.names.forEach((n, i) => { params[n] = decodeURIComponent(m[i + 1]); }); } catch { return null; }
      return { route, params };
    }
  }
  return null;
}

/** Buat router: tampilkan view sesuai hash, atur judul halaman, fokus, dan pembersihan view lama. */
export function createRouter({ routes, outlet, notFound, app }) {
  const table = routes.map((r) => ({ ...r, c: compile(r.path) }));
  let cleanup = null;
  let token = 0;
  let first = true;

  async function render() {
    const my = ++token;
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    outlet.replaceChildren();
    outlet.setAttribute('aria-busy', 'true');
    const path = pathFromHash(location.hash);
    const hit = match(table, path);
    const view = hit ? hit.route.view : notFound;
    let result;
    try {
      result = await view({ params: hit ? hit.params : {}, outlet, app, path });
    } catch (e) {
      console.error(e);
      result = notFound({ params: {}, outlet, app, path, error: e });
    }
    if (my !== token) { if (result && result.cleanup) result.cleanup(); return; }
    cleanup = result && result.cleanup ? result.cleanup : null;
    outlet.removeAttribute('aria-busy');
    const title = (result && result.title) || 'Fortex Physics';
    document.title = title === 'Fortex Physics' ? title : `${title} · Fortex Physics`;
    if (!first) {
      window.scrollTo(0, 0);
      announce(`Halaman ${title}`);
      focusEl(outlet.querySelector('h1'));
    }
    first = false;
  }

  return {
    start() { window.addEventListener('hashchange', render); return render(); },
    stop() { window.removeEventListener('hashchange', render); if (cleanup) cleanup(); }
  };
}
