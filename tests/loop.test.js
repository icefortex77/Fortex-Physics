import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStepper, FIXED_DT, MAX_FRAME } from '../js/core/loop.js';

test('stepper menjalankan langkah tetap 1/120 s', () => {
  let n = 0, total = 0;
  const s = createStepper((dt) => { n++; total += dt; });
  s.advance(1 / 60);
  assert.equal(n, 2);
  assert.ok(Math.abs(total - 1 / 60) < 1e-9);
});

test('sisa waktu (accumulator) dibawa ke frame berikutnya', () => {
  let n = 0;
  const s = createStepper(() => { n++; });
  s.advance(FIXED_DT * 0.6);
  assert.equal(n, 0);
  s.advance(FIXED_DT * 0.6);
  assert.equal(n, 1);
});

test('delta frame dijepit setelah tab tidak aktif', () => {
  let total = 0;
  const s = createStepper((dt) => { total += dt; });
  s.advance(30);
  assert.ok(total <= MAX_FRAME + 1e-9, `total ${total}`);
});

test('delta negatif atau nol tidak menjalankan langkah; reset menghapus sisa', () => {
  let n = 0;
  const s = createStepper(() => { n++; });
  s.advance(-1); s.advance(0);
  assert.equal(n, 0);
  s.advance(FIXED_DT * 0.9);
  s.reset();
  assert.equal(s.leftover, 0);
});
