/** Fisika gaya dan gerak 1D dengan gesekan statis dan kinetik (fungsi murni). */
import { G } from './constants.js';

/** Kecepatan di bawah nilai ini dianggap diam (m/s). */
export const V_REST = 1e-4;

function assertMass(m) {
  if (!(m > 0)) throw new RangeError('Massa harus lebih besar dari nol.');
}

/** Percepatan benda yang sedang meluncur ke arah gaya: a = (F − μk·m·g) / m. */
export function accelerationKinetic(F, m, muK, g = G) {
  assertMass(m);
  return (F - muK * m * g) / m;
}

/** Jarak berhenti benda yang meluncur bebas: d = v₀² / (2·μk·g). */
export function stoppingDistance(v0, muK, g = G) {
  if (muK <= 0) return v0 === 0 ? 0 : Infinity;
  return (v0 * v0) / (2 * muK * g);
}

/** Gaya gesek dan resultan gaya pada satu sumbu. */
export function frictionForce({ F, v, m, muS, muK, g = G, N }) {
  assertMass(m);
  const normal = N === undefined ? m * g : Math.max(0, N);
  if (Math.abs(v) > V_REST) {
    const f = -Math.sign(v) * muK * normal;
    return { friction: f, net: F + f, regime: 'kinetik' };
  }
  if (Math.abs(F) <= muS * normal) {
    return { friction: F === 0 ? 0 : -F, net: 0, regime: 'statis' };
  }
  const f = -Math.sign(F) * muK * normal;
  return { friction: f, net: F + f, regime: 'kinetik' };
}

/** Satu langkah semi-implicit Euler: v += a·dt, lalu x += v·dt. */
export function stepBody(s, F, p, dt) {
  const fr = frictionForce({ F, v: s.v, m: p.m, muS: p.muS, muK: p.muK, g: p.g });
  const a = fr.net / p.m;
  let v = s.v + a * dt;
  if (Math.abs(s.v) > V_REST && s.v * v < 0) v = 0;
  const x = s.x + v * dt;
  return { x, v, a, friction: fr.friction, net: fr.net, regime: fr.regime };
}

/** Resultan tarik tambang (positif = menang tim kanan). */
export function tugNet(left, right) {
  const sum = (a) => a.reduce((s, f) => s + Math.max(0, f), 0);
  return sum(right) - sum(left);
}
