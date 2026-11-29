/** Fisika listrik statis: perpindahan muatan, gaya Coulomb, polarisasi (fungsi murni). */
import { K_COULOMB } from './constants.js';

/** Muatan satu satuan simulasi (C). */
export const Q_UNIT = 2e-8;
/** Selisih elektron maksimum pada satu balon. */
export const MAX_SURPLUS = 30;
/** Elektron berpindah per meter gosokan. */
export const RUB_RATE = 25;
/** Satuan muatan saat polarisasi dinding mencapai separuh jenuh. */
export const Q_HALF = 5;
/** Konstanta gaya tarik pada benda netral terpolarisasi (F = C·q²/r⁵ yang dilunakkan). */
export const C_POLARIZE = 1.27e8;

/** Muatan neto dalam satuan (positif = kekurangan elektron). */
export function netUnits(b) {
  return b.pos - b.neg;
}

/** Muatan neto dalam coulomb. */
export function chargeC(b) {
  return netUnits(b) * Q_UNIT;
}

/** Total muatan beberapa benda (satuan). */
export function totalUnits(...bodies) {
  return bodies.reduce((s, b) => s + netUnits(b), 0);
}

/** Jumlah elektron yang berpindah untuk jarak gosokan tertentu. */
export function electronsFromRub(distance, rate = RUB_RATE) {
  return Math.floor(Math.max(0, distance) * rate);
}

/** Pindahkan elektron dari sweater ke balon. */
export function rub(balloon, sweater, n, maxSurplus = MAX_SURPLUS) {
  const room = Math.max(0, maxSurplus - (balloon.neg - balloon.pos));
  const moved = Math.max(0, Math.min(Math.floor(n), room, sweater.neg));
  return {
    balloon: { pos: balloon.pos, neg: balloon.neg + moved },
    sweater: { pos: sweater.pos, neg: sweater.neg - moved },
    moved
  };
}

/** Besar gaya Coulomb (positif = tolak-menolak, negatif = tarik-menarik). */
export function coulombMagnitude(q1, q2, r, soft = 0) {
  return (K_COULOMB * q1 * q2) / (r * r + soft * soft);
}

/** Vektor gaya pada benda A akibat benda B (dijepit ke maxF). */
export function coulombVector(a, b, qa, qb, soft = 0, maxF = Infinity) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = Math.hypot(dx, dy);
  if (r === 0) return { x: 0, y: 0 };
  let f = coulombMagnitude(qa, qb, r, soft);
  f = Math.max(-maxF, Math.min(maxF, f));
  return { x: (f * dx) / r, y: (f * dy) / r };
}

/** Tingkat polarisasi dinding netral (0..1) untuk muatan q: jenuh bila q besar. */
export function wallPolarization(q) {
  const u = Math.abs(q) / Q_UNIT;
  return u / (u + Q_HALF);
}

/** Pecahan muatan terinduksi di dinding (untuk gambar): turun bila balon menjauh. */
export function inducedFraction(q, D, scale = 0.5) {
  return wallPolarization(q) / (1 + (D / scale) ** 2);
}

/** Gaya tarik dinding netral terpolarisasi pada balon bermuatan q (model muatan bayangan): F = k·q²·p / ((2D)² + s²). */
export function wallAttraction(q, D, soft = 0.03) {
  return (K_COULOMB * q * q * wallPolarization(q)) / (4 * D * D + soft * soft);
}

/** Gaya tarik muatan q pada serpihan kertas netral: F = C·q² / (r² + s²)^(5/2), dijepit ke maxF. */
export function paperForce(q, r, soft = 0.05, maxF = 0.05) {
  return Math.min(maxF, (C_POLARIZE * q * q) / Math.pow(r * r + soft * soft, 2.5));
}

/** Langkah partikel 2D (semi-implicit Euler) dengan redaman udara linear. */
export function stepParticle(p, F, m, drag, dt) {
  if (!(m > 0)) throw new RangeError('Massa harus lebih besar dari nol.');
  const vx = p.vx + ((F.x - drag * p.vx) / m) * dt;
  const vy = p.vy + ((F.y - drag * p.vy) / m) * dt;
  return { x: p.x + vx * dt, y: p.y + vy * dt, vx, vy };
}
