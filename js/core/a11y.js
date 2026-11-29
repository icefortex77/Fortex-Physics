/** Aksesibilitas: pengumuman aria-live, fokus, tema, dan preferensi gerak. */

/** Umumkan pesan ke pembaca layar lewat region aria-live (ada di index.html). */
export function announce(msg, { assertive = false } = {}) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(assertive ? 'live-assertive' : 'live-polite');
  if (!el) return;
  el.textContent = '';
  window.setTimeout(() => { el.textContent = String(msg); }, 40);
}

/** Pindahkan fokus ke elemen (diberi tabindex=-1 bila perlu). */
export function focusEl(el) {
  if (!el) return;
  if (!el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: false });
}

export const THEMES = ['auto', 'light', 'dark'];

/** Terapkan tema ke <html> dan beri tahu simulasi. */
export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);
  else root.removeAttribute('data-theme');
  window.dispatchEvent(new Event('fortex:themechange'));
}

/** Terapkan mode gerak berkurang ke <html> dan beri tahu simulasi. */
export function applyMotion(reduce) {
  document.documentElement.setAttribute('data-motion', reduce ? 'reduce' : 'full');
  window.dispatchEvent(new Event('fortex:motionchange'));
}

/** Preferensi sistem untuk gerak berkurang. */
export function systemPrefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
