import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settleFuses } from '../js/physics/circuit.js';
import { PRESET_PADAM, PRESET_SERI_PARALEL, PRESET_SEKRING, PRESET, toSolverList, mk } from '../js/sims/circuit-model.js';

const near = (a, b, e = 0.02) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const run = (list) => settleFuses(toSolverList(list));

test('misi 1: celah membuat lampu padam, kabel penutup menyalakannya', () => {
  const list = PRESET_PADAM();
  assert.equal(run(list).result.open, true);
  list.push(mk('wire', 6, 2, 8, 2));
  const r = run(list).result;
  assert.equal(r.open, false);
  near(Math.abs(r.byId.lp.I), 1.5, 0.01);
});

test('misi 2: seri 0,75 A dan paralel 3 A setelah saklar ditutup', () => {
  const list = PRESET_SERI_PARALEL();
  assert.equal(run(list).result.open, true);
  list.find((e) => e.id === 'swA').closed = true;
  list.find((e) => e.id === 'swB').closed = true;
  const r = run(list).result;
  near(Math.abs(r.byId.amA.I), 0.75);
  near(Math.abs(r.byId.amB.I), 3, 0.05);
});

test('misi 3: dua lampu aman (2 A), tiga lampu memutus sekring 2,5 A', () => {
  const list = PRESET_SEKRING();
  const close = (n) => { for (let i = 1; i <= 4; i++) list.find((e) => e.id === `s${i}`).closed = i <= n; };
  close(2);
  let s = run(list);
  assert.deepEqual(s.blown, []);
  near(Math.abs(s.result.byId.amT.I), 2, 0.03);
  close(3);
  s = run(list);
  assert.deepEqual(s.blown, ['fz']);
  assert.equal(s.result.open, true);
});

test('contoh lab: seri, paralel, hubung singkat', () => {
  near(run(PRESET.seri()).result.elements.find((e) => e.type === 'battery').I, 0.75, 0.01);
  near(run(PRESET.paralel()).result.elements.find((e) => e.type === 'battery').I, 3, 0.05);
  assert.deepEqual(run(PRESET.singkat()).blown.length, 1);
});
