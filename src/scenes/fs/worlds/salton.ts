// @ts-nocheck
// Мир «Солтон-Си, 1905–1907» (17.12): срез z=0. Слева река Колорадо на насыпи из своего ила (x≈−30, течёт вдоль z),
// справа впадина ниже уровня моря (пустыня, соляная корка). Из реки — канал с заслонкой (z=−36) и канава без заслонки (z=−26),
// которую размывает в прорыв. Во впадине — рельсы со станцией, соляной завод, посёлок, поля; озеро растёт.
// Железная дорога строит эстакаду над прорывом (x=−18), поезд сбрасывает камни. Каркас — peigneur.ts.
// q: can — канал прокопан; cfl — вода в канале; silt — канал забит илом; dit — канава прорыта; rv — паводок (река выше);
// br — размыв канавы (0..1); flow — вода идёт в прорыв; dry — русло ниже прорыва пересохло; L — озеро (0 нет … 1 полное);
// sl — линия уровня моря; fld — поля зелёные; tre — эстакада; tr — поезд по эстакаде (0..1); dump — сброс камней; rock — каменная дамба.
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

const RX = -30, ZC = -36, ZD = -26, TX = -18, ZE = -74;
const ridge = (x) => 6 * Math.exp(-(((x - RX) / 10) ** 2));
const basin0 = (x) => (x < -14 ? 0 : x < 6 ? -18 * sm((x + 14) / 20) : x < 30 ? -18 : x < 56 ? -18 * (1 - sm((x - 30) / 26)) : 0);
const basin = (x, z) => basin0(x) * (1 - sm((-z - 52) / 20));
const Sb = (x, z) => ridge(x) + basin(x, z) + 0.35 * (vnoise(x * 0.18, 2, z * 0.18) - 0.5) * (1 - 0.7 * Math.exp(-(((x - RX) / 6) ** 2)));
const riverBed = (x, z) => Math.min(Sb(x, z), 4.2 + 1.9 * sm((Math.abs(x - RX) - 2.3) / 1.7));
const bedLine = (x, zc) => Math.min(4.4, ridge(x) + basin(x, zc) - 1.0);
const LW = (L) => lerp(-19.6, -8.5, L);

