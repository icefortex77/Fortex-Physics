/** Penyimpanan progres (poin, lencana) dan pengaturan. */
import { CASES, LEVELS, MISSIONS_PER_CASE, getCase } from './cases.js';

export const STORAGE_KEY = 'fortex-physics:v1';
export const MAX_HINTS = 2;
export const HINT_PENALTY = 3;
export const BASE_POINTS = { mudah: 10, sedang: 20, sulit: 30 };

/** Poin sebuah misi setelah dikurangi penalti petunjuk. */
export function hitungPoin(level, hints = 0) {
  const base = BASE_POINTS[level];
  if (base === undefined) return 0;
  const used = Math.min(Math.max(Math.floor(hints) || 0, 0), MAX_HINTS);
  return Math.max(0, base - used * HINT_PENALTY);
}

const DEFAULT_SETTINGS = { theme: 'light', reducedMotion: null, sound: false };

function sanitize(raw) {
  const out = { missions: {}, settings: { ...DEFAULT_SETTINGS } };
  if (!raw || typeof raw !== 'object') return out;
  for (const c of CASES) {
    const src = raw.missions && raw.missions[c.id];
    if (!src || typeof src !== 'object') continue;
    for (let n = 1; n <= MISSIONS_PER_CASE; n++) {
      const m = src[n];
      if (m && typeof m === 'object' && Number.isFinite(m.points)) {
        (out.missions[c.id] ||= {})[n] = {
          points: Math.max(0, Math.min(30, m.points)),
          hints: Math.max(0, Math.min(MAX_HINTS, Number(m.hints) || 0))
        };
      }
    }
  }
  const s = raw.settings || {};
  if (['auto', 'light', 'dark'].includes(s.theme)) out.settings.theme = s.theme;
  if (typeof s.reducedMotion === 'boolean') out.settings.reducedMotion = s.reducedMotion;
  if (typeof s.sound === 'boolean') out.settings.sound = s.sound;
  return out;
}

/** Buat store progres: poin, lencana, dan pengaturan, dengan penyimpanan opsional. */
export function createStore(storage = null) {
  let persistent = Boolean(storage);
  let state = sanitize(null);
  const listeners = new Set();

  if (storage) {
    try {
      const txt = storage.getItem(STORAGE_KEY);
      if (txt) state = sanitize(JSON.parse(txt));
    } catch {  }
  }

  function save() {
    if (storage) {
      try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); persistent = true; } catch { persistent = false; }
    }
    listeners.forEach((fn) => fn());
  }

  const done = (caseId) => state.missions[caseId] || {};
  const store = {
    get persistent() { return persistent; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    isMissionDone: (caseId, n) => Boolean(done(caseId)[n]),
    missionsDone: (caseId) => Object.keys(done(caseId)).length,
    isCaseSolved: (caseId) => Object.keys(done(caseId)).length >= MISSIONS_PER_CASE,
    solvedCount: () => CASES.filter((c) => store.isCaseSolved(c.id)).length,
    badgeCount: () => CASES.reduce((s, c) => s + store.missionsDone(c.id), 0),
    totalPoints: () => CASES.reduce((s, c) => s + Object.values(done(c.id)).reduce((a, m) => a + m.points, 0), 0),
    missionPoints: (caseId, n) => (done(caseId)[n] ? done(caseId)[n].points : 0),

    /** Catat misi selesai (hanya dipanggil bila prediksi benar dan eksperimen terverifikasi). */
    completeMission(caseId, n, { hintsUsed = 0 } = {}) {
      const kasus = getCase(caseId);
      if (!kasus || !Number.isInteger(n) || n < 1 || n > MISSIONS_PER_CASE) return null;
      const wasSolved = store.isCaseSolved(caseId);
      const points = hitungPoin(LEVELS[n - 1], hintsUsed);
      const prev = done(caseId)[n];
      if (!prev || points > prev.points) {
        (state.missions[caseId] ||= {})[n] = { points, hints: Math.min(Math.max(hintsUsed, 0), MAX_HINTS) };
      }
      save();
      return { caseSolved: !wasSolved && store.isCaseSolved(caseId), points, first: !prev };
    },

    /** Hapus progres (pengaturan tetap). */
    resetProgress() { state.missions = {}; save(); },

    getSetting: (k) => state.settings[k],
    setSetting(k, v) { state.settings[k] = v; save(); }
  };
  return store;
}
