import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, hitungPoin, STORAGE_KEY, MAX_HINTS, HINT_PENALTY } from '../js/core/store.js';

const memStorage = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
};

test('hitungPoin: 10/20/30 dikurangi 3 per petunjuk, maksimal 2 petunjuk', () => {
  assert.equal(hitungPoin('mudah', 0), 10);
  assert.equal(hitungPoin('sedang', 1), 17);
  assert.equal(hitungPoin('sulit', 2), 24);
  assert.equal(hitungPoin('sulit', 9), 30 - MAX_HINTS * HINT_PENALTY);
  assert.equal(hitungPoin('sulit', -3), 30);
  assert.equal(hitungPoin('tidak-ada', 0), 0);
});

test('completeMission menyimpan poin dan menandai kasus terpecahkan saat misi ke-3', () => {
  const s = createStore(memStorage());
  assert.equal(s.completeMission('jejak-rem', 1, { hintsUsed: 0 }).caseSolved, false);
  assert.equal(s.completeMission('jejak-rem', 2, { hintsUsed: 1 }).caseSolved, false);
  const last = s.completeMission('jejak-rem', 3, { hintsUsed: 2 });
  assert.equal(last.caseSolved, true);
  assert.equal(s.isCaseSolved('jejak-rem'), true);
  assert.equal(s.totalPoints(), 10 + 17 + 24);
  assert.equal(s.badgeCount(), 3);
  assert.equal(s.solvedCount(), 1);
});

test('mengulang misi tidak menggandakan poin; poin terbaik yang disimpan', () => {
  const s = createStore(memStorage());
  s.completeMission('timbangan-palsu', 2, { hintsUsed: 2 });
  assert.equal(s.missionPoints('timbangan-palsu', 2), 14);
  const again = s.completeMission('timbangan-palsu', 2, { hintsUsed: 0 });
  assert.equal(again.first, false);
  assert.equal(s.missionPoints('timbangan-palsu', 2), 20);
  s.completeMission('timbangan-palsu', 2, { hintsUsed: 2 });
  assert.equal(s.missionPoints('timbangan-palsu', 2), 20);
  assert.equal(s.totalPoints(), 20);
});

test('caseSolved hanya true sekali (saat pertama kali terpecahkan)', () => {
  const s = createStore(memStorage());
  [1, 2, 3].forEach((n) => s.completeMission('sidik-jari-statis', n));
  assert.equal(s.completeMission('sidik-jari-statis', 3).caseSolved, false);
});

test('argumen tidak valid ditolak', () => {
  const s = createStore(memStorage());
  assert.equal(s.completeMission('kasus-hantu', 1), null);
  assert.equal(s.completeMission('jejak-rem', 0), null);
  assert.equal(s.completeMission('jejak-rem', 4), null);
  assert.equal(s.completeMission('jejak-rem', 1.5), null);
  assert.equal(s.badgeCount(), 0);
});

test('progres bertahan antar sesi dan resetProgress tidak menghapus pengaturan', () => {
  const st = memStorage();
  const a = createStore(st);
  a.completeMission('korsleting-misterius', 1);
  a.setSetting('theme', 'dark');
  const b = createStore(st);
  assert.equal(b.isMissionDone('korsleting-misterius', 1), true);
  assert.equal(b.getSetting('theme'), 'dark');
  b.resetProgress();
  assert.equal(b.badgeCount(), 0);
  assert.equal(b.getSetting('theme'), 'dark');
  assert.equal(createStore(st).badgeCount(), 0);
});

test('data rusak atau dimanipulasi dibersihkan', () => {
  const bad = memStorage({
    [STORAGE_KEY]: JSON.stringify({
      missions: { 'jejak-rem': { 1: { points: 9999, hints: 50 }, 2: 'x', 7: { points: 5 } }, hantu: { 1: { points: 5 } } },
      settings: { theme: 'neon', reducedMotion: 'ya', sound: 1 }
    })
  });
  const s = createStore(bad);
  assert.equal(s.missionPoints('jejak-rem', 1), 30);
  assert.equal(s.isMissionDone('jejak-rem', 2), false);
  assert.equal(s.badgeCount(), 1);
  assert.equal(s.getSetting('theme'), 'light');
  assert.equal(s.getSetting('reducedMotion'), null);
  assert.equal(s.getSetting('sound'), false);
  assert.doesNotThrow(() => createStore(memStorage({ [STORAGE_KEY]: '{bukan json' })));
});

test('tanpa storage (diblokir): tetap jalan di memori dan persistent=false', () => {
  const s = createStore(null);
  assert.equal(s.persistent, false);
  s.completeMission('jejak-rem', 1);
  assert.equal(s.badgeCount(), 1);
});

test('storage yang melempar error saat menyimpan tidak merusak aplikasi', () => {
  const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
  const s = createStore(full);
  assert.doesNotThrow(() => s.completeMission('jejak-rem', 1));
  assert.equal(s.persistent, false);
  assert.equal(s.badgeCount(), 1);
});

test('subscribe dipanggil saat data berubah dan bisa berhenti', () => {
  const s = createStore(null);
  let n = 0;
  const off = s.subscribe(() => { n++; });
  s.completeMission('jejak-rem', 1);
  off();
  s.completeMission('jejak-rem', 2);
  assert.equal(n, 1);
});
