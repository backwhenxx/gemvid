// @ts-nocheck
// Мир «Параболическая солнечная плита» (19.12, «Минута знаний!»): дача летом. 1 ед. ≈ 10 см. Каркас — samovar (земля, холмы, дом, сад).
// В центре — зеркальная тарелка Ø15 (1,5 м), фокус f=6, ось наклонена на 40° к солнцу (влево-вверх, в плоскости xy).
// Тарелка из двух половин: задняя (z<=0) и передняя (z>=0, уезжает при разрезе) — на срезе видна парабола.
// В фокусе на кольце-подставке — чёрная кастрюля с крышкой. Справа — столик с электроплиткой, слева — мангал.
// q: t, cut (разрез 0..1), curve (линия параболы 0..1), rays (лучи солнца 0..1), refl (отражённые лучи 0..1), glow (пятно в фокусе 0..1),
//    steam (пар 0..1), boil (крышка подпрыгивает 0..1), plate (плитка раскалена 0..1), lift (кастрюля снята 0..1), paper (бумага в фокусе 0..1),
//    burn (бумага горит 0..1), mangal (угли мангала 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const TH = 40 * Math.PI / 180;
const AX = new THREE.Vector3(-Math.sin(TH), Math.cos(TH), 0), PP = new THREE.Vector3(Math.cos(TH), Math.sin(TH), 0), ZZ = new THREE.Vector3(0, 0, 1);
const V = new THREE.Vector3(2, 7.5, 0), FL = 6, RR = 7.5;
const F = V.clone().addScaledVector(AX, FL); // фокус ≈ (−1.86, 12.1, 0)
// точка тарелки по (rho, phi) + смещение вдоль оси
const dp = (rho, phi, off = 0) => V.clone().addScaledVector(AX, rho * rho / (4 * FL) + off).addScaledVector(PP, rho * Math.cos(phi)).addScaledVector(ZZ, rho * Math.sin(phi));
const FP = [9, 0, -6];    // мангал
const PL = [-9, 0, 9];     // столик с плиткой

