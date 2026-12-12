// @ts-nocheck
// Мир «Топ-5 лифтов для кораблей» (12.12, каркас zhara): пять плотин в ущельях одного горного уступа, вид с +z, 1 ед. = 2 м.
// Слева направо: 1 Гоупитань 127 м (+ 40-этажный дом для сравнения, тоннель в горе), 2 Сянцзяба 114 м (зубчатая рейка, шестерня),
// 3 Три ущелья 113 м (противовесы), 4 Красноярск 101 м (наклонный: ванна на колёсах по рельсам через гребень плотины),
// 5 Стрепи-Тьё 73 м (две ванны: одна вверх, другая вниз). Внизу река, за плотиной водохранилище.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 1;
const XS = [0, -180, -90, 0, 90, 180];
const HS = [0, 63.5, 57, 56.5, 50.5, 36.5];
const LX = [0, -174, -84, 6, 96, 186]; // центр подъёмника
const CH = {1: [LX[1]], 2: [LX[2]], 3: [LX[3]], 5: [180, 194]}; // вертикальные ванны
const RIV = {1: [LX[1], 8], 2: [LX[2], 8], 3: [LX[3], 8], 4: [LX[4], 8], 5: [187, 14]};
const LAKE = {1: 62, 2: 170, 3: 170, 4: 170, 5: 170};
const CZ = -2.4, CL = 14.8, CW = 7; // ванна: центр z, длина, ширина
const LOW = 0.3; // уровень реки
const BLD = [-192, 4];

const yf = (x, z) => 2 + 0.6 * vnoise(x * 0.06, 0, z * 0.06);
const cliff = (z) => sm((-z - 2) / 11);
const mtn = (x, z) => 74 + 9 * vnoise(x * 0.03, 3, z * 0.03) + 6 * sm((-z - 40) / 40);
const notchK = (x) => { let b = 0, k = 0; for (let i = 1; i <= 5; i++) { const n = 1 - sm((Math.abs(x - XS[i]) - 24) / 8); if (n > b) { b = n; k = i; } } return [k, b]; };
// пандус Красноярска: высота верха по z
const RH = HS[4];
export const rampY = (z) => z >= 72 ? -4 : z >= -10 ? lerp(-4, RH + 2.5, (72 - z) / 82) : z >= -16 ? RH + 2.5 : Math.max(RH - 9, RH + 2.5 - (-16 - z) * 8.5 / 36);

export function G(x, z) {
  const f = yf(x, z);
  let y = f + (mtn(x, z) - f) * cliff(z);
  const [k, n] = notchK(x);
  if (k && n > 0.001) {
    const H = HS[k], lm = 1 - sm((-z - LAKE[k]) / 6);
    let v;
    if (z > -12) {
      const [rx, rw] = RIV[k], ch = (1 - sm((Math.abs(x - rx) - rw) / 2.5));
      v = lerp(f, k === 4 && z > 50 ? -5 : -2.2, ch);
    } else v = lerp(f, H - 5, sm((-z - 11) / 3));
    const back = z < -12 ? lm : 1;
    y = lerp(y, v, n * back);
  }
  return y;
}

