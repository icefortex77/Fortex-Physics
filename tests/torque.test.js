import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  torque, netTorque, sideTorques, isBalanced, solveUnknownMass, solveUnknownPosition,
  snapToGrid, momentOfInertia, stepBeam, MAX_ANGLE, X_LIMIT
} from '../js/physics/torque.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);

test('10 kg di 2 m kiri seimbang dengan 20 kg di 1 m kanan', () => {
  const loads = [{ m: 10, x: -2 }, { m: 20, x: 1 }];
  near(netTorque(loads), 0);
  assert.ok(isBalanced(loads));
  near(torque(10, -2), -196);
});

test('torsi sisi kiri dan kanan', () => {
  const s = sideTorques([{ m: 10, x: -2 }, { m: 5, x: 1 }]);
  near(s.left, 196);
  near(s.right, 49);
});

test('kasus tepi: tanpa beban, massa nol, posisi nol', () => {
  near(netTorque([]), 0);
  near(netTorque([{ m: 0, x: 3 }, { m: 10, x: 0 }]), 0);
});

test('menghitung massa tak diketahui', () => {
  near(solveUnknownMass([{ m: 10, x: -2 }], 1), 20);
  near(solveUnknownMass([{ m: 10, x: 2 }], -2), 10);
  assert.equal(solveUnknownMass([{ m: 10, x: -2 }], 0), null);
  assert.equal(solveUnknownMass([{ m: 10, x: 2 }], 1), null);
  assert.equal(solveUnknownMass([], 2), 0);
});

test('menghitung posisi tak diketahui', () => {
  near(solveUnknownPosition([{ m: 10, x: -2 }], 20), 1);
  assert.equal(solveUnknownPosition([{ m: 10, x: -2 }], 0), null);
});

test('snap ke grid dan batas papan', () => {
  near(snapToGrid(1.13), 1.25);
  near(snapToGrid(-0.1), 0);
  near(snapToGrid(99), X_LIMIT);
  near(snapToGrid(-99), -X_LIMIT);
});

test('momen inersia', () => {
  near(momentOfInertia(6, 8, [{ m: 10, x: 2 }]), (6 * 64) / 12 + 40);
});

test('papan seimbang tetap datar', () => {
  let s = { theta: 0, omega: 0 };
  const loads = [{ m: 10, x: -2 }, { m: 20, x: 1 }];
  for (let i = 0; i < 1200; i++) s = stepBeam(s, loads, {}, 1 / 120);
  near(s.theta, 0, 1e-12);
});

test('sisi kanan lebih berat: miring ke kanan hingga batas sudut', () => {
  let s = { theta: 0, omega: 0 };
  const loads = [{ m: 10, x: -2 }, { m: 20, x: 2 }];
  for (let i = 0; i < 1200; i++) s = stepBeam(s, loads, {}, 1 / 120);
  near(s.theta, MAX_ANGLE);
  near(s.omega, 0);
});

test('sisi kiri lebih berat: miring ke kiri', () => {
  let s = { theta: 0, omega: 0 };
  for (let i = 0; i < 1200; i++) s = stepBeam(s, [{ m: 20, x: -2 }, { m: 10, x: 2 }], {}, 1 / 120);
  near(s.theta, -MAX_ANGLE);
});

test('momen inersia nol menimbulkan galat', () => {
  assert.throws(() => stepBeam({ theta: 0, omega: 0 }, [], { plankMass: 0 }, 0.01), RangeError);
});

test('papan yang miring kembali datar saat torsi seimbang (gaya pemulih)', () => {
  let s = { theta: 0.25, omega: 0 };
  const loads = [{ m: 10, x: -2 }, { m: 20, x: 1 }];
  for (let i = 0; i < 120 * 20; i++) s = stepBeam(s, loads, {}, 1 / 120);
  near(s.theta, 0, 1e-3);
});

test('selisih torsi kecil menghasilkan kemiringan sebagian, bukan sampai batas', () => {
  let s = { theta: 0, omega: 0 };
  const loads = [{ m: 10, x: -2 }, { m: 10, x: 2.05 }];
  for (let i = 0; i < 120 * 30; i++) s = stepBeam(s, loads, {}, 1 / 120);
  assert.ok(s.theta > 0.02 && s.theta < MAX_ANGLE, `theta=${s.theta}`);
  near(s.theta, (netTorque(loads) * Math.cos(s.theta)) / 60, 2e-3);
});
