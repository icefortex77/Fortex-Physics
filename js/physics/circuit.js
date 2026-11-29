/** Rangkaian listrik DC: Modified Nodal Analysis (MNA) dengan eliminasi Gauss. */

export const R_WIRE = 1e-3;
export const R_FUSE = 1e-2;
export const R_AMMETER = 1e-3;
export const R_VOLTMETER = 1e7;
/** Konduktansi kecil ke ground agar simpul mengambang tidak membuat matriks singular. */
export const GMIN = 1e-12;
/** Arus baterai di atas ini dianggap hubung singkat (A). */
export const SHORT_CURRENT = 50;
/** Arus di bawah ini dianggap nol (A). */
export const EPS_CURRENT = 1e-6;

/** Selesaikan A·x = b dengan eliminasi Gauss (pivot parsial). */
export function gaussSolve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-14) throw new Error('singular');
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / M[col][col];
      if (f === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let c = r + 1; c < n; c++) s -= M[r][c] * x[c];
    x[r] = s / M[r][r];
  }
  return x;
}

/** Hambatan elemen pasif; null bila rangkaian terbuka di elemen itu. */
export function resistanceOf(e) {
  switch (e.type) {
    case 'resistor':
    case 'lamp': return Math.max(e.R, R_WIRE);
    case 'wire': return R_WIRE;
    case 'switch': return e.closed ? R_WIRE : null;
    case 'fuse': return e.blown ? null : R_FUSE;
    case 'ammeter': return R_AMMETER;
    case 'voltmeter': return R_VOLTMETER;
    default: return null;
  }
}

/** Kecerahan lampu 0..1 dari daya: P / daya nominal. */
export function lampBrightness(P, pn = 12) {
  return Math.max(0, Math.min(1, P / pn));
}

function emptyResult(error) {
  return { ok: false, error, voltages: {}, elements: [], byId: {}, open: false, shortCircuit: false, ground: null };
}

/** Selesaikan rangkaian. */
export function solveCircuit(elements) {
  const nodeSet = new Set();
  for (const e of elements) { nodeSet.add(e.a); nodeSet.add(e.b); }
  if (nodeSet.size === 0) return { ...emptyResult(), ok: true };

  const batteries = elements.filter((e) => e.type === 'battery');
  const ground = batteries.length ? batteries[0].b : Math.min(...nodeSet);
  const index = new Map();
  for (const n of nodeSet) if (n !== ground) index.set(n, index.size);

  const inner = new Map();
  for (const e of batteries) if (e.r > 0) inner.set(e.id, index.size + inner.size);
  const nNodes = index.size + inner.size;
  const nSrc = batteries.length;
  const size = nNodes + nSrc;
  const A = Array.from({ length: size }, () => new Array(size).fill(0));
  const z = new Array(size).fill(0);
  const idx = (n) => (n === ground ? -1 : index.get(n));

  const stampG = (i, j, g) => {
    if (i >= 0) A[i][i] += g;
    if (j >= 0) A[j][j] += g;
    if (i >= 0 && j >= 0) { A[i][j] -= g; A[j][i] -= g; }
  };
  for (let i = 0; i < nNodes; i++) A[i][i] += GMIN;

  for (const e of elements) {
    if (e.type === 'battery') continue;
    const R = resistanceOf(e);
    if (R === null) continue;
    stampG(idx(e.a), idx(e.b), 1 / R);
  }
  batteries.forEach((e, k) => {
    const row = nNodes + k;
    const p = inner.has(e.id) ? inner.get(e.id) : idx(e.a);
    const q = idx(e.b);
    if (inner.has(e.id)) stampG(p, idx(e.a), 1 / e.r);
    if (p >= 0) { A[p][row] += 1; A[row][p] += 1; }
    if (q >= 0) { A[q][row] -= 1; A[row][q] -= 1; }
    z[row] = e.V;
  });

  let x;
  try {
    x = gaussSolve(A, z);
  } catch {
    return emptyResult('Dua sumber tegangan saling bertentangan atau rangkaian tidak dapat diselesaikan.');
  }
  const volt = (n) => (n === ground ? 0 : x[index.get(n)]);

  const out = [];
  const byId = {};
  batteries.forEach((e, k) => {
    const I = -x[nNodes + k];
    const r = { id: e.id, type: e.type, I, V: volt(e.a) - volt(e.b), P: 0 };
    r.P = r.V * I;
    out.push(r); byId[e.id] = r;
  });
  for (const e of elements) {
    if (e.type === 'battery') continue;
    const R = resistanceOf(e);
    const V = volt(e.a) - volt(e.b);
    const I = R === null ? 0 : V / R;
    const r = { id: e.id, type: e.type, I, V, P: R === null ? 0 : I * I * R };
    out.push(r); byId[e.id] = r;
  }
  const maxI = batteries.reduce((m, e) => Math.max(m, Math.abs(byId[e.id].I)), 0);
  const voltages = {};
  for (const n of nodeSet) voltages[n] = volt(n);
  return {
    ok: true, voltages, elements: out, byId,
    open: batteries.length > 0 && maxI < EPS_CURRENT,
    shortCircuit: batteries.some((e) => byId[e.id].I > SHORT_CURRENT),
    ground
  };
}

/** Selesaikan rangkaian sambil memutus sekring yang kelebihan arus (satu per satu, mulai dari yang paling berlebih) hingga stabil. */
export function settleFuses(elements) {
  const els = elements.map((e) => ({ ...e }));
  const blown = [];
  let shortCircuit = false;
  for (let i = 0; i <= els.length; i++) {
    const r = solveCircuit(els);
    if (i === 0) shortCircuit = r.shortCircuit;
    let worst = null;
    let ratio = 1;
    for (const e of els) {
      if (e.type !== 'fuse' || e.blown) continue;
      const q = Math.abs(r.byId[e.id] ? r.byId[e.id].I : 0) / e.rating;
      if (q > ratio) { ratio = q; worst = e; }
    }
    if (!worst) return { result: r, elements: els, blown, shortCircuit: shortCircuit || r.shortCircuit };
    worst.blown = true;
    blown.push(worst.id);
  }
  return { result: solveCircuit(els), elements: els, blown, shortCircuit };
}
