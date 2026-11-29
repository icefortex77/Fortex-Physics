import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accelerationKinetic, stoppingDistance, frictionForce, stepBody, tugNet } from '../js/physics/motion.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);

test('m = 50 kg, F = 100 N, μk = 0,1, g = 9,8 memberi a = 1,02 m/s²', () => {
  near(accelerationKinetic(100, 50, 0.1, 9.8), 1.02, 1e-9);
});

test('stepBody dari diam menghasilkan a = 1,02 saat F > μs·N', () => {
  const r = stepBody({ x: 0, v: 0 }, 100, { m: 50, muS: 0.2, muK: 0.1, g: 9.8 }, 1 / 120);
  near(r.a, 1.02, 1e-9);
  assert.equal(r.regime, 'kinetik');
});

test('gesekan statis menahan benda bila F ≤ μs·N', () => {
  let s = { x: 0, v: 0 };
  for (let i = 0; i < 600; i++) s = stepBody(s, 100, { m: 50, muS: 0.3, muK: 0.2 }, 1 / 120);
  near(s.x, 0);
  near(s.v, 0);
});

test('gaya nol: benda diam tetap diam', () => {
  const r = stepBody({ x: 2, v: 0 }, 0, { m: 10, muS: 0.5, muK: 0.4 }, 1 / 120);
  near(r.v, 0);
  near(r.x, 2);
  near(Math.abs(r.friction), 0);
});

test('massa nol menimbulkan galat', () => {
  assert.throws(() => accelerationKinetic(10, 0, 0.1), RangeError);
  assert.throws(() => stepBody({ x: 0, v: 0 }, 10, { m: 0, muS: 0.5, muK: 0.4 }, 0.01), RangeError);
});

test('jarak berhenti: simulasi mendekati v0²/(2μg)', () => {
  const p = { m: 5, muS: 0.6, muK: 0.5, g: 9.8 };
  let s = { x: 0, v: 10 };
  let n = 0;
  while (s.v > 0 && n < 100000) { s = stepBody(s, 0, p, 1 / 120); n++; }
  near(s.x, stoppingDistance(10, 0.5, 9.8), 0.1);
  near(s.v, 0);
});

test('stoppingDistance dengan μ = 0 tak hingga', () => {
  assert.equal(stoppingDistance(5, 0), Infinity);
  assert.equal(stoppingDistance(0, 0), 0);
});

test('gesekan kinetik melawan arah gerak (ke kiri)', () => {
  const r = frictionForce({ F: 0, v: -3, m: 10, muS: 0.5, muK: 0.4, g: 10 });
  near(r.friction, 40);
});

test('tarik tambang: selisih gaya', () => {
  near(tugNet([100, 100, 100, 100], [100, 100, 100]), -100);
  near(tugNet([], []), 0);
});
