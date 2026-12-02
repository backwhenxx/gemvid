// @ts-nocheck
// Мир «Топ-5 самых длинных железнодорожных тоннелей» (02.12, копия metroglub по устройству разреза): один разрез, пять мест слева направо.
// Длина тоннеля в кадре пропорциональна настоящей: 1 км = 0,45 ед. Глубина условная (вертикаль своя у каждого места).
// 5 Шанхай 40,2 · 4 Юльхён 50,3 · 3 Евротоннель 50,45 (37,9 под морем) · 2 Сэйкан 53,85 (−240 м) · 1 Готард 57,1 (2,3 км гор сверху).
// q: b5..b1 — проходка тоннеля (0..1), rl5..rl1 — рулетка (по умолчанию = b), tr5..tr1 — поезд едет, heat — тёплый камень у Готарда, t — секунды.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, cutFace, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

const KM = 0.45, SP = 34;
export const PL = [
  {key: 5, c: -2 * SP, L: 40.2 * KM, base: 1.0},
  {key: 4, c: -1 * SP, L: 50.3 * KM, base: 1.2},
  {key: 3, c: 0, L: 50.45 * KM, base: 3.0, sea: 37.9 * KM / 2},
  {key: 2, c: 1 * SP, L: 53.85 * KM, base: 2.2, sea: 23.3 * KM / 2 + 1.2},
  {key: 1, c: 2 * SP, L: 57.1 * KM, base: 4.0},
];
PL.forEach((p) => { p.h = p.L / 2; });
const G = PL[4];
const mtn = (u) => sm((G.h + 0.5 - Math.abs(u)) / 6) * (0.72 + 0.2 * Math.sin(u * 0.55 + 1.2) + 0.08 * Math.sin(u * 1.7));
// профиль поверхности одного места (u — от центра места)
function prof(i, u, z) {
  const p = PL[i], a = Math.abs(u);
  if (i === 0) return 1.0 + 0.04 * Math.sin(u * 0.8 + z * 0.5);
  if (i === 1) return 1.2 + 3.4 * (0.5 + 0.5 * Math.sin(u * 0.42 + 0.6 + z * 0.08)) * sm((p.h + 2 - a) / 4);
  if (i === 2) { const bed = -2.6 - 0.35 * Math.cos(u * 0.3); return lerp(bed, 3.0, sm((a - p.sea + 0.5) / 1.1)) + 0.05 * Math.sin(z * 0.6 + u); }
  if (i === 3) { const bed = -3.0 - 2.6 * Math.max(0, 1 - (u / p.sea) ** 2); return lerp(bed, 2.2 + 0.4 * sm((a - p.sea - 1) / 3), sm((a - p.sea + 0.6) / 2.2)); }
  return 4.0 + 19.5 * mtn(u) * (0.85 + 0.15 * Math.sin(z * 0.12 + u * 0.2)) + 0.5 * vnoise(u * 0.4, 2, z * 0.3) * sm((G.h - a) / 3);
}
export function S(x, z) {
  const f = (x + 2 * SP) / SP, i = Math.max(0, Math.min(3, Math.floor(f))), t = f - i;
  const w = sm((t - 0.5) / 0.14 + 0.5);
  const a = prof(i, x - PL[i].c, z), b = prof(i + 1, x - PL[i + 1].c, z);
  return lerp(a, b, w);
}
// ось тоннеля: y центра трубы по u
const BH = 0.9;
export function ty(i, u) {
  const p = PL[i], a = Math.abs(u), e = sm((p.h - a) / 2.2);
  if (i === 0) return lerp(1.0 + BH / 2, -2.0, e);
  if (i === 1) return lerp(1.2 + BH / 2, -0.6, e);
  if (i === 2) return lerp(3.0 + BH / 2, -4.6, sm((p.h - a) / 3.2));
  if (i === 3) return lerp(2.2 + BH / 2, -7.6, sm((p.h - a) / (p.h * 0.92)));
  return 4.0 + BH / 2 + 0.25 * Math.max(0, 1 - (u / p.h) ** 2);
}
const BOT = -32;
const LV = [0, 0, -3.4, -7.2, -11.5];
const bound = (k, x) => {
  if (k === 0) return S(x, 0);
  if (k === 5) return BOT;
  const s = S(x, 0);
  if (k === 1) return s - 0.35;
  const n = Math.min(s - 0.35 - 0.8 * (k - 1), LV[k] + 0.35 * Math.sin(x * 0.21 + k));
  // в Альпах: тонкие слои под склоном, внутри горы — гранит
  const wm = sm((G.h + 5 - Math.abs(x - G.c)) / 4);
  return lerp(n, s - 0.35 - 0.45 * (k - 1), wm);
};
const LAYERS = ['soil', 'clay', 'chalkL', 'limestone', 'granite'];

