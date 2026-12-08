// @ts-nocheck
// Мир «Топ-5 извержений» (08.12, по структуре dyuny): пять вулканов вдоль берега, море спереди (+z).
// Масштаб условный. Справа налево (по ходу отсчёта): 5 Хунга-Тонга (подводный, два островка, столб и кольцо волны),
// 4 Пинатубо (зелёный конус, «зонтик» пепла), 3 Кракатау (остров, 2/3 уходит под воду), 2 Новарупта + Катмай
// (извергается маленькая, проваливается соседняя заснеженная гора, пунктир «подземный ход»), 1 Тамбора (верх исчезает,
// линейка «было/стало», деревня у подножия, поля под снегом — год без лета).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise, house} from '../kit';

export const NEAR = 0.5;
// x, z — центр; R — радиус подножия; H — вершина; Hc — высота среза (кратер/кальдера); p — вогнутость склона
const V = {
  v1: {x: -130, z: -22, R: 48, H: 56, Hc: 38, cr: 9, cd: 6, p: 1.9, seg: 18},
  v2: {x: -20, z: -16, R: 30, H: 40, Hc: 28, cr: 6, cd: 4, p: 1.7, seg: 16},
  nv: {x: 12, z: 4, R: 9, H: 4.5, Hc: 4.5, cr: 2.2, cd: 1.2, p: 1.3, seg: 12},
  v4: {x: 70, z: -8, R: 34, H: 30, Hc: 30, cr: 5, cd: 3, p: 1.6, seg: 16},
  v3: {x: 24, z: 40, R: 20, H: 15, Hc: 15, cr: 0.6, cd: 0, p: 1.4, seg: 15},
  v5: {x: 125, z: 44, R: 7, H: 2.6, Hc: 2.6, cr: 0.5, cd: 0, p: 1.2, seg: 10},
};
const SHORE = 10;
const coneY = (c, r) => (r >= c.R ? -3 : -3 + (c.H + 3) * Math.pow(1 - r / c.R, c.p));
const rAt = (c, y) => c.R * (1 - Math.pow((y + 3) / (c.H + 3), 1 / c.p)); // радиус склона на высоте y
const base = (x, z) => {
  const land = 1.2 + 0.7 * vnoise(x * 0.06, 0, z * 0.06) + 6 * sm((-z - 40) / 40) * (0.6 + 0.4 * vnoise(x * 0.03, 1, 0)) + 10 * sm((-z - 90) / 40);
  return lerp(land, -4.5 - 2 * vnoise(x * 0.05, 2, z * 0.05), sm((z - SHORE) / 12));
};
export const G = (x, z) => base(x, z);

