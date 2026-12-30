// @ts-nocheck
// Мир «Труба на ногах» (30.12, «Сплав 2»): нефтепровод через Аляску. 1 ед. = 1 м. Труба идёт вдоль −z к горам.
// q: set 0 — поперечный срез мёрзлой земли (плоскость z = 0) | 1 — длинная труба сверху (прямая → зигзаг) | 2 — разлом (z = ZF), дальняя плита уезжает вправо
//  общее: snow 0..1 зима, aur 0..1 северное сияние
//  set 0: py — высота центра трубы у среза (−2.8 закопана, 3.55 на ногах); thaw 0..1 яма под трубой; brk 0..1 трещина и нефть; legs 0..1 ноги, балка и труба встают сверху; soft 0..1 тает у ног, sink 0..1 ноги тонут;
//         hp 0..1 трубки с аммиаком вошли в ноги; cyc 0..1 круговорот аммиака; frz 0..1 лёд вокруг ноги; heat 0..1 жар у закопанной трубы
//  set 1: hot 0..1 прямая труба удлиняется и слетает; zig 0..1 зигзаг; ex 0..1 зигзаг дышит вбок
//  set 2: slip 0..1 сдвиг 4,3 м; crk 0..1 разрыв; shk 0..1 тряска; lay 0..1 рельсы и труба встают сверху; sway 0..1 труба скользит по рельсам туда-обратно; sx, sz — куда смотрит солнце с тенью
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 1600, FOG = [220, 1250], SHADOW = 30, SUNAT = [0, 0, 0], SKYR = 1400, SKYFOLLOW = 1;
const ZF = -30, SL = 4.3, LX = 1.95, PR = 0.78, DEEP = 8.2;
export const T = {
  pit: [3.3, -5.2, 0.1], hot: [0.6, -2.6, 0.7], leg: [1.95, 1.2, 0.4], tube: [1.95, -4.6, 0.1], fins: [1.95, 5.4, 0.2], ice: [3.3, -5, 0.1], mud: [2.9, -1.6, 0.1], tusk: [-4.4, -6.6, 0.2], perm: [-3.4, -4.6, 0.1],
  rail: [4.6, 0.9, -12], shoe: [0, 1.4, -12], fault: [-6, 0.3, -30], zigz: [13, 3.2, -98], road: [13, 0.2, -44], pipe2: [0, 2.2, -20],
};
export const ORBITS = {hook: {c: [7, 0, -29], r: [46, 40], h: [17, 14], a: [-42, 8], fov: 46}};
export const CAMS = {
  k0: {pos: [12.567, 14, 10.611], look: [7, 0, -29], fov: 46}, k1: {pos: [9.5, 11.5, 5], look: [7, 0, -30], fov: 46},
  a0: {pos: [26, 17, 38], look: [0, 1, -40], fov: 44}, a1: {pos: [15, 7.5, 27], look: [-1.5, -0.6, -8], fov: 42},
  b0: {pos: [6.4, 1.4, 19.5], look: [0.2, -2.4, 0], fov: 42}, b1: {pos: [4.4, 0.4, 17.5], look: [0.2, -3.1, 0], fov: 42}, b2: {pos: [3.0, -0.4, 16], look: [0.1, -3.6, 0], fov: 42},
  l0: {pos: [8.4, 5.6, 21], look: [0.2, 0.9, -2], fov: 42}, l1: {pos: [6.4, 3.6, 19.5], look: [0.2, -0.3, 0], fov: 42}, l2: {pos: [4.6, 1.2, 15.5], look: [0.5, -1.6, 0], fov: 42},
  h0: {pos: [7.2, 6.4, 18.5], look: [0.8, 1.2, 0], fov: 42}, h1: {pos: [5.2, -1.4, 12.5], look: [1.5, -3.4, 0], fov: 42}, h2: {pos: [4.4, -3.4, 9.2], look: [1.9, -5.0, 0], fov: 42},
  h3: {pos: [6.0, 4.4, 14.5], look: [1.4, 3.2, -1], fov: 42}, h4: {pos: [5.4, 3.0, 22], look: [0.3, -1.2, 0], fov: 42},
  z0: {pos: [16, 20, 20], look: [0, 1, -48], fov: 44}, z1: {pos: [13, 25, 16], look: [0, 0, -52], fov: 44}, z2: {pos: [20, 40, 34], look: [0, 0, -86], fov: 44}, z3: {pos: [16, 44, 26], look: [1, 0, -92], fov: 44},
  f0: {pos: [7, 13, 10], look: [6, 0, -30], fov: 44}, f1: {pos: [6.6, 11, 7], look: [5.6, 0, -30], fov: 44},
  r0: {pos: [6.8, 3.4, -0.4], look: [1.4, 0.9, -13], fov: 44}, r1: {pos: [5.6, 3.0, 0.6], look: [1.0, 1.0, -12.5], fov: 44}, r2: {pos: [8.6, 7.6, 7], look: [3, 0.8, -24], fov: 44},
  q0: {pos: [6.5, 13, 9], look: [7, 0, -30], fov: 46}, q1: {pos: [6, 9.5, 1], look: [6.4, 0, -30], fov: 46}, q2: {pos: [5.6, 7.4, -4], look: [5.6, 0.2, -30], fov: 46},
  e0: {pos: [10, 13, 2], look: [6, 0.8, -30], fov: 46}, e1: {pos: [8.5, 11, 6], look: [6.6, 1.5, -33], fov: 46}, e2: {pos: [9.5, 13, 14], look: [6.6, 6.5, -40], fov: 46},
  cover: {pos: [8, 12, 4], look: [6.8, 0, -31], fov: 46},
};
const hs = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const c01 = (x) => Math.min(1, Math.max(0, x));
const tri = (u) => { const f = ((u % 1) + 1) % 1; return f < 0.25 ? sm(f / 0.25) : f < 0.5 ? 1 : f < 0.75 ? 1 - sm((f - 0.5) / 0.25) : 0; }; // зигзаг трапециями

