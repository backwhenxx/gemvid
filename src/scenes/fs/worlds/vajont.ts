// @ts-nocheck
// Мир «Вайонт, 1963» (14.12): узкое ущелье с арочной плотиной (z = DZ), за ней (к +z) водохранилище, срез по z = 0
// поперёк водохранилища. Слева гора Ток: слои известняка наклонены к воде, по глине — поверхность скольжения ys(x).
// Ниже плотины ущелье выходит в широкую долину Пьяве с городком Лонгароне. 1 ед. = 25 м (плотина 262 м = 10,5 ед.).
// q: d — сдвиг оползня (0 … 6.5; 0–0.3 — ползёт, трещина), L — уровень воды (+), surge — вода горбом вверх у плотины,
// ov — язык волны над плотиной растёт (0..1), ovOut — язык уходит, fl — потоп в долине (0..1), wash — дома уходят под воду,
// clay — подсветка глиняного шва, wet — глина намокла, tape — рулетка высоты плотины, tw — рулетка высоты волны.
// Каркас — plotiny.ts (арка, рулетка) + peigneur.ts (срез-аквариум, ORBITS).
import * as THREE from 'three';
import {makeKit, house, rnd, sm, lerp, hash3, vnoise, hills} from '../kit';

const DZ = -12, CREST = 10.5, WL0 = 9.6, ZS0 = -9.6, BOT = -24, XS0 = -16.4, XS1 = -4.6;
const smin = (a, b, k = 2) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
const nar = (z) => sm((-z - 9) / 3) * (1 - sm((-z - 15) / 3));
const opn = (z) => sm((-z - 16) / 5);
const floorY = (z) => -2 * opn(z);
export function S(x, z) {
  const n = nar(z), o = opn(z), fl = floorY(z), left = x < 0;
  const hw = lerp(lerp(4, 0.8, n), 34, o), sl = lerp(left ? 1.3 : 1.6, 3.2, n), a = Math.max(0, Math.abs(x) - hw);
  const R = (left ? 25 : 22) + 3 * Math.sin(z * 0.09 + (left ? 0 : 2)) + 4 * vnoise(x * 0.06, 5, z * 0.06);
  let y = fl + smin(sl * a, R - fl);
  y += sm((a - 1.5) / 3) * 0.9 * (vnoise(x * 0.17, 2, z * 0.17) - 0.5);
  // овраги и гребни вниз по склону
  y += sm((a - 1) / 3) * (x > XS0 && x < XS1 && z > ZS0 ? 0.25 : 1) * 1.1 * (Math.abs(Math.sin(z * 0.42 + x * 0.05 + 2 * vnoise(x * 0.08, 7, z * 0.08))) - 0.55);
  return y;
}
// поверхность скольжения: пологое «сиденье» по глине у воды, крутая стенка выше
export const ys = (x) => (x >= -11 ? 0.25 + 0.12 * (-x - 3.6) : 0.25 + 0.12 * 7.4 + 2.6 * (-11 - x));
const inZone = (x, z) => x > XS0 && x < XS1 && z > ZS0 + 1e-6;
const Sst = (x, z) => (inZone(x, z) ? Math.min(S(x, z), ys(x)) : S(x, z));
const SAG = 1.4, AW = 4.8;
const zArch = (x) => { const t = Math.min(1, Math.abs(x) / AW); return DZ + SAG * (1 - t * t); };   // низовая грань
const thick = (v) => lerp(1.0, 0.36, v);

