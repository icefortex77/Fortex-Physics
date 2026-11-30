import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { CASES, LINKS, LEVELS, MISSIONS_PER_CASE, TOTAL_MISSIONS, getCase } from '../js/core/cases.js';

test('empat kasus, id unik, nomor berurutan, tiga misi bertingkat', () => {
  assert.equal(CASES.length, 4);
  assert.equal(new Set(CASES.map((c) => c.id)).size, 4);
  CASES.forEach((c, i) => {
    assert.equal(c.no, i + 1);
    assert.equal(c.misi.length, MISSIONS_PER_CASE);
    assert.deepEqual(c.misi.map((m) => m.level), LEVELS);
  });
  assert.equal(TOTAL_MISSIONS, 12);
  assert.equal(getCase('jejak-rem').sim, 'forces');
  assert.equal(getCase('nope'), undefined);
});

test('benang merah merujuk kasus yang ada', () => {
  for (const l of LINKS) { assert.ok(getCase(l.from)); assert.ok(getCase(l.to)); assert.notEqual(l.from, l.to); }
});

test('judul misi dan id simulasi sama dengan yang ada di berkas simulasi', () => {
  for (const c of CASES) {
    const path = new URL(`../js/sims/${c.sim}.js`, import.meta.url);
    assert.ok(existsSync(path), `modul simulasi ${c.sim} ada`);
    const src = readFileSync(path, 'utf8');
    assert.match(src, new RegExp(`export const id = '${c.sim}'`));
    c.misi.forEach((m, i) => {
      assert.ok(src.includes(`judul: '${m.judul}', level: '${m.level}'`), `${c.sim}: misi ${i + 1} "${m.judul}" cocok`);
    });
  }
});
