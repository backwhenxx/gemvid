// @ts-nocheck
// Путь чемодана (мир chemodan): ломаные со скруглениями, параметр s — длина пути. Ноги пути: 0…  подземелье, 1000+ погрузка в самолёт,
// 2000+ тележка на перроне, 3000+ выезд из шторки в аэропорту прилёта. Без three — чтобы считать s из консоли (node).
const LEGS = [
  {s0: 0, pts: [[-8, 1.6, 0, 0], [10, 1.6, 0, 3], [46, -13.4, 0, 4], [100.5, -13.4, 0, 1], [102.5, -14, 0, 1], [116, -14, 0, 4], [128, -18, 0, 4], [148, -18, 0, 4], [160, -15.4, 0, 4], [184, -15.4, 0, 0], [184, -8, 0, 0], [184, -8, -4.6, 0],
    [184, -8, 0, 0], [184, -15.4, 0, 0], [222, -15.4, 0, 0], [222, -20.4, -6.5, 1], [222, -20.4, -9, 1.6], [233, -20.4, -9, 0]]},
  {s0: 1000, pts: [[340, 2.6, -1, 0], [340, 7.4, -1, 0], [340, 7.4, -14, 0]]},
  {s0: 2000, pts: [[318, 2.75, -3, 0], [328, 2.75, -3, 0]]},
  {s0: 3000, pts: [[10, 1.6, 0, 0], [-8, 1.6, 0, 0]]},
];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]);
for (const L of LEGS) {
  const Q = [L.pts[0].slice(0, 3)];
  for (let i = 1; i < L.pts.length; i++) {
    const a = L.pts[i - 1], b = L.pts[i], c = L.pts[i + 1];
    if (!c || !b[3]) { Q.push(b.slice(0, 3)); continue; }
    const u = sub(b, a), v = sub(c, b), r = Math.min(b[3], len(u) * 0.49, len(v) * 0.49), lu = len(u), lv = len(v);
    const p1 = b.slice(0, 3).map((x, k) => x - u[k] / lu * r), p2 = b.slice(0, 3).map((x, k) => x + v[k] / lv * r);
    for (let j = 0; j <= 10; j++) { const t = j / 10; Q.push(p1.map((x, k) => (1 - t) * (1 - t) * x + 2 * t * (1 - t) * b[k] + t * t * p2[k])); }
  }
  L.q = Q; L.c = [0]; for (let i = 1; i < Q.length; i++) L.c.push(L.c[i - 1] + len(sub(Q[i], Q[i - 1]))); L.L = L.c[L.c.length - 1];
}
export const legOf = (s) => LEGS[Math.min(3, Math.max(0, Math.floor(s / 1000)))];
export const posAt = (s) => {
  const L = legOf(s), u = Math.min(L.L, Math.max(0, s - L.s0)); let lo = 0, hi = L.c.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L.c[m] <= u) lo = m; else hi = m; }
  const k = (u - L.c[lo]) / Math.max(1e-9, L.c[hi] - L.c[lo]);
  return [0, 1, 2].map((j) => L.q[lo][j] + (L.q[hi][j] - L.q[lo][j]) * k);
};
// s по координате x на участке, где путь идёт вправо (от s0)
export const sAtX = (x, from = 0) => { for (let s = from; s < 400; s += 0.05) if (posAt(s)[0] >= x - 1e-6) return s; return 400; };
export const SLIFT = sAtX(184);              // подъехал к лифту стеллажа
export const SCELL = SLIFT + 7.4 + 4.6;      // стоит в ячейке
export const SBACK = SCELL + 4.6 + 7.4;      // снова на пути
export const SCHUTE = SBACK + 38;            // над жёлобом
export const STRAY = sAtX(102.6);            // встал в лоток
export const SEND = LEGS[0].L;
