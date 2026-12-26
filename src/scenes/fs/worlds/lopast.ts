// @ts-nocheck
// Мир «Одна чёрная лопасть» (26.12, Ф1 «цифра из ничего»). 1 ед. = 5 м: ступица на 14, лопасть 8 (как на Смёле: 70 и 40 м).
// Места (loc, переключаются только на склейках): 0 — норвежский остров, 1 — четыре ветряка и перья, 2 — Голландия (пёстрый фон), 3 — ЮАР, 4 — дом.
// q: pb (0..1 чёрная краска вдоль лопасти), allb (все три), red (две красные полосы), smear (0 лопасти → 1 «глаз птицы»: круг),
//    wk (скорость ротора, постоянная в сцене), ang (градусы, если ротор ведём вручную), arc (след кончика по ang), fe (сколько перьев), heat, drift, can.
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.5;
const TZ = -4, HY = 14, RZ = TZ + 1.45, LB = 8, W = 0.9;
export const T = {
  tip: [0, HY + LB, RZ], hub: [0, HY, RZ + 0.5], disc: [3.4, HY + 3.4, RZ], edge: [5.4, HY + 5.4, RZ], black: [0.1, HY + 5, RZ + 0.1],
  whiteB: [-4.3, HY - 2.5, RZ + 0.1], can: [1.35, 0.62, 13.2], bandA: [0, HY + 3.4, RZ + 0.1], roofH: [-3.4, 4.4, 10], turb4: [5, 15, -14],
  feathers: [0, 2.0, 7], field: [-6, 0.9, -14],
};
const C0 = [0, HY, RZ];
export const ORBITS = {
  mid: {c: [0, 12.5, RZ], r: [34, 40], h: [2, 3.5], a: [-70, 14], fov: 42},
  fin: {c: [0, 11.6, RZ], r: [38, 33], h: [-4, 1.5], a: [78, -14], fov: 42},
};
export const CAMS = {
  hook0: {pos: [5, 10.5, 28], look: [0.2, 13.2, -3], fov: 42},
  hook1: {pos: [4, 9.5, 36], look: [0, 11, -3], fov: 42},
  hook2: {pos: [2.5, 9, 40], look: [0, 9.6, -3], fov: 42},
  fea0: {pos: [-3.4, 12, 25], look: [0.4, 14, -3], fov: 42},
  fea1: {pos: [-2.4, 12.4, 23], look: [0.4, 13.6, -3], fov: 42},
  wide0: {pos: [20, 7, 50], look: [0, 9.5, -8], fov: 42},
  wide1: {pos: [15, 7.5, 45], look: [0, 10, -8], fov: 42},
  front0: {pos: [1.5, 12, 41], look: [0, 12.2, -3], fov: 42},
  front1: {pos: [0.8, 12.6, 38], look: [0, 12.6, -3], fov: 42},
  tip0: {pos: [10.5, 15.5, 7], look: [2.5, 14.8, -2.8], fov: 50},
  tip1: {pos: [9.6, 16.4, 8.5], look: [2.5, 14.6, -2.8], fov: 50},
  sm0: {pos: [-3, 14.5, 38], look: [0, 12.6, -3], fov: 42},
  sm1: {pos: [-1.5, 15, 34], look: [0, 12.8, -3], fov: 42},
  bird0: {pos: [3.2, 19, 44], look: [0.4, 12.4, -3], fov: 44},
  bird1: {pos: [2.2, 16.6, 13], look: [0.8, 13.6, -3], fov: 44},
  all0: {pos: [5, 13, 35], look: [0, 12.6, -3], fov: 42},
  all1: {pos: [3.5, 13.6, 36], look: [0, 12.6, -3], fov: 42},
  one0: {pos: [-3.2, 18, 42], look: [0, 12.6, -3], fov: 44},
  one1: {pos: [-2.4, 16, 30], look: [0, 13, -3], fov: 44},
  one2: {pos: [-9, 20, 27], look: [0, 13.4, -3], fov: 44},
  four0: {pos: [1.6, 11, 43], look: [0, 7.6, -8], fov: 42},
  four1: {pos: [-0.8, 10.4, 41], look: [0, 7.6, -8], fov: 42},
  nl0: {pos: [16, 30, 34], look: [0, 9.6, -4], fov: 42},
  nl1: {pos: [11, 31, 29], look: [0.2, 11.4, -3.6], fov: 42},
  nl2: {pos: [6, 31, 25], look: [0.2, 12.2, -3.2], fov: 42},
  sa0: {pos: [-10, 7, 36], look: [0, 11.6, -3], fov: 42},
  sa1: {pos: [-7, 8, 33], look: [0, 12, -3], fov: 42},
  can0: {pos: [3.3, 2.0, 20.4], look: [0.9, 2.5, 8], fov: 46},
  can1: {pos: [3.0, 1.9, 19.4], look: [0.85, 2.5, 8], fov: 46},
  many0: {pos: [-12, 11, 60], look: [-1, 9, -10], fov: 42},
  many1: {pos: [-6, 11.5, 56], look: [0, 9, -10], fov: 42},
  heat0: {pos: [7, 13, 27], look: [0, 14.6, -2.6], fov: 42},
  heat1: {pos: [4.4, 14.6, 22], look: [0, 16.2, -2.6], fov: 42},
  home0: {pos: [1.4, 5, 38], look: [-0.6, 8, 0], fov: 46},
  home1: {pos: [0.6, 5.2, 35.5], look: [-0.7, 8.2, 0], fov: 46},
  cover: {pos: [4, 11, 33], look: [0, 12.2, -3], fov: 42},
};

