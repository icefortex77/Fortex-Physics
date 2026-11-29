import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/tokens.css', import.meta.url), 'utf8');

function block(startRe) {
  const m = startRe.exec(css);
  assert.ok(m, `blok ${startRe} ada`);
  const open = css.indexOf('{', m.index);
  let depth = 0, i = open;
  for (; i < css.length; i++) { if (css[i] === '{') depth++; else if (css[i] === '}' && --depth === 0) break; }
  const vars = {};
  for (const [, k, v] of css.slice(open + 1, i).matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) vars[k] = v.trim();
  return vars;
}

const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const light = block(/^:root\s*\{/m);
const dark = { ...light, ...block(/^:root\[data-theme="dark"\]\s*\{/m) };
const simLight = { ...light, ...block(/^\.sim-root\s*\{/m) };
const simDark = { ...dark, ...block(/^:root\[data-theme="dark"\] \.sim-root\s*\{/m) };

const PAIRS = [
  ['--text', '--bg-page'], ['--text', '--bg-panel'], ['--text', '--bg-sunken'], ['--text', '--bg-work'],
  ['--text-muted', '--bg-page'], ['--text-muted', '--bg-panel'], ['--text-muted', '--bg-sunken'],
  ['--link', '--bg-page'], ['--link', '--bg-panel'], ['--link', '--bg-sunken'],
  ['--text-on-accent', '--accent'], ['--danger-text', '--danger'],
  ['--stamp', '--bg-panel'], ['--ok', '--bg-panel'], ['--warn', '--bg-panel']
];

for (const [name, theme] of [['terang', light], ['gelap', dark]]) {
  test(`kontras teks ≥ 4,5:1 (tema ${name})`, () => {
    for (const [fg, bg] of PAIRS) {
      const r = ratio(theme[fg], theme[bg]);
      assert.ok(r >= 4.5, `${fg} ${theme[fg]} di atas ${bg} ${theme[bg]} = ${r.toFixed(2)}`);
    }
  });
}

for (const [name, theme] of [['terang', simLight], ['gelap', simDark]]) {
  test(`area simulasi berkontras tinggi ≥ 7:1 (tema ${name})`, () => {
    for (const [fg, bg] of [['--text', '--bg-panel'], ['--text-muted', '--bg-panel'], ['--text', '--bg-sunken']]) {
      const r = ratio(theme[fg], theme[bg]);
      assert.ok(r >= 7, `${fg} di atas ${bg} = ${r.toFixed(2)}`);
    }
  });
  test(`warna gambar simulasi terlihat ≥ 3:1 di latar kanvas (tema ${name})`, () => {
    for (const fg of ['--sim-plank', '--sim-pivot', '--sim-force', '--sim-torque', '--sim-charge-pos', '--sim-charge-neg', '--sim-grid-strong', '--sim-wire']) {
      const r = ratio(theme[fg], theme['--bg-panel']);
      assert.ok(r >= 3, `${fg} ${theme[fg]} di atas ${theme['--bg-panel']} = ${r.toFixed(2)}`);
    }
  });
}
