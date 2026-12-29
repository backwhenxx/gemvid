// @ts-nocheck
// Мир «Метро тонет каждый день» (30.12, «Сплав 2»): улица Нью-Йорка в поперечном срезе, под ней станция метро, приямок с насосом, скважина. 1 ед. = 1 м.
// Срез — плоскость z = 0, улица и тоннель уходят в −z. Дома |x| > 13, океан x < −75, скважина с насосной x = 17.
// q: tr — z морды поезда; w — уровень воды в тоннеле; gw — уровень воды в земле, dip 0..1 воронка у скважины; run 0..1 насос; lk 0..1 течь из стен; sp 0..1 бусины из земли в тоннель;
//  pf 0..1 вода в трубе насоса; wl 0..1 скважина качает; vz 0..1 вентиль скважины закрыт; rust 0..1 ржавчина; col 0..1 улица рушится; gr 0..1 зелень вдоль реки; riv 0..1 течение реки; sx/sy/sz/ss — куда смотрит солнце с тенью
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise, cutFace} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 1400, FOG = [130, 620], SHADOW = 34, SUNAT = [0, 0, -8], SKYR = 1200, SKYFOLLOW = 1;
const FLO = -9.2, CE = -2.8, HW = 8.2, PL = -8.0, SH = 0.8, RW = 6.4, ROWS = 16, RD = 4.8, PITB = -14.0, PW = 2.9;
export const T = {ocean: [-118, -1, -38], motor: [0.9, -11.4, -1.0], pipe: [6, -12.3, 0.4], well: [17, -9, 0.3], rail: [2.5, -9, -3], gwl: [-13, -14.8, 0.3], earth: [-12, -8, 0.3], colm: [0, -5.4, -9], river: [0, -1.2, -16], leak: [-4.2, -4.4, -4]};
export const CAMS = {
  a0: {pos: [-3.6, -4.9, 15], look: [0.9, -6.6, -10], fov: 42}, a1: {pos: [-1.6, -4.6, 17.5], look: [0.7, -6.4, -10], fov: 42},
  b0: {pos: [16, 8, 44], look: [0.5, 0.2, -8], fov: 42},
  p0: {pos: [6.4, -8.6, 13.5], look: [0.9, -11.0, -1.2], fov: 40}, p1: {pos: [4.2, -9.8, 10.2], look: [0.5, -11.4, -1.2], fov: 40},
  i0: {pos: [-5.6, -5.0, 9], look: [1.8, -7.6, -14], fov: 44}, i1: {pos: [-4.6, -4.4, 11], look: [1.6, -7.2, -14], fov: 44},
  s0: {pos: [3, -3.4, 32], look: [0.2, -5.2, -4], fov: 42}, s1: {pos: [5, -2.0, 40], look: [0.2, -4.6, -4], fov: 42},
  o0: {pos: [-178, 20, -14], look: [-70, 9, -58], fov: 42}, o1: {pos: [-160, 17, -20], look: [-70, 9, -58], fov: 42},
  g0: {pos: [-13, -3.6, 25], look: [-6.4, -7.4, -2], fov: 42}, g1: {pos: [-11, -4.6, 19], look: [-6.4, -7.6, -2], fov: 42},
  r0: {pos: [-7, -2.0, 25], look: [0.6, -5.6, -6], fov: 42}, r1: {pos: [-4, -2.8, 21], look: [0.8, -6.0, -6], fov: 42},
  w0: {pos: [27, 6.5, 27], look: [16, 0.6, -4], fov: 42}, w1: {pos: [24, 1.0, 38], look: [11.5, -7.4, 0], fov: 42}, w2: {pos: [14, 0.0, 52], look: [7.6, -7.0, 0], fov: 42},
  v0: {pos: [22, 3.4, 17], look: [16.6, 1.0, -2], fov: 40}, v1: {pos: [21, 3.0, 14.5], look: [16.6, 1.2, -2], fov: 40}, v2: {pos: [9, -1.6, 44], look: [4.6, -6.8, 0], fov: 42},
  c0: {pos: [-3.9, -4.6, 7], look: [0.2, -5.6, -9], fov: 42}, c1: {pos: [-3.0, -4.7, 3], look: [0.1, -5.5, -9], fov: 42},
  d1: {pos: [9, 13, 38], look: [0, -2.0, -14], fov: 42}, d2: {pos: [4, 8.5, 27], look: [0, -1.4, -22], fov: 42},
  e0: {pos: [22, 3, 74], look: [4.8, -1.4, -4], fov: 42}, e1: {pos: [18, 1.4, 67], look: [5.0, -1.8, -4], fov: 42},
  cover: {pos: [-4.4, -3.6, 20], look: [0.6, -6.2, -10], fov: 42},
};
const hs = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function build(scene, sky) {
  const K = makeKit(scene, {soilA: '#6b5140', soilB: '#a8754c', soilC: '#c19a66', soilD: '#8b7a6c', far2: '#9fb6c4', asph: '#4b5157', walk: '#c9c2b4', leaf: '#5f9a4c', leaf2: '#7fb556'}), {cloud, blob} = K, H = makeHero(scene), {M} = H;
  const sun = scene.children.find((c) => c.isDirectionalLight && c.castShadow);
  const bake = (root) => { root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), del = [];
    root.traverse((e) => { if (!e.isMesh || e.isInstancedMesh || e.material.transparent || e.userData.keep) return; const key = e.material.uuid + e.castShadow; if (!by.has(key)) by.set(key, {m: e.material, c: e.castShadow, L: []}); let g = e.geometry.index ? e.geometry.toNonIndexed() : e.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, e.matrixWorld)); by.get(key).L.push(g); del.push(e); });
    del.forEach((e) => e.parent.remove(e)); for (const {m, c, L} of by.values()) { const e = new THREE.Mesh(mergeGeometries(L), m); e.castShadow = c; e.receiveShadow = true; root.add(e); } return root; };
  const grab = (fn) => { const n0 = scene.children.length, g = new THREE.Group(); fn(); scene.children.slice(n0).forEach((c) => g.add(c)); scene.add(g); return g; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; };
  const brickTex = canvasTex(256, 256, (g) => { g.fillStyle = '#d8cfc6'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const v = 214 + Math.round(38 * hs(x < 0 ? 7 : x + y * 9, 3)); g.fillStyle = `rgb(${v},${v - 4},${v - 8})`; g.fillRect(x * 32 + (y % 2) * 16 + 1.5, y * 16 + 1.5, 29, 13); } });
  const brick = (col) => new THREE.MeshStandardMaterial({color: col, map: brickTex, roughness: 0.86});
  const uvBox = (w, h, d, s = 2) => { const g = B(w, h, d), u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = D[i >> 2]; u.setXY(i, u.getX(i) * a / s, u.getY(i) * b / s); } return g; };
  const stone = pbr('#e6dcc8', 0, 0.8), sill = pbr('#cfc3ac', 0, 0.85), trim = pbr('#3c5a4c', 0.1, 0.5);
  const pane = pbr('#33475a', 0.55, 0.14, {emissive: '#ffb04a', emissiveIntensity: 0.12}), paneL = pbr('#4a4438', 0.3, 0.2, {emissive: '#ffb04a', emissiveIntensity: 0.75});

  // ════ ЗЕМЛЯ В РАЗРЕЗЕ
  const ZF = 0, OX = -75;
  const bound = (k, x) => k === 0 ? 0 : [0, -1.6, -7.2, -15.5, -70][k] + (k < 4 ? 0.7 * (vnoise(x * 0.09, k * 3, 0) - 0.5) : 0);
  const S7 = HW + SH;
  const faceG = grab(() => cutFace(K, ['soilA', 'soilB', 'soilC', 'soilD'], bound, OX, 150, [{x0: -RW, x1: RW, y0: CE - 0.01, y1: 0.02}, {x0: -S7, x1: S7, y0: FLO - SH, y1: CE + SH}, {x0: -PW - 0.6, x1: PW + 0.6, y0: PITB - 0.6, y1: FLO}], ZF, 0.2));
  { const g = H.grp(), r = rnd(5); for (let i = 0; i < 210; i++) { const x = -42 + r() * 84, y = -1.9 - r() * 24, s = 0.12 + r() * r() * 0.55; if (Math.abs(x) < S7 + 0.7 && y > FLO - 1.6) continue; if (Math.abs(x) < 13 && y > -15.4) continue; if (Math.abs(x - 17) < 0.9) continue; const e = H.add(blob(s, i, 0.25, 1.5, 1.3, 0.8, 0.3, 0), K.M(i % 3 ? 'stone' : 'rock'), g, x, y, ZF, {cast: false}); e.rotation.z = r() * 3; } for (let i = 0; i < 46; i++) { const x = -40 + r() * 80, y = -17 - r() * 18; if (Math.abs(x - 17) < 2.4) continue; const e = H.add(blob(0.8 + r() * 1.5, 300 + i, 0.25, 1.5, 1.3, 0.75, 0.14, 1), K.M(i % 2 ? 'stone' : 'rock'), g, x, y, ZF, {cast: false}); e.rotation.z = r() * 3; } bake(g); }
  // вода в земле: полупрозрачный слой ниже уровня uL, у скважины — воронка
  const gu = {uL: {value: -4}, uD: {value: 0}, uT: {value: 0}, uW: {value: 17}};
  const gwm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: gu, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `varying vec3 vP; uniform float uL, uD, uT, uW; void main(){ float l = uL - uD*7.5*exp(-abs(vP.x-uW)/4.2) - uD*4.*exp(-abs(vP.x+24.)/4.) + .09*sin(vP.x*.9+uT*1.3); float d = l - vP.y; if (d < 0.) discard;
      float e = 1.-smoothstep(.1,.3,d); float s = .5+.5*sin(vP.x*1.1+sin(vP.y*1.7+uT*.8)*1.2+uT*.5); vec3 c = mix(vec3(.03,.24,.46), vec3(.06,.36,.58), s*.25); c = mix(c, vec3(.55,.85,.95), e); gl_FragColor = vec4(c, mix(.84, .96, e)); }`});
  { const s = new THREE.Shape([[OX, -70], [150, -70], [150, -0.5], [OX, -0.5]].map((v) => new THREE.Vector2(...v))); const p = [[-S7, CE + SH], [S7, CE + SH], [S7, FLO - SH], [PW + 0.6, FLO - SH], [PW + 0.6, PITB - 0.6], [-PW - 0.6, PITB - 0.6], [-PW - 0.6, FLO - SH], [-S7, FLO - SH]]; s.holes.push(new THREE.Path(p.map((v) => new THREE.Vector2(...v)))); const e = H.add(new THREE.ShapeGeometry(s), gwm, scene, 0, 0, 0.16, {cast: false, recv: false}); e.renderOrder = 2; }

  // поверхность: плита с вырезом под дорогу
  { const s = new THREE.Shape([[OX, 0], [700, 0], [700, 900], [OX, 900]].map((v) => new THREE.Vector2(...v))); const L = ROWS * RD, p = [[-RW, 0.001], [-RW, L], [RW, L], [RW, 0.001]]; s.holes.push(new THREE.Path(p.map((v) => new THREE.Vector2(...v)))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); H.add(g, K.M('walk'), scene, 0, 0, 0, {cast: false});
    H.add(B(RW * 2, 0.1, 500), K.M('asph'), scene, 0, 0.03, -L - 250, {cast: false}); }
  // океан слева
  const sea = H.water(1400, 1600, scene, OX - 700, -1.2, ZF - 800, {f: 0.4, a: 0.05, color: '#2a7896'}); sea.material.roughness = 0.7;
  H.add(new THREE.PlaneGeometry(500, 60), pbr('#2f7f9e', 0, 0.7), scene, OX - 250, -31.2, ZF - 0.03, {cast: false}); H.add(B(1.6, 9, 160), 'concrete', scene, OX - 0.6, -4.2, -80.5, {cast: false});

  // паром у берега: чтобы океан был живым
  const ferry = H.grp(scene, -112, -1.2, -44); { const h = new THREE.Shape([[-9, 0], [9, 0], [11, 2.4], [-11, 2.4]].map((v) => new THREE.Vector2(...v))); H.plate(h, 5, 'yellow', ferry, 0, -0.4, -2.5); H.bbox(18, 1.9, 4.6, 'white', ferry, 0, 3.0, 0); H.bbox(12, 1.6, 4.0, 'white', ferry, 0, 4.8, 0); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) H.add(B(1.2, 0.8, 0.1), pane, ferry, -7.2 + i * 1.8, 3.2, s * 2.32, {cast: false}); H.rod(0.6, 2, 'red', ferry, -1.5, 6.4, 0); H.bbox(3, 1.4, 3, 'yellow', ferry, 3.5, 6.2, 0); bake(ferry); ferry.rotation.y = 1.2; }

  // ════ ТОННЕЛЬ
  const TL = 132, tileT = canvasTex(256, 256, (g) => { g.fillStyle = '#b9b4a6'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = 236 + Math.round(16 * hs(x + 5 + y * 7, 2)); g.fillStyle = `rgb(${v},${v - 3},${v - 12})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } });
  const tileM = new THREE.MeshStandardMaterial({map: tileT, roughness: 0.3, metalness: 0.05}), dark = pbr('#3b3f42', 0.1, 0.8), bed = pbr('#6d655c', 0, 0.95, {bump: 'conc', bk: 1});
  { const g = H.grp(); // стены, потолок по краям, пол
    for (const s of [-1, 1]) { H.add(uvBox(0.1, PL * -1 + CE, TL, 1.6), tileM, g, s * (HW - 0.05), (PL + CE) / 2, -TL / 2); H.add(B(0.14, 0.5, TL), 'blue', g, s * (HW - 0.12), CE - 0.95, -TL / 2, {cast: false}); H.add(B(0.16, 0.1, TL), 'yellow', g, s * (HW - 0.13), CE - 0.66, -TL / 2, {cast: false}); H.add(B(0.16, 0.1, TL), 'yellow', g, s * (HW - 0.13), CE - 1.24, -TL / 2, {cast: false});
      H.add(B(3.1, PL - FLO, TL), 'concrete', g, s * (HW - 1.55), (PL + FLO) / 2, -TL / 2); H.add(B(0.42, 0.06, TL), 'yellow', g, s * 5.32, PL + 0.02, -TL / 2, {cast: false});
      H.add(B(HW - RW + 0.02, 0.3, TL), 'concrete', g, s * (HW + RW) / 2, CE + 0.15, -TL / 2); H.add(B(SH, FLO * -1 + CE + SH * 2, TL), 'concrete', g, s * (HW + SH / 2), (FLO + CE) / 2, -TL / 2 - 0.06); }
    H.add(B(HW - PW, 0.3, 3.6), bed, g, (HW + PW) / 2, FLO - 0.15, -1.8); H.add(B(HW - PW, 0.3, 3.6), bed, g, -(HW + PW) / 2, FLO - 0.15, -1.8); H.add(B(HW * 2, 0.3, TL - 3.6), bed, g, 0, FLO - 0.15, -3.6 - (TL - 3.6) / 2);
    H.add(new THREE.PlaneGeometry(HW * 2, 8), pbr('#15181b', 0, 1), g, 0, -6, -TL + 0.1, {cast: false});
    H.add(B(RW * 2, 0.3, TL - ROWS * RD), 'concrete', g, 0, CE + 0.15, -(TL + ROWS * RD) / 2);
    for (const x of [-2.5, 2.5]) { for (const s of [-0.75, 0.75]) { H.add(B(0.1, 0.16, TL), 'steel', g, x + s, FLO + 0.2, -TL / 2, {cast: false}); } for (let i = 0; i < 90; i++) { const z = -0.5 - i * 0.8; H.add(B(2.3, 0.14, 0.26), 'woodDark', g, x, FLO + 0.07, z, {cast: false}); } H.add(B(0.16, 0.2, TL), 'yellow', g, x + (x > 0 ? 1.35 : -1.35), FLO + 0.3, -TL / 2, {cast: false}); }
    bake(g); }
  // фирменный срез: красный контур тоннеля и приямка
  { const s = new THREE.Shape([[-S7, CE + SH], [-RW, CE + SH], [-RW, CE], [-HW, CE], [-HW, FLO], [-PW, FLO], [-PW, PITB], [PW, PITB], [PW, FLO], [HW, FLO], [HW, CE], [RW, CE], [RW, CE + SH], [S7, CE + SH], [S7, FLO - SH], [PW + 0.6, FLO - SH], [PW + 0.6, PITB - 0.6], [-PW - 0.6, PITB - 0.6], [-PW - 0.6, FLO - SH], [-S7, FLO - SH]].map((v) => new THREE.Vector2(...v)));
    H.add(new THREE.ExtrudeGeometry(s, {depth: 0.5, bevelEnabled: false}), 'cut', scene, 0, 0, -0.28, {cast: false}); }
  // приямок
  { const g = H.grp(); H.add(new THREE.PlaneGeometry(PW * 2, FLO - PITB), 'concrete', g, 0, (FLO + PITB) / 2, -3.6, {cast: false}); H.add(B(PW * 2, 0.2, 3.6), 'concrete', g, 0, PITB - 0.1, -1.8); for (const s of [-1, 1]) H.add(B(0.2, FLO - PITB, 3.6), 'concrete', g, s * (PW + 0.1), (FLO + PITB) / 2, -1.8);
    for (let i = 0; i < 7; i++) H.rod(0.045, 0.7, 'steel', g, -2.3, PITB + 0.7 + i * 0.6, -3.2, 'x'); for (const s of [-0.35, 0.35]) H.rod(0.045, 4.4, 'steel', g, -2.3 + s, PITB + 2.3, -3.2); bake(g); }
  // лампы на потолке и свет станции
  const tubeM = new THREE.MeshBasicMaterial({color: new THREE.Color(1.5, 1.42, 1.2)}); { const g = H.grp(); for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { H.add(B(0.26, 0.1, 2.6), tubeM, g, s * 7.0, CE - 0.1, -3 - i * 5, {cast: false}); H.add(B(0.4, 0.08, 2.8), 'black', g, s * 7.0, CE - 0.03, -3 - i * 5, {cast: false}); } bake(g); }
  const PLs = [[-5, -3.6, -4, 30], [5, -3.6, -9, 36], [0, -4, -24, 60], [0, -4, -50, 70]].map(([x, y, z, i]) => { const l = new THREE.PointLight('#ffe9c4', i, 34, 1.7); l.position.set(x, y, z); scene.add(l); return l; });
  const pitL = new THREE.PointLight('#fff0d8', 7, 9, 1.6); pitL.position.set(-1.8, -10, 0.8); scene.add(pitL);
  // колонны: зелёные двутавры; ржавеют и ложатся
  const colM = pbr('#3f7d55', 0.25, 0.5), cG = new THREE.Color('#3f7d55'), cR = new THREE.Color('#8a4a24');
  const cols = []; for (let i = 0; i < 18; i++) { const g = H.grp(scene, 0, FLO, -4.6 - i * 4.8), hh = CE - FLO; H.add(B(0.62, hh, 0.09), colM, g, 0, hh / 2, 0.27); H.add(B(0.62, hh, 0.09), colM, g, 0, hh / 2, -0.27); H.add(B(0.12, hh, 0.5), colM, g, 0, hh / 2, 0); H.add(B(0.95, 0.16, 0.95), colM, g, 0, 0.08, 0); H.add(B(0.95, 0.2, 0.95), colM, g, 0, hh - 0.1, 0); for (let k = 0; k < 9; k++) for (const s of [-0.2, 0.2]) H.add(new THREE.SphereGeometry(0.045, 6, 4), colM, g, s, 0.6 + k * 0.62, 0.325, {cast: false}); cols.push(bake(g)); }
  { const g = H.grp(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = -4.6 - i * 9.6; H.add(B(0.4, CE - PL, 0.4), colM, g, s * 6.7, (CE + PL) / 2, z); H.add(B(0.6, 0.16, 0.6), colM, g, s * 6.7, PL + 0.08, z); } bake(g); }

  // ════ ПОЕЗД
  const train = H.grp(scene, 2.5, 0, -90); { const g = train, wL = paneL, blk = pbr('#1a1d20', 0.4, 0.25), hl = new THREE.MeshBasicMaterial({color: new THREE.Color(3, 2.8, 2.2)}), rl = new THREE.MeshBasicMaterial({color: '#ff3b24'});
    for (let c = 0; c < 3; c++) { const z0 = -c * 16.4; const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(1.5, 2.75); s.quadraticCurveTo(1.45, 3.35, 0.7, 3.45); s.lineTo(-0.7, 3.45); s.quadraticCurveTo(-1.45, 3.35, -1.5, 2.75); s.closePath(); H.plate(s, 15.7, 'alu', g, 0, FLO + 1.05, z0 - 15.85, {b: 0.05});
      for (let k = 0; k < 4; k++) for (const x of [-1.53, 1.53]) H.add(B(0.06, 0.07, 15.6), 'steel', g, x, FLO + 1.35 + k * 0.2, z0 - 7.95, {cast: false}); H.add(B(3.13, 0.16, 15.6), 'blue', g, 0, FLO + 2.2, z0 - 7.95, {cast: false});
      for (let k = 0; k < 6; k++) for (const x of [-1.52, 1.52]) H.add(B(0.08, 1.0, 1.5), wL, g, x, FLO + 3.05, z0 - 1.9 - k * 2.45, {cast: false});
      H.add(B(2.5, 0.8, 13), 'black', g, 0, FLO + 0.75, z0 - 8); for (const wz of [-2.4, -4.4, -11.4, -13.4]) for (const x of [-0.75, 0.75]) H.rod(0.42, 0.16, 'steel', g, x, FLO + 0.7, z0 + wz, 'x', {seg: 20}); }
    // морда: окна, дверь, фары, жёлтый круг
    for (const x of [-0.98, 0.98]) H.bbox(0.74, 1.05, 0.08, blk, g, x, FLO + 3.2, 0.03, {b: 0.03}); H.bbox(0.86, 2.75, 0.1, 'steel', g, 0, FLO + 2.5, 0.03, {b: 0.03}); H.bbox(0.58, 1.0, 0.08, wL, g, 0, FLO + 3.2, 0.1, {b: 0.02}); H.rod(0.36, 0.08, 'yellow', g, 0.98, FLO + 2.15, 0.06, 'z'); H.bbox(1.7, 0.26, 0.08, blk, g, 0, FLO + 4.12, 0.06, {b: 0.02}); H.add(B(1.3, 0.13, 0.05), new THREE.MeshBasicMaterial({color: '#ffb52e'}), g, 0, FLO + 4.12, 0.12, {cast: false});
    for (const x of [-1.05, 1.05]) { H.rod(0.17, 0.12, hl, g, x, FLO + 1.6, 0.06, 'z'); H.ring(0.2, 0.035, 'chrome', g, x, FLO + 1.6, 0.1, 'z'); H.rod(0.09, 0.1, rl, g, x * 1.22, FLO + 1.6, 0.06, 'z'); } H.bbox(2.6, 0.24, 0.3, 'black', g, 0, FLO + 1.1, 0.05); H.rod(0.13, 0.7, 'iron', g, 0, FLO + 0.95, 0.25, 'z'); bake(g); }
  const trL = new THREE.PointLight('#fff2d0', 26, 16, 1.6); trL.position.set(0, FLO + 1.8, 1.8); train.add(trL);

  // ════ НАСОС
  const pump = H.grp(scene, 0, PITB, -1.5); { const g = pump; H.bbox(2.3, 0.22, 2.0, 'iron', g, 0, 0.12, 0); H.turned([[0.75, 0.22], [0.95, 0.4], [1.02, 0.75], [0.95, 1.1], [0.55, 1.28], [0.42, 1.4]], 'blue', g); H.turned([[0.6, 1.4], [0.6, 1.52], [0.34, 1.54], [0.34, 1.9]], 'steel', g);
    H.turned([[0.62, 1.95], [0.66, 2.0], [0.66, 3.35], [0.6, 3.42]], 'blue', g); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, e = H.add(B(0.06, 1.2, 0.14), 'blue', g, Math.sin(a) * 0.71, 2.68, Math.cos(a) * 0.71); e.rotation.y = a; }
    H.turned([[0.7, 3.42], [0.7, 3.5], [0.3, 3.55]], 'chrome', g); H.bbox(0.5, 0.42, 0.3, 'iron', g, -0.7, 2.7, 0.55, {rot: [0, -0.9, 0]}); H.rod(0.3, 1.1, 'blue', g, 1.2, 0.72, 0.35, 'x'); H.ring(0.36, 0.09, 'steel', g, 1.72, 0.72, 0.35, 'x'); H.bolts(Array.from({length: 8}, (_, i) => [Math.cos(i * 0.785) * 0.86, 0.3, Math.sin(i * 0.785) * 0.86]), 0.07, 'chrome', g); bake(g); }
  const fan = H.grp(pump, 0, 3.72, 0); for (let i = 0; i < 6; i++) { const e = H.add(B(0.62, 0.05, 0.24), i ? 'yellow' : 'red', fan, 0, 0, 0); const a = i * Math.PI / 3; e.position.set(Math.cos(a) * 0.36, 0, -Math.sin(a) * 0.36); e.rotation.set(0.5, a, 0, 'YXZ'); } H.rod(0.13, 0.24, 'chrome', fan, 0, 0, 0);
  const pLamp = pbr('#333', 0, 0.3, {emissive: '#000', emissiveIntensity: 1}); H.add(new THREE.SphereGeometry(0.17, 16, 12), pLamp, scene, -1.75, PITB + 3.4, -0.2, {cast: false}); H.bbox(0.55, 0.85, 0.3, 'yellow', scene, -1.75, PITB + 2.85, -0.4); H.rod(0.05, 2.5, 'black', scene, -1.75, PITB + 1.25, -0.4);
  // стеклянный напорный трубопровод в срезе: из приямка вправо и вверх в канализацию
  const Pp = [[1.7, PITB + 0.72, -1.15], [2.5, PITB + 0.72, -0.4], [2.9, PITB + 0.72, 0.75], [4.4, PITB + 0.72, 0.75], [9.6, PITB + 0.72, 0.75], [10.4, PITB + 1.3, 0.75], [10.5, PITB + 2.6, 0.75], [10.5, -4.0, 0.75], [10.5, -2.6, 0.7]];
  H.hose(Pp, 0.3, pbr('#dff0f6', 0.1, 0.05, {transparent: true, opacity: 0.32, depthWrite: false, side: 2}), scene, {n: 110}); for (const [x, y, ax] of [[4.2, PITB + 0.72, 'x'], [8.8, PITB + 0.72, 'x'], [10.5, -9, 'y'], [10.5, -5, 'y']]) H.ring(0.32, 0.07, 'steel', scene, x, y, 0.75, ax);
  const pFlow = H.flow(Pp, 46, 0.2, '#3fb4ea', scene);
  { const g = H.grp(); H.ring(0.95, 0.2, 'cut2', g, 10.5, -1.75, 0.5, 'z'); const e = H.add(new THREE.CircleGeometry(0.86, 32), pbr('#2b2724', 0, 1), g, 10.5, -1.75, 0.3, {cast: false}); H.add(new THREE.CircleGeometry(0.84, 32, Math.PI * 1.08, Math.PI * 0.84), pbr('#2f86ad', 0, 0.3), g, 10.5, -1.75, 0.36, {cast: false}); }

  // ════ ВОДА В ТОННЕЛЕ
  const wat = H.water(HW * 2 - 0.1, TL, scene, 0, -8, -TL / 2 - 0.3, {f: 1.2, a: 0.045, op: 0.82, color: '#2a7fa6'}); wat.material.customProgramCacheKey = () => 'mp-water'; wat.renderOrder = 3;
  const wfm = new THREE.MeshStandardMaterial({color: '#2f8fbd', transparent: true, opacity: 0.62, depthWrite: false, roughness: 0.25}), unit = new THREE.PlaneGeometry(1, 1); unit.translate(0, 0.5, 0);
  const wf1 = H.add(unit, wfm, scene, 0, FLO, 0.02, {cast: false}), wf2 = H.add(unit, wfm, scene, 0, CE, 0.02, {cast: false}), wf0 = H.add(unit, wfm, scene, 0, PITB, 0.02, {cast: false}); [wf0, wf1, wf2].forEach((e) => (e.renderOrder = 4)); const edge = H.add(B(1, 0.09, 0.06), new THREE.MeshBasicMaterial({color: '#bfeaf7'}), scene, 0, 0, 0.06, {cast: false});
  // течь: струи с потолка и стен, бусины из земли
  const LK = [[-6.0, -2.6, -6.0, 0.9], [-4.4, -4.2, -4.4, 0.05], [0.95, -9, 0.95, 0.05], [6.0, -6, 6.0, 0], [4.5, -14, 4.5, 0], [-3.6, -17, -3.6, 0]].map(([x, z, x2, a]) => H.flow([[x, CE - (Math.abs(x) > 7 ? 1.6 : 0), z], [lerp(x, x2, 0.6), lerp(CE, PL, 0.42), z], [x2, Math.abs(x2) > 5.2 ? PL : FLO + 0.4, z]], 34, 0.085, '#8fd6f2', scene, {stretch: 4.2, op: 0.9}));
  const spl = [[-6.0, PL + 0.1, -2.6], [-4.4, FLO + 0.5, -4.2], [6.0, PL + 0.1, -6]].map(([x, y, z]) => H.vapor(scene, x, y, z, {s: 0.55, op: 0.5, color: '#dff4fb', v: 0.9, n: 6}));
  const SP = [[[-19, -10.5], [-13, -8.4], [-8.4, -6.8]], [[-18, -5.2], [-12.5, -5], [-8.4, -4.4]], [[-14, -14.5], [-10.4, -11.8], [-7.2, -9.9]], [[20, -6.2], [13, -5.6], [8.4, -4.8]], [[19, -12.6], [13.4, -10], [8.4, -7.6]]].map((p) => H.flow(p.map(([x, y]) => [x, y, 0.55]), 13, 0.2, '#7fd4f5', scene));

  // ════ СКВАЖИНА И НАСОСНАЯ
  const wx = 17; { const g = H.grp(scene, wx, 0, 0), pb = brick('#b9614a'); H.add(uvBox(7, 4.2, 6), pb, g, 1.6, 2.1, -8.5); H.bbox(7.6, 0.4, 6.6, stone, g, 1.6, 4.35, -8.5); for (const x of [-0.4, 3.6]) { H.add(B(1.3, 2.0, 0.12), stone, g, x, 2.3, -5.45); H.add(B(1.0, 1.7, 0.12), pane, g, x, 2.3, -5.4, {cast: false}); } H.add(B(1.3, 2.7, 0.14), trim, g, 1.6, 1.35, -5.42); H.rod(1.7, 3.4, 'wood', g, 2.6, 6.6, -9, 'y', {seg: 24}); for (const y of [5.4, 6.6, 7.8]) H.ring(1.73, 0.05, 'iron', g, 2.6, y, -9); H.add(new THREE.ConeGeometry(1.95, 1.2, 24), 'woodDark', g, 2.6, 8.9, -9);
    H.bbox(2.2, 0.3, 1.8, 'concrete', g, 0, 0.12, -1.0); H.turned([[0.62, 0.27], [0.62, 0.42], [0.36, 0.46], [0.34, 1.5], [0.5, 1.55], [0.5, 1.75], [0.3, 1.85]], 'green', g, 0, 0, -1.0); H.rod(0.2, 4.6, 'green', g, 0, 1.15, -3.2, 'z'); H.rod(0.3, 0.12, 'steel', g, 0, 1.15, -2.2, 'z'); bake(g); }
  const wheel = H.grp(scene, wx, 2.15, -1.0); H.ring(0.55, 0.07, 'red', wheel, 0, 0, 0); for (let i = 0; i < 3; i++) { const e = H.rod(0.045, 1.1, 'red', wheel, 0, 0, 0, 'x'); e.rotation.set(0, i * 1.047, Math.PI / 2, 'YXZ'); } H.rod(0.07, 0.5, 'steel', wheel, 0, -0.2, 0);
  const WB = -27; H.rod(0.32, -WB, pbr('#dff0f6', 0.1, 0.05, {transparent: true, opacity: 0.34, depthWrite: false, side: 2}), scene, wx, WB / 2, 0.6, 'y', {cast: false}); for (let i = 0; i < 9; i++) H.ring(0.34, 0.06, 'steel', scene, wx, -1.2 - i * 3, 0.6, 'y'); for (let i = 0; i < 10; i++) H.ring(0.34, 0.035, 'cut2', scene, wx, WB - 0.1 + i * 0.36, 0.6, 'y');
  const wFlow = H.flow([[wx, WB, 0.6], [wx, -14, 0.6], [wx, 0.2, 0.6]], 40, 0.21, '#3fb4ea', scene), wIn = [[-6, 2], [6, 1], [-5, -3.5], [5, -3.5]].map(([dx, dy]) => H.flow([[wx + dx, WB + 2 + dy, 0.5], [wx + dx * 0.4, WB + 2 + dy * 0.6, 0.5], [wx, WB + 1.4, 0.5]], 7, 0.17, '#7fd4f5', scene));

  // ════ УЛИЦА: плиты дороги, которые рухнут
  const tiles = [], TW = RW * 2 / 4, TH = -CE; const asM = K.M('asph'), soM = K.M('soilB'), cars = [];
  const mkCar = (p, x, z, col, dir, cab) => { const g = H.grp(p, x, 0, z), m = pbr(col, 0.3, 0.3, {phys: 1, clearcoat: 0.8}); g.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; // длина вдоль z
    const s = new THREE.Shape(); s.moveTo(-2.2, 0.35); s.lineTo(2.2, 0.35); s.quadraticCurveTo(2.36, 0.4, 2.32, 0.75); s.quadraticCurveTo(2.2, 0.98, 1.2, 1.02); s.lineTo(-2.1, 1.06); s.quadraticCurveTo(-2.34, 0.95, -2.3, 0.6); s.closePath(); H.plate(s, 1.62, m, g, 0, 0, -0.81, {b: 0.08}); const t = new THREE.Shape([[-1.75, 1.05], [1.1, 1.02], [0.45, 1.56], [-1.2, 1.58]].map((v) => new THREE.Vector2(...v))); H.plate(t, 1.36, 'black', g, 0, 0, -0.68, {b: 0.06}); H.bbox(1.7, 0.08, 1.4, m, g, -0.38, 1.64, 0, {b: 0.03});
    for (const wxx of [-1.4, 1.4]) for (const s2 of [-0.84, 0.84]) { H.rod(0.35, 0.2, 'rubber', g, wxx, 0.36, s2, 'z', {seg: 20}); H.rod(0.19, 0.23, 'chrome', g, wxx, 0.36, s2, 'z', {seg: 16}); } for (const s2 of [-0.6, 0.6]) { H.add(B(0.06, 0.16, 0.34), pbr('#fff6dc', 0, 0.2, {emissive: '#fff0c0', emissiveIntensity: 0.6}), g, 2.38, 0.74, s2, {cast: false}); H.add(B(0.06, 0.16, 0.34), 'red', g, -2.37, 0.78, s2, {cast: false}); } if (cab) H.bbox(0.3, 0.22, 0.7, pbr('#fff1c4', 0, 0.4, {emissive: '#ffd76a', emissiveIntensity: 0.6}), g, -0.35, 1.8, 0); return g; };
  const CARS = {'0,1': ['#f2b21d', 1, 1], '3,2': ['#b63a30', -1], '0,4': ['#2f6fb0', 1], '2,3': ['#f2b21d', -1, 1], '1,6': ['#e9e4d8', 1], '3,6': ['#3b454d', -1], '0,8': ['#c23b2c', 1], '2,8': ['#f2b21d', -1, 1], '1,10': ['#f2b21d', 1, 1], '3,10': ['#4d7f9e', -1], '0,12': ['#e9e4d8', 1], '3,13': ['#f2b21d', -1, 1]};
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < 4; c++) { const x = -RW + TW * (c + 0.5), z = -RD * (r + 0.5), g = H.grp(scene, x, 0, z), f = r === 0 ? 0.02 : 0;
    H.add(B(TW - 0.012, 0.35, RD - 0.012), asM, g, 0, -0.175, f); H.add(B(TW - 0.012, TH - 1.15, RD - 0.012), soM, g, 0, -(0.35 + TH - 0.8) / 2, f); H.add(B(TW - 0.012, 0.8, RD - 0.03), 'concrete', g, 0, -TH + 0.4, f); if (r === 0) H.add(B(TW - 0.012, 0.8, 0.22), 'cut', g, 0, -TH + 0.4, RD / 2 + 0.1, {cast: false});
    if (c === 1) H.add(B(0.12, 0.05, RD - 0.02), 'yellow', g, TW / 2 - 0.16, 0.02, 0, {cast: false}); if (c === 2) H.add(B(0.12, 0.05, RD - 0.02), 'yellow', g, -TW / 2 + 0.16, 0.02, 0, {cast: false}); if ((c === 0 || c === 2) && r % 2 === 0) H.add(B(0.12, 0.05, 2.4), 'white', g, TW / 2 - 0.1, 0.02, 0, {cast: false}); if (r === 0) for (let k = 0; k < 2; k++) H.add(B(0.7, 0.05, 2.6), 'white', g, -0.8 + k * 1.6, 0.02, 0.6, {cast: false});
    const cr = CARS[`${c},${r}`]; if (cr) mkCar(g, 0, 0, cr[0], cr[1], cr[2]); bake(g); tiles.push({g, x, z, d: 0.04 + 0.42 * (r / ROWS) + 0.1 * hs(r * 4 + c, 1) + (c === 0 || c === 3 ? 0.05 : 0), rx: (hs(r * 4 + c, 2) - 0.5) * 0.7, rz: (hs(r * 4 + c, 3) - 0.5) * 0.8, dy: 6.1 + hs(r * 4 + c, 4) * 0.5}); }
  // бордюры, фонари, деревья, гидрант, вход в метро
  { const g = H.grp(); for (const s of [-1, 1]) { H.add(B(0.3, 0.22, 480), 'concrete', g, s * (RW + 0.2), 0.06, -240.1); H.add(B(6.2, 0.16, 400), K.M('walk'), g, s * (RW + 3.5), 0.05, -200.06, {cast: false}); } bake(g); }
  const lampM = pbr('#ffe2a0', 0, 0.3, {emissive: '#ffb04a', emissiveIntensity: 0.4}); { const g = H.grp(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = s * 7.4, z = -5 - i * 15 - (s > 0 ? 6 : 0); H.turned([[0.2, 0], [0.18, 0.5], [0.09, 0.6], [0.07, 5.6]], 'iron', g, x, 0.1, z, {seg: 12}); H.rod(0.05, 1.8, 'iron', g, x - s * 0.8, 5.7, z, 'x'); H.add(new THREE.SphereGeometry(0.26, 12, 8), lampM, g, x - s * 1.6, 5.5, z, {cast: false}); }
    H.turned([[0.24, 0], [0.24, 0.1], [0.16, 0.12], [0.16, 0.6], [0.2, 0.64], [0.1, 0.86], [0, 0.9]], 'red', g, 7.6, 0.13, -2.2, {seg: 16}); H.rod(0.07, 0.5, 'red', g, 7.6, 0.58, -2.2, 'x');
    // вход в метро: зелёные перила и шар
    for (const x of [-10.9, -9.1]) { for (let k = 0; k < 9; k++) H.rod(0.035, 1.1, trim, g, x, 0.68, -2.4 - k * 0.55); H.rod(0.06, 4.6, trim, g, x, 1.25, -4.6, 'z'); H.rod(0.08, 2.4, trim, g, x, 1.3, -2.3); H.add(new THREE.SphereGeometry(0.27, 16, 12), pbr('#7fd08a', 0, 0.3, {emissive: '#3fae5a', emissiveIntensity: 0.7}), g, x, 2.65, -2.3, {cast: false}); } for (let k = 0; k < 4; k++) H.rod(0.035, 1.1, trim, g, -10.7 + k * 0.45, 0.68, -6.85); H.rod(0.06, 1.8, trim, g, -10, 1.25, -6.85, 'x'); H.add(B(1.7, 0.04, 4.4), dark, g, -10, 0.16, -4.6, {cast: false}); for (let k = 0; k < 5; k++) H.add(B(1.6, 0.05, 0.3), 'concrete', g, -10, 0.2, -2.7 - k * 0.8, {cast: false}); bake(g); }
  { const g = grab(() => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) K.tree(s * 8.7, 0.1, -11 - i * 15 - (s > 0 ? 5 : 0), 2.6, 1.15, i * 7 + s); }); bake(g); }

  // ════ ДОМА
  const winB = (p, x, y, z, w, h, gm, ax) => { const g = H.grp(p, x, y, z); if (ax === 'x') g.rotation.y = Math.PI / 2; if (ax === '-x') g.rotation.y = -Math.PI / 2; H.add(B(w + 0.3, h + 0.28, 0.12), stone, g, 0, 0.02, 0.05, {cast: false}); H.add(B(w, h, 0.1), gm, g, 0, 0, 0.1, {cast: false}); H.add(B(w, 0.08, 0.1), 'white', g, 0, h * 0.05, 0.14, {cast: false}); H.add(B(w + 0.5, 0.18, 0.36), sill, g, 0, -h / 2 - 0.16, 0.14, {cast: false}); };
  const winT = canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ece4d6'; g.fillRect(34, 24, 60, 82); g.fillStyle = '#46566a'; g.fillRect(40, 30, 48, 70); g.fillStyle = '#8fa3b4'; g.fillRect(40, 30, 48, 16); });
  const cols2 = ['#c8694e', '#b98a5e', '#d8c3a0', '#a7584a', '#c9a27c', '#8f6a5c', '#d1b48c'], bm = cols2.map(brick), wm = cols2.map((c) => new THREE.MeshStandardMaterial({color: c, map: winT, roughness: 0.85}));
  const roofM = ['#8c8578', '#77706a', '#a3927c'].map((c) => pbr(c, 0, 0.9));
  const tank = (p, x, y, z) => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.rod(0.09, 2.2, 'iron', p, x + a, y + 1.1, z + b); H.rod(1.6, 3, 'wood', p, x, y + 3.7, z, 'y', {seg: 20}); H.add(new THREE.ConeGeometry(1.85, 1.3, 20), 'woodDark', p, x, y + 5.8, z); for (const k of [2.8, 3.8, 4.8]) H.ring(1.62, 0.05, 'iron', p, x, y + k, z); };
  { const g = H.grp(); for (const s of [-1, 1]) { let z = s > 0 ? -16 : -0.6; for (let i = 0; i < 7; i++) { const L = 11 + Math.round(hs(i, s + 5) * 3) , fl = [4, 6, 5, 7, 5, 6, 4][(i + (s > 0 ? 2 : 0)) % 7], h = 4.2 + fl * 3.2, m = bm[(i * 2 + (s > 0 ? 3 : 0)) % 7], x = s * 20, face = s > 0 ? '-x' : 'x', fx = s * 13;
      H.add(uvBox(14, h, L - 0.1), m, g, x, h / 2, z - L / 2); H.bbox(14.7, 0.6, L + 0.3, i % 2 ? trim : stone, g, x, h, z - L / 2, {b: 0.1}); H.add(B(14.2, 0.35, L), stone, g, x, 4.0, z - L / 2);
      if (i < 5) { const n = Math.floor((L - 1) / 2.6); for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) winB(g, fx, 5.9 + f * 3.2, z - L / 2 + (k - (n - 1) / 2) * 2.6, 1.2, 1.9, hs(i * 50 + f * 9 + k, 6) > 0.8 ? paneL : pane, face); for (let k = 0; k < 3; k++) { H.add(B(0.14, 2.5, L / 3 - 0.8), k === 1 ? trim : pane, g, fx - s * 0.05, 1.9, z - L / 6 - k * L / 3, {cast: false}); } H.add(B(1.3, 0.12, L - 1.4), i % 2 ? 'red' : 'green', g, fx - s * 0.7, 3.4, z - L / 2, {rot: [0, 0, s * 0.35]}); }
      if (i === 0) { for (let f = 0; f < fl; f++) for (let k = 0; k < 4; k++) winB(g, x + (k - 1.5) * 3.1, 5.9 + f * 3.2, z - 0.05, 1.2, 1.9, hs(f * 9 + k, 8) > 0.75 ? paneL : pane, 'z'); for (let k = 0; k < 4; k++) winB(g, x + (k - 1.5) * 3.1, 2.1, z - 0.05, 1.5, 2.2, pane, 'z'); }
      if (i % 2 === 0) tank(g, x + s * 1, h + 0.3, z - L / 2); else H.add(uvBox(2.4, 2.4, 2.4), m, g, x - s * 2, h + 1.4, z - L / 2); z -= L; } }
    // кварталы вокруг и небоскрёбы вдали
    const blk = (x, z, w, h, d, i) => { const b = uvBox(w, h, d, 3.4); H.add(b, wm[i % 7], g, x, h / 2, z, {cast: h < 40 && z > -90}); H.add(B(w + 0.5, 0.5, d + 0.5), roofM[i % 3], g, x, h, z, {cast: false}); };
    let n = 0; for (let ix = 0; ix < 5; ix++) for (let iz = 0; iz < 12; iz++) { n++; const h = 13 + 3.4 * Math.floor(hs(n, 11) * 4); blk(-37 - ix * 8.6, -7 - iz * 16, 8, ix === 4 ? 10.2 : h, 12.5, n); blk(37 + ix * 13, -7 - iz * 16, 11.5, h, 12.5, n + 3); }
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, z = -130 - hs(i, 12) * 210, x = s > 0 ? 18 + hs(i, 13) * 130 : -18 - hs(i, 13) * 44, h = 34 + 3.4 * Math.floor(hs(i, 14) * 26); blk(x, z, 15, h, 15, i); H.add(B(8, 7, 8), wm[i % 7], g, x, h + 3, z, {cast: false}); if (i % 3 === 0) H.add(new THREE.ConeGeometry(1.4, 22, 6), stone, g, x, h + 17, z, {cast: false}); }
    bake(g); }
  // пар из люка
  const stm = H.vapor(scene, 8.6, 0.2, -13, {s: 1.6, op: 0.4, color: '#ffffff'});
  // зелень вдоль реки: кусты и трава растут из краёв
  const NB = 230, bushL = [K.M('leaf'), K.M('leaf2')].map((m, k) => { const e = new THREE.InstancedMesh(blob(1, 90 + k, 0.3, 1.6, 1.1, 0.8, 1.1, 1), m, NB); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; scene.add(e); return e; }), dO = new THREE.Object3D();
  const riv = Array.from({length: 7}, (_, i) => H.flow([[-5 + i * 1.6, 0, -74], [-4.6 + i * 1.5, 0, -40], [-4.8 + i * 1.6, 0, -1]], 9, 0.1, '#e6f7fc', scene, {stretch: 11, op: 0.55}));
  const rivG = H.grp(); // бусины течения — вместе с уровнем реки
  const clouds = [cloud(sky, -260, 200, -800, 32, 51), cloud(sky, 120, 270, -860, 36, 52), cloud(sky, 380, 170, -760, 26, 53), cloud(sky, -520, 230, -800, 26, 54), cloud(sky, 20, 160, -900, 24, 55)];
  const off = new THREE.Vector3(), rI = scene.children.filter((c) => c.isInstancedMesh).slice(-7);

  const animate = (q) => { const t = q.t ?? 0, w = q.w ?? -20, col = q.col ?? 0, gr = q.gr ?? 0, run = q.run ?? 1, vz = q.vz ?? 0, lk = q.lk ?? 0;
    if (sun) { const s = q.ss ?? 34; off.copy(sun.position).sub(sun.target.position).normalize().multiplyScalar(130); sun.target.position.set(q.sx ?? 0, q.sy ?? 0, q.sz ?? -8); sun.position.copy(sun.target.position).add(off); const c = sun.shadow.camera; Object.assign(c, {left: -s, right: s, top: s, bottom: -s, near: 1, far: 300}); c.updateProjectionMatrix(); }
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (1.6 + 0.4 * i); });
    sea.userData.setT(t); ferry.position.z = -40 - ((t * 0.9) % 60) * 0.35; wat.userData.setT(t); train.position.z = q.tr ?? -100; trL.intensity = (q.tr ?? -100) > -70 ? 26 : 0;
    gu.uL.value = q.gw ?? -3.4; gu.uD.value = q.dip ?? 0; gu.uT.value = t;
    // вода в приямке и в тоннеле
    const pitLv = Math.min(FLO, Math.max(PITB + 0.05, w > FLO ? FLO : lerp(PITB + 0.5, FLO, sm((w + 14) / (14 + FLO))))); wf0.scale.set(PW * 2, pitLv - PITB, 1);
    const on = w > FLO + 0.02; wat.visible = wf1.visible = edge.visible = on; if (on) { wat.position.y = w; const a = Math.min(w, CE); wf1.scale.set(HW * 2, a - FLO, 1); edge.position.y = Math.min(w, w > CE && col < 0.5 ? CE - 0.05 : w); edge.scale.x = w > CE ? RW * 2 : HW * 2; }
    wf2.visible = w > CE + 0.02 && col > 0.3; if (wf2.visible) wf2.scale.set(RW * 2, w - CE, 1); if (w > CE && col <= 0.3) { wat.position.y = CE - 0.06; }
    fan.rotation.y = run > 0.5 ? -t * 9 : -run * 3; pLamp.emissive.set(run > 0.5 ? '#35d06a' : '#ff3322'); pLamp.emissiveIntensity = run > 0.5 ? 1.6 : 2.2; pump.position.x = run > 0.5 ? 0.012 * Math.sin(t * 60) : 0;
    pFlow(t * 0.16 * (q.pv ?? 1), q.pf ?? run); LK.forEach((f, i) => f(t * 0.95 + i * 0.13, lk * (i < (q.ln ?? 6) ? 1 : 0))); spl.forEach((f) => f(t, lk)); SP.forEach((f, i) => f(t * 0.14 + i * 0.17, q.sp ?? 0));
    wFlow(t * 0.2, q.wl ?? 0); wIn.forEach((f, i) => f(t * 0.22 + i * 0.2, q.wl ?? 0)); wheel.rotation.y = vz * 9; wheel.position.y = 2.15 - 0.2 * vz;
    colM.color.copy(cG).lerp(cR, q.rust ?? 0); colM.metalness = 0.25 - 0.2 * (q.rust ?? 0); colM.roughness = 0.5 + 0.4 * (q.rust ?? 0);
    tiles.forEach((e, i) => { const u = Math.min(1, Math.max(0, (col - e.d) / 0.3)), k = u * u, a = Math.min(1, u * 1.05); e.g.position.y = -e.dy * k; e.g.rotation.set(e.rx * k, 0, e.rz * k); });
    cols.forEach((g, i) => { const u = Math.min(1, Math.max(0, (col - 0.03 - 0.42 * (i / 16)) / 0.26)); g.rotation.x = (i % 2 ? 1 : -1) * 1.42 * u * u + (q.bend ?? 0) * 0.05 * (hs(i, 9) - 0.5); g.rotation.z = (q.bend ?? 0) * 0.12 * (hs(i, 10) - 0.5) + 0.3 * u * (hs(i, 11) - 0.5); g.scale.y = 1 - 0.03 * u; });
    const dk = 1 - 0.75 * (q.dk ?? 0); PLs.forEach((l) => { l.userData.b ??= l.intensity; l.intensity = l.userData.b * dk; }); tubeM.color.setRGB(1.5 * dk, 1.42 * dk, 1.2 * dk);
    stm(t, 1 - gr); bushL.forEach((e, k) => { e.visible = gr > 0.01; if (e.visible) for (let i = 0; i < NB; i++) { const id = i * 2 + k, s = hs(id, 21) > 0.5 ? 1 : -1, z = -0.6 - hs(id, 22) * 76, x = s * (RW - 0.5 + hs(id, 23) ** 2 * 5.2), g = sm((gr * 1.5 - 0.5 * hs(id, 24)) / 1), r = (0.35 + 0.75 * hs(id, 25)) * g; dO.position.set(x, 0.05 + r * 0.25 - (Math.abs(x) < RW ? 0.35 : 0), z); dO.rotation.set(0, id, 0); dO.scale.setScalar(Math.max(1e-4, r)); dO.updateMatrix(); e.setMatrixAt(i, dO.matrix); } e.instanceMatrix.needsUpdate = true; });
    riv.forEach((f, i) => { f(t * 0.1 + i * 0.21, q.riv ?? 0); rI[i].position.y = w + 0.12; });
  };
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
