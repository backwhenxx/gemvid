// @ts-nocheck
// Мир «Топ-5 скачков температуры» (18.12, «Минута знаний!»), каркас sneg/veter, 1 ед. = 1 м.
// Четыре места уходят вглубь кадра (вертикальный формат): Спирфиш (ZS) ближе всех — улица 1943 г. с вывеской
// «часы + градусник»; Грейт-Фолс (ZG) — элеваторы, водонапорная башня; Монтана-ранчо (ZM) — амбар, ветряк-насос,
// пикап (Браунинг/Лома); Верхоянск (ZV) — избы, лиственницы, столбы дыма. Скалистые горы далеко сзади.
// У каждого места свой градусник (табло с числом + столбик) и свой снег: пласт с шумом опускается под землю (m 0..1).
// q: t, tS tG tM tV (°C), clk (минуты после 7:00), mS mG mM mV (0 = снег, 1 = растаял), front (0..1 холодный фронт),
//    arch (0..1 арка чинука), windM windS (0..1 полосы ветра с гор), frost (0..1 стёкла машин), carZ (машина по улице)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house, fence} from '../kit';

export const NEAR = 1;
export const SKYFOLLOW = true;
const ZS = [25, 35], ZG = [-35, -25], ZM = [30, -95], ZV = [-30, -175];
const TH = {S: [19.5, 78], G: [ZG[0] + 9, ZG[1] + 10], M: [ZM[0] - 11, ZM[1] + 12], V: [ZV[0] + 11, ZV[1] + 10]};
export function S(x, z) {
  const flat = sm((Math.abs(x - 25) - 6) / 8) + sm((z - 90) / 10) + sm((-12 - z) / 10);
  return (0.35 * Math.sin(x * 0.13 + z * 0.09) + 0.5 * vnoise(x * 0.05, 3, z * 0.05)) * Math.min(1, flat) + 3 * sm((-z - 215) / 45);
}
const street = (x, z) => Math.abs(x - ZS[0]) < 5 && z < 80 && z > -8;