const camV = (k, d, h, ly, dx = 22) => ({pos: [LX[k] + dx, h, d], look: [LX[k], ly, -4], fov: 40});
export const T = {
  c5a: [180, 36, 5], c5b: [194, 2.5, 5], cw3: [LX[3] + 8.4, 22, 1.1], rack2: [LX[2] - 3.85, 30, -1.9],
  rail4: [LX[4] + 3, rampY(30) + 0.6, 30], dam4: [XS[4] - 14, RH + 2, -10], wheel4: [LX[4] + 4, 20, 40],
  bld1: [BLD[0], 64, BLD[1] + 4.5], top1: [LX[1], 64, 4.8], tun1: [LX[1], HS[1] + 2, -LAKE[1] - 2], ship1: [LX[1], HS[1] + 1, -30],
};
export const CAMS = {
  ov: {pos: [235, 170, 215], look: [10, 22, -20], fov: 40},
  ov2: {pos: [215, 95, 175], look: [120, 26, -10], fov: 40},
  p5: camV(5, 105, 34, 18, 24), p5t: camV(5, 70, 52, 30, 24),
  p4: {pos: [LX[4] + 26, 26, 160], look: [LX[4], 30, 10], fov: 40}, p4t: {pos: [LX[4] + 26, 44, 115], look: [LX[4], 46, -12], fov: 40},
  p3: camV(3, 60, 14, 8, 20), p3c: {pos: [LX[3] + 34, 42, 124], look: [LX[3] + 3, 32, -4], fov: 40},
  p2c: {pos: [LX[2] - 30, 48, 80], look: [LX[2], 40, -4], fov: 40},
  p1: camV(1, 150, 44, 34, -20), p1t: {pos: [LX[1] + 22, 90, 50], look: [LX[1], 62, -30], fov: 40},
  cover: camV(1, 140, 42, 34, -24),
  p2m: {pos: [LX[2] + Math.sin(-14 * Math.PI / 180) * 118, 44, -4 + Math.cos(-14 * Math.PI / 180) * 118], look: [LX[2], 34, -4], fov: 40},
};
export const ORBITS = {
  hook: {c: [LX[1] - 6, 34, -4], r: [150, 128], h: [24, 4], a: [-60, -6], fov: 40},
  mid: {c: [LX[2], 34, -4], r: [140, 118], h: [26, 10], a: [40, -14], fov: 40},
  fin: {c: [LX[1] - 6, 34, -4], r: [128, 150], h: [4, 24], a: [-6, -60], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 280; scene.fog.far = 640; }
  const Kt = makeKit(scene, {grass: '#93b768', grass2: '#7ea55a', rock: '#a39684', rock2: '#8c8273', conc: '#eceae4', conc2: '#c9c6be', steel: '#8f99a5',
    tub: '#5d7a99', hull: '#2f557f', hullR: '#b8483a', deck: '#e9e3d6', cabin: '#f6f3ec', glassD: '#33404f', cont1: '#d9643f', cont2: '#3f8f6a', cont3: '#e0b13a',
    cw: '#4a4f58', cwO: '#d0743a', rail: '#3a3f4c', roofR: '#c85a44', bldW: '#e8dcc6', tunnel: '#2a2a30', funnel: '#c94a3a'});
  const {add, box, cyl, fir, cloud, M} = Kt;
  const VF = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const WM = M('water', {water: 1, opacity: 0.9, smooth: true});
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -230; c.right = 230; c.top = 140; c.bottom = -140; c.near = 1; c.far = 900; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.12; }
  const base = new THREE.Vector3(0, -2, -2), dir = new THREE.Vector3(), tgt = new THREE.Vector3(0, 30, -6);
  scene.onBeforeRender = (r_, s_, cm) => {
    if (cm && cm.isPerspectiveCamera) { sky.position.set(cm.position.x, 0, cm.position.z); sky.updateMatrixWorld(true); }
    if (!sun) return;
    if (!(sun.userData.set && sun.position.equals(sun.userData.set))) sun.userData.dir = dir.copy(sun.position).sub(base).normalize().clone();
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    sun.position.copy(tgt).addScaledVector(sun.userData.dir, 400); sun.updateMatrixWorld();
    sun.userData.set = sun.position.clone();
  };
  const col = new THREE.Color(), col2 = new THREE.Color();

  // ── земля
  {
    const xs = []; for (let x = -380; x <= 380 + 1e-6; x += Math.abs(x) < 220 ? 1 : 5) xs.push(x);
    const zs = []; for (let z = 240; z >= -200 - 1e-6; z -= z < 40 && z > -80 ? 1 : 3) zs.push(z);
    const P = [], Cc = [], I = [];
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = G(x, z); P.push(x, y, z);
      const ny = G(x, z - 1) - y, nx = G(x + 1, z) - y, steep = Math.hypot(nx, ny);
      if (y < 0.6) col.set('#b5a184'); else if (steep > 1.1) col.set(['#9b7f66', '#8a7560', '#a68a6c', '#7f6e5e'][Math.floor(y / 14 + 0.8 * vnoise(x * 0.05, 9, z * 0.05)) & 3]); else if (y > 60) col.set('#6f9450'); else col.set('#93b768');
      col.lerp(col2.set(steep > 1.1 ? '#6f7a5a' : '#7ea55a'), 0.35 * sm(vnoise(x * 0.09, 7, z * 0.09) * 1.6 - 0.4));
      const s = 1 + (hash3(i, j, 5) - 0.5) * 0.06; Cc.push(col.r * s, col.g * s, col.b * s);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, VF); m.receiveShadow = true; scene.add(m);
  }
  const plane = (x0, x1, z0, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, WM); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.renderOrder = 6; m.receiveShadow = true; scene.add(m); return m; };

  // ── вода: водохранилища и реки
  for (let k = 1; k <= 5; k++) {
    plane(XS[k] - 32, XS[k] + 32, -LAKE[k] - 12, -10.3, HS[k]);
    const [rx, rw] = RIV[k];
    plane(rx - rw - 3, rx + rw + 3, k === 4 ? 40 : 5.9, 230, LOW);
  }

  // ── плотины: блоки с прорезями под ванны
  const gatesUp = {};
  for (let k = 1; k <= 5; k++) {
    const H = HS[k], x0 = XS[k] - 40, x1 = XS[k] + 40, top = H + 2;
    const slots = (CH[k] || []).map((c) => [c - 3.6, c + 3.6]).sort((a, b) => a[0] - b[0]);
    let cx = x0;
    for (const [a, b] of [...slots, [x1, x1]]) { if (a - cx > 0.1) box(a - cx, top + 3, 6, 'conc', (a + cx) / 2, (top - 3) / 2, -13, {r: 0.1}); cx = b; }
    for (const [a, b] of slots) {
      box(b - a, H - 2 + 3, 6, 'conc', (a + b) / 2, (H - 2 - 3) / 2, -13, {r: 0.05});
      const g = box(b - a - 0.2, 3.6, 0.5, 'steel', (a + b) / 2, H - 2, -10.15, {r: 0.05}); g.geometry.translate(0, 1.8, 0);
      gatesUp[(a + b) / 2] = g;
    }
    // парапет и опоры на гребне
    for (let x = x0 + 3; x < x1 - 2; x += 8) { if (slots.some(([a, b]) => x > a - 1.5 && x < b + 1.5)) continue; box(1.2, 1.0, 1.2, 'conc2', x, top + 0.5, -10.4, {r: 0.1}); }
  }

  // ── корабль
  const hullShape = new THREE.Shape(); hullShape.moveTo(-2.1, -5.6); hullShape.lineTo(2.1, -5.6); hullShape.lineTo(2.1, 3.2); hullShape.quadraticCurveTo(2.0, 5.2, 0, 6.0); hullShape.quadraticCurveTo(-2.0, 5.2, -2.1, 3.2); hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {depth: 1.7, bevelEnabled: false}); hullGeo.rotateX(-Math.PI / 2);
  const hullGeoR = new THREE.ExtrudeGeometry(hullShape, {depth: 0.5, bevelEnabled: false}); hullGeoR.rotateX(-Math.PI / 2); hullGeoR.scale(1.04, 1, 1.03);
  const ship = (seed) => {
    const g = new THREE.Group(); scene.add(g);
    add(hullGeoR, 'hullR', 0, 0.55, 0, {parent: g});
    add(hullGeo, 'hull', 0, 0, 0, {parent: g});
    box(3.9, 0.2, 8.8, 'deck', 0, 1.82, 0.8, {parent: g, r: 0.03});
    box(3.4, 2.6, 2.6, 'cabin', 0, 3.25, 4.0, {parent: g, r: 0.1});
    box(3.0, 1.0, 2.2, 'cabin', 0, 5.05, 4.2, {parent: g, r: 0.1});
    box(3.1, 0.4, 0.2, 'glassD', 0, 5.05, 3.05, {parent: g, r: 0.03, cast: false});
    cyl(0.45, 0.5, 1.6, 'funnel', 0, 6.35, 4.8, {parent: g, seg: 10});
    const cs = ['cont1', 'cont2', 'cont3', 'cont2', 'cont1'], r = rnd(seed);
    for (let i = 0; i < 2; i++) for (let s = 0; s < 2; s++) box(1.6, 1.3, 2.4, cs[(i + s + Math.floor(r() * 3)) % 5], s ? 0.85 : -0.85, 2.58, -2.0 + i * 2.5, {parent: g, r: 0.05});
    box(1.6, 1.3, 2.4, 'cont3', 0.85, 3.9, 0.5, {parent: g, r: 0.05});
    return g;
  };

  // ── ванна (общая)
  const tub = (wh = 3.2) => {
    const g = new THREE.Group(); scene.add(g);
    box(CW, 0.4, CL, 'tub', 0, 0.2, 0, {parent: g, r: 0.05});
    box(0.35, wh, CL, 'tub', -CW / 2 + 0.175, wh / 2, 0, {parent: g, r: 0.05}); box(0.35, wh, CL, 'tub', CW / 2 - 0.175, wh / 2, 0, {parent: g, r: 0.05});
    const gf = box(CW - 0.8, wh - 0.4, 0.35, 'steel', 0, 0.4, CL / 2 - 0.2, {parent: g, r: 0.04}); gf.geometry.translate(0, (wh - 0.4) / 2, 0);
    const gb = box(CW - 0.8, wh - 0.4, 0.35, 'steel', 0, 0.4, -CL / 2 + 0.2, {parent: g, r: 0.04}); gb.geometry.translate(0, (wh - 0.4) / 2, 0);
    const wg = new THREE.PlaneGeometry(CW - 0.75, CL - 0.9); wg.rotateX(-Math.PI / 2);
    const w = new THREE.Mesh(wg, WM); w.position.y = 1.8; w.renderOrder = 6; g.add(w);
    // ребра жёсткости снаружи
    for (const zz of [-4.8, -1.6, 1.6, 4.8]) for (const s of [-1, 1]) box(0.3, wh, 0.5, 'steel', s * (CW / 2 + 0.15), wh / 2, zz, {parent: g, r: 0.04});
    return {g, gf, gb};
  };
  const gate = (gt, open) => { const o = sm(open); gt.scale.y = Math.max(0.04, 1 - o); };
  const lowGate = {};

  // ── вертикальные подъёмники
  const lifts = [];
  for (const k of [1, 2, 3, 5]) {
    const H = HS[k], TH = H + 7;
    CH[k].forEach((cx, j) => {
      const tw = [];
      for (const s of [-1, 1]) {
        const tx = cx + s * 5.3;
        tw.push(box(2.6, TH + 2.2, 14.8, 'conc', tx, (TH - 2.2) / 2, CZ, {r: 0.15}));
        box(1.2, TH - 12, 0.3, 'glassD', tx, TH / 2 - 2, CZ + 7.45, {r: 0.05, cast: false});
        box(0.5, TH - 4, 0.8, 'rail', cx + s * 6.8, TH / 2 - 1, CZ + 3.5, {r: 0.05});
        if (k === 2 || k === 3) box(0.5, TH - 3, 0.9, 'rail', cx + s * 3.85, TH / 2 - 1, CZ, {r: 0.05});
      }
      box(13.4, 2.4, 15.6, 'roofR', cx, TH + 1.2, CZ, {r: 0.12});
      box(12.6, 1.6, 14.6, 'cabin', cx, TH - 0.6 + 0.05, CZ, {r: 0.08});
      // нижние ворота у реки
      const lg = box(CW - 0.6, 3.2, 0.5, 'steel', cx, -2.2, 5.65, {r: 0.04}); lg.geometry.translate(0, 1.6, 0); lg.position.y = -2.2;
      lowGate[cx] = lg;
      const T = tub(), cws = [];
      for (const s of [-1, 1]) cws.push(box(1.5, 8, 3.4, 'cwO', cx + s * 7.7, 0, CZ + 3.5, {r: 0.08}));
      let pin = null;
      if (k === 2 || k === 3) { pin = []; for (const s of [-1, 1]) { const p = cyl(1.2, 1.2, 0.5, 'cw', s * 3.65, 2.2, 0, {parent: T.g, rot: [0, 0, Math.PI / 2], seg: 12}); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; box(0.45, 0.42, 0.42, 'cw', 0, Math.cos(a) * 1.3, Math.sin(a) * 1.3, {parent: p, rot: [a, 0, 0]}); } pin.push(p); } }
      lifts.push({k, j, cx, H, TH, T, cws, pin, ship: j === 0 ? ship(30 + k) : null});
    });
  }

  // ── Красноярск: наклонный судоподъёмник
  const K4 = (() => {
    const cx = LX[4], sh = new THREE.Shape(), pts = [];
    for (let z = 110; z >= -70; z -= 2) pts.push([z, rampY(z)]);
    sh.moveTo(-110, -6); pts.forEach(([z, y]) => sh.lineTo(-z, y)); sh.lineTo(70, -6); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, {depth: 11, bevelEnabled: false}); rg.rotateY(Math.PI / 2); rg.translate(cx - 5.5, 0, 0);
    // rotateY(+90°): x' = z_loc, z' = -x_loc → world z = z ✓, x = 0..11
    add(rg, 'conc2', 0, 0, 0, {});
    for (const s of [-1, 1]) { const rp = []; for (let z = 108; z >= -68; z -= 2) rp.push([cx + s * 3.6, rampY(z) + 0.25, z]); Kt.tube(rp, 0.28, 'rail', {n: 160, rs: 6, tension: 0}); }
    const T = tub(), legs = [], wheels = [];
    for (const dz of [-5.5, 5.5]) for (const s of [-1, 1]) {
      const l = box(0.9, 1, 0.9, 'cw', s * 3.6, 0, dz, {parent: T.g, r: 0.05}); l.geometry.translate(0, -0.5, 0); legs.push(l);
      const w = cyl(0.9, 0.9, 0.7, 'cw', s * 3.6, 0, dz, {parent: T.g, rot: [0, 0, Math.PI / 2], seg: 12}); wheels.push(w);
    }
    return {cx, T, legs, wheels, ship: ship(44)};
  })();

  // ── Гоупитань: дом в 40 этажей для сравнения и тоннель в горе
  const bld = new THREE.Group(); bld.position.set(BLD[0], G(BLD[0], BLD[1]) - 0.2, BLD[1]); scene.add(bld);
  {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 512; const c = cv.getContext('2d');
    c.fillStyle = '#e8dcc6'; c.fillRect(0, 0, 64, 512); c.fillStyle = '#8ea7bd';
    for (let r = 0; r < 40; r++) for (let i = 0; i < 4; i++) c.fillRect(5 + i * 15, 4 + r * 12.8, 9, 7);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({map: tx, roughness: 0.9});
    const g = new THREE.BoxGeometry(9, 63.5, 9); g.translate(0, 63.5 / 2, 0);
    const b = new THREE.Mesh(g, [mat, mat, M('roofR'), M('roofR'), mat, mat]); b.castShadow = b.receiveShadow = true; bld.add(b);
    box(9.6, 1.2, 9.6, 'conc2', 0, 64.1, 0, {parent: bld, r: 0.1});
  }
  {
    const z = -LAKE[1] - 1, y = HS[1], cx = LX[1];
    box(11, 10, 6, 'conc', cx, y + 3, z - 1.5, {r: 0.2});
    box(7, 6.5, 6.4, 'tunnel', cx, y + 1.6, z - 1.5, {r: 0.05, cast: false});
  }

  // ── ели на горах и внизу
  { const r = rnd(21); let n = 0;
    for (let i = 0; i < 900 && n < 150; i++) {
      const x = lerp(-300, 300, r()), z = lerp(-150, 120, r()), y = G(x, z);
      const [k, nn] = notchK(x);
      if (z > -26 && z < 8) continue;
      if (z > 0 && Math.min(...Object.values(RIV).map(([rx, rw]) => Math.abs(x - rx) - rw)) < 6) continue;
      if (nn > 0.05 && z < -8) continue;
      if (Math.abs(x - BLD[0]) < 10 && Math.abs(z - BLD[1]) < 10) continue;
      if (Math.abs(x - LX[4]) < 12 && z > -70 && z < 115) continue;
      if (G(x + 2, z) - y > 1.6 || G(x, z - 2) - y > 1.6) continue;
      fir(x, y - 0.3, z, 1.6 + r() * 1.4); n++;
    } }

  const clouds = [cloud(sky, -200, 150, -330, 6.0, 61), cloud(sky, 30, 165, -350, 6.5, 62), cloud(sky, 240, 150, -310, 6.0, 64)];
  const cM = new THREE.MeshBasicMaterial({color: '#f8f2e6', fog: false});
  clouds.forEach((g) => g.traverse((m) => { if (m.isMesh) m.material = cM; }));

  // q: t — сек; s1..s5 0..1 — ход подъёма (0–0.22 судно входит, 0.28–0.72 ванна идёт, 0.78–1 судно выходит); bld 0..1 — дом растёт
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    for (const L of lifts) {
      const s = q['s' + L.k] ?? 0, up = sm((s - 0.28) / 0.44);
      const lift = L.j === 0 ? up : 1 - up; // вторая ванна Стрепи едет навстречу
      const top = L.H + 0.1 - 1.8, bot = LOW - 1.8, yb = lerp(bot, top, lift);
      L.T.g.position.set(L.cx, yb, CZ);
      const inn = L.j === 0 ? 1 - sm((s - 0.2) / 0.06) : 0, out = L.j === 0 ? sm((s - 0.74) / 0.05) : 0;
      gate(L.T.gf, inn); gate(lowGate[L.cx], inn); gate(L.T.gb, out); gate(gatesUp[L.cx], out);
      const cwY = L.TH - 6 - (L.TH - 11) * lift;
      L.cws.forEach((c) => { c.position.y = cwY; });
      if (L.pin) L.pin.forEach((p) => { p.rotation.x = -yb * 0.8; });
      if (L.ship) {
        const zin = lerp(40, CZ + 0.5, sm(s / 0.2)), zout = lerp(CZ + 0.5, L.k === 1 ? -44 : -60, sm((s - 0.78) / 0.22));
        const z = s < 0.5 ? zin : zout, wy = z < -10.4 ? L.H : z > 5.9 ? LOW : yb + 1.8;
        L.ship.position.set(L.cx, wy - 0.75, z);
      }
    }
    { // Красноярск
      const s = q.s4 ?? 0, z0 = 84, z1 = -50.1, zc = lerp(z0, z1, sm((s - 0.25) / 0.6));
      const fy = Math.max(LOW + 0.15 - 1.8, Math.max(rampY(zc - 7), rampY(zc + 7)) + 2.2);
      K4.T.g.position.set(K4.cx, fy, zc);
      let i = 0; for (const dz of [-5.5, 5.5]) for (const sd of [-1, 1]) { const ry = rampY(zc + dz) + 0.25 + 0.9; const h = Math.max(0.05, fy - ry); K4.legs[i].scale.y = h; K4.wheels[i].position.y = -h; K4.wheels[i].rotation.x = -zc * 1.1; i++; }
      gate(K4.T.gf, 1 - sm((s - 0.2) / 0.05)); gate(K4.T.gb, sm((s - 0.86) / 0.04));
      let z, y;
      if (s < 0.22) { z = lerp(130, z0 + 0.5, sm(s / 0.22)); y = z > z0 + 7.4 ? LOW : fy + 1.8; }
      else if (s < 0.88) { z = zc + 0.5; y = fy + 1.8; }
      else { z = lerp(z1 + 0.5, -95, sm((s - 0.88) / 0.12)); y = z < z1 - 7.4 ? RH : fy + 1.8; }
      K4.ship.position.set(K4.cx, y - 0.75, z);
    }
    { const b = sm(q.bld ?? 1); bld.visible = b > 0.005; bld.scale.set(1, Math.max(0.005, b), 1); }
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
