// @ts-nocheck
// Мир «Топ-5 самых глубоких пещер» (04.12, по образцу metroglub): один разрез горного массива, 1 ед. = 50 м.
// Слева склон к долине (Лампрехтсофен: вход у подножия, ход идёт вверх до плато), дальше на плато Снежная, Сарма, Верёвкина, Крубера.
// Пещера — цепочка колодцев и меандров (тёмная лента с каймой), рисуется по длине параметром cN; dN — фонарик спелеолога на пути;
// f2 — вода поднимается снизу по Верёвкиной; сифоны внизу №1 и №2; sea — пунктир уровня моря на −2285 м (вход Верёвкиной).
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, vnoise} from '../kit';

const XF = -19, VAL = -34.8;
export function S(x, z) {
  const flank = VAL * sm((XF - x) / 9);
  const back = 5 * sm((-z - 8) / 16) * (0.6 + 0.4 * Math.sin(x * 0.11 + 1));
  return 0.12 * Math.sin(x * 0.8 + z * 0.5) * sm((-z - 1.5) / 3) + flank + back * (x > XF - 4 ? 1 : 0.25);
}
const BOT = -62;
const D = [-1.0, -6.5, -13.5, -21.5, -29.5, -37.5, -48];
const B = [
  (x) => S(x, 0),
  (x) => S(x, 0) - 0.3,
  ...D.map((d, i) => (x) => Math.min(S(x, 0) - 0.3 - 0.01 * (i + 1), d + 0.5 * Math.sin(x * (0.2 + 0.05 * i) + i))),
  () => BOT,
];
const LAYERS = ['meadow', 'soil', 'limeA', 'limeB', 'limeC', 'limeD', 'limeE', 'marl', 'shale'];

// пещеры: x входа, глубина (ед.), seed
const CV = [
  {x: -16.6, d: 34.4},   // 5 Лампрехтсофен (путь задан вручную, снизу вверх)
  {x: -10, d: 35.2, s: 41},    // 4 Снежная
  {x: -1.5, d: 36.6, s: 17},   // 3 Сарма
  {x: 7, d: 44.2, s: 29},      // 2 Верёвкина
  {x: 15.5, d: 44.5, s: 33},   // 1 Крубера-Воронья
];
function genPath(c, i) {
  if (i === 0) return [[-27.6, -34.45], [-25.5, -34.0], [-24.0, -31.5], [-24.2, -27], [-22.6, -25.8], [-22.4, -21], [-21, -19.6], [-20.8, -14], [-19.2, -12.8], [-19, -7], [-17.6, -6], [-17.4, -2.5], [-16.6, S(-16.6, 0) + 0.05]];
  const r = rnd(c.s), P = [[c.x, S(c.x, 0) + 0.05]];
  let x = c.x, y = P[0][1], shaft = true;
  const bot = -c.d;
  while (y > bot + 0.01) {
    if (shaft) { y = Math.max(bot, y - (i === 2 ? 3.5 + r() * 3.5 : 2.2 + r() * 3.8)); }
    else { let dx = (0.8 + r() * 1.5) * (r() < 0.5 ? -1 : 1); if (Math.abs(x + dx - c.x) > 2.6) dx = -dx; x += dx; y = Math.max(bot, y - 0.2 - r() * 0.7); }
    P.push([x, y]); shaft = !shaft;
  }
  // на дне — горизонтальная галерея к сифону (у №1 и №2 длиннее)
  P.push([x + (i >= 3 ? 2.2 : 1.2), bot + 0.25]);
  return P;
}
const PATHS = CV.map(genPath);
const pathAt = (P, u) => {
  const L = [0]; for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const s = u * L[L.length - 1]; let k = 1; while (k < P.length - 1 && L[k] < s) k++;
  const f = (s - L[k - 1]) / Math.max(1e-6, L[k] - L[k - 1]);
  return [lerp(P[k - 1][0], P[k][0], f), lerp(P[k - 1][1], P[k][1], f)];
};
const bottomOf = (i) => PATHS[i][i === 0 ? 0 : PATHS[i].length - 1];

