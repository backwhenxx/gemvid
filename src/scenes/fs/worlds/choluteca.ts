// @ts-nocheck
// Мир «Мост Чолутека, 1998» (20.12): широкая долина (1 ед. = 10 м), река течёт вдоль z к срезу z = 0,
// мост 484 м вдоль x (x −24,2…24,2) стоит у самого среза (ось z = −1,2), на срезе видны сваи под опорами и насыпи дорог.
// Старое русло ox(z) под мостом; новое русло nx(z) отходит вверх по течению и выходит к срезу за правым концом моста.
// q: L — паводок (0..1), mud — вода мутная, nf — новое русло прорезается (0..1, «пробка» из поля опускается),
// os — старое русло заносит песком, dry — вода уходит из старого русла, rain — дождь, storm — тучи,
// wash — насыпи дорог смывает, logs — по воде плывут стволы, tape — рулетка длины моста.
// Каркас — vajont.ts (сетки, срез, вода с передней гранью, ORBITS).
import * as THREE from 'three';
import {makeKit, house, rnd, sm, lerp, hash3, vnoise, hills} from '../kit';

const BX = 24.2, BZ = -1.2, DECK = 2.4, BOT = -8;
export const NEAR = 1;
const ox = (z) => -4 + 2.5 * Math.sin(z * 0.06);
const gN = (z) => Math.exp(-(((z + 2) / 26) ** 2));
const nx = (z) => lerp(ox(z), 36 + 2 * Math.sin(z * 0.1), gN(z));
const dOld = (x, z) => 1.6 * sm((5.5 - Math.abs(x - ox(z))) / 2.2);
const dNew = (x, z) => 1.8 * sm((5.5 - Math.abs(x - nx(z))) / 2.2);
const base = (x, z) => 17 * sm((Math.abs(x) - 50) / 24) + 3 * vnoise(x * 0.08, 1, z * 0.08) * sm((Math.abs(x) - 52) / 10) + 9 * sm((-z - 72) / 30) + 0.12 * (vnoise(x * 0.2, 4, z * 0.2) - 0.5);
export function S(x, z) { return base(x, z) - Math.max(dOld(x, z), dNew(x, z)); }
const kFill = (x, z) => sm((Math.abs(x - ox(z)) - 5.5) / 2.5);    // вне старого русла
const kSand = (x, z) => sm((Math.abs(x - nx(z)) - 5.5) / 2.5);    // вне нового русла
const PIERS = [1, 2, 3, 4, 5, 6, 7].map((k) => -BX + (k * 2 * BX) / 8);

export const T = {
  bridge: [-10, DECK + 0.1, -0.5], piles: [-6.05, -4, 0.07], river: [ox(-8), -0.5, -8], road: [40, DECK + 0.05, -0.6],
  gap: [30, 0.6, -0.8], newriver: [nx(-6), -0.5, -6], sand: [-4.5, -0.85, -3], valley: [-22, 0.9, -24], fill: [44, 1.2, 0.05],
};
export const CAMS = {
  wide: {pos: [2, 22, 64], look: [4, 0, -20], fov: 40},
  bridge: {pos: [-8, 7, 30], look: [-3, 1.5, -3], fov: 40},
  piles: {pos: [-5, -0.5, 22], look: [-5, -2.6, 0], fov: 40},
  storm: {pos: [10, 12, 44], look: [2, 2, -14], fov: 40},
  rain: {pos: [-6, 9, 36], look: [0, 1.5, -10], fov: 40},
  flood: {pos: [-16, 8, 30], look: [-2, 1, -10], fov: 40},
  midEnd: {pos: [32 * Math.sin((-25 * Math.PI) / 180), 10, -6 + 32 * Math.cos((25 * Math.PI) / 180)], look: [0, 1, -6], fov: 42},
  logs: {pos: [6, 5, 24], look: [-2, 0.8, -10], fov: 40},
  road: {pos: [30, 9, 26], look: [34, 1.2, -3], fov: 40},
  stood: {pos: [8, 8, 34], look: [0, 2, -4], fov: 40},
  top: {pos: [10, 62, 34], look: [10, 0, -22], fov: 40},
  top2: {pos: [14, 52, 40], look: [14, 0, -18], fov: 40},
  newr: {pos: [26, 18, 40], look: [22, 0, -10], fov: 40},
  dry: {pos: [-3, 4.5, 20], look: [-4, 0, -6], fov: 40},
  dry2: {pos: [8, 7, 28], look: [6, 0.5, -6], fov: 40},
  end: {pos: [4, 20, 58], look: [6, 0, -14], fov: 40},
  cover: {pos: [-10, 14, 40], look: [6, 0.5, -8], fov: 40},
};
export const ORBITS = {
  hook: {c: [4, 1, -6], r: [42, 32], h: [15, 9], a: [-60, 15], fov: 42},
  mid: {c: [0, 1, -6], r: [40, 32], h: [14, 9], a: [45, -25], fov: 42},
  fin: {c: [4, 1, -6], r: [32, 42], h: [9, 15], a: [15, -60], fov: 42},
};

