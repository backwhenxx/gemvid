// @ts-nocheck
// Мир «Топ-5 самых высоких гор Солнечной системы» (08.12, по структуре izverzh). Диорама-«выставка»: в ряд по x
// стоят горы разных миров, у каждой своя земля и своё небесное тело над горизонтом. 1 ед. по высоте ≈ 400 м.
// Справа налево (по ходу отсчёта): Эверест (Земля, 4,6 км от подножия), 5 Аскрийская (Марс, кальдера),
// 4 Боосауле (Ио, серные «зонтики» вулканов, Юпитер в небе), 3 хребет Япета (вдоль z до горизонта, Сатурн),
// 2 Реасильвия (Веста: кратер, центральная гора, падает камень), 1 Олимп (Марс: щит с обрывом, кальдера, линейка ширины,
// крошечный Эверест у подножия для масштаба).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
// x, z — центр; R — радиус подножия; H — вершина; b — высота подножия; Hc — срез кальдеры; cr/cd — ширина/глубина; p — вогнутость
const M = {
  ev: {x: 330, z: 10, R: 15, H: 8.5, b: -3, Hc: 8.5, cr: 0, cd: 0, p: 1.5, seg: 22},
  m5: {x: 240, z: 0, R: 58, H: 34, b: -3, Hc: 31, cr: 12, cd: 7, p: 1.25, seg: 26},
  m4: {x: 120, z: -5, R: 50, H: 42, b: -3, Hc: 42, cr: 0, cd: 0, p: 0.8, seg: 14},
  m2: {x: -140, z: 0, R: 46, H: 46, b: -12, Hc: 46, cr: 0, cd: 0, p: 1.05, seg: 20},
  m1: {x: -360, z: 0, R: 160, H: 62, b: -3, Hc: 59, cr: 16, cd: 6, p: 1, seg: 30},
  es: {x: -215, z: 172, R: 15, H: 12, b: 0.5, Hc: 12, cr: 0, cd: 0, p: 1.5, seg: 10}, // Эверест в масштабе у Олимпа
};
const RX = 0, RZ0 = -170, RZ1 = 60, RH = 50, RW = 42; // хребет Япета
const CR2 = 56; // кратер Реасильвии
const coneY = (c, r) => (r >= c.R ? c.b : c.b + (c.H - c.b) * Math.pow(1 - r / c.R, c.p));
const rAt = (c, y) => c.R * (1 - Math.pow(Math.max(0, (y - c.b) / (c.H - c.b)), 1 / c.p));
export const G = (x, z) => {
  let y = 0.6 + 1.2 * vnoise(x * 0.05, 0, z * 0.05) + 14 * sm((-z - 70) / 70) * (0.6 + 0.4 * vnoise(x * 0.02, 1, 0));
  const d = Math.hypot(x - M.m2.x, z - M.m2.z);
  if (d < CR2 + 30) y = y * sm((d - CR2) / 25) + (d < CR2 ? -12 * (1 - (d / CR2) ** 2) : 0) + 7 * Math.exp(-(((d - CR2) / 9) ** 2));
  return y;
};
const ridgeH = (z) => RH * sm((RZ1 - z) / 60) * (0.93 + 0.07 * Math.sin(z * 0.05)) * (1 - 0.25 * sm((-z - 120) / 50));

