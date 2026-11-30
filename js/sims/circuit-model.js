/** Model papan rangkaian (murni, tanpa DOM): grid, komponen bawaan, contoh rangkaian, dan konversi ke netlist solver MNA. */
export const COLS = 14;
export const ROWS = 8;
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const DEF = {
  battery: { V: 9, rint: 0 }, lamp: { R: 6, pn: 12 }, resistor: { R: 6 }, switch: { closed: false },
  fuse: { rating: 3, blown: false }, ammeter: {}, voltmeter: {}, wire: {}
};

let seq = 0;
export const nextId = (p) => `${p}${++seq}`;
/** Buat elemen dari titik (c1,r1) ke (c2,r2) yang lurus. Untuk baterai, (c1,r1) = terminal +. */
export function mk(type, c1, r1, c2, r2, extra = {}) {
  const dx = Math.sign(c2 - c1), dy = Math.sign(r2 - r1);
  const o = dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3;
  const span = Math.abs(c2 - c1) + Math.abs(r2 - r1);
  return { ...DEF[type], ...extra, id: extra.id || `e${++seq}`, type, c: c1, r: r1, o, span };
}
export const PRESET = {
  seri: () => [
    mk('battery', 2, 5, 2, 3), mk('wire', 2, 3, 2, 1), mk('lamp', 2, 1, 4, 1), mk('lamp', 4, 1, 6, 1),
    mk('switch', 6, 1, 8, 1, { closed: true }), mk('wire', 8, 1, 8, 5), mk('wire', 8, 5, 2, 5)],
  paralel: () => [
    mk('battery', 2, 5, 2, 3), mk('wire', 2, 3, 2, 1), mk('wire', 2, 1, 5, 1), mk('wire', 5, 1, 8, 1),
    mk('lamp', 5, 1, 5, 3), mk('wire', 5, 3, 5, 5), mk('lamp', 8, 1, 8, 3), mk('wire', 8, 3, 8, 5),
    mk('wire', 2, 5, 5, 5), mk('wire', 5, 5, 8, 5)],
  singkat: () => [
    mk('battery', 2, 5, 2, 3), mk('wire', 2, 3, 2, 1), mk('fuse', 2, 1, 4, 1, { rating: 3 }), mk('wire', 4, 1, 8, 1),
    mk('wire', 8, 1, 8, 5), mk('wire', 8, 5, 2, 5)],
  kosong: () => []
};
/** Dua terminal elemen dalam koordinat grid. */
export const terminals = (e) => [{ c: e.c, r: e.r }, { c: e.c + DIRS[e.o][0] * e.span, r: e.r + DIRS[e.o][1] * e.span }];
/** Ubah daftar elemen papan menjadi netlist untuk solver MNA. */
export function toSolverList(list) {
  return list.map((e) => {
    const [a, b] = terminals(e);
    return { id: e.id, type: e.type, a: a.r * COLS + a.c, b: b.r * COLS + b.c, V: e.V, r: e.rint, R: e.R, pn: e.pn, closed: e.closed, rating: e.rating, blown: e.blown };
  });
}
export const PRESET_PADAM = () => [
  mk('battery', 2, 6, 2, 4, { V: 9 }), mk('wire', 2, 4, 2, 2), mk('lamp', 2, 2, 4, 2, { id: 'lp' }), mk('wire', 4, 2, 6, 2),
  mk('wire', 8, 2, 8, 6), mk('wire', 8, 6, 2, 6)];
export const PRESET_SERI_PARALEL = () => [
  mk('battery', 1, 3, 1, 1, { V: 9 }), mk('wire', 1, 1, 2, 1), mk('lamp', 2, 1, 4, 1), mk('lamp', 4, 1, 6, 1),
  mk('ammeter', 6, 1, 8, 1, { id: 'amA' }), mk('switch', 8, 1, 10, 1, { id: 'swA' }), mk('wire', 10, 1, 10, 3), mk('wire', 10, 3, 1, 3),
  mk('battery', 1, 7, 1, 5, { V: 9 }), mk('wire', 1, 5, 2, 5), mk('ammeter', 2, 5, 4, 5, { id: 'amB' }),
  mk('switch', 4, 5, 6, 5, { id: 'swB' }), mk('wire', 6, 5, 7, 5), mk('wire', 7, 5, 10, 5),
  mk('lamp', 7, 5, 7, 7), mk('lamp', 10, 5, 10, 7), mk('wire', 1, 7, 7, 7), mk('wire', 7, 7, 10, 7)];
export const PRESET_SEKRING = () => {
  const list = [mk('battery', 1, 5, 1, 3, { V: 12 }), mk('ammeter', 1, 3, 1, 1, { id: 'amT' }), mk('fuse', 1, 1, 3, 1, { id: 'fz', rating: 2.5 })];
  const cs = [5, 7, 9, 11];
  let prev = 3;
  for (const c of cs) { list.push(mk('wire', prev, 1, c, 1)); prev = c; }
  prev = 1;
  for (const c of cs) { list.push(mk('wire', prev, 5, c, 5)); prev = c; }
  cs.forEach((c, i) => {
    list.push(mk('lamp', c, 1, c, 3, { id: `l${i + 1}`, R: 12 }), mk('switch', c, 3, c, 5, { id: `s${i + 1}` }));
  });
  return list;
};

