// @ts-nocheck
// Мир «Курон / озеро Решен» (17.12): альпийская долина вдоль −z, срез по z = 0. В долине деревня с церковью
// и колокольней (XIV в.), два маленьких озера в глубине; в конце долины (z ≈ −92) поднимается плотина, за ней долина
// падает к ГЭС. Слева — полка склона, куда переезжает новая деревня. 1 ед. ≈ 2 м.
// q: w — уровень воды 0 (два озерца) … 1 (озеро выше крыш), dam — плотина вырастает, demo — дома сносят,
// bell — колокола на месте (1) / сняты (0), ice — лёд, trail — следы по льду к башне, flow — ГЭС работает,
// nv — новая деревня на полке, hl — подсветка фундаментов.
// Каркас — vajont.ts (рельеф + срез + вода спереди), окрестности — свои.
import * as THREE from 'three';
import {makeKit, house, rnd, sm, lerp, hash3, vnoise, hills} from '../kit';

const HW = 30, BOT = -12, WLA = -0.5, WLB = 8, TX = 3, TZ = -16, DZ = -90;
const smin = (a, b, k = 2) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
const splus = (v, k = 1.5) => k * Math.log(1 + Math.exp(v / k));
const floorY = (z) => (z < -94 ? -10 * sm((-z - 94) / 16) : 0);
const lakes = [[-12, -58, 9], [10, -76, 8]];
export function S(x, z) {
  const f = floorY(z), left = x < 0, a = Math.max(0, Math.abs(x) - HW);
  const reg = 1.25 * a;
  const bench = smin(1.2 * a, 10 + 0.06 * a, 1) + 1.3 * splus(a - 17);
  const bz = left ? sm((-z - 6) / 6) * (1 - sm((-z - 62) / 8)) : 0;
  const wall = lerp(reg, bench, bz);
  const R = 44 + 10 * Math.sin(z * 0.045 + (left ? 0.5 : 2.4)) + 14 * vnoise(x * 0.04, 3, z * 0.04);
  let y = f + smin(wall, R, 3);
  y += sm((-z - 148) / 22) * (40 + 12 * vnoise(x * 0.05, 1, z * 0.05)) * (1 - 0.6 * sm((Math.abs(x) - 60) / 30));
  y += 0.12 * 2 * (vnoise(x * 0.25, 1, z * 0.25) - 0.5);
  y += sm((a - 2) / 4) * 1.6 * (vnoise(x * 0.12, 2, z * 0.12) - 0.5);
  for (const [lx, lz, r] of lakes) y -= 1.9 * sm(1 - Math.hypot(x - lx, (z - lz) * 0.8) / r);
  return y;
}