const v1top = V.v1.H, v1rim = V.v1.Hc;
export const T = {
  top1: [V.v1.x, v1top, V.v1.z], rim1: [V.v1.x + 6, v1rim, V.v1.z + 4], vil: [-68, 2.5, 4], field: [-66, 1.6, -2],
  top2: [V.v2.x, V.v2.H - 2, V.v2.z], cal2: [V.v2.x, V.v2.Hc - 2, V.v2.z], nov: [V.nv.x, 4, V.nv.z], path2: [-4, 2, -4],
  top3: [V.v3.x - 4, 12, V.v3.z], isl3: [V.v3.x + 10, 4, V.v3.z + 6], ring3: [V.v3.x + 30, 0.3, V.v3.z + 30],
  top4: [V.v4.x, V.v4.H, V.v4.z], umb4: [V.v4.x - 30, 62, V.v4.z], sun4: [V.v4.x + 40, 70, -200],
  top5: [V.v5.x, 3, V.v5.z], col5: [V.v5.x, 60, V.v5.z], hi5: [V.v5.x, 118, V.v5.z], ring5: [V.v5.x - 25, 0.3, V.v5.z + 25],
};
export const CAMS = {
  hook: {pos: [-98, 30, 118], look: [-128, 40, -20], fov: 40},
  ov: {pos: [250, 70, 230], look: [-20, 28, 0], fov: 40},
  ovR: {pos: [215, 45, 175], look: [70, 22, 10], fov: 40},
  c5: {pos: [150, 16, 130], look: [125, 22, 44], fov: 40},
  c5b: {pos: [168, 40, 200], look: [125, 64, 44], fov: 40},
  c4: {pos: [98, 28, 92], look: [70, 26, -8], fov: 40},
  c4b: {pos: [110, 40, 130], look: [66, 42, -8], fov: 40},
  c3: {pos: [44, 16, 112], look: [24, 10, 40], fov: 40},
  c3b: {pos: [60, 26, 140], look: [28, 8, 50], fov: 40},
  c2: {pos: [24, 26, 98], look: [-6, 16, -6], fov: 40},
  c2b: {pos: [14, 30, 84], look: [-12, 14, -10], fov: 40},
  c1: {pos: [-102, 34, 118], look: [-126, 36, -20], fov: 40},
  c1b: {pos: [-46, 14, 52], look: [-68, 5, 0], fov: 40},
  fin: {pos: [-175, 45, 120], look: [0, 22, 0], fov: 40},
  cover: {pos: [-98, 30, 118], look: [-128, 40, -20], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 240; scene.fog.far = 650; }
  const Kt = makeKit(scene, {water: '#3b7fa0', ash: '#7f7670', ash2: '#a39a92', lava: '#c4502a', roofR: '#a8473a', wallW: '#efe4cf', snow: '#f4f6f8', field: '#8fae4c', field2: '#c2b04e', rockB: '#4a4240', eif: '#8a6446', yel: '#ffd23a'});
  const {add, box, cyl, blob, cloud, tree} = Kt;
  const VC = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide}), VF = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -200; c.right = 200; c.top = 140; c.bottom = -140; c.near = 1; c.far = 800; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.12; }
  const b0 = new THREE.Vector3(0, -2, -2), dir = new THREE.Vector3(), tgt = new THREE.Vector3(0, 20, 0);
  scene.onBeforeRender = (r_, s_, cam) => {
    if (cam && cam.isPerspectiveCamera) { sky.position.set(cam.position.x, 0, cam.position.z); sky.updateMatrixWorld(true); }
    if (!sun) return;
    if (!(sun.userData.set && sun.position.equals(sun.userData.set))) sun.userData.dir = dir.copy(sun.position).sub(b0).normalize().clone();
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    sun.position.copy(tgt).addScaledVector(sun.userData.dir, 350); sun.updateMatrixWorld();
    sun.userData.set = sun.position.clone();
  };
  const col = new THREE.Color(), col2 = new THREE.Color();
  const mesh = (P, Cc, I, mt = VC, parent = scene) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); if (I) g.setIndex(I);
    const ng = I ? g.toNonIndexed() : g; ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, mt); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const landCol = (x, z, y) => {
    const alaska = sm((x + 75) / 10) * (1 - sm((x - 25) / 10));
    col.set('#7d9a4a').lerp(col2.set('#9a8f6a'), alaska * 0.7);
    if (x > 40) col.lerp(col2.set('#4f8a3c'), 0.5); // тропики у Пинатубо и Тонги
    if (z > SHORE - 2) col.lerp(col2.set('#d9c79a'), sm((z - SHORE + 2) / 3)); // пляж
    if (y < -1.2) col.lerp(col2.set('#3e5a63'), sm((-y - 1.2) / 2)); // дно
    if (z < -50) col.lerp(col2.set('#8c9a78'), 0.35 * sm((-z - 50) / 60));
    return col;
  };

  // ── земля и дно
  {
    const xs = []; for (let x = -340; x <= 340 + 1e-6; x += x > -200 && x < 190 ? 2 : 8) xs.push(x);
    const zs = []; for (let z = 240; z >= -150 - 1e-6; z -= z < 90 && z > -70 ? 2 : 5) zs.push(z);
    const P = [], Cc = [], I = [];
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = G(x, z); P.push(x, y, z);
      const s = 1 + (hash3(i, j, 5) - 0.5) * 0.06; landCol(x, z, y); Cc.push(col.r * s, col.g * s, col.b * s);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    mesh(P, Cc, I, VF);
  }
  // море
  const wM = Kt.M('water', {water: 1, opacity: 0.9, smooth: true});
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(760, 300), wM); w.geometry.rotateX(-Math.PI / 2); w.position.set(0, 0, 118); w.renderOrder = 5; w.receiveShadow = true; scene.add(w); }
  // дальние горы
  {
    const nx = 120, nz = 16, P = [], I = [], Cc = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(-480, 480, i / nx), z = lerp(-142, -390, j / nz), u = j / nz;
      const y = -6 + 24 * sm(u * 5) + 60 * sm(u * 1.4) * (0.55 + 0.45 * Math.sin(x * 0.019 + 1.5)) + 12 * vnoise(x * 0.03, 3, z * 0.03) * sm(u * 5);
      P.push(x, y, z); col.set(y > 70 ? '#eef1f4' : '#8a9a88'); Cc.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const m = mesh(P, Cc, I, VF); m.castShadow = false; m.receiveShadow = false;
  }

  // ── вулкан: тело с кратером (LatheGeometry) + отдельная «шапка» над срезом
  const jit = (x, y, z) => 1 + 0.07 * (vnoise(x * 0.18, y * 0.18, z * 0.18) - 0.5) * 2;
  const vCol = (c, y, snowY, green) => {
    const k = (y + 3) / (c.H + 3);
    col.set(green || '#6f7f45').lerp(col2.set('#5d5048'), sm((k - 0.25) / 0.35)).lerp(col2.set('#3f3836'), sm((k - 0.7) / 0.25));
    if (snowY !== undefined && y > snowY) col.lerp(col2.set('#eef2f5'), 0.9);
    return col;
  };
  const colorize = (geo, c, snowY, green, cx, cz, doJit = true) => {
    const g = geo.toNonIndexed(), p = g.attributes.position, Cc = [];
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (doJit && y > -2.5) { const k = jit(x + cx, y, z + cz); x *= k; z *= k; p.setXYZ(i, x, y, z); }
      vCol(c, y, snowY, green); const s = 1 + (hash3(Math.round(x * 3), Math.round(y * 3), Math.round(z * 3)) - 0.5) * 0.07; Cc.push(col.r * s, col.g * s, col.b * s);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
  };
  const profile = (c, y0, y1, n) => { const pts = []; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); pts.push(new THREE.Vector2(Math.max(0.01, rAt(c, y)), y)); } return pts; };
  const volcano = (c, o = {}) => {
    const g = new THREE.Group(); g.position.set(c.x, 0, c.z); scene.add(g);
    const pts = profile(c, -3, c.Hc, 10);
    const rr = rAt(c, c.Hc);
    if (c.cd > 0) { pts.push(new THREE.Vector2(Math.max(0.3, rr - c.cr * 0.4), c.Hc - c.cd * 0.7)); pts.push(new THREE.Vector2(0.01, c.Hc - c.cd)); }
    const bodyG = new THREE.LatheGeometry(pts, c.seg, o.phi0 ?? 0, o.phiL ?? Math.PI * 2);
    const body = new THREE.Mesh(colorize(bodyG, c, o.snowY, o.green, c.x, c.z, o.jit !== false), VC); body.castShadow = body.receiveShadow = true; g.add(body);
    let top = null;
    if (c.H > c.Hc + 0.5) {
      const tp = profile(c, c.Hc - 0.4, c.H, 6); tp[0].x += 0.25;
      top = new THREE.Mesh(colorize(new THREE.LatheGeometry(tp, c.seg), c, o.snowY, o.green, c.x, c.z), VC); top.castShadow = top.receiveShadow = true; g.add(top);
    }
    return {g, body, top};
  };
  const v1 = volcano(V.v1, {green: '#6f8a42'});
  const v2 = volcano(V.v2, {snowY: 22, green: '#8a8a62'});
  const nv = volcano(V.nv, {green: '#8a8466'});
  const v4 = volcano(V.v4, {green: '#3f7a34'});
  const v5 = [volcano(V.v5, {green: '#6a8a48'}), volcano({...V.v5, x: V.v5.x + 11, z: V.v5.z - 3, R: 6, H: 2.2, Hc: 2.2}, {green: '#6a8a48'})];
  // Кракатау: остаётся треть острова (с гладким срезом слоями), две трети уходят под воду
  const K3 = V.v3, PH = Math.PI * 2 / 3;
  const K0 = Math.PI - PH / 2;
  const k3keep = volcano(K3, {phi0: K0, phiL: PH, jit: false, green: '#4e8a3a'});
  const k3go = volcano(K3, {phi0: K0 + PH, phiL: Math.PI * 2 - PH, jit: false, green: '#4e8a3a'});
  const capM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide});
  const cap = (parent, phi) => {
    const pts = profile(K3, -3, K3.H, 10), P = [], Cc = [], band = ['#5a4b44', '#6e5c50', '#4a403c', '#7a6656'];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      for (const [r, y] of [[0, a.y], [a.x, a.y], [b.x, b.y], [0, a.y], [b.x, b.y], [0, b.y]]) { P.push(r * Math.sin(phi), y, r * Math.cos(phi)); }
      col.set(band[i % band.length]); for (let k = 0; k < 6; k++) Cc.push(col.r, col.g, col.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, capM); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  cap(k3keep.g, K0); cap(k3keep.g, K0 + PH); cap(k3go.g, K0 + PH); cap(k3go.g, K0 + Math.PI * 2);

  // кальдерные озёра (Катмай, Тамбора) — появляются после провала
  const lakeM = Kt.M('water', {water: 1, opacity: 0.92, smooth: true});
  const calLake = (c) => { const m = new THREE.Mesh(new THREE.CircleGeometry(rAt(c, c.Hc) - c.cr * 0.3, 20), lakeM); m.geometry.rotateX(-Math.PI / 2); m.position.set(c.x, c.Hc - c.cd * 0.55, c.z); m.renderOrder = 6; scene.add(m); return m; };
  const lake2 = calLake(V.v2), lake1 = calLake(V.v1);

  // лава в кратерах во время извержения
  const lavaM = new THREE.MeshStandardMaterial({color: '#c4502a', emissive: '#b5401c', emissiveIntensity: 0.55, roughness: 0.9, flatShading: true});
  const lava = (c) => add(blob(Math.max(0.8, c.cr * 0.45), c.x, 0.3, 1.3, 1, 0.35, 1), 'lava', c.x, c.Hc - c.cd * 0.6, c.z, {material: lavaM, cast: false});
  const lv = {v1: lava(V.v1), v2: lava(V.nv), v4: lava(V.v4)};

  // ── столб пепла: комья поднимаются по столбу, наверху расходятся «зонтиком»
  const ashA = new THREE.MeshStandardMaterial({color: '#7d7570', roughness: 1, flatShading: true, transparent: true, opacity: 0.93});
  const ashB = new THREE.MeshStandardMaterial({color: '#b3aaa0', roughness: 1, flatShading: true, transparent: true, opacity: 0.9});
  const plume = (x, y0, z, n, w, seed) => {
    const L = []; for (let i = 0; i < n; i++) { const m = add(blob(1, seed + i, 0.25, 1.4), 'ash', 0, 0, 0, {material: i % 3 ? ashA : ashB, cast: false}); m.renderOrder = 7; L.push(m); }
    const r = rnd(seed), A = L.map(() => [r() * 6.28, r(), r()]);
    return (t, on, h, spread = 1) => L.forEach((m, i) => {
      const [a, j1, j2] = A[i], u = ((t * 0.045 + i / n) % 1 + 1) % 1;
      const grow = sm((on * 1.15 - u) * 4) * Math.min(1, on * 3);
      m.visible = grow > 0.02;
      if (!m.visible) return;
      const top = sm((u - 0.6) / 0.4), rad = w * (0.35 + 0.5 * u) * j1 + top * spread * w * (1.2 + 3.2 * j2);
      m.position.set(x + Math.cos(a + u) * rad, y0 + h * Math.min(u, 0.75 + 0.25 * u) + 0.1 * h * top * j2, z + Math.sin(a + u) * rad * 0.7);
      m.scale.setScalar(w * (0.3 + 0.45 * u + 0.35 * top) * grow); m.rotation.set(u * 2 + i, i, u);
    });
  };
  const pl = {
    v1: plume(V.v1.x, V.v1.Hc - 1, V.v1.z, 70, 6, 700), v2: plume(V.nv.x, 3.5, V.nv.z, 44, 3.6, 720), v4: plume(V.v4.x, V.v4.Hc - 1, V.v4.z, 56, 5, 740),
    v3: plume(V.v3.x, 10, V.v3.z, 46, 4.2, 760), v5: plume(V.v5.x + 5, 0.5, V.v5.z, 84, 6.5, 780),
  };
  // кольцо волны по воде (Тонга — волна давления, Кракатау — звук и цунами)
  const ringM = new THREE.MeshBasicMaterial({color: '#f4f1e6', transparent: true, opacity: 0.8, depthWrite: false});
  const ring = (x, z) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), ringM.clone()); m.geometry.rotateX(-Math.PI / 2); m.position.set(x, 0.35, z); m.renderOrder = 9; scene.add(m); return m; };
  const rings = {v5: [ring(V.v5.x + 5, V.v5.z), ring(V.v5.x + 5, V.v5.z)], v3: [ring(V.v3.x, V.v3.z), ring(V.v3.x, V.v3.z)]};

  // ── жёлтые линейки: столб Тонги (57 км) и потерянная вершина Тамборы
  const yM = new THREE.MeshBasicMaterial({color: '#ffd23a'});
  const ruler = (x, z, y0, y1, s) => { const L = []; for (let y = y1; y > y0 + 0.2; y -= s * 3.4) { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * 2.4, s), yM); m.position.set(x, y - s * 1.2, z); m.renderOrder = 8; scene.add(m); L.push(m); } return L; };
  const rul5 = ruler(V.v5.x - 18, V.v5.z, 0.5, 118, 1.1);
  const rul1 = ruler(V.v1.x + 16, V.v1.z + 10, V.v1.Hc, V.v1.H, 0.5);
  const tick1 = new THREE.Mesh(new THREE.BoxGeometry(18, 0.45, 0.45), yM); tick1.position.set(V.v1.x + 7, V.v1.H, V.v1.z + 10); scene.add(tick1);
  // пунктир «подземный ход»: от-под Катмая к Новарупте
  const path2 = []; for (let k = 0; k <= 12; k++) { const u = k / 12, x = lerp(V.v2.x + 6, V.nv.x - 3, u), z = lerp(V.v2.z + 12, V.nv.z, u) + 3 * Math.sin(u * 3.1); const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.8), yM); m.position.set(x, G(x, z) + 0.45, z); m.rotation.y = -Math.atan2(V.nv.z - V.v2.z - 12, V.nv.x - V.v2.x - 9); scene.add(m); path2.push(m); }

  // ── деревня у Тамборы: дома, поля, деревья (потом снег)
  const fieldMs = [];
  for (const [x, z, w, d, c] of [[-72, -2, 10, 6, 'field'], [-61, -4, 8, 7, 'field2'], [-74, -10, 9, 5, 'field2'], [-62, 4, 9, 4, 'field']]) {
    const m = new THREE.MeshStandardMaterial({color: Kt.P[c], roughness: 1, flatShading: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3});
    m.userData.c0 = new THREE.Color(Kt.P[c]); fieldMs.push(m);
    const nx = Math.ceil(w), nz = Math.ceil(d), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const xx = x - w / 2 + w * i / nx, zz = z - d / 2 + d * j / nz; P.push(xx, G(xx, zz) + 0.12, zz); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const fm = new THREE.Mesh(g.toNonIndexed(), m); fm.receiveShadow = true; scene.add(fm);
  }
  for (const [x, z, ry, wall] of [[-80, 4, 0.3, '#efe4cf'], [-70, 8, -0.2, '#e8d6b8'], [-76, 9, 0.5, '#efe4cf'], [-56, 6, 0.1, '#e2cfb0'], [-66, -12, -0.4, '#efe4cf']]) {
    const g = new THREE.Group(); g.position.set(x, G(x, z) + 0.03, z); g.rotation.y = ry; g.scale.setScalar(0.45); scene.add(g); house(Kt, 0, -2, 2, {parent: g, wall});
  }
  const snowCaps = [];
  for (const [x, z, s] of [[-58, 10, 1], [-52, 0, 1.1], [-84, -4, 0.9], [-52, -10, 1], [-64, 12, 0.8], [-83, 10, 1]]) {
    const y = G(x, z) - 0.05, tr = tree(x, y, z, 2.2 * s, 1.4 * s, 900 + x);
    const sc = add(blob(1.25 * s, 950 + x, 0.2, 1.4, 1.2, 0.5, 1.2), 'snow', x, y + 2.2 * s + 1.25 * s, z, {cast: false}); snowCaps.push(sc);
  }
  // снег на земле у деревни
  const snowPat = []; for (let i = 0; i < 14; i++) { const r = rnd(980 + i), x = -86 + r() * 36, z = -14 + r() * 26; snowPat.push(add(blob(3 + r() * 2.5, 980 + i, 0.2, 1.3, 1.3, 0.12, 1.1), 'snow', x, G(x, z) + 0.05, z, {cast: false})); }
  // призрак прежней вершины Тамборы
  const ghM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.28, depthWrite: false});
  const ghost = new THREE.Mesh(v1.top.geometry, ghM); ghost.position.set(V.v1.x, 0, V.v1.z); ghost.renderOrder = 9; scene.add(ghost);
  // джунгли у Пинатубо, пальмы у Тонги (простые деревья)
  for (const [x, z, s] of [[30, 2, 1.1], [36, -6, 1], [104, 4, 1.2], [110, -4, 1], [98, 8, 0.9], [44, 6, 0.9]]) tree(x, G(x, z) - 0.05, z, 2.6 * s, 1.5 * s, 300 + x);
  // снег в воздухе (медленно)
  const flM = new THREE.MeshBasicMaterial({color: '#ffffff'});
  const flakes = []; for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), flM); scene.add(m); flakes.push(m); }

  const clouds = [cloud(sky, -170, 110, -300, 6.0, 61), cloud(sky, -40, 125, -320, 6.5, 62), cloud(sky, 90, 112, -300, 5.5, 63), cloud(sky, 220, 122, -270, 6.5, 64)];
  const cM = new THREE.MeshBasicMaterial({color: '#f6f1e8', fog: false});
  clouds.forEach((g) => g.traverse((m) => { if (m.isMesh) m.material = cM; }));

  // q: t — секунды; e1..e5 0..1 — сила столба пепла у вулкана; ring5/ring3 0..1 — кольцо волны расходится;
  // rul5 0..1 — линейка вдоль столба Тонги; umb 0..1 — «зонтик» Пинатубо расползается; sink3 0..1 — 2/3 Кракатау уходят под воду;
  // path2 0..1 — пунктир под землёй; col2 0..1 — шапка Катмая проваливается; col1 0..1 — вершина Тамборы исчезает; rul1 0..1 — линейка;
  // snow 0..1 — снег на полях и деревьях
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    const e = (k) => q['e' + k] ?? 0;
    pl.v5(t, e(5), 112, 1.6); pl.v4(t, e(4), 40, 1 + 2.2 * (q.umb ?? 0)); pl.v3(t, e(3), 34, 1.2); pl.v2(t, e(2), 30, 1.3); pl.v1(t, e(1), 56, 1.8);
    lv.v1.visible = e(1) > 0.05; lv.v2.visible = e(2) > 0.05; lv.v4.visible = e(4) > 0.05;
    for (const [key, R] of [['ring5', 140], ['ring3', 110]]) {
      const v = q[key] ?? 0; rings[key === 'ring5' ? 'v5' : 'v3'].forEach((m, i) => { const u = Math.max(0, v * 1.2 - i * 0.25); m.visible = u > 0.01 && u < 1; const s = 2 + u * R; m.scale.set(s, 1, s); m.material.opacity = 0.85 * (1 - u); });
    }
    const r5 = q.rul5 ?? 0; rul5.forEach((m, i) => { m.visible = r5 * rul5.length > rul5.length - 1 - i + 0.2; });
    const sk = sm(q.sink3 ?? 0); k3go.g.position.y = -19 * sk; k3go.g.visible = sk < 0.995;
    const p2 = q.path2 ?? 0; path2.forEach((m, i) => { m.visible = p2 * path2.length > i + 0.2; });
    const c2 = sm(q.col2 ?? 0); if (v2.top) { v2.top.position.y = -(V.v2.H - V.v2.Hc + 1) * c2; v2.top.visible = c2 < 0.99; } lake2.visible = c2 > 0.9;
    const c1 = sm(q.col1 ?? 0); if (v1.top) { v1.top.position.y = -(V.v1.H - V.v1.Hc + 1) * c1; v1.top.visible = c1 < 0.99; } lake1.visible = c1 > 0.95 && e(1) < 0.3;
    const r1 = q.rul1 ?? 0; rul1.forEach((m, i) => { m.visible = r1 * rul1.length > i + 0.2; }); tick1.visible = r1 > 0.02;
    const sn = sm(q.snow ?? 0);
    fieldMs.forEach((m) => m.color.copy(m.userData.c0).lerp(col2.set('#f1f3f5'), sn * 0.92));
    snowPat.forEach((m) => { m.visible = sn > 0.02; m.scale.set(Math.max(0.01, sn), 1, Math.max(0.01, sn)); });
    ghost.visible = (q.ghost ?? 0) > 0.02; ghM.opacity = 0.28 * (q.ghost ?? 0);
    snowCaps.forEach((m) => { m.visible = sn > 0.02; m.scale.set(1, Math.max(0.01, sn), 1); });
    flakes.forEach((m, i) => { const r = hash3(i, 3, 7), r2 = hash3(i, 9, 1), u = ((t * 0.06 + r) % 1 + 1) % 1; m.visible = sn > 0.05; m.position.set(-88 + r2 * 40 + Math.sin(t * 0.5 + i) * 0.8, 22 - u * 21, -12 + hash3(i, 5, 2) * 30); });
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