export function S(x, z) {
  const d = Math.hypot(x, z + 40), f = sm((d - 170) / 120);
  return f * (3 * vnoise(x * 0.012, 1, z * 0.012) + 1.5 * vnoise(x * 0.04, 2, z * 0.04)) + sm((-z - 300) / 100) * 26 * (0.5 + 0.5 * Math.sin(x * 0.011 + 1));
}
const f3 = (v) => [v.x, v.y, v.z];
export const T = {
  dish: f3(dp(5.5, -0.6, 0.3)), focus: [F.x, F.y - 0.2, 0.3], pot: [F.x + 0.9, F.y + 1.4, 0.8], curve: f3(dp(5.2, 0, 0.3)), rim: f3(dp(7.4, Math.PI, 0.2)),
  plate: [PL[0], 8.3, PL[2]], mangal: [FP[0], 5.2, FP[2]], paper: [F.x, F.y + 0.3, 0.6], house: [-60, 30, -60],
};
export const CAMS = {
  ext: {pos: [-20, 15, 30], look: [-0.5, 9.5, 0], fov: 42},
  ext2: {pos: [-14, 16, 34], look: [-1, 10, 0], fov: 42},
  wide: {pos: [38, 24, 62], look: [-4, 8, -4], fov: 42},
  bowl: {pos: [-22, 21, 16], look: [0, 9.5, 0], fov: 42},
  cut: {pos: [0, 11, 33], look: [0, 9.8, 0], fov: 42},
  cut2: {pos: [-2, 12, 26], look: [-0.5, 10.2, 0], fov: 42},
  focus: {pos: [-3.5, 13.5, 12], look: [-1.8, 12.3, 0], fov: 40},
  pot: {pos: [-7, 15.5, 13], look: [-1.8, 12.8, 0], fov: 40},
  plate: {pos: [-16, 13, 26], look: [-9, 8.2, 9], fov: 40},
  paper: {pos: [-1.5, 13.4, 9], look: [-1.6, 12.3, 0], fov: 40},
  trio: {pos: [0, 10, 58], look: [0, 8, 0], fov: 46},
  cover: {pos: [-10, 14, 30], look: [-0.5, 10.5, 0], fov: 42},
  hookEnd: {pos: [-10.08, 13.5, 26.31], look: [-0.5, 10, 0], fov: 42},
  midEnd: {pos: [-4.82, 14, 21.67], look: [-1, 11, 0], fov: 42},
};
export const ORBITS = {
  hook: {c: [-0.5, 10, 0], r: [42, 28], h: [9, 3.5], a: [-110, -20], fov: 42},
  mid: {c: [-1, 11, 0], r: [26, 22], h: [6, 3], a: [-80, -10], fov: 42},
  fin: {c: [-0.5, 10, 0], r: [28, 42], h: [3.5, 9], a: [-20, -110], fov: 42},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 200; scene.fog.far = 620; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -40; c.right = 40; c.top = 40; c.bottom = -40; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {plank: '#b7865a', plankD: '#9a6c46', steelP: '#5d6a78', potB: '#2a2a2e', potL: '#3a3a40', paper: '#fbf7ee', ember: '#ff6a24', ember2: '#ffb347',
    coal: '#3a2c26', iron: '#3a3c42', coil: '#7a5a4a', plateB: '#e8e4dc', cloth: '#f3ece0', clothR: '#c8483a', crate: '#c89a5a', tomato: '#d8402e', petal: '#f2c23a',
    seedD: '#5a3a22', soilD: '#6a4c38', apple: '#cf3b2e', cucumber: '#5f9a3a', skewer: '#b9c2cc', meat: '#9a4a2e'});
  const {add, box, cyl, blob, cloud, M} = K;
  // ── земля и холмы (как в solnduh)
  { const X0 = -420, X1 = 420, Z0 = 200, Z1 = -420, st = 4, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#8fbd5e'), cB = new THREE.Color('#b5cf74'), cC = new THREE.Color('#78a64e');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; const far = Math.hypot(x, z) > 30;
      if (far && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 1.6; z += (hash3(i, j, 2) - 0.5) * 1.6; }
      P.push(x, S(x, z) + (far ? (hash3(i, j, 3) - 0.5) * 0.3 : 0) - 0.05, z);
      c.copy(cA).lerp(cB, vnoise(x * 0.05, 0, z * 0.05) * 0.8).lerp(cC, hash3(i, j, 4) * 0.35); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  for (const [z0, z1, role, amp, base] of [[-300, -360, 'hillMid', 26, 8], [-350, -415, 'hillFar', 46, 18]]) {
    const nx = 84, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-420, 420, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.012 + z0)) + 4 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, role, 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: role === 'hillMid' ? '#9fb79a' : '#b9c4d2', flatShading: true, roughness: 1, side: DS})});
  }

  // ── настил под установкой
  for (let i = 0; i < 13; i++) box(34, 0.4, 2.3, i % 2 ? 'plank' : 'plankD', -1, 0.2, -12 + i * 2.4, {r: 0.06, cast: false});

  // ── тарелка: две половины, гранями (кольца × сектора), зеркало спереди, крашеная спина сзади
  const mirM = new THREE.MeshStandardMaterial({color: '#e4ecf3', roughness: 0.18, metalness: 0.55, emissive: new THREE.Color('#c9dced'), emissiveIntensity: 0.32, flatShading: true, side: THREE.FrontSide});
  const backM = new THREE.MeshStandardMaterial({color: '#6c7a88', roughness: 0.7, metalness: 0.2, flatShading: true, side: THREE.BackSide});
  const NR = 6, NS = 12; // колец, секторов на половину
  const halfGeo = (p0, p1) => { const P = [];
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const r0 = RR * i / NR, r1 = RR * (i + 1) / NR, a0 = lerp(p0, p1, j / NS), a1 = lerp(p0, p1, (j + 1) / NS);
      const A = dp(r0, a0), B = dp(r1, a0), C = dp(r1, a1), D = dp(r0, a1);
      P.push(...f3(A), ...f3(B), ...f3(C)); if (i > 0) P.push(...f3(A), ...f3(C), ...f3(D)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
  const dishB = new THREE.Group(), dishF = new THREE.Group(); scene.add(dishB, dishF);
  for (const [g, p0, p1] of [[dishB, Math.PI, 2 * Math.PI], [dishF, 0, Math.PI]]) {
    const geo = halfGeo(p0, p1); // нормаль: проверяем ориентацию по оси
    const n = new THREE.Vector3().fromBufferAttribute(geo.attributes.normal, 6); if (n.dot(AX) < 0) { const p = geo.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); } geo.computeVertexNormals(); }
    const a = new THREE.Mesh(geo, mirM), b = new THREE.Mesh(geo, backM); a.castShadow = b.castShadow = true; a.receiveShadow = true; g.add(a, b);
    // обод и рёбра сзади
    const rim = []; for (let k = 0; k <= 24; k++) rim.push(dp(RR + 0.05, lerp(p0, p1, k / 24), 0));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim), 24, 0.18, 6), 'steelP', 0, 0, 0, {parent: g});
    for (const k of [0.25, 0.75]) { const ph = lerp(p0, p1, k), rib = []; for (let i = 0; i <= 8; i++) rib.push(dp(RR * i / 8, ph, -0.22)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rib), 10, 0.12, 5), 'steelP', 0, 0, 0, {parent: g}); }
  }
  // линия среза (парабола) — подсвечивается
  const prof = []; for (let i = 0; i <= 40; i++) { const r = lerp(-RR, RR, i / 40); prof.push(V.clone().addScaledVector(AX, r * r / (4 * FL) + 0.12).addScaledVector(PP, r).add(new THREE.Vector3(0, 0, 0.12))); }
  const curveG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prof), 80, 0.16, 6); const curveM = new THREE.MeshBasicMaterial({color: '#ff8a2a'});
  const curveL = new THREE.Mesh(curveG, curveM); curveL.renderOrder = 9; scene.add(curveL); const CURVE_N = curveG.index.count;
  // стойка: столб, тренога, шарнир; держатели кастрюли от обода
  const piv = V.clone().addScaledVector(AX, -0.7);
  cyl(0.32, 0.36, piv.y - 0.4, 'steelP', piv.x, 0.4 + (piv.y - 0.4) / 2, 0, {seg: 10, mat: {metal: 0.3, rough: 0.5}});
  box(1.2, 1.0, 1.4, 'iron', piv.x, piv.y, 0, {r: 0.1});
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.4; K.tube([[piv.x + 4.2 * Math.cos(a), 0.45, 4.2 * Math.sin(a)], [piv.x, 3.2, 0]], 0.18, 'steelP', {n: 2, rs: 6}); box(0.9, 0.18, 0.9, 'iron', piv.x + 4.2 * Math.cos(a), 0.5, 4.2 * Math.sin(a), {r: 0.04}); }
  for (const s of [-1, 1]) { const r0 = dp(RR, s * Math.PI / 2, 0); K.tube([f3(r0), [F.x + 0.2, F.y - 0.15, s * 1.55]], 0.11, 'steelP', {n: 2, rs: 5}); }
  add(new THREE.TorusGeometry(1.55, 0.12, 6, 20), 'steelP', F.x, F.y - 0.15, 0, {rot: [Math.PI / 2, 0, 0]});
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; box(0.5, 0.12, 0.2, 'iron', F.x + 1.35 * Math.cos(a), F.y - 0.05, 1.35 * Math.sin(a), {r: 0.02, rot: [0, -a, 0], cast: false}); }

  // ── кастрюля (чёрная) с крышкой
  const lathe = (pts, role, seg = 16, o = {}) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, 0, Math.PI * 2), o.material || M(role, o.mat || {}));
  const potG = new THREE.Group(); scene.add(potG);
  { const b = lathe([[0, 0], [1.25, 0.02], [1.35, 0.15], [1.38, 1.9], [1.3, 1.92]], 'potB', 20, {mat: {side: DS, metal: 0.25, rough: 0.55}}); b.castShadow = true; potG.add(b);
    for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.32, 0.08, 6, 10, Math.PI), 'potL', s * 1.45, 1.55, 0, {parent: potG, rot: [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]}); }
  const lid = new THREE.Group(); potG.add(lid); lid.position.y = 1.9;
  { const l = lathe([[0, 0.42], [0.5, 0.36], [1.2, 0.1], [1.42, 0.02], [1.42, 0]], 'potL', 20, {mat: {side: DS, metal: 0.3, rough: 0.5}}); l.castShadow = true; lid.add(l);
    add(new THREE.SphereGeometry(0.22, 10, 8), 'plankD', 0, 0.55, 0, {parent: lid, mat: {smooth: true}}); }
  const POT0 = [F.x, F.y - 0.03, 0];
  // пятно-фокус: горячая точка под дном
  const glowM = new THREE.MeshBasicMaterial({color: '#fff3c4', transparent: true, opacity: 0, depthWrite: false});
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), glowM); glow.position.copy(F); glow.renderOrder = 11; scene.add(glow);
  const haloM = new THREE.MeshBasicMaterial({color: '#ffb347', transparent: true, opacity: 0, depthWrite: false});
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), haloM); halo.position.copy(F); halo.renderOrder = 10; scene.add(halo);
  // пар над крышкой
  const wispM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0.28, depthWrite: false, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5});
  const wisps = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(blob(0.28, 700 + i, 0.25, 1.5), wispM); m.renderOrder = 8; m.userData.noLine = true; scene.add(m); wisps.push(m); }

  // ── лучи: падающие (параллельны оси) и отражённые (в фокус), тонкие цилиндры, растут из начала
  const up = new THREE.Vector3(0, 1, 0);
  const inM = new THREE.MeshBasicMaterial({color: '#ffd55a', transparent: true, opacity: 0.9, depthWrite: false});
  const outM = new THREE.MeshBasicMaterial({color: '#ff9a3a', transparent: true, opacity: 0.9, depthWrite: false});
  const beam = (a, b, mat, w) => { const L = a.distanceTo(b), g = new THREE.CylinderGeometry(w, w, L, 6, 1, true); g.translate(0, L / 2, 0);
    const o = new THREE.Mesh(g, mat); o.position.copy(a); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.renderOrder = 12; scene.add(o);
    const h = new THREE.Mesh(new THREE.ConeGeometry(w * 3.2, w * 7, 8), mat); h.renderOrder = 12; scene.add(h); return {o, h, a, b, L}; };
  const RAYS = []; for (const [rho, ph] of [[-6.2, 0], [-3.6, 0], [3.4, 0], [6.4, 0], [5.4, -0.9], [-5.0, 0.9], [6.6, -0.35], [-6.6, 0.4]]) {
    const z = ph === 0 ? 0.35 : 0; const P = rho >= 0 ? dp(rho, ph, 0.1) : dp(-rho, Math.PI - ph, 0.1); P.z += z;
    const S0 = P.clone().addScaledVector(AX, 15);
    RAYS.push({i: beam(S0, P, inM, 0.09), r: beam(P, F.clone().add(new THREE.Vector3(0, 0, z * 0.5)), outM, 0.08)}); }
  const vT = new THREE.Vector3();
  const setBeam = (B, v) => { const k = Math.max(0.001, v); B.o.visible = v > 0.01; B.o.scale.set(1, k, 1); B.h.visible = v > 0.01 && v < 0.999;
    vT.copy(B.a).lerp(B.b, k); B.h.position.copy(vT); B.h.quaternion.copy(B.o.quaternion); };

  // ── бумага на палочке (для «вспыхивает»)
  const pap = new THREE.Group(); scene.add(pap);
  const papM = new THREE.MeshStandardMaterial({color: '#fbf7ee', roughness: 1, side: DS, flatShading: true});
  { const g = new THREE.PlaneGeometry(1.8, 2.2, 3, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * Math.sin(p.getX(i) * 2 + p.getY(i))); g.computeVertexNormals();
    const m = new THREE.Mesh(g, papM); m.rotation.x = -Math.PI / 2 + 0.15; m.castShadow = true; pap.add(m);
    K.tube([[0.9, 0, 0], [7, 1.5, 1.2]], 0.1, 'plankD', {parent: pap, n: 2, rs: 5}); }
  const pfl = []; for (let i = 0; i < 7; i++) pfl.push(add(new THREE.ConeGeometry(0.16 + 0.06 * hash3(i, 3, 1), 0.8, 6), i % 2 ? 'ember' : 'ember2', -0.7 + i * 0.23, 0.5, (i % 3 - 1) * 0.3, {parent: pap, cast: false, mat: {emissive: 1, ei: 1.7}}));
  const psmoke = K.smoke(F.x, F.y + 1.2, 0.3, 5, 0.45);

  // ── столик с электроплиткой (справа)
  { const [x, , z] = PL; for (const [dx, dz] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) box(0.5, 6.6, 0.5, 'plankD', x + dx, 0.4 + 3.3, z + dz, {r: 0.05});
    box(7.4, 0.4, 5.2, 'plank', x, 7.2, z, {r: 0.06}); box(4.2, 0.6, 3.2, 'plateB', x, 7.7, z, {r: 0.15}); box(0.5, 0.2, 0.3, 'dark', x + 1.6, 7.7, z + 1.65, {r: 0.05, cast: false});
    K.tube([[x - 2.1, 7.6, z], [x - 3.2, 7.4, z - 1], [x - 3.7, 3, z - 2], [x - 4.5, 0.5, z - 3]], 0.08, 'dark', {n: 16, rs: 5}); }
  const coilM = new THREE.MeshStandardMaterial({color: '#6a4a3e', roughness: 0.7, emissive: new THREE.Color('#ff3a1a'), emissiveIntensity: 0});
  for (const r of [0.45, 0.85, 1.25]) add(new THREE.TorusGeometry(r, 0.09, 5, 20), 'coil', PL[0] - 0.2, 8.04, PL[2], {rot: [Math.PI / 2, 0, 0], material: coilM, cast: false});
  // ящик с овощами у плитки
  { const [x, , z] = [PL[0] - 7, 0, PL[2] + 4]; box(4, 2.2, 3, 'crate', x, 1.5, z, {r: 0.08}); const r = rnd(17);
    for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.55, 10, 8), i % 2 ? 'tomato' : 'cucumber', x - 1.3 + (i % 3) * 1.3, 2.8 + r() * 0.3, z - 0.6 + Math.floor(i / 3) * 1.2, {mat: {smooth: true}}); }

  // ── мангал (слева): короб на ножках, угли, шампуры, дым
  { const [x, , z] = FP; for (const [dx, dz] of [[-3.6, -1.4], [3.6, -1.4], [-3.6, 1.4], [3.6, 1.4]]) box(0.3, 4.4, 0.3, 'iron', x + dx, 2.3, z + dz, {r: 0.03});
    box(8, 0.2, 3.2, 'iron', x, 4.4, z, {r: 0.03}); for (const s of [-1, 1]) { box(8, 1.6, 0.2, 'iron', x, 5.2, z + s * 1.6, {r: 0.03}); box(0.2, 1.6, 3.2, 'iron', x + s * 4, 5.2, z, {r: 0.03}); }
    for (let i = 0; i < 5; i++) { const xx = x - 2.8 + i * 1.4; cyl(0.05, 0.05, 4.2, 'skewer', xx, 6.15, z, {seg: 5, rot: [Math.PI / 2, 0, 0], cast: false});
      for (let k = 0; k < 4; k++) add(blob(0.36, 900 + i * 4 + k, 0.25, 1.4), 'meat', xx, 6.15, z - 1.0 + k * 0.65, {}); } }
  const coals = []; { const r = rnd(44); for (let i = 0; i < 16; i++) coals.push(add(blob(0.32 + r() * 0.15, 120 + i, 0.3, 1.5), i % 3 ? 'coal' : 'ember', FP[0] - 3.3 + r() * 6.6, 4.75, FP[2] - 1.2 + r() * 2.4, {cast: false, mat: i % 3 ? {} : {emissive: 1, ei: 1.4}})); }
  const msmoke = K.smoke(FP[0], 7, FP[2], 5, 0.8);
  // ── дача: дом, яблони, грядки, подсолнухи, забор
  { const g = new THREE.Group(); g.position.set(-55, 0, -62); g.rotation.y = 0.45; g.scale.setScalar(10); scene.add(g); house(K, 0, -2.6, 2.6, {parent: g}); }
  for (const [x, z, h, s] of [[-48, -62, 26, 71], [36, -58, 28, 72], [-80, 0, 30, 73], [52, 14, 26, 74], [-8, -80, 27, 75], [-62, 34, 24, 76]]) { K.tree(x, 0, z, h, 11, s, {leafA: 'leafDark', leafB: 'leaf'});
    const r = rnd(s); for (let k = 0; k < 7; k++) add(new THREE.SphereGeometry(0.8, 8, 6), 'apple', x + (r() - 0.5) * 12, h + 7 + (r() - 0.5) * 8, z + 12.6, {mat: {smooth: true}}); }
  for (const [x, z] of [[30, 30], [30, 46]]) { box(18, 2.0, 9, 'plankD', x, 1.0, z, {r: 0.1}); box(16.8, 0.6, 7.8, 'soilD', x, 1.9, z, {r: 0.1, cast: false});
    for (let i = 0; i < 4; i++) { add(blob(1.5, 200 + i + x + z, 0.3, 1.4, 1, 1.2, 1), 'leafDark', x - 6 + i * 4, 3.6, z, {});
      for (let k = 0; k < 3; k++) add(new THREE.SphereGeometry(0.5, 10, 8), 'tomato', x - 6.6 + i * 4 + k * 0.6, 3.0 + k * 0.7, z + 1.4, {mat: {smooth: true}}); } }
  for (let i = 0; i < 6; i++) { const x = 24 + i * 4.5, z = -34 + (i % 2) * 2; const y = 16 + (i % 3) * 2; cyl(0.25, 0.3, y, 'leafDark', x, y / 2, z, {seg: 6});
    const g = new THREE.Group(); g.position.set(x, y, z + 0.4); g.rotation.x = -0.35; scene.add(g);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; const p = add(new THREE.ConeGeometry(0.7, 2.2, 4), 'petal', 2.4 * Math.cos(a), 2.4 * Math.sin(a), 0, {parent: g, cast: false}); p.rotation.z = a - Math.PI / 2; }
    cyl(1.7, 1.7, 0.6, 'seedD', 0, 0, 0.1, {parent: g, seg: 14, rot: [Math.PI / 2, 0, 0]}); }
  { for (let x = -120; x <= 120; x += 3.2) box(1.2, 12, 0.5, 'plank', x, 6, -95, {r: 0.1}); box(242, 1, 0.5, 'plankD', 0, 3.5, -94.4, {r: 0.05}); box(242, 1, 0.5, 'plankD', 0, 9.5, -94.4, {r: 0.05}); }
  const clouds = [cloud(sky, -170, 150, -330, 16, 61), cloud(sky, 80, 175, -350, 19, 62), cloud(sky, 240, 140, -300, 14, 63)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    const cu = sm(q.cut ?? 0); dishF.visible = cu < 0.995; dishF.position.set(0, 3 * cu, 26 * cu);
    const cv = cl(q.curve ?? 0); curveL.visible = cv > 0.01; curveG.setDrawRange(0, Math.floor(CURVE_N * cv / 3) * 3);
    const ry = cl(q.rays ?? 0), rf = cl(q.refl ?? 0);
    RAYS.forEach((R, i) => { const st = i * 0.06; setBeam(R.i, cl((ry - st) / (1 - 0.06 * 7))); setBeam(R.r, cl((rf - st) / (1 - 0.06 * 7))); });
    const gl = cl(q.glow ?? 0); glowM.opacity = 0.95 * sm(gl); haloM.opacity = 0.2 * sm(gl) * (0.85 + 0.15 * Math.sin(t * 6)); glow.visible = halo.visible = gl > 0.01;
    glow.scale.setScalar(0.8 + 0.2 * Math.sin(t * 7));
    // кастрюля: стоит в фокусе или снята вверх-вправо
    const lf = sm(q.lift ?? 0); potG.position.set(POT0[0] + 7 * lf, POT0[1] + 4 * lf, POT0[2] - 2 * lf);
    const bo = cl(q.boil ?? 0); lid.position.y = 1.9 + bo * 0.12 * Math.max(0, Math.sin(t * 17)); lid.rotation.z = bo * 0.05 * Math.sin(t * 13);
    const st = cl(Math.max(q.steam ?? 0, bo));
    wisps.forEach((m, i) => { const u = ((t * 0.25 + hash3(i, 3, 4)) % 1 + 1) % 1, a = i / 9 * 6.283; m.position.set(potG.position.x + 1.1 * Math.sin(a) + u * 1.2, potG.position.y + 2.2 + u * 4.2, 1.1 * Math.cos(a));
      const v = st * Math.sin(Math.PI * u), sc = Math.max(0.01, (0.8 + u * 2.2) * v); m.scale.set(sc, sc * 0.8, sc); m.rotation.set(u * 2 + i, i, u); m.visible = v > 0.02; });
    // бумага
    const pa = sm(q.paper ?? 0), bu = cl(q.burn ?? 0); pap.visible = pa > 0.01; pap.position.set(F.x + 9 * (1 - pa), F.y + 0.25 + 3 * (1 - pa), 0.4);
    papM.color.set('#fbf7ee').lerp(new THREE.Color('#2a2422'), sm(bu * 1.6)); pap.children[0].scale.set(1 - 0.5 * sm(bu), 1 - 0.5 * sm(bu), 1);
    pfl.forEach((f, i) => { const s = sm(bu * 3 - i * 0.15) * (1 - sm((bu - 0.8) / 0.2)) * (0.8 + 0.3 * Math.sin(t * 10 + i * 2)); f.visible = s > 0.02; f.scale.set(1, Math.max(0.01, s * 1.2), 1); f.position.y = 0.25 + 0.4 * s; });
    psmoke(t, sm(bu * 2) * pa);
    // плитка, мангал
    coilM.emissiveIntensity = 1.6 * sm(q.plate ?? 0); coilM.color.set('#6a4a3e').lerp(new THREE.Color('#ff5a2a'), sm(q.plate ?? 0) * 0.8);
    const mg = cl(q.mangal ?? 0); msmoke(t, mg); coals.forEach((c, i) => { c.scale.setScalar(1 + 0.05 * Math.sin(t * 4 + i)); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