export const T = {
  dam: [0.6, CREST + 0.3, zArch(0.6) + 0.2], toc: [-13, 15.5, -5], cut: [-12, 6, 0.1], clay: [-8.5, ys(-8.5) + 0.15, 0.12],
  water: [5, WL0, -4], crack: [-17.2, 17.6, -4], wave: [0, CREST + 9.5, DZ], vil: [3, -1.4, -28], scar: [-14, 11, -5],
  debris: [-3, 7.5, -4], church: [-2.5, 1.2, -29],
};
export const CAMS = {
  wide: {pos: [8, 30, 74], look: [-3, 6, -12], fov: 40},
  dam: {pos: [5, 20, 42], look: [0, 8, -12], fov: 40},
  toc: {pos: [16, 30, 44], look: [-10, 11, -5], fov: 40},
  cut: {pos: [-5, 9, 44], look: [-9, 6, 0], fov: 40},
  cut2: {pos: [-7, 5, 26], look: [-8.5, 3, 0], fov: 40},
  fill: {pos: [-1, 12, 50], look: [-4, 5, -2], fov: 40},
  crack: {pos: [-2, 34, 36], look: [-14, 14, -5], fov: 40},
  night: {pos: [8, 28, 66], look: [-3, 6, -6], fov: 40},
  midEnd: {pos: [-5 - 40 * Math.sin((40 * Math.PI) / 180), 24, -5 + 40 * Math.cos((40 * Math.PI) / 180)], look: [-5, 6, -5], fov: 42},
  surge: {pos: [-10, 22, 46], look: [0, 9, -8], fov: 40},
  over: {pos: [12, 17, -50], look: [0, 11, -12], fov: 40},
  over2: {pos: [16, 20, -55], look: [0, 7, -17], fov: 40},
  vil: {pos: [20, 12, -57], look: [0, -1, -26], fov: 40},
  damN: {pos: [8, 17, -52], look: [0, 7, -12], fov: 40},
  toc2: {pos: [10, 32, 46], look: [-4, 6, -5], fov: 40},
  end: {pos: [6, 32, 70], look: [-2, 6, -7], fov: 40},
  cover: {pos: [-14, 30, 46], look: [-2, 7, -8], fov: 40},
};
export const ORBITS = {
  hook: {c: [0, 7, -14], r: [40, 34], h: [26, 21], a: [232, 132], fov: 42},
  mid: {c: [-5, 6, -5], r: [48, 40], h: [24, 18], a: [60, -40], fov: 42},
  fin: {c: [0, 7, -14], r: [34, 40], h: [21, 26], a: [132, 232], fov: 42},
};

