// @ts-nocheck
// Мир «Сентрейлия» (11.12, «Разберём!»): городок в Пенсильвании горит под землёй с 1962. 1 ед. ≈ 1,5 м.
// Срез спереди (z=0): почва, глина, песчаник, сланец, ПЛАСТ УГЛЯ (антрацит) со старыми штреками и крепью, порода.
// На поверхности: свалка в старом карьере (слева, x≈−26), две улицы деревянных домов, заправка с подземным баком
// (торец бака виден на срезе), шоссе 61 справа уходит вдаль, на холме — украинская церковь с луковками.
// q: t, pf (огонь на свалке 0..1), ff (фронт тления по пласту 0..1: x от карьера до +40), sk (дым из трещин 0..1),
//    gt (нагрев бака 0..1), sh (провал 0..1), dm (снос домов 0..1), hw (трещина на шоссе 0..1), car (x машины)
import * as THREE from 'three';
import {makeKit, cutFace, hills, house, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const PX = -26, PW = 4.5; // карьер-свалка: центр и полуширина
export function S(x, z) {
  let h = 0.08 * vnoise(x * 0.3, 2, z * 0.3) + 4.5 * sm((-z - 26) / 14) * (0.6 + 0.4 * Math.sin(x * 0.06 + 0.3));
  h += sm((Math.abs(x) - 34) / 14) * 2.5 * sm((-z - 2) / 10);
  const dp = sm((PW - Math.abs(x - PX)) / 2.2) * sm((z + 9) / 2.5); h -= 2.6 * dp; // яма карьера у среза
  return h;
}
const SEAM = (x) => -6.2 - 0.025 * x + 0.25 * Math.sin(x * 0.13);
const LV = (k, x) => [null, -0.5, -1.9, -3.6, SEAM(x), SEAM(x) - 1.7, -40][k];
const LAYERS = ['topsoil', 'clay', 'sandst', 'shale', 'coal', 'rock'];
const bound = (k, x) => (k === 0 ? S(x, 0) : Math.min(S(x, 0) - 0.15 * k, LV(k, x) + 0.08 * Math.sin(x * 0.7 + k)));
const GAL = [[-14, -11], [-4, -1.2], [6.5, 9.3], [19, 22]]; // штреки в пласте
const GX0 = PX, GX1 = 46;
const TK = {x: 10.6, y: -1.55, r: 0.75}; // подземный бак заправки (ось вдоль z)

export const T = {
  town: [-3, 3, -12], pit: [PX, -1.2, 0.05], seam: [-6, SEAM(-6) - 0.8, 0.05], gal: [-2.6, SEAM(-2.6) - 0.8, 0.05], tank: [TK.x, TK.y, 0.1],
  church: [-4, 11.5, -36], station: [10.6, 2.6, -5.5], hole: [0.4, 0.2, -11], road: [17.5, 0.2, -20], crack: [-6, 0.3, -11],
  glow: [-14, SEAM(-14) - 0.8, 0.05], houses: [-9.5, 4.2, -7], last: [-3, 4.4, -18],
};
export const CAMS = {
  wide: {pos: [2, 9, 34], look: [-2, -0.5, -8], fov: 46},
  town: {pos: [6, 8, 22], look: [-3, 1.6, -10], fov: 44},
  cut: {pos: [-6, -1.5, 22], look: [-5, -4.2, -1], fov: 44},
  seam: {pos: [-2, -4.2, 12], look: [-4, -6.4, 0], fov: 42},
  pit: {pos: [-20, 4, 15], look: [-26, -2.2, -2], fov: 44},
  pitIn: {pos: [-21, 0.5, 9], look: [-25, -4.6, 0], fov: 44},
  glowR: {pos: [8, -3.8, 16], look: [4, -6.2, 0], fov: 44},
  yards: {pos: [-2, 9, 8], look: [-4, 0.3, -12], fov: 46},
  tank: {pos: [13.5, 0.8, 9], look: [10.6, -0.9, 0], fov: 42},
  hole: {pos: [5, 8.5, 1], look: [0.4, -0.2, -11], fov: 44},
  high: {pos: [10, 22, 28], look: [-2, 0, -14], fov: 46},
  road: {pos: [26, 6, 8], look: [16, 0.2, -18], fov: 44},
  empty: {pos: [-10, 10, 26], look: [-2, 1, -14], fov: 46},
  cover: {pos: [4, 7, 26], look: [-3, 0.5, -8], fov: 44},
};
export const ORBITS = {
  hook: {c: [-2, -2, -6], r: [36, 25], h: [12, 7], a: [-75, 25], fov: 44},
  mid: {c: [0.4, 0, -11], r: [19, 15], h: [15, 12], a: [40, -40], fov: 46},
  fin: {c: [-2, -2, -6], r: [24, 36], h: [8, 12], a: [-20, -75], fov: 44},
};

export function build(scene, sky) {
  const K = makeKit(scene, {topsoil: '#6f5a3e', clay: '#b98a5a', sandst: '#d2b48a', shale: '#7d7a80', coal: '#2c2a30', rock: '#5f6476',
    lawn: '#8fae5a', asphalt: '#4f535e', wallA: '#f3ead8', wallB: '#c9d8e2', wallC: '#e8cfa6', wallD: '#d9b8b0', roof: '#7a5446',
    churchW: '#f6f1e6', dome: '#5f9e8c', gold: '#d8b24a', tankC: '#b8bec6', canopy: '#c8483a', trash: '#8a7a68', hot: '#ff7a30', ember: '#ffb050',
    crack: '#231c18', hillMid: '#9aa86e', hillFar: '#b7c3cf', leaf: '#c98c3a', leaf2: '#d9a845', leafDark: '#6f8f4a', carBody: '#3f6fa4'});
  const {add, box, cyl, blob, tree, cloud, smoke} = K;

  // ── срез и земля
  cutFace(K, LAYERS, bound, -70, 70, GAL.map(([a, b]) => ({x0: a, x1: b, y0: SEAM(a) - 1.55, y1: SEAM(a) - 0.2})), 0, 0.25);
  { const xs = [], zs = []; for (let x = -70; x <= 70 + 1e-6; x += 0.7) xs.push(x); for (let z = 0; z >= -60 - 1e-6; z -= z > -12 ? 0.6 : 1.2) zs.push(z);
    const P = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.push(xs[i], S(xs[i], zs[j]), zs[j]);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals(); add(ng, 'lawn', 0, 0, 0, {cast: false}); }
  hills(K, 'hillMid', -59, -120, (x, z) => S(x, -60) + 6 * sm((-z - 60) / 30) * (0.55 + 0.45 * Math.sin(x * 0.05 + 1)) + vnoise(x * 0.1, 0, z * 0.1), 2.5);
  hills(K, 'hillFar', -115, -200, (x, z) => 8 + 14 * sm((-z - 115) / 50) * (0.5 + 0.5 * Math.sin(x * 0.035 + 2)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 5);
  // штреки: тёмная ниша с крепью (стойки и верхняк), внутри — свечение, когда фронт прошёл
  const galM = [];
  GAL.forEach(([a, b], i) => { const y0 = SEAM(a) - 1.55, y1 = SEAM(a) - 0.2, w = b - a, h = y1 - y0, cx = (a + b) / 2;
    const m = new THREE.MeshStandardMaterial({color: '#1c1a1e', flatShading: true, roughness: 1, side: THREE.BackSide, emissive: new THREE.Color('#ff5a1a'), emissiveIntensity: 0});
    const bx = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.4), m); bx.position.set(cx, (y0 + y1) / 2, -0.7); scene.add(bx); galM.push([cx, m]);
    for (const s of [-1, 1]) box(0.16, h - 0.18, 0.16, 'woodDark', cx + s * (w / 2 - 0.35), y0 + (h - 0.18) / 2, -0.35, {r: 0.02});
    box(w - 0.3, 0.16, 0.18, 'woodDark', cx, y1 - 0.17, -0.35, {r: 0.02});
    // вагонетка в одном штреке
    if (i === 1) { box(0.9, 0.45, 0.6, 'metal', cx, y0 + 0.4, -0.7, {r: 0.04}); for (const s of [-0.3, 0.3]) cyl(0.12, 0.12, 0.65, 'dark', cx + s, y0 + 0.13, -0.7, {rot: [Math.PI / 2, 0, 0], seg: 10}); }
  });
  // свечение тлеющего пласта: полоса на срезе (z=0.03) от карьера до фронта; геометрия заранее, drawRange по фронту
  const DXG = 0.25, NQ = Math.round((GX1 - GX0) / DXG), gp = new Float32Array(NQ * 18);
  for (let i = 0; i < NQ; i++) { const ua = GX0 + i * DXG, ub = ua + DXG;
    const ya0 = SEAM(ua) - 1.62, ya1 = SEAM(ua) - 0.12, yb0 = SEAM(ub) - 1.62, yb1 = SEAM(ub) - 0.12;
    gp.set([ua, ya0, 0.03, ub, yb0, 0.03, ub, yb1, 0.03, ua, ya0, 0.03, ub, yb1, 0.03, ua, ya1, 0.03], i * 18); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  const glowM = new THREE.MeshBasicMaterial({color: '#e8642a', transparent: true, opacity: 0.45, depthWrite: false});
  const glow = new THREE.Mesh(gg, glowM); glow.renderOrder = 4; glow.frustumCulled = false; scene.add(glow);
  // угольки по пласту (яркие крапинки), видны за фронтом
  const embers = []; { const r = rnd(31); for (let i = 0; i < 120; i++) { const x = lerp(GX0, GX1, r()); if (GAL.some(([a, b]) => x > a - 0.1 && x < b + 0.1)) continue;
    const m = add(new THREE.IcosahedronGeometry(0.07 + r() * 0.06, 0), 'ember', x, SEAM(x) - 0.3 - r() * 1.1, 0.06, {cast: false, mat: {emissive: 1, ei: 1.2}}); m.userData.x = x; embers.push(m); } }
  // трещина от дна карьера к пласту
  const cr0 = S(PX, 0) - 0.05, cr1 = SEAM(PX) - 0.2;
  const crackCut = box(0.12, cr0 - cr1, 0.04, 'crack', PX + 0.6, (cr0 + cr1) / 2, 0.035, {r: 0.01, cast: false});
  const crackGlow = add(new THREE.PlaneGeometry(0.1, cr0 - cr1), 'ember', PX + 0.6, (cr0 + cr1) / 2, 0.06, {cast: false, mat: {emissive: 1, ei: 1.4}});

  // ── свалка в карьере: кучи мусора, бочки, покрышки, костры
  { const r = rnd(12); for (let i = 0; i < 26; i++) { const x = PX + (r() - 0.5) * 6, z = -0.8 - r() * 6.5, y = S(x, z);
    const k = i % 4; if (k === 0) cyl(0.25, 0.25, 0.6, 'barrel', x, y + 0.3, z, {seg: 10, rot: [r() * 1.4, 0, r()]});
    else if (k === 1) add(new THREE.TorusGeometry(0.3, 0.12, 6, 12), 'tyre', x, y + 0.12, z, {rot: [Math.PI / 2 + r() * 0.4, 0, 0]});
    else add(blob(0.45 + r() * 0.4, i * 3.1, 0.3, 1.4, 1.2, 0.55, 1), ['trash', 'woodDark', 'clay'][i % 3], x, y + 0.1, z, {rot: [0, r() * 3, 0]}); } }
  const flames = []; for (let i = 0; i < 7; i++) { const x = PX + (hash3(i, 1, 1) - 0.5) * 5, z = -1.2 - hash3(i, 2, 2) * 5.5;
    const m = add(new THREE.ConeGeometry(0.35, 1.2, 7), 'hot', x, S(x, z) + 0.55, z, {cast: false, mat: {emissive: 1, ei: 1.5}}); m.userData = {y: S(x, z), ph: i * 1.7}; flames.push(m); }
  const pitSmoke = [smoke(PX - 1, S(PX, -3) + 1.2, -3, 7, 1.2), smoke(PX + 1.5, S(PX, -5) + 1.2, -5, 6, 1.0)];

  // ── улицы: асфальт по рельефу ровного города (y=0.04), шоссе 61 вдоль z
  box(66, 0.08, 2.6, 'asphalt', -2, 0.12, -3.2, {r: 0.02, cast: false});
  box(56, 0.08, 2.6, 'asphalt', 2, 0.12, -14.2, {r: 0.02, cast: false});
  box(3.4, 0.08, 56, 'asphalt', 17.5, 0.13, -28, {r: 0.02, cast: false});
  for (let z = -2; z > -56; z -= 2.5) box(0.12, 0.03, 1.1, 'white', 17.5, 0.19, z, {r: 0.01, cast: false});
  const hwCrack = new THREE.Group(); hwCrack.position.set(17.3, 0.19, -8); scene.add(hwCrack);
  { let x = 0; for (let k = 0; k < 14; k++) { const L = 1.6, dx = (hash3(k, 4, 4) - 0.5) * 0.5; const m = box(0.22, 0.03, L, 'crack', x + dx / 2, 0.015, -k * L - L / 2, {parent: hwCrack, r: 0.005, cast: false}); m.rotation.y = dx / L; x += dx; } }
  const hwSmoke = [smoke(17.4, 0.2, -12, 5, 0.8), smoke(17.1, 0.2, -22, 5, 0.8), smoke(17.6, 0.2, -30, 4, 0.7)];

  // ── дома: две улицы; каждый — группа (снос = оседает в пыль). keep — остаются до конца
  const homes = [];
  const H = (x, z0, z1, wall, keep, ord, w = 4.6) => { const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    house(K, 0, z0, z1, {parent: g, wall, w}); homes.push({g, keep, ord, x, z: (z0 + z1) / 2}); };
  H(-16, -9, -5.2, 'wallA', 0, 0.1); H(-9.5, -9, -5.2, 'wallB', 1, 0); H(-3, -9, -5.2, 'wallC', 0, 0.4); H(3.5, -9, -5.2, 'wallD', 0, 0.25);
  H(-16, -20, -16.2, 'wallC', 0, 0.55); H(-9.5, -20, -16.2, 'wallD', 0, 0.7); H(-3, -20, -16.2, 'wallA', 1, 0); H(3.5, -20, -16.2, 'wallB', 0, 0.85); H(10, -20, -16.2, 'wallA', 0, 0.3);
  H(-22.5, -20, -16.2, 'wallB', 0, 0.62);
  const dust = homes.map((h) => smoke(h.x, 1.0, h.z, 5, 1.5));
  // деревья во дворах (осень)
  for (const [x, z, s] of [[-19.5, -11, 1], [-12.7, -11.5, 2], [7, -11, 3], [13, -10.5, 4], [-24, -12, 8], [0.2, -22.5, 5], [-12.7, -22.5, 6]]) tree(x, 0, z, 2.2, 0.85, s);
  // фонари вдоль первой улицы
  for (let x = -20; x <= 12; x += 8) { cyl(0.05, 0.07, 2.2, 'dark', x, 1.1, -1.75, {seg: 6}); add(new THREE.SphereGeometry(0.16, 10, 8), 'lamp', x, 2.3, -1.75, {cast: false, mat: {emissive: 1, win: 1, ei: 0.8}}); }

  // ── заправка: павильон, навес на стойках, две колонки; бак под землёй (торец на срезе)
  { const sx = 10.6; box(3.2, 2.4, 2.6, 'white', sx, 1.2, -7.6, {r: 0.04}); box(3.4, 0.2, 2.8, 'canopy', sx, 2.5, -7.6, {r: 0.03});
    box(1.0, 1.4, 0.08, 'glass', sx - 0.6, 1.0, -6.27, {r: 0.01, cast: false, mat: {emissive: 1, win: 1, ei: 0.8}});
    box(4.4, 0.3, 3.2, 'canopy', sx, 3.3, -3.2, {r: 0.04}); for (const dx of [-1.8, 1.8]) cyl(0.09, 0.09, 3.2, 'white', sx + dx, 1.6, -3.2, {seg: 8});
    for (const dx of [-0.8, 0.8]) { box(0.5, 1.1, 0.4, 'canopy', sx + dx, 0.6, -3.2, {r: 0.05}); box(0.36, 0.28, 0.05, 'white', sx + dx, 0.85, -2.98, {r: 0.01, cast: false}); }
    box(0.3, 1.8, 0.2, 'white', sx + 2.6, 0.9, -1.4, {r: 0.02}); box(1.3, 0.8, 0.12, 'canopy', sx + 2.6, 2.1, -1.4, {r: 0.03}); }
  const tankM = new THREE.MeshStandardMaterial({color: '#b8bec6', flatShading: true, roughness: 0.7, metalness: 0.2, emissive: new THREE.Color('#ff4a10'), emissiveIntensity: 0});
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(TK.r, TK.r, 3.2, 20), tankM); m.rotation.x = Math.PI / 2; m.position.set(TK.x, TK.y, -1.55); scene.add(m);
    for (const z of [-0.6, -2.4]) add(new THREE.TorusGeometry(TK.r + 0.02, 0.03, 4, 20), 'dark', TK.x, TK.y, z, {cast: false});
    box(1.7, 0.3, 0.05, 'concreteCut', TK.x, TK.y - TK.r - 0.15, 0.04, {cast: false, r: 0.01}); }
  // торец бака — кружок на срезе (выступает 4 см)
  const capM = tankM; { const m = new THREE.Mesh(new THREE.CircleGeometry(TK.r, 20), capM); m.position.set(TK.x, TK.y, 0.05); scene.add(m); }
  box(0.14, -TK.y - TK.r + 0.05, 0.06, 'metal', TK.x + 0.4, (TK.y + TK.r) / 2, 0.07, {r: 0.02, cast: false});
  const fuel = add(new THREE.CircleGeometry(TK.r * 0.86, 20, Math.PI, Math.PI), 'jarA', TK.x, TK.y - 0.05, 0.06, {cast: false, mat: {emissive: 1, ei: 0.2}});

  // ── церковь на холме: белый корпус, три луковки с крестами
  { const cx = -4, cz = -36, cy = S(cx, cz) - 0.2; const ch = new THREE.Group(); ch.position.set(cx, cy, cz); scene.add(ch);
    box(4.2, 3.2, 6, 'churchW', 0, 1.6, 0, {parent: ch, r: 0.04}); box(4.5, 0.2, 6.3, 'roof', 0, 3.25, 0, {parent: ch, r: 0.03});
    const prof = []; for (let i = 0; i <= 10; i++) { const u = i / 10; prof.push(new THREE.Vector2(Math.max(0.02, 0.62 * Math.sin(Math.PI * Math.pow(u, 0.75)) * (1 - 0.15 * u)), u * 1.5)); }
    const onion = new THREE.LatheGeometry(prof, 12);
    for (const [x, z, s] of [[0, 0, 1.15], [0, 2.2, 0.8], [0, -2.2, 0.8]]) { const by = 3.35; cyl(0.5 * s, 0.5 * s, 1.1 * s, 'churchW', x, by + 0.55 * s, z, {parent: ch, seg: 12});
      const m = add(onion, 'dome', x, by + 1.1 * s, z, {parent: ch}); m.scale.setScalar(s);
      cyl(0.03, 0.03, 0.8 * s, 'gold', x, by + 1.1 * s + 1.5 * s + 0.35 * s, z, {parent: ch, seg: 6}); box(0.42 * s, 0.05, 0.05, 'gold', x, by + 1.1 * s + 1.5 * s + 0.5 * s, z, {parent: ch, r: 0.01}); }
    box(1.0, 1.8, 0.1, 'door', 0, 0.9, 3.03, {parent: ch, r: 0.02});
    for (const z of [-1.8, 0, 1.8]) for (const s of [-1, 1]) box(0.08, 1.0, 0.5, 'glass', s * 2.12, 1.9, z, {parent: ch, r: 0.01, cast: false, mat: {emissive: 1, win: 1, ei: 0.8}}); }
  // кладбище у церкви: крестики
  for (let i = 0; i < 12; i++) { const x = -10 + (i % 4) * 1.1, z = -33 - Math.floor(i / 4) * 1.2, y = S(x, z); box(0.07, 0.6, 0.07, 'stone', x, y + 0.3, z, {r: 0.01}); box(0.32, 0.06, 0.07, 'stone', x, y + 0.45, z, {r: 0.01}); }
  // лес на склонах
  { const r = rnd(77); for (let i = 0; i < 40; i++) { const x = lerp(-60, 60, r()), z = lerp(-26, -55, r()); if (Math.abs(x + 4) < 9 && z < -30) continue; if (Math.abs(x - 17.5) < 3) continue;
    tree(x, S(x, z) - 0.1, z, 2 + r(), 0.8 + r() * 0.3, 100 + i, {leafA: i % 3 ? 'leaf' : 'leafDark', leafB: 'leaf2'}); } }

  // ── трещины во дворах и дым из них
  const CR = [[-21.5, -10.6], [-15.5, -10.8], [-9, -11.3], [-6.3, -11], [4, -10.6], [10, -11.2], [-1, -23]];
  const cracks = CR.map(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, S(x, z) + 0.07, z); g.rotation.y = hash3(i, 9, 9) * 3; scene.add(g);
    for (let k = 0; k < 3; k++) { const m = box(0.16, 0.03, 1.1, 'crack', (k - 1) * 0.35, 0, (k - 1) * 0.4, {parent: g, r: 0.005, cast: false}); m.rotation.y = (k - 1) * 0.6; } return g; });
  const crSmoke = CR.map(([x, z]) => smoke(x, S(x, z) + 0.1, z, 6, 1.2));
  // провал во дворе: тёмная воронка + край из земли + дым
  const hole = new THREE.Group(); hole.position.set(0.4, S(0.4, -11) + 0.05, -11); scene.add(hole);
  { const m = new THREE.Mesh(new THREE.CircleGeometry(1.4, 18), new THREE.MeshStandardMaterial({color: '#1d1714', flatShading: true, roughness: 1})); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; hole.add(m);
    const rim = add(new THREE.TorusGeometry(1.45, 0.22, 5, 18), 'topsoil', 0, 0.03, 0, {parent: hole, cast: false}); rim.rotation.x = -Math.PI / 2; rim.scale.z = 0.5;
    const inner = add(new THREE.CylinderGeometry(1.35, 0.9, 0.5, 18, 1, true), 'clay', 0, -0.2, 0, {parent: hole, cast: false, mat: {side: 2}}); }
  const holeSmoke = smoke(0.4, 0.3, -11, 7, 1.3);

  // ── машина на первой улице
  const car = new THREE.Group(); car.position.set(-40, 0.15, -2.6); scene.add(car);
  box(2.4, 0.55, 1.1, 'carBody', 0, 0.5, 0, {parent: car, r: 0.12}); box(1.3, 0.45, 1.0, 'carBody', -0.15, 0.95, 0, {parent: car, r: 0.1});
  box(1.2, 0.34, 1.02, 'glassDark', -0.15, 0.96, 0, {parent: car, r: 0.06, cast: false});
  for (const [x, z] of [[-0.75, 0.5], [0.75, 0.5], [-0.75, -0.5], [0.75, -0.5]]) cyl(0.22, 0.22, 0.16, 'tyre', x, 0.24, z, {parent: car, rot: [Math.PI / 2, 0, 0], seg: 12});

  const clouds = [cloud(sky, -24, 30, -70, 2.8, 61), cloud(sky, 14, 33, -76, 3.2, 62), cloud(sky, 40, 29, -68, 2.4, 63), cloud(sky, -48, 27, -64, 2.2, 64)];
  const fx = (ff) => lerp(GX0, GX1, ff);

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    // свалка
    const pf = q.pf ?? 0;
    flames.forEach((m) => { const u = m.userData, s = Math.max(0.001, sm(pf) * (0.85 + 0.15 * Math.sin(t * 2.2 + u.ph))); m.scale.set(s, s * (0.9 + 0.2 * Math.sin(t * 1.7 + u.ph)), s); m.position.y = u.y + 0.55 * s; m.visible = pf > 0.02; });
    pitSmoke.forEach((f) => f(t, pf));
    // фронт тления
    const ff = q.ff ?? 0, xf = fx(ff), n = Math.max(0, Math.min(NQ, Math.floor((xf - GX0) / DXG)));
    glow.geometry.setDrawRange(0, n * 6); glow.visible = n > 0; glowM.opacity = 0.36 + 0.06 * Math.sin(t * 0.9);
    embers.forEach((m) => { const v = m.userData.x < xf; m.visible = v; if (v) m.scale.setScalar(0.85 + 0.2 * Math.sin(t * 1.1 + m.userData.x)); });
    galM.forEach(([cx, m]) => { m.emissiveIntensity = 0.55 * sm((xf - cx) / 3) * (0.85 + 0.15 * Math.sin(t * 0.8 + cx)); });
    const cg = sm(ff * 40); crackGlow.visible = cg > 0.02 || pf > 0.6; crackGlow.scale.y = Math.max(0.001, Math.max(cg, sm((pf - 0.6) / 0.4)));
    crackGlow.position.y = cr0 - (cr0 - cr1) * crackGlow.scale.y / 2;
    // трещины и дым во дворах (только там, где фронт прошёл)
    const sk = q.sk ?? 0;
    cracks.forEach((g, i) => { const on = sk * sm((xf - CR[i][0]) / 4); g.scale.setScalar(Math.max(0.001, on)); g.visible = on > 0.02; crSmoke[i](t + i * 0.7, on); });
    // бак
    const gt = sm(q.gt ?? 0); tankM.emissiveIntensity = 0.65 * gt; fuel.material.emissiveIntensity = 0.2 + 0.9 * gt;
    // провал
    const sh = sm(q.sh ?? 0); hole.scale.setScalar(Math.max(0.001, sh)); hole.visible = sh > 0.01; holeSmoke(t, sh);
    // снос: дома оседают по очереди, пыль
    const dm = q.dm ?? 0;
    homes.forEach((h, i) => { if (h.keep) { dust[i](t, 0); return; } const k = sm((dm - h.ord * 0.8) / 0.2); h.g.scale.y = Math.max(0.001, 1 - k); h.g.visible = k < 0.995;
      dust[i](t * 1.4, k > 0.01 && k < 0.999 ? 1 : 0); });
    // шоссе
    const hw = sm(q.hw ?? 0); hwCrack.scale.z = Math.max(0.001, hw); hwCrack.visible = hw > 0.01; hwSmoke.forEach((f, i) => f(t + i, sm((hw - i * 0.25) / 0.3)));
    car.position.x = q.car ?? -40;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