const C3 = (h) => new THREE.Color(h);
export function build(scene, sky) {
  const Kt = makeKit(scene, {concrete: '#e4ded2', stone: '#c9c1b2', leafDark: '#2f7a52', leaf: '#5fa058', earth: '#b38d63', stormC: '#7f8792', logW: '#7a5a3e', sand: '#ead7a4'});
  const {add, box, cyl, blob, cloud, M} = Kt;
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const tmp = new THREE.Color();
  const cF = ['#9cc463', '#b7c86a', '#7fb35a', '#c9c27a'].map(C3), cForest = C3('#3f8656'), cForest2 = C3('#5c9a55'), cBank = C3('#d9c48f'), cBed = C3('#b9a77e');
  const topCol = (x, y, z) => {
    const n = vnoise(x * 0.3, y * 0.3, z * 0.3) - 0.5, d = Math.max(dOld(x, z), dNew(x, z));
    if (d > 0.05) return tmp.copy(cBank).lerp(cBed, sm(d / 1.4));
    if (y > 1.2) return tmp.copy(cForest).lerp(cForest2, 0.3 + n);
    const f = cF[Math.floor(hash3(Math.floor(x / 5.5), Math.floor(z / 4.5), 7) * 4)];
    return tmp.copy(f).lerp(cForest2, sm((y - 0.4) / 0.8) + 0.15 * n);
  };
  const meshFrom = (P, Cl, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
  const grid = (X0, X1, Z0, Z1, st, fy, fc) => {
    const nx_ = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), V = [], Cv = [], P = [], Cl = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx_; i++) { const x = X0 + i * st, z = Z1 - j * st, y = fy(x, z); V.push([x, y, z]); const c = fc(x, y, z); Cv.push([c.r, c.g, c.b]); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx_; i++) { const a = j * (nx_ + 1) + i, b = a + 1, c = a + nx_ + 1, d = c + 1; for (const v of [a, b, c, b, d, c]) { P.push(...V[v]); Cl.push(...Cv[v]); } }
    return meshFrom(P, Cl, VM);
  };
  // срез: почва, речной песок, галька, скала
  const cSoil = C3('#7a5a44'), cSandL = C3('#dcc08a'), cGrav = C3('#b29e80'), cRock = C3('#8d8996');
  const layerCol = (y, top) => (top - y < 0.25 ? cSoil : y > -3 ? cSandL : y > -5.2 ? cGrav : cRock);
  const face = (X0, X1, st, top) => {
    const P = [], Cl = [];
    for (let x = X0; x < X1 - 1e-6; x += st) {
      const xs = [x, x + st], H = xs.map(top), ys = [];
      for (let y = BOT; y < Math.max(...H); y += 0.2) ys.push(y);
      const cuts = [-5.2, -3]; // ровные границы слоёв
      const rows = [...new Set([...ys, ...cuts])].sort((a, b) => a - b);
      for (let j = 0; j < rows.length; j++) {
        const y0 = rows[j], y1 = j + 1 < rows.length ? rows[j + 1] : Infinity;
        const a0 = Math.min(y0, H[0]), b0 = Math.min(y1, H[0]), a1 = Math.min(y0, H[1]), b1 = Math.min(y1, H[1]);
        if (b0 - a0 < 1e-5 && b1 - a1 < 1e-5) continue;
        const ym = (Math.min(y1, Math.max(...H)) + y0) / 2, c0 = layerCol(ym, H[0]), c1 = layerCol(ym, H[1]);
        for (const [k, y] of [[0, a0], [1, a1], [1, b1], [0, a0], [1, b1], [0, b0]]) { P.push(xs[k], y, 0); const c = k ? c1 : c0; Cl.push(c.r, c.g, c.b); }
      }
    }
    const m = meshFrom(P, Cl, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1}));
    return m;
  };

  // ── земля, срез, дальние холмы
  { const m = grid(-70, 70, -95, 0, 0.5, S, topCol); m.receiveShadow = true; m.castShadow = true; scene.add(m); }
  { const m = face(-70, 70, 0.25, (x) => S(x, 0)); m.receiveShadow = true; scene.add(m); }
  hills(Kt, 'hillMid', -94, -150, (x, z) => 14 + 12 * sm((-z - 94) / 30) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 3 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(Kt, 'hillFar', -145, -230, (x, z) => 24 + 26 * sm((-z - 145) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 4 * vnoise(x * 0.05, 3, z * 0.05), 6);

  // ── «пробка» нового русла (поле над ним, опускается по nf) и песок в старом русле (поднимается по os): сетки + грань на срезе
  const NZ0 = -62;
  const mkDyn = (xc, half, col) => {
    const st = 0.5, nX = Math.round((2 * half) / st), nZ = Math.round(-NZ0 / st);
    const g = new THREE.BufferGeometry(), I = [], P = new Float32Array((nX + 1) * (nZ + 1) * 3), Cl = [];
    for (let j = 0; j <= nZ; j++) for (let i = 0; i <= nX; i++) { const z = -j * st, x = xc(z) - half + i * st; P.set([x, 0, z], (j * (nX + 1) + i) * 3); const c = col(x, z); Cl.push(c.r, c.g, c.b); }
    for (let j = 0; j < nZ; j++) for (let i = 0; i < nX; i++) { const a = j * (nX + 1) + i, b = a + 1, c = a + nX + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nX * 18), 3));
    const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({color: '#dcc08a', roughness: 1, side: THREE.DoubleSide})); scene.add(fm);
    return {m, g, fm, fg, nX, nZ, st, half, xc};
  };
  const FILL = mkDyn(nx, 8, (x, z) => tmp.copy(cF[Math.floor(hash3(Math.floor(x / 5.5), Math.floor(z / 4.5), 7) * 4)]));
  FILL.fm.material.color.set('#c9a874');
  const SAND = mkDyn(ox, 7.5, (x, z) => tmp.copy(C3('#ecdcab')).lerp(C3('#d8c38e'), vnoise(x * 0.4, 2, z * 0.4)));
  const updDyn = (D, fy) => {
    const p = D.g.attributes.position;
    for (let j = 0; j <= D.nZ; j++) for (let i = 0; i <= D.nX; i++) { const k = j * (D.nX + 1) + i, x = p.getX(k), z = p.getZ(k); p.setY(k, fy(x, z)); }
    p.needsUpdate = true; D.g.computeVertexNormals();
    const fp = D.fg.attributes.position;
    for (let i = 0; i < D.nX; i++) {
      const x0 = D.xc(0) - D.half + i * D.st, x1 = x0 + D.st, t0 = fy(x0, 0), t1 = fy(x1, 0), b0 = Math.min(t0, S(x0, 0)), b1 = Math.min(t1, S(x1, 0));
      [[x0, b0], [x1, b1], [x1, t1], [x0, b0], [x1, t1], [x0, t0]].forEach(([x, y], k) => fp.setXYZ(i * 6 + k, x, y, 0.02));
    }
    fp.needsUpdate = true; D.fg.computeVertexNormals(); D.fg.computeBoundingSphere();
  };
  let fillY = (x, z) => S(x, z), sandY = (x, z) => S(x, z);

  // ── мост: балка-коробка, парапеты, фонари, опоры, устои; сваи на срезе
  {
    box(2 * BX, 0.34, 1.4, 'concrete', 0, DECK - 0.17, BZ, {r: 0.04});
    add(new THREE.BoxGeometry(2 * BX - 0.1, 0.04, 1.22), 'asphalt', 0, DECK + 0.02, BZ, {cast: false});
    for (const dz of [-0.66, 0.66]) box(2 * BX, 0.14, 0.08, 'stone', 0, DECK + 0.07, BZ + dz, {r: 0.02});
    const lampM = M('lamp', {emissive: 1, win: 1, ei: 0.7});
    for (let k = 0; k <= 8; k++) { const x = -BX + 1 + (k * (2 * BX - 2)) / 8; cyl(0.03, 0.03, 0.7, 'metal', x, DECK + 0.35, BZ - 0.66, {seg: 5}); add(new THREE.BoxGeometry(0.18, 0.05, 0.1), 'lamp', x + 0.08, DECK + 0.71, BZ - 0.66, {material: lampM, cast: false}); }
    for (const x of PIERS) { const y0 = Math.min(S(x, BZ - 0.6), S(x, BZ + 0.6)) - 0.6, h = DECK - 0.34 - y0; box(0.42, h, 1.0, 'concrete', x, y0 + h / 2, BZ, {r: 0.04}); box(0.7, 0.18, 1.3, 'concrete', x, DECK - 0.43, BZ, {r: 0.03}); }
    for (const s of [-1, 1]) { const x = s * (BX - 0.45), y0 = -0.6, h = DECK - 0.34 - y0; box(0.9, h, 1.6, 'concrete', x, y0 + h / 2, BZ, {r: 0.04}); }
    // сваи на срезе (под каждой опорой и устоем) — до скалы
    const pileM = new THREE.MeshStandardMaterial({color: '#eeeae2', roughness: 1});
    const pl = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pileM); m.position.set(x, y, 0.06); m.renderOrder = 4; scene.add(m); };
    for (const x of [...PIERS, -(BX - 0.45), BX - 0.45]) { const top = S(x, 0) - 0.15, bot = -6.2; pl(0.8, 0.28, x, top - 0.14); for (const dx of [-0.26, 0, 0.26]) pl(0.16, top - 0.28 - bot, x + dx, (top - 0.28 + bot) / 2); }
  }

  // ── насыпи дорог: куски-трапеции (смываются по wash), асфальт, разметка-бордюры
  const SEG = [];
  {
    const st = 1.4, z0 = -0.02, z1 = -2.44, zt0 = -0.5, zt1 = -1.9;
    const prism = (len) => {
      const P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
      const A = [0, 0, z0], B = [len, 0, z0], C = [len, DECK, zt0], D = [0, DECK, zt0], E = [0, 0, z1], F = [len, 0, z1], G = [len, DECK, zt1], H = [0, DECK, zt1];
            q(A, B, C, D); q(F, E, H, G); q(D, C, G, H); q(E, A, D, H); q(B, F, G, C);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
    };
    const gP = prism(st + 0.02);
    for (const s of [-1, 1]) for (let x = BX + 0.3; x < 60; x += st) {
      const g = new THREE.Group(); g.position.set(s > 0 ? x : -x - st, 0, 0); scene.add(g);
      add(gP, 'earth', 0, 0, 0, {parent: g});
      add(new THREE.BoxGeometry(st + 0.02, 0.05, 1.25), 'asphalt', st / 2, DECK + 0.025, BZ, {parent: g, cast: false});
      if (Math.floor(x / st) % 2) add(new THREE.BoxGeometry(st * 0.5, 0.012, 0.08), 'white', st / 2, DECK + 0.056, BZ, {parent: g, cast: false});
      const dd = x - BX, len = s > 0 ? 22 : 9;
      SEG.push({g, k: dd / len, on: dd < len, ph: hash3(x, s, 3)});
    }
  }

  // ── деревья (кроны-комья) и пальмы; деревни на террасах
  {
    const crownG = [0, 1, 2].map((k) => { const g = blob(0.42 + k * 0.08, 600 + k, 0.22, 1.3, 1, 1.1, 1); g.translate(0, 0.5, 0); return g; });
    const trunkG = new THREE.CylinderGeometry(0.05, 0.07, 0.45, 5).translate(0, 0.22, 0);
    const palmT = new THREE.CylinderGeometry(0.035, 0.06, 1.3, 5).translate(0, 0.65, 0);
    const frond = blob(0.5, 700, 0.15, 1.2, 1.5, 0.22, 0.45, 1); frond.translate(0.45, 0, 0);
    const r = rnd(91);
    for (let k = 0; k < 2400; k++) {
      const x = lerp(-68, 68, r()), z = lerp(-1, -90, r() ** 0.85), y = S(x, z);
      if (Math.abs(z - BZ) < 4 && Math.abs(x) < 62) continue;               // не на дороге и мосту
      const d = Math.max(dOld(x, z), dNew(x, z), dNew(x - 4, z), dNew(x + 4, z));
      if (d > 0.02) continue;                                                 // не в руслах
      if (y < 1 && r() < 0.86) continue;                                      // поля — редко
      if (Math.abs(x + 46) < 6 && z > -30 && z < -12) continue;               // деревня
      const s = 1.1 + 0.5 * r(), palm = y < 2.5 && r() < 0.35;
      const g = new THREE.Group(); g.position.set(x, y - 0.05, z); g.scale.setScalar(s); g.rotation.y = r() * 6; scene.add(g);
      if (palm) { add(palmT, 'trunk', 0, 0, 0, {parent: g, rot: [0, 0, 0.08]}); for (let f = 0; f < 6; f++) add(frond, 'leaf', 0.1, 1.3, 0, {parent: g, rot: [0, (f * Math.PI) / 3, -0.35]}); }
      else { add(trunkG, 'trunk', 0, 0, 0, {parent: g}); add(crownG[k % 3], k % 4 ? 'leafDark' : 'leaf', 0, 0, 0, {parent: g}); }
    }
    const rh = rnd(17);
    for (let k = 0; k < 14; k++) {
      const x = -50 + (k % 4) * 2.1 + (rh() - 0.5) * 0.6, z = -14 - Math.floor(k / 4) * 3.4 + (rh() - 0.5), y = S(x, z);
      const g = new THREE.Group(); g.position.set(x, y - 0.04, z); g.rotation.y = (rh() - 0.5) * 0.4; g.scale.setScalar(0.22 * (0.9 + 0.2 * rh())); scene.add(g);
      house(Kt, 0, -1.6, 1.6, {parent: g, w: 4.6, wall: k % 3 ? 'wall' : 'brick'});
    }
  }

  // ── вода: сетка с уровнем по руслам + грань на срезе
  const WM = M('water', {water: 1, opacity: 0.9, smooth: true, side: THREE.DoubleSide}), WF = M('water', {water: 1, opacity: 0.92, smooth: true, side: THREE.DoubleSide});
  const WX0 = -52, WX1 = 52, WNX = 104, WZ0 = -86, WNZ = 86;
  const wG = new THREE.BufferGeometry(); { const P = [], I = []; for (let j = 0; j <= WNZ; j++) for (let i = 0; i <= WNX; i++) P.push(lerp(WX0, WX1, i / WNX), 0, lerp(0, WZ0, j / WNZ));
    for (let j = 0; j < WNZ; j++) for (let i = 0; i < WNX; i++) { const p = j * (WNX + 1) + i; I.push(p, p + 1, p + WNX + 1, p + 1, p + WNX + 2, p + WNX + 1); }
    wG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wG.setIndex(I); }
  const water = new THREE.Mesh(wG, WM); water.renderOrder = 5; water.receiveShadow = true; scene.add(water);
  const FX = 208, fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(FX * 18), 3));
  const wface = new THREE.Mesh(fG, WF); wface.renderOrder = 6; scene.add(wface);
  const cClear = C3('#5aa6c8'), cMud = C3('#a98a5e');

  // ── стволы на воде
  const LOGS = []; { const r = rnd(5), lg = new THREE.CylinderGeometry(0.09, 0.11, 1.4, 6).rotateZ(Math.PI / 2);
    for (let k = 0; k < 16; k++) { const m = add(lg, 'logW', 0, 0, 0, {cast: false}); LOGS.push({m, x: lerp(-30, 30, r()), off: r() * 60, sp: 1.6 + r(), rot: r() * 3}); } }

  // ── дождь
  const RN = 1500, rainM = new THREE.MeshBasicMaterial({color: '#e6edf2', transparent: true, opacity: 0.35, depthWrite: false});
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 1.0, 0.03), rainM, RN); rain.renderOrder = 9; rain.frustumCulled = false; scene.add(rain);
  const RD = []; { const r = rnd(33); for (let k = 0; k < RN; k++) RD.push([lerp(-40, 40, r()), r() * 26, lerp(-46, 10, r())]); }
  const dm = new THREE.Object3D();

  // ── облака и тучи
  const clouds = [cloud(sky, -60, 40, -110, 4.5, 51), cloud(sky, -10, 44, -120, 5.0, 52), cloud(sky, 35, 38, -105, 4.0, 53), cloud(sky, 75, 42, -115, 4.6, 54)];
  const STORM = []; { const r = rnd(8); for (let k = 0; k < 9; k++) { const g = new THREE.Group(); g.position.set(lerp(-70, 70, k / 8) + (r() - 0.5) * 10, 26 + r() * 6, -40 - r() * 50); scene.add(g);
    for (let i = 0; i < 6; i++) add(blob((1.6 + r()) * 3, 80 + k * 7 + i, 0.14, 1.4, 1.3, 0.6, 0.9), 'stormC', (i - 2.5) * 5, (r() - 0.5) * 2, (r() - 0.5) * 4, {parent: g, cast: false, recv: false}); STORM.push(g); } }

  // ── рулетка длины моста (жёлтая, над полотном, лицом к камере)
  const tapeM = new THREE.MeshBasicMaterial({color: '#ffd23a'});
  const TP = new THREE.Group(); TP.position.set(-BX, DECK + 0.75, -0.35); scene.add(TP);
  { const bg = new THREE.PlaneGeometry(1, 0.16); bg.translate(0.5, 0, 0); const band = new THREE.Mesh(bg, tapeM); band.renderOrder = 8; TP.add(band); TP.userData.band = band;
    TP.userData.ticks = []; for (let x = 0; x <= 2 * BX + 1e-6; x += 5) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.1, x % 10 ? 0.4 : 0.7), tapeM); t.position.set(Math.min(x, 2 * BX - 0.05), 0, 0.01); t.renderOrder = 8; TP.add(t); TP.userData.ticks.push(t); }
    const e = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.9), tapeM); e.position.set(2 * BX, 0, 0.01); e.renderOrder = 8; TP.add(e); TP.userData.end = e; }

  // ── анимация
  const wp = wG.attributes.position, fp = fG.attributes.position;
  const animate = (q) => {
    const t = q.t ?? 0;
    if (scene.fog) { scene.fog.near = 80; scene.fog.far = 300; }
    clouds.forEach((g, k) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * k); });
    const L = sm(q.L ?? 0), nf = sm(q.nf ?? 0), os = sm(q.os ?? 0), dry = sm(q.dry ?? 0), wash = q.wash ?? 0;
    // пробка нового русла и песок старого
    const hF = lerp(0.12, -2.3, nf), hS = lerp(-2.1, -0.85, os);
    fillY = (x, z) => { const k = kFill(x, z) * sm((dNew(x, z) - 0.01) / 0.2); return lerp(S(x, z) - 0.35, Math.max(S(x, z), hF), k); };
    sandY = (x, z) => { const k = kSand(x, z) * sm((dOld(x, z) - 0.01) / 0.2); return lerp(S(x, z) - 0.35, Math.max(S(x, z), hS + 0.06 * (vnoise(x * 0.5, 1, z * 0.5) - 0.5)), k); };
    updDyn(FILL, fillY); updDyn(SAND, sandY);
    FILL.m.visible = FILL.fm.visible = nf < 0.999; SAND.m.visible = SAND.fm.visible = os > 0.001;
    FILL.m.material.color.setRGB(1, 1, 1).lerp(tmp.set('#d8b98a'), sm(nf * 3));
    // вода
    const lN = lerp(-0.5, 0.9, L), lO = lerp(lerp(-0.5, 0.9, L), -2.6, dry);
    const lev = (x, z) => lerp(lN, lO, kSand(x, z)) + 0.03 * Math.sin(t * 1.1 + x * 0.5 + z * 0.4) * (0.4 + L);
    for (let j = 0; j <= WNZ; j++) for (let i = 0; i <= WNX; i++) { const k = j * (WNX + 1) + i; wp.setY(k, lev(wp.getX(k), wp.getZ(k))); }
    wp.needsUpdate = true; wG.computeVertexNormals();
    const col = tmp.copy(cClear).lerp(cMud, sm(q.mud ?? 0)); WM.color.copy(col); WF.color.copy(col);
    const gnd = (x) => Math.max(S(x, 0), fillY(x, 0), sandY(x, 0));
    for (let i = 0; i < FX; i++) {
      const x0 = lerp(WX0, WX1, i / FX), x1 = lerp(WX0, WX1, (i + 1) / FX), h0 = lev(x0, 0), h1 = lev(x1, 0), b0 = Math.min(gnd(x0), h0), b1 = Math.min(gnd(x1), h1);
      [[x0, b0], [x1, b1], [x1, h1], [x0, b0], [x1, h1], [x0, h0]].forEach(([x, y], k) => fp.setXYZ(i * 6 + k, x, y, 0.035));
    }
    fp.needsUpdate = true; fG.computeVertexNormals(); fG.computeBoundingSphere();
    // насыпи
    SEG.forEach((s) => { const k = s.on ? sm((wash * 1.35 - s.k) / 0.3) : 0; s.g.position.y = -3.2 * k; s.g.rotation.z = (s.ph - 0.5) * 0.25 * k; s.g.visible = k < 0.97; });
    // стволы
    const lg = sm(q.logs ?? 0);
    LOGS.forEach((o) => { const z = -62 + ((t * o.sp * 2 + o.off) % 58), fade = sm((-3.5 - z) / 3) * sm((z + 60) / 4) * lg; o.m.visible = fade > 0.02; o.m.position.set(o.x + 0.6 * Math.sin(t * 0.5 + o.off), lev(o.x, z) + 0.02, z); o.m.rotation.y = o.rot + 0.2 * t; o.m.scale.setScalar(Math.max(0.01, fade)); });
    // дождь и тучи
    const rn = sm(q.rain ?? 0); rain.visible = rn > 0.01; rainM.opacity = 0.32 * rn;
    if (rain.visible) for (let k = 0; k < RN; k++) { const [x, y0, z] = RD[k]; dm.position.set(x - 0.15 * ((t * 16 + y0) % 26), 26 - ((t * 16 + 26 - y0) % 26), z); dm.rotation.set(0, 0, 0.12); dm.updateMatrix(); rain.setMatrixAt(k, dm.matrix); }
    rain.instanceMatrix.needsUpdate = true;
    const st = sm(q.storm ?? 0); STORM.forEach((g, k) => { g.visible = st > 0.01; g.scale.setScalar(Math.max(0.01, st)); g.position.x += 0; g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * 0.6; });
    // рулетка
    { const k = sm(q.tape ?? 0), len = 2 * BX * k; TP.visible = k > 0.01; TP.userData.band.scale.x = Math.max(0.001, len); TP.userData.ticks.forEach((m) => { m.visible = m.position.x <= len + 0.01; }); TP.userData.end.visible = k > 0.98; }
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