const C3 = (h) => new THREE.Color(h);
export function build(scene, sky) {
  const Kt = makeKit(scene, {concrete: '#ddd8cd', stone: '#bdb6aa', flood: '#93a6a6', foamW: '#f4f7f8', wallB: '#f1d9b8', rock: '#a99d88', leafDark: '#3f7f5e', leaf: '#5f9a55'});
  const {add, box, cyl, blob, cloud, M} = Kt;
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const tmp = new THREE.Color();

  // ── цвета: склоны (лес, луга, скалы), долина (поля), шрам оползня (светлый известняк)
  const cForest = C3('#4b8657'), cMeadow = C3('#8cb562'), cRock = C3('#a7a196'), cField = C3('#b8b86a'), cField2 = C3('#8fae5a'), cScar = C3('#c9b893'), cShore = C3('#a69c86');
  const topCol = (x, y, z, scar) => {
    const n = vnoise(x * 0.35, y * 0.3, z * 0.35) - 0.5;
    if (scar) return tmp.copy(cScar).lerp(cRock, 0.3 + n);
    if (y < -1.6 && opn(z) > 0.5) return tmp.copy(cField).lerp(cField2, sm(0.5 + 2 * (vnoise(x * 0.18, 0, z * 0.18) - 0.5)));
    if (y < 0.4) return cShore;
    if (y > 19 + n * 3) return tmp.copy(cRock).lerp(cMeadow, 0.25 + n);
    if (y > 15 + n * 3) return tmp.copy(cMeadow).lerp(cForest, 0.3 + n);
    return tmp.copy(cForest).lerp(cMeadow, 0.18 + n * 0.6);
  };
  // разрез: слои известняка, наклонённые к воде, тонкие швы глины — текстура полос (чёткие границы), u = y + наклон·x;
  // цвет вершин — множитель: почва сверху, темнее в глубине
  const bandU = (x, y) => y + (x < 0 ? 0.3 * x : -0.15 * x);
  const bandTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 512; const g = cv.getContext('2d');
    ['#d6c7a6', '#bfae8e', '#dfd3b8', '#b09f84'].forEach((c, k) => { g.fillStyle = c; g.fillRect(0, 512 - (k + 1) * 128, 4, 128); g.fillStyle = '#7e8068'; g.fillRect(0, 512 - k * 128 - 16, 4, 16); });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const VS = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, map: bandTex});
  const cW = C3('#ffffff'), cSoil = C3('#8a6048'), cDeep = C3('#b4aca0');
  const cutCol = (x, y, top) => (top - y < 0.3 ? cSoil : y < -5 ? tmp.copy(cW).lerp(cDeep, sm((-5 - y) / 3)) : cW);
  const meshFrom = (P, Cl, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); if (mat.map) { const U = []; for (let k = 0; k < P.length; k += 3) U.push(0.5, bandU(P[k], P[k + 1]) / 6.4); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); } g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
  const grid = (X0, X1, Z0, Z1, st, fy, fc, off = [0, 0, 0]) => {
    const nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), V = [], Cv = [], P = [], Cl = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * st, z = Z1 - j * st, y = fy(x, z); V.push([x - off[0], y - off[1], z - off[2]]); const c = fc(x, y, z); Cv.push([c.r, c.g, c.b]); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; for (const v of [a, b, c, b, d, c]) { P.push(...V[v]); Cl.push(...Cv[v]); } }
    return meshFrom(P, Cl, VM);
  };
  const face = (X0, X1, st, lo, hi, z, mat, off = [0, 0]) => {   // вертикальная грань со слоями
    const P = [], Cl = [];
    for (let x = X0; x < X1 - 1e-6; x += st) {
      const xs = [x, x + st], L = xs.map(lo), H = xs.map(hi), ny = Math.max(1, Math.ceil(Math.max(H[0] - L[0], H[1] - L[1]) / 0.22));
      for (let j = 0; j < ny; j++) {
        const pt = (k, jj) => { const y = lerp(L[k], H[k], jj / ny); return [xs[k], y]; };
        const q = [pt(0, j), pt(1, j), pt(1, j + 1), pt(0, j), pt(1, j + 1), pt(0, j + 1)];
        for (const [u, y] of q) { if (H[0] - L[0] < 1e-4 && H[1] - L[1] < 1e-4) continue; P.push(u - off[0], y - off[1], z); const c = cutCol(u, y, hi(u)); Cl.push(c.r, c.g, c.b); }
      }
    }
    return meshFrom(P, Cl, mat);
  };

  // ── статичная земля (под оползнем — поверхность скольжения) и её срез
  { const m = grid(-62, 62, -64, 0, 0.4, Sst, (x, y, z) => topCol(x, y, z, inZone(x, z) && S(x, z) > ys(x) + 0.05)); m.receiveShadow = true; m.castShadow = true; scene.add(m); }
  { const m = face(-62, 62, 0.3, () => BOT, (x) => Sst(x, 0), 0, VS); m.receiveShadow = true; scene.add(m); }
  hills(Kt, 'hillMid', -63.5, -110, (x, z) => 20 + 10 * sm((-z - 64) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + 3 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(Kt, 'hillFar', -105, -200, (x, z) => 26 + 30 * sm((-z - 105) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 4 * vnoise(x * 0.05, 3, z * 0.05), 6);

  // ── оползень: верх, срез спереди, срез сзади; всё в группе SL (едет вместе с лесом)
  const SL = new THREE.Group(); SL.position.z = 0.05; scene.add(SL);
  const ytop = (x, z) => Math.max(S(x, z), ys(x));
  { const m = grid(XS0, XS1, ZS0, 0, 0.4, ytop, (x, y, z) => topCol(x, y, z, false)); m.castShadow = true; m.receiveShadow = true; SL.add(m); }
  { const m = face(XS0, XS1, 0.2, ys, (x) => ytop(x, 0), 0, VS); m.receiveShadow = true; SL.add(m); }
  { const m = face(XS0, XS1, 0.2, ys, (x) => ytop(x, ZS0), ZS0, VS); m.material = VS.clone(); m.material.side = THREE.DoubleSide; SL.add(m); }
  // торцы оползня (x = XS0 и XS1): вертикальные грани между ys и верхом
  for (const xe of [XS0, XS1]) {
    const P = [], Cl = [], st = 0.4;
    for (let z = 0; z > ZS0 + 1e-6; z -= st) {
      const zs = [z, z - st], L = [ys(xe), ys(xe)], Hh = zs.map((zz) => ytop(xe, zz)), ny = Math.max(1, Math.ceil((Math.max(Hh[0], Hh[1]) - L[0]) / 0.3));
      for (let j = 0; j < ny; j++) for (const [k, jj] of [[0, j], [1, j], [1, j + 1], [0, j], [1, j + 1], [0, j + 1]]) { const y = lerp(L[k], Hh[k], jj / ny); P.push(xe, y, zs[k]); const c = cutCol(xe, y, Hh[k]); Cl.push(c.r, c.g, c.b); }
    }
    const m = meshFrom(P, Cl, VS.clone()); m.material.side = THREE.DoubleSide; SL.add(m);
  }
  // глиняный шов по поверхности скольжения на срезе (подсвечивается, темнеет от воды)
  const clayM = new THREE.MeshStandardMaterial({color: '#7f8a5c', emissive: '#e8d27a', emissiveIntensity: 0, roughness: 1});
  { const P = []; for (let x = XS0; x < XS1 - 1e-6; x += 0.2) { const a = ys(x), b = ys(x + 0.2); P.push(x, a - 0.02, 0.03, x + 0.2, b - 0.02, 0.03, x + 0.2, b + 0.3, 0.03, x, a - 0.02, 0.03, x + 0.2, b + 0.3, 0.03, x, a + 0.3, 0.03); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, clayM); m.renderOrder = 3; SL.add(m); }

  // ── деревья: кроны-комья; на оползне — в группе SL
  const crownG = [0, 1, 2].map((k) => { const g = blob(0.42 + k * 0.07, 500 + k, 0.22, 1.3, 1, 1.2, 1); g.translate(0, 0.5, 0); return g; });
  const trunkG = new THREE.CylinderGeometry(0.05, 0.07, 0.4, 5).translate(0, 0.2, 0);
  {
    const r = rnd(41);
    for (let k = 0; k < 2600; k++) {
      const x = lerp(-50, 50, r()), z = lerp(-0.6, -60, r() ** 0.9), y = S(x, z);
      if (y > 16 + (hash3(k, 1, 3) - 0.5) * 3) continue;
      if (z > DZ - 1 && y < WL0 + 0.7) continue;                                 // не под водой
      if (Math.abs(x) < 7 && z < DZ + 4 && z > DZ - 5) continue;                 // не на плотине и не в ущелье
      if (opn(z) > 0.5 && y < -1.5 && (Math.abs(x) < 16 || r() < 0.85)) continue;  // долина: редко, не в городке
      const onSl = inZone(x, z) && y > ys(x) + 0.4;
      if (inZone(x, z) && !onSl) continue;
      const s = 1.0 + 0.5 * r();
      const g = new THREE.Group(); g.position.set(x, y - 0.05, z - (onSl ? 0.05 : 0)); g.scale.setScalar(s); g.rotation.y = r() * 3; (onSl ? SL : scene).add(g);
      add(trunkG, 'trunk', 0, 0, 0, {parent: g}); add(crownG[k % 3], k % 4 ? 'leafDark' : 'leaf', 0, 0, 0, {parent: g});
    }
  }

  // ── плотина: тонкая арка, гребень с дорогой, парапетами и фонарями
  const H = CREST + 0.5;
  {
    const NV = 12, NX = 30, P = [];
    const q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
    const pd = (x, v) => [x, -0.5 + v * H, zArch(x)], pu = (x, v) => [x, -0.5 + v * H, zArch(x) + thick(v)];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NX; i++) {
      const x0 = lerp(-AW, AW, i / NX), x1 = lerp(-AW, AW, (i + 1) / NX), v0 = j / NV, v1 = (j + 1) / NV;
      q(pd(x1, v0), pd(x0, v0), pd(x0, v1), pd(x1, v1)); q(pu(x0, v0), pu(x1, v0), pu(x1, v1), pu(x0, v1));
    }
    for (let i = 0; i < NX; i++) { const x0 = lerp(-AW, AW, i / NX), x1 = lerp(-AW, AW, (i + 1) / NX); q(pd(x0, 1), pd(x1, 1), pu(x1, 1), pu(x0, 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    add(g, 'concrete', 0, 0, 0, {mat: {side: THREE.DoubleSide}});
    const W = AW - 0.9, n = 12, lampM = M('lamp', {emissive: 1, win: 1, ei: 0.8});
    for (let k = 0; k < n; k++) {
      const x0 = lerp(-W, W, k / n), x1 = lerp(-W, W, (k + 1) / n), xm = (x0 + x1) / 2, z = zArch(xm), a = Math.atan2(zArch(x1) - zArch(x0), x1 - x0);
      box(x1 - x0 + 0.05, 0.12, 0.1, 'stone', xm, CREST + 0.06, z + 0.05, {r: 0.02, rot: [0, -a, 0]});
      box(x1 - x0 + 0.05, 0.12, 0.1, 'stone', xm, CREST + 0.06, z + thick(1) - 0.05, {r: 0.02, rot: [0, -a, 0]});
      if (k % 2) { cyl(0.025, 0.025, 0.5, 'dark', xm, CREST + 0.25, z + 0.06, {seg: 5}); add(new THREE.BoxGeometry(0.1, 0.06, 0.1), 'lamp', xm, CREST + 0.52, z + 0.06, {material: lampM, cast: false}); }
    }
    // пульт на левом берегу
    const bx = -6.6, bz = DZ - 0.6, by = S(bx, bz);
    box(1.4, 0.7, 0.9, 'wall', bx, by + 0.3, bz, {r: 0.03}); box(1.6, 0.12, 1.1, 'roof', bx, by + 0.7, bz, {r: 0.03});
    for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(0.22, 0.18, 0.04), 'glass', bx - 0.45 + k * 0.45, by + 0.4, bz + 0.47, {material: lampM, cast: false});
  }

  // ── водохранилище: сетка (уровень + горб волны), срез воды спереди — обновляются по q
  const WM = M('water', {water: 1, opacity: 0.88, smooth: true}), WF = M('water', {water: 1, opacity: 0.9, smooth: true, side: THREE.DoubleSide});
  const WX0 = -18, WX1 = 18, WNX = 72, WNZ = 24;
  const wz0 = (x) => zArch(Math.max(-AW, Math.min(AW, x))) + 0.2;
  const wG = new THREE.BufferGeometry(); { const P = [], I = []; for (let j = 0; j <= WNZ; j++) for (let i = 0; i <= WNX; i++) P.push(0, 0, 0);
    for (let j = 0; j < WNZ; j++) for (let i = 0; i < WNX; i++) { const p = j * (WNX + 1) + i; I.push(p, p + WNX + 1, p + 1, p + 1, p + WNX + 1, p + WNX + 2); }
    wG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wG.setIndex(I); }
  const water = new THREE.Mesh(wG, WM); water.renderOrder = 5; water.receiveShadow = true; scene.add(water);
  const fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(WNX * 18), 3));
  const wface = new THREE.Mesh(fG, WF); wface.renderOrder = 6; scene.add(wface);
  const bump = (x, z) => sm((x + 3) / 7) * (0.35 + 0.65 * sm((-z - 2) / 7));

  // ── язык волны через плотину (растёт по кривой) и рулетки
  const ovCurve = new THREE.CatmullRomCurve3([[0, WL0 - 0.6, -6], [0, WL0 + 4.5, -9.4], [0, CREST + 9.5, -12.2], [0, CREST + 6.5, -14.4], [0, 5, -16.6], [0, 0.4, -19.6], [0, -1.4, -24]].map((p) => new THREE.Vector3(...p)));
  const ONS = 90, ONX = 16, cFoam = C3('#f4f8f8'), cWat = C3('#5f9fb6');
  const ovG = (() => {
    const P = [], Cl = [], I = [];
    for (let j = 0; j <= ONS; j++) {
      const s0 = j / ONS, c = ovCurve.getPointAt(s0), w = lerp(6.5, 4.6, sm(s0 / 0.35)) * lerp(1, 0.75, sm((s0 - 0.5) / 0.3)) * lerp(1, 1.8, sm((s0 - 0.85) / 0.15));
      for (let i = 0; i <= ONX; i++) {
        const u = lerp(-1, 1, i / ONX), hump = 1.1 * (1 - u * u) - 0.2;
        P.push(u * w, c.y + hump, c.z);
        const f = Math.min(1, 0.1 + 0.9 * Math.abs(u) ** 4 + 0.75 * sm(1 - Math.abs(s0 - 0.36) / 0.1) + 0.9 * (vnoise(u * 5, s0 * 6, 1) - 0.45));
        const col = tmp.copy(cWat).lerp(cFoam, Math.max(0, f)); Cl.push(col.r, col.g, col.b);
      }
    }
    for (let j = 0; j < ONS; j++) for (let i = 0; i < ONX; i++) { const a = j * (ONX + 1) + i, b = a + 1, c = a + ONX + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  })();
  const ov = new THREE.Mesh(ovG, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.9, emissive: '#9fc4cc', emissiveIntensity: 0.12, side: THREE.DoubleSide, flatShading: true}));
  ov.castShadow = true; scene.add(ov); const ovN = ovG.index.count, ovRow = ONX * 6;
  const tapeM = new THREE.MeshBasicMaterial({color: '#ffd23a'});
  const tape = (h, x, y, z) => {
    const g = new THREE.Group(); scene.add(g);
    const pg = new THREE.PlaneGeometry(0.24, 1); pg.translate(0, 0.5, 0); const band = new THREE.Mesh(pg, tapeM); band.renderOrder = 8; band.scale.y = h; g.add(band);
    for (let k = 1; k * 2 <= h; k++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.09), tapeM); t.position.set(-0.2, k * 2, 0.01); t.renderOrder = 8; g.add(t); }
    for (const yy of [0, h]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.14), tapeM); c.position.set(-0.45, yy, 0.01); c.renderOrder = 8; g.add(c); }
    g.position.set(x, y, z); g.rotation.y = Math.PI; return g;   // лицом к низовой стороне (−z)
  };
  const tapeD = tape(H, 0.6, -0.5, zArch(0.6) - 0.15), tapeW = tape(9.5, -2.2, CREST + 0.1, DZ - 0.6);
  // рулетка плотины видна и с верхней стороны (камеры спереди): копия лицом к +z
  const tapeDu = tape(H, -0.6, -0.5, zArch(0.6) + thick(0.5) + 0.25); tapeDu.rotation.y = 0;

  // ── долина Пьяве: река, городок Лонгароне, колокольня; потоп
  { const g = new THREE.PlaneGeometry(130, 2.2); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, WM); m.position.set(0, -1.85, -42); m.renderOrder = 5; scene.add(m); }
  const HOUSES = [];
  {
    const r = rnd(77), sc = 0.16;
    const spots = [];
    for (let row = 0; row < 4; row++) for (let c = 0; c < 9; c++) { const x = -11 + c * 2.7 + (r() - 0.5) * 0.8 + (row % 2) * 1.2, z = -24.5 - row * 3 + (r() - 0.5) * 0.6; if (Math.abs(x + 2.5) < 1.2 && row === 1) continue; if (r() < 0.12) continue; spots.push([x, z]); }
    spots.forEach(([x, z], i) => {
      const g = new THREE.Group(); g.position.set(x, floorY(z) - 0.02, z); g.rotation.y = (r() - 0.5) * 0.3; g.scale.setScalar(sc * (0.85 + 0.3 * r())); scene.add(g);
      house(Kt, 0, -1.6, 1.6, {parent: g, w: 4.6, wall: i % 3 === 0 ? 'wallB' : 'wall'});
      HOUSES.push({g, y0: g.position.y, dist: Math.hypot(x, z + 17)});
    });
    // колокольня
    const g = new THREE.Group(); g.position.set(-2.5, floorY(-27.5), -27.5); scene.add(g);
    box(0.5, 3.0, 0.5, 'stone', 0, 1.5, 0, {parent: g, r: 0.03}); add(new THREE.ConeGeometry(0.42, 0.9, 4), 'roof', 0, 3.45, 0, {parent: g, rot: [0, Math.PI / 4, 0]});
    add(new THREE.BoxGeometry(0.2, 0.3, 0.04), 'glass', 0, 2.55, 0.26, {parent: g, material: M('lamp', {emissive: 1, win: 1, ei: 0.6}), cast: false});
    HOUSES.push({g, y0: g.position.y, dist: Math.hypot(-2.5, -27.5 + 17), tall: 1});
  }
  const FLM = M('flood', {water: 1, opacity: 0.94, smooth: true});
  const flood = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), FLM); flood.position.set(0, -1.55, -17); flood.renderOrder = 7; scene.add(flood);
  const foam = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#f6f8f8', emissive: '#dfe9ee', emissiveIntensity: 0.3, roughness: 1, transparent: true, opacity: 0.9, depthWrite: false}));
  foam.position.set(0, -1.5, -17); foam.renderOrder = 8; scene.add(foam);

  const clouds = [cloud(sky, -60, 40, -90, 4.5, 51), cloud(sky, -15, 44, -100, 5.0, 52), cloud(sky, 30, 38, -85, 4.0, 53), cloud(sky, 70, 42, -95, 4.6, 54)];

  // ── анимация
  const wp = wG.attributes.position, fp = fG.attributes.position;
  const animate = (q) => {
    const t = q.t ?? 0;
    if (scene.fog) { scene.fog.near = 75; scene.fog.far = 280; }   // большой мир: дымка дальше
    clouds.forEach((g, k) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * k); });
    const d = q.d ?? 0;
    SL.position.set(d, -0.04 * d, 0.05);
    { const c = sm(q.clay ?? 0), w = sm(q.wet ?? 0); clayM.emissiveIntensity = 0.55 * c * (0.75 + 0.25 * Math.sin(t * 4)); clayM.color.set('#7f8a5c').lerp(tmp.set('#3f5f66'), w); }
    // вода
    const WL = WL0 + (q.L ?? 0), sg = q.surge ?? 0;
    const xd = XS1 + d - 0.6;   // всё левее носа оползня — под завалом
    const yw0 = (x, z) => WL + sg * 4 * bump(x, z) + 0.04 * Math.sin(t * 0.9 + x * 0.4 + z * 0.3);
    const yw = (x, z) => (d > 0.5 && x < xd && z > ZS0 - 0.4 ? Math.min(yw0(x, z), Math.min(ys(Math.max(XS0, x)), ys(Math.max(XS0, x - d)) - 0.04 * d) - 0.3) : yw0(x, z));
    for (let j = 0; j <= WNZ; j++) for (let i = 0; i <= WNX; i++) { const x = lerp(WX0, WX1, i / WNX), z = lerp(0, wz0(x), j / WNZ); wp.setXYZ(j * (WNX + 1) + i, x, yw(x, z), z); }
    wp.needsUpdate = true; wG.computeVertexNormals(); water.visible = WL > 0.3;
    for (let i = 0; i < WNX; i++) {
      const x0 = lerp(WX0, WX1, i / WNX), x1 = lerp(WX0, WX1, (i + 1) / WNX), b0 = Math.min(Sst(x0, 0), yw(x0, 0)), b1 = Math.min(Sst(x1, 0), yw(x1, 0)), h0 = yw(x0, 0), h1 = yw(x1, 0);
      const V = [[x0, b0], [x1, b1], [x1, h1], [x0, b0], [x1, h1], [x0, h0]];
      V.forEach(([x, y], k) => fp.setXYZ(i * 6 + k, x, y, 0.02));
    }
    fp.needsUpdate = true; fG.computeVertexNormals(); fG.computeBoundingSphere(); wface.visible = WL > 0.3;
    // язык волны
    { const e = sm(q.ov ?? 0), o = sm(q.ovOut ?? 0); const a = Math.floor(ONS * o) * ovRow, b = Math.floor(ONS * e) * ovRow; ov.visible = b - a > ovRow; ov.geometry.setDrawRange(a, Math.max(0, b - a)); }
    // рулетки
    { const k = sm(q.tape ?? 0); [tapeD, tapeDu].forEach((g) => { g.visible = k > 0.01; g.scale.set(1, Math.max(0.001, k), 1); }); }
    { const k = sm(q.tw ?? 0); tapeW.visible = k > 0.01; tapeW.scale.set(1, Math.max(0.001, k), 1); }
    // потоп и городок
    { const f = q.fl ?? 0, R = lerp(0.01, 28, sm(f)); flood.visible = f > 0.005; foam.visible = f > 0.005 && f < 0.995; flood.scale.set(R, 1, R); foam.scale.set(R, 1, R);
      const w = q.wash ?? 0;
      HOUSES.forEach((h) => { const k = sm((w * 1.3 - h.dist / 22) / 0.25); h.g.position.y = h.y0 - (h.tall ? 3.6 : 1.4) * k; h.g.visible = k < 0.999; }); }
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