const NY = 56, SG = 10; // кольца лопасти вдоль длины — краска красит кольца
function bladeGeo() {
  const R = (y) => (y < 0.7 ? 0.2 : y < 1.8 ? lerp(0.2, 0.44, sm((y - 0.7) / 1.1)) : lerp(0.44, 0.1, Math.pow((y - 1.8) / (LB - 1.8), 0.85)));
  const P = [], I = [], Y = [];
  for (let i = 0; i <= NY; i++) { const y = lerp(0.25, LB, i / NY), r = i === NY ? 0.02 : R(y), f = y < 0.7 ? 1 : lerp(1, 0.26, sm((y - 0.7) / 1.1));
    for (let k = 0; k < SG; k++) { const a = k / SG * Math.PI * 2; P.push(Math.cos(a) * r, y, Math.sin(a) * r * f); Y.push(y); } }
  for (let i = 0; i < NY; i++) for (let k = 0; k < SG; k++) { const a = i * SG + k, b = i * SG + (k + 1) % SG, c = a + SG, d = b + SG; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); g.computeVertexNormals();
  g.userData.Y = Y; return g;
}
const CW = new THREE.Color('#fbf8f0'), CB = new THREE.Color('#23262d'), CR = new THREE.Color('#d8321f'), CH = new THREE.Color('#ff6a24'), tmp = new THREE.Color();
function paint(b, pb, red, heat) { // краска ползёт от корня к кончику
  const key = `${pb.toFixed(3)}_${red.toFixed(3)}_${heat.toFixed(3)}`; if (b.userData.key === key) return; b.userData.key = key;
  const Y = b.geometry.userData.Y, c = b.geometry.attributes.color, lim = lerp(0.2, LB + 0.2, pb);
  for (let i = 0; i < Y.length; i++) { const y = Y[i]; tmp.copy(CW); if (pb > 0 && y <= lim) tmp.copy(CB).lerp(CH, heat * 0.5 * sm((y - 0.5) / 2));
    if (red > 0) { const L = lerp(2, LB, red); if (y <= L && ((y > 2.4 && y < 4.2) || (y > 5.6 && y < 7.4))) tmp.copy(CR); }
    c.setXYZ(i, tmp.r, tmp.g, tmp.b); }
  c.needsUpdate = true;
}
const DISC_FS = `varying vec2 vP; uniform float uS, uB, uG, uR, uA; 
void main(){ float r = length(vP); if (r > ${LB.toFixed(1)}) discard; float rn = r / ${LB.toFixed(1)};
  float edge = smoothstep(1.0, 0.985, rn) * smoothstep(0.03, 0.08, rn);
  float ring = smoothstep(0.955, 0.985, rn);
  vec3 c = mix(vec3(0.95,0.96,0.98), vec3(0.17,0.18,0.20), uG); float a = mix(0.13 + 0.16 * ring, 0.42, uG);
  float d = mod(atan(vP.y, vP.x) - uA, 6.2831853); float k = exp(-d * 1.35) * uB * smoothstep(6.28, 6.1, d);
  float band = uR > 0.5 ? step(0.3, rn) * step(rn, 0.525) + step(0.7, rn) * step(rn, 0.925) : 1.0;
  vec3 dc = uR > 0.5 ? vec3(0.62,0.04,0.02) : vec3(0.02,0.022,0.03);
  k *= band; c = mix(c, dc, k); a = mix(a, 0.86, k);
  gl_FragColor = vec4(c, a * uS * edge); }`;

