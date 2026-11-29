import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveCircuit, settleFuses, gaussSolve, lampBrightness } from '../js/physics/circuit.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const bat = (id, a, b, V, r = 0) => ({ id, type: 'battery', a, b, V, r });
const res = (id, a, b, R) => ({ id, type: 'resistor', a, b, R });

test('9 V dengan 3 Ω dan 6 Ω seri memberi I = 1 A', () => {
  const r = solveCircuit([bat('b', 1, 0, 9), res('r1', 1, 2, 3), res('r2', 2, 0, 6)]);
  assert.ok(r.ok);
  near(r.byId.b.I, 1);
  near(r.byId.r1.I, 1);
  near(r.byId.r1.V, 3);
  near(r.byId.r2.V, 6);
  assert.equal(r.open, false);
});

test('paralel 3 Ω dan 6 Ω: R_eq = 2 Ω dan I = 4,5 A', () => {
  const r = solveCircuit([bat('b', 1, 0, 9), res('r1', 1, 0, 3), res('r2', 1, 0, 6)]);
  near(r.byId.b.I, 4.5);
  near(r.byId.r1.I, 3);
  near(r.byId.r2.I, 1.5);
  near(9 / r.byId.b.I, 2);
});

test('rangkaian terbuka: saklar terbuka, arus nol', () => {
  const r = solveCircuit([bat('b', 1, 0, 9), { id: 's', type: 'switch', a: 1, b: 2, closed: false }, res('r', 2, 0, 5)]);
  assert.equal(r.open, true);
  near(r.byId.b.I, 0);
  near(r.byId.r.I, 0, 1e-9);
});

test('saklar tertutup mengalirkan arus', () => {
  const r = solveCircuit([bat('b', 1, 0, 9), { id: 's', type: 'switch', a: 1, b: 2, closed: true }, res('r', 2, 0, 9)]);
  near(r.byId.b.I, 1, 1e-3);
  assert.equal(r.open, false);
});

test('hubung singkat terdeteksi', () => {
  const r = solveCircuit([bat('b', 1, 0, 9), { id: 'w', type: 'wire', a: 1, b: 0 }]);
  assert.equal(r.shortCircuit, true);
  assert.ok(r.byId.b.I > 1000);
});

test('hambatan dalam baterai: V terminal = V − I·r', () => {
  const r = solveCircuit([bat('b', 1, 0, 9, 1), res('r', 1, 0, 8)]);
  near(r.byId.b.I, 1);
  near(r.byId.b.V, 8);
});

test('sekring putus bila arus melebihi batas, lalu rangkaian terbuka', () => {
  const els = [bat('b', 1, 0, 9), res('r', 1, 2, 1), { id: 'f', type: 'fuse', a: 2, b: 0, rating: 5, blown: false }];
  const s = settleFuses(els);
  assert.deepEqual(s.blown, ['f']);
  assert.equal(s.result.open, true);
  near(s.result.byId.r.I, 0, 1e-9);
});

test('sekring tidak putus bila arus di bawah batas', () => {
  const els = [bat('b', 1, 0, 9), res('r', 1, 2, 9), { id: 'f', type: 'fuse', a: 2, b: 0, rating: 5, blown: false }];
  const s = settleFuses(els);
  assert.deepEqual(s.blown, []);
  assert.ok(s.result.byId.b.I > 0.9);
});

test('voltmeter paralel membaca tegangan komponen', () => {
  const r = solveCircuit([bat('b', 1, 0, 9), res('r1', 1, 2, 3), res('r2', 2, 0, 6), { id: 'v', type: 'voltmeter', a: 2, b: 0 }]);
  near(r.byId.v.V, 6, 1e-3);
});

test('amperemeter seri membaca arus', () => {
  const r = solveCircuit([bat('b', 1, 0, 9), { id: 'a', type: 'ammeter', a: 1, b: 2 }, res('r', 2, 0, 9)]);
  near(r.byId.a.I, 1, 1e-3);
});

test('lampu: P = I²R dan kecerahan', () => {
  const r = solveCircuit([bat('b', 1, 0, 9), { id: 'l', type: 'lamp', a: 1, b: 0, R: 6, pn: 12 }]);
  near(r.byId.l.P, 13.5);
  near(lampBrightness(r.byId.l.P, 12), 1);
  near(lampBrightness(6, 12), 0.5);
  near(lampBrightness(0, 12), 0);
});

test('dua sumber ideal bertentangan menghasilkan ok = false', () => {
  const r = solveCircuit([bat('b1', 1, 0, 9), bat('b2', 1, 0, 5)]);
  assert.equal(r.ok, false);
  assert.ok(r.error.length > 0);
});

test('rangkaian kedua yang mengambang tetap terselesaikan', () => {
  const r = solveCircuit([bat('b1', 1, 0, 9), res('r1', 1, 0, 9), bat('b2', 3, 4, 5), res('r2', 3, 4, 5)]);
  near(r.byId.b1.I, 1);
  near(r.byId.b2.I, 1, 1e-6);
});

test('tanpa elemen dan tanpa baterai', () => {
  assert.ok(solveCircuit([]).ok);
  const r = solveCircuit([res('r', 1, 2, 5)]);
  near(r.byId.r.I, 0, 1e-9);
  assert.equal(r.open, false);
});

test('eliminasi Gauss', () => {
  const x = gaussSolve([[2, 1], [1, 3]], [4, 7]);
  near(x[0], 1);
  near(x[1], 2);
  assert.throws(() => gaussSolve([[1, 1], [1, 1]], [1, 2]));
});
