// @ts-nocheck
// Мир «Как устроен гейзер» (29.11): Йеллоустон — бугор гейзерита с оранжевым поясом, горячий источник, мостки,
// ели, старая гостиница, горы. Под бугром разрез: гейзерит, гравий, риолит, горячая порода; узкий канал
// и боковая полость (всё внутреннее — за плоскостью среза z=0, видно только сквозь вырез).
// q: lvl (вода 0..1), steam (пар в полости), heat, bub, boil, press, pre (выплеск), erupt, rain, soap, rock. Структура как karst.ts.
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, house, rnd, sm, lerp, vnoise} from '../kit';

export function S(x, z) { return 0.9 * sm((-z - 16) / 12) + 0.15 * vnoise(x * 0.3, 2, z * 0.3) * sm((-z - 13) / 4); }
const RT = 0.7, RB = 6.3, HT = 1.1, Y0 = -0.15; // бугор: радиус верха/низа, высота верха, низ
const hM = (x) => Y0 + (HT - Y0) * Math.min(1, Math.max(0, (RB - Math.abs(x)) / (RB - RT)));
const hR = (x) => Y0 + 0.3 * Math.min(1, Math.max(0, (7.6 - Math.abs(x)) / 1.6));
const LB = [null, -0.5, -3.2, -12, -16, -34];
const LAYERS = ['sinter', 'gravel', 'rhyo', 'rhyo2', 'hotrock'];
const COL = {sinter: '#e6dfd0', gravel: '#b8a78e', rhyo: '#b4a493', rhyo2: '#968579', hotrock: '#a65640', caveBack: '#4a3f3a', matO: '#d98a48', matY: '#e2c25a',
  pool: '#3aa7d6', poolDeep: '#2a78bf', spray: '#eef5f8', steamP: '#efeae2', bench: '#8a5a38', grass: '#9bbf62', leafDark: '#3f7f62'};
const wave = (k, x) => 0.08 * Math.sin(x * 0.7 + k * 1.9);
const base = (k, x) => (k === 0 ? Math.max(hM(x), hR(x), S(x, 0)) : LB[k] + wave(k, x));
// полость: канал |x|<0.3 до y=-11.2, боковая камера-эллипс, перемычка
const CX = 2.0, CY = -8.6, RX = 1.75, RY = 1.05;
const cav = (x) => { const iv = [];
  if (Math.abs(x) < 0.3) iv.push([-11.2, 9]);
  const u = (x - CX) / RX; if (Math.abs(u) < 1) { const h = RY * Math.sqrt(1 - u * u) * (1 + 0.06 * Math.sin(x * 5)); iv.push([CY - h * 1.05, CY + h]); }
  if (x > 0 && x < 1.0) iv.push([-9.25, -8.45]);
  return iv; };