const disp = (k) => { const p = TH[k]; return [p[0], 9.3, p[1] + 0.2]; };
export const T = {
  dS: disp('S'), dG: disp('G'), dM: disp('M'), dV: disp('V'), clock: [TH.S[0], 11.2, TH.S[1] + 0.2],
  tubeS: [TH.S[0], 4, TH.S[1] + 0.4], tubeM: [TH.M[0], 4, TH.M[1] + 0.4],
  V: [ZV[0], 6, ZV[1]], M: [ZM[0], 8, ZM[1]], G: [ZG[0], 14, ZG[1]], S: [ZS[0], 6, ZS[1]],
  smokeV: [ZV[0] - 4, 14, ZV[1] - 4], front: [ZM[0], 34, ZM[1] - 110], arch: [0, 72, -300],
  wind: [ZM[0] + 4, 12, ZM[1] - 20], snowM: [ZM[0] + 8, 0.6, ZM[1] + 14], car: [ZS[0] + 2.4, 1.5, 50],
  barn: [ZM[0] + 6, 6, ZM[1] - 6], elev: [ZG[0] - 4, 16, ZG[1] - 6], mts: [60, 70, -330],
};
const th = (k, r, h, a0, a1, fov = 42) => ({c: [TH[k][0], 6, TH[k][1]], r, h, a: [a0, a1], fov});
export const ORBITS = {
  hook: th('S', [21, 15], [7, 4], -55, 30),
  mid: {c: [TH.M[0], 6, TH.M[1]], r: [22, 16], h: [6, 3], a: [-45, 15], fov: 44},
  fin: th('S', [15, 21], [4, 7], 30, -55),
};
const oPt = (o, i) => { const a = o.a[i] * Math.PI / 180; return {pos: [o.c[0] + o.r[i] * Math.sin(a), o.c[1] + o.h[i], o.c[2] + o.r[i] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const front = (k, dx, y, dz, ly = 6, fov = 42) => ({pos: [TH[k][0] + dx, y, TH[k][1] + dz], look: [TH[k][0], ly, TH[k][1]], fov});
export const CAMS = {
  hookEnd: oPt(ORBITS.hook, 1), midStart: oPt(ORBITS.mid, 0), midEnd: oPt(ORBITS.mid, 1), finStart: oPt(ORBITS.fin, 0),
  clk0: front('S', 3, 9.5, 9, 10.2), clk1: front('S', 2, 10.2, 6.5, 10.6),
  wideA: {pos: [36, 30, 145], look: [0, 2, -60], fov: 44},
  wideB: {pos: [-4, 38, 118], look: [-10, 0, -100], fov: 44},
  v5a: {pos: [ZV[0] + 30, 16, ZV[1] + 48], look: [ZV[0], 5, ZV[1]], fov: 42},
  v5b: {pos: [ZV[0] + 22, 9, ZV[1] + 30], look: [ZV[0] + 4, 6, ZV[1]], fov: 42},
  v5c: front('V', 9, 7, 20, 6.5),
  m4a: {pos: [ZM[0] + 36, 14, ZM[1] + 52], look: [ZM[0] - 4, 9, ZM[1] - 20], fov: 44},
  m4b: {pos: [ZM[0] + 10, 10, ZM[1] + 55], look: [ZM[0] - 3, 6, ZM[1] + 7], fov: 44},
  m3a: {pos: [ZM[0] - 30, 10, ZM[1] + 40], look: [ZM[0] - 4, 9, ZM[1] - 20], fov: 44},
  m3b: front('M', -6, 7, 19, 6.5),
  g2a: {pos: [ZG[0] + 32, 14, ZG[1] + 46], look: [ZG[0], 9, ZG[1]], fov: 44},
  g2b: front('G', 7, 7.5, 18, 7),
  s1a: {pos: [ZS[0] + 2, 7, 96], look: [ZS[0] - 1, 5, 40], fov: 42},
  s1b: front('S', 6, 7, 21, 7),
  s1c: front('S', 3, 6.5, 14, 6.5),
  s1d: {pos: [ZS[0] + 9, 4.5, 72], look: [ZS[0], 2, 50], fov: 42},
  s1e: {pos: [ZS[0] + 5.5, 2.6, 37], look: [ZS[0] + 2, 1.7, 48], fov: 40},
  vs: {pos: [40, 44, 128], look: [-4, 0, -60], fov: 44},
  cover: front('S', 5, 6, 15, 7),
  dbg: {pos: [0, 300, 200], look: [0, 0, -80], fov: 60},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 140; scene.fog.far = 560; }
  const pal = {snow: '#f2f5f9', snowB: '#f4f7fa', ice: '#cfe8f5', board: '#f3eee2', boardD: '#3a3f4c', tube: '#c9d2d8', merc: '#d8382e', tick: '#2d3038',
    brick: '#9c4e3a', brick2: '#b8754e', brick3: '#7d5b4a', cornice: '#e3d8c4', awning: '#2f6f5a', awning2: '#b0443a', asph: '#5a5d66', walk: '#a7a39a',
    barn: '#a8382e', elev: '#8d8678', elevR: '#5f5a52', silo: '#c9c3b6', log: '#7b5a3e', logD: '#5c4330', larch: '#3e5a3a', rock: '#7d7f86', rockS: '#eef2f6',
    front: '#4b5566', frontD: '#3a4352', archC: '#f6f3ec', streak: '#f8fbff', car1: '#2f5f8a', car2: '#7a2f2f', car3: '#3d5b3a', chrome: '#c7ccd2', pickup: '#c06a2a'};
  const K = makeKit(scene, pal);
  const {add, box, cyl, blob, fir, cloud} = K;

  // земля: сухая прерия, у Верхоянска трава зеленее, у Спирфиша улица
  {
    const xs = [], zs = []; for (let x = -110; x <= 110 + 1e-6; x += 2) xs.push(x); for (let z = 110; z >= -262 - 1e-6; z -= 2) zs.push(z);
    const P = [], I = [], C = [], c = new THREE.Color(), cA = new THREE.Color('#b3a065'), cB = new THREE.Color('#8f9a5a'), cV = new THREE.Color('#7f9c56');
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j]; P.push(x, S(x, z), z);
      c.copy(cA).lerp(cB, vnoise(x * 0.04, 7, z * 0.04)).lerp(cV, sm((-z - 140) / 30)); c.offsetHSL(0, 0, (hash3(i, j, 2) - 0.5) * 0.04); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
  }
  // снег места: пласт над землёй с шумом, у краёв уходит в землю; m=1 — весь под землёй
  const sheets = {};
  const sheet = (key, cx, cz, w, d, seed) => {
    const sx = Math.ceil(w / 1.5), sz = Math.ceil(d / 1.5), P = [], I = [];
    for (let j = 0; j <= sz; j++) for (let i = 0; i <= sx; i++) {
      const x = cx - w / 2 + (w * i) / sx, z = cz - d / 2 + (d * j) / sz;
      const e = Math.min(1, Math.min(i, sx - i, j, sz - j) / 4), n = vnoise(x * 0.33 + seed, 1, z * 0.33) * 0.7 + vnoise(x * 0.9, seed, z * 0.9) * 0.3;
      P.push(x, S(x, z) + 0.3 + 0.5 * (n - 0.5) - 0.9 * (1 - e) - (street(x, z) ? 0.55 : 0), z);
    }
    for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) { const a = j * (sx + 1) + i, b = a + 1, c = a + sx + 1, dd = c + 1; I.push(a, c, b, b, c, dd); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    sheets[key] = add(ng, 'snowB', 0, 0, 0, {cast: false});
  };
  sheet('S', ZS[0], ZS[1] + 16, 76, 104, 1); sheet('G', ZG[0], ZG[1], 74, 52, 2); sheet('M', ZM[0], ZM[1], 96, 84, 3); sheet('V', ZV[0], ZV[1], 90, 70, 4);

  // снег на крышах, ёлках и сосульки — свои меши по месту, тают вместе с местом
  const melt = {S: [], G: [], M: [], V: []};
  const zoneOf = (x, z) => (z < -140 ? 'V' : z < -60 ? 'M' : z < 8 ? 'G' : 'S');
  const snowM = K.M('snow', {}), iceM = K.M('ice', {});
  const collect = () => scene.traverse((o) => { if (o.isMesh && (o.material === snowM || o.material === iceM) && !o.userData.z) { const p = new THREE.Vector3(); o.getWorldPosition(p); o.userData.z = zoneOf(p.x, p.z); o.userData.s0 = o.scale.clone(); melt[o.userData.z].push(o); } });

  // горы: Скалистые далеко сзади, снежные шапки
  { const r = rnd(5); for (let i = 0; i < 11; i++) { const x = -260 + i * 52 + r() * 20, z = -350 - r() * 30, h = 55 + r() * 45, rr = 55 + r() * 25;
    add(new THREE.ConeGeometry(rr, h, 8, 1), 'rock', x, h / 2 - 4, z, {cast: false, recv: false, rot: [0, r() * 3, 0]});
    add(new THREE.ConeGeometry(rr * 0.36, h * 0.36, 8, 1), 'rockS', x, h - 4 - h * 0.18 + 0.4, z, {cast: false, recv: false, rot: [0, r() * 3, 0]}); } }
  const clouds = [cloud(sky, -120, 95, -300, 9, 61), cloud(sky, 80, 110, -330, 10, 62), cloud(sky, 190, 90, -260, 8, 63)];

  // градусник-вывеска: табло с числом, шкала, столбик; у Спирфиша сверху часы банка
  const therms = {};
  const therm = (k, clock) => {
    const [x, z] = TH[k], g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (const s of [-1, 1]) cyl(0.09, 0.11, 1.6, 'boardD', s * 0.6, 0.8, 0, {parent: g, seg: 6});
    box(1.9, 7.2, 0.3, 'board', 0, 5.1, 0, {parent: g, r: 0.12});
    cyl(0.14, 0.14, 5.6, 'tube', 0, 5.2, 0.38, {parent: g, seg: 10});
    add(new THREE.SphereGeometry(0.42, 14, 10), 'merc', 0, 2.25, 0.38, {parent: g});
    const col = cyl(0.17, 0.17, 1, 'merc', 0, 0, 0.38, {parent: g, seg: 10});
    for (let t = -70; t <= 40; t += 10) { const y = 2.6 + ((t + 70) / 115) * 5.4; box(t === 0 ? 0.7 : 0.45, t === 0 ? 0.1 : 0.06, 0.05, t === 0 ? 'merc' : 'tick', -0.5 - (t === 0 ? 0.12 : 0), y, 0.18, {parent: g, cast: false, r: 0.01}); }
    box(2.8, 1.3, 0.34, 'boardD', 0, 9.3, 0, {parent: g, r: 0.08});
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 112; const cx = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.06), new THREE.MeshBasicMaterial({map: tex, toneMapped: false})); pl.position.set(0, 9.3, 0.2); g.add(pl);
    let last = null;
    const draw = (v) => { const r = Math.round(v); if (r === last) return; last = r;
      cx.fillStyle = '#1f2530'; cx.fillRect(0, 0, 256, 112); cx.fillStyle = r < 0 ? '#7cc4ff' : r > 0 ? '#ffb347' : '#f2f2f2';
      cx.font = 'bold 84px DejaVu Sans, Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(`${r < 0 ? '\u2212' : r > 0 ? '+' : ''}${Math.abs(r)}°`, 128, 60); tex.needsUpdate = true; };
    let hands = null;
    if (clock) {
      cyl(0.08, 0.08, 1.0, 'boardD', 0, 10.4, 0, {parent: g, seg: 6});
      cyl(1.12, 1.12, 0.26, 'boardD', 0, 11.2, 0, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 24});
      cyl(0.98, 0.98, 0.1, 'board', 0, 11.2, 0.12, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 24, cast: false});
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; box(0.08, i % 3 ? 0.14 : 0.24, 0.04, 'tick', Math.sin(a) * 0.82, 11.2 + Math.cos(a) * 0.82, 0.19, {parent: g, cast: false, rot: [0, 0, -a]}); }
      const mk = (len, w, role, zz) => { const p = new THREE.Group(); p.position.set(0, 11.2, zz); g.add(p); box(w, len, 0.04, role, 0, len / 2 - 0.1, 0, {parent: p, cast: false, r: 0.01}); return p; };
      hands = [mk(0.5, 0.11, 'tick', 0.24), mk(0.78, 0.07, 'merc', 0.28)];
      add(new THREE.SphereGeometry(0.07, 8, 6), 'tick', 0, 11.2, 0.31, {parent: g, cast: false});
    }
    therms[k] = (v, min) => {
      draw(v); const h = Math.max(0.05, ((Math.max(-70, Math.min(45, v)) + 70) / 115) * 5.4 + 0.35); col.scale.y = h; col.position.y = 2.25 + h / 2;
      if (hands) { hands[0].rotation.z = -((7 + min / 60) / 12) * Math.PI * 2; hands[1].rotation.z = -(min / 60) * Math.PI * 2; }
    };
  };
  therm('S', true); therm('G'); therm('M'); therm('V');

  // машины: своё стекло у каждой (иней)
  const glassMats = [];
  const car = (x, z, ry, role, parent = scene) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    const gm = new THREE.MeshStandardMaterial({color: '#33415a', flatShading: true, roughness: 0.5}); glassMats.push(gm);
    box(1.8, 0.7, 4.4, role, 0, 0.75, 0, {parent: g, r: 0.3}); box(1.6, 0.7, 2.2, role, 0, 1.4, -0.3, {parent: g, r: 0.25});
    for (const [w, h, d, y, zz] of [[1.5, 0.5, 0.08, 1.42, 0.83], [1.64, 0.44, 1.7, 1.42, -0.35]]) { const m = add(K.rbox(w, h, d, 0.04), 'glass', 0, y, zz, {parent: g, cast: false, material: gm}); }
    for (const s of [-1, 1]) for (const zz of [-1.4, 1.4]) cyl(0.36, 0.36, 0.24, 'tyre', s * 0.86, 0.36, zz, {parent: g, rot: [0, 0, Math.PI / 2], seg: 12});
    for (const s of [-1, 1]) cyl(0.13, 0.13, 0.08, 'lamp', s * 0.6, 0.9, 2.22, {parent: g, rot: [Math.PI / 2, 0, 0], mat: {emissive: 1, ei: 0.6}, cast: false});
    box(1.7, 0.14, 0.12, 'chrome', 0, 0.48, 2.24, {parent: g, r: 0.04});
    return g;
  };

  // ── Спирфиш: улица вдоль z, кирпичные лавки с витринами, банк с вывеской, ели
  box(9.6, 0.2, 90, 'asph', ZS[0], 0.0, 36, {r: 0.04, cast: false});
  for (const s of [-1, 1]) box(2.6, 0.32, 90, 'walk', ZS[0] + s * 6.1, 0.06, 36, {r: 0.04, cast: false});
  const store = (x, z, w, d, h, side, role, aw) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g);
    box(w, h, d, role, 0, h / 2, 0, {parent: g, r: 0.06}); box(w + 0.4, 0.5, d + 0.4, 'cornice', 0, h + 0.1, 0, {parent: g, r: 0.06});
    for (let i = 0; i < 3; i++) { const xx = -w / 2 + w * (i + 0.5) / 3;
      box(w / 3 - 0.8, 2.0, 0.16, 'glass', xx, 1.6, d / 2 + 0.06, {parent: g, cast: false, mat: {emissive: 1, ei: 0.6, win: 1}});
      if (h > 5) box(1.0, 1.4, 0.16, 'glass', xx, h - 2.0, d / 2 + 0.06, {parent: g, cast: false, mat: {emissive: 1, ei: 0.5, win: 1}}); }
    const a = box(w - 0.4, 0.16, 1.4, aw, 0, 3.0, d / 2 + 0.75, {parent: g, r: 0.04}); a.rotation.x = 0.3;
  };
  [[50, 'brick', 'awning'], [38, 'brick2', 'awning2'], [26, 'brick3', 'awning'], [14, 'brick', 'awning2'], [62, 'brick2', 'awning']].forEach(([z, r, a], i) => {
    store(ZS[0] - 12.2, z, 10.5, 8, i % 2 ? 5.2 : 7.4, 1, r, a); store(ZS[0] + 12.2, z + 3, 10.5, 8, i % 2 ? 7.4 : 5.6, -1, i % 2 ? 'brick3' : 'brick2', a);
  });
  const cars = [car(ZS[0] - 2.4, 30, 0, 'car1'), car(ZS[0] + 2.4, 20, Math.PI, 'car3')];
  const mover = car(0, 0, Math.PI, 'car2');
  for (const [x, z, s] of [[-2, 58, 2.6], [-6, 44, 3], [-4, 28, 2.4], [52, 60, 2.8], [56, 40, 3.2], [50, 22, 2.6], [-8, 70, 2.2], [58, 74, 2.4], [6, 8, 2.4], [46, 6, 2.6]]) fir(x, S(x, z) - 0.05, z, s, true);
  for (let k = 0; k < 6; k++) { const z = 70 - k * 12; cyl(0.1, 0.12, 5.2, 'boardD', ZS[0] - 4.6, 2.6, z, {seg: 6}); box(0.5, 0.25, 0.4, 'lamp', ZS[0] - 4.3, 5.2, z, {mat: {emissive: 1, ei: 0.8, win: 1}, cast: false}); }

  // ── Грейт-Фолс: элеватор, силосы, водонапорная башня, домики, столбы
  {
    const [x0, z0] = ZG;
    box(7, 20, 7, 'elev', x0 - 4, 10, z0 - 6, {r: 0.1}); box(4, 5, 5, 'elev', x0 - 4, 22.5, z0 - 6, {r: 0.08});
    add(new THREE.ConeGeometry(3.6, 2.2, 4), 'elevR', x0 - 4, 26.1, z0 - 6, {rot: [0, Math.PI / 4, 0]});
    for (let i = 0; i < 4; i++) { cyl(2.3, 2.3, 15, 'silo', x0 + 4.5 + i * 4.8, 7.5, z0 - 8, {seg: 14}); add(new THREE.ConeGeometry(2.4, 1.2, 14), 'elevR', x0 + 4.5 + i * 4.8, 15.6, z0 - 8); }
    const wx = x0 - 18, wz = z0 + 2; for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const m = cyl(0.16, 0.2, 13, 'boardD', wx + dx * 0.85, 6.5, wz + dz * 0.85, {seg: 5}); m.rotation.set(dz * 0.04, 0, -dx * 0.04); }
    cyl(3.4, 3.4, 4.2, 'silo', wx, 15, wz, {seg: 16}); add(new THREE.ConeGeometry(3.7, 2.2, 16), 'elevR', wx, 18.2, wz);
    for (const [hx, hz, wl] of [[x0 + 18, z0 + 8, 'wall'], [x0 + 26, z0 + 2, 'brick2'], [x0 - 26, z0 + 14, 'log']]) { const g = new THREE.Group(); g.position.set(hx, 0, hz); g.scale.setScalar(0.85); scene.add(g); house(K, 0, -2, 2, {snow: true, parent: g, wall: wl}); }
    for (let k = 0; k < 6; k++) { const x = x0 - 30 + k * 13, z = z0 + 18; cyl(0.14, 0.17, 8, 'logD', x, 4, z, {seg: 6}); box(2.2, 0.18, 0.18, 'logD', x, 7.6, z, {}); }
    for (const [x, z, s] of [[x0 - 30, z0 - 10, 2.4], [x0 + 32, z0 - 14, 2.8], [x0 - 10, z0 + 20, 2], [x0 + 12, z0 - 22, 2.6]]) fir(x, S(x, z) - 0.05, z, s, true);
  }
  // ── Монтана: красный амбар, ветряк-насос, пикап, забор, тополя
  const rotor = new THREE.Group();
  {
    const [x0, z0] = ZM;
    { const g = new THREE.Group(); g.position.set(x0 + 6, 0, z0 - 6); g.scale.setScalar(1.4); scene.add(g); house(K, 0, -3, 3, {snow: true, parent: g, wall: 'barn', w: 7}); }
    { const g = new THREE.Group(); g.position.set(x0 - 12, 0, z0 - 14); g.scale.setScalar(0.9); scene.add(g); house(K, 0, -2, 2, {snow: true, parent: g, wall: 'wall'}); }
    const wx = x0 + 22, wz = z0 + 2;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const m = cyl(0.07, 0.09, 12.4, 'boardD', wx + dx * 0.75, 6.1, wz + dz * 0.75, {seg: 5}); m.rotation.set(dz * 0.06, 0, -dx * 0.06); }
    box(1.2, 0.3, 1.2, 'boardD', wx, 12.2, wz, {});
    rotor.position.set(wx, 12.9, wz + 0.8); scene.add(rotor);
    for (let i = 0; i < 14; i++) { const p = new THREE.Group(); p.rotation.z = (i / 14) * Math.PI * 2; rotor.add(p); box(0.34, 1.9, 0.05, 'board', 0, 1.3, 0, {parent: p, cast: false, r: 0.01}); }
    cyl(0.25, 0.25, 0.4, 'boardD', 0, 0, 0, {parent: rotor, rot: [Math.PI / 2, 0, 0], seg: 8});
    box(0.1, 1.2, 2.2, 'board', wx, 12.9, wz - 1.6, {});
    car(x0 - 6, z0 + 14, 0.8, 'pickup');
    fence(K, S, x0 - 30, x0 + 30, z0 + 22, true);
    for (const [x, z] of [[x0 - 26, z0 - 6], [x0 + 34, z0 - 18], [x0 - 18, z0 + 8], [x0 + 38, z0 + 10]]) K.tree(x, S(x, z), z, 3.2, 1.6, Math.round(x * 3 + 7), {bare: true, snow: true});
  }
  // ── Верхоянск: избы, лиственницы, столбы дыма
  const smokeCols = [];
  {
    const [x0, z0] = ZV;
    for (const [hx, hz, ry] of [[x0 - 6, z0 - 4, 0.1], [x0 + 6, z0 - 12, -0.2], [x0 - 18, z0 - 14, 0.3], [x0 + 18, z0 - 2, -0.1], [x0 - 2, z0 - 24, 0]]) {
      const g = new THREE.Group(); g.position.set(hx, 0, hz); g.rotation.y = ry; scene.add(g); house(K, 0, -2, 2, {snow: true, parent: g, wall: 'log'});
      const p = new THREE.Vector3(1.35, 6.0, -0.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(hx, 0, hz)); smokeCols.push(p);
    }
    const r = rnd(9); for (let i = 0; i < 60; i++) { const x = x0 + (r() - 0.5) * 90, z = z0 - 12 - r() * 34; if (Math.abs(x - x0) < 22 && z > z0 - 28) continue; fir(x, S(x, z) - 0.05, z, 1.6 + r() * 1.6, true); }
    fence(K, S, x0 - 14, x0 + 14, z0 + 6, true);
  }
  const smokeBl = smokeCols.map((p, j) => { const L = []; for (let i = 0; i < 12; i++) L.push(add(blob(0.9, 70 + i + j, 0.2, 1.6), 'smoke', p.x, p.y, p.z, {cast: false, recv: false})); return {p, L}; });
  collect();

  // холодный фронт (стена туч с севера) и арка чинука над горами
  const frontG = new THREE.Group(); scene.add(frontG);
  { const r = rnd(21); for (let i = 0; i < 18; i++) add(blob(9 + r() * 6, 80 + i, 0.18, 1.3, 1.4, 0.8, 1), i % 3 ? 'front' : 'frontD', -80 + i * 9.5 + r() * 4, 22 + r() * 16, r() * 10, {parent: frontG, cast: false, recv: false}); }
  const archG = new THREE.Group(); archG.position.set(0, 78, -290); sky.add(archG);
  { const r = rnd(23); for (let i = 0; i < 22; i++) add(blob(10 + r() * 5, 90 + i, 0.15, 1.3, 1.6, 0.55, 1), 'archC', -230 + i * 21, Math.sin((i / 21) * Math.PI) * 14, r() * 6, {parent: archG, cast: false, recv: false}); }
  // полосы ветра с гор: белые штрихи падают вниз к месту
  const streaks = (cx, cz) => { const L = []; for (let i = 0; i < 16; i++) L.push(box(0.6, 0.6, 9, 'streak', 0, 0, 0, {cast: false, recv: false, mat: {emissive: 1, ei: 0.3}})); return (t, w) => L.forEach((m, i) => {
    const u = ((t * 0.32 + i / 16 + hash3(i, cx, 1) * 0.3) % 1 + 1) % 1, ox = (hash3(i, 2, cz) - 0.5) * 50;
    m.position.set(cx + ox, lerp(30, 3.5, u) + hash3(i, 3, 3) * 6, cz - 62 + u * 52); m.rotation.x = 0.28; const s = w * Math.sin(Math.PI * u); m.scale.set(1, 1, Math.max(0.01, s)); m.visible = s > 0.02; }); };
  const wM = streaks(ZM[0], ZM[1]), wS = streaks(ZS[0], ZS[1] + 10);

  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.1 * i); });
    therms.S(q.tS ?? -20, q.clk ?? 30); therms.G(q.tG ?? -36, 0); therms.M(q.tM ?? 7, 0); therms.V(q.tV ?? -68, 0);
    for (const k of ['S', 'G', 'M', 'V']) {
      const m = sm(q['m' + k] ?? 0); sheets[k].position.y = -0.85 * m; sheets[k].visible = m < 0.999;
      const s = 1 - m; melt[k].forEach((o) => { o.scale.copy(o.userData.s0).multiplyScalar(Math.max(0.001, s)); o.visible = s > 0.01; });
    }
    // дым Верхоянска: в мороз ровный столб вверх, к лету гаснет
    const cold = sm(((-(q.tV ?? -68)) - 10) / 40);
    smokeBl.forEach(({p, L}, j) => L.forEach((b, i) => { const u = ((t * 0.08 + i / 12 + j * 0.13) % 1 + 1) % 1;
      b.position.set(p.x + 0.3 * Math.sin(i + t * 0.3) * u, p.y + u * 16, p.z); b.scale.setScalar((0.8 + u * 1.4) * cold); b.visible = cold > 0.02 && u < 0.96; }));
    const f = sm(q.front ?? 0); frontG.position.set(ZM[0], 0, lerp(-330, -150, f)); frontG.scale.setScalar(lerp(0.6, 1, f)); frontG.visible = f > 0.01;
    const a = sm(q.arch ?? 0); archG.scale.set(Math.max(0.01, a), Math.max(0.01, a), 1); archG.visible = a > 0.01;
    wM(t, q.windM ?? 0); wS(t, q.windS ?? 0);
    rotor.rotation.z = -t * (1.2 + 3 * (q.windM ?? 0));
    const fr = sm(q.frost ?? 0); glassMats.forEach((m) => m.color.set('#33415a').lerp(new THREE.Color('#e6eef5'), fr));
    mover.position.set(ZS[0] + 2.4, 0, q.carZ ?? 90); mover.rotation.y = Math.PI;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