export function build(scene, sky) {
  const K = makeKit(scene, {tower: '#f1ede4', nac: '#ece7dc', heath: '#8fb562', veld: '#d9ab62', mesa: '#b9785a', mesaT: '#cf9468', shrub: '#8b9a55', shrub2: '#a8a45a', sea: '#4f9fd0', rockN: '#a3a6ac', cabin: '#b8402f',
    qred: '#d8321f', tin: '#c9ced4', tinIn: '#9aa1a8', vane: '#f4efe4', vaneD: '#5a4a3e', quill: '#e6d3a4', pine: '#3f7f5c', forest: '#2e4a3a', c1: '#c8483a', c2: '#2f5f9a', c3: '#e8b23a', c4: '#f2efe8', c5: '#2f3440', canal: '#5a93b0', arcC: '#ffc928', yard: '#8c8a88', heather: '#a98aa6', shrubN: '#6f9a4e'});
  const {add, box, cyl, blob, tree, fir, cloud} = K;
  const grp = (p = scene) => { const g = new THREE.Group(); p.add(g); return g; };
  const land = (parent, f, role, x0, x1, z0, z1, st, o = {}) => { const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx) + (hash3(i, j, 1) - 0.5) * st * 0.5, z = lerp(z0, z1, j / nz) + (hash3(i, j, 2) - 0.5) * st * 0.5; P.push(x, f(x, z) + (hash3(i, j, 3) - 0.5) * (o.j ?? 0.16), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {parent, cast: false}); };
  const seaM = new THREE.MeshLambertMaterial({color: '#4f9fd0', transparent: true, opacity: 0.96, depthWrite: false});
  const sea = (parent, z, d) => { const m = add(new THREE.PlaneGeometry(420, d), 'sea', 0, -0.8, z, {parent, rot: [-Math.PI / 2, 0, 0], cast: false, material: seaM}); m.userData.noLine = true; m.renderOrder = -2; return m; };

  // ── ветряк
  const turbs = [];
  const turbine = (parent, x, y, z, s, ph, kind) => { // kind: 'hero' слушает краску, 'white' — всегда белый
    const g = grp(parent); g.position.set(x, y, z); g.scale.setScalar(s);
    cyl(0.34, 0.62, HY - 0.3, 'tower', 0, (HY - 0.3) / 2, 0, {parent: g, seg: 20, mat: {smooth: true}}); cyl(1.0, 1.15, 0.3, 'concrete', 0, 0.1, 0, {parent: g, seg: 16, cast: false});
    box(0.3, 0.62, 0.1, 'door', 0, 0.62, 0.6, {parent: g, r: 0.02, cast: false});
    box(1.05, 1.1, 2.7, 'nac', 0, HY + 0.05, -0.3, {parent: g, r: 0.2});
    const rot = grp(g); rot.position.set(0, HY, 1.45);
    add(new THREE.SphereGeometry(0.52, 16, 12), 'nac', 0, 0, 0, {parent: rot, mat: {smooth: true}}).scale.set(1, 1, 1.25);
    const bl = []; for (let i = 0; i < 3; i++) { const arm = grp(rot); arm.rotation.z = i * Math.PI * 2 / 3;
      const m = new THREE.Mesh(bladeGeo(), new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: 0.9})); m.castShadow = true; m.receiveShadow = true; arm.add(m); paint(m, 0, 0, 0); bl.push(m); }
    const u = {uS: {value: 0}, uB: {value: 0}, uG: {value: 0}, uR: {value: 0}, uA: {value: 0}};
    const disc = new THREE.Mesh(new THREE.CircleGeometry(LB, 72), new THREE.ShaderMaterial({uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: DISC_FS}));
    disc.position.set(0, HY, 1.3); disc.renderOrder = 5; disc.userData.noLine = true; disc.visible = false; g.add(disc);
    turbs.push({g, rot, bl, disc, u, ph, kind}); return g; };

  // ── общий: главный ветряк
  const heroG = grp(); turbine(heroG, 0, 0, TZ, 1, 0, 'hero');

  // ── 0: остров в Норвегии
  const no = grp();
  const SN = (x, z) => { const flat = sm((Math.hypot(x * 0.8, z - 4) - 14) / 10), up = flat * (1.1 + 1.3 * vnoise(x * 0.09, 1, z * 0.09)); const dn = sm((-z - 24) / 12); return lerp(up - 0.05, -3, dn); };
  land(no, SN, 'heath', -110, 110, -40, 90, 1.5);
  sea(no, -130, 200);
  { const r = rnd(4); for (let i = 0; i < 70; i++) { const x = lerp(-48, 48, r()), z = lerp(-26, 26, r()); if (Math.hypot(x * 0.8, z - 4) < 13) continue; if (z > 8 && Math.abs(x) < 24) continue; const s = 0.5 + r() * 1.3; add(blob(s, 300 + i, 0.25, 1.2, 1.3, 0.7, 1), 'rockN', x, SN(x, z) + s * 0.15, z, {parent: no}); } }
  const tufts = (parent, f, n, x1, z0, z1, seed, avoid) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const x = lerp(-x1, x1, r()), z = lerp(z0, z1, r()), s = 0.22 + r() * 0.34; if (avoid(x, z)) continue; add(blob(s, 1200 + seed * 7 + i, 0.25, 1.4, 1.4, 0.75, 1.2), r() < 0.45 ? 'heather' : 'shrubN', x, f(x, z) + s * 0.25, z, {parent}); } };
  tufts(no, SN, 190, 26, -10, 36, 5, (x, z) => Math.hypot(x, z + 4) < 2.5 || (z > 3.8 && z < 10 && Math.abs(x) < 8.5));
  for (const [x, z, s] of [[-26, -52, 5], [18, -60, 7], [42, -50, 5], [-52, -66, 8], [3, -78, 5]]) add(blob(s, x + 90, 0.25, 1.2, 1.9, 0.4, 1), 'rockN', x, -0.9, z, {parent: no, cast: false});
  { hills({add: (g, r, x, y, z, o) => add(g, r, x, y, z, {...o, parent: no})}, 'hillFar', -120, -185, (x, z) => -3 + 26 * sm((-z - 120) / 45) * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.045 + 1.1))) + 5 * vnoise(x * 0.08, 3, z * 0.08), 6); }
  for (const [x, z, ry] of [[-13, -15, 0.3], [-16.5, -12.5, 0.1], [14, -17, -0.4]]) { const g = grp(no); g.position.set(x, SN(x, z), z); g.rotation.y = ry; box(1.5, 1.0, 1.0, 'cabin', 0, 0.5, 0, {parent: g, r: 0.02}); const rf = add(new THREE.CylinderGeometry(0.72, 0.72, 1.7, 3, 1), 'dark', 0, 1.16, 0, {parent: g, rot: [Math.PI / 2, Math.PI / 2, 0]}); rf.rotation.set(0, 0, Math.PI / 2); rf.scale.set(0.8, 1, 1); box(0.3, 0.34, 0.06, 'white', 0.35, 0.55, 0.52, {parent: g, r: 0.01, cast: false}); box(0.3, 0.34, 0.06, 'white', -0.35, 0.55, 0.52, {parent: g, r: 0.01, cast: false}); }
  const noT = grp(no); turbine(noT, -15, SN(-15, -20), -20, 0.8, 1.1, 'white'); turbine(noT, 15, SN(15, -21), -21, 0.8, 2.3, 'white'); turbine(noT, -31, SN(-31, -17), -17, 0.85, 0.4, 'white'); turbine(noT, 31, SN(31, -16), -16, 0.85, 3.0, 'white');

  // ── 1: четыре ветряка на склоне и перья
  const fo = grp();
  const S1 = (x, z) => 7.6 * sm((-z - 9) / 8) + sm((Math.abs(x) - 13) / 10) * (1 + 1.4 * vnoise(x * 0.1, 4, z * 0.1));
  land(fo, S1, 'heath', -90, 90, -46, 80, 1.4);
  hills({add: (g, r, x, y, z, o) => add(g, r, x, y, z, {...o, parent: fo})}, 'hillFar', -90, -170, (x, z) => 2 + 24 * sm((-z - 90) / 50) * (0.4 + 0.6 * Math.abs(Math.sin(x * 0.045 + 0.4))) + 4 * vnoise(x * 0.08, 3, z * 0.08), 6);
  turbine(fo, -4.7, 0, TZ, 0.55, 0.3, 'hero'); turbine(fo, 4.7, 0, TZ, 0.55, 1.5, 'hero'); turbine(fo, -4.7, 7.5, -21, 0.55, 2.4, 'hero'); turbine(fo, 4.7, 7.5, -21, 0.55, 0.9, 'hero');
  { const r = rnd(8); for (let i = 0; i < 34; i++) { const s = r() < 0.5 ? -1 : 1, x = s * lerp(10.5, 30, r()), z = lerp(-26, 14, r()), q = 0.4 + r(); add(blob(q, 400 + i, 0.25, 1.2, 1.3, 0.7, 1), 'rockN', x, S1(x, z) + q * 0.1, z, {parent: fo}); } }
  tufts(fo, S1, 120, 13, -8, 27, 6, (x, z) => (z > 3.8 && z < 10 && Math.abs(x) < 8.5) || Math.hypot(Math.abs(x) - 4.7, z + 4) < 1.6);
  // перья: 18 штук в два ряда, воткнуты в землю
  const feG = grp(), FE = [];
  const vaneGeo = (k) => { const s = new THREE.Shape(); if (!k) { s.moveTo(0, 0.5); s.bezierCurveTo(0.42, 0.7, 0.42, 1.5, 0.18, 1.86); s.lineTo(-0.16, 1.86); s.bezierCurveTo(-0.34, 1.5, -0.32, 0.8, 0, 0.5); } else { s.moveTo(0.18, 1.86); s.bezierCurveTo(0.12, 2.1, 0.05, 2.25, -0.02, 2.36); s.bezierCurveTo(-0.08, 2.2, -0.12, 2.0, -0.16, 1.86); s.closePath(); }
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.05, bevelEnabled: false, curveSegments: 8}); g.translate(0, 0, -0.025); return g; };
  const vg = vaneGeo(0), vt = vaneGeo(1);
  const feather = (p) => { const g = grp(p); add(vg, 'vane', 0, 0, 0, {parent: g}); add(vt, 'vaneD', 0, 0, 0, {parent: g}); cyl(0.022, 0.04, 2.1, 'quill', 0, 1.05, 0.0, {parent: g, seg: 6}).scale.set(1, 1, 1.6); return g; };
  { const r = rnd(12); for (let i = 0; i < 18; i++) { const row = i < 9 ? 0 : 1, k = i % 9, g = feather(feG); g.position.set((k - 4) * 1.55 + (row ? 0.5 : -0.3), -0.1, row ? 8.6 : 5.2); g.rotation.set(0, (r() - 0.5) * 0.7, (r() - 0.5) * 0.4); FE.push(g); } }
  const drift = feather(scene); drift.scale.setScalar(1.15);

  // ── 2: Голландия — порт и поля, пёстрый фон
  const nl = grp();
  { const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rnd(21); const col = ['#93b860', '#2f4636', '#d9cd86', '#5d6b45', '#e9e4d4', '#3b4038', '#a8c46e', '#7a5a42', '#2c3b34', '#c9d08a'];
    let y = 0; while (y < n) { const h = 34 + r() * 26; let x = 0; while (x < n) { const w = 28 + r() * 48; g.fillStyle = col[Math.floor(r() * col.length)]; g.fillRect(x, y, w + 1, h + 1); x += w; } g.fillStyle = '#5a93b0'; g.fillRect(0, y - 5, n, 10); y += h; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    add(new THREE.PlaneGeometry(190, 190), 'white', 0, 0, -45, {parent: nl, rot: [-Math.PI / 2, 0, 0], cast: false, material: new THREE.MeshStandardMaterial({map: t, roughness: 1})}); }
  { const r = rnd(33), cs = ['c1', 'c2', 'c3', 'c4', 'c5']; // контейнерный двор
    box(26, 0.12, 15, 'yard', -9, 0.35, -19, {parent: nl, r: 0.02, cast: false}); box(18, 0.12, 12, 'yard', 14, 0.35, -10, {parent: nl, r: 0.02, cast: false});
    const stack = (x, z) => { const h = 1 + Math.floor(r() * 3); for (let k = 0; k < h; k++) box(2.4, 0.56, 0.7, cs[Math.floor(r() * 5)], x, 0.7 + k * 0.58, z, {parent: nl, r: 0.02}); };
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (r() < 0.86) stack(-20.4 + i * 2.8, -25.4 + j * 1.55); for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) if (r() < 0.86) stack(7 + i * 2.8, -15 + j * 1.6);
    for (const [x, z] of [[-13, -6], [-8.5, -8], [-13.5, -1.5]]) { cyl(1.9, 1.9, 1.8, 'c4', x, 0.95, z, {parent: nl, seg: 20}); cyl(1.7, 1.9, 0.25, 'tin', x, 1.98, z, {parent: nl, seg: 20}); }
    for (let i = 0; i < 90; i++) { const x = lerp(-45, 45, r()), z = lerp(-75, 6, r()); if ((x > -24 && x < 24 && z > -29 && z < 1) || Math.hypot(x, z + 4) < 5) continue; const s = 0.8 + r() * 0.9; add(blob(s, 700 + i, 0.2, 1.4), r() < 0.6 ? 'forest' : 'pine', x, s * 0.6, z, {parent: nl}); } }
  turbine(nl, -24, 0, -46, 1, 1.4, 'hero'); turbine(nl, 22, 0, -44, 1, 2.6, 'hero');

  // ── 3: ЮАР — рыжая степь и столовые горы
  const sa = grp();
  const SA = (x, z) => sm((Math.hypot(x, z - 6) - 17) / 14) * (0.7 + 1.6 * vnoise(x * 0.07, 6, z * 0.07));
  land(sa, SA, 'veld', -110, 110, -90, 90, 1.8);
  for (const [x, z, r0, h] of [[-44, -92, 26, 19], [14, -108, 34, 24], [66, -90, 24, 16], [-96, -104, 30, 21]]) { cyl(r0 * 0.72, r0 * 1.35, h, 'mesa', x, h / 2 - 1, z, {parent: sa, seg: 11, cast: false}); cyl(r0 * 0.7, r0 * 0.74, 3.4, 'mesaT', x, h + 0.5, z, {parent: sa, seg: 11, cast: false}); }
  { const r = rnd(41); for (let i = 0; i < 170; i++) { const x = lerp(-50, 50, r()), z = lerp(-60, 22, r()); if (Math.hypot(x, z + 4) < 3.5 || (Math.abs(x) < 6 && z > 6)) continue; const s = 0.25 + r() * 0.5; add(blob(s, 800 + i, 0.25, 1.4, 1.2, 0.8, 1.1), r() < 0.6 ? 'shrub' : 'shrub2', x, SA(x, z) + s * 0.35, z, {parent: sa}); }
    for (const [x, z] of [[6.8, 9.5], [-6.6, 11], [-3.8, 12.6], [5.4, 13.2]]) add(blob(0.42, 960 + x, 0.25, 1.4, 1.2, 0.8, 1.1), 'shrub', x, 0.2, z, {parent: sa}); }
  turbine(sa, -17, SA(-17, -26), -26, 0.9, 0.8, 'hero'); turbine(sa, 17, SA(17, -30), -30, 0.9, 2.0, 'hero');
  // банка краски и валик
  const can = grp(sa); can.position.set(1.35, 0, 13.2);
  cyl(0.5, 0.5, 0.95, 'tin', 0, 0.55, 0, {parent: can, seg: 24, open: true, mat: {smooth: true, side: THREE.DoubleSide}}); cyl(0.515, 0.515, 0.42, 'qred', 0, 0.52, 0, {parent: can, seg: 24, open: true, mat: {smooth: true}}); cyl(0.47, 0.47, 0.05, 'qred', 0, 0.9, 0, {parent: can, seg: 24, cast: false});
  add(new THREE.TorusGeometry(0.5, 0.03, 8, 28), 'tinIn', 0, 1.03, 0, {parent: can, rot: [Math.PI / 2, 0, 0]}); add(new THREE.TorusGeometry(0.55, 0.018, 6, 24, Math.PI), 'tinIn', 0, 0.86, 0, {parent: can, rot: [0.5, 0, 0]});
  { const w = grp(sa); w.position.set(2.35, 0.16, 13.9); w.rotation.y = 0.5; cyl(0.15, 0.15, 0.8, 'qred', 0, 0, 0, {parent: w, rot: [0, 0, Math.PI / 2], seg: 14}); cyl(0.025, 0.025, 0.5, 'tinIn', 0.45, 0, 0.24, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 6}); cyl(0.05, 0.05, 0.7, 'woodDark', 0.45, 0, 0.8, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 8}); }

  // ── 4: дом у ветряка (на норвежской земле не стоим — своя лужайка)
  const ho = grp(); const S4 = (x, z) => sm((-z - 16) / 20) * (1.5 + 2 * vnoise(x * 0.07, 2, z * 0.07)) + sm((Math.abs(x) - 16) / 12) * (1 + 1.5 * vnoise(x * 0.09, 8, z * 0.09));
  land(ho, S4, 'grass', -100, 100, -70, 80, 1.6);
  hills({add: (g, r, x, y, z, o) => add(g, r, x, y, z, {...o, parent: ho})}, 'hillMid', -68, -150, (x, z) => 1.5 + 15 * sm((-z - 68) / 50) * (0.5 + 0.5 * Math.sin(x * 0.05 + 2)) + 2 * vnoise(x * 0.1, 3, z * 0.1), 5);
  { const g = grp(ho); g.position.set(-3.6, 0.05, 11.5); g.scale.setScalar(0.72); g.rotation.y = 0.25; house(K, 0, -2.2, 2.2, {parent: g}); }
  { const n0 = scene.children.length; fir(-9.5, 0, 8, 1.5); fir(-8.2, 0, 3.5, 1.2); tree(5.0, 0, 8, 1.7, 0.95, 5); tree(9.5, 0, 6, 1.8, 1.0, 9); for (const [x, z] of [[-14, -6], [-18, -14], [14, -10], [19, -4], [-24, -8], [24, -16]]) fir(x, S4(x, z), z, 1.3); for (const o of scene.children.slice(n0)) ho.add(o); }
  for (let i = 0; i < 11; i++) { box(0.14, 0.8, 0.08, 'white', -0.4 + i * 0.62, 0.4, 16, {parent: ho, r: 0.02}); } for (const y of [0.28, 0.58]) box(6.6, 0.08, 0.06, 'white', 2.7, y, 15.92, {parent: ho, r: 0.01});

  const clouds = [cloud(sky, -26, 34, -95, 3.6, 51), cloud(sky, 20, 42, -105, 4.2, 52), cloud(sky, 48, 30, -90, 3.0, 53), cloud(sky, -58, 28, -88, 3.0, 54), cloud(sky, 2, 27, -115, 2.6, 55)];

  // след кончика: дуга радиусом чуть больше лопасти
  const AN = 180, arcM = (() => { const pts = []; const P = [], I = [], r0 = LB + 0.12, r1 = LB + 0.42; for (let i = 0; i <= AN; i++) { const a = Math.PI / 2 - i / AN * Math.PI * 2; for (const r of [r0, r1]) P.push(Math.cos(a) * r, Math.sin(a) * r, 0); } for (let i = 0; i < AN; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffc928', side: THREE.DoubleSide})); m.position.set(0, HY, RZ + 0.1); m.userData.noLine = true; m.frustumCulled = false; scene.add(m); return m; })();
  const dot = add(new THREE.SphereGeometry(0.34, 14, 10), 'arcC', 0, 0, 0, {cast: false, mat: {emissive: true, ei: 0.5}});

  const animate = (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0), pb = q.pb ?? 0, allb = q.allb ?? 0, red = q.red ?? 0, S = sm(q.smear ?? 0), heat = q.heat ?? 0, fe = q.fe ?? 0;
    heroG.visible = loc !== 1; no.visible = loc === 0; fo.visible = loc === 1; nl.visible = loc === 2; sa.visible = loc === 3; ho.visible = loc === 4;
    const man = q.ang !== undefined, base = man ? q.ang * Math.PI / 180 : W * (q.wk ?? 1) * t + (q.a0 ?? 0);
    for (const o of turbs) {
      if (!o.g.parent.visible) continue;
      const hero = o.kind === 'hero', a = base * (man && o.ph ? 0 : 1) + (man && o.ph ? W * t : 0) + o.ph; o.rot.rotation.z = -a;
      const s = hero ? S : 0;
      o.bl.forEach((m, i) => { const dark = i === 0 && (pb > 0 || red > 0); paint(m, hero ? Math.max(i === 0 ? pb : 0, allb) : 0, hero && i === 0 ? red : 0, hero && i === 0 ? heat : 0);
        const op = dark && !allb ? 1 : 1 - 0.95 * s; m.material.transparent = op < 0.99; m.material.opacity = op; m.material.depthWrite = op > 0.6; m.userData.noLine = op < 0.6; m.castShadow = op > 0.5; });
      o.disc.visible = s > 0.01; o.u.uS.value = s; o.u.uB.value = hero && !allb && (pb > 0.5 || red > 0.5) ? 1 : 0; o.u.uG.value = allb; o.u.uR.value = red; o.u.uA.value = Math.PI / 2 - a;
    }
    const ar = q.arc ?? 0; arcM.visible = dot.visible = ar > 0 && man; if (arcM.visible) { const n = Math.min(AN, Math.max(0, Math.floor(q.ang / 360 * AN))); arcM.geometry.setDrawRange(0, n * 6); const a = Math.PI / 2 - q.ang * Math.PI / 180; dot.position.set(Math.cos(a) * (LB + 0.27), HY + Math.sin(a) * (LB + 0.27), RZ + 0.15); }
    feG.visible = loc < 2 && fe > 0.01; FE.forEach((g, i) => { const k = sm(fe - i); g.visible = k > 0.02; g.scale.setScalar(Math.max(0.01, k)); });
    const d = q.drift ?? -1; drift.visible = d >= 0; if (d >= 0) { drift.position.set(-1.6 + 1.5 * Math.sin(d * 5), lerp(18.4, 9.6, d), 14.5); drift.rotation.set(-0.35 + 0.2 * Math.sin(d * 5), -0.3, -0.35 + 0.6 * Math.sin(d * 5 + 1.2)); }
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.2 + 0.05 * i); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
