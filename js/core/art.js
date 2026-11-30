/** Ilustrasi SVG buatan sendiri: ikon kasus dan lencana. */
import { svg } from './ui.js';

const base = { viewBox: '0 0 64 64', width: 64, height: 64, 'aria-hidden': 'true', focusable: 'false', class: 'art' };
const S = { fill: 'none', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };

const ICONS = {
  balance: () => [
    svg('path', { ...S, d: 'M8 44 L56 36' }),
    svg('path', { ...S, d: 'M32 40 L24 56 H40 Z' }),
    svg('rect', { ...S, x: 11, y: 30, width: 12, height: 10, rx: 2, transform: 'rotate(-9 17 35)' }),
    svg('rect', { ...S, x: 40, y: 24, width: 12, height: 10, rx: 2, transform: 'rotate(-9 46 29)' })
  ],
  circuit: () => [
    svg('path', { ...S, d: 'M10 32 V16 H26 M38 16 H54 V32 M54 44 V50 H10 V44' }),
    svg('circle', { ...S, cx: 32, cy: 16, r: 6 }),
    svg('path', { ...S, d: 'M28 12 L36 20 M36 12 L28 20' }),
    svg('path', { ...S, d: 'M4 32 H16 M7 38 H13 M48 32 H60 M51 38 H57' }),
    svg('path', { ...S, d: 'M10 44 V32 M54 44 V32' })
  ],
  forces: () => [
    svg('rect', { ...S, x: 18, y: 26, width: 24, height: 18, rx: 3 }),
    svg('path', { ...S, d: 'M6 52 H58' }),
    svg('circle', { ...S, cx: 8, cy: 36, r: 0.5 }),
    svg('path', { ...S, d: 'M44 35 H58 M52 29 L58 35 L52 41' }),
    svg('path', { ...S, d: 'M14 35 H4 M9 30 L4 35 L9 40', opacity: 0.6 })
  ],
  balloon: () => [
    svg('ellipse', { ...S, cx: 24, cy: 26, rx: 14, ry: 17 }),
    svg('path', { ...S, d: 'M24 43 L21 48 H27 Z M24 48 C24 54 30 54 30 60' }),
    svg('path', { ...S, d: 'M46 14 V30 M40 22 H52' }),
    svg('path', { ...S, d: 'M42 44 H54' })
  ]
};

/** Ikon kasus 64×64 (garis, mengikuti currentColor). */
export function caseIcon(sim, size = 64) {
  const parts = (ICONS[sim] || ICONS.balance)();
  return svg('svg', { ...base, width: size, height: size }, parts);
}

const STAR_PATH = 'M32 20 l3.5 7.2 7.9 1.1 -5.7 5.5 1.4 7.8 -7.1 -3.8 -7.1 3.8 1.4 -7.8 -5.7 -5.5 7.9 -1.1 z';
const SHAPES = {
  mudah: () => svg('circle', { cx: 32, cy: 32, r: 22 }),
  sedang: () => svg('path', { d: 'M32 8 L54 20 V44 L32 56 L10 44 V20 Z' }),
  sulit: () => svg('path', { d: 'M32 6 L40 22 L58 24 L45 37 L48 55 L32 46 L16 55 L19 37 L6 24 L24 22 Z' })
};

/** Lencana. Bentuk berbeda per tingkat (lingkaran, segi enam, bintang) sehingga tidak bergantung warna. */
export function badgeIcon(level, earned, size = 56) {
  return svg('svg', { ...base, width: size, height: size, class: ['art', 'badge-art', earned ? 'is-earned' : 'is-locked'] },
    svg('g', { class: 'badge-shape', 'stroke-width': 3, 'stroke-linejoin': 'round' }, SHAPES[level] ? SHAPES[level]() : SHAPES.mudah()),
    earned ? svg('path', { d: STAR_PATH, class: 'badge-star' }) : svg('path', { d: 'M26 30 V26 a6 6 0 0 1 12 0 V30 M24 30 H40 V42 H24 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
}

/** Paku payung kecil untuk papan bukti. */
export function pin() {
  return svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true', focusable: 'false', class: 'pin' },
    svg('circle', { cx: 12, cy: 10, r: 7, class: 'pin__head' }),
    svg('circle', { cx: 9.5, cy: 7.5, r: 2, class: 'pin__shine' }),
    svg('path', { d: 'M12 17 V23', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }));
}
