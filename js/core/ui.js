/** Pembuat elemen DOM kecil (tanpa framework): h() untuk HTML, svg() untuk SVG, notify() untuk toast. */
const SVG_NS = 'http://www.w3.org/2000/svg';
const PROPS = new Set(['checked', 'selected', 'disabled', 'hidden', 'value', 'readOnly', 'required', 'multiple', 'open']);

function appendChildren(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false || c === true) continue;
    if (Array.isArray(c)) appendChildren(el, c);
    else if (c instanceof Node) el.append(c);
    else el.append(document.createTextNode(String(c)));
  }
}

function classString(v) {
  return (Array.isArray(v) ? v : [v]).flat(Infinity).filter(Boolean).join(' ');
}

function applyAttrs(el, props, isSvg) {
  let deferredValue;
  for (const [key, val] of Object.entries(props || {})) {
    if (val === null || val === undefined) continue;
    if (key === 'class') { const s = classString(val); if (s) el.setAttribute('class', s); continue; }
    if (/^on[A-Z]/.test(key)) { el.addEventListener(key.slice(2).toLowerCase(), val); continue; }
    if (key === 'dataset') { Object.assign(el.dataset, val); continue; }
    if (key === 'style' && typeof val === 'object') { Object.assign(el.style, val); continue; }
    if (!isSvg && PROPS.has(key)) {
      if (key === 'value') deferredValue = val;
      else el[key] = Boolean(val);
      continue;
    }
    if (val === false) continue;
    el.setAttribute(key, val === true ? '' : String(val));
  }
  if (deferredValue !== undefined) {
    el.setAttribute('value', String(deferredValue));
    el.value = String(deferredValue);
  }
}

/** Buat elemen HTML. */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  applyAttrs(el, props, false);
  appendChildren(el, children);
  return el;
}

/** Buat elemen SVG (namespace benar). */
export function svg(tag, props, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  applyAttrs(el, props, true);
  appendChildren(el, children);
  return el;
}

let toastTimer = 0;
/** Tampilkan toast singkat. Pengumuman pembaca layar ditangani `announce()` di a11y.js. */
export function notify(message, { tone = 'info', ms = 6000 } = {}) {
  let box = document.getElementById('toasts');
  if (!box) {
    box = h('div', { id: 'toasts', class: 'toasts' });
    document.body.append(box);
  }
  const t = h('div', { class: ['toast', `toast--${tone}`] },
    h('span', { class: 'toast__msg' }, message),
    h('button', { type: 'button', class: 'toast__x', 'aria-label': 'Tutup pesan', onClick: () => t.remove() }, '×'));
  box.replaceChildren(t);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.remove(), ms);
}
