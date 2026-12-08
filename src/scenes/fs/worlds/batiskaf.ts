// @ts-nocheck
// Мир «Как устроен батискаф „Триест“» (09.12, «Разберём!»), по образцу aisberg (океан в разрезе), 1 ед. = 1 м.
// Батискаф стоит на месте (поплавок вдоль x, ось на y = CY0, центр z = ZC), а «колонна» мира (гладь, вода, дно, буксир)
// едет вверх/вниз: d 0..1 — глубина (0 — у поверхности, 1 — на дне). Срез воды по z = 0 перед батискафом.
// q: d, cut (снимается передняя половина поплавка), air/squash (пузырь воздуха сжимается), gasT (бензин подсвечен),
// fill (баки по краям заполняются морем), crack (трещина стекла входной шахты), silt (муть со дна), lamp, drop (дробь сыплется), shot (уровень дроби).
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 1;
const CY0 = -1.6, ZC = -3.2, L = 16, R = 1.9, E = 2.6, DEP = 60, BED = CY0 - R - 2.8;
const SPH = {y: CY0 - R - 1.35, r: 1.08};
const HOP = [-3.4, 3.4];
const rOf = (x) => { const a = Math.abs(x); return a <= L / 2 - E ? R : R * Math.sqrt(Math.max(0, 1 - ((a - (L / 2 - E)) / E) ** 2)); };

export const CAMS = {
  hook: {pos: [11, 3.6, 13], look: [-0.5, -2.8, -3.2], fov: 46},
  hook2: {pos: [8.5, 2.0, 15.5], look: [-0.5, -3.0, -3.2], fov: 46},
  sec: {pos: [3.5, -1.2, 22], look: [0, -3.0, -3.2], fov: 50},
  air: {pos: [8.5, -2.6, 12.5], look: [3.6, -3.8, -3.2], fov: 46},
  gas: {pos: [3.5, -0.8, 10.5], look: [0.4, -1.8, -3.2], fov: 44},
  tank: {pos: [11, -0.8, 11], look: [5.2, -2.2, -3.2], fov: 46},
  dive: {pos: [9, -1.6, 17], look: [0, -3.2, -3.2], fov: 48},
  neck: {pos: [3.2, -3.6, 6.2], look: [0, -4.1, -2.6], fov: 42},
  bottom: {pos: [6, -3.8, 10.5], look: [0.5, -5.0, -3.4], fov: 46},
  hop: {pos: [6.5, -3.6, 8.5], look: [2.6, -4.0, -3.2], fov: 46},
  rise: {pos: [9, -1.1, 19], look: [0, -2.8, -3.2], fov: 48},
  end: {pos: [12, 4.9, 18], look: [0, -1.8, -4], fov: 46},
  cover: {pos: [10, 2.6, 12.5], look: [-0.3, -2.9, -3.2], fov: 46},
};
export const T = {
  float: [-1.6, CY0 + 1.2, ZC + 0.2], sphere: [SPH.r * 0.7, SPH.y, ZC + 0.6], gas: [1.2, CY0 - 0.2, ZC + 0.1], tankL: [-6.8, CY0, ZC + 0.1], tankR: [6.8, CY0, ZC + 0.1],
  air: [5.2, CY0 - R - 2.2, ZC], crack: [0, CY0 - R - 0.5, ZC + 0.6], bed: [-3.5, BED + 0.1, ZC + 1.5], hop: [HOP[1], CY0 - 0.3, ZC + 0.1],
  mag: [HOP[1], CY0 - R - 0.95, ZC + 0.2], shaft: [0, CY0 + 0.6, ZC + 0.1],
};