export const T = {
  tower: [TX, 12.4, TZ], belfry: [TX, 11.4, TZ + 1.5], church: [TX + 5, 4.6, TZ + 1.5], found: [-4, 0.4, -8], fields: [-16, 0.2, -36],
  lake1: [-12, 0, -58], lake2: [10, 0, -76], dam: [0, 11, -91], station: [12, -5.5, -116], newv: [-44, 12, -30], ice: [-10, 8.2, -8],
  water: [14, 8, -6], rubble: [6, 0.6, -6],
};
export const CAMS = {
  cut: {pos: [1, 9, 34], look: [2, 2, -14], fov: 40},
  cut2: {pos: [-3, 9, 44], look: [1, 2, -14], fov: 40},
  wide: {pos: [4, 34, 64], look: [0, 2, -42], fov: 40},
  vil: {pos: [16, 14, 22], look: [3, 2, -20], fov: 40},
  church: {pos: [18, 9, 8], look: [4, 5, -16], fov: 40},
  lakes: {pos: [22, 50, 6], look: [0, 0, -64], fov: 40},
  dam: {pos: [34, 42, -36], look: [4, 2, -98], fov: 40},
  station: {pos: [22, 27, -84], look: [12, -7, -118], fov: 40},
  vil2: {pos: [-14, 18, 26], look: [2, 2, -22], fov: 40},
  newv: {pos: [-12, 22, 18], look: [-38, 9, -30], fov: 40},
  flood: {pos: [-8, 30, 52], look: [2, 4, -36], fov: 40},
  ice: {pos: [-20, 13, 20], look: [2, 7, -14], fov: 40},
  bel: {pos: [11, 13.5, -3], look: [TX, 11.6, TZ], fov: 40},
  drain: {pos: [14, 9, 14], look: [2, 0.5, -14], fov: 40},
  cover: {pos: [16, 12, 14], look: [TX, 8, TZ], fov: 40},
  midEnd: {pos: [TX + 30 * Math.sin((-10 * Math.PI) / 180), 12, TZ + 30 * Math.cos((-10 * Math.PI) / 180)], look: [TX, 5, TZ], fov: 42},
};
export const ORBITS = {
  hook: {c: [TX, 6, TZ], r: [30, 26], h: [8, 5], a: [-80, 20], fov: 42},
  mid: {c: [TX, 5, TZ], r: [36, 30], h: [12, 7], a: [70, -10], fov: 42},
  fin: {c: [TX, 6, TZ], r: [26, 30], h: [5, 8], a: [20, -80], fov: 42},
};