const camP = (i, d = 62, dy = 0) => { const p = PL[i], yc = i === 4 ? 10 : i === 3 ? -2 : 0; return {pos: [p.c, yc + dy + 2, d], look: [p.c, yc + dy, 0], fov: 40}; };
export const T = {
  b5: [PL[0].c + 2, ty(0, 2), 0.1], b4: [PL[1].c + 2, ty(1, 2), 0.1], b3: [PL[2].c + 3, ty(2, 3), 0.1], b2: [PL[3].c + 0.5, ty(3, 0.5), 0.1], b1: [PL[4].c + 2, ty(4, 2), 0.1],
  r5: [PL[0].c, ty(0, 0) + 0.95, 0.1], r4: [PL[1].c, ty(1, 0) + 0.95, 0.1], r3: [PL[2].c, ty(2, 0) + 0.95, 0.1], r2: [PL[3].c, ty(3, 0) + 0.95, 0.1], r1: [PL[4].c, ty(4, 0) + 0.95, 0.1],
  air5a: [PL[0].c - PL[0].h - 1.2, 3.2, -4], air5b: [PL[0].c + PL[0].h + 1.2, 3.2, -4], pearl: [PL[0].c - 2, 7, -9],
  sea3: [PL[2].c - 3, -1.2, 0.1], ferry: [PL[2].c, 1.2, -5], sea2: [PL[3].c, -4.5, 0.1], deep2: [PL[3].c, ty(3, 0), 0.1],
  rock1: [PL[4].c - 2, 13, 0.1], tr1: [PL[4].c - 1.5, ty(4, -1.5), 0.1], heat1: [PL[4].c + 3, ty(4, 3) + 1.2, 0.1], seoul: [PL[1].c + PL[1].h + 1, 3.5, -6],
};
export const CAMS = {
  hook: {pos: [G.c - 4, 11.2, 30], look: [G.c - 3.4, 10.8, 0], fov: 40},
  hook2: {pos: [G.c, 11, 58], look: [G.c, 10.5, 0], fov: 40},
  p5: camP(0, 58, 1), p5b: camP(0, 52, 0.5),
  fly: {pos: [0, 4, 72], look: [0, 2, 0], fov: 40},
  c3b: {pos: [PL[2].c - 1, 0.8, 30], look: [PL[2].c - 0.6, -0.4, 0], fov: 40},
  end2: {pos: [G.c - 9, 14, 80], look: [G.c - 9, 11.5, 0], fov: 40}, p4: camP(1, 60), p3: camP(2, 60), p2: camP(3, 62), p1: camP(4, 70),
  c5: {pos: [PL[0].c + 3, 3.5, 24], look: [PL[0].c + 2, 2.5, 0], fov: 40},
  c4: {pos: [PL[1].c + 4, 2.5, 26], look: [PL[1].c + 3, 1.6, 0], fov: 40},
  c3: {pos: [PL[2].c + 1, 0.5, 26], look: [PL[2].c, -0.6, 0], fov: 40},
  c2: {pos: [PL[3].c + 1, -3.5, 26], look: [PL[3].c, -4.2, 0], fov: 40},
  c1: {pos: [G.c + 3, 8.5, 26], look: [G.c + 2, 8, 0], fov: 40},
  end: {pos: [G.c - 6, 14, 70], look: [G.c - 6, 11.5, 0], fov: 40},
  cover: {pos: [G.c - 1, 11.5, 62], look: [G.c - 1, 10, 0], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {soil: '#7d5a44', clay: '#c98a5c', chalkL: '#e6d9b8', limestone: '#c9b896', granite: '#8f8c9c', chalk: '#efeadc', seabed: '#7d8c86', rockM: '#8d8894',
    bA: '#c9c2b6', bB: '#9fa6b2', bC: '#d7b48e', bD: '#b9c4cc', bE: '#c98f6e', quayD: '#8f897e', trainW: '#f3f1ea', trainR: '#c8483a', pearlR: '#b4574a', ferryR: '#c0543c', hull: '#3f4a5c'});
  const {add, box, cyl, blob, tree, fir, cloud} = K;
  const X0 = -92, X1 = 92, Z0 = -34;
  cutFace(K, LAYERS, bound, X0, X1, [], 0, 0.25);

  // поверхность: одна сетка, грани раскрашены по месту (трава / меловые обрывы / дно / скалы / снег)
  {
    const st = 0.8, nx = Math.round((X1 - X0) / st), nz = Math.round(-Z0 / st), V = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      let x = lerp(X0, X1, i / nx), z = lerp(0, Z0, j / nz);
      if (j > 0 && j < nz && i > 0 && i < nx) { x += (hash3(i, j, 1) - 0.5) * 0.4; z += (hash3(i, j, 2) - 0.5) * 0.4; }
      V.push([x, S(x, z) + (j > 0 ? (hash3(i, j, 3) - 0.5) * 0.14 : 0), z]);
    }
    const buck = {}, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    const role = (cx, cy, cz, ny) => {
      if (cy < -0.25) return 'seabed';
      if (Math.abs(cx - PL[2].c) < PL[2].sea + 2 && ny < 0.75) return 'chalk';
      if (Math.abs(cx - G.c) < G.h + 4) { if (cy > 15 + 2 * Math.sin(cx * 0.7 + cz * 0.3)) return 'snow'; if (ny < 0.62) return 'rockM'; }
      if (cy < 0.35 && cy > -0.25 && (Math.abs(cx - PL[2].c) < PL[2].sea + 2 || Math.abs(cx - PL[3].c) < PL[3].sea + 2)) return 'sand';
      return 'grass';
    };
    const tri = (p, q, r) => {
      a.set(...p); b.set(...q); c.set(...r); n.subVectors(b, a).cross(c.clone().sub(a)).normalize(); if (n.y < 0) n.negate();
      const R = role((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3, n.y);
      (buck[R] ??= []).push(...p, ...q, ...r);
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const A = j * (nx + 1) + i, B = A + 1, C = A + nx + 1, D = C + 1; tri(V[A], V[C], V[B]); tri(V[B], V[C], V[D]); }
    for (const [R, P] of Object.entries(buck)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); add(g, R, 0, 0, 0, {cast: false}); }
  }
  hills(K, 'hillMid', -33.6, -64, (x, z) => S(x, -34) - 0.3 + 9 * sm((-z - 34) / 20) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + 0.8 * vnoise(x * 0.15, 0, z * 0.15) + (Math.abs(x - G.c) < 30 ? 12 * sm((-z - 36) / 22) * sm((30 - Math.abs(x - G.c)) / 12) : 0), 3);
  hills(K, 'hillFar', -60, -150, (x, z) => 4 + 16 * sm((-z - 60) / 50) * (0.55 + 0.45 * Math.sin(x * 0.045 + 2.5)) + 1.6 * vnoise(x * 0.08, 3, z * 0.08), 5);

  // море: срез (градиент) + гладь, только в проливах
  for (const p of [PL[2], PL[3]]) {
    const x0 = p.c - p.sea - 2.2, x1 = p.c + p.sea + 2.2, ct = new THREE.Color('#78bde2'), cb = new THREE.Color('#1d4a78'), col = new THREE.Color(), P = [], C = [];
    for (let x = x0; x < x1 - 1e-6; x += 0.25) {
      const x2 = x + 0.25, b1 = Math.min(0, S(x, 0)), b2 = Math.min(0, S(x2, 0)); if (b1 >= -1e-3 && b2 >= -1e-3) continue;
      for (const [xx, yy] of [[x, b1], [x2, b2], [x2, 0], [x, b1], [x2, 0], [x, 0]]) { P.push(xx, yy, 0.02); col.copy(cb).lerp(ct, Math.max(0, Math.min(1, 1 + yy / 6))); C.push(col.r, col.g, col.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false})); m.renderOrder = 6; scene.add(m);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 64), K.M('water', {water: 1, opacity: 0.9, smooth: true})); top.geometry.rotateX(-Math.PI / 2); top.position.set((x0 + x1) / 2, 0, -32); top.renderOrder = 5; scene.add(top);
  }

  // камни в породе (не на трассах тоннелей)
  {
    const r = rnd(31);
    for (let i = 0, n = 0; i < 4000 && n < 110; i++) {
      const x = lerp(X0 + 3, X1 - 3, r()), y = lerp(BOT + 0.6, 12, r()), rr = 0.25 + r() * 0.3;
      if (y > S(x, 0) - rr - 0.5) continue;
      const k = Math.max(0, Math.min(4, Math.round((x + 2 * SP) / SP))), p = PL[k], u = x - p.c;
      if (Math.abs(u) < p.h + 1 && Math.abs(y - ty(k, u)) < 1.4) continue;
      add(blob(rr, n * 2.1 + 3, 0.28, 1.3, 1.4, 0.75, 0.45), y < -6 || x > G.c - G.h - 4 ? 'granite' : 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); n++;
    }
  }

  // ── тоннели: тёмная труба по оси (рисуется слева направо), лампы, жёлтая рулетка над трубой, поезд внутри
  const dark = new THREE.MeshBasicMaterial({color: '#2e2a2c'}), tape = new THREE.MeshBasicMaterial({color: '#f2c230'}), lampM = new THREE.MeshBasicMaterial({color: '#ffd98a'});
  const strip = (i, off, th, mat, z, ro) => {
    const p = PL[i], P = [], du = 0.2;
    for (let u = -p.h; u < p.h - 1e-6; u += du) {
      const u2 = Math.min(p.h, u + du), y1 = ty(i, u) + off, y2 = ty(i, u2) + off;
      for (const [uu, yy] of [[u, y1 - th / 2], [u2, y2 - th / 2], [u2, y2 + th / 2], [u, y1 - th / 2], [u2, y2 + th / 2], [u, y1 + th / 2]]) P.push(p.c + uu, yy, z);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const m = new THREE.Mesh(g, mat); m.renderOrder = ro; scene.add(m); return [m, P.length / 3];
  };
  const tunnels = PL.map((p, i) => {
    const [bore, nb] = strip(i, 0, BH, dark, 0.05, 7), [rule, nr] = strip(i, BH / 2 + 0.32, 0.16, tape, 0.06, 7);
    const lamps = []; for (let u = -p.h + 0.8; u < p.h - 0.5; u += 1.6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), lampM); m.position.set(p.c + u, ty(i, u) + BH / 2 - 0.12, 0.07); m.renderOrder = 8; scene.add(m); lamps.push([m, (u + p.h) / p.L]); }
    // торцы рулетки
    const ends = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.5), tape); m.position.set(p.c + s * (p.h - 0.06), ty(i, s * (p.h - 0.06)) + BH / 2 + 0.32, 0.065); m.renderOrder = 8; scene.add(m); return m; });
    // поезд: 6 вагонов, белый кузов, красная полоса, окна; обрезается порталами
    const cars = []; for (let k = 0; k < 6; k++) {
      const g = new THREE.Group(); scene.add(g);
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({color: '#f3f1ea'})); bd.position.z = 0.08; bd.renderOrder = 9; g.add(bd);
      const rs = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.08), new THREE.MeshBasicMaterial({color: '#c8483a'})); rs.position.set(0, -0.13, 0.09); rs.renderOrder = 10; g.add(rs);
      const wn = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.12), new THREE.MeshBasicMaterial({color: '#3a4c66'})); wn.position.set(0, 0.07, 0.09); wn.renderOrder = 10; g.add(wn);
      cars.push(g);
    }
    const head = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({color: '#fff3c4'})); head.renderOrder = 11; scene.add(head);
    const set = (pb, pr, tr, t) => {
      pb = Math.max(0, Math.min(1, pb)); pr = Math.max(0, Math.min(1, pr));
      const kb = Math.floor(pb * nb / 6) * 6, kr = Math.floor(pr * nr / 6) * 6;
      bore.geometry.setDrawRange(0, kb); rule.geometry.setDrawRange(0, kr); bore.visible = kb > 0; rule.visible = kr > 0;
      lamps.forEach(([m, f]) => { m.visible = f < pb - 0.01; }); ends[0].visible = pr > 0.01; ends[1].visible = pr > 0.995;
      // поезд: ровный ход слева направо, период по длине тоннеля
      const on = tr > 0.5 && pb > 0.999, TL = 6 * 1.06, v = 3.2, per = p.L + TL + 3;
      const ph = i === 4 ? p.h + 0.5 : i * 7.3; // Готард: в первом кадре хука поезд уже в кадре
      const front = -p.h + ((t * v + ph) % per + per) % per;
      cars.forEach((g, k) => {
        const c0 = front - k * 1.06 - 1.0, c1 = c0 + 1.0, l = Math.max(c0, -p.h), r = Math.min(c1, p.h), w = r - l;
        g.visible = on && w > 0.03; if (!g.visible) return;
        const uc = (l + r) / 2, ang = Math.atan2(ty(i, uc + 0.3) - ty(i, uc - 0.3), 0.6);
        g.position.set(p.c + uc, ty(i, uc) - 0.06, 0); g.rotation.z = ang; g.scale.x = w;
      });
      head.visible = on && front - 0.05 > -p.h && front < p.h; if (head.visible) head.position.set(p.c + front - 0.05, ty(i, front) - 0.1, 0.1);
    };
    return set;
  });

  // ── 5 Шанхай: башни Пудуна, «Жемчужина», два аэропорта с вышками и самолётами
  const winG = [];
  const bands = (w, d, x, z, y0, y1, step) => { for (let y = y0 + 0.8; y < y1 - 0.4; y += step) { const g1 = new THREE.BoxGeometry(w + 0.12, 0.3, d + 0.12); g1.translate(x, y, z); winG.push(g1); } };
  const tower = (x, z, w, d, h, role) => { const y0 = S(x, z) - 0.1; box(w, h, d, role, x, y0 + h / 2, z, {r: 0.05}); bands(w, d, x, z, y0, y0 + h, 0.95); box(w + 0.15, 0.25, d + 0.15, 'quayD', x, y0 + h + 0.12, z, {cast: false}); };
  {
    const c = PL[0].c, r = rnd(77), roles = ['bA', 'bB', 'bC', 'bD', 'bE'];
    for (let i = 0; i < 14; i++) { const x = c - 9 + i * 1.4 + r() * 0.5, z = -7 - r() * 3 - (i % 3) * 2.5; if (Math.abs(x - (c - 2)) < 2.2 && z > -12) continue; tower(x, z, 1.1 + r() * 0.8, 1.1 + r() * 0.8, 3 + r() * 6, roles[i % 5]); }
    // Шанхайская башня (сужается), Цзинь Мао (ступени), ВФЦ
    const y0 = S(c + 3, -14);
    cyl(1.0, 1.6, 18, 'bD', c + 3, y0 + 9, -14, {seg: 9}); cyl(0.15, 1.0, 1.2, 'bD', c + 3, y0 + 18.6, -14, {seg: 9});
    for (let k = 0; k < 6; k++) box(2.0 - k * 0.28, 2.4, 2.0 - k * 0.28, 'bB', c + 6, y0 + 1.2 + k * 2.4, -13, {r: 0.05});
    box(0.15, 2.2, 0.15, 'metal', c + 6, y0 + 15.4, -13, {r: 0.02});
    box(1.9, 16, 1.6, 'bA', c + 0.4, y0 + 8, -15, {r: 0.06}); bands(1.9, 1.6, c + 0.4, -15, y0, y0 + 16, 0.95);
    // «Восточная жемчужина»
    const px = c - 2, pz = -9, py = S(px, pz);
    for (const [dx, dz] of [[-0.7, 0.4], [0.7, 0.4], [0, -0.8]]) { const m = cyl(0.14, 0.18, 4.2, 'stone', px + dx * 0.6, py + 2.0, pz + dz * 0.6, {seg: 6}); m.rotation.set(-dz * 0.15, 0, dx * 0.15); }
    cyl(0.22, 0.26, 10, 'stone', px, py + 5, pz, {seg: 8});
    add(new THREE.SphereGeometry(1.15, 14, 10), 'pearlR', px, py + 4.2, pz);
    add(new THREE.SphereGeometry(0.7, 14, 10), 'pearlR', px, py + 8.6, pz);
    add(new THREE.SphereGeometry(0.28, 10, 8), 'pearlR', px, py + 10.6, pz);
    cyl(0.05, 0.12, 2.4, 'metal', px, py + 12.0, pz, {seg: 6});
    // аэропорты: вышка + самолёт у каждого портала
    for (const s of [-1, 1]) {
      const ax = c + s * (PL[0].h + 1.6), az = -4.2, ay = S(ax, az);
      box(6, 0.04, 1.6, 'asphalt', c + s * (PL[0].h + 2.4), ay + 0.03, -2.2, {r: 0.01, cast: false});
      cyl(0.25, 0.32, 3.2, 'concrete', ax, ay + 1.6, az, {seg: 8}); cyl(0.65, 0.45, 0.6, 'glassDark', ax, ay + 3.45, az, {seg: 8}); cyl(0.72, 0.72, 0.12, 'quayD', ax, ay + 3.82, az, {seg: 8});
      const pg = new THREE.Group(); pg.position.set(c + s * (PL[0].h + 2.6), ay + 0.45, -2.2); pg.rotation.y = s > 0 ? 0 : Math.PI; scene.add(pg);
      const fu = cyl(0.26, 0.26, 3.2, 'white', 0, 0, 0, {parent: pg, seg: 10}); fu.rotation.z = Math.PI / 2;
      const nose = add(new THREE.ConeGeometry(0.26, 0.6, 10), 'white', 1.9, 0, 0, {parent: pg}); nose.rotation.z = -Math.PI / 2;
      box(0.7, 0.06, 3.2, 'white', 0.1, -0.08, 0, {parent: pg, r: 0.02}); box(0.4, 0.05, 1.2, 'white', -1.45, 0.05, 0, {parent: pg, r: 0.02});
      box(0.45, 0.7, 0.06, 'red', -1.45, 0.4, 0, {parent: pg, r: 0.02});
      box(2.2, 0.06, 0.07, 'glassDark', 0.2, 0.08, 0.25, {parent: pg, r: 0.01, cast: false});
    }
  }
  // ── 4 Юльхён: холмы с соснами, белые многоэтажки по краям
  {
    const c = PL[1].c, r = rnd(41);
    for (let i = 0; i < 26; i++) { const x = c - PL[1].h + r() * PL[1].L, z = -1.2 - r() * 12; tree(x, S(x, z) - 0.05, z, 1.0 + r() * 0.5, 0.55, 100 + i); }
    for (let i = 0; i < 7; i++) { const s = i < 4 ? 1 : -1, x = c + s * (PL[1].h - 0.5 + (i % 4) * 1.5), z = -5 - (i % 2) * 3; tower(x, z, 1.0, 2.6, 4 + r() * 3, i % 2 ? 'white' : 'bA'); }
  }
  // ── 3 Евротоннель: меловые обрывы, домики, маяк, паром
  {
    const c = PL[2].c;
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) { const x = c + s * (PL[2].sea + 2 + k * 1.3), z = -3 - k * 1.7; box(1.0, 0.8, 0.9, 'wall', x, S(x, z) + 0.4, z, {r: 0.04}); box(1.1, 0.3, 1.0, 'roof', x, S(x, z) + 0.95, z, {r: 0.04}); } }
    const lx = c + PL[2].sea + 1.4, lz = -6, ly = S(lx, lz); cyl(0.25, 0.35, 2.4, 'white', lx, ly + 1.2, lz, {seg: 8}); cyl(0.3, 0.3, 0.3, 'lamp', lx, ly + 2.55, lz, {seg: 8}); cyl(0.05, 0.35, 0.35, 'red', lx, ly + 2.9, lz, {seg: 8});
  }
  const ferry = new THREE.Group(); scene.add(ferry);
  box(3.4, 0.55, 0.9, 'hull', 0, 0.05, 0, {parent: ferry, r: 0.06}); box(2.6, 0.5, 0.75, 'white', -0.1, 0.55, 0, {parent: ferry, r: 0.05}); box(1.6, 0.35, 0.6, 'white', -0.2, 0.95, 0, {parent: ferry, r: 0.04});
  box(2.4, 0.08, 0.06, 'glassDark', -0.1, 0.6, 0.39, {parent: ferry, r: 0.01, cast: false}); cyl(0.14, 0.16, 0.5, 'ferryR', -0.7, 1.35, 0, {parent: ferry, seg: 8});
  // ── 2 Сэйкан: заснеженные ели на берегах, лодка
  { const c = PL[3].c, r = rnd(52); for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, x = c + s * (PL[3].sea + 1.5 + r() * 5.5), z = -1.4 - r() * 10; fir(x, S(x, z) - 0.05, z, 0.45 + r() * 0.25, true); } }
  const boat = new THREE.Group(); scene.add(boat); box(1.3, 0.3, 0.5, 'ferryR', 0, 0.05, 0, {parent: boat, r: 0.06}); box(0.45, 0.4, 0.35, 'white', -0.2, 0.4, 0, {parent: boat, r: 0.04}); box(0.04, 0.9, 0.04, 'metal', 0.3, 0.55, 0, {parent: boat, r: 0.01});
  // ── 1 Готард: ели у подножия, шале у порталов
  { const c = G.c, r = rnd(63); for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, x = c + s * (G.h - 1 + r() * 5), z = -1.2 - r() * 9; const y = S(x, z); if (y > 9) continue; fir(x, y - 0.05, z, 0.5 + r() * 0.3, false); }
    for (const s of [-1, 1]) { const x = c + s * (G.h + 2.2), z = -3.5, y = S(x, z); box(1.4, 1.0, 1.1, 'wood', x, y + 0.5, z, {r: 0.04}); const rf = box(1.7, 0.18, 1.4, 'roof', x, y + 1.1, z, {r: 0.04}); } }
  // тёплый камень вокруг тоннеля Готарда
  const heatM = new THREE.MeshBasicMaterial({color: '#f07a3c', transparent: true, opacity: 0, depthWrite: false});
  const heat = new THREE.Mesh(new THREE.CircleGeometry(1, 40), heatM); heat.scale.set(G.h * 0.75, 1.7, 1); heat.position.set(G.c, ty(4, 0) + 0.6, 0.04); heat.renderOrder = 6; scene.add(heat);
  { const g = mergeGeometries(winG); add(g, 'glassDark', 0, 0, 0, {cast: false}); }
  const clouds = [cloud(sky, -60, 17, -30, 1.8, 51), cloud(sky, -20, 21, -36, 2.1, 52), cloud(sky, 14, 15, -26, 1.4, 53), cloud(sky, 44, 19, -34, 2.0, 54), cloud(sky, 62, 27, -30, 2.2, 55), cloud(sky, 82, 22, -40, 2.4, 56)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.15 + 0.04 * i); });
    const bs = [q.b5 ?? 0, q.b4 ?? 0, q.b3 ?? 0, q.b2 ?? 0, q.b1 ?? 0], trs = [q.tr5 ?? 1, q.tr4 ?? 1, q.tr3 ?? 1, q.tr2 ?? 1, q.tr1 ?? 1];
    const rs = [q.rl5, q.rl4, q.rl3, q.rl2, q.rl1];
    tunnels.forEach((f, i) => f(bs[i], rs[i] ?? bs[i], trs[i], t));
    // паром медленно идёт через пролив весь ролик, лодка качается
    const fx = PL[2].c + lerp(-PL[2].sea + 2.0, PL[2].sea - 2.0, Math.min(1, Math.max(0, t / 70)));
    ferry.position.set(fx, 0.02 * Math.sin(t * 1.3), -5);
    boat.position.set(PL[3].c - 1.5 + 0.4 * Math.sin(t * 0.15), 0.03 * Math.sin(t * 1.7), -6); boat.rotation.z = 0.04 * Math.sin(t * 1.4);
    heatM.opacity = 0.3 * Math.max(0, Math.min(1, q.heat ?? 0));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