export const T = {
  ev: [M.ev.x, 6, M.ev.z + 3], top5: [M.m5.x, 30, M.m5.z + 8], cal5: [M.m5.x, 28, M.m5.z], top4: [M.m4.x + 4, 36, M.m4.z + 6],
  vent4: [100, 22, 40], top3: [RX, 40, -10], eq3: [RX, 46, -40], top2: [M.m2.x, 42, M.m2.z + 3], rim2: [M.m2.x + 30, 2, M.m2.z + 46],
  imp2: [M.m2.x + 22, -3, M.m2.z + 20], top1: [M.m1.x + 10, 60, M.m1.z + 14], cliff1: [M.m1.x + 60, 6, M.m1.z + 145],
  w1: [M.m1.x, 76, M.m1.z], jup: [118, 110, -200], sat: [-15, 112, -215], es: [M.es.x, 8, M.es.z], slope1: [-440, 37, -20],
};
export const CAMS = {
  hook: {pos: [350, 8, 56], look: [330, 5, 10], fov: 40},
  hookB: {pos: [343, 9, 42], look: [330, 6, 10], fov: 40},
  ovR: {pos: [430, 62, 175], look: [170, 28, -10], fov: 40},
  c5: {pos: [268, 30, 118], look: [240, 20, 0], fov: 40},
  c5b: {pos: [258, 44, 100], look: [236, 29, 0], fov: 40},
  c4: {pos: [150, 30, 118], look: [118, 24, -5], fov: 40},
  c4b: {pos: [150, 44, 150], look: [115, 44, -20], fov: 40},
  c3: {pos: [-112, 58, 225], look: [0, 26, -40], fov: 40},
  c3b: {pos: [-66, 66, 205], look: [4, 52, -60], fov: 40},
  c2: {pos: [-80, 70, 175], look: [-140, 14, 0], fov: 40},
  c2b: {pos: [-96, 34, 100], look: [-138, 16, 0], fov: 40},
  c1: {pos: [-215, 34, 345], look: [-355, 34, 0], fov: 40},
  c1w: {pos: [-225, 48, 360], look: [-360, 50, 0], fov: 40},
  c1b: {pos: [-370, 72, 30], look: [-470, 45, -40], fov: 40},
  fin: {pos: [-225, 48, 360], look: [-360, 46, 0], fov: 40},
  cover: {pos: [-215, 34, 345], look: [-355, 34, 0], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 260; scene.fog.far = 700; }
  const Kt = makeKit(scene, {snow: '#f4f6f8', yel: '#ffd23a', rock: '#6a625c'});
  const {add, blob} = Kt;
  const VC = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide}), VF = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -260; c.right = 260; c.top = 160; c.bottom = -160; c.near = 1; c.far = 900; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.12; }
  const b0 = new THREE.Vector3(0, -2, -2), dir = new THREE.Vector3(), tgt = new THREE.Vector3(0, 20, 0);
  scene.onBeforeRender = (r_, s_, cam) => {
    if (cam && cam.isPerspectiveCamera) { sky.position.set(cam.position.x, 0, cam.position.z); sky.updateMatrixWorld(true); tgt.set(cam.position.x * 0.8 + 0, 20, 0); }
    if (!sun) return;
    if (!(sun.userData.set && sun.position.equals(sun.userData.set))) sun.userData.dir = dir.copy(sun.position).sub(b0).normalize().clone();
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    sun.position.copy(tgt).addScaledVector(sun.userData.dir, 400); sun.updateMatrixWorld();
    sun.userData.set = sun.position.clone();
  };
  const col = new THREE.Color(), col2 = new THREE.Color();
  const mesh = (P, Cc, I, mt = VC, parent = scene) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); if (I) g.setIndex(I);
    const ng = I ? g.toNonIndexed() : g; ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, mt); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  // земля по «мирам»: Земля → Марс → Ио → Япет → Веста → Марс
  const landCol = (x, z, y) => {
    const n = vnoise(x * 0.07, 4, z * 0.07);
    col.set('#7f9a52').lerp(col2.set('#8d8a80'), 0.3 * n);                                        // Земля
    col.lerp(col2.set('#b8643a').lerp(new THREE.Color('#9c4f2e'), n), sm((300 - x) / 14));      // Марс
    const io = sm((182 - x) / 12) * (1 - sm((62 - x) / 12));
    if (io > 0) col.lerp(col2.set('#dcc35a').lerp(new THREE.Color('#c9762e'), sm((n - 0.55) / 0.2) * 0.8).lerp(new THREE.Color('#ece0a8'), sm((0.38 - n) / 0.15) * 0.6), io);  // Ио: сера пятнами
    const ia = sm((60 - x) / 12) * (1 - sm((-58 - x) / 12));
    if (ia > 0) col.lerp(col2.set(z > 20 + 30 * Math.sin(x * 0.03) ? '#4a3a30' : '#d8d2c4').lerp(new THREE.Color('#8f8476'), 0.25 * n), ia); // Япет: тёмный/светлый
    const ve = sm((-60 - x) / 12) * (1 - sm((-198 - x) / 12));
    if (ve > 0) col.lerp(col2.set('#8e8882').lerp(new THREE.Color('#6f6a66'), n), ve);           // Веста
    const ma = sm((-200 - x) / 12);
    if (ma > 0) col.lerp(col2.set('#b8643a').lerp(new THREE.Color('#a4552f'), n), ma);
    if (y < -3) col.multiplyScalar(0.9);
    return col;
  };
  // ── земля
  {
    const xs = []; for (let x = -940; x <= 470 + 1e-6; x += x > -560 && x < 420 ? 2.5 : 10) xs.push(x);
    const zs = []; for (let z = 360; z >= -170 - 1e-6; z -= z < 220 && z > -100 ? 2.5 : 6) zs.push(z);
    const P = [], Cc = [], I = [];
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = G(x, z); P.push(x, y, z);
      const s = 1 + (hash3(i, j, 5) - 0.5) * 0.06; landCol(x, z, y); Cc.push(col.r * s, col.g * s, col.b * s);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    mesh(P, Cc, I, VF);
  }
  // дальние холмы до горизонта (низ уходит под землю)
  {
    const nx = 180, nz = 14, P = [], I = [], Cc = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(-1000, 560, i / nx), z = lerp(-150, -330, j / nz), u = j / nz;
      const y = 6 + 14 * sm(u * 4) + 22 * sm(u * 1.5) * (0.5 + 0.5 * Math.sin(x * 0.021 + 0.7)) + 8 * vnoise(x * 0.03, 3, z * 0.03) - 14 * (1 - sm(u * 6));
      P.push(x, y, z); landCol(x, 0, y); col.lerp(col2.set('#b9a99a'), 0.25); Cc.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const m = mesh(P, Cc, I, VF); m.castShadow = false;
  }

  // ── горы: LatheGeometry с вершинной окраской
  const jit = (x, y, z, a, cx, cz) => { const ang = Math.atan2(z - cz, x - cx); return 1 + a * ((vnoise(x * 0.12, y * 0.12, z * 0.12) - 0.5) * 1.2 + (vnoise(Math.cos(ang) * 5 + 9, y * 0.05, Math.sin(ang) * 5) - 0.5) * 1.6); };
  const colorize = (geo, c, pal, cx, cz, ja) => {
    const g = geo.toNonIndexed(), p = g.attributes.position, Cc = [];
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ja && y > c.b + 0.5) { const k = jit(x + cx, y, z + cz, ja, cx, cz); x *= k; z *= k; p.setXYZ(i, x, y, z); }
      const k = (y - c.b) / (c.H - c.b);
      col.set(pal[0]).lerp(col2.set(pal[1]), sm((k - 0.2) / 0.4)).lerp(col2.set(pal[2]), sm((k - 0.65) / 0.3));
      if (pal[3] && k > pal[4]) col.lerp(col2.set(pal[3]), 0.92);
      const s = 1 + (hash3(Math.round(x * 2), Math.round(y * 2), Math.round(z * 2)) - 0.5) * 0.08; Cc.push(col.r * s, col.g * s, col.b * s);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
  };
  const mountain = (c, pal, o = {}) => {
    const pts = [];
    if (o.cliff) { // Олимп: обрыв по краю, дальше пологий щит
      pts.push(new THREE.Vector2(c.R, c.b), new THREE.Vector2(c.R * 0.97, c.b + 7), new THREE.Vector2(c.R * 0.93, c.b + 14));
      for (let i = 1; i <= 12; i++) { const u = i / 12, r = lerp(c.R * 0.93, rAt(c, c.Hc) , u); pts.push(new THREE.Vector2(r, lerp(c.b + 14, c.Hc, Math.pow(u, 0.85)))); }
    } else for (let i = 0; i <= 12; i++) { const y = lerp(c.b, c.Hc, i / 12); pts.push(new THREE.Vector2(Math.max(0.01, rAt(c, y)), y)); }
    const rr = rAt(c, c.Hc);
    if (c.cd > 0) { pts.push(new THREE.Vector2(Math.max(0.3, rr - c.cr * 0.35), c.Hc - c.cd * 0.8), new THREE.Vector2(rr * 0.45, c.Hc - c.cd), new THREE.Vector2(0.01, c.Hc - c.cd)); }
    else if (c.H > c.Hc) pts.push(new THREE.Vector2(0.01, c.H));
    const m = new THREE.Mesh(colorize(new THREE.LatheGeometry(pts, c.seg), c, pal, c.x, c.z, o.ja ?? 0.07), VC);
    m.position.set(c.x, 0, c.z); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  };
  mountain(M.ev, ['#6e7a4e', '#6f6863', '#5a5552', '#f2f4f6', 0.6], {ja: 0.14});
  mountain(M.m5, ['#a85a36', '#8e4a2e', '#6e3a26'], {ja: 0.12});
  mountain(M.m4, ['#c9a24a', '#b97a36', '#8a5a34'], {ja: 0.16});
  mountain(M.m2, ['#6f6a66', '#8f8780', '#a89f96'], {ja: 0.14});
  mountain(M.m1, ['#6a3020', '#b0603a', '#8a4a30'], {cliff: true, ja: 0.04});
  mountain(M.es, ['#6f6863', '#6f6863', '#5a5552', '#f2f4f6', 0.6], {ja: 0.14});
  // вложенные провалы кальдер: Аскрийская и Олимп
  const pitM = new THREE.MeshStandardMaterial({color: '#5e3424', roughness: 1, flatShading: true});
  for (const [c, r, d] of [[M.m5, 5, 3.5], [M.m1, 7, 3]]) {
    const g = new THREE.CylinderGeometry(r, r * 0.8, d, 12, 1, true); g.translate(0, -d / 2, 0);
    const pm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#4e2c20', roughness: 1, flatShading: true, side: THREE.BackSide}));
    pm.position.set(c.x + c.cr * 0.3, c.Hc - c.cd + 0.05, c.z - c.cr * 0.2); scene.add(pm);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 12), pitM); fl.geometry.rotateX(-Math.PI / 2); fl.position.set(pm.position.x, c.Hc - c.cd - d + 0.05, pm.position.z); scene.add(fl);
  }

  // ── хребет Япета: вдоль z до горизонта
  {
    const nz = 120, nu = 16, P = [], I = [], Cc = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nu; i++) {
      const z = lerp(RZ1, RZ0, j / nz), u = lerp(-1, 1, i / nu), h = ridgeH(z);
      const w = RW * (0.7 + 0.3 * sm(h / RH));
      const x = RX + u * w + 3 * Math.sin(z * 0.04);
      const y = -3 + (h + 3) * Math.pow(1 - Math.abs(u), 1.35) * (1 + 0.08 * (vnoise(x * 0.15, 2, z * 0.15) - 0.5));
      P.push(x, y, z);
      const k = (y + 3) / (RH + 3), n = vnoise(x * 0.09, 5, z * 0.09);
      col.set('#bdb3a2').lerp(col2.set('#e2dccf'), sm((k - 0.3) / 0.5)); if (n > 0.66 && u > 0) col.lerp(col2.set('#4a3a30'), 0.85);
      Cc.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    mesh(P, Cc, I, VC);
  }
  const yM = new THREE.MeshBasicMaterial({color: '#ffd23a'});
  // «экватор» по гребню хребта — жёлтый пунктир
  const eq = []; for (let k = 0; k < 30; k++) { const z = lerp(RZ1 - 30, RZ0 + 10, k / 29), x = RX + 3 * Math.sin(z * 0.04); const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 3.2), yM); m.position.set(x, -3 + ridgeH(z) + 1.6, z); scene.add(m); eq.push(m); }

  // ── вулканы Ио вокруг Боосауле: тёмные жерла + серные «зонтики»
  const vents = [[100, 40], [140, 36], [84, 14], [158, 18]];
  const ventM = new THREE.MeshStandardMaterial({color: '#3a2a22', roughness: 1, flatShading: true});
  vents.forEach(([x, z]) => { const g = new THREE.CylinderGeometry(1.6, 5.5, 3, 9); const m = new THREE.Mesh(g, ventM); m.position.set(x, G(x, z) + 1.2, z); m.castShadow = true; scene.add(m); add(new THREE.CircleGeometry(2.2, 9).rotateX(-Math.PI / 2), 'lava', x, G(x, z) + 2.75, z, {material: new THREE.MeshStandardMaterial({color: '#c4502a', emissive: '#b5401c', emissiveIntensity: 0.5, roughness: 0.9}), cast: false}); });
  const pA = new THREE.MeshStandardMaterial({color: '#e9e2c0', roughness: 1, flatShading: true, transparent: true, opacity: 0.9});
  const pB = new THREE.MeshStandardMaterial({color: '#d8c27a', roughness: 1, flatShading: true, transparent: true, opacity: 0.88});
  const plume = (x, y0, z, n, w, h, seed) => {
    const L = []; for (let i = 0; i < n; i++) { const m = add(blob(1, seed + i, 0.25, 1.4), 'ash', 0, 0, 0, {material: i % 3 ? pA : pB, cast: false}); m.renderOrder = 7; L.push(m); }
    const r = rnd(seed), A = L.map(() => [r() * 6.28, r(), r()]);
    return (t, on) => L.forEach((m, i) => {
      const [a, j1, j2] = A[i], u = ((t * 0.07 + i / n) % 1 + 1) % 1;
      const grow = sm((on * 1.15 - u) * 4) * Math.min(1, on * 3);
      m.visible = grow > 0.02; if (!m.visible) return;
      const top = sm((u - 0.45) / 0.55), rad = w * 0.4 * j1 + top * w * (1.5 + 3.5 * j2);
      m.position.set(x + Math.cos(a) * rad, y0 + h * Math.min(u * 1.5, 1) - h * 0.55 * top * top * (0.6 + 0.4 * j2), z + Math.sin(a) * rad * 0.8);
      m.scale.setScalar(w * (0.38 + 0.45 * u) * grow); m.rotation.set(u * 2 + i, i, u);
    });
  };
  const plumes = vents.map(([x, z], i) => plume(x, G(x, z) + 3, z, 44, 3.6, 30 + 8 * (i % 2), 500 + 40 * i));

  // ── Веста: камень падает в кратер, пылевое кольцо
  const rockM = new THREE.MeshStandardMaterial({color: '#5d5650', roughness: 1, flatShading: true});
  const rock = add(blob(4, 77, 0.3, 1.3), 'rock', 0, 0, 0, {material: rockM}); rock.visible = false;
  const ringM = new THREE.MeshBasicMaterial({color: '#d9d2c6', transparent: true, opacity: 0.8, depthWrite: false});
  const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), ringM.clone()); m.geometry.rotateX(-Math.PI / 2); m.renderOrder = 9; scene.add(m); return m; });
  const IMP = [M.m2.x + 22, M.m2.z + 20];
  const dust = []; for (let i = 0; i < 18; i++) { const m = add(blob(1.6, 600 + i, 0.25, 1.4), 'ash', 0, 0, 0, {material: pA.clone(), cast: false}); m.material.color.set('#b9b1a6'); m.renderOrder = 7; dust.push(m); }

  // ── линейки высоты (жёлтый пунктир) у каждой горы + линейка ширины Олимпа
  const ruler = (x, z, y0, y1, s) => { const L = []; for (let y = y0 + s * 1.2; y < y1 - 0.2; y += s * 3.4) { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * 2.4, s), yM); m.position.set(x, y, z); m.renderOrder = 8; scene.add(m); L.push(m); }
    const tk = new THREE.Mesh(new THREE.BoxGeometry(s * 9, s * 0.5, s * 0.5), yM); tk.position.set(x - s * 3.5, y1, z); scene.add(tk); L.push(tk); return L; };
  const rul = {
    ev: ruler(M.ev.x + 17, M.ev.z + 6, G(M.ev.x + 17, M.ev.z + 6) - 1, M.ev.H, 0.55),
    r5: ruler(M.m5.x + 64, M.m5.z + 10, 0, M.m5.H, 1.2), r4: ruler(M.m4.x + 50, M.m4.z + 10, 0, M.m4.H, 1.2),
    r3: ruler(RX - 46, 0, 0, -3 + ridgeH(0) + 0.5, 1.2), r2: ruler(M.m2.x + 8, M.m2.z + 30, M.m2.b + 0.5, M.m2.H, 1.2),
    r1: ruler(M.m1.x + 40, M.m1.z + 60, 0, M.m1.H, 1.4),
  };
  const wid = []; for (let x = M.m1.x - M.m1.R; x <= M.m1.x + M.m1.R + 0.1; x += 7) { const m = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 1.2), yM); m.position.set(x, 74, M.m1.z); scene.add(m); wid.push(m); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9, 1.2), yM); m.position.set(M.m1.x + s * M.m1.R, 74, M.m1.z); scene.add(m); wid.push(m); }

  // ── небесные тела над горизонтом
  const skyM = (c) => new THREE.MeshBasicMaterial({color: c, fog: false});
  const planet = (x, y, z, r, bands, seed) => {
    const g = new THREE.SphereGeometry(r, 32, 16), p = g.attributes.position, Cc = [];
    for (let i = 0; i < p.count; i++) { const v = p.getY(i) / r, k = Math.floor((v + 1) * bands.length / 2.0001); col.set(bands[Math.min(bands.length - 1, k)]); const s = 1 + (vnoise(p.getX(i) * 0.1, seed, p.getZ(i) * 0.1) - 0.5) * 0.08; Cc.push(col.r * s, col.g * s, col.b * s); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, fog: false, transparent: true, depthWrite: false})); m.position.set(x, y, z); m.rotation.z = 0.12; scene.add(m); return m;
  };
  const jup = planet(130, 118, -230, 44, ['#d8c7a8', '#b98a62', '#efe4cf', '#c79a70', '#e9dcc4', '#a8765a', '#efe4cf', '#c9a27e'], 1); // Юпитер
  const sat = planet(-15, 122, -230, 20, ['#e6d7b4', '#d6bf8e', '#eadcbc', '#cbb183'], 2); // Сатурн
  const ring = new THREE.Mesh(new THREE.RingGeometry(27, 44, 64), new THREE.MeshBasicMaterial({color: '#d9c9a2', fog: false, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false}));
  ring.position.copy(sat.position); ring.rotation.set(-1.25, 0.25, 0); scene.add(ring);
  const pho = planet(250, 100, -220, 6, ['#7d7066', '#8a7c70', '#7d7066'], 3); // Фобос
  const dei = planet(-330, 125, -230, 5, ['#8a7c70', '#968878'], 4); // Деймос
  const moon = planet(345, 92, -220, 8, ['#d9d9d6', '#eeeeea', '#cfcfcb'], 5); // Луна над Землёй

  // каждое небесное тело видно только над «своим» миром (плавно по x камеры)
  const win = (x, a, b) => sm((x - a) / 12) * (1 - sm((x - b) / 12));
  const SK = [[[moon], 290, 520], [[pho], 175, 300], [[jup], 62, 182], [[sat, ring], -60, 62], [[dei], -700, -200]];
  const prevOBR = scene.onBeforeRender, vd = new THREE.Vector3(); let vx = 0;
  scene.onBeforeRender = (r_, s_, cam) => { prevOBR(r_, s_, cam); if (cam && cam.isPerspectiveCamera) { cam.getWorldDirection(vd); vx = cam.position.x + vd.x * 160; } if (cam && cam.isPerspectiveCamera) SK.forEach(([L, a, b]) => { const o = win(vx, a, b); L.forEach((m) => { m.visible = o > 0.01; m.material.opacity = o; }); }); };
  // q: t — секунды; rEv, r5, r4, r3, r2, r1 0..1 — линейки высоты; io 0..1 — сила вулканов Ио; eq 0..1 — экватор на хребте;
  // met 0..1 — камень падает в кратер Весты; vring 0..1 — пыльное кольцо; wid 0..1 — линейка ширины Олимпа
  const animate = (q) => {
    const t = q.t ?? 0;
    const showR = (L, v) => { const n = L.length - 1; L.forEach((m, i) => { m.visible = i === n ? v > 0.97 : v * n > i + 0.2; }); };
    showR(rul.ev, q.rEv ?? 0); showR(rul.r5, q.r5 ?? 0); showR(rul.r4, q.r4 ?? 0); showR(rul.r3, q.r3 ?? 0); showR(rul.r2, q.r2 ?? 0); showR(rul.r1, q.r1 ?? 0);
    plumes.forEach((f) => f(t, q.io ?? 0));
    const e = q.eq ?? 0; eq.forEach((m, i) => { m.visible = e * eq.length > i + 0.2; });
    const mt = q.met ?? 0; rock.visible = mt > 0.01 && mt < 0.99;
    if (rock.visible) { const u = mt * mt; rock.position.set(lerp(IMP[0] + 60, IMP[0], u), lerp(140, -4, u), lerp(IMP[1] - 120, IMP[1], u)); rock.rotation.set(t, t * 0.7, 0); }
    const vr = q.vring ?? 0;
    rings.forEach((m, i) => { const u = Math.max(0, vr * 1.25 - i * 0.25); m.visible = u > 0.01 && u < 1; const s = 2 + u * 55; m.scale.set(s, 1, s); m.position.set(IMP[0], G(IMP[0], IMP[1]) + 0.4 + u * 3, IMP[1]); m.material.opacity = 0.8 * (1 - u); });
    dust.forEach((m, i) => { const a = i / dust.length * 6.28, u = Math.min(1, vr * 1.4); m.visible = u > 0.02 && vr < 0.98; if (!m.visible) return; const r = 2 + u * (10 + 6 * hash3(i, 1, 2)); m.position.set(IMP[0] + Math.cos(a) * r, G(IMP[0], IMP[1]) + 1 + u * (6 + 8 * hash3(i, 2, 3)) * (1 - u * 0.5), IMP[1] + Math.sin(a) * r); m.scale.setScalar(1 + 2 * u); m.material.opacity = 0.85 * (1 - vr); });
    const w = q.wid ?? 0; const nW = wid.length - 2; wid.forEach((m, i) => { m.visible = i >= nW ? w > 0.97 : Math.abs(i - nW / 2) < w * nW / 2 + 0.3; });
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
