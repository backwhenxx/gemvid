// @ts-nocheck
// Мир «Озеро из олова» (28.12, «Хм, интересно!», Ф5 «путь одного предмета»): как окно плавало по жидкому металлу. 1 ед. ≈ 1 м.
// loc 0 — линия вдоль +x: песок (−44…−27) → печь (−27…−4) → слив (−4…0) → ванна с оловом (0…50) → ролики → печь остывания (56…156) → резак (161). Едет сам мир: q.s — какая точка линии стоит в начале координат,
//   герой (белая рама на ленте) всегда в нуле, камеры заданы относительно него. 1 — старый способ: стол, вал, круги, потом стол становится озером. 2 — разрез: олово, лента, линейка в мм.
// 3 — лист на роликах трескается на холоде. 4 — комната с окном, лампа. Язык: оранжевое = горячее, прозрачное = остыло, серебро = олово, белая рама = твоё окно.
// q: s, hero, ph, dirt (корка на олове), n2 (азот), cut | rl (вал), gr (круги), lake, pr (новая лента) | drop, spr (растеклось), thin | cr (трещина), sh (разлёт) | uv (лампа), sd (стороны)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.6;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const OA = [-0.55, 0.62], OR = [15, 11.5], OH = [4.2, 8.2]; // облёт-хук: угол, радиус, высота
export const ORBITS = {hook: {c: [0, 0.2, 0], r: OR, h: OH, a: OA.map((a) => a * 180 / Math.PI), fov: 42}};
export const CAMS = {
  h1: {pos: [OR[1] * Math.sin(OA[1]), 0.2 + OH[1], OR[1] * Math.cos(OA[1])], look: [0, 0.2, 0], fov: 42},
  h0a: {pos: [OR[0] * Math.sin(OA[0]), 0.2 + OH[0], OR[0] * Math.cos(OA[0])], look: [0, 0.2, 0], fov: 42}, h0b: {pos: [-13, 7, 9], look: [2, 0.2, -0.5], fov: 42},
  h2: {pos: [-13, 9.5, 10.5], look: [4, 0.2, -1], fov: 42},
  s0: {pos: [-9, 6.4, 19], look: [-1, 1.5, 0], fov: 42}, s1: {pos: [-3, 5.6, 17], look: [2, 1.9, 0], fov: 42},
  f1: {pos: [1, 5.2, 18], look: [-1, 1.4, 0], fov: 42},
  p1: {pos: [8.2, 4.6, 8.4], look: [-0.6, 0.3, 0], fov: 42}, p2: {pos: [6.6, 3.8, 7.4], look: [-0.4, 0.1, 0], fov: 42},
  t0: {pos: [-8, 8, 16.5], look: [0, 0.6, 0], fov: 42}, t1: {pos: [-3, 7.6, 15.5], look: [0, 0.5, 0], fov: 42}, t2: {pos: [3, 8.4, 15], look: [0, 0.3, 0], fov: 42}, t3: {pos: [7, 8.8, 14.5], look: [0.3, 0.2, 0], fov: 42},
  c0: {pos: [-4, 5.4, 21], look: [0, 0.8, 0], fov: 42}, c1: {pos: [1, 4.6, 18.5], look: [0, 0.6, 0], fov: 42}, c2: {pos: [2.6, 3.8, 15.5], look: [0.4, 0.5, 0], fov: 42},
  r0: {pos: [-6, 5.2, 8.8], look: [0.6, 0, -0.4], fov: 42}, r1: {pos: [-3.4, 4.4, 7.6], look: [0.8, 0, -0.2], fov: 42}, r2: {pos: [-7, 6.8, 10], look: [2, 0.4, -0.6], fov: 42}, r3: {pos: [-9, 7.4, 9.5], look: [3, 0.2, -0.6], fov: 42},
  k0: {pos: [-4.6, 7.2, 12.5], look: [0, 0, 0], fov: 42}, k1: {pos: [-2, 6.4, 11], look: [0, -0.2, 0], fov: 42},
  l0: {pos: [-10.5, 3.6, 3.0], look: [5, 0.2, -0.3], fov: 48}, l1: {pos: [-9, 4.4, 4.2], look: [4, 0, -0.3], fov: 48}, l2: {pos: [-5.5, 6.6, 9.6], look: [0.8, 0, 0], fov: 44},
  w0: {pos: [-3.4, 1.4, 9.6], look: [0, -0.5, 0], fov: 42}, w1: {pos: [-2.2, 0.9, 7.6], look: [0, -0.3, 0], fov: 42}, w2: {pos: [-5.2, 1.7, 6.6], look: [0.1, -0.35, 0], fov: 42}, w3: {pos: [-0.6, 0.6, 7.2], look: [0, -0.2, 0], fov: 42},
};
export const T = {
  tin: [3.4, 0, 3.2], tin2: [5, 0, 3.4], sand: [-1.2, 2.6, 1], melt: [0, 0.5, 4], frame: [0, 0.2, 0.95], honey: [-1.6, 0.5, 1.1], table: [-4, 0.1, 3], roll: [0, 1.6, 0], disc: [2, 0.8, 1], lake: [-3.6, 0.2, 2.6],
  cGl: [2.6, 1, 0.1], cTin: [-3.5, -2.6, 0.1], teeth: [2.5, 0.3, 1.9], crust: [2.2, 0, 3.4], n2: [3, 2.2, -1.4], solid: [1.6, 0.2, 1.2], cutr: [0.2, 1.1, 0], out: [0.75, 0.5, -1.0], inn: [-0.8, -0.35, 1.0], uvl: [1.6, -0.6, 0.6], pane: [-0.6, 0.5, 0.05],
};
const VS = `varying vec3 vN, vW, vL; void main(){ vL = position; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;
const NOI = `float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n2(p)*.55+n2(p*2.1+7.)*.3+n2(p*4.3+3.)*.15; }
vec3 heat(float t){ // 1 — 1100 °C, 0 — остыло
  return mix(mix(vec3(.55,.06,.03), vec3(1.05,.27,.05), smoothstep(.1,.5,t)), vec3(1.30,.58,.13), smoothstep(.55,1.,t)); }`;

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 70; scene.fog.far = 260; }
  const K = makeKit(scene, {steel: '#6d7f8e', steelD: '#4b5a68', steelL: '#9fb0bb', brickR: '#b4573e', brickD: '#8d4433', hall: '#4c6a72', hallB: '#41606a', floor: '#8d8f93', floorB: '#7d8086', yellow: '#e8b43a', sandY: '#ecc87c', sandB: '#dcb365', iron: '#4e545e', ironL: '#737b87',
    wallR: '#c9826a', wallS: '#e9d9bf', frameW: '#fbf4e6', rad: '#efe8da', curt: '#4d8a8c', pot: '#c46a48', winL: '#cfe6ee', beam: '#c0603e', mug: '#3f7f9c', skirt: '#f0e6d2', plank: '#b57e4f', plankB: '#a77245', tile: '#d8d2c4'});
  const {add, box, cyl, blob, M} = K;
  const L = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const W = new THREE.Group(); L[0].add(W); // линия, которая едет
  const O = new THREE.Object3D();
  const inst = (geo, role, list, parent, o = {}) => { const m = new THREE.InstancedMesh(geo, o.material || M(role, o.mat || {}), list.length); list.forEach((a, i) => { O.position.set(a[0], a[1], a[2]); O.scale.set(a[3] ?? 1, a[4] ?? 1, a[5] ?? 1); O.rotation.set(a[6] ?? 0, a[7] ?? 0, a[8] ?? 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = o.cast !== false; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
  const B1 = K.rbox(1, 1, 1, 0.02), U = new THREE.BoxGeometry(1, 1, 1), rng = (a, b, d) => { const r = []; for (let x = a; x <= b + 1e-6; x += d) r.push(x); return r; };

  // ── олово: зеркало с отражением стены, полос света и горячей ленты; грязная корка по uDirt
  const uT = {value: 0};
  const tinM = (o = {}) => new THREE.ShaderMaterial({uniforms: {uT, uDirt: {value: 0}, uHot: {value: o.hot ?? 1}, uWz: {value: o.wz ?? -4.2}, uOff: {value: 0}, uEdge: {value: 1000}}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uT, uDirt, uHot, uWz, uOff, uEdge; ${NOI}
    void main(){ if(vL.x > uEdge + .035*sin(vL.z*9. + uT*3.) + .02*sin(vL.z*23.)) discard; vec2 p = vec2(vW.x + uOff, vW.z); vec3 v = normalize(vW - cameraPosition); vec3 n = normalize(vec3((fb(p*.9 + uT*.12)-.5)*.10, 1., (fb(p*.9 + 31. - uT*.1)-.5)*.10)); vec3 r = reflect(v, n);
      vec3 c; float t = (uWz - vW.z)/min(r.z, -1e-3); float h = t*r.y, wx = p.x + t*r.x;
      vec3 ceil_ = mix(vec3(.24,.30,.38), vec3(.50,.59,.69), smoothstep(.2,.95,r.y)); float st = smoothstep(.17,.13,abs(fract((p.x + r.x/max(r.y,.1)*7.)*.17 + .12*sin(vW.z*1.3 + uT*.3))-.5)); ceil_ = mix(ceil_, vec3(1.0,1.04,1.08), st*.8);
      vec3 wall = mix(vec3(.62,.27,.17), vec3(.30,.17,.15), smoothstep(0.,3.2,h)); wall *= .8 + .35*step(.12, abs(fract(wx/3.)-.5));
      c = (r.z < -.02 && h < 3.2 && uWz > -50.) ? wall : ceil_;
      float g = uHot*exp(-max(0., abs(vW.z) - 1.9)*1.5)*smoothstep(46., 0., p.x); c += vec3(.75,.26,.05)*g*.75;
      c = c*vec3(.95,.99,1.05); float d = smoothstep(1.02 - uDirt*1.15, 1.10 - uDirt*1.15, fb(p*.55)*.75 + n2(p*3.)*.25); vec3 dr = mix(vec3(.23,.19,.15), vec3(.44,.36,.26), fb(p*2.6)); c = mix(c, dr, d);
      gl_FragColor = vec4(c, 1.); }`});
  // ── стекло ленты: жар по длине, рисунок потока, остывшее — прозрачное с бликом
  const glM = (o = {}) => new THREE.ShaderMaterial({transparent: true, depthWrite: true, side: DS, uniforms: {uT, uPh: {value: 0}, uA: {value: o.a ?? 0}, uH: {value: o.h ?? -1}}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uT, uPh, uA, uH; ${NOI}
    void main(){ float t = uH >= 0. ? uH : 1. - smoothstep(6., 48., vL.x); vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if(!gl_FrontFacing) n = -n; float f = pow(1. - abs(dot(n, v)), 2.5);
      float s = fb(vec2((vL.x - uPh)*.35, vL.z*1.7)); vec3 h = heat(t)*(.62 + .62*s); h += vec3(.35,.16,.03)*smoothstep(.62,.8,s)*t; float ed = smoothstep(.75, .1, abs(n.y)); h *= 1. - .22*ed;
      float bl = smoothstep(.34,.3,abs(fract((vW.x*.7 + vW.z*.5)*.11 + .2)-.5)); vec3 g = mix(vec3(.50,.76,.76), vec3(.95,1.02,1.05), .25*bl + .55*f); g = mix(g, vec3(.20,.55,.50), ed*.75);
      float k = smoothstep(.0, .28, t); gl_FragColor = vec4(mix(g, h, k), mix(.36 + .2*f + .12*bl + .45*ed, .97, k)); }`});

  // ══ loc 0 — линия ══
  // цех: пол, задняя стена с окнами, колонны, фермы
  const XA = -70, XB = 200, LX = XB - XA, MX = (XA + XB) / 2;
  add(new THREE.BoxGeometry(LX, 0.4, 60), 'floor', MX, -2.0, 0, {parent: W, cast: false});
  inst(U, 'floorB', rng(XA, XB, 5).map((x) => [x, -1.77, 10, 0.12, 0.05, 30]), W, {cast: false});
  add(new THREE.BoxGeometry(LX, 22, 0.6), 'hall', MX, 9, -15, {parent: W, cast: false});
  inst(U, 'winL', rng(XA + 4, XB, 8).map((x) => [x, 8.5, -14.6, 4.6, 8, 0.2]), W, {cast: false, mat: {emissive: 1, ei: 0.35}});
  inst(U, 'hallB', [...rng(XA + 4, XB, 8).flatMap((x) => [[x, 8.5, -14.35, 0.22, 8, 0.2], [x, 8.5, -14.3, 4.6, 0.22, 0.2], [x, 6, -14.3, 4.6, 0.16, 0.2], [x, 11, -14.3, 4.6, 0.16, 0.2]])], W, {cast: false});
  inst(B1, 'steelD', rng(XA, XB, 8).flatMap((x) => [[x, 6, -13.4, 0.7, 16, 0.9]]), W, {cast: false});
  inst(B1, 'yellow', rng(XA, XB, 8).map((x) => [x, -1, -13.4, 0.85, 1.4, 1.05]), W, {cast: false});
  box(LX, 0.9, 0.7, 'steelL', MX, 14.5, -13, {parent: W, cast: false});
  // песок: гора, лента-транспортёр, бункер
  { const g = new THREE.ConeGeometry(9, 6.5, 40, 10).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * (vnoise(x * 0.5 + 9, y * 0.6, z * 0.5) - 0.5) * 2; p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); add(g, 'sandB', -46, 1.4, -4.5, {parent: W}); }
  add(blob(3.4, 5, 0.16, 1.2, 1.5, 0.5, 1.1, 2), 'sandY', -41, -1.6, 5.4, {parent: W}); add(blob(2.2, 9, 0.16, 1.2, 1.5, 0.5, 1, 2), 'sandB', -33.5, -1.7, 7, {parent: W});
  const bA = [-46, 0.4], bB = [-27.6, 3.4], bL = Math.hypot(bB[0] - bA[0], bB[1] - bA[1]), bR = Math.atan2(bB[1] - bA[1], bB[0] - bA[0]);
  const conv = new THREE.Group(); conv.position.set((bA[0] + bB[0]) / 2, (bA[1] + bB[1]) / 2, 0); conv.rotation.z = bR; W.add(conv);
  box(bL, 0.16, 2.6, 'iron', 0, 0, 0, {parent: conv}); for (const s of [-1, 1]) box(bL, 0.55, 0.16, 'yellow', 0, 0, s * 1.45, {parent: conv});
  inst(new THREE.CylinderGeometry(0.2, 0.2, 2.7, 10), 'steelL', rng(-bL / 2, bL / 2, 1.3).map((x) => [x, -0.32, 0, 1, 1, 1, Math.PI / 2]), conv);
  inst(B1, 'steelD', [-42, -36, -30].flatMap((x) => { const y = lerp(bA[1], bB[1], (x - bA[0]) / (bB[0] - bA[0])) - 0.3; return [-1, 1].map((s) => [x, (y - 1.8) / 2, s * 1.35, 0.26, y + 1.8, 0.26]); }), W);
  // песок на ленте: комья едут, песчинки разного цвета (сода, известняк)
  const NS = 60, sandI = inst(blob(1, 3, 0.2, 1.4, 1, 0.55, 1, 2), 'sandY', Array.from({length: NS}, () => [0, 0, 0]), conv), rs = rnd(8), SP = Array.from({length: NS}, (_, i) => [i / NS, (rs() - 0.5) * 0.9, 0.62 + 0.3 * rs(), rs() * 6]);
  const NW = 26, soda = inst(new THREE.IcosahedronGeometry(0.16, 0), 'white', Array.from({length: NW}, () => [0, 0, 0]), conv), SW = Array.from({length: NW}, (_, i) => [i / NW, (rs() - 0.5) * 1.7, 0.7 + 0.8 * rs()]);
  // печь в разрезе: кирпич, свод, расплав, пламя
  const F0 = -27, F1 = -4, FM = (F0 + F1) / 2, FL = F1 - F0;
  add(new THREE.BoxGeometry(FL + 1.6, 1.0, 11), 'brickD', FM, -1.3, -0.6, {parent: W}); add(new THREE.BoxGeometry(FL + 1.6, 6.6, 0.9), 'brickR', FM, 2.4, -5.4, {parent: W});
  inst(U, 'brickD', [0, 1, 2, 3, 4, 5].flatMap((j) => rng(F0 + (j % 2) * 1.1, F1 - 1, 2.2).map((x) => [x + 0.6, 0.6 + j * 0.86, -4.93, 1.1, 0.42, 0.1])), W, {cast: false});
  box(0.9, 2.4, 10, 'brickR', F0 - 0.4, 0.1, -0.7, {parent: W}); box(0.9, 1.3, 10, 'brickR', F1 + 0.3, -0.4, -0.7, {parent: W}); box(0.9, 3.4, 4.4, 'brickR', F1 + 0.3, 3.9, -3.4, {parent: W});
  { const s = new THREE.Shape(); s.moveTo(-5.9, 5); s.quadraticCurveTo(-3, 7.6, 0.4, 7.7); s.lineTo(0.4, 6.8); s.quadraticCurveTo(-2.8, 6.8, -5.0, 4.8); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: FL + 1.6, bevelEnabled: false}); const m = add(g, 'brickR', F1 + 0.8, 0, 0, {parent: W, mat: {side: DS}}); m.rotation.y = -Math.PI / 2; m.position.set(F1 + 0.8, 0, 0); m.scale.z = 1; }
  inst(B1, 'steelD', rng(F0, F1, 3.8).flatMap((x) => [[x, 2.6, -6.1, 0.4, 9, 0.5], [x, -1.3, 5.1, 0.45, 1.1, 0.4]]), W);
  box(FL + 1.8, 0.3, 0.4, 'steelL', FM, -0.72, 5.1, {parent: W});
  const melM = new THREE.ShaderMaterial({side: DS, uniforms: {uT}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uT; ${NOI}
    void main(){ vec3 c; if(vN.y > .5){ float s = fb(vec2(vL.x*.35 - uT*.12, vL.z*.8)), s2 = fb(vec2(vL.x*1.1 - uT*.2, vL.z*1.6 + 9.)); c = mix(vec3(1.0,.36,.07), vec3(1.4,.86,.34), s*.8 + s2*.35); } else { float d = -vL.y; float s = fb(vec2(vL.x*.3 + uT*.1, vL.y*1.1 - uT*.14)); c = mix(vec3(1.35,.72,.2), vec3(.85,.22,.05), smoothstep(-.1,1.1,d + s*.5 - .1)); } gl_FragColor = vec4(c, 1.); }`});
  { const m = new THREE.Mesh(new THREE.BoxGeometry(FL, 1.15, 9.4, 1, 1, 1).translate(0, -0.55, 0), melM); m.position.set(FM + 0.1, 0.4, 0); W.add(m); }
  const isl = [], ri = rnd(4); for (let i = 0; i < 26; i++) isl.push([F0 + 0.8 + i * 0.5 + ri() * 0.6, (ri() - 0.5) * 6.4, (1.5 - i * 0.048) * (0.7 + 0.4 * ri()), i]);
  const islM = inst(blob(1, 7, 0.25, 1.5, 1.3, 0.42, 1, 1), 'sandY', isl.map(() => [0, 0, 0]), W, {cast: false});
  // пламя из горелок в задней стене
  const flM = (() => { const g = new THREE.LatheGeometry([[0.15, 0], [0.5, 0.25], [0.55, 0.6], [0.36, 1.2], [0.14, 1.8], [0, 2.3]].map(([a, b]) => new THREE.Vector2(a, b)), 8).toNonIndexed(), p = g.attributes.position, c = [], a = new THREE.Color('#fff0a8'), b = new THREE.Color('#ff7a1e'), x = new THREE.Color(); for (let i = 0; i < p.count; i++) { x.copy(a).lerp(b, cl(p.getY(i) / 2)); c.push(x.r, x.g, x.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; })();
  const FN = rng(F0 + 3, F1 - 2, 3.2), flI = inst(flM, 'white', FN.map(() => [0, 0, 0]), W, {cast: false, material: new THREE.MeshBasicMaterial({vertexColors: true, fog: false})});
  inst(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 12), 'iron', FN.map((x) => [x, 2.7, -4.8, 1, 1, 1, Math.PI / 2]), W, {cast: false});
  // ванна: олово, стенки, крыша на дальней половине, нагреватели
  const tin = new THREE.Mesh(new THREE.PlaneGeometry(50, 9.4).rotateX(-Math.PI / 2), tinM()); tin.position.set(25.6, 0, 0.2); W.add(tin);
  box(51, 1.2, 0.7, 'brickR', 25.4, -0.45, 5.15, {parent: W}); box(51.4, 0.16, 0.9, 'steelL', 25.4, 0.24, 5.2, {parent: W}); box(51, 3.6, 0.7, 'brickR', 25.4, 1.6, -4.2, {parent: W}); box(0.6, 1.0, 8, 'brickR', 51, -0.62, 0.4, {parent: W}); box(0.5, 0.9, 9.4, 'brickR', 0.35, -0.5, 0.2, {parent: W});
  inst(U, 'brickD', [0, 1, 2, 3].flatMap((j) => rng(1 + (j % 2) * 0.8, 50, 1.6).map((x) => [x, 0.45 + j * 0.72, -3.83, 0.8, 0.32, 0.06])), W, {cast: false});
  inst(U, 'brickD', [0, 1].flatMap((j) => rng(0.8 + (j % 2) * 0.8, 50, 1.6).map((x) => [x, -0.25 - j * 0.46, 5.52, 0.8, 0.26, 0.06])), W, {cast: false});
  box(51, 0.5, 2.4, 'steel', 25.4, 3.65, -3.4, {parent: W}); inst(B1, 'steelD', rng(1, 50, 3).flatMap((x) => [[x, 1.4, -4.75, 0.35, 5.6, 0.5], [x, -1.0, 5.75, 0.3, 1.6, 0.4], [x, 3.98, -3.4, 0.3, 0.3, 2.5]]), W);
  const cols = rng(2.5, 48, 3);
  inst(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), 'hot', cols.flatMap((x) => [-3.2, -2.7].map((z) => [x, 3.0, z])), W, {mat: {emissive: 1, ei: 0.9}, cast: false});
  // трубы вдоль ближней стенки, вентили, перила
  for (const [y, z, r, c] of [[-0.95, 6.15, 0.2, 'mug'], [-1.42, 6.4, 0.15, 'yellow']]) add(new THREE.CylinderGeometry(r, r, 51, 10), c, 25.4, y, z, {parent: W, rot: [0, 0, Math.PI / 2]});
  inst(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 12), 'steelL', rng(3, 50, 6).map((x) => [x, -0.95, 6.15, 1, 1, 1, 0, 0, Math.PI / 2]), W); inst(new THREE.TorusGeometry(0.26, 0.06, 6, 14), 'red', rng(4.5, 50, 6).map((x) => [x, -0.55, 6.25, 1, 1, 1, Math.PI / 2]), W);
  // лента стекла: слив → растеклась → ровная до резака
  const wAt = (x) => x < -0.2 ? 1.15 : lerp(1.15, 2.05, sm((x + 0.2) / 7)), yAt = (x) => x < -1.2 ? 0.42 : lerp(0.42, 0.1, sm((x + 1.2) / 1.9)), thAt = (x) => lerp(0.34, 0.1, sm((x + 1) / 9));
  const ribbon = (x0, x1, n, w, y, th, m, parent) => { const P = [], I = []; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), a = w(x), b = y(x), t = th(x); for (const [z, h] of [[-a, b - t * 0.6], [-a, b], [-a * 0.96, b + t * 0.4], [a * 0.96, b + t * 0.4], [a, b], [a, b - t * 0.6]]) P.push(x, h, z); } for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const q = i * 6 + j; I.push(q, q + 1, q + 6, q + 1, q + 7, q + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); me.receiveShadow = false; me.renderOrder = 4; me.frustumCulled = false; parent.add(me); return me; };
  const gM = glM(); ribbon(-4.4, 161, 420, wAt, yAt, thAt, gM, W);
  box(4.4, 0.7, 3.6, 'brickD', -2.2, -0.42, 0, {parent: W}); for (const s of [-1, 1]) box(4.0, 0.75, 0.6, 'brickR', -2.3, 0.3, s * 1.55, {parent: W}); box(2.6, 1.2, 4.6, 'brickR', -1.9, -1.2, 0, {parent: W});
  box(0.35, 2.3, 2.5, 'tile', -2.5, 1.9, 0, {parent: W}); for (const s of [-1, 1]) box(0.4, 4.2, 0.35, 'steelD', -2.5, 1.7, s * 2.1, {parent: W}); box(0.5, 0.4, 4.7, 'yellow', -2.5, 3.9, 0, {parent: W});
  // зубчатые ролики на кромках
  const gearG = (() => { const s = new THREE.Shape(), n = 14; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, r = i % 4 < 2 ? 0.62 : 0.48; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, {depth: 0.26, bevelEnabled: false}).translate(0, 0, -0.13); })();
  const gears = []; for (const x of [8, 11.5, 15, 18.5]) for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(x, 0.74, s * 1.86); g.rotation.y = s * 0.12; W.add(g); const w = new THREE.Mesh(gearG, M('steelL', {})); w.castShadow = true; g.add(w); cyl(0.2, 0.2, 0.36, 'red', 0, 0, 0, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 12}); cyl(0.1, 0.1, s > 0 ? 3.6 : 2.6, 'iron', 0, 0.02, s * (s > 0 ? 1.95 : 1.45), {parent: g, rot: [Math.PI / 2, 0, 0], seg: 10}); if (s > 0) box(0.7, 0.8, 0.8, 'mug', 0, -0.1, 3.6, {parent: g}); gears.push(w); }
  // азот: патрубки в крыше и мягкие струи
  const nz = rng(1, 49, 3); inst(new THREE.CylinderGeometry(0.17, 0.24, 1.1, 10), 'mug', nz.map((x) => [x, 3.05, -2.0]), W); add(new THREE.CylinderGeometry(0.16, 0.16, 50, 10), 'mug', 25, 3.75, -2.0, {parent: W, rot: [0, 0, Math.PI / 2]});
  const NN = nz.length * 8, nG = new THREE.IcosahedronGeometry(0.17, 1), nM = new THREE.MeshBasicMaterial({color: '#7fc8ff', transparent: true, opacity: 0.85, depthWrite: false}), nI = inst(nG, 'white', Array.from({length: NN}, () => [0, 0, 0]), W, {material: nM, cast: false}); nI.receiveShadow = false; nI.renderOrder = 6; nI.userData.noLine = true;
  // ролики после ванны, печь остывания, резак
  const rollG = new THREE.CylinderGeometry(0.34, 0.34, 5, 14); inst(rollG, 'steelL', rng(51.9, 176, 1.7).map((x) => [x, -0.34, 0, 1.1, 1, 1, Math.PI / 2]), W);
  for (const s of [-1, 1]) box(125, 0.7, 0.35, 'steelD', 114, -0.55, s * 2.7, {parent: W}); inst(B1, 'steelD', rng(53, 176, 4).flatMap((x) => [-1, 1].map((s) => [x, -1.3, s * 2.7, 0.4, 1.1, 0.4])), W);
  { const ribs = rng(57, 155, 3), ar = new THREE.Shape(); ar.moveTo(-3.6, 0); ar.lineTo(-3.6, 2.6); ar.quadraticCurveTo(-3.4, 4.3, 0, 4.4); ar.lineTo(0, 4.0); ar.quadraticCurveTo(-3.0, 3.9, -3.1, 2.5); ar.lineTo(-3.1, 0); ar.closePath(); const g = new THREE.ExtrudeGeometry(ar, {depth: 0.5, bevelEnabled: false}).rotateY(-Math.PI / 2).translate(0.25, -0.2, 0); inst(g, 'brickR', ribs.map((x) => [x, 0, 0]), W);
    const sh = new THREE.Shape(); sh.moveTo(-3.9, 0); sh.lineTo(-3.9, 2.7); sh.quadraticCurveTo(-3.7, 4.7, 0, 4.8); sh.lineTo(0, 4.55); sh.quadraticCurveTo(-3.4, 4.5, -3.55, 2.6); sh.lineTo(-3.55, 0); sh.closePath(); const m = add(new THREE.ExtrudeGeometry(sh, {depth: 99, bevelEnabled: false}).rotateY(-Math.PI / 2), 'steel', 155.5, -0.2, 0, {parent: W, mat: {side: DS}});
    // спирали нагрева гаснут к концу печи
    for (const [k, col] of [[0, '#ffb25a'], [1, '#ff7d38'], [2, '#c9462a'], [3, '#7d3d35']]) inst(new THREE.CylinderGeometry(0.1, 0.1, 1.9, 8), 'white', ribs.slice(k * 9, k * 9 + 8).flatMap((x) => [1.1, 1.8, 2.5].map((y) => [x + 1.5, y, -3.15, 1, 1, 1, 0, 0, Math.PI / 2])), W, {material: new THREE.MeshBasicMaterial({color: col}), cast: false}); }
  const CX = 161; for (const s of [-1, 1]) box(0.7, 3.4, 0.7, 'yellow', CX, 0.4, s * 3.3, {parent: W}); box(0.8, 0.6, 7.4, 'yellow', CX, 2.2, 0, {parent: W});
  const cutG = new THREE.Group(); W.add(cutG); box(1.0, 0.9, 1.0, 'red', 0, 1.75, 0, {parent: cutG}); cyl(0.1, 0.1, 1.1, 'iron', 0, 0.9, 0, {parent: cutG}); const cutW = cyl(0.3, 0.3, 0.07, 'steelL', 0, 0.44, 0, {parent: cutG, rot: [0, 0, Math.PI / 2], seg: 18});
  const score = add(new THREE.BoxGeometry(0.06, 0.04, 1), 'white', CX, 0.17, 0, {parent: W, cast: false});
  // отрезанные листы уезжают вперёд
  const shM = glM({h: 0}); const sheetG = new THREE.BoxGeometry(4.6, 0.14, 4.1); const shs = [0, 1, 2].map(() => { const m = new THREE.Mesh(sheetG, shM); m.renderOrder = 4; W.add(m); return m; });
  // герой: белая рама «твоё окно»
  const frameOf = (parent, d = 0.16, W2 = 3.0, H2 = 2.2) => { const g = new THREE.Group(); parent.add(g); for (const s of [-1, 1]) { box(W2 + 0.3, d, 0.34, 'frameW', 0, 0, s * H2 / 2, {parent: g, r: 0.03}); box(0.34, d, H2 - 0.03, 'frameW', s * W2 / 2, 0, 0, {parent: g, r: 0.03}); } box(0.16, d * 0.9, H2 - 0.2, 'frameW', -0.25, 0, 0, {parent: g, r: 0.03}); box(W2 * 0.55 - 0.05, d * 0.9, 0.14, 'frameW', 0.65, 0, -0.35, {parent: g, r: 0.03}); return g; };
  const hero = frameOf(L[0], 0.26); { const hg = add(new THREE.BoxGeometry(2.8, 0.05, 2.0), 'winL', 0, 0, 0, {parent: hero, material: new THREE.MeshStandardMaterial({color: '#a9dcee', emissive: '#5fa9c4', emissiveIntensity: 0.35, transparent: true, opacity: 0.8, roughness: 0.4})}); hg.renderOrder = 5; const g1 = add(new THREE.BoxGeometry(0.3, 0.02, 1.5), 'white', 0.75, 0.05, 0.3, {parent: hero, cast: false, material: new THREE.MeshBasicMaterial({color: '#e6f7fc', transparent: true, opacity: 0.75})}); g1.userData.noLine = true; g1.renderOrder = 6; g1.rotation.y = -0.6; }

  // ══ loc 1 — старый стол, потом озеро ══
  { const G = L[1]; add(new THREE.BoxGeometry(70, 0.4, 50), 'floor', 0, -3.6, 0, {parent: G, cast: false}); inst(U, 'floorB', [...rng(-30, 30, 4).map((x) => [x, -3.37, 0, 0.12, 0.05, 40]), ...rng(-8, 16, 4).map((z) => [0, -3.37, z, 60, 0.05, 0.12])], G, {cast: false});
    add(new THREE.BoxGeometry(70, 20, 0.6), 'brickD', 0, 6, -12, {parent: G, cast: false}); inst(U, 'wallR', [0, 1, 2, 3, 4, 5, 6].flatMap((j) => rng(-24 + (j % 2) * 1.7, 24, 3.4).map((x) => [x, -2.4 + j * 1.5, -11.62, 1.9, 0.62, 0.1])), G, {cast: false});
    inst(U, 'winL', [-9, 0, 9].map((x) => [x, 6.6, -11.6, 4.4, 6, 0.3]), G, {cast: false, mat: {emissive: 1, ei: 0.4}}); inst(U, 'iron', [-9, 0, 9].flatMap((x) => [[x, 6.6, -11.4, 0.2, 6, 0.1], [x, 6.6, -11.4, 4.4, 0.2, 0.1], [x, 3.5, -11.3, 5, 0.3, 0.6]]), G, {cast: false});
    box(13, 0.8, 7.4, 'iron', 0, -0.55, 0, {parent: G}); inst(B1, 'ironL', [-5.4, -1.8, 1.8, 5.4].flatMap((x) => [-3, 3].map((z) => [x, -2.1, z, 0.7, 2.6, 0.7])), G); box(12, 0.35, 0.35, 'ironL', 0, -2.5, 3, {parent: G});
    for (const s of [-1, 1]) box(13, 0.3, 0.45, 'ironL', 0, 0.0, s * 3.45, {parent: G}); // рельсы вала
    // бадья с песком и вёдра на полу — низ кадра
    cyl(1.3, 1.05, 1.6, 'wood', -5.4, -2.6, 6.6, {parent: G, seg: 14}); add(blob(1.15, 4, 0.12, 1.2, 1, 0.4, 1, 2), 'sandY', -5.4, -1.8, 6.6, {parent: G}); cyl(0.7, 0.55, 1, 'steelL', 3.6, -2.9, 6.8, {parent: G, seg: 14}); cyl(0.7, 0.55, 1, 'steelL', 5.4, -2.9, 5.9, {parent: G, seg: 14}); }
  const rollR = new THREE.Group(); L[1].add(rollR); cyl(0.95, 0.95, 6.4, 'steelL', 0, 0, 0, {parent: rollR, rot: [Math.PI / 2, 0, 0], seg: 20}); inst(U, 'ironL', [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.047) * 0.93, Math.sin(i * 1.047) * 0.93, 0, 0.1, 0.1, 6.2, 0, 0, i * 1.047]), rollR); cyl(0.24, 0.24, 8.4, 'red', 0, 0, 0, {parent: rollR, rot: [Math.PI / 2, 0, 0], seg: 10});
  const slabN = 60, slabM = new THREE.ShaderMaterial({side: DS, uniforms: {uT, uH: {value: 1}, uC: {value: 0}, uX: {value: 9}}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uT, uH, uC, uX; ${NOI}
    void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if(!gl_FrontFacing) n = -n; float s = fb(vL.xz*1.2); vec3 h = heat(uH)*(.85 + .35*s); float b = smoothstep(.45,.6, fb(vL.xz*2.4 + n.xz*3.)); vec3 g = mix(vec3(.55,.66,.62), vec3(.80,.86,.82), b)*(.75 + .3*n.y); float cl_ = smoothstep(.0,.6, uX - vL.x); vec3 k = mix(vec3(.55,.83,.84), vec3(.98,1.04,1.05), smoothstep(.36,.3,abs(fract((vL.x + vL.z*.6)*.16)-.5))); g = mix(g, k, cl_*uC); gl_FragColor = vec4(mix(g, h, smoothstep(.0,.35,uH)), 1.); }`});
  const slabG = new THREE.BoxGeometry(1, 1, 1, slabN, 1, 20); const slab = new THREE.Mesh(slabG, slabM); slab.castShadow = true; slab.frustumCulled = false; L[1].add(slab); const slab0 = slabG.attributes.position.array.slice();
  const discs = [0, 1].map((i) => { const g = new THREE.Group(); L[1].add(g); cyl(1.75, 1.75, 0.34, 'ironL', 0, 0, 0, {parent: g, seg: 26}); inst(U, 'iron', [0, 1, 2, 3, 4, 5].map((k) => [Math.cos(k * 1.047) * 0.9, 0.2, Math.sin(k * 1.047) * 0.9, 1.4, 0.12, 0.22, 0, -k * 1.047, 0]), g); cyl(0.26, 0.26, 8, 'red', 0, 4.1, 0, {parent: g, seg: 12}); return g; });
  const lkM = tinM({hot: 0, wz: -99}), lk = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), lkM); L[1].add(lk);
  const rim = [box(13.4, 0.8, 0.5, 'brickR', 0, 0, 3.6, {parent: L[1]}), box(13.4, 0.8, 0.5, 'brickR', 0, 0, -3.6, {parent: L[1]}), box(0.5, 0.8, 7.4, 'brickR', 6.6, 0, 0, {parent: L[1]}), box(0.5, 0.8, 7.4, 'brickR', -6.6, 0, 0, {parent: L[1]})];
  const nrM = glM({h: 0.9}); nrM.transparent = false; const nrG = new THREE.BoxGeometry(1, 1, 1, 30, 1, 14); { const p = nrG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setZ(i, z * (0.86 + 0.14 * Math.sin((x + 0.5) * 3)) ); } nrG.computeVertexNormals(); } const nr = new THREE.Mesh(nrG, nrM); L[1].add(nr);

  // ══ loc 2 — разрез: олово снизу, стекло сверху, линейка ══
  const XW = 9;
  { const G = L[2]; add(new THREE.BoxGeometry(60, 30, 0.6), 'hall', 0, 8, -12, {parent: G, cast: false}); inst(U, 'hallB', rng(-24, 24, 4).map((x) => [x, 8, -11.6, 0.3, 30, 0.2]), G, {cast: false}); inst(U, 'winL', [-12, 0, 12].map((x) => [x, 9, -11.6, 6, 7, 0.3]), G, {cast: false, mat: {emissive: 1, ei: 0.35}}); inst(U, 'hallB', [-12, 0, 12].flatMap((x) => [[x, 9, -11.4, 0.25, 7, 0.2], [x, 9, -11.4, 6, 0.25, 0.2]]), G, {cast: false});
    add(new THREE.BoxGeometry(2 * XW + 3, 1.6, 6.6), 'brickR', 0, -5.6, -3, {parent: G}); inst(U, 'brickD', [0, 1].flatMap((j) => rng(-9.4 + j * 0.9, 9.6, 1.8).map((x) => [x, -5.25 - j * 0.7, 0.33, 1.5, 0.5, 0.08])), G, {cast: false}); for (const s of [-1, 1]) add(new THREE.BoxGeometry(1.5, 6.2, 6.6), 'brickR', s * (XW + 0.75), -1.9, -3, {parent: G}); add(new THREE.BoxGeometry(60, 0.6, 30), 'floor', 0, -6.9, 0, {parent: G, cast: false}); }
  const secTin = new THREE.Mesh(new THREE.PlaneGeometry(2 * XW, 4.8), new THREE.ShaderMaterial({uniforms: {uT}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uT; ${NOI}
    void main(){ float y = (vL.y + 2.4)/4.8; float s = fb(vec2(vL.x*.28 + sin(vL.y*.8 + uT*.2)*.5, vL.y*.9 - uT*.05)); vec3 c = mix(vec3(.34,.40,.48), vec3(.74,.81,.88), smoothstep(.2,.85, s*.75 + y*.35)); c += vec3(.22,.24,.26)*smoothstep(.05,0.,abs(s-.52)); c = mix(c, vec3(.97,1.,1.03), smoothstep(.965,.99,y)); gl_FragColor = vec4(c,1.); }`})); secTin.position.set(0, -2.4, 0.3); L[2].add(secTin);
  const secTop = new THREE.Mesh(new THREE.PlaneGeometry(2 * XW, 6.3).rotateX(-Math.PI / 2), tinM({hot: 0, wz: -99})); secTop.position.set(0, 0, -2.85); L[2].add(secTop);
  // капля стекла: профиль меняется от комка к ровной ленте
  const GN = 90, secG = new THREE.BufferGeometry(), sP = new Float32Array((GN + 1) * 4 * 3), sI = []; for (let i = 0; i < GN; i++) for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) { const q = i * 4; sI.push(q + a, q + 4 + a, q + b, q + b, q + 4 + a, q + 4 + b); } secG.setAttribute('position', new THREE.BufferAttribute(sP, 3)); secG.setIndex(sI);
  const secM = glM({h: 0.8}); secM.transparent = false; const secB = new THREE.Mesh(secG, secM); secB.frustumCulled = false; secB.castShadow = true; L[2].add(secB); const strm = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 1, 18), secM); L[2].add(strm);
  const MM = 0.36; const rul = new THREE.Group(); rul.position.set(2.6, 0, 0.75); L[2].add(rul); box(1.5, 10 * MM + 0.5, 0.16, 'yellow', 0, 5 * MM, 0, {parent: rul}); inst(U, 'dark', rng(0, 10, 1).map((i) => [-0.45 + (i % 5 ? 0 : 0.14), i * MM, 0.12, i % 5 ? 0.5 : 0.8, 0.055, 0.05]), rul, {cast: false}); box(1.5, 1.6, 0.16, 'yellow', 0, -0.9, 0, {parent: rul});
  const mark = add(new THREE.BoxGeometry(7.6, 0.09, 0.09), 'red', 0, 0, 0.62, {parent: L[2], cast: false}), mk4 = inst(U, 'white', rng(-3.6, 1.7, 0.8).map((x) => [x, 4 * MM - 0.35, 0.75, 0.45, 0.08, 0.06]), L[2], {cast: false, mat: {emissive: 1, ei: 0.6}});

  // ══ loc 3 — лист на холодных роликах ══
  { const G = L[3]; add(new THREE.BoxGeometry(70, 0.4, 60), 'floorB', 0, -3.2, 0, {parent: G, cast: false}); inst(U, 'floor', rng(-30, 30, 3).map((x) => [x, -2.97, 0, 0.14, 0.05, 50]), G, {cast: false}); inst(new THREE.CylinderGeometry(0.42, 0.42, 11, 14), 'steelL', rng(-16, 16, 1.6).map((x) => [x, -0.62, 0, 1, 1, 1, Math.PI / 2]), G); for (const s of [-1, 1]) box(40, 0.8, 0.4, 'yellow', 0, -0.9, s * 5.4, {parent: G}); inst(B1, 'steelD', rng(-14, 14, 4).flatMap((x) => [-1, 1].map((s) => [x, -2.1, s * 5.4, 0.6, 1.9, 0.6])), G);
    add(new THREE.BoxGeometry(70, 24, 0.5), 'hall', 0, 8, -16, {parent: G, cast: false}); inst(B1, 'steelD', rng(-28, 28, 7).map((x) => [x, 6, -15, 0.8, 20, 0.8]), G, {cast: false}); }
  // осколки: ячейки вокруг точек, каждая — выпуклый многоугольник (полуплоскости), собраны в целый лист
  const RX = 5, RZ = 3.7, r3 = rnd(12), CP = [[-1.2, 0.6]]; for (let i = 1; i < 26; i++) { const a = i * 2.4, d = Math.pow(i / 26, 0.75); CP.push([-1.2 + Math.cos(a) * d * 6.3 + (r3() - 0.5) * 0.6, 0.6 + Math.sin(a) * d * 4.6 + (r3() - 0.5) * 0.6]); }
  const CPi = CP.filter(([x, z]) => Math.abs(x) < RX - 0.3 && Math.abs(z) < RZ - 0.3), crM = glM({h: 0.16}), shards = [], seams = [];
  CPi.forEach((c, i) => { let poly = [[-RX, -RZ], [RX, -RZ], [RX, RZ], [-RX, RZ]]; CPi.forEach((d, j) => { if (i === j) return; const mx = (c[0] + d[0]) / 2, mz = (c[1] + d[1]) / 2, nx = d[0] - c[0], nz2 = d[1] - c[1], out = []; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], da = (a[0] - mx) * nx + (a[1] - mz) * nz2, db = (b[0] - mx) * nx + (b[1] - mz) * nz2; if (da <= 0) out.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } poly = out; });
    const s = new THREE.Shape(); poly.forEach(([x, z], k) => s[k ? 'lineTo' : 'moveTo'](x - c[0], -(z - c[1]))); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.2, bevelEnabled: false}).rotateX(-Math.PI / 2), crM); m.renderOrder = 4; L[3].add(m); shards.push({m, c, r: [r3() - 0.5, r3() - 0.5, r3() - 0.5], k: 0.5 + r3() * 0.6});
    poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (Math.abs(mx) > RX - 0.02 || Math.abs(mz) > RZ - 0.02) return; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const e = add(new THREE.BoxGeometry(len, 0.03, 0.07), 'white', mx, 0.23, mz, {parent: L[3], cast: false, mat: {emissive: 1, ei: 0.8}}); e.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); e.renderOrder = 6; e.userData.noLine = true; seams.push({e, d: Math.hypot(mx + 1.2, mz - 0.6)}); }); });
  const NC = 70, colI = inst(new THREE.OctahedronGeometry(0.13, 0), 'cold', Array.from({length: NC}, () => [0, 0, 0]), L[3], {cast: false, material: new THREE.MeshBasicMaterial({color: '#bfe6ff'})}), rc = rnd(5), CO = Array.from({length: NC}, () => [rc(), rc() * 11 - 5, rc() * 5 + 0.4, 0.6 + rc() * 0.8]); colI.userData.noLine = true;

  // ══ loc 4 — комната: окно, батарея, лампа ══
  { const G = L[4], y0 = -4.2; const wl = (w, h, x, y) => box(w, h, 0.7, 'wallR', x, y, -0.45, {parent: G, r: 0.01, cast: false}); wl(9, 12, -6.25, 1.4); wl(9, 12, 6.25, 1.4); wl(3.52, 6.4, 0, 4.46); wl(3.52, 3.1, 0, -2.8);
    inst(U, 'wallS', rng(-9, 9, 0.9).filter((x) => Math.abs(x) > 1.9).map((x) => [x, 2, -0.08, 0.1, 11, 0.03]), G, {cast: false}); box(22, 0.5, 0.18, 'skirt', 0, y0 + 0.35, -0.02, {parent: G}); inst(U, 'plank', rng(-9, 9, 1).map((x) => [x, y0 - 0.1, 5, 0.96, 0.2, 14]), G, {cast: false}); box(22, 0.14, 14, 'plankB', 0, y0 - 0.24, 5, {parent: G, cast: false});
    // батарея под окном, подоконник, кружка, цветок, шторы
    inst(K.rbox(0.36, 1.7, 0.34, 0.1), 'rad', rng(-1.6, 1.6, 0.4).map((x) => [x, -2.95, 0.24]), G); box(3.7, 0.12, 0.2, 'rad', 0, -2.2, 0.22, {parent: G}); cyl(0.06, 0.06, 1.3, 'steelL', 1.95, -3.6, 0.2, {parent: G}); box(4.4, 0.16, 1.0, 'frameW', 0, -1.4, 0.35, {parent: G});
    cyl(0.22, 0.18, 0.42, 'mug', -1.75, -1.1, 0.5, {parent: G, seg: 14}); cyl(0.3, 0.22, 0.42, 'pot', 1.65, -1.1, 0.42, {parent: G, seg: 12}); for (let i = 0; i < 9; i++) { const a = i * 0.7, m = add(new THREE.ConeGeometry(0.1, 0.9 + 0.3 * hash3(i, 1, 2), 4), i % 2 ? 'leaf' : 'leafDark', 1.65 + Math.cos(a) * 0.14, -0.5, 0.42 + Math.sin(a) * 0.14, {parent: G}); m.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
    cyl(0.07, 0.07, 6.6, 'plankB', 0, 2.0, 0.55, {parent: G, rot: [0, 0, Math.PI / 2]}); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) cyl(0.2, 0.24, 5.6, 'curt', s * (2.15 + i * 0.27), -0.85, 0.5 + (i % 2) * 0.13, {parent: G, seg: 8});
    // улица: снег, дом, ели, фонарь
    const S = new THREE.Group(); G.add(S); add(new THREE.BoxGeometry(90, 0.4, 50), 'snow', 0, -5.2, -28, {parent: S, cast: false}); house({...K}, 0, 0, 4.6, {parent: (() => { const g = new THREE.Group(); g.position.set(-2.8, -5, -19); g.scale.setScalar(1.15); S.add(g); return g; })(), snow: true, w: 6});
    for (const [x, z, s] of [[4.4, -13, 1.1], [6.4, -18, 1.5], [1.9, -23, 1.6], [-8.4, -15, 1.4], [9.5, -24, 1.7], [-12, -22, 1.8]]) { cyl(0.12 * s, 0.16 * s, 1 * s, 'trunk', x, -4.7, z, {parent: S, seg: 6}); for (let i = 0; i < 4; i++) { add(new THREE.ConeGeometry((1.15 - i * 0.24) * s, 1.3 * s, 7), 'leafDark', x, -5 + (1.2 + i * 0.75) * s, z, {parent: S, rot: [0, i * 0.7, 0]}); add(new THREE.ConeGeometry((1.15 - i * 0.24) * s * 0.62, 0.62 * s, 7), 'snow', x, -5 + (1.62 + i * 0.75) * s, z, {parent: S, rot: [0, i * 0.7 + 0.2, 0], cast: false}); } } }
  const hf = frameOf(L[4], 0.3); hf.rotation.x = Math.PI / 2; hf.position.z = -0.25;
  // стекло: обычный блик, под лампой сторона олова светится молочно-зелёным
  const pnM = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: DS, uniforms: {uT, uUv: {value: 0}, uLx: {value: 1}}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uT, uUv, uLx; ${NOI}
    void main(){ float bl = smoothstep(.5,.44,abs(fract((vL.x + vL.y*.8)*.34 + .1)-.5)*1.2); vec3 c = vec3(.80,.93,.97); float a = .08 + .08*bl; float g = uUv*(.30 + .70*exp(-pow(length(vec2(vL.x - uLx, vL.y + .5))*.62, 2.)))*(.85 + .25*fb(vL.xy*2.)); c = mix(c, vec3(.50,1.,.72), smoothstep(0.,.2,g)); gl_FragColor = vec4(c, max(a, g*.72)); }`});
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.1), pnM); pane.position.z = -0.22; pane.renderOrder = 5; L[4].add(pane);
  const lamp = new THREE.Group(); L[4].add(lamp); const lb = box(0.9, 0.34, 0.34, 'dark', 0, 0, 0, {parent: lamp, r: 0.08}); const tubeM = new THREE.MeshBasicMaterial({color: '#8f6bff'}); const lt = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.06), tubeM); lt.position.set(0, 0, -0.19); lamp.add(lt); cyl(0.09, 0.09, 0.9, 'dark', 0, -0.55, 0.05, {parent: lamp, seg: 10}); cyl(0.36, 0.42, 0.12, 'dark', 0, -1.0, 0.05, {parent: lamp, seg: 16});
  // стрелки «к улице» / «к комнате»
  const arr = (col, dir) => { const g = new THREE.Group(); L[4].add(g); const mt = new THREE.MeshBasicMaterial({color: col}); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 10).rotateX(Math.PI / 2), mt), b = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 14).rotateX(dir * Math.PI / 2), mt); a.position.z = dir * 0.5; b.position.z = dir * 1.2; g.add(a, b); return g; };
  const aOut = arr('#5fb4ff', -1), aIn = arr('#ffc04a', 1); aOut.position.set(0.7, 0.45, -0.3); aIn.position.set(-0.8, -0.35, -0.1);

  const DM = new THREE.Object3D();
  const put = (m, i, x, y, z, a = 1, b = a, c = a, rx = 0, ry = 0, rz = 0) => { DM.position.set(x, y, z); DM.scale.set(a, b, c); DM.rotation.set(rx, ry, rz); DM.updateMatrix(); m.setMatrixAt(i, DM.matrix); };
  return {wins: K.wins, lamps: K.lamps, animate: (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0); uT.value = t; L.forEach((g, i) => { g.visible = i === loc; });
    if (loc === 0) {
      const s = q.s ?? 12; W.position.x = -s; tin.material.uniforms.uOff.value = s; tin.material.uniforms.uDirt.value = q.dirt ?? 0; gM.uniforms.uPh.value = q.ph !== undefined ? q.ph * t : s;
      hero.visible = (q.hero ?? 0) > 0.01; hero.position.set(0, yAt(s) + 0.24 + 0.03 * Math.sin(t * 1.6), 0); hero.rotation.set(0.012 * Math.sin(t * 1.3), 0, 0.012 * Math.cos(t * 1.1));
      for (let i = 0; i < NS; i++) { const a = SP[i], u = (a[0] + t * 0.06) % 1; put(sandI, i, lerp(-bL / 2 + 0.4, bL / 2 - 0.2, u), 0.28, a[1], a[2] * Math.min(1, (1 - u) * 14, u * 14) + 0.001, undefined, undefined, 0, a[3], 0); } sandI.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NW; i++) { const a = SW[i], u = (a[0] + t * 0.06) % 1; put(soda, i, lerp(-bL / 2 + 0.4, bL / 2 - 0.2, u), 0.66 - 0.28 * a[1] * a[1], a[1], a[2] * Math.min(1, (1 - u) * 14, u * 14) + 0.001, undefined, undefined, a[0] * 9, a[0] * 5, 0); } soda.instanceMatrix.needsUpdate = true;
      isl.forEach((a, i) => { const u = (a[3] / 26 + t * 0.022) % 1, x = F0 + 0.8 + u * 14, k = (1 - sm(u)) * Math.min(1, u * 20) * a[2] * 1.15; put(islM, i, x, 0.42, a[1], Math.max(k, 0.001), undefined, undefined, 0, a[3], 0); }); islM.instanceMatrix.needsUpdate = true;
      FN.forEach((x, i) => { const k = 1 + 0.12 * Math.sin(t * 5 + i * 1.9); put(flI, i, x, 2.7 + 0.05 * Math.sin(t * 7 + i), -4.5, 1.05, 1.35 * k, 1.05, Math.PI / 2 - 0.12 + 0.05 * Math.sin(t * 4 + i), 0, 0); }); flI.instanceMatrix.needsUpdate = true;
      gears.forEach((g) => { g.rotation.z = -(s + (q.ph ?? 0)) / 0.6 * 1; });
      const n2 = q.n2 ?? 0; nI.visible = n2 > 0.01; if (nI.visible) { let k = 0; nz.forEach((x, i) => { for (let j = 0; j < 8; j++) { const u = (j / 8 + t * 0.45 + i * 0.13) % 1, y = lerp(2.4, 0.35, Math.min(1, u * 1.5)), o = Math.max(0, u - 0.62) * 9; put(nI, k++, x + (j % 2 ? 1 : -1) * o * 0.35 + 0.15 * Math.sin(j * 2.2), y, -1.9 + u * 0.8 + o * 1.0, n2 * Math.min(1, u * 8, (1 - u) * 5) * (0.8 + u) + 0.001); } }); nI.instanceMatrix.needsUpdate = true; }
      const cu = q.cut ?? 0; cutG.position.set(CX, 0, lerp(-2.6, 2.6, sm(cu))); cutW.rotation.x = cu * 14; const cz = Math.min(2.02, lerp(-2.6, 2.6, sm(cu))); score.visible = cu > 0.02 && cu < 0.999; score.scale.z = Math.max(0.01, cz + 2.02); score.position.z = (cz - 2.02) / 2;
      shs.forEach((m, i) => m.position.set(CX + 2.45 + i * 4.95 + (q.go ?? 0), 0.1, 0));
    } else if (loc === 1) {
      const rl = q.rl ?? 0, gr = q.gr ?? 0, lake = q.lake ?? 0, x = lerp(-5.2, 6.6, rl); rollR.position.set(x, 1.36 + sm(lake * 3) * 7, 0); rollR.rotation.z = -x / 0.95; rollR.visible = lake < 0.33;
      const Lx = lerp(2.6, 11.6, cl(rl * 1.02)), hs = lerp(1.0, 0.42, rl), p = slabG.attributes.position; for (let i = 0; i < p.count; i++) { const a = slab0[i * 3], b = slab0[i * 3 + 1], c = slab0[i * 3 + 2], wx = -5.8 + (a + 0.5) * Lx, be = 1 - 0.1 * Math.pow(Math.abs(c * 2), 4) - 0.08 * Math.pow(Math.abs(a * 2), 8), wv = (1 - (gr > 0 ? cl((lerp(-7, 8, gr) - wx) * 0.8) : 0)) * 0.12 * (Math.sin(wx * 2.7) + Math.sin(c * 11 + wx)); const front = cl((wx - x + 0.6) * 1.2) * (1 - rl) * 0.45; p.setXYZ(i, wx, b > 0 ? -0.13 + hs + wv + front * Math.cos(c * 3) : -0.13, c * 5.4 * be); } p.needsUpdate = true; slabG.computeVertexNormals();
      slabM.uniforms.uH.value = q.sh1 ?? 1; slabM.uniforms.uC.value = gr > 0 ? 1 : 0; slabM.uniforms.uX.value = lerp(-7, 8, gr); slab.position.set(0, sm(lake * 2.6) * 15, -sm(lake * 2.4) * 3); slab.visible = lake < 0.4; const gd = cl(gr * 9) * (1 - cl(lake * 5));
      discs.forEach((g, i) => { g.visible = gd > 0.001; g.position.set(lerp(-8.4, 6.4, gr) + (i ? 1.9 : 0), lerp(17, 0.52, sm(gd)), (i ? -1.25 : 1.25) + 0.5 * Math.sin(t * 2 + i)); g.rotation.y = (i ? -1 : 1) * t * 5; });
      const lv = sm(cl((lake - 0.2) / 0.35)); lk.visible = lv > 0.002; lk.scale.set(12.8, 1, 6.8); lk.position.set(0, lerp(-0.06, 0.32, lv), 0); lkM.uniforms.uEdge.value = lv > 0.999 ? 1000 : lerp(-0.56, 0.6, lv); rim.forEach((m) => { m.visible = lake > 0.001; const g = sm(cl(lake / 0.3)) * 1.53 + 0.001; m.scale.y = g / 0.8; m.position.y = -0.95 + g / 2; });
      const pr = q.pr ?? 0; nr.visible = pr > 0.002; const px = lerp(0.4, 11.4, sm(pr)); nr.scale.set(px, 0.24, lerp(1.6, 4.4, sm(pr))); nr.position.set(-5.9 + px / 2, 0.42, 0);
    } else if (loc === 2) {
      const dr = q.drop ?? 0, sp = q.spr ?? 0, th = q.thin ?? 0, E = lerp(1.5, 3.5, sm(sp)), h = lerp(lerp(4.6, 7 * MM, sm(sp)), 4 * MM, sm(th)), f = sm(cl(dr / 0.35) ), rise = sm(cl((dr - 0.2) / 0.8)), e = lerp(1.1, E, rise > 0 ? 1 : 1);
      for (let i = 0; i <= GN; i++) { const u = i / GN * 2 - 1, x = u * e, pw = lerp(2.0, 14, sm(sp)), pf = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), pw)), 0.55), top = Math.max(0.01, h * pf * Math.max(rise, 0.01)) * 0.86, bot = -Math.max(0.0, h * pf * rise) * 0.14, W3 = [[x, bot, 0.5], [x, top, 0.5], [x, top, -4.6], [x, bot, -4.6]]; W3.forEach((v, k) => { sP[(i * 4 + k) * 3] = v[0]; sP[(i * 4 + k) * 3 + 1] = v[1]; sP[(i * 4 + k) * 3 + 2] = v[2]; }); }
      secG.attributes.position.needsUpdate = true; secG.computeVertexNormals(); secB.visible = rise > 0.001; const fade = 1 - cl((sp - 0.05) / 0.3); const y1 = 12, y0 = lerp(12, 0.05, f), yT = lerp(12.2, 1.5, 1 - fade); strm.visible = f > 0.01 && fade > 0.01; { const yt = lerp(1.0, 12, fade), yb = Math.min(y0, yt - 0.01); strm.scale.set(1, yt - yb, 1); strm.position.set(0, (yt + yb) / 2, -0.6); }
      mark.visible = (q.rm ?? 0) > 0.01; mark.position.y = h * 0.86 + 0.05; rul.position.y = lerp(-9, -0.35, sm(q.rm ?? 0)); rul.visible = (q.rm ?? 0) > 0.01; mk4.visible = (q.m4 ?? 0) > 0.5;
    } else if (loc === 3) {
      const cr = q.cr ?? 0, sh = q.sh ?? 0; crM.uniforms.uH.value = lerp(0.3, 0.0, q.coo ?? 0); seams.forEach(({e, d}) => { const k = cl((cr * 8.5 - d) / 1.1); e.visible = k > 0.01 && sh < 0.03; e.scale.set(k, 1, 1); });
      shards.forEach(({m, c, r, k}) => { const o = sm(cl(sh * 1.2)), fall = Math.max(0, sh - 0.2); m.position.set(c[0] + (c[0] + 1.2) * 0.42 * o, 0 + 1.5 * k * Math.sin(Math.PI * cl(sh)) * (1 + r[0]) + 0.02, c[1] + (c[1] - 0.6) * 0.42 * o); m.rotation.set(r[0] * 1.5 * o, r[1] * 0.8 * o, r[2] * 1.5 * o); });
      for (let i = 0; i < NC; i++) { const a = CO[i], u = (a[0] + t * 0.35) % 1; put(colI, i, lerp(-12, 12, u), a[2] + 0.3 * Math.sin(u * 9 + i), a[1], a[3] * Math.min(1, u * 9, (1 - u) * 9) + 0.001, undefined, undefined, t + i, i, 0); } colI.instanceMatrix.needsUpdate = true;
    } else if (loc === 4) {
      const uv = q.uv ?? 0, li = q.li ?? 0; pnM.uniforms.uUv.value = uv; const lx = lerp(3.2, 0.95, sm(li)); pnM.uniforms.uLx.value = lx - 0.1; lamp.visible = li > 0.01; lamp.position.set(lx, -0.28, 0.62); tubeM.color.set('#3a3350').lerp(new THREE.Color('#a884ff'), uv);
      const sd = sm(cl(q.sd ?? 0)), sd2 = sm(cl(q.sd2 ?? 0)); aOut.visible = sd > 0.01; aIn.visible = sd2 > 0.01; aOut.scale.setScalar(sd + 0.001); aIn.scale.setScalar(sd2 + 0.001);
    }
  }};
}