export const T = {
  c5: [-26.6, -34.2, 0.1], c5top: [-16.6, -0.4, 0.1], val: [-34, -34.6, -3],
  c4: [-10, -2.6, 0.1], c4b: [bottomOf(1)[0], bottomOf(1)[1] + 0.4, 0.1],
  c3: [pathAt(PATHS[2], 0.45)[0], pathAt(PATHS[2], 0.45)[1], 0.1], c3b: [bottomOf(2)[0], bottomOf(2)[1] + 0.4, 0.1],
  c2: [bottomOf(3)[0] - 0.6, bottomOf(3)[1] + 0.3, 0.1], sea: [12, -45.7, 0.1], flood: [pathAt(PATHS[3], 0.93)[0], pathAt(PATHS[3], 0.93)[1], 0.1],
  c1: [bottomOf(4)[0] - 0.4, bottomOf(4)[1] + 0.3, 0.1], c1top: [15.5, 0.1, 0.1], camp: [17.6, 0.6, -1.2],
  r1: [12.1, -44.3, 0.1], r2: [3.6, -44.0, 0.1],
};
export const CAMS = {
  hook: {pos: [16.2, 1.6, 15], look: [15.6, -1.6, 0], fov: 40},
  hook2: {pos: [14.5, -18, 74], look: [14.5, -21.5, 0], fov: 40},
  p5: {pos: [-21.5, -14.5, 66], look: [-21.5, -17.5, 0], fov: 40},
  p5b: {pos: [-25, -31.5, 22], look: [-25.5, -32.8, 0], fov: 40},
  p4: {pos: [-9.6, -15.5, 66], look: [-9.8, -18.5, 0], fov: 40},
  p4t: {pos: [-9.6, -1.2, 18], look: [-9.9, -3.4, 0], fov: 40},
  p3: {pos: [-1.2, -16, 68], look: [-1.4, -19, 0], fov: 40},
  p2: {pos: [7.2, -19.5, 76], look: [7.2, -22.5, 0], fov: 40},
  p2b: {pos: [8.2, -40.5, 24], look: [8.0, -42.6, 0], fov: 40},
  p1: {pos: [15.4, -19.5, 76], look: [15.4, -22.5, 0], fov: 40},
  p1b: {pos: [16.6, -40.8, 22], look: [16.4, -43.0, 0], fov: 40},
  fin: {pos: [11.2, -37, 40], look: [11.2, -41, 0], fov: 40},
  cover: {pos: [11.5, -17, 78], look: [11.5, -21, 0], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {meadow: '#9cbf6a', soil: '#7a5f4a', limeA: '#e6dcc4', limeB: '#b9a888', limeC: '#ddd0b2', limeD: '#a89a80', limeE: '#cfc2a4', marl: '#9c8670', shale: '#7d716a',
    hillMid: '#8fae8c', hillFar: '#aebfd4', tentA: '#e8743c', tentB: '#3f8fc4', chalet: '#f2e6cf'});
  const {add, box, cyl, blob, fir, cloud} = K;
  const X0 = -46, X1 = 38, Z0 = -34;
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, []);
  ground(K, S, 'meadow', X0, X1, Z0);
  hills(K, 'hillMid', -33.5, -70, (x, z) => S(x, -34) - 0.3 + 10 * sm((-z - 34) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + 1.2 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -66, -170, (x, z) => -6 + 30 * sm((-z - 66) / 70) * (0.5 + 0.5 * Math.sin(x * 0.05 + 2.2)) + 3 * vnoise(x * 0.06, 3, z * 0.06), 5);

  // камни и окаменелые прожилки в известняке (в стороне от пещер)
  {
    const r = rnd(23), near = (x, y) => PATHS.some((P) => P.some(([px, py]) => Math.abs(x - px) < 1.8 && Math.abs(y - py) < 3.2));
    for (let i = 0, n = 0; i < 4000 && n < 90; i++) {
      const x = lerp(-30, 30, r()), y = lerp(-50, -1.5, r()), rr = 0.3 + r() * 0.4;
      if (y > B[1](x) - 0.8 || near(x, y)) continue;
      add(blob(rr, n * 2.3 + 1, 0.28, 1.3, 1.4, 0.7, 0.4), y > -30 ? 'stone' : 'gravel', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); n++;
    }
  }

  // ── пещеры: кайма + тёмный ход + вода; ленты из отрезков и круглых суставов
  const rimM = new THREE.MeshBasicMaterial({color: '#5e4a3c', fog: false}), darkM = new THREE.MeshBasicMaterial({color: '#241c19', fog: false}), waterM = new THREE.MeshBasicMaterial({color: '#4f9fd8', fog: false});
  const seg = new THREE.PlaneGeometry(1, 1); seg.translate(0, 0.5, 0);
  const disc = new THREE.CircleGeometry(0.5, 14);
  const ribbon = (P, w, mat, z, ro) => {
    const g = new THREE.Group(); scene.add(g);
    const S_ = [], J = [];
    for (let k = 1; k < P.length; k++) {
      const [ax, ay] = P[k - 1], [bx, by] = P[k], L = Math.hypot(bx - ax, by - ay), vert = Math.abs(bx - ax) < 0.01;
      const m = new THREE.Mesh(seg, mat); m.position.set(ax, ay, z); m.rotation.z = Math.atan2(bx - ax, by - ay) * -1; m.scale.x = vert ? w * 1.25 : w; m.renderOrder = ro; g.add(m);
      const j = new THREE.Mesh(disc, mat); j.scale.setScalar(vert ? w * 1.25 : w); j.renderOrder = ro; g.add(j);
      S_.push({m, j, ax, ay, bx, by, L}); }
    const tot = S_.reduce((a, s) => a + s.L, 0);
    const end = new THREE.Mesh(disc, mat); end.scale.setScalar(w * 1.1); end.renderOrder = ro; g.add(end);
    // показать участок пути [u0, u1]
    const set = (u0, u1) => {
      const s0 = u0 * tot, s1 = u1 * tot; let acc = 0, any = false;
      S_.forEach((s) => {
        const a = Math.max(s0, acc), b = Math.min(s1, acc + s.L), on = b > a + 1e-4;
        s.m.visible = s.j.visible = on;
        if (on) { const fa = (a - acc) / s.L, fb = (b - acc) / s.L; s.m.position.set(lerp(s.ax, s.bx, fa), lerp(s.ay, s.by, fa), z); s.m.scale.y = (fb - fa) * s.L; s.j.position.set(lerp(s.ax, s.bx, fa), lerp(s.ay, s.by, fa), z);
          if (fb < 1) { end.position.set(lerp(s.ax, s.bx, fb), lerp(s.ay, s.by, fb), z); } any = true; }
        acc += s.L;
      });
      end.visible = any; if (any && s1 >= tot - 1e-4) { const l = S_[S_.length - 1]; end.position.set(l.bx, l.by, z); }
    };
    return {set, tot};
  };
  const caves = PATHS.map((P, i) => {
    const rim = ribbon(P, 1.15, rimM, 0.03, 4), dark = ribbon(P, 0.78, darkM, 0.05, 5), water = ribbon(P, 0.5, waterM, 0.07, 6);
    // фонарик спелеолога
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({color: '#ffe08a'})); lamp.renderOrder = 8; scene.add(lamp);
    const halo = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({color: '#ffd36a', transparent: true, opacity: 0.35, depthWrite: false})); halo.scale.setScalar(1.3); halo.renderOrder = 7; scene.add(halo);
    return {rim, dark, water, lamp, halo, P};
  });
  // снег и лёд на дне входного колодца Снежной
  const snowU = (() => { const P = PATHS[1]; return [P[1][0], P[1][1]]; })();
  const snowG = new THREE.Group(); snowG.position.set(snowU[0], snowU[1] + 0.12, 0.09); scene.add(snowG);
  add(blob(0.42, 7, 0.2, 1.4, 1.5, 0.55, 0.4), 'snow', 0, 0, 0, {parent: snowG, cast: false});
  add(blob(0.26, 9, 0.2, 1.4, 1.2, 0.7, 0.4), 'ice', 0.25, 0.12, 0.03, {parent: snowG, cast: false});
  snowG.traverse((m) => { m.renderOrder = 7; });

  // пунктир уровня моря
  const seaD = []; for (let x = -8; x < 30; x += 1.3) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({color: '#2f78d0', fog: false})); m.position.set(x, -45.7, 0.09); m.renderOrder = 9; scene.add(m); seaD.push([m, x]); }

  // жёлтые рулетки глубины
  const rulers = CV.map((c, i) => {
    const up = i === 0, x = i === 0 ? -14.9 : c.x - 3.4, y0 = up ? -34.45 : S(x, 0), Dp = up ? 34.45 + S(x, 0) : y0 + c.d;
    const g = new THREE.BoxGeometry(0.14, 1, 0.04); g.translate(0, up ? 0.5 : -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#f2c230', fog: false})); m.position.set(x, y0, 0.06); m.renderOrder = 5; scene.add(m);
    const tip = box(0.5, 0.08, 0.04, 'jarA', x, 0, 0.08, {cast: false, mat: {emissive: 1, ei: 0.4}});
    return {m, tip, Dp, up, y0};
  });

  // ── поверхность: камни-карры, снежники, ели, лагерь у Круберы и Верёвкиной
  {
    const r = rnd(5);
    for (let i = 0; i < 70; i++) { const x = lerp(-18, 34, r()), z = -0.8 - r() * 22; if (CV.some((c) => Math.abs(x - c.x) < 1.4 && z > -3)) continue; add(blob(0.25 + r() * 0.35, i + 3, 0.3, 1.3, 1.2, 0.7, 1), 'stone', x, S(x, z) + 0.05, z, {rot: [0, r() * 3, 0]}); }
    for (let i = 0; i < 16; i++) { const x = lerp(-17, 34, r()), z = -4 - r() * 24; add(blob(0.9 + r() * 0.9, i + 40, 0.15, 1.2, 1.6, 0.12, 1.1, 1), 'snow', x, S(x, z) + 0.06, z, {cast: false}); }
    for (let i = 0; i < 30; i++) { const x = lerp(-17, 34, r()), z = -2.5 - r() * 26; if (CV.some((c) => Math.abs(x - c.x) < 2 && z > -4)) continue; fir(x, S(x, z) - 0.05, z, 0.32 + r() * 0.22, r() < 0.4); }
    // долина: ели, дорога, домики
    for (let i = 0; i < 22; i++) { const x = lerp(-45, -29, r()), z = -1.5 - r() * 26; fir(x, S(x, z) - 0.05, z, 0.35 + r() * 0.25); }
    box(18, 0.06, 1.0, 'asphalt', -37, VAL + 0.07, -2.0, {r: 0.02, cast: false});
    for (const [x, z] of [[-33.5, -4], [-36.5, -5.2], [-40, -4.3]]) { const y = S(x, z); box(1.0, 0.7, 0.8, 'chalet', x, y + 0.35, z, {r: 0.03}); const rf = box(0.75, 0.08, 0.95, 'roof', x - 0.27, y + 0.86, z, {r: 0.02}); rf.rotation.z = 0.6; const rf2 = box(0.75, 0.08, 0.95, 'roof', x + 0.27, y + 0.86, z, {r: 0.02}); rf2.rotation.z = -0.6; box(0.22, 0.22, 0.03, 'glass', x + 0.2, y + 0.4, z + 0.42, {cast: false, mat: {emissive: 1, win: 1, ei: 0.9}}); }
    // вход-грот у подножия: арка и фонари
    for (let k = 0; k < 3; k++) box(0.12, 0.12, 0.05, 'lamp', -26.6 + k * 0.7, -33.85, 0.1, {cast: false, mat: {emissive: 1, ei: 1.3}});
    // лагеря: палатки и бочки
    const tent = (x, z, role) => { const y = S(x, z); const m = add(new THREE.ConeGeometry(0.45, 0.6, 4), role, x, y + 0.3, z, {rot: [0, 0.4, 0]}); return m; };
    tent(17.4, -1.2, 'tentA'); tent(18.4, -1.8, 'tentB'); tent(16.9, -2.4, 'tentB'); cyl(0.16, 0.16, 0.36, 'barrel', 18.9, S(18.9, -0.9) + 0.18, -0.9, {seg: 10});
    tent(8.9, -1.4, 'tentA'); tent(9.8, -2.1, 'tentB');
    // тренога-лебёдка над входами №1 и №2
    for (const c of [CV[3], CV[4]]) { const y = S(c.x, -0.4); for (const a of [0, 2.1, 4.2]) { const m = cyl(0.03, 0.03, 1.2, 'wood', c.x + Math.cos(a) * 0.3, y + 0.55, -0.4 + Math.sin(a) * 0.3, {seg: 5}); m.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); } }
  }
  const clouds = [cloud(sky, -12, 14, -30, 1.8, 51), cloud(sky, 6, 18, -38, 2.1, 52), cloud(sky, 20, 11, -24, 1.3, 53), cloud(sky, -30, 10, -40, 2.2, 54), cloud(sky, 26, 24, -44, 2.0, 55)];

  // q: c5..c1 — пещера прорисована (0..1); d5..d1 — фонарик на пути (0..1, вне — скрыт); f2 — вода в Верёвкиной; sea — пунктир; t — сек
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.16 + 0.05 * i); });
    const ps = [q.c5 ?? 0, q.c4 ?? 0, q.c3 ?? 0, q.c2 ?? 0, q.c1 ?? 0], ds = [q.d5 ?? 0, q.d4 ?? 0, q.d3 ?? 0, q.d2 ?? 0, q.d1 ?? 0];
    caves.forEach((c, i) => {
      const p = Math.max(0, Math.min(1, ps[i]));
      c.rim.set(0, p); c.dark.set(0, p);
      // вода: сифон у №1 и №2 на последних 4 %, у №2 ещё потоп f2 (до 28 % пути снизу)
      let w = i >= 3 && p > 0.995 ? 0.04 : 0; if (i === 3) w = Math.max(w, Math.min(1, q.f2 ?? 0) * 0.28);
      if (w > 0) c.water.set(1 - w, 1); else c.water.set(0, 0);
      const d = ds[i], on = d > 0.002 && d < 0.998 && p > 0.02;
      c.lamp.visible = c.halo.visible = on;
      if (on) { const [x, y] = pathAt(c.P, Math.min(d, p)); c.lamp.position.set(x, y, 0.12); c.halo.position.set(x, y, 0.1); c.halo.scale.setScalar(1.25 + 0.15 * Math.sin(t * 6)); }
    });
    snowG.visible = ps[1] > 0.06;
    const sea = q.sea ?? 0; seaD.forEach(([m, x]) => { m.visible = sea > 0.01 && (x + 8) / 38 < sea; });
    rulers.forEach((r, i) => { const p = Math.max(0, Math.min(1, ps[i])); r.m.scale.y = Math.max(0.001, r.Dp * p); r.m.visible = r.tip.visible = p > 0.01; r.tip.position.y = r.up ? r.y0 + r.Dp * p : r.y0 - r.Dp * p; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