const CTOP = CY + RY * 1.06, CBOT = CY - RY * 1.1;
export const T = {
  vent: [0, 1.25, -0.3], conduit: [0.0, -4.5, 0.02], chamber: [2.2, -8.4, 0.02], hot: [2.5, -14.5, 0.02], sinter: [-3.2, 0.2, 0.02], gravel: [-3.5, -1.8, 0.02],
  rhyo: [-3.5, -7, 0.02], deep: [0.0, -10.4, 0.02], pool: [-8, 0.3, -7], lodge: [-9, 3.5, -27], top: [0.6, 15, -0.3], foam: [0, 1.6, -0.2], rock: [0, 2.2, -0.3],
  walk: [4, 0.6, -11], seep: [-2.4, -4.5, 0.05], pocket: [2.0, -7.6, 0.02], water: [0, -2, 0.02],
};
export const CAMS = {
  hook: {pos: [2.5, 4.5, 27], look: [0.3, 7.5, -1], fov: 40},
  wide: {pos: [0.5, 2.5, 42], look: [0.6, 1.5, -2], fov: 40},
  cut: {pos: [1.4, -4.2, 23], look: [1.4, -5.4, -1], fov: 40},
  rain: {pos: [-0.6, 1.0, 25], look: [-0.4, -2.8, -1], fov: 40},
  heat: {pos: [1.6, -8.5, 21], look: [1.6, -10.2, -1], fov: 40},
  deep: {pos: [1.0, -8.0, 13], look: [1.0, -8.8, -0.5], fov: 40},
  press: {pos: [0.6, -4.8, 19.5], look: [0.6, -5.4, -0.5], fov: 40},
  boil: {pos: [1.2, -4.6, 22], look: [1.2, -5.2, -1], fov: 40},
  erupt: {pos: [0.4, 3.5, 44], look: [0.6, 3.5, -2], fov: 40},
  refill: {pos: [1.2, -3.8, 24], look: [1.2, -4.8, -1], fov: 40},
  soap: {pos: [-1.2, 3.4, 15], look: [0, 1.4, -2], fov: 40},
  end: {pos: [-4, 5.5, 36], look: [0, 6, -3], fov: 40},
  cover: {pos: [2.0, 5.5, 34], look: [0.4, 7.0, -1], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {...COL, plank: '#a77a4c', pipeC: '#6d7078'});
  const {add, box, cyl, blob, cloud, fir} = K;
  // вырезы среза по столбцам 0.1
  const holes = []; for (let i = 0; i < 260; i++) { const um = +(-1.0 + i * 0.02 + 0.01).toFixed(3); for (const [y0, y1] of cav(um)) holes.push({x0: um - 0.0099, x1: um + 0.0099, y0, y1}); }
  cutFace(K, LAYERS, base, -40, -1.0, [], 0, 0.25); cutFace(K, LAYERS, base, -1.0, 4.2, holes, 0, 0.02); cutFace(K, LAYERS, base, 4.2, 40, [], 0, 0.25);
  // задние стенки полостей (за срезом)
  add(new THREE.PlaneGeometry(0.66, 12.49), 'caveBack', 0, (-11.4 + 1.09) / 2, -0.016, {cast: false}); // канал: стенка вплотную к срезу, чтобы земля и бугор за ним не просвечивали
  box(3.9, CTOP - CBOT + 0.3, 0.04, 'caveBack', CX + 0.05, (CTOP + CBOT) / 2, -0.5, {r: 0.001, cast: false});
  box(1.2, 1.0, 0.04, 'caveBack', 0.5, -8.85, -0.5, {r: 0.001, cast: false});
  const pocket = add(new THREE.PlaneGeometry(1, 1), 'steamP', 0, 0, -0.42, {cast: false});
  // вода в канале и полости: меш с цветом по глубине (пересчёт по ключу состояния)
  const wGeo = new THREE.BufferGeometry(); const MAXW = 2 * 16 * 6;
  wGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(MAXW * 3), 3)); wGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(MAXW * 3), 3));
  const wMesh = new THREE.Mesh(wGeo, new THREE.MeshBasicMaterial({vertexColors: true})); wMesh.position.z = -0.01; wMesh.frustumCulled = false; scene.add(wMesh);
  const cBlue = new THREE.Color('#4fa6e6'), cWarm = new THREE.Color('#e8783c'), cWhite = new THREE.Color('#e9f2f6'), tmp = new THREE.Color();
  let wKey = '';
  const setWater = (L, Lc, heat, boil) => {
    const key = [L, Lc, heat, boil].map((v) => v.toFixed(4)).join('_'); if (key === wKey) return; wKey = key;
    const P = [], C = [];
    const col = (y) => { tmp.copy(cBlue).lerp(cWarm, 0.92 * heat * sm((-y - 3) / 6.5)).lerp(cWhite, 0.65 * boil); return [tmp.r, tmp.g, tmp.b]; };
    const rect = (x0, x1, y0, y1) => { if (y1 - y0 < 0.01) return; for (let i = 0; i < 16; i++) { const a = lerp(y0, y1, i / 16), b = lerp(y0, y1, (i + 1) / 16), ca = col(a), cb = col(b);
      for (const [x, y, c] of [[x0, a, ca], [x1, a, ca], [x1, b, cb], [x0, a, ca], [x1, b, cb], [x0, b, cb]]) { P.push(x, y, 0); C.push(...c); } } };
    rect(-0.34, 0.34, -11.3, L); rect(0.2, 3.85, CBOT - 0.1, Lc);
    const pa = wGeo.attributes.position, ca = wGeo.attributes.color; pa.array.fill(0); ca.array.fill(0); pa.array.set(P); ca.array.set(C); pa.needsUpdate = ca.needsUpdate = true; wGeo.setDrawRange(0, P.length / 3);
  };

  // земля, бугор гейзерита (полуконус за срезом) с оранжевым поясом, жерло
  { const gm = ground(K, S, 'grass', -60, 60, -60, 0.9), g = gm.geometry, pa = g.attributes.position, ix = g.index.array, keep = [];
    // под бугром земли нет: иначе её край просвечивает в канале тонкой линией
    for (let i = 0; i < ix.length; i += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += pa.getX(ix[i + k]) / 3; cz += pa.getZ(ix[i + k]) / 3; } if (cx * cx + cz * cz > 4.8 * 4.8) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
    g.setIndex(keep); }
  // без нижних крышек: они пересекали бы канал и просвечивали в нём линией
  cyl(RT, RB, HT - Y0, 'sinter', 0, (HT + Y0) / 2, 0, {seg: 24, ts: Math.PI / 2, tl: Math.PI, cast: false, open: true});
  add(new THREE.CircleGeometry(RT, 16, 0, Math.PI), 'sinter', 0, HT, 0, {rot: [-Math.PI / 2, 0, 0], cast: false});
  cyl(6.0, 7.6, 0.3, 'matO', 0, Y0 + 0.15, 0, {seg: 24, ts: Math.PI / 2, tl: Math.PI, cast: false, open: true});
  cyl(0.32, 0.32, 0.06, 'dark', 0, HT + 0.01, 0, {seg: 16, ts: Math.PI / 2, tl: Math.PI, cast: false});
  // мокрые бурые потёки по склону бугра
  { const r = rnd(7); for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + 0.25 + i / 6 * (Math.PI - 0.5), L = 4.6; const g = new THREE.Group(); g.position.set(0, 0, 0); g.rotation.y = a - Math.PI / 2; scene.add(g);
    const m = box(L, 0.04, 0.18 + r() * 0.12, i % 2 ? 'matY' : 'matO', RT + L / 2 + 0.05, (HT + Y0) / 2 + 0.06, 0, {parent: g, r: 0.01, cast: false}); m.rotation.z = -Math.atan2(HT - Y0, RB - RT); } }
  hills(K, 'hillMid', -59.5, -95, (x, z) => S(x, -60) + 6 * sm((-z - 60) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -92, -180, (x, z) => 3 + 16 * sm((-z - 92) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 3 * vnoise(x * 0.06, 3, z * 0.06), 6);
  // камни в породе (вне полостей)
  { const r = rnd(4); for (let i = 0, n = 0; i < 400 && n < 22; i++) { const x = lerp(-28, 28, r()), y = lerp(-15, -1.2, r()), rr = 0.12 + r() * 0.22; if (x > -1.3 && x < 4.4) continue; add(blob(rr, n, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); n++; } }
  // горячий источник с паром
  const PX = -8.5, PZ = -7;
  cyl(2.3, 2.5, 0.4, 'matO', PX, -0.05, PZ, {seg: 20, cast: false}); cyl(1.9, 1.9, 0.4, 'matY', PX, 0.0, PZ, {seg: 20, cast: false});
  cyl(1.5, 1.5, 0.4, 'pool', PX, 0.05, PZ, {seg: 20, cast: false}); cyl(0.8, 0.8, 0.4, 'poolDeep', PX, 0.09, PZ, {seg: 16, cast: false});
  const poolSmoke = K.smoke(PX + 0.3, 0.4, PZ, 6, 0.9);
  // мостки со скамейками
  const WZ = -11;
  box(36, 0.1, 1.4, 'wood', 0, 0.45, WZ, {r: 0.02}); for (const s of [-1, 1]) box(36, 0.07, 0.07, 'woodDark', 0, 1.0, WZ + s * 0.65, {r: 0.01});
  for (let x = -18; x <= 18; x += 2) for (const s of [-1, 1]) box(0.1, 1.1, 0.1, 'woodDark', x, 0.45, WZ + s * 0.65, {r: 0.01});
  for (const x of [-4.5, 5.5]) { box(1.5, 0.08, 0.42, 'bench', x, 0.95, WZ - 1.35, {r: 0.02}); box(1.5, 0.4, 0.07, 'bench', x, 1.2, WZ - 1.6, {r: 0.02}); for (const dx of [-0.6, 0.6]) box(0.08, 0.5, 0.36, 'woodDark', x + dx, 0.7, WZ - 1.35, {r: 0.01}); }
  // старая гостиница из брёвен
  { const g = new THREE.Group(); g.position.set(-9, S(-9, -27), -27); scene.add(g); house(K, 0, -2.5, 2.5, {parent: g, w: 9, wall: 'wood'}); }
  // ели, сухие стволы у бассейна
  { const r = rnd(9); let n = 0; for (let i = 0; i < 400 && n < 70; i++) { const x = lerp(-45, 45, r()), z = lerp(-14, -55, r()); if (x > -16 && x < -2 && z > -33 && z < -21) continue; if (Math.abs(z - WZ) < 2.5) continue; fir(x, S(x, z) - 0.1, z, 0.9 + r() * 0.9); n++; } }
  { const r = rnd(12); for (let i = 0; i < 6; i++) { const x = lerp(-14, 14, r()), z = lerp(-4.5, -9, r()); if (Math.abs(x) < 8) continue; cyl(0.06, 0.1, 2.4 + r(), 'birch', x, 1.1, z, {seg: 6, rot: [0, 0, (r() - 0.5) * 0.3]}); } }
  // валуны
  { const r = rnd(14); for (let i = 0; i < 9; i++) { const x = lerp(-16, 16, r()), z = lerp(-2, -9, r()); if (Math.abs(x) < 8.5) continue; add(blob(0.25 + r() * 0.35, 70 + i, 0.25, 1.3, 1.2, 0.7, 1), 'stone', x, S(x, z) + 0.05, z, {}); } }
  const clouds = [cloud(sky, -16, 26, -60, 3.0, 51), cloud(sky, 12, 30, -70, 3.4, 52), cloud(sky, 30, 24, -55, 2.4, 53)];

  // ── динамика: пузыри, шевроны давления, выплеск, столб, пар, капли, тепло, дождь, пена, камень
  const sph = (r, color, n, o = {}) => { const mat = new THREE.MeshBasicMaterial({color, ...o}); const L = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat); m.renderOrder = 8; m.frustumCulled = false; scene.add(m); L.push(m); } return L; };
  const bubs = sph(0.1, '#f6fafc', 26);
  const chev = []; { const mat = new THREE.MeshBasicMaterial({color: '#ffd04a'}); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 3), mat); m.rotation.x = Math.PI; m.renderOrder = 9; scene.add(m); chev.push(m); } }
  const splash = []; for (let i = 0; i < 7; i++) splash.push(add(blob(0.22, 80 + i, 0.2, 1.5), 'spray', 0, 0, 0, {cast: false}));
  const NCOL = 18, column = []; for (let i = 0; i < NCOL; i++) column.push(add(blob(1, 90 + i, 0.22, 1.4), 'spray', 0, 0, 0, {cast: false}));
  const stM = new THREE.MeshLambertMaterial({color: '#f3f0ea', transparent: true, opacity: 0.55, depthWrite: false});
  const steam = []; for (let i = 0; i < 8; i++) { const m = add(blob(1, 110 + i, 0.2, 1.5), 'smoke', 0, 0, 0, {material: stM, cast: false, recv: false}); m.renderOrder = 10; steam.push(m); }
  const drops = sph(0.09, '#dcebf3', 30);
  const heatP = sph(0.11, '#f08848', 16);
  const seep = sph(0.08, '#4f9be8', 16);
  const rainM = new THREE.MeshBasicMaterial({color: '#bcd3ec', transparent: true, opacity: 0.7, depthWrite: false});
  const rain = []; { const r = rnd(41); for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), rainM); m.userData = {x: lerp(-9, 9, r()), z: lerp(-0.5, -12, r()), o: r()}; m.renderOrder = 7; scene.add(m); rain.push(m); } }
  const foam = []; for (let i = 0; i < 9; i++) foam.push(add(blob(0.2 + (i % 3) * 0.06, 130 + i, 0.15, 1.5), 'white', 0, 0, 0, {cast: false}));
  const rock = add(blob(0.75, 150, 0.28, 1.2, 1.1, 0.85, 1), 'stone', 0, 0, -0.3, {});

  const animate = (q) => {
    const t = q.t ?? 0, lvl = q.lvl ?? 1, st = q.steam ?? 0, heat = q.heat ?? 0, bub = q.bub ?? 0, boil = q.boil ?? 0, pr = q.press ?? 0, pre = q.pre ?? 0, er = q.erupt ?? 0, rn = q.rain ?? 0, so = q.soap ?? 0, rk = q.rock ?? 0;
    const L = lerp(-11.3, 1.0, sm(lvl)), Lc = Math.min(L, CTOP - 0.05 - 1.0 * st);
    setWater(L, Lc, heat, boil);
    const pk = st > 0.01 && L > CBOT; pocket.visible = pk; if (pk) { const y0 = CTOP - 0.05 - 1.0 * st; pocket.scale.set(3.6, CTOP + 0.1 - y0, 1); pocket.position.set(CX + 0.03, (CTOP + 0.1 + y0) / 2, -0.42); }
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    poolSmoke(t, 0.8);
    // пузыри: канал и полость; boil — больше и быстрее
    const nb = Math.round(26 * Math.min(1, bub * 0.5 + boil));
    bubs.forEach((m, i) => { const inC = i % 3 !== 0, sp = 0.22 + 0.5 * boil, u = ((t * sp + i * 0.137) % 1 + 1) % 1;
      let x, y, top; if (inC) { x = 0.14 * Math.sin(i * 2.3 + t * 2); y = lerp(-11.1, L, u); top = L; } else { x = CX + (((i * 0.37) % 1) - 0.5) * 2.6; y = lerp(CBOT + 0.15, Lc, u); top = Lc; }
      m.position.set(x, y, -0.005); m.visible = i < nb && y < top - 0.08 && top > -11; { const k = Math.max(0.01, (0.6 + 0.6 * u) * (1 + 0.6 * boil)); m.scale.set(k, k, 0.03); } });
    // давление: шевроны вниз по каналу
    chev.forEach((m, i) => { const u = ((t * 0.35 + i / chev.length) % 1 + 1) % 1, y = lerp(Math.min(L, 0.6), -10.5, u); m.position.set(0, y, -0.004); m.visible = pr > 0.03 && L > -5; { const k = Math.max(0.01, sm(pr * 2) * (1 - sm((u - 0.85) / 0.15))); m.scale.set(k, k, 0.02); } });
    // выплеск у жерла
    splash.forEach((m, i) => { const u = ((t * 1.1 + i / splash.length) % 1 + 1) % 1; m.position.set(0.3 * Math.sin(i * 2.1) * u, HT + 0.05 + pre * 1.9 * Math.sin(u * Math.PI), -0.3 + 0.2 * Math.cos(i * 1.7) * u); m.visible = pre > 0.02; m.scale.setScalar(Math.max(0.01, pre * (0.8 + 0.4 * Math.sin(i)))); });
    // столб
    const H = 22 * sm(er); column.forEach((m, i) => { const u = (i + 0.5) / NCOL, w = 1 + 0.18 * Math.sin(t * 9 + i * 1.7);
      m.position.set(0.12 * Math.sin(t * 3 + i * 1.3) * u + 1.6 * u * u * sm(er), HT + u * H, -0.3); m.scale.set((0.32 + 0.85 * u) * w, (H / NCOL) * 0.95 + 0.25, (0.32 + 0.85 * u) * w); m.rotation.y = i + t; m.visible = H > 0.3; });
    steam.forEach((m, i) => { const u = ((t * 0.12 + i / steam.length) % 1 + 1) % 1; m.position.set(1.2 + u * 7 + 0.6 * Math.sin(i * 2), HT + H * 0.8 + u * 4 + i * 0.3, -1.2 - (i % 3) * 0.4); m.scale.setScalar(Math.max(0.01, (1.2 + u * 2.6) * sm(er * 1.4) * (1 - sm((u - 0.8) / 0.2)))); m.visible = er > 0.05; });
    drops.forEach((m, i) => { const u = ((t * 0.6 + i / drops.length) % 1 + 1) % 1, s = i % 2 ? 1 : -1, y0 = HT + H * (0.4 + 0.5 * ((i * 0.618) % 1)), R = 2.5 + 3.5 * ((i * 0.37) % 1);
      m.position.set(s * u * R + 1.2 * u * sm(er), lerp(y0, 0.6, u * u), -0.3 + 0.8 * Math.sin(i * 1.3) * u); m.visible = er > 0.12; m.scale.setScalar(1); });
    // тепло снизу
    heatP.forEach((m, i) => { const u = ((t * 0.22 + i / heatP.length) % 1 + 1) % 1, x = -2.6 + ((i * 0.618) % 1) * 7.5, y = lerp(-17, -11.8, u); m.position.set(x, y + 0.15 * Math.sin(u * 12 + i), 0.06); m.visible = heat > 0.03; m.scale.setScalar(Math.max(0.01, sm(heat * 2) * (1 - sm((u - 0.75) / 0.25)))); });
    // дождь и просачивание
    rain.forEach((m) => { const u = (m.userData.o + t * 0.9) % 1; m.position.set(m.userData.x - u * 0.6, lerp(11, 0.3, u), m.userData.z); m.visible = rn > 0.05; m.scale.setScalar(Math.max(0.01, rn)); });
    seep.forEach((m, i) => { let x = -5.5 + i * 0.75; if (x > -0.6 && x < 0.6) x += 1.4; const u = ((t * 0.16 + i * 0.37) % 1 + 1) % 1, y = lerp(-0.1, -6.6, u); m.position.set(x, y + 0.08 * Math.sin(u * 20 + i), 0.06); m.visible = rn > 0.05; m.scale.setScalar(Math.max(0.01, sm(rn * 1.5) * (1 - sm((u - 0.85) / 0.15)))); });
    // пена у жерла
    foam.forEach((m, i) => { const a = i * 2.4, rr = 0.15 + (i % 3) * 0.17; m.position.set(Math.cos(a) * rr, HT + 0.08 + (i % 3) * 0.12 + 0.03 * Math.sin(t * 3 + i), -0.3 + Math.sin(a) * rr * 0.6); m.visible = so > 0.02; m.scale.setScalar(Math.max(0.01, sm(so * 1.6 - (i % 3) * 0.2))); });
    // камень падает на жерло
    rock.visible = rk > 0.01; rock.position.set(0, lerp(14, HT + 0.55, sm(rk)), -0.3); rock.rotation.set(rk * 3, rk * 2, 0);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