export function build(scene, sky) {
  const K = makeKit(scene, {hull: '#d9d6cc', hullB: '#b9b4a8', inner: '#8d949b', gas: '#e8a93a', gasD: '#c9852a', air: '#e6eef2', tankW: '#3f86c4', sphere: '#5e6872',
    neck: '#7b848c', copper: '#c27a45', shotC: '#70757c', glassW: '#9fd3e6', crackC: '#1d2024', silt: '#cfc7b4', bed: '#8e887a', sed: '#7e7766', clayL: '#6c6456', rockL: '#4f4d55',
    tug: '#c8483a', tugW: '#f3eee4', island: '#7fa06a', mtn: '#8ea0ae', rail: '#3b3f45', dotC: '#a9b0b8', yellowL: '#f2c23a', lampC: '#fff1c4'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── колонна мира: всё, что едет с глубиной
  const col = new THREE.Group(); scene.add(col);
  const P = (o = {}) => Object.assign({parent: col}, o);
  const X0 = -150, X1 = 150, ZB = -45;
  // гладь
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 300), M('water', {water: 1, opacity: 0.9, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.position.set(0, 0, -150.02); m.renderOrder = 5; col.add(m); }
  // дно: неровная сетка от среза до задника
  const S = (x, z) => BED - DEP + 0.35 * Math.sin(x * 0.3 + z * 0.2) + 0.5 * vnoise(x * 0.15, 3, z * 0.15) - 0.25;
  { const xs = [], zs = []; for (let x = -60; x <= 60 + 1e-6; x += 1.5) xs.push(x); for (let z = 0; z >= ZB - 1e-6; z -= 1.5) zs.push(z);
    const Pp = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) Pp.push(xs[i], S(xs[i], zs[j]), zs[j]);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals(); add(ng, 'bed', 0, 0, 0, P({cast: false})); }
  // камни на дне
  { const r = rnd(7); for (let i = 0; i < 26; i++) { const x = lerp(-30, 30, r()), z = lerp(-1.5, -30, r()); if (Math.abs(x) < 4 && z > -7) continue; const rr = 0.25 + r() * 0.7;
    add(blob(rr, 300 + i, 0.3, 1.3, 1.2, 0.55, 1), 'rockL', x, S(x, z) + rr * 0.15, z, P({cast: false})); } }
  // срез грунта под дном
  { const sb = new THREE.Group(); col.add(sb); const Kc = {add: (g, role, x, y, z, o) => add(g, role, x, y, z, Object.assign({}, o, {parent: sb}))};
    cutFace(Kc, ['sed', 'clayL', 'rockL'], (k, x) => S(x, 0) - [0, 0.9, 2.4, 9][k], -60, 60, [], 0, 0.5); }
  // вода на срезе и задник: градиент по глубине (не освещается, без тумана)
  const wcol = (y, c) => { const u = Math.max(0, Math.min(1, -y / (DEP + 8))); return c.set('#7fcbe4').lerp(new THREE.Color('#2a6f9e'), Math.min(1, u * 2.2)).lerp(new THREE.Color('#0b1d3a'), Math.max(0, (u - 0.35) / 0.65) ** 0.8); };
  const grad = (z, x0, x1, bottom, opacity) => { const Pp = [], C = [], c = new THREE.Color();
    for (let y = 0; y > bottom + 1e-6; y -= 2) { const y2 = Math.max(bottom, y - 2); for (const [xx, yy] of [[x0, y2], [x1, y2], [x1, y], [x0, y2], [x1, y], [x0, y]]) { Pp.push(xx, yy, z); wcol(yy, c); C.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, fog: false})); return m; };
  const back = grad(ZB - 0.5, X0, X1, BED - DEP - 14, 1); col.add(back);
  // срез воды: от глади до дна (по профилю дна ступеньками 1 м)
  { const Pp = [], C = [], c = new THREE.Color();
    for (let x = -60; x < 60 - 1e-6; x += 1) { const b1 = S(x, 0), b2 = S(x + 1, 0);
      for (let y = 0; y > Math.min(b1, b2) + 1e-6; y -= 2) { const y2 = y - 2, ya = Math.max(y2, b1), yb = Math.max(y2, b2);
        for (const [xx, yy] of [[x, ya], [x + 1, yb], [x + 1, y], [x, ya], [x + 1, y], [x, y]]) { Pp.push(xx, yy, 0); wcol(yy, c); C.push(c.r, c.g, c.b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, fog: false})); m.renderOrder = 6; col.add(m); }
  // шкала глубины на срезе: жёлтые риски слева
  for (let y = -6; y > BED - DEP + 2; y -= 6) box(y % 30 === 0 ? 2.2 : 1.2, 0.22, 0.1, 'yellowL', -9.5 + (y % 30 === 0 ? 0 : -0.5), y, 0.08, P({cast: false}));
  // поверхность: буксир, остров Гуам вдали, облака
  { const g = new THREE.Group(); g.position.set(-38, 0, -70); g.rotation.y = 0.35; col.add(g);
    add(new THREE.BoxGeometry(14, 2.2, 4.2), 'tug', 0, 0.4, 0, {parent: g}); box(5, 2.2, 3.4, 'tugW', 1.5, 2.6, 0, {parent: g}); box(3, 1.2, 2.6, 'tugW', 1.5, 4.3, 0, {parent: g});
    cyl(0.5, 0.6, 2.4, 'rail', -1.8, 3.8, 0, {parent: g, seg: 10}); box(0.2, 4, 0.2, 'rail', 3.5, 6, 0, {parent: g}); }
  { const r = rnd(3); for (let i = 0; i < 9; i++) { const x = -140 + i * 22 + r() * 8, h = 10 + r() * 14; add(new THREE.ConeGeometry(14 + r() * 8, h, 7), i % 2 ? 'island' : 'mtn', x, h / 2 - 1, -230 - r() * 20, P({cast: false})); } }
  const clouds = [cloud(col, -40, 26, -150, 4.0, 51), cloud(col, 10, 30, -170, 4.5, 52), cloud(col, 50, 24, -130, 3.4, 53), cloud(col, -90, 28, -120, 4.2, 54)];
  // муть со дна
  const silt = [];
  { const r = rnd(19); for (let i = 0; i < 14; i++) { const x = lerp(-4, 6, r()), z = ZC + lerp(-2.5, 1.2, r());
    silt.push(add(blob(0.9 + r() * 0.8, 400 + i, 0.12, 1.2, 1.3, 0.8, 1, 2), 'silt', x, BED, z, {mat: {water: 1, opacity: 0.42, smooth: true}, cast: false, ro: 7})); } }

  // ── батискаф (стоит на месте)
  const cr = new THREE.Group(); cr.position.set(0, CY0, ZC); scene.add(cr);
  const prof = []; for (let i = 0; i <= 40; i++) { const x = -L / 2 + (L * i) / 40; prof.push(new THREE.Vector2(Math.max(0.001, rOf(x)), x)); }
  const half = (phi0, rk = 1) => { const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p.x * rk, p.y)), 40, phi0, Math.PI); g.rotateZ(-Math.PI / 2); return g; };
  add(half(Math.PI / 2), 'hull', 0, 0, 0, {parent: cr, mat: {side: THREE.DoubleSide}});
  const front = new THREE.Group(); cr.add(front);
  const frontMat = M('hull').clone(); frontMat.transparent = true; frontMat.side = THREE.DoubleSide;
  { const m = new THREE.Mesh(half(-Math.PI / 2), frontMat); m.castShadow = true; m.receiveShadow = true; front.add(m); }
  // срез поплавка: силуэт отсеков на z = 0.04
  const silh = (x0, x1, k = 0.94, n = 24) => { const sh = new THREE.Shape(); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); i ? sh.lineTo(x, rOf(x) * k) : sh.moveTo(x, rOf(x) * k); }
    for (let i = n; i >= 0; i--) { const x = lerp(x0, x1, i / n); sh.lineTo(x, -rOf(x) * k); } sh.closePath(); return new THREE.ShapeGeometry(sh); };
  const cutG = new THREE.Group(); cr.add(cutG);
  add(silh(-L / 2 + 0.06, L / 2 - 0.06, 0.985), 'inner', 0, 0, 0.02, {parent: cutG, cast: false});
  const gasMat = M('gas', {smooth: true}).clone();
  for (const [a, b] of [[-5.3, -3.95], [-2.85, -0.45], [0.45, 2.85], [3.95, 5.3]]) { const m = new THREE.Mesh(silh(a, b, 0.92), gasMat); m.position.z = 0.05; cutG.add(m); }
  const tankMat = M('air', {smooth: true}).clone(), tankW = [];
  for (const [a, b] of [[-L / 2 + 0.25, -5.45], [5.45, L / 2 - 0.25]]) { const m = new THREE.Mesh(silh(a, b, 0.9), tankMat); m.position.z = 0.05; cutG.add(m);
    // вода в баке поднимается снизу: прямоугольник, обрезанный силуэтом через масштаб по y
    const w = new THREE.Mesh(silh(a, b, 0.9), M('tankW', {smooth: true})); w.position.z = 0.07; cutG.add(w); tankW.push(w); }
  // бункеры с дробью и шахта
  const shotLv = [];
  for (const x of HOP) { box(1.15, 2 * R * 0.95, 0.06, 'rail', x, 0, 0.06, {parent: cutG, cast: false, r: 0.01});
    const s = box(0.95, 1, 0.05, 'shotC', x, 0, 0.1, {parent: cutG, cast: false, r: 0.01}); shotLv.push(s); }
  box(0.9, 2 * R * 0.95, 0.06, 'inner', 0, 0, 0.06, {parent: cutG, cast: false, r: 0.01});
  box(0.6, 2 * R * 0.93, 0.05, 'neck', 0, 0, 0.1, {parent: cutG, cast: false, r: 0.01});
  // точки дроби на срезе бункеров (крупное «зерно»)
  const dots = [];
  { const r = rnd(5), g = new THREE.SphereGeometry(0.07, 6, 4); for (const x of HOP) for (let i = 0; i < 40; i++) { const m = add(g, 'dotC', x + (r() - 0.5) * 0.8, -R * 0.9 + r() * 1.8 * R, 0.13, {parent: cutG, cast: false}); dots.push(m); } }
  // палуба, перила, рубка над шахтой
  box(13, 0.16, 1.5, 'hullB', 0, R + 0.06, 0, {parent: cr, r: 0.04});
  for (let x = -6; x <= 6; x += 1.5) for (const z of [-0.7, 0.7]) cyl(0.03, 0.03, 0.7, 'rail', x, R + 0.5, z, {parent: cr, seg: 5, cast: false});
  for (const z of [-0.7, 0.7]) box(12.1, 0.05, 0.05, 'rail', 0, R + 0.85, z, {parent: cr, cast: false});
  box(1.3, 1.1, 1.2, 'hullB', 0, R + 0.7, 0, {parent: cr, r: 0.12}); cyl(0.32, 0.32, 0.25, 'rail', 0, R + 1.35, 0, {parent: cr, seg: 12});
  // горловина и шар
  cyl(0.48, 0.55, 1.5, 'neck', 0, -R - 0.55, 0, {parent: cr, seg: 16});
  add(new THREE.SphereGeometry(SPH.r, 16, 12), 'sphere', 0, SPH.y - CY0, 0, {parent: cr, mat: {smooth: true, metal: 0.2, rough: 0.6}});
  cyl(0.22, 0.26, 0.2, 'rail', SPH.r * 0.72, SPH.y - CY0 - 0.25, SPH.r * 0.68, {parent: cr, seg: 12, rot: [Math.PI / 2 - 0.75, 0, -0.75]});
  add(new THREE.CircleGeometry(0.16, 14), 'glassW', SPH.r * 0.79, SPH.y - CY0 - 0.27, SPH.r * 0.75, {parent: cr, cast: false, rot: [0, 0.75, 0]});
  for (const s of [-1, 1]) { box(0.2, 0.9, 0.2, 'rail', s * 1.6, -R - 0.75, 0, {parent: cr, rot: [0, 0, s * 0.5]}); box(0.2, 0.9, 0.2, 'rail', s * 6.2, -R + 0.25, 0, {parent: cr}); }
  // стекло входной шахты в горловине (смотрит к камере) и трещины
  add(new THREE.CircleGeometry(0.3, 16), 'glassW', 0, -R - 0.5, 0.56, {parent: cr, cast: false});
  const cracks = new THREE.Group(); cracks.position.set(0, -R - 0.5, 0.58); cr.add(cracks);
  for (let i = 0; i < 6; i++) { const a = i * 1.07 + 0.3, l = 0.2 + (i % 3) * 0.08; const m = add(new THREE.BoxGeometry(l, 0.03, 0.01), 'crackC', Math.cos(a) * l / 2, Math.sin(a) * l / 2, 0, {parent: cracks, cast: false}); m.rotation.z = a; }
  // воронки бункеров и электромагниты
  const mags = [];
  for (const x of HOP) { add(new THREE.CylinderGeometry(0.55, 0.22, 0.8, 12), 'neck', x, -R - 0.25, 0, {parent: cr});
    mags.push(add(new THREE.TorusGeometry(0.27, 0.09, 8, 16).rotateX(Math.PI / 2), 'copper', x, -R - 0.7, 0, {parent: cr, mat: {smooth: true}})); }
  // дробь сыплется: InstancedMesh в мировых координатах
  const NS = 70, shotI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), M('shotC'), NS * 2); shotI.frustumCulled = false; scene.add(shotI);
  const dm = new THREE.Object3D();
  // лампа под шаром: мягкий конус к дну
  const lampM = new THREE.MeshBasicMaterial({color: '#fff1c4', transparent: true, opacity: 0, depthWrite: false, fog: false});
  { const g = new THREE.ConeGeometry(1.6, 3.2, 20, 1, true); g.translate(0, -1.6, 0); const m = new THREE.Mesh(g, lampM); m.position.set(0.9, SPH.y - CY0 - 0.6, 0.3); m.rotation.z = 0.35; m.renderOrder = 8; cr.add(m); }
  const lampL = new THREE.PointLight('#ffe7b0', 0, 16, 1.6); lampL.position.set(1.4, SPH.y - CY0 - 1.2, 1.6); cr.add(lampL);
  const lampBulb = add(new THREE.SphereGeometry(0.12, 8, 6), 'lampC', 0.9, SPH.y - CY0 - 0.6, 0.3, {parent: cr, cast: false, mat: {emissive: 1, ei: 1.0}});
  // пузырь воздуха для сравнения
  const airB = add(new THREE.SphereGeometry(1.5, 16, 12), 'air', 5.2, -R - 2.2, 0, {parent: cr, mat: {water: 1, opacity: 0.8, smooth: true}, cast: false, ro: 7});
  const airRing = add(new THREE.TorusGeometry(1.55, 0.06, 6, 28), 'yellowL', 5.2, -R - 2.2, 0, {parent: cr, cast: false});

  const animate = (q) => {
    const t = q.t, d = q.d ?? 0;
    col.position.y = d * DEP;
    // у поверхности лёгкая качка
    const sw = 1 - Math.min(1, d * 20); cr.position.y = CY0 + 0.06 * sw * Math.sin(t * 1.1); cr.rotation.z = 0.01 * sw * Math.sin(t * 0.8);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    const cut = sm(q.cut ?? 0); front.position.set(0, 7 * cut, 2.5 * cut); frontMat.opacity = 1 - cut; front.visible = cut < 0.99; frontMat.depthWrite = cut < 0.05;
    cutG.visible = cut > 0.01;
    const gt = q.gasT ?? 0; gasMat.color.set('#e8a93a').lerp(new THREE.Color('#ffc65a'), 0.6 * gt);
    const fl = sm(q.fill ?? 0); tankW.forEach((w) => { w.scale.y = Math.max(0.001, fl); w.position.y = -R * 0.9 * (1 - fl); w.visible = fl > 0.01; });
    const a = q.air ?? 0, sq = sm(q.squash ?? 0); airB.visible = airRing.visible = a > 0.01; airB.scale.setScalar(Math.max(0.01, a * (1 - 0.88 * sq))); airRing.scale.setScalar(Math.max(0.01, sm(a)));
        const ck = q.crack ?? 0; cracks.visible = ck > 0.02; cracks.scale.setScalar(Math.max(0.01, Math.min(1, ck * 1.6)));
    const sl = q.silt ?? 0; silt.forEach((m, i) => { const u = Math.min(1, Math.max(0, sl * 1.4 - i * 0.03)); m.visible = u > 0.01; m.position.y = BED + 0.2 + u * (0.6 + (i % 4) * 0.5); m.scale.setScalar(Math.max(0.01, u) * (0.7 + 0.1 * (i % 5))); m.rotation.y = i + t * 0.05; });
    const lp = q.lamp ?? 0; lampM.opacity = 0.1 * lp; lampBulb.visible = lp > 0.01; lampL.intensity = 9 * lp;
    // дробь: уровень в бункерах и струи
    const sh = Math.max(0, Math.min(1, q.shot ?? 1)); shotLv.forEach((s) => { s.scale.y = Math.max(0.001, 2 * R * 0.9 * sh); s.position.y = -R * 0.9 + R * 0.9 * sh; s.visible = sh > 0.01; });
    dots.forEach((m) => { m.visible = m.position.y < -R * 0.9 + 2 * R * 0.9 * sh; });
    const dr = q.drop ?? 0; mags.forEach((m) => m.material.color.set(dr > 0.02 ? '#8a5a3a' : '#c27a45'));
    let n = 0; for (let h = 0; h < 2; h++) for (let i = 0; i < NS; i++) {
      const u = ((t * 0.35 + i / NS) % 1), on = dr > 0.02 && u < dr * 3; const y0 = cr.position.y - R - 0.8;
      dm.position.set(HOP[h] + 0.15 * Math.sin(i * 2.3) * (0.5 + u), y0 - u * 6, ZC + 0.15 * Math.cos(i * 1.7) * (0.5 + u)); dm.scale.setScalar(on ? 1 : 0.0001); dm.rotation.set(i, i * 2, 0); dm.updateMatrix(); shotI.setMatrixAt(n++, dm.matrix); }
    shotI.instanceMatrix.needsUpdate = true;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
