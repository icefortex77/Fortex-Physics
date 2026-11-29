/** Fisika keseimbangan dan torsi (fungsi murni, tanpa DOM). */
import { G } from './constants.js';

/** Panjang papan (m). Titik tumpu di tengah. */
export const PLANK_LENGTH = 8;
/** Massa papan (kg). Pusat massa papan tepat di tumpu, jadi tidak menimbulkan torsi. */
export const PLANK_MASS = 6;
/** Sudut miring maksimum (rad), saat papan menyentuh tanah. */
export const MAX_ANGLE = 0.3;
/** Jarak antar titik grid posisi beban (m). */
export const GRID_STEP = 0.25;
/** Batas posisi beban dari tumpu (m). */
export const X_LIMIT = 3.75;

/** Torsi satu beban: τ = m·g·x. */
export function torque(m, x, g = G) {
  return m * g * x;
}

/** Torsi neto Στ semua beban terhadap tumpu. */
export function netTorque(loads, g = G) {
  let sum = 0;
  for (const l of loads) sum += torque(l.m, l.x, g);
  return sum;
}

/** Besar torsi sisi kiri dan sisi kanan (keduanya ≥ 0). */
export function sideTorques(loads, g = G) {
  let left = 0;
  let right = 0;
  for (const l of loads) {
    const t = torque(l.m, l.x, g);
    if (t < 0) left -= t;
    else right += t;
  }
  return { left, right };
}

/** Apakah Στ = 0 (dalam toleransi)? */
export function isBalanced(loads, tol = 1e-6, g = G) {
  return Math.abs(netTorque(loads, g)) <= tol;
}

/** Massa tak diketahui agar seimbang: m_u = -Σ(m·x) / x_u. */
export function solveUnknownMass(known, xu) {
  if (!(Math.abs(xu) > 0)) return null;
  const m = -netTorque(known, 1) / xu;
  return m >= 0 ? m + 0 : null;
}

/** Posisi beban bermassa mu agar seimbang. */
export function solveUnknownPosition(known, mu) {
  if (!(mu > 0)) return null;
  return -netTorque(known, 1) / mu + 0;
}

/** Tempelkan posisi ke grid dan batasi dalam papan. */
export function snapToGrid(x, step = GRID_STEP, limit = X_LIMIT) {
  const s = Math.round(x / step) * step;
  return Math.max(-limit, Math.min(limit, s)) + 0;
}

/** Momen inersia papan homogen (poros di tengah) ditambah beban titik. I = M·L²/12 + Σ m·x² */
export function momentOfInertia(plankMass, length, loads) {
  let I = (plankMass * length * length) / 12;
  for (const l of loads) I += l.m * l.x * l.x;
  return I;
}

/** Satu langkah dinamika sudut (semi-implicit Euler) dengan redaman dan batas sudut. */
export function stepBeam(state, loads, params, dt) {
  const p = { plankMass: PLANK_MASS, length: PLANK_LENGTH, damping: 120, restoring: 60, maxAngle: MAX_ANGLE, g: G, ...params };
  const I = momentOfInertia(p.plankMass, p.length, loads);
  if (!(I > 0)) throw new RangeError('Momen inersia harus positif.');
  const tau = netTorque(loads, p.g) * Math.cos(state.theta);
  const alpha = (tau - p.damping * state.omega - p.restoring * state.theta) / I;
  let omega = state.omega + alpha * dt;
  let theta = state.theta + omega * dt;
  if (theta > p.maxAngle) {
    theta = p.maxAngle;
    if (omega > 0) omega = 0;
  } else if (theta < -p.maxAngle) {
    theta = -p.maxAngle;
    if (omega < 0) omega = 0;
  }
  return { theta, omega, alpha };
}
