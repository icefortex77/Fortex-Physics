import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, match, pathFromHash } from '../js/core/router.js';

const routes = ['/', '/tentang', '/kasus/:id', '/kasus/:id/lab', '/kasus/:id/misi/:n'].map((path) => ({ path, c: compile(path) }));

test('pathFromHash', () => {
  assert.equal(pathFromHash(''), '/');
  assert.equal(pathFromHash('#'), '/');
  assert.equal(pathFromHash('#/'), '/');
  assert.equal(pathFromHash('#/tentang'), '/tentang');
  assert.equal(pathFromHash('#kasus/x'), '/kasus/x');
  assert.equal(pathFromHash('#/kasus/x?a=1'), '/kasus/x');
});

test('match mengambil parameter rute', () => {
  assert.equal(match(routes, '/').route.path, '/');
  assert.deepEqual(match(routes, '/kasus/jejak-rem').params, { id: 'jejak-rem' });
  assert.deepEqual(match(routes, '/kasus/jejak-rem/misi/2').params, { id: 'jejak-rem', n: '2' });
  assert.equal(match(routes, '/kasus/jejak-rem/lab').route.path, '/kasus/:id/lab');
  assert.equal(match(routes, '/kasus/x/').route.path, '/kasus/:id');
});

test('rute tidak dikenal dan encoding rusak mengembalikan null', () => {
  assert.equal(match(routes, '/hantu'), null);
  assert.equal(match(routes, '/kasus/a/b/c/d'), null);
  assert.equal(match(routes, '/kasus/%E0%A4%A'), null);
});