export function build(scene, sky) {
  const K = makeKit(scene, {}), {cloud, blob} = K, H = makeHero(scene), {M} = H;
  const sun = scene.children.find((c) => c.isDirectionalLight && c.castShadow), aim = new THREE.Vector3();
  // цвет, который зимой белеет
  const winter = [], wm = (a, b, o = {}) => { const m = new THREE.MeshStandardMaterial({color: a, roughness: 0.95, flatShading: true, ...o}); winter.push([m, new THREE.Color(a), new THREE.Color(b)]); return m; };
  const tundra = wm('#a08c4c', '#eef3f8', {vertexColors: true}), shrubR = wm('#b4492f', '#b98a7c'), shrubY = wm('#d39a35', '#cdb68c'), stoneM = wm('#8d929b', '#a9b3bf'), firM = wm('#2f5b46', '#5d7f78'), firT = wm('#6b4c38', '#6b5a50'), dirt = wm('#6a4a34', '#8a7667'), clod = wm('#7a5a40', '#e9eef4');
  const S0 = H.grp(), S1 = H.grp(), S2 = H.grp(), A = H.grp(S2), B = H.grp(S2), NAT = H.grp();
  const flip = (g) => { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } g.index.needsUpdate = true; return g; };
  const inst = (g, m, n, p, cast = true) => { const e = new THREE.InstancedMesh(g, m, n); e.castShadow = cast; e.receiveShadow = true; e.frustumCulled = false; p.add(e); return e; };
  const D = new THREE.Object3D(), put = (im, i, x, y, z, ry = 0, s = 1, rz = 0) => { D.position.set(x, y, z); D.rotation.set(0, ry, rz); Array.isArray(s) ? D.scale.set(...s) : D.scale.setScalar(s); D.updateMatrix(); im.setMatrixAt(i, D.matrix); };

  // ── горы со снегом (как в ledkor)
  { const mt = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.95}), c1 = new THREE.Color('#66758f'), c2 = new THREE.Color('#f3f7fb'), c3 = new THREE.Color('#7b7a62');
    [[-190, -700, 112, 190], [40, -760, 150, 230], [250, -700, 108, 190], [-420, -720, 118, 210], [480, -740, 124, 220], [130, -610, 58, 120], [-70, -600, 52, 120], [330, -590, 50, 120], [-300, -580, 52, 120], [650, -700, 100, 200], [-640, -700, 100, 200]].forEach(([x, z, h, r], k) => {
      const g = new THREE.ConeGeometry(r, h, 34, 16).toNonIndexed(), p = g.attributes.position, col = [], f = (a, b, c) => vnoise(a * 0.034 + k * 9, b * 0.05, c * 0.034) - 0.5;
      for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), q = 1 + 0.75 * f(a, b, c); p.setXYZ(i, a * q, b + h * 0.16 * f(c, a, b), c * q); }
      for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / h + 0.5, w = y + 0.22 * f(p.getX(i) * 2, y * 60, p.getZ(i) * 2), cc = w > 0.36 ? c2 : w < 0.14 ? c3 : c1; for (let j = 0; j < 3; j++) col.push(cc.r, cc.g, cc.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const e = new THREE.Mesh(g, mt); e.position.set(x, h / 2 - 8, z); e.rotation.y = 0.9 + k * 1.7; NAT.add(e); }); }
  [[-260, 300, -900, 34, 51], [220, 380, -950, 40, 52], [460, 260, -860, 26, 53], [-520, 240, -820, 30, 54]].forEach((a) => cloud(sky, ...a));
  // северное сияние: две занавеси
  const auU = {uT: {value: 0}, uK: {value: 0}}, auM = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, fog: false, uniforms: auU,
    vertexShader: 'varying vec2 vUv; uniform float uT; void main(){ vUv = uv; vec3 p = position; p.z += 60.*sin(uv.x*9.+uT*.25)+26.*sin(uv.x*23.-uT*.4); p.y += 26.*sin(uv.x*6.+uT*.2); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec2 vUv; uniform float uT, uK; void main(){ float r = .55+.45*sin(vUv.x*70.+sin(vUv.x*19.+uT*.5)*3.+uT*.35); float a = smoothstep(0.,.16,vUv.y)*pow(1.-vUv.y,1.6)*(.45+.55*r)*smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x); vec3 c = mix(vec3(.18,.95,.55), vec3(.45,.35,.9), smoothstep(.25,.9,vUv.y)); gl_FragColor = vec4(c*a*uK*.62, 1.); }'});
  [[-60, 285, -1000, 1500, 260], [260, 345, -1080, 1300, 230]].forEach(([x, y, z, w, h]) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 90, 1), auM); e.position.set(x, y, z); e.userData.noLine = true; sky.add(e); });

  // ── поле: сетка с пятнами; x0..x1, z0 (ближе) .. z1
  const field = (p, x0, x1, z0, z1, st, hf, m = tundra) => { const nx = Math.round((x1 - x0) / st), nz = Math.round((z0 - z1) / st), g = new THREE.PlaneGeometry(x1 - x0, z0 - z1, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const a = g.attributes.position, col = [];
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, hf(x, z)); const v = 0.82 + 0.36 * vnoise(x * 0.09 + 5, 1, z * 0.09); col.push(v, v * (0.94 + 0.12 * vnoise(x * 0.05, 8, z * 0.05)), v); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.receiveShadow = true; p.add(e); return e; };
  const wave = (x, z) => { const o = sm((Math.abs(x) - 26) / 40); return o * (2.2 * vnoise(x * 0.03, 2, z * 0.03) + 5 * sm((Math.abs(x) - 60) / 120) * vnoise(x * 0.015, 4, z * 0.015)); };
  const firG = (() => { const L = []; for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(0.95 - i * 0.16, 1.25, 7).toNonIndexed(); g.rotateY(i * 0.7); g.translate(0, 1.3 + i * 0.72, 0); L.push(g); } return mergeGeometries(L); })();
  const trunkG = new THREE.CylinderGeometry(0.09, 0.15, 1.2, 6); trunkG.translate(0, 0.5, 0);
  const capG = (() => { const L = []; for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(0.62 - i * 0.1, 0.6, 7).toNonIndexed(); g.rotateY(i * 0.7 + 0.2); g.translate(0, 1.78 + i * 0.72, 0); L.push(g); } return mergeGeometries(L); })(), caps = [];
  const snowM = new THREE.MeshStandardMaterial({color: '#f4f7fb', roughness: 0.9, flatShading: true});
  const firs = (p, list) => { const a = inst(firG, firM, list.length, p), b = inst(trunkG, firT, list.length, p), c = inst(capG, snowM, list.length, p, false); list.forEach(([x, y, z, s, rz = 0], i) => { put(a, i, x, y, z, i, s, rz); put(b, i, x, y, z, i, s, rz); put(c, i, x, y + 0.03, z, i, s, rz); }); caps.push(c); return [a, b, c]; };
  // кустики и камни
  const bush = (p, n, seed, xr, z0, z1, gap, hf = wave) => { const r = rnd(seed), G = [blob(0.42, 5, 0.35, 1.5, 1.2, 0.7, 1, 1), blob(0.36, 9, 0.35, 1.5, 1.3, 0.6, 1, 1), blob(0.3, 14, 0.3, 1.4, 1.2, 0.7, 1, 1)], L = [[], [], []];
    for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 2 * xr, z = z0 + (z1 - z0) * Math.pow(r(), 1.3), s = 0.35 + 1.2 * r() * r(), k = i % 7 < 3 ? 0 : i % 7 < 6 ? 1 : 2; if (gap(x, z, s)) continue; L[k].push([x, hf(x, z) + 0.08, z, s]); }
    L.forEach((l, k) => { if (!l.length) return; const e = inst(G[k], [shrubR, shrubY, stoneM][k], l.length, p); l.forEach(([x, y, z, s], i) => put(e, i, x, y, z, i * 1.3, s)); }); };

  // ── труба: одна живая сетка на все места
  const NS = 260, NR = 20, pg = new THREE.BufferGeometry(), PP = new Float32Array((NS + 1) * (NR + 1) * 3), PN = new Float32Array(PP.length), PU = new Float32Array((NS + 1) * (NR + 1) * 2), PI = [];
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; PI.push(a, a + 1, b, b, a + 1, b + 1); }
  pg.setAttribute('position', new THREE.BufferAttribute(PP, 3)); pg.setAttribute('normal', new THREE.BufferAttribute(PN, 3)); pg.setAttribute('uv', new THREE.BufferAttribute(PU, 2)); pg.setIndex(PI);
  const seam = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 512); const q = g.createLinearGradient(0, 0, 0, 34); q.addColorStop(0, '#59626b'); q.addColorStop(0.35, '#8b959e'); q.addColorStop(0.5, '#ffffff'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.fillRect(0, 0, 64, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; })();
  const jacket = pbr('#c9d1d8', 0.72, 0.34, {map: seam, side: 2}), pipeM = H.add(pg, jacket); pipeM.frustumCulled = false;
  const zAt = (i, z0, z1) => z0 + (z1 - z0) * Math.pow(i / NS, 1.7);
  const setPipe = (z0, z1, fx, fy) => { for (let i = 0; i <= NS; i++) { const z = zAt(i, z0, z1), x = fx(z), y = fy(z), e = 0.25, dx = (fx(z - e) - fx(z + e)) / (2 * e), l = Math.hypot(1, dx), nx = 1 / l, nz = dx / l; // поперёк трубы в плане
      for (let j = 0; j <= NR; j++) { const a = j / NR * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = i * (NR + 1) + j; PP[o * 3] = x + c * PR * nx; PP[o * 3 + 1] = y + s * PR; PP[o * 3 + 2] = z + c * PR * nz; PN[o * 3] = c * nx; PN[o * 3 + 1] = s; PN[o * 3 + 2] = c * nz; PU[o * 2] = j / NR; PU[o * 2 + 1] = -z / 6; } }
    pg.attributes.position.needsUpdate = pg.attributes.normal.needsUpdate = pg.attributes.uv.needsUpdate = true; };
  // торец трубы: рубашка, утеплитель, сталь, нефть
  const cap = H.grp(); { const rg = (r0, r1, m, z) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, 6.2832); const h = new THREE.Path(); h.absarc(0, 0, r0, 0, 6.2832, true); s.holes.push(h); H.add(new THREE.ExtrudeGeometry(s, {depth: 0.1, bevelEnabled: false, curveSegments: 40}), m, cap, 0, 0, z); }; rg(0.71, PR + 0.004, 'alu', 0); rg(0.52, 0.71, 'cut2', 0.03); rg(0.44, 0.52, 'cut', 0.07); }
  const oilD = H.add(new THREE.CircleGeometry(0.445, 40), new THREE.MeshStandardMaterial({color: '#3a2412', roughness: 0.18, metalness: 0.1, emissive: '#e8761a', emissiveIntensity: 0.55}), cap, 0, 0, 0.05);

  // ── опора: балка + две ноги + башмак; рёбра наверху — отдельно
  const TOP = 3.3, BY = 2.35, frameG = (() => { const L = [], b = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); L.push(g); }; b(LX * 2 + 1.0, 0.34, 0.42, 0, BY, 0); for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.33, 0.33, TOP + 0.3, 20).toNonIndexed(); g.translate(s * LX, (TOP - 0.3) / 2, 0); L.push(g); } return mergeGeometries(L); })();
  const finG = (() => { const L = []; for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = s * LX + e * 0.15, c = new THREE.CylinderGeometry(0.055, 0.055, 3.0, 8).toNonIndexed(); c.translate(x, 4.6, 0); L.push(c); for (let k = 0; k < 6; k++) { const g = new THREE.BoxGeometry(0.018, 1.7, 0.22).toNonIndexed(); g.translate(0, 0, 0.12); g.rotateY(k * Math.PI / 3 + 0.3); g.translate(x, 5.15, 0); L.push(g); } } return mergeGeometries(L); })();
  const shoeG = (() => { const a = new THREE.BoxGeometry(1.5, 0.14, 0.75).toNonIndexed(), L = [a]; a.translate(0, 0.07, 0); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.16, 0.34, 0.6).toNonIndexed(); g.rotateZ(s * 0.35); g.translate(s * 0.5, 0.26, 0); L.push(g); } const r = new THREE.TorusGeometry(PR + 0.03, 0.045, 8, 40).toNonIndexed(); r.scale(1, 1, 4); r.translate(0, 0.14 + PR + 0.02, 0); L.push(r); return mergeGeometries(L); })();
  const steelD = pbr('#7d6a5c', 0.55, 0.5, {bump: 'cast', bk: 0.3}), NF = 26, fr = inst(frameG, steelD, NF, scene), fi = inst(finG, M.alu, NF, scene), sh = inst(shoeG, M.steel, NF, scene);
  const PY = BY + 0.17 + 0.14 + PR + 0.02; // центр трубы на опоре

  // ════ set 0: поперечный срез
  const gU = {uTh: {value: 0}, uPy: {value: -2.8}, uSo: {value: 0}, uFr: {value: 0}, uOil: {value: 0}, uLeg: {value: -1}, uSk: {value: 0}, uSn: {value: 0}, uHo: {value: 0}, uHole: {value: 0}, uHeat: {value: 0}};
  const faceM = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.85, side: 2});
  faceM.onBeforeCompile = (s) => { Object.assign(s.uniforms, gU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vTop;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix*vec4(position,1.)).xyz; vTop = uv.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying float vTop; uniform float uTh, uPy, uSo, uFr, uOil, uLeg, uSk, uSn, uHo, uHole, uHeat;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float ced(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); vec2 r=o+vec2(h2(i+o),h2(i+o+7.))-f; float d=dot(r,r); if(d<a){b=a;a=d;} else if(d<b) b=d; } return sqrt(b)-sqrt(a); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p = vW.xy; float dep = vTop; // глубина от поверхности
      if (uHo > .5 && length(p - vec2(0., uPy)) < ${(PR - 0.03).toFixed(2)}) discard;
      for (int i=0;i<2;i++){ float lx = (i==0?-1.:1.)*${LX}; if (uLeg > .01 && abs(p.x-lx) < .335 && p.y > -${DEEP.toFixed(1)}*uLeg - uSk) discard; }
      float n = vn(p*1.3)*.6+vn(p*3.7)*.4, n2 = vn(p*vec2(.5,2.2)+9.);
      vec3 frozen = mix(vec3(.16,.30,.46), vec3(.28,.44,.60), n);
      frozen = mix(frozen, vec3(.66,.82,.93), smoothstep(.70,.78,n2)*.8); // линзы льда
      float ws = smoothstep(.0,.05,.42*smoothstep(-7.,-.9,p.y)*(1.+.3*n) - abs(p.x+6.6+.3*sin(p.y))); frozen = mix(frozen, vec3(.78,.89,.97), ws); // ледяной клин
      vec3 wet = mix(vec3(.17,.10,.06), vec3(.31,.19,.11), n);
      vec3 actv = mix(vec3(.38,.24,.14), vec3(.52,.35,.20), n);
      vec3 c = frozen; float w = 0.;
      c = mix(c, actv, 1.-smoothstep(.75,.95, dep + .25*n));
      c = mix(c, mix(vec3(.62,.44,.18), vec3(.95,.97,1.), uSn), 1.-smoothstep(.10,.16, dep+.06*n));
      float R = uTh*4.3, d0 = length((p - vec2(0., -2.9))*vec2(1., .92)) + (n-.5)*.9*min(1.,uTh*2.); float t0 = R > .05 ? 1.-smoothstep(R-.12, R+.05, d0) : 0.;
      float rs = uSo*1.5, t1 = 0., f1 = 0.;
      for (int i=0;i<2;i++){ float lx = (i==0?-1.:1.)*${LX}; float d = length(vec2(p.x-lx, max(0., -${DEEP.toFixed(1)}-p.y))) + (n-.5)*.5; t1 = max(t1, rs > .05 ? 1.-smoothstep(rs*(1.-.35*dep/8.)-.1, rs*(1.-.35*dep/8.)+.05, d) : 0.); f1 = max(f1, 1.-smoothstep(uFr*2.3-.5, uFr*2.3+.02, d)); }
      float th = max(t0, t1); c = mix(c, wet, th);
      float rim = smoothstep(.0,.5,t0)*(1.-smoothstep(.5,1.,t0)); c = mix(c, vec3(.55,.75,.88), rim*.5);
      if (t0 > .5) { float g = 1.-smoothstep(0., 3.4, length(p-vec2(0.,uPy))); c += vec3(.55,.20,.05)*g*g*uHeat; float oy = -6.6+uOil*2.4; float o = smoothstep(oy+.03, oy-.03, p.y+.05*sin(p.x*3.)); c = mix(c, vec3(.34,.12,.01)*(.7+.6*n), o*step(.02,uOil)); }
      if (uFr > .01) { float e = ced(p*1.7); vec3 ic = mix(vec3(.86,.96,1.), vec3(.36,.70,.92), smoothstep(.0,.22,e)); ic = mix(ic, vec3(.62,.86,.97), .35*n); c = mix(c, ic, f1*step(.12,dep)); }
      diffuseColor.rgb = c; float gWet = th;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.9, .32, gWet);'); };
  const FX = 150, FY = 12, fg = new THREE.PlaneGeometry(1, 1, FX, FY), faceE = new THREE.Mesh(fg, faceM); faceE.receiveShadow = true; faceE.frustumCulled = false; S0.add(faceE);
  const nX = 110, nZ = 74, xs = Array.from({length: nX + 1}, (_, i) => { const u = i / nX * 2 - 1; return Math.sign(u) * (14 * Math.abs(u) + 186 * Math.pow(Math.abs(u), 3)); }), zs = Array.from({length: nZ + 1}, (_, j) => -260 * Math.pow(j / nZ, 1.9)), fxs = Array.from({length: FX + 1}, (_, i) => { const u = i / FX * 2 - 1; return Math.sign(u) * (14 * Math.abs(u) + 186 * Math.pow(Math.abs(u), 3)); });
  const tg = flip(new THREE.PlaneGeometry(1, 1, nX, nZ)), topE = new THREE.Mesh(tg, tundra); { const col = []; for (let j = 0; j <= nZ; j++) for (let i = 0; i <= nX; i++) { const v = 0.82 + 0.36 * vnoise(xs[i] * 0.3 + 5, 1, zs[j] * 0.3); col.push(v, v, v); } tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); } topE.receiveShadow = true; topE.frustumCulled = false; S0.add(topE);
  const surf = (x, z, sag) => { const w = wave(x, z) * sm(-z / 14) + 0.10 * Math.sin(x * 1.1 + 1) * Math.sin(z * 0.7 + 1.5); const d = Math.max(0, 1 - Math.pow(Math.abs(x + 0.25 * Math.sin(z * 0.6)) / 3.9, 2)); return w - sag * 2.0 * d * d * (3 - 2 * d) * (0.86 + 0.14 * Math.sin(z * 0.45)); };
  const setS0 = (sag) => { const a = tg.attributes.position; for (let j = 0; j <= nZ; j++) for (let i = 0; i <= nX; i++) a.setXYZ(j * (nX + 1) + i, xs[i], surf(xs[i], zs[j], sag), zs[j]); a.needsUpdate = true;
    const b = fg.attributes.position, u = fg.attributes.uv; for (let i = 0; i <= FX; i++) { const s = surf(fxs[i], 0, sag); for (let k = 0; k <= FY; k++) { const y = lerp(s, -22, Math.pow(k / FY, 1.6)), o = k * (FX + 1) + i; b.setXYZ(o, fxs[i], y, 0); u.setXY(o, 0, s - y); } } b.needsUpdate = u.needsUpdate = true; };
  bush(S0, 420, 21, 40, -1.2, -120, (x, z) => Math.abs(x) < 4.6 || z > -0.9, (x, z) => surf(x, z, 0));
  { const r = rnd(5), L = []; for (let i = 0; i < 150; i++) { const s = r() < 0.5 ? -1 : 1, x = s * (9 + r() * 75), z = -7 - r() * 190; L.push([x, surf(x, z, 0) - 0.1, z, 0.9 + r() * 0.9]); } firs(S0, L); }
  const drunk = [[-4.6, -5, 1.15, 0.5], [4.9, -8, 1.3, -0.55], [-5.0, -15, 1.4, 0.42], [5.2, -19, 1.2, -0.45], [-4.8, -28, 1.4, 0.5]], dr = firs(S0, drunk.map(([x, z, s]) => [x, 0, z, s])); // «пьяный лес» у ямы
  // находки в мёрзлой земле: бивень, корни, камни
  { const iv = pbr('#e9d9b4', 0, 0.45), pts = Array.from({length: 14}, (_, i) => { const a = -0.5 + i / 13 * 3.3; return new THREE.Vector3(-4.7 + Math.cos(a) * 1.15, -7.2 + Math.sin(a) * 0.95, 0.06); }), cv = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cv, 40, 0.17, 12), p = g.attributes.position; for (let i = 0; i <= 40; i++) { const c = cv.getPointAt(i / 40), k = 0.12 + 0.88 * Math.pow(i / 40, 0.6); for (let j = 0; j <= 12; j++) { const o = i * 13 + j; p.setXYZ(o, c.x + (p.getX(o) - c.x) * k, c.y + (p.getY(o) - c.y) * k, c.z + (p.getZ(o) - c.z) * k); } } g.computeVertexNormals(); H.add(g, iv, S0);
    const r = rnd(33), L = []; for (let i = 0; i < 46; i++) { const x = (r() - 0.5) * 26, y = -2 - r() * 13; if (Math.abs(x) < 4.9 && y > -8.6) continue; if (Math.hypot(x + 4.7, y + 7.2) < 1.9) continue; const g2 = blob(0.14 + r() * 0.3, i + 3, 0.3, 1.4, 1.2, 0.8, 0.5, 1); g2.translate(x, y, 0.02); L.push(g2); } H.add(mergeGeometries(L), pbr('#7f8794', 0, 0.8, {flatShading: true}), S0); }
  // нога в разрезе: задняя половина стальной трубы под землёй, красные кромки, внутри синяя трубка с аммиаком
  const LEGS = [-1, 1].map((s) => { const g = H.grp(S0), half = (r, l, m, p, x, y, z) => H.add(new THREE.CylinderGeometry(r, r, l, 24, 1, true, Math.PI / 2, Math.PI), m, p, x, y, z, {cast: false}); const inn = pbr('#8a93a0', 0.35, 0.5, {side: 2});
    half(0.335, DEEP, inn, g, 0, -DEEP / 2, 0); for (const e of [-1, 1]) H.bbox(0.07, DEEP + 0.05, 0.08, 'cut', g, e * 0.325, -DEEP / 2, 0.03, {b: 0.015}); H.bbox(0.72, 0.16, 0.1, 'cut', g, 0, -DEEP, 0.03, {b: 0.015}); H.bbox(0.8, 0.12, 0.7, inn, g, 0, -DEEP + 0.02, -0.33, {b: 0.01}); H.bbox(0.9, DEEP + 0.3, 0.06, inn, g, 0, -DEEP / 2, -0.42, {b: 0.01});
    H.rod(0.335, TOP + 0.02, steelD, g, 0, TOP / 2 + 0.01, 0); H.ring(0.35, 0.05, 'steel', g, 0, 0.12, 0); H.ring(0.35, 0.045, 'steel', g, 0, TOP - 0.05, 0);
    const t = H.grp(g), tb = half(0.2, DEEP - 0.35, M.cut3, t, 0, -(DEEP - 0.35) / 2 - 0.05, 0.05); for (const e of [-1, 1]) H.bbox(0.035, DEEP - 0.35, 0.05, 'steel', t, e * 0.2, -(DEEP - 0.35) / 2 - 0.05, 0.08, {b: 0.01});
    for (const e of [-1, 1]) { H.rod(0.075, 3.0, 'steel', t, e * 0.15, 4.7, 0); for (let k = 0; k < 9; k++) { const f = H.add(new THREE.BoxGeometry(0.02, 1.8, 0.2), 'alu', t, e * 0.15, 5.2, 0); f.geometry.translate(0, 0, 0.13); f.rotation.y = k * Math.PI * 2 / 9; } H.turned([[0, 6.28], [0.07, 6.26], [0.075, 6.2]], 'steel', t, e * 0.15, 0, 0, {seg: 16}); }
    const pool = H.add(new THREE.PlaneGeometry(0.36, 0.95), new THREE.MeshStandardMaterial({color: '#35c3e8', roughness: 0.1, emissive: '#1c9fd0', emissiveIntensity: 0.5}), t, 0, -DEEP + 0.85, 0.1, {cast: false});
    const up = H.flow([[0, -DEEP + 1.2, 0.16], [0, -4, 0.16], [0, -0.3, 0.16]], 15, 0.055, '#ffffff', t), dn = H.flow([[s * 0.13, -0.3, 0.17], [s * 0.13, -4, 0.17], [s * 0.12, -DEEP + 1.2, 0.17]], 9, 0.045, '#1fb4e6', t), ht = [[-1, 0.3], [1, 0.8], [-1, 1.9], [1, 2.4], [-1, 3.5], [1, 4.0]].map(([e, h]) => H.flow([[e * 1.45, -DEEP + h - 0.35, 0.12], [e * 0.8, -DEEP + h - 0.05, 0.14], [e * 0.24, -DEEP + h + 0.1, 0.16]], 4, 0.065, '#ff8a2a', g, {hot: 1.3})), out = [-1, 1].map((e) => H.flow([[e * 0.3, 4.6, 0.2], [e * 0.6, 5.6, 0.3], [e * 1.0, 7.0, 0.3]], 7, 0.06, '#ff8a2a', g, {hot: 1.3, j: 0.1}));
    const bub = H.flow([[0.02, -DEEP + 0.45, 0.2], [-0.04, -DEEP + 1.3, 0.2]], 7, 0.045, '#ffffff', t, {j: 0.1}); return {g, t, s, up, dn, ht, out, bub, pool}; });
  const beam0 = H.grp(S0); H.bbox(LX * 2 + 1.0, 0.34, 0.42, steelD, beam0, 0, 0, 0); for (const s of [-1, 1]) H.ring(0.36, 0.06, 'steel', beam0, s * LX, 0, 0); const shoe0 = H.add(shoeG, 'steel', S0);
  const crackE = H.add(new THREE.PlaneGeometry(0.3, 0.75), new THREE.MeshBasicMaterial({color: '#2a1408'}), cap, -0.18, -0.62, 0.19, {cast: false}); crackE.rotation.z = 0.3;
  const drops = H.flow([[-0.2, -0.75, 0.25], [-0.3, -1.6, 0.25], [-0.4, -2.6, 0.2]], 12, 0.11, '#c9720c', cap, {j: 0.06});
  const heatF = [0, 1, 2, 3, 4, 5].map((i) => { const a = -0.3 - i * 0.52; return H.flow([[Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.12], [Math.cos(a) * 2.4, Math.sin(a) * 2.4, 0.12]], 4, 0.075, '#ff8a2a', cap, {hot: 1.4}); });
  const steam = H.vapor(S0, 0, 0.1, -3, {n: 7, s: 1.5, op: 0.3, v: 0.2});

  // ════ set 1: поле под длинной трубой
  field(S1, -260, 260, 60, -430, 5, (x, z) => wave(x, z) - 0.02); bush(S1, 1500, 40, 60, 14, -230, (x, z) => Math.abs(x) < 5 && z > -170);
  { const r = rnd(8), L = []; for (let i = 0; i < 620; i++) { const s = r() < 0.5 ? -1 : 1, x = s * (23 + r() * 130), z = 14 - r() * 350; L.push([x, wave(x, z) - 0.1, z, 1.1 + r() * 1.3]); } firs(S1, L); }
  { const m = pbr('#c0a988', 0, 0.95), p = [], idx = []; for (let i = 0; i <= 90; i++) { const z = 40 - i * 5, x = 34 + 7 * Math.sin(z * 0.021); for (const e of [-3, 3]) p.push(x + e, 0.32 + Math.max(wave(x - 3, z), wave(x + 3, z)), z); if (i < 90) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); H.add(g, m, S1, 0, 0, 0, {cast: false}); }

  // озерца на мерзлоте
  { const wmat = pbr('#4c8db0', 0.1, 0.18), bank = wm('#6f6a3a', '#dfe6ee'); [[15.5, -8, 5.5], [-15, -58, 8], [15, -124, 11], [-30, -20, 9], [40, -70, 12], [-42, -120, 14]].forEach(([x, z, R], k) => { for (const [e, m, y] of [[1.12, bank, 0.12], [1, wmat, 0.3]]) { const sh = new THREE.Shape(); for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2, q = R * e * (0.85 + 0.16 * Math.sin(a * 2 + k) + 0.1 * Math.sin(a * 3 + k * 2)); i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.75) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q * 0.75); } H.add(new THREE.ShapeGeometry(sh), m, S1, x, y + Math.max(0, wave(x, z)), z, {rot: [-Math.PI / 2, 0, 0], cast: false}); } }); }

  // ════ set 2: две плиты и разлом
  const flat = (x, z) => wave(x, z) - 0.02; const RX = 12, zz = (x) => 0.9 * Math.sin(x * 0.42) + 0.6 * Math.sin(x * 1.13 + 1); // линия разрыва
  const plate = (P2, far) => { const nx = 150, nz = 46, g = flip(new THREE.PlaneGeometry(1, 1, nx, nz)), a = g.attributes.position, col = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, x = Math.sign(u) * (40 * Math.abs(u) + 230 * Math.pow(Math.abs(u), 3)), k = far ? j / nz : 1 - j / nz, z = far ? ZF + zz(x) * (1 - k) - 400 * Math.pow(k, 1.8) : ZF + zz(x) * (1 - k) + 90 * Math.pow(k, 1.3); a.setXYZ(j * (nx + 1) + i, x, flat(x, z), z); const v = 0.82 + 0.36 * vnoise(x * 0.2 + 5, 1, z * 0.2); col.push(v, v, v); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const e = new THREE.Mesh(g, tundra); e.receiveShadow = true; e.frustumCulled = false; P2.add(e);
    const zr = far ? [-1.2, -330] : [1.2, 60]; // дорога вдоль трубы
    const asph = pbr('#4b5058', 0, 0.9), yel = pbr('#f2b51d', 0, 0.7), strip = (x0, x1, y, m, z0, z1) => { const n = 24, p = [], id = []; for (let i = 0; i <= n; i++) for (const x of [x0, x1]) { const z = i === 0 ? ZF + zz(x) : ZF + lerp(z0, z1, i / n); p.push(x, y, z); if (i < n && x === x0) { const o = i * 2; far ? id.push(o, o + 1, o + 2, o + 2, o + 1, o + 3) : id.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g2.setIndex(id); g2.computeVertexNormals(); H.add(g2, m, P2, 0, 0, 0, {cast: false}); };
    strip(RX - 3.6, RX + 3.6, 0.2, asph, ...zr); strip(RX - 0.14, RX + 0.14, 0.32, yel, ...zr); for (const s of [-1, 1]) strip(RX + s * 3.3 - 0.07, RX + s * 3.3 + 0.07, 0.32, pbr('#eef0f2', 0, 0.7), ...zr);
    for (let i = 0; i < 9; i++) { const z = far ? ZF - 5 - i * 12 : ZF + 5 + i * 8; for (const x of [RX + 4.6]) { H.rod(0.06, 1.5, 'white', P2, x, 0.75, z, 'y', {seg: 8}); H.rod(0.075, 0.35, 'red', P2, x, 1.3, z, 'y', {seg: 8}); } } };
  plate(A, false); plate(B, true);
  { const r = rnd(9), La = [], Lb = []; for (let i = 0; i < 330; i++) { const s = r() < 0.55 ? -1 : 1, x = s > 0 ? 21 + r() * 90 : -(11 + r() * 100), z = 6 - r() * 260; if (Math.abs(z - ZF) < 3) continue; (z > ZF ? La : Lb).push([x, flat(x, z) - 0.1, z, 1.0 + r() * 1.1]); } firs(A, La); firs(B, Lb); }
  // рельсы: длинные балки поперёк трубы на низких тумбах; башмак сидит на трубе
  const RY = 0.78, SY = RY + 0.2, rails = []; const mkRail = (P2, z) => { const g = H.grp(P2, 0, 0, z); H.bbox(13, 0.36, 0.5, 'steel', g, 0, RY, 0, {b: 0.04}); H.bbox(13, 0.09, 0.8, steelD, g, 0, RY - 0.2, 0, {b: 0.02}); for (const x of [-5.4, 0, 5.4]) H.bbox(0.9, 0.62, 1.1, 'concrete', g, x, 0.27, 0, {b: 0.06}); for (const s of [-1, 1]) H.bbox(0.16, 0.5, 0.7, 'red', g, s * 6.45, RY + 0.12, 0, {b: 0.04}); rails.push({z, P2, g}); };
  for (const z of [12, 4, -4, -12, -20]) mkRail(A, z); for (const z of [-39, -47, -56, -65]) mkRail(B, z);
  const lim = (far) => (x, z) => (Math.abs(x) < 7.4 && (Math.abs(x) < 1.6 || rails.some((r) => Math.abs(z - r.z) < 1.3))) || (Math.abs(x - RX) < 4.4) || Math.abs(z - ZF) < 2.5;
  bush(A, 520, 67, 34, ZF + 3, 16, lim(false), flat); bush(B, 620, 62, 50, ZF - 3, -170, lim(true), flat);
  const sh2 = inst(shoeG, pbr('#e2e6ea', 0.6, 0.3), rails.length, S2), PY2 = SY + 0.14 + PR + 0.02;
  // разрыв: тёмная щель и вывороченные глыбы
  const NC = 120, cg = new THREE.PlaneGeometry(1, 1, NC, 1), gap = H.add(cg, pbr('#2b1d14', 0, 1, {side: 2}), S2, 0, 0, 0, {cast: false}); gap.frustumCulled = false;
  const nCl = 150, cl = inst(blob(0.55, 71, 0.4, 1.5, 1.2, 0.75, 1, 1), clod, nCl, S2), dustF = [-14, -7, 0, 8, 15, 23].map((x, i) => H.vapor(S2, x, 0.2, ZF, {n: 6, s: 2.1 + 0.5 * (i % 2), op: 0.5, v: 0.32, color: '#efe6da', dx: 0.5}));
  // грузовик у дороги — мерка и свидетель
  const truck = H.grp(A, RX + 1.7, 0.32, -15); { const c = pbr('#d8572a', 0.3, 0.3, {phys: 1, clearcoat: 0.8}); H.bbox(1.9, 0.62, 5.0, c, truck, 0, 0.78, 0, {b: 0.12}); H.bbox(1.7, 0.72, 1.9, c, truck, 0, 1.42, -0.5, {b: 0.16}); H.bbox(1.5, 0.46, 1.96, pbr('#26313d', 0.4, 0.15), truck, 0, 1.46, -0.5, {b: 0.1}); H.bbox(1.74, 0.4, 0.5, pbr('#26313d', 0.4, 0.15), truck, 0, 1.44, -0.5, {b: 0.1}); H.bbox(1.6, 0.1, 1.9, 'black', truck, 0, 1.12, 1.4, {b: 0.03}); for (const x of [-0.85, 0.85]) for (const z of [-1.6, 1.55]) { H.rod(0.42, 0.3, 'rubber', truck, x, 0.42, z, 'x'); H.rod(0.2, 0.32, 'alu', truck, x, 0.42, z, 'x'); } for (const x of [-0.65, 0.65]) { const l = new THREE.MeshStandardMaterial({color: '#c02a1c', emissive: '#ff3a22', emissiveIntensity: 1.6}); H.bbox(0.3, 0.16, 0.06, l, truck, x, 0.88, 2.5, {b: 0.02}); } }

  const animate = (q) => {
    const s = q.set ?? 0, t = q.t ?? 0, sn = q.snow ?? 0;
    S0.visible = s === 0; S1.visible = s === 1; S2.visible = s === 2;
    for (const [m, a, b] of winter) m.color.lerpColors(a, b, sn);
    for (const c of caps) c.visible = sn > 0.45;
    auU.uT.value = t; auU.uK.value = q.aur ?? 0;
    aim.set(q.sx ?? 0, 0, q.sz ?? (s === 0 ? -4 : s === 1 ? -50 : -22)); D.position.copy(aim).sub(sun.target.position); sun.position.add(D.position); sun.target.position.copy(aim);
    let fx = () => 0, fy = () => PY, z0 = 40, z1 = -430;
    if (s === 0) {
      const thaw = q.thaw ?? 0, legs = q.legs ?? 0, on = legs > 0.001, hp = q.hp ?? 0, cyc = q.cyc ?? 0, sink = q.sink ?? 0;
      const kl = sm(legs / 0.42), kb = sm((legs - 0.3) / 0.3), kp = sm((legs - 0.5) / 0.5);
      const py = on ? PY + 13 * (1 - kp) - sink * 1.15 : (q.py ?? -2.8);
      z0 = 0.55; z1 = -300; fy = (z) => on ? PY + 13 * (1 - sm((legs * 1.25 - 0.5 + z * 0.0012) / 0.5)) - sink * (0.95 + 0.4 * Math.cos(z * 0.16)) * 0.9 : py + 0.35 * thaw * Math.sin(z * 0.2) * sm(-z / 8);
      cap.visible = true; cap.position.set(0, fy(0.55), 0.55); cap.rotation.z = sink * 0.02;
      setS0(thaw * thaw);
      gU.uTh.value = thaw; gU.uPy.value = py; gU.uSo.value = q.soft ?? 0; gU.uFr.value = q.frz ?? 0; gU.uOil.value = q.brk ?? 0; gU.uLeg.value = on ? kl : -1; gU.uSk.value = sink * 1.0; gU.uSn.value = sn; gU.uHo.value = on ? 0 : 1; gU.uHeat.value = q.heat ?? 1;
      oilD.material.emissiveIntensity = 0.55 + 0.12 * Math.sin(t * 2.2);
      crackE.visible = (q.brk ?? 0) > 0.01; crackE.scale.set(Math.min(1, (q.brk ?? 0) * 5), 1, 1); drops(t * 0.55, Math.min(1, (q.brk ?? 0) * 6)); heatF.forEach((f, i) => f(t * 0.3 + i * 0.13, on ? 0 : q.heat ?? 1));
      steam(t, on ? 0 : thaw * 0.8);
      for (const L of LEGS) { L.g.visible = on; L.g.position.set(L.s * LX, (1 - kl) * 15 - sink * (L.s > 0 ? 1.0 : 1.0), 0); L.t.visible = hp > 0.001; L.t.position.y = (1 - sm(hp)) * 15; L.up(t * 0.34, cyc); L.dn(t * 0.2, cyc); L.bub(t * 0.9, cyc); L.ht.forEach((f, i) => f(t * 0.4 + i * 0.37, cyc)); L.out.forEach((f, i) => f(t * 0.36 + i * 0.3, cyc)); }
      beam0.visible = on; beam0.position.set(0, BY + (1 - kb) * 14 - sink, 0); beam0.rotation.z = 0; shoe0.visible = on; shoe0.position.set(0, py - PR - 0.16, 0);
      drunk.forEach(([x, z, sc, rz], i) => { const hide = on ? 0.001 : 1; dr.forEach((e) => put(e, i, x, surf(x, z, thaw * thaw) - 0.1, z, i, sc * hide, -rz * thaw)); }); dr.forEach((e) => (e.instanceMatrix.needsUpdate = true));
      for (let i = 0; i < NF; i++) { const z = -18 * (i + 1), k = on ? 1 : 0, a = sm((legs * 1.25 - 0.02 * i) / 0.42), v = k ? 1 : 0.0001; put(fr, i, 0, (1 - a) * 15 - sink * 0.9 * (0.6 + 0.5 * hs(i, 1)), z, 0, v); put(fi, i, 0, (1 - sm(hp * 1.3 - 0.01 * i)) * 15 + 0, z, 0, k && hp > 0.001 ? 1 : 0.0001); put(sh, i, 0, fy(z) - PR - 0.16, z, 0, v); }
    }
    if (s === 1) {
      const hot = q.hot ?? 0, zig = q.zig ?? 0, ex = q.ex ?? 0, cx = (z) => zig * 26 * (tri((-z - 6) / 150) - 0.5) * 1.0;
      const bend = (z) => { const u = c01((-z - 2) / 118); return hot * (1 - zig) * 7.5 * Math.sin(u * Math.PI * 4) * Math.sin(u * Math.PI); };
      const slide = (z) => ex * 1.5 * Math.sin((-z - 6) / 150 * Math.PI * 4 + 0.6);
      fx = (z) => cx(z) + bend(z) + slide(z); fy = (z) => { const b = Math.abs(bend(z)); return PY - sm((b - 2.1) / 1.4) * (PY - PR - 0.05); }; z0 = 44;
      cap.visible = false;
      for (let i = 0; i < NF; i++) { const z = 22 - 13 * i, a = Math.atan2(cx(z - 1) - cx(z + 1), 2); put(fr, i, cx(z), 0, z, -a); put(fi, i, cx(z), 0, z, -a); put(sh, i, fx(z), fy(z) - PR - 0.16, z, -a); }
    }
    if (s === 2) {
      const sl = q.slip ?? 0, k = q.shk ?? 0, crk = q.crk ?? 0, wob = k * 0.09 * Math.sin(t * 9);
      B.position.set(sl * SL, sl * 0.75, 0); A.position.set(wob, k * 0.05 * Math.sin(t * 11 + 1), 0);
      const S = (z) => sm((ZF + 34 - z) / 68), lay = q.lay ?? 1; fx = (z) => (q.sway ?? 0) * 1.3 * Math.sin((q.sway ?? 0) * 6.2832 + 0.5) * sm((z + 95) / 60) + SL * sl * S(z) + k * 0.22 * Math.sin(t * 7 + z * 0.12); fy = (z) => PY2 + (1 - sm((lay - 0.4) / 0.6 + z * 0.0006 * (lay < 1 ? 1 : 0))) * 90 + sl * 0.75 * S(z) + k * 0.05 * Math.sin(t * 8 + z * 0.2) + (PY - PY2) * sm((-z - 72) / 40); z0 = 44;
      cap.visible = false;
      rails.forEach((r, i) => { r.g.position.y = (1 - sm(lay / 0.45 - 0.02 * i * (lay < 1 ? 1 : 0))) * 70; put(sh2, i, fx(r.z), fy(r.z) - PR - 0.16, r.z, Math.atan2(fx(r.z - 1) - fx(r.z + 1), 2) * -1); }); sh2.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NF; i++) { const z = -110 - 16 * i; put(fr, i, sl * SL, sl * 0.75, z); put(fi, i, sl * SL, sl * 0.75, z); put(sh, i, fx(z), fy(z) - PR - 0.16, z); }
      const a = cg.attributes.position; for (let i = 0; i <= NC; i++) { const x = -70 + 150 * i / NC, w = crk * (0.55 + 0.5 * hs(i, 3)) + 0.02, z = ZF + zz(x); a.setXYZ(i, x, 0.36 * Math.min(1, crk * 6) - 0.3, z + w); a.setXYZ(NC + 1 + i, x, 0.36 * Math.min(1, crk * 6) - 0.3 + sl * 0.75, z - w); } a.needsUpdate = true; gap.visible = crk > 0.01;
      for (let i = 0; i < nCl; i++) { const x = -52 + 112 * (i + hs(i, 5)) / nCl, e = sm(crk * 1.5 - 0.5 * hs(i, 6)), z = ZF + zz(x) + (hs(i, 7) - 0.5) * 2.6 * e; put(cl, i, x + (z < ZF ? sl * SL * 0.7 : 0), -0.9 + e * (0.95 + 0.35 * hs(i, 8)), z, i, 0.5 + 0.9 * hs(i, 9), hs(i, 4) - 0.5); } cl.instanceMatrix.needsUpdate = true;
      dustF.forEach((f, i) => f(t + i * 0.7, q.dust ?? 0));
    }
    fr.instanceMatrix.needsUpdate = fi.instanceMatrix.needsUpdate = sh.instanceMatrix.needsUpdate = true;
    setPipe(z0, z1, fx, fy);
  };
  return {animate, wins: [], lamps: []};
}