const C3 = (h) => new THREE.Color(h);
export function build(scene, sky) {
  const Kt = makeKit(scene, {concrete: '#d6d0c2', stone: '#d8d0c0', wallB: '#f1d9b8', wallC: '#e8e4da', leafDark: '#3f7a5c', leaf: '#5f9a55',
    rubble: '#b7ad9c', found: '#9d9486', bronze: '#9a7440', hillFar: '#b8c4d6', hillMid: '#9fb3a8', pylon: '#8c929a', water: '#3f8fbf'});
  const {add, box, cyl, blob, cloud, M} = Kt;
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const tmp = new THREE.Color();

  // ── цвета рельефа: поля полосами в долине, луга, лес, скалы, снег на вершинах
  const cF = ['#b9c46a', '#8fb25a', '#d2c27a', '#a3bf66', '#c7b468'].map(C3), cMeadow = C3('#8cb562'), cForest = C3('#4f8a5a'), cRock = C3('#a49d93'), cSnow = C3('#f3f5f8'), cRoad = C3('#d6cab0'), cShore = C3('#a99f8a');
  const roadX = (z) => -7 + 2.5 * Math.sin(z * 0.05);
  const topCol = (x, y, z) => {
    const n = vnoise(x * 0.3, y * 0.3, z * 0.3) - 0.5, a = Math.abs(x) - HW;
    if (y > 31 + n * 8) return cSnow;
    if (y > 24 + n * 6) return tmp.copy(cRock).lerp(cMeadow, 0.2 + n);
    if (a < 1 && z > -93 && y < 1) {
      if (Math.abs(x - roadX(z)) < 0.8) return cRoad;
      for (const [lx, lz, r] of lakes) if (Math.hypot(x - lx, (z - lz) * 0.8) < r * 0.75) return cShore;
      return tmp.copy(cF[Math.floor(hash3(Math.floor(x / 7), Math.floor(z / 4.5), 3) * 5)]).lerp(cMeadow, 0.15 + 0.3 * n);
    }
    if (y < 11 && a < 18 && x < 0 && z < -8 && z > -60) return tmp.copy(cMeadow).lerp(cF[1], 0.4 + n);
    return tmp.copy(cForest).lerp(cMeadow, 0.25 + n * 0.7);
  };
  // разрез: слои (почва, галька, ил, песчаник, скала) — текстура полос с чёткими границами
  const bandTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 512; const g = cv.getContext('2d');
    ['#a9a49a', '#c9b48e', '#b6a88a', '#d9c9a2', '#9a8f80', '#c4b28c', '#b9ab90', '#a39c92'].forEach((c, k) => { g.fillStyle = c; g.fillRect(0, 512 - (k + 1) * 64, 4, 64); g.fillStyle = 'rgba(80,70,60,0.35)'; g.fillRect(0, 512 - k * 64 - 4, 4, 4); });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const VS = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, map: bandTex});
  const cSoil = C3('#7e5a44'), cW = C3('#ffffff'), cDeep = C3('#b8b0a6');
  const meshFrom = (P, Cl, mat, uvY = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); if (uvY) { const U = []; for (let k = 0; k < P.length; k += 3) U.push(0.5, (P[k + 1] + 0.12 * P[k]) / 16); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); } g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
  // земля: сетка
  {
    const X0 = -100, X1 = 100, Z0 = -170, Z1 = 0, st = 1, nx = (X1 - X0) / st, nz = (Z1 - Z0) / st, V = [], Cv = [], P = [], Cl = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * st, z = Z1 - j * st, y = S(x, z); V.push([x, y, z]); const c = topCol(x, y, z); Cv.push([c.r, c.g, c.b]); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; for (const v of [a, b, c, b, d, c]) { P.push(...V[v]); Cl.push(...Cv[v]); } }
    const m = meshFrom(P, Cl, VM); m.receiveShadow = true; m.castShadow = true; scene.add(m);
  }
  // срез спереди
  {
    const P = [], Cl = [], st = 0.5;
    for (let x = -100; x < 100 - 1e-6; x += st) {
      const xs = [x, x + st], H = xs.map((u) => S(u, 0)), ny = Math.max(1, Math.ceil((Math.max(...H) - BOT) / 0.4));
      for (let j = 0; j < ny; j++) for (const [k, jj] of [[0, j], [1, j], [1, j + 1], [0, j], [1, j + 1], [0, j + 1]]) {
        const y = lerp(BOT, H[k], jj / ny); P.push(xs[k], y, 0);
        const c = H[k] - y < 0.35 ? cSoil : y < BOT + 3 ? tmp.copy(cW).lerp(cDeep, sm((BOT + 3 - y) / 3)) : cW; Cl.push(c.r, c.g, c.b);
      }
    }
    const m = meshFrom(P, Cl, VS, true); m.receiveShadow = true; scene.add(m);
  }
  hills(Kt, 'hillMid', -168, -215, (x, z) => 50 + 16 * sm((-z - 168) / 30) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 5 * vnoise(x * 0.08, 0, z * 0.08), 3);
  hills(Kt, 'hillFar', -205, -300, (x, z) => 60 + 45 * sm((-z - 205) / 60) * (0.55 + 0.45 * Math.sin(x * 0.035 + 2.5)) + 6 * vnoise(x * 0.05, 3, z * 0.05), 6);
  // снежные шапки дальнего хребта
  { const r = rnd(9); for (let k = 0; k < 9; k++) { const x = -110 + k * 27 + (r() - 0.5) * 10, z = -262 - r() * 20; add(new THREE.ConeGeometry(14 + r() * 6, 22 + r() * 10, 6), 'snow', x, 100 + r() * 8, z, {cast: false, recv: false, rot: [0, r() * 3, 0]}); } }

  // ── ели на склонах (одна гранёная «ёлка» — инстансы)
  {
    const prof = [[0.001, 0], [0.12, 0], [0.12, 0.5], [1.0, 0.5], [0.45, 1.5], [0.8, 1.5], [0.3, 2.4], [0.55, 2.4], [0.001, 3.3]].map(([a, b]) => new THREE.Vector2(a, b));
    const g = new THREE.LatheGeometry(prof, 7); g.computeVertexNormals();
    const r = rnd(41), mats = [];
    for (let k = 0; k < 4000 && mats.length < 2600; k++) {
      const x = lerp(-95, 95, r()), z = lerp(-1, -165, r()), y = S(x, z);
      if (Math.abs(x) < HW + 1.5 && z > -93) continue;                    // не в долине
      if (y > 24 + (hash3(k, 1, 3) - 0.5) * 5 || y < 9.2) continue;      // не выше леса и не под водой
      if (x < -38 && x > -50 && z < -12 && z > -50 && y < 12.5) continue; // полка новой деревни
      if (Math.abs(x) < 18 && z < -93 && z > -140) continue;             // долина ГЭС
      const s = 1.1 + 0.6 * r(), mm = new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.1, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 3), new THREE.Vector3(s, s * (0.9 + 0.3 * r()), s));
      mats.push(mm);
    }
    const im = new THREE.InstancedMesh(g, M('leafDark'), mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }

  // ── колокольня (XIV в.): ствол, ярус звона с проёмами, шатёр; колокола
  const TW = 3.0, TH = 10.4;
  box(TW, TH + 0.2, TW, 'stone', TX, TH / 2 - 0.1, TZ, {r: 0.04});
  box(TW + 0.3, 0.3, TW + 0.3, 'stone', TX, TH + 0.05, TZ, {r: 0.04});                // карниз
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.7, 2.4, 0.7, 'stone', TX + sx * (TW / 2 - 0.35), TH + 1.4, TZ + sz * (TW / 2 - 0.35), {r: 0.03});
  for (const [ax, az] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) box(ax ? 0.3 : 0.3, 2.4, 0.3, 'stone', TX + ax * (TW / 2 - 0.15), TH + 1.4, TZ + az * (TW / 2 - 0.15), {r: 0.03});
  box(TW + 0.2, 0.5, TW + 0.2, 'stone', TX, TH + 2.85, TZ, {r: 0.04});
  add(new THREE.ConeGeometry(2.35, 4.8, 4), 'roof', TX, TH + 3.1 + 2.4, TZ, {rot: [0, Math.PI / 4, 0], mat: {}});
  box(0.08, 0.9, 0.08, 'dark', TX, TH + 8.2, TZ, {r: 0.02}); box(0.5, 0.08, 0.08, 'dark', TX, TH + 8.3, TZ, {r: 0.02});
  // окошки-бойницы ниже (выступают на 0.15)
  for (const y of [4.5, 7.5]) for (const [ax, az] of [[0, 1], [1, 0], [-1, 0]]) box(ax ? 0.3 : 0.4, 1.0, ax ? 0.4 : 0.3, 'dark', TX + ax * TW / 2, y, TZ + az * TW / 2, {r: 0.02});
  const bells = [];
  for (const dx of [-0.6, 0.6]) { const g = new THREE.Group(); g.position.set(TX + dx, TH + 1.6, TZ); scene.add(g); const pr = [[0.001, -0.6], [0.42, -0.6], [0.36, -0.45], [0.27, 0], [0.22, 0.25], [0.001, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)); add(new THREE.LatheGeometry(pr, 10), 'bronze', 0, 0, 0, {parent: g, mat: {metal: 0.4, rough: 0.5}}); bells.push(g); }
  // неф церкви (сносят)
  const church = new THREE.Group(); church.position.set(TX + 4.8, S(TX + 4.8, TZ), TZ); scene.add(church);
  {
    box(7, 4.6, 4.6, 'wallC', 0, 2.3, 0, {parent: church, r: 0.04});
    const sh = new THREE.Shape(); sh.moveTo(-2.7, 0); sh.lineTo(2.7, 0); sh.lineTo(0, 2.2); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, {depth: 7.4, bevelEnabled: false}); rg.rotateY(Math.PI / 2); rg.translate(-3.7, 4.6, 0); add(rg, 'roof', 0, 0, 0, {parent: church});
    for (let k = 0; k < 3; k++) box(0.6, 1.5, 0.3, 'glass', -2 + k * 2, 2.6, 2.32, {parent: church, mat: {emissive: 1, win: 1, ei: 0.7}, cast: false, r: 0.02});
    box(1.2, 2.2, 0.3, 'door', 3.55, 1.1, 0, {parent: church, rot: [0, Math.PI / 2, 0], r: 0.02});
  }

  // ── деревня: дома, фундаменты, завалы, деревья
  const HOUSES = [], TREES = [], r = rnd(77);
  const fmat = M('found');
  const addFound = (x, y, z, w, d, ry, parent = scene) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    for (const s of [-1, 1]) { box(w, 0.5, 0.22, 'found', 0, 0.12, s * d / 2, {parent: g, r: 0.03}); box(0.22, 0.5, d - 0.22, 'found', s * (w / 2 - 0.11), 0.12, 0, {parent: g, r: 0.03}); }
    // ступени у входа
    for (let k = 0; k < 3; k++) box(1.0, 0.18, 0.35, 'found', -w / 4, 0.05 + k * 0.17, d / 2 + 0.7 - k * 0.3, {parent: g, r: 0.03});
    return g;
  };
  {
    const sc = 0.6, walls = ['wall', 'wallB', 'wallC'];
    for (let row = 0; row < 9; row++) for (let c = 0; c < 12; c++) {
      const x = -24 + c * 4.4 + (r() - 0.5) * 1.4 + (row % 2) * 2, z = -4.5 - row * 4.6 + (r() - 0.5) * 1.2;
      if (Math.abs(x - roadX(z)) < 2.2) continue;
      if (Math.abs(x - (TX + 2.5)) < 7.5 && Math.abs(z - TZ) < 4.8) continue;
      if (r() < 0.25) { if (r() < 0.6) { const tg = new THREE.Group(); tg.position.set(x, S(x, z) - 0.05, z); tg.scale.setScalar(1 + 0.4 * r()); scene.add(tg); add(new THREE.CylinderGeometry(0.1, 0.14, 1, 5).translate(0, 0.5, 0), 'trunk', 0, 0, 0, {parent: tg}); add(blob(0.9, 300 + c + row * 7, 0.22, 1.3, 1, 1.15, 1).translate(0, 1.6, 0), r() < 0.5 ? 'leaf' : 'leafDark', 0, 0, 0, {parent: tg}); TREES.push({g: tg, s0: tg.scale.x, ord: hash3(c, row, 5)}); } continue; }
      const y = S(x, z), ry = (r() - 0.5) * 0.35;
      addFound(x, y - 0.1, z, 4.6 * sc + 0.45, 3.2 * sc + 0.45, ry);
      const g = new THREE.Group(); g.position.set(x, y + 0.02, z); g.rotation.y = ry; g.scale.setScalar(sc); scene.add(g);
      house(Kt, 0, -1.6, 1.6, {parent: g, w: 4.6, wall: walls[(c + row) % 3]});
      const rb = add(blob(1, 700 + c + row * 13, 0.35, 1.6, 1.25, 0.38, 0.95), 'rubble', x, y + 0.05, z, {});
      HOUSES.push({g, rb, s0: g.scale.x, ord: hash3(c, row, 9), x, y, z});
    }
    const rb = add(blob(1, 999, 0.35, 1.6, 3.2, 0.5, 2.0), 'rubble', church.position.x, church.position.y + 0.05, TZ, {});
    addFound(church.position.x, church.position.y - 0.1, TZ, 7.5, 5.1, 0);
    HOUSES.push({g: church, rb, s0: 1, ord: 0.97});
    // якорь подписи «ступени»: ближайший к виду drain дом
    { let best = null, bd = 1e9; HOUSES.forEach((h) => { if (h.x === undefined) return; const d = Math.hypot(h.x - 4, h.z + 8); if (d < bd) { bd = d; best = h; } }); if (best) { T.found = [best.x - 0.8, best.y + 0.3, best.z + 1.6]; T.rubble = [best.x, best.y + 0.5, best.z]; } }
  }
  // новая деревня на полке склона
  const NEWV = [];
  { const r2 = rnd(5); for (let k = 0; k < 9; k++) { const x = -40.5 - (k % 3) * 3.6 + (r2() - 0.5), z = -16 - Math.floor(k / 3) * 9 - (k % 3) * 2.5 + (r2() - 0.5) * 2, y = Math.min(S(x - 1, z), S(x + 1, z), S(x, z - 1), S(x, z + 1));
    const g = new THREE.Group(); g.position.set(x, y - 0.05, z); g.rotation.y = 0.15 * (r2() - 0.5); g.scale.setScalar(0.6); scene.add(g); house(Kt, 0, -1.6, 1.6, {parent: g, w: 4.6, wall: ['wall', 'wallB', 'wallC'][k % 3]}); NEWV.push({g, y0: g.position.y, ord: k / 9}); } }

  // ── плотина в конце долины (выезжает из-под земли), ГЭС ниже
  const DAM = new THREE.Group(); scene.add(DAM);
  {
    const sh = new THREE.Shape(); sh.moveTo(DZ, -0.5); sh.lineTo(DZ - 1.6, 11); sh.lineTo(DZ - 2.8, 11); sh.lineTo(DZ - 4.6, -0.5); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: 100, bevelEnabled: false}); g.rotateY(-Math.PI / 2); // (z,y) → x
    g.translate(50, 0, 0);
    const m = add(g, 'concrete', 0, 0, 0, {parent: DAM}); m.userData.g = g;
    for (let k = -4; k <= 4; k++) { cyl(0.05, 0.05, 0.9, 'dark', k * 6, 11.45, DZ - 2.2, {parent: DAM, seg: 5}); box(0.2, 0.14, 0.2, 'lamp', k * 6, 11.95, DZ - 2.2, {parent: DAM, mat: {emissive: 1, win: 1, ei: 0.6}, cast: false}); }
    box(60, 0.25, 0.12, 'stone', 0, 11.15, DZ - 1.65, {parent: DAM, r: 0.03}); box(60, 0.25, 0.12, 'stone', 0, 11.15, DZ - 2.75, {parent: DAM, r: 0.03});
    // водозабор (башенка у плотины)
    box(2.2, 5, 2.2, 'concrete', 12, 8.6, DZ + 1.4, {parent: DAM, r: 0.05}); box(2.6, 0.3, 2.6, 'roof', 12, 11.2, DZ + 1.4, {parent: DAM, r: 0.04});
  }
  // ГЭС: здание, напорная труба, отводящий канал, опоры ЛЭП
  const SX = 12, SZ = -116, SY = S(SX, SZ), STN = new THREE.Group(); scene.add(STN);
  const lit = new THREE.MeshStandardMaterial({color: '#ffd98a', emissive: '#ffcf70', emissiveIntensity: 0});
  {
    box(9, 5, 5.5, 'wallC', SX, SY + 2.5, SZ, {r: 0.05, parent: STN}); box(9.6, 0.4, 6.1, 'roof', SX, SY + 5.1, SZ, {r: 0.05, parent: STN});
    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(1.1, 2.2, 0.2), 'glass', SX - 3.2 + k * 2.1, SY + 2.8, SZ + 2.78, {material: lit, cast: false, parent: STN});
    for (let k = 0; k < 2; k++) add(new THREE.BoxGeometry(0.2, 2.2, 1.1), 'glass', SX + 4.52, SY + 2.8, SZ - 1.2 + k * 2.4, {material: lit, cast: false, parent: STN});
  }
  const pen = []; for (let k = 0; k <= 12; k++) { const z = lerp(DZ - 3.6, SZ + 3.4, k / 12); pen.push([SX, Math.max(S(SX, z), SY + 1) + 0.8 + (k === 0 ? 2.5 : 0), z]); }
  pen[pen.length - 1][1] = SY + 1.6;
  const penM = Kt.pipe(pen, 0.6, 'metal', {bend: 1.5, parent: STN}); const penC = penM.userData.curve;
  const pulses = []; for (let k = 0; k < 7; k++) { const m = add(new THREE.TorusGeometry(0.66, 0.1, 6, 16), 'water', 0, 0, 0, {mat: {emissive: 1, ei: 0.4}, cast: false}); pulses.push(m); }
  const chan = new THREE.Mesh(new THREE.PlaneGeometry(3, 34).rotateX(-Math.PI / 2), M('water', {water: 1, opacity: 0.9, smooth: true}));
  chan.position.set(SX + 1, SY + 0.35, SZ - 19.5); chan.renderOrder = 5; STN.add(chan);
  const pyl = [];
  { const ps = [[SX + 10, SZ + 2], [SX + 26, SZ + 10], [SX + 42, SZ + 18]];
    ps.forEach(([x, z]) => { const y = S(x, z), g = new THREE.Group(); g.position.set(x, y - 0.2, z); STN.add(g); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.12, 0.28, 9, 4).translate(s * 0.8, 4.5, 0).rotateZ(-s * 0.08), 'pylon', 0, 0, 0, {parent: g}); box(4.2, 0.25, 0.25, 'pylon', 0, 8.4, 0, {parent: g, r: 0.03}); box(3, 0.22, 0.22, 'pylon', 0, 6.6, 0, {parent: g, r: 0.03}); g.rotation.y = -0.45; pyl.push([x, y + 8.4, z]); });
    for (let k = 0; k < pyl.length - 1; k++) for (const o of [-1.8, 1.8]) { const a = pyl[k], b = pyl[k + 1], c = Math.cos(-0.45), s = Math.sin(-0.45); const A = [a[0] + o * c, a[1], a[2] - o * s], B = [b[0] + o * c, b[1], b[2] - o * s];
      Kt.tube([A, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 1.2, (A[2] + B[2]) / 2], B], 0.07, 'dark', {n: 16, rs: 4, cast: false, parent: STN}); } }

  // ── вода: поверхность (горизонтальная), передняя грань, лёд, следы
  const WM = M('water', {water: 1, opacity: 0.86, smooth: true}), WF = new THREE.MeshStandardMaterial({color: '#4f9fc8', transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.4, side: THREE.DoubleSide});
  const water = new THREE.Mesh(new THREE.PlaneGeometry(150, 91.6).rotateX(-Math.PI / 2), WM); water.position.set(0, WLA, -45.8); water.renderOrder = 5; water.receiveShadow = true; scene.add(water);
  const WNX = 200, fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(WNX * 18), 3));
  const wface = new THREE.Mesh(fG, WF); wface.renderOrder = 6; scene.add(wface);
  const iceM = new THREE.MeshStandardMaterial({color: '#e8f0f4', emissive: '#dfe9f0', emissiveIntensity: 0.15, roughness: 0.7, transparent: true, opacity: 0, depthWrite: false});
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(150, 91.6).rotateX(-Math.PI / 2), iceM); ice.position.set(0, WLB + 0.15, -45.8); ice.renderOrder = 7; scene.add(ice);
  // следы по льду: от берега слева к башне
  const fpG = new THREE.CircleGeometry(0.3, 8).rotateX(-Math.PI / 2), NFP = 80;
  const fp = new THREE.InstancedMesh(fpG, new THREE.MeshStandardMaterial({color: '#7f97ad', roughness: 1, transparent: true, opacity: 0.95, depthWrite: false}), NFP); fp.renderOrder = 8; scene.add(fp);
  { const a = new THREE.Vector3(-30, WLB + 0.3, -9), b = new THREE.Vector3(TX - 1.9, WLB + 0.3, TZ + 1.2), m = new THREE.Matrix4();
    for (let k = 0; k < NFP; k++) { const u = k / (NFP - 1), p = a.clone().lerp(b, u); p.z += 1.6 * Math.sin(u * 3.1); p.x += (k % 2 ? 0.25 : -0.25); m.makeTranslation(p.x, p.y, p.z); fp.setMatrixAt(k, m); } }

  const clouds = [cloud(sky, -70, 70, -150, 6, 51), cloud(sky, -10, 78, -170, 7, 52), cloud(sky, 50, 66, -140, 5.5, 53), cloud(sky, 95, 74, -160, 6.2, 54)];

  // ── анимация
  const fpp = fG.attributes.position, tv = new THREE.Vector3();
  const animate = (q) => {
    const t = q.t ?? 0;
    if (scene.fog) { scene.fog.near = 90; scene.fog.far = 340; }
    clouds.forEach((g, k) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * k); });
    const w = q.w ?? 1, WL = lerp(WLA, WLB, w);
    water.position.y = WL; water.visible = true;
    for (let i = 0; i < WNX; i++) {
      const x0 = lerp(-100, 100, i / WNX), x1 = lerp(-100, 100, (i + 1) / WNX), b0 = Math.min(S(x0, 0), WL), b1 = Math.min(S(x1, 0), WL);
      [[x0, b0], [x1, b1], [x1, WL], [x0, b0], [x1, WL], [x0, WL]].forEach(([x, y], k) => fpp.setXYZ(i * 6 + k, x, y, 0.03));
    }
    fpp.needsUpdate = true; fG.computeVertexNormals(); fG.computeBoundingSphere(); wface.visible = WL > 0.05;
    // лёд
    { const k = sm(q.ice ?? 0); iceM.opacity = 0.93 * k; ice.visible = k > 0.01; ice.position.y = WL + 0.15; WM.opacity = 0.86 * (1 - 0.5 * k); iceM.transparent = k < 0.999; iceM.depthWrite = k >= 0.999; }
    { const k = q.trail ?? 0; fp.count = Math.max(0, Math.min(NFP, Math.floor(NFP * k))); fp.visible = fp.count > 0; }
    // плотина
    { const k = sm(q.dam ?? 1); DAM.position.y = lerp(-12, 0, k); DAM.visible = k > 0.005; const ks = sm(((q.dam ?? 1) - 0.5) / 0.5); STN.position.y = lerp(-9.5, 0, ks); STN.visible = ks > 0.005; }
    // ГЭС
    { const f = sm(q.flow ?? 1); lit.emissiveIntensity = 1.4 * f; chan.visible = f > 0.01; chan.material.opacity = 0.9 * f;
      pulses.forEach((m, k) => { const u = ((t * 0.18 + k / pulses.length) % 1 + 1) % 1; penC.getPointAt(u, tv); m.position.copy(tv); m.position.y += STN.position.y; const tg = penC.getTangentAt(u); m.lookAt(tv.clone().add(tg)); m.visible = f > 0.05 && STN.visible; m.scale.setScalar(0.4 + 0.6 * f); }); }
    // колокола: сняты — уезжают вниз внутрь башни
    { const b = q.bell ?? 0; bells.forEach((g, k) => { g.position.y = TH + 1.6 - (1 - sm(b)) * 9; g.visible = b > 0.02; }); }
    // снос: дом складывается и прячется, растёт завал
    { const dm = q.demo ?? 1;
      HOUSES.forEach((h) => { const k = sm((dm * 1.35 - h.ord) / 0.35); h.g.scale.set(h.s0, h.s0 * (1 - 0.8 * k), h.s0); h.g.rotation.z = 0.12 * k; h.g.visible = k < 0.96; const kr = sm((k - 0.4) / 0.6); h.rb.visible = kr > 0.01; h.rb.scale.set(kr, kr, kr); });
      TREES.forEach((h) => { const k = sm((dm * 1.35 - h.ord) / 0.35); h.g.scale.setScalar(h.s0 * Math.max(0.001, 1 - k)); h.g.visible = k < 0.98; }); }
    // новая деревня
    { const nv = q.nv ?? 1; NEWV.forEach((h) => { const k = sm((nv * 1.4 - h.ord) / 0.4); h.g.position.y = h.y0 - (1 - k) * 5; h.g.visible = k > 0.01; }); }
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
