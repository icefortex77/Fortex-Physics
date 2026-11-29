import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  rub, totalUnits, netUnits, electronsFromRub, MAX_SURPLUS, coulombMagnitude, coulombVector,
  wallAttraction, wallPolarization, paperForce, stepParticle, Q_UNIT
} from '../js/physics/electrostatics.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const balloon0 = { pos: 30, neg: 30 };
const sweater0 = { pos: 60, neg: 60 };

test('muatan total sebelum dan sesudah menggosok selalu sama', () => {
  const before = totalUnits(balloon0, sweater0);
  let b = balloon0;
  let s = sweater0;
  for (let i = 0; i < 50; i++) {
    const r = rub(b, s, 7);
    b = r.balloon; s = r.sweater;
    assert.equal(totalUnits(b, s), before);
  }
});

test('balon menjadi negatif, sweater positif, dengan batas maksimum', () => {
  const r = rub(balloon0, sweater0, 1000);
  assert.equal(r.moved, MAX_SURPLUS);
  assert.equal(netUnits(r.balloon), -MAX_SURPLUS);
  assert.equal(netUnits(r.sweater), MAX_SURPLUS);
});

test('kasus tepi: gosok nol, sweater kehabisan elektron', () => {
  assert.equal(rub(balloon0, sweater0, 0).moved, 0);
  assert.equal(rub(balloon0, { pos: 5, neg: 2 }, 10).moved, 2);
  assert.equal(electronsFromRub(0), 0);
  assert.equal(electronsFromRub(-3), 0);
  assert.equal(electronsFromRub(1), 25);
});

test('gaya Coulomb: F = k q1 q2 / r²', () => {
  near(coulombMagnitude(1e-6, 1e-6, 0.1) / 0.8987551792, 1, 1e-6);
  assert.ok(coulombMagnitude(-1e-6, -1e-6, 0.3) > 0);
  assert.ok(coulombMagnitude(-1e-6, 1e-6, 0.3) < 0);
});

test('jarak dibagi dua, gaya menjadi 4 kali', () => {
  near(coulombMagnitude(1e-7, 1e-7, 0.2) / coulombMagnitude(1e-7, 1e-7, 0.4), 4, 1e-9);
});

test('vektor gaya: sejenis saling menjauh, simetris, dan dijepit', () => {
  const a = { x: 0, y: 0 };
  const b = { x: 0.3, y: 0 };
  const fa = coulombVector(a, b, -6e-7, -6e-7, 0.03);
  const fb = coulombVector(b, a, -6e-7, -6e-7, 0.03);
  assert.ok(fa.x < 0 && fb.x > 0);
  near(fa.x, -fb.x, 1e-12);
  const capped = coulombVector(a, { x: 0.001, y: 0 }, -6e-7, -6e-7, 0, 0.1);
  near(Math.abs(capped.x), 0.1);
  assert.deepEqual(coulombVector(a, a, 1, 1), { x: 0, y: 0 });
});

test('balon netral tidak menimbulkan gaya', () => {
  near(wallAttraction(0, 0.1), 0);
  near(paperForce(0, 0.1), 0);
  near(wallPolarization(0), 0);
});

test('balon cukup bermuatan menempel (tarikan × gesekan > berat), kurang bermuatan jatuh', () => {
  const weight = 0.0025 * 9.8;
  const stick = (units) => wallAttraction(units * Q_UNIT, 0.1) * 0.6 >= weight;
  assert.equal(stick(30), true);
  assert.equal(stick(10), false);
});

test('gaya pada kertas melemah cepat dengan jarak dan dijepit', () => {
  assert.ok(paperForce(6e-7, 0.3) > 10 * paperForce(6e-7, 0.8));
  assert.ok(paperForce(6e-7, 0.001) <= 0.05);
});

test('stepParticle: redaman menurunkan kecepatan, massa nol galat', () => {
  let p = { x: 0, y: 0, vx: 1, vy: 0 };
  for (let i = 0; i < 600; i++) p = stepParticle(p, { x: 0, y: 0 }, 0.003, 0.02, 1 / 120);
  assert.ok(p.vx < 0.01);
  assert.throws(() => stepParticle(p, { x: 0, y: 0 }, 0, 0.02, 0.01), RangeError);
});