export const T = {
  river: [RX, 5.3, -6], ridge: [RX - 6, 1.5, 0.05], silt: [RX + 1, 1.2, 0.05], basin: [18, -16, 0.05], sea: [44, 0, 0.05],
  canal: [-20, 1.5, ZC], gate: [-26.6, 6.5, ZC], ditch: [-21, 2.0, ZD], breach: [-22, 2.5, ZD], mud: [-19.5, 1.6, ZC],
  lake: [18, -7, -34], rails: [26.4, -6, -14], salt: [12, -16.5, -50], village: [42, -9, -28], fields: [44, -8, -52],
  trestle: [TX, 4.6, -22], flood: [RX, 6, -44], sea2: [-6, 0, 0.1], train: [TX, 6.5, -26], rocks: [TX, 1.5, ZD], dry: [RX, 4.3, -10],
};
export const CAMS = {
  wide: {pos: [10, 22, 28], look: [2, -6, -32], fov: 40},
  wide2: {pos: [24, 20, 22], look: [8, -9, -34], fov: 40},
  ridge: {pos: [-22, 6, 30], look: [-26, 1.5, -4], fov: 40},
  basin: {pos: [12, 4, 46], look: [14, -9, -6], fov: 40},
  canal0: {pos: [-2, 15, -10], look: [-18, 1, -40], fov: 40},
  shore: {pos: [58, 7, -10], look: [26, -7, -40], fov: 40},
  canal: {pos: [-6, 16, -6], look: [-22, 2, -32], fov: 40},
  ditch: {pos: [-10, 12, -12], look: [-22, 2.5, -30], fov: 40},
  flood: {pos: [-4, 15, -8], look: [-20, 1, -28], fov: 40},
  flood2: {pos: [2, 18, 2], look: [-16, -1, -27], fov: 40},
  rails: {pos: [36, 2, -4], look: [22, -14, -30], fov: 40},
  village: {pos: [32, 3, -6], look: [36, -11, -32], fov: 40},
  trestle0: {pos: [6, 12, -2], look: [-18, 2, -28], fov: 40},
  trestle: {pos: [-2, 10, -10], look: [-18, 3, -26], fov: 40},
  train: {pos: [-6, 8, -14], look: [-18, 3.5, -26], fov: 40},
  closed: {pos: [-4, 14, -6], look: [-20, 2, -28], fov: 40},
  lake: {pos: [38, 15, 8], look: [-2, -4, -32], fov: 40},
  lake2: {pos: [40, 18, 24], look: [14, -8, -34], fov: 40},
  end: {pos: [-43.85, 19.5, 0.05], look: [-22, 1.5, -26], fov: 42},
  ridge2: {pos: [-14, 7, 34], look: [-22, 0, -4], fov: 40},
  cover: {pos: [8, 20, 10], look: [-6, -2, -28], fov: 42},
};
export const ORBITS = {
  hook: {c: [-22, 1.5, -26], r: [34, 28], h: [18, 15], a: [-40, 50], fov: 42},
  mid: {c: [16, -10, -34], r: [46, 40], h: [24, 18], a: [60, -30], fov: 42},
  fin: {c: [-4, -4, -30], r: [44, 48], h: [20, 22], a: [70, 20], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {sand: '#ecd3a0', sand2: '#e2c28a', silt: '#a8835c', clay: '#c98e62', rock: '#8f7f78', crust: '#f1ebe0',
    mud: '#8a6a4a', rail: '#5d5a58', tie: '#7a5a40', salt: '#f6f3ee', loco: '#33363c', red: '#b5493a', yellow: '#e8b53a', bush: '#7d8a4a',
    palm: '#5f9a4e', steel: '#c9cdd2', hillMid: '#d8b98e', hillFar: '#b9a3a6'});
  const {add, box, cyl, blob, tree, cloud} = K;

  // ── срез: песок, ил (насыпь), глина, скала
  const bound = (k, x) => {
    const k0 = riverBed(x, 0), k1 = k0 - 0.7, k2 = Math.min(k1, -1.2 + 0.4 * Math.sin(x * 0.3)), k3 = Math.min(k2, -25 + 0.8 * Math.sin(x * 0.12 + 1));
    return [k0, k1, k2, k3, -34][k];
  };
  cutFace(K, ['sand', 'silt', 'clay', 'rock'], bound, -60, 60, [], 0, 0.3);

  // ── земля: сетка, канал/канава вырезаются по q
  const xs = [], zs = [];
  for (let x = -60; x <= 60 + 1e-6; x += x > -36 && x < -2 ? 0.5 : 1.0) xs.push(+x.toFixed(2));
  for (let z = 0; z >= ZE - 1e-6; z -= z < -16 && z > -44 ? 0.5 : 1.0) zs.push(+z.toFixed(2));
  const nx = xs.length, gP = new Float32Array(nx * zs.length * 3), gC = new Float32Array(gP.length), gI = [], XZ = [];
  for (let j = 0; j < zs.length; j++) for (let i = 0; i < nx; i++) {
    let x = xs[i], z = zs[j];
    if (j > 0 && i > 0 && i < nx - 1 && j < zs.length - 1) { x += (hash3(i, j, 1) - 0.5) * 0.12; z += (hash3(i, j, 2) - 0.5) * 0.12; }
    XZ.push([x, z]);
  }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; gI.push(a, c, b, b, c, d); }
  const gG = new THREE.BufferGeometry(); gG.setAttribute('position', new THREE.BufferAttribute(gP, 3)); gG.setAttribute('color', new THREE.BufferAttribute(gC, 3)); gG.setIndex(gI);
  const gM = new THREE.Mesh(gG, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); gM.receiveShadow = true; scene.add(gM);
  const cS = new THREE.Color('#ecd3a0'), cS2 = new THREE.Color('#dcbb84'), cWet = new THREE.Color('#a98a68'), cCr = new THREE.Color('#efe7d8'),
    cF1 = new THREE.Color('#7fb050'), cF2 = new THREE.Color('#a4c45e'), cGr = new THREE.Color('#b9b878'), tc = new THREE.Color();
  const chan = (x, z, zc, w, d, f) => {
    f *= 1 - sm((x - 6) / 4);
    if (f < 0.005 || x < RX + 1) return 9;
    const b = bedLine(x, zc) - (d - 1);
    return lerp(Sb(x, z), Math.min(Sb(x, z), b + 1.1 * Math.max(0, Math.abs(z - zc) - w)), f);
  };
  const ditchW = (br) => lerp(0.55, 4.2, br), ditchD = (br) => lerp(1.0, 2.2, br);
  const S = (x, z, st) => Math.min(riverBed(x, z), chan(x, z, ZC, 1.0, 1.3, st.can), chan(x, z, ZD, ditchW(st.br), ditchD(st.br), st.dit));
  let last = '';
  const setGround = (st) => {
    const key = [st.can, st.dit, st.br, st.fld].map((v) => v.toFixed(3)).join();
    if (key === last) return; last = key;
    XZ.forEach(([x, z], i) => {
      const y = S(x, z, st), b0 = Sb(x, z); gP[i * 3] = x; gP[i * 3 + 1] = y; gP[i * 3 + 2] = z;
      const fieldU = x > -8 && x < 14 && z < -40 && z > -62, fy = Math.floor((-z - 40) / 2.2) % 2 === 0;
      if (y < b0 - 0.25) tc.copy(cWet);
      else if (Math.abs(x - RX) < 7) tc.copy(cGr).lerp(cS, sm((Math.abs(x - RX) - 4) / 3));
      else if (fieldU && st.fld > 0.01) tc.copy(cS2).lerp(fy ? cF1 : cF2, st.fld);
      else if (basin(x, z) < -16.5) tc.copy(cCr).lerp(cS, 0.25 * hash3(Math.round(x), Math.round(z), 3));
      else tc.copy(cS).lerp(cS2, hash3(Math.round(x * 1.5), Math.round(z * 1.5), 5) * 0.7);
      tc.toArray(gC, i * 3);
    });
    gG.attributes.position.needsUpdate = true; gG.attributes.color.needsUpdate = true; gG.computeVertexNormals();
  };
  hills(K, 'hillMid', ZE + 0.5, -110, (x, z) => -0.4 + 7 * sm((-z + ZE) / 30) * (0.5 + 0.5 * Math.sin(x * 0.07 + 0.8)) + 1.2 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -108, -190, (x, z) => 4 + 18 * sm((-z - 108) / 60) * (0.5 + 0.5 * Math.sin(x * 0.04 + 2.1)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 5);

  // ── вода
  const wmat = (c, o = 0.86) => new THREE.MeshStandardMaterial({color: c, transparent: true, opacity: o, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide});
  const rUp = new THREE.Mesh(new THREE.PlaneGeometry(6.6, -ZE - Math.abs(ZD) + 2), wmat('#6a9fc0')); rUp.rotation.x = -Math.PI / 2; rUp.position.set(RX, 5.3, (ZE + ZD - 2) / 2); rUp.renderOrder = 6; scene.add(rUp);
  const rDn = new THREE.Mesh(new THREE.PlaneGeometry(6.6, Math.abs(ZD) + 2), wmat('#6a9fc0')); rDn.rotation.x = -Math.PI / 2; rDn.position.set(RX, 5.3, (ZD + 2) / 2); rDn.renderOrder = 6; scene.add(rDn);
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(74, -ZE), wmat('#3f92cc', 0.9)); lake.material.emissive = new THREE.Color('#1d5f93'); lake.material.emissiveIntensity = 0.35; lake.material.roughness = 0.6; lake.rotation.x = -Math.PI / 2; lake.position.set(21, 0, ZE / 2); lake.renderOrder = 6; scene.add(lake);
  // профиль воды на срезе (z=0.03): река и озеро
  const XS = []; for (let x = -60; x <= 60 + 1e-6; x += 0.3) XS.push(+x.toFixed(2));
  const cutMat = new THREE.MeshBasicMaterial({color: '#4f97cc', transparent: true, opacity: 0.82, depthWrite: false});
  const strip = () => {
    const P = new Float32Array(XS.length * 6), I = [];
    for (let i = 0; i < XS.length - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, cutMat); m.renderOrder = 7; m.frustumCulled = false; scene.add(m);
    const set = (lv, x0, x1) => { XS.forEach((x, i) => { const b = riverBed(x, 0), t = x >= x0 && x <= x1 ? Math.max(lv, b) : b; P.set([x, t, 0.03, x, b, 0.03], i * 6); }); g.attributes.position.needsUpdate = true; };
    return set;
  };
  const rCut = strip(), lCut = strip();
  // лента воды в канале/прорыве: идёт от реки вниз по склону, полосы бегут к впадине
  const ribbon = (zc) => {
    const NX = 70, P = new Float32Array((NX + 1) * 2 * 3), C = new Float32Array(P.length), I = [];
    for (let i = 0; i < NX; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide})); m.renderOrder = 8; m.frustumCulled = false; scene.add(m);
    const cA = new THREE.Color('#4f93c4'), cB = new THREE.Color('#e4f1f7'), cM2 = new THREE.Color('#9a8a62'), tt = new THREE.Color();
    const set = (w, d, h, x1, t, muddy, lvl, wk = 1) => {
      for (let i = 0; i <= NX; i++) {
        const x = lerp(RX + 0.5, x1, i / NX), y = Math.max(bedLine(x, zc) - (d - 1) + h, lvl), hw = Math.max(0.01, (w + h * 0.9) * wk);
        P.set([x, y, zc - hw, x, y, zc + hw], i * 6);
        for (let s = 0; s < 2; s++) {
          const st = 0.5 + 0.5 * Math.sin(x * 1.3 - t * 7 + s * 1.7), foam = Math.max(0, st - 0.55) * 1.6 * Math.min(1, Math.max(0, (bedLine(x - 1, zc) - bedLine(x + 1, zc)) / 1.2));
          tt.copy(cA).lerp(cM2, muddy).lerp(cB, foam); tt.toArray(C, i * 6 + s * 3);
        }
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    };
    return {m, set};
  };
  const cRib = ribbon(ZC), dRib = ribbon(ZD);
  // пена у устья прорыва в озеро и у входа из реки
  const foamM = []; { for (let i = 0; i < 14; i++) { const m = add(blob(0.55, 90 + i, 0.25, 1.4, 1.2, 0.6, 1.0, 0), 'cloud', 0, 0, 0, {cast: false, recv: false}); m.userData.o = [hash3(i, 1, 2), hash3(i, 3, 4)]; foamM.push(m); } }

  // ── заслонка на канале, ил в канале
  const gate = new THREE.Group(); gate.position.set(-26.4, 0, ZC); scene.add(gate);
  for (const s of [-1, 1]) box(0.45, 3.2, 0.45, 'concrete', 0, 4.6, s * 1.35, {parent: gate, r: 0.05});
  box(0.5, 0.4, 3.2, 'concrete', 0, 6.3, 0, {parent: gate, r: 0.05});
  const plank = box(0.22, 1.2, 2.3, 'wood', 0, 5.7, 0, {parent: gate, r: 0.03});
  cyl(0.28, 0.28, 0.2, 'red', 0, 6.65, 0, {parent: gate, rot: [Math.PI / 2, 0, 0], seg: 12});
  const mud = []; for (let i = 0; i < 7; i++) { const x = -24 + i * 1.6, m = add(blob(0.75, 30 + i, 0.25, 1.3, 1.5, 0.55, 1.0), 'mud', x, bedLine(x, ZC) + 0.05, ZC + (hash3(i, 7, 1) - 0.5) * 0.5, {cast: false}); m.userData.y0 = bedLine(x, ZC); mud.push(m); }

  // ── впадина: рельсы со станцией, вагоны, соляной завод, посёлок, пальмы
  const ry = (x, z) => Sb(x, z);
  { for (let z = -2; z > -66; z -= 1.2) box(1.9, 0.14, 0.32, 'tie', 24, ry(24, z) + 0.08, z, {r: 0.02, cast: false});
    for (const s of [-1, 1]) for (let z = -2; z > -66; z -= 8) { const z1 = z - 8, y0 = ry(24, z) + 0.26, y1 = ry(24, z1) + 0.26, m = box(0.16, 0.16, 8.05, 'rail', 24 + s * 0.6, (y0 + y1) / 2, z - 4, {r: 0.02, cast: false}); m.rotation.x = Math.atan2(y1 - y0, 8); }
    const sy = ry(28.5, -30);
    box(3.6, 2.6, 6, 'wall', 28.5, sy + 1.3, -30, {r: 0.05}); box(4.4, 0.25, 6.8, 'roof', 28.5, sy + 2.75, -30, {r: 0.05});
    for (let k = 0; k < 2; k++) box(0.08, 1.0, 1.0, 'glass', 26.66, sy + 1.4, -31.6 + k * 3.2, {mat: {emissive: 1, win: 1, ei: 0.7}, cast: false});
    box(0.08, 1.8, 1.0, 'door', 26.66, sy + 0.95, -30, {cast: false});
    const tx = 30.5, tz = -36, tyy = ry(tx, tz); for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) box(0.2, 4, 0.2, 'woodDark', tx + dx, tyy + 2, tz + dz, {r: 0.02});
    cyl(1.3, 1.3, 2.0, 'barrel', tx, tyy + 5, tz, {seg: 14}); cyl(1.45, 0.2, 0.8, 'roof', tx, tyy + 6.4, tz, {seg: 14});
    [[-12, 'red'], [-20, 'barrel'], [-28, 'red']].forEach(([z, c]) => { const y = ry(24, z) + 0.5; box(1.7, 1.6, 6.2, c, 24, y + 1.0, z, {r: 0.06}); for (const dz of [-2, 2]) for (const s of [-1, 1]) cyl(0.35, 0.35, 0.2, 'tyre', 24 + s * 0.75, y, z + dz, {rot: [0, 0, Math.PI / 2], seg: 10}); }); }
  // телеграфные столбы вдоль рельсов: торчат из озера
  for (let z = -4; z > -66; z -= 6.5) { const y = ry(26.4, z); box(0.24, 13.5, 0.24, 'woodDark', 26.4, y + 6.75, z, {r: 0.03}); box(2.0, 0.18, 0.2, 'woodDark', 26.4, y + 12.6, z, {r: 0.02}); for (const s of [-1, 1]) cyl(0.08, 0.08, 0.25, 'white', 26.4 + s * 0.8, y + 12.85, z, {seg: 6}); }
  { // соляной завод: кучи соли, сарай с трубой, вагонетка
    const r = rnd(5); for (let i = 0; i < 6; i++) { const x = 9 + (i % 3) * 3.4 + r(), z = -9 - Math.floor(i / 3) * 4.5 - r(); add(blob(1.5 + r() * 0.5, 40 + i, 0.2, 1.3, 1.3, 0.7, 1.3), 'salt', x, ry(x, z) + 0.3, z); }
    const hx = 19, hz = -18, y = ry(hx, hz); box(4.5, 3, 4, 'woodDark', hx, y + 1.5, hz, {r: 0.04}); box(5.2, 0.25, 4.7, 'roof', hx, y + 3.1, hz, {r: 0.05});
    cyl(0.3, 0.35, 3.5, 'brick', hx + 1.5, y + 4.6, hz - 1, {seg: 10}); box(1.6, 1.0, 1.0, 'wood', 15.5, y + 0.8, hz + 3.5, {r: 0.04});
  }
  const village = []; [[44, -22], [47, -30], [43.5, -38]].forEach(([x, z], i) => {
    const y = ry(x, z) - 0.1, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = i * 0.4 - 0.3; scene.add(g);
    box(4, 2.6, 3.4, i === 1 ? 'clay' : 'wall', 0, 1.3, 0, {parent: g, r: 0.05}); box(4.6, 0.3, 4.0, 'roof', 0, 2.75, 0, {parent: g, r: 0.06});
    box(0.9, 1.7, 0.08, 'door', -0.9, 0.85, 1.72, {parent: g, cast: false}); box(1.0, 0.8, 0.08, 'glass', 0.9, 1.5, 1.72, {parent: g, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}});
    box(0.25, 1.2, 0.25, 'woodDark', 1.6, 3.4, -0.8, {parent: g}); village.push(g);
  });
  const palm = (x, z, h, s) => { const y = ry(x, z); cyl(0.16, 0.24, h, 'trunk', x, y + h / 2, z, {seg: 7, rot: [0, 0, 0.06]});
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + s, m = add(blob(1.0, 70 + k + s * 9, 0.15, 1.3, 1.5, 0.22, 0.5), 'palm', x + Math.cos(a) * 0.9, y + h - 0.15, z + Math.sin(a) * 0.9); m.rotation.set(0, -a, 0.35); } };
  palm(41, -26, 5, 0.3); palm(50, -35, 5.5, 1.1); palm(46, -44, 4.6, 2.0); palm(26.5, -25, 5, 0.8); palm(48, -18, 5.2, 1.6);
  // кусты креозота по пустыне и тополя у реки
  { const r = rnd(17); for (let i = 0; i < 70; i++) { const x = -58 + r() * 116, z = -2 - r() * 68; if (Math.abs(x - RX) < 6 || Math.abs(x - TX) < 4 || (x > -9 && x < 15 && z < -39 && z > -63) || basin(x, z) < -16 || (Math.abs(z - ZD) < 7 && x > -30 && x < 0) || Math.abs(z - ZC) < 3) continue; add(blob(0.5 + r() * 0.4, 100 + i, 0.3, 1.5, 1.2, 0.75, 1.1), 'bush', x, Sb(x, z) + 0.15, z, {cast: false}); } }
  for (const [x, z, h, s] of [[-37, -10, 3.2, 1.2], [-36.5, -48, 3.6, 1.3], [-23.5, -54, 3.0, 1.1], [-37.5, -64, 3.4, 1.2], [-23.5, -8, 2.8, 1.0], [-36, -30, 3.1, 1.1]]) tree(x, Sb(x, z) - 0.1, z, h, s, Math.round(x * z), {leafA: 'leaf', leafB: 'leaf2'});

  // ── линия уровня моря на срезе (пунктир) и метка
  const sea = new THREE.Group(); scene.add(sea);
  for (let x = -14; x < 58; x += 2.2) box(1.3, 0.22, 0.1, 'white', x, 0, 0.12, {parent: sea, cast: false, r: 0.02});

  // ── эстакада и насыпь, поезд, камни
  const DY = 6.6, TZ0 = -39.2, TZ1 = -17.6;
  const piles = []; for (let z = TZ0; z <= TZ1 + 1e-6; z += 1.6) { const g = new THREE.Group(); scene.add(g);
    for (const s of [-1, 1]) { const y0 = -3; const m = box(0.28, DY - y0, 0.28, 'woodDark', TX + s * 1.0, (DY + y0) / 2, z, {parent: g, r: 0.03}); m.rotation.z = s * 0.06; }
    box(2.6, 0.25, 0.3, 'woodDark', TX, DY - 1.6, z, {parent: g, r: 0.03}); piles.push(g); }
  const deck = new THREE.Group(); scene.add(deck);
  box(2.8, 0.35, TZ1 - TZ0 + 1, 'wood', TX, DY + 0.1, (TZ0 + TZ1) / 2, {parent: deck, r: 0.04});
  const emb = []; for (const [z0, z1] of [[-112, TZ0 - 0.4], [TZ1 + 0.4, -4]]) { const L = z1 - z0, zc = (z0 + z1) / 2, gy = Sb(TX, zc);
    const sh = new THREE.Shape(); sh.moveTo(-6, -2); sh.lineTo(6, -2); sh.lineTo(1.7, DY + 0.2); sh.lineTo(-1.7, DY + 0.2); sh.closePath();
    emb.push(add(new THREE.ExtrudeGeometry(sh, {depth: L, bevelEnabled: false}), 'sand2', TX, 0, z0, {cast: false})); }
  const track = new THREE.Group(); scene.add(track);
  for (let z = -110; z < -4; z += 1.1) box(2.0, 0.14, 0.32, 'tie', TX, DY + 0.36, z, {r: 0.02, cast: false, parent: z > TZ0 - 0.4 && z < TZ1 + 0.4 ? deck : track});
  for (const s of [-1, 1]) for (const [z0, z1, g] of [[-110, TZ0 - 0.4, track], [TZ0 - 0.4, TZ1 + 0.4, deck], [TZ1 + 0.4, -4, track]]) box(0.16, 0.16, z1 - z0, 'rail', TX + s * 0.6, DY + 0.5, (z0 + z1) / 2, {r: 0.02, cast: false, parent: g});
  const train = new THREE.Group(); scene.add(train);
  { const L = new THREE.Group(); train.add(L);
    cyl(0.75, 0.75, 4.2, 'loco', 0, 1.6, 0, {parent: L, rot: [Math.PI / 2, 0, 0], seg: 14}); box(2.0, 2.2, 1.8, 'loco', 0, 2.0, 2.8, {parent: L, r: 0.06}); box(2.3, 0.2, 2.1, 'red', 0, 3.15, 2.8, {parent: L, r: 0.03});
    cyl(0.25, 0.32, 1.1, 'loco', 0, 2.8, -1.4, {parent: L, seg: 10}); cyl(0.45, 0.45, 0.3, 'red', 0, 2.45, -0.2, {parent: L, seg: 12});
    box(1.9, 0.3, 6.2, 'red', 0, 0.75, 0.6, {parent: L, r: 0.04}); for (const z of [-1.4, 0.2, 1.8, 3.2]) for (const s of [-1, 1]) cyl(0.5, 0.5, 0.18, 'tyre', s * 0.85, 0.5, z, {parent: L, rot: [0, 0, Math.PI / 2], seg: 12});
    box(0.25, 0.25, 0.25, 'lamp', 0, 1.7, -2.2, {parent: L, mat: {emissive: 1, ei: 1.2}, cast: false});
    for (let k = 1; k <= 4; k++) { const g = new THREE.Group(); g.position.z = 4.2 + k * 5.4; train.add(g);
      box(2.0, 1.3, 5.0, k % 2 ? 'barrel' : 'red', 0, 1.25, 0, {parent: g, r: 0.05}); add(blob(1.2, 50 + k, 0.3, 1.4, 1.4, 0.55, 2.0), 'rock', 0, 2.0, 0, {parent: g});
      for (const z of [-1.6, 1.6]) for (const s of [-1, 1]) cyl(0.42, 0.42, 0.18, 'tyre', s * 0.85, 0.42, z, {parent: g, rot: [0, 0, Math.PI / 2], seg: 12}); } }
  const puffs = []; for (let i = 0; i < 6; i++) { const m = add(blob(0.45, 140 + i, 0.2, 1.6), 'smoke', 0, 0, 0, {parent: train, cast: false, recv: false}); puffs.push(m); }
  const fall = []; for (let i = 0; i < 12; i++) fall.push(add(blob(0.45 + 0.2 * hash3(i, 2, 2), 120 + i, 0.3, 1.4), 'rock', 0, 0, 0, {cast: false}));
  const dam = new THREE.Group(); scene.add(dam); const damB = [];
  { const r = rnd(33); for (let i = 0; i < 46; i++) { const z = ZD + (r() - 0.5) * 9, x = TX + (r() - 0.5) * 3.2, f = i / 46;
      const m = add(blob(0.8 + r() * 0.5, 200 + i, 0.28, 1.4, 1.2, 0.8, 1.1), i % 3 ? 'rock' : 'stone', x, 0, z, {parent: dam}); m.userData = {f, x, z, y1: lerp(-1.6, 4.6, f * 0.8 + 0.2 * r()) }; damB.push(m); } }

  const clouds = [cloud(sky, -30, 34, -90, 3.4, 61), cloud(sky, 10, 38, -110, 4.0, 62), cloud(sky, 40, 30, -80, 2.8, 63), cloud(sky, -55, 40, -120, 4.4, 64)];

  const animate = (q) => {
    const t = q.t, st = {can: sm(q.can ?? 0), dit: sm(q.dit ?? 0), br: sm(q.br ?? 0), fld: q.fld ?? 0};
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.07 * i); });
    setGround(st);
    // река: паводок поднимает, ниже прорыва — сохнет
    const rv = q.rv ?? 0, dry = sm(q.dry ?? 0), rl = 5.3 + 0.45 * rv, rlD = rl - 1.6 * dry;
    rUp.position.y = rl; rDn.position.y = rlD; rDn.visible = dry < 0.98; rCut(rlD, RX - 3.3, RX + 3.3);
    const tint = 0.35 * rv; rUp.material.color.set('#6a9fc0').lerp(new THREE.Color('#9a8a66'), tint); rDn.material.color.copy(rUp.material.color);
    // озеро
    const Lq = q.L ?? 0, lv = LW(Lq); lake.visible = Lq > 0.005; lake.position.y = lv; if (lake.visible) lCut(lv, -16, 58); else lCut(-99, 0, 0);
    // канал
    const cf = (q.cfl ?? 0) * st.can, silt = sm(q.silt ?? 0);
    cRib.m.visible = cf > 0.02; if (cRib.m.visible) cRib.set(1.0, 1.3, 0.45 * cf * (1 - 0.7 * silt), lerp(-8, -22, silt), t, 0.3, -99);
    mud.forEach((m, i) => { const s = sm(silt * 1.4 - i * 0.06); m.visible = s > 0.02; m.scale.setScalar(Math.max(0.01, s)); });
    gate.visible = st.can > 0.3; plank.position.y = lerp(6.7, 5.4, silt);
    // канава / прорыв
    const fl = q.flow ?? 0, br = st.br, dw = ditchW(br), dd = ditchD(br);
    dRib.m.visible = fl > 0.003 && st.dit > 0.5;
    const x1 = Lq > 0.005 ? Math.min(14, (() => { let x = RX + 2; while (x < 14 && bedLine(x, ZD) - (dd - 1) > lv) x += 0.5; return x + 1.5; })()) : 8;
    if (dRib.m.visible) dRib.set(dw, dd, lerp(0.35, 1.4, br) * fl, x1, t, 0.12 + 0.28 * rv, -99, sm(fl * 2.5));
    foamM.forEach((m, i) => { const [o1, o2] = m.userData.o, ph = ((t * 0.8 + o1) % 1); const end = i < 8; m.visible = fl > 0.1 && st.dit > 0.5 && br > 0.2;
      const x = end ? x1 - 1 + ph * 2.5 : RX + 3 + ph * 2, z = ZD + (o2 - 0.5) * dw * 1.6; m.position.set(x, (end ? Math.max(lv, bedLine(x, ZD) - (dd - 1)) : rl - 0.3) + 0.3 + ph * 0.4, z); m.scale.setScalar((0.5 + ph * 0.8) * br * fl); });
    // уровень моря
    const sl = q.sl ?? 0; sea.visible = sl > 0.02; sea.children.forEach((m, i) => { m.scale.x = Math.max(0.01, sm(sl * 1.6 - i / sea.children.length * 0.6)); });
    // эстакада
    const tre = q.tre ?? 0; piles.forEach((g, i) => { const s = sm((tre - i / piles.length * 0.6) / 0.4); g.visible = s > 0.01; g.position.y = -(1 - s) * 9; });
    deck.visible = tre > 0.75; const eg = sm(tre / 0.3); emb.forEach((m) => { m.visible = eg > 0.003; m.scale.y = Math.max(0.001, eg); }); track.visible = eg > 0.003; track.position.y = (eg - 1) * (DY + 0.2);
    // поезд: едет по эстакаде к −z, останавливается над прорывом
    const tr = q.tr ?? -1; train.visible = tr > -0.5; const tz = lerp(-120, -11, tr);
    train.position.set(TX, DY + 0.45, tz); train.rotation.y = Math.PI;
    puffs.forEach((m, i) => { const u = ((t * 0.35 + i / puffs.length) % 1); m.position.set(0.3 * Math.sin(i * 2 + t), 3.4 + u * 3.2, -1.4 + u * u * 4.5); m.scale.setScalar(0.5 + u * 1.6); m.visible = u < 0.92; });
    // камни: падают с эстакады в поток, дамба растёт
    const dump = q.dump ?? 0, rock = q.rock ?? 0;
    fall.forEach((m, i) => { const u = ((t * 0.9 + i / fall.length) % 1); m.visible = dump > 0.05 && train.visible; const zz = ZD + ((i * 0.37) % 1 - 0.5) * 6;
      m.position.set(TX + Math.sin(i * 2.3) * 1.1, DY - u * u * (DY + 1.5 - lerp(-1, 3.8, rock)), zz); m.rotation.set(u * 4 + i, i, u * 3); });
    damB.forEach((m) => { const s = sm((rock - m.userData.f * 0.85) / 0.25); m.visible = s > 0.01; m.position.set(m.userData.x, lerp(-3, m.userData.y1, s), m.userData.z); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
