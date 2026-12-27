// @ts-nocheck
// Мир «озеро, которое уходит под землю» (27.12, «Минута знаний!», Ф3): Церкницкое озеро в разрезе (срез z = 0).
// Вверху — чаша долины с озером, внизу — известняк с колодцами и пещерами (пустоты и вода в них рисует шейдер по списку SEG).
// q: lvl — уровень озера (−1 сухо … 4.2 полно); er 0..1 — дождь проедает колодцы и пещеры сверху вниз; cw — уровень воды в пещерах (−20.5 … 0.2);
//    fl — струи в колодцах; sw — водовороты; up — ключи бьют со дна; rain — дождь; po — струя с неба «налей»; gr — дно зарастает травой;
//    mw — покос идёт вглубь; hy — стога; pl — бетонные пробки падают в дыры; crk — вода находит щели; ff — футбольные поля на воде;
//    vil — деревня, причал, лодки (0/1)
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 1.5;
export const SKYFOLLOW = true;
const cl = (x) => Math.min(1, Math.max(0, x));
const W = (z) => 6.5 + 14 * sm(-z / 50) + 1.5 * Math.sin(z * 0.13) * sm(-z / 10);
const HO = [[-4.5, 0, 1.25], [1, 0, 1.3], [5.5, 0, 1.2], [-6, -13, 1.5], [4.5, -11, 1.4], [-1.5, -23, 1.6], [10, -27, 1.7], [-12, -34, 1.7], [2.5, -40, 1.8]];
const base = (x, z) => {
  const d = Math.max(Math.abs(x) - W(z), -z - 78);
  if (d < 0) return 0.5 * (vnoise(x * 0.22 + 30, 3, z * 0.22 + 60) - 0.5) * cl(-d / 2);
  return 4.7 * sm(d / 7) + (5 + 7 * vnoise(x * 0.03 + 20, 2, z * 0.03 + 20)) * sm((d - 17) / 36);
};
const dent = (x, z) => { let s = 0; for (const [a, b, r] of HO) { const k = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (k < 9) s += 1.7 * Math.exp(-k); } return s; };

export const T = {
  holeT: [1, -2.2, 0.1], lime: [-6.5, -8, 0.1], cave: [-2, -17.5, 0.1], plugT: [1, 0.4, 0.2], crkT: [-1.7, -4.6, 0.2], houseT: [17.2, 8.4, -8], shoreT: [6, 1.2, -6], hayT: [-2.4, 2, -7],
};
export const CAMS = {
  h0: {pos: [8, 13, 42], look: [0.6, -4.5, -5], fov: 50}, h1: {pos: [4, 12, 40], look: [0.4, -4.8, -5], fov: 50}, h2: {pos: [0, 13, 42], look: [0.4, -4.5, -5], fov: 50},
  b0: {pos: [-6, 17, 44], look: [0, -1, -10], fov: 50}, b1: {pos: [-2, 14, 42], look: [0, -3, -7], fov: 50},
  e1: {pos: [2, 6, 38], look: [0.4, -8, -3], fov: 50}, v1: {pos: [4, 8, 27], look: [0.8, -3.6, -3], fov: 50}, v2: {pos: [3, 13, 40], look: [0.6, -4, -7], fov: 50},
  s0: {pos: [4, 3.4, 3.4], look: [-1, 1.2, -12], fov: 52}, s1: {pos: [2, 4.2, 3.6], look: [-0.8, 0.9, -13], fov: 52},
  p0: {pos: [6, 9, 32], look: [0.6, -2, -3], fov: 48}, p1: {pos: [4, 8, 34], look: [0.6, -4, -3], fov: 48}, k1: {pos: [0, 7, 36], look: [0.4, -7, -2], fov: 48},
  a0: {pos: [-5, 12, 44], look: [0, -5, -6], fov: 50}, a1: {pos: [-2, 9, 42], look: [0.4, -7, -4], fov: 50}, u1: {pos: [1, 9, 29], look: [0.6, -2.4, -4], fov: 50},
  z1: {pos: [0, 38, 40], look: [0, 0, -28], fov: 52}, z2: {pos: [0, 21, 17], look: [0, 0, -17], fov: 52},
  l0: {pos: [-10, 22, 46], look: [3, 0, -14], fov: 50}, l1: {pos: [-6, 19, 46], look: [3, -1, -14], fov: 50},
  d0: {pos: [3, 8.5, 11], look: [14, 3.6, -9], fov: 48}, d1: {pos: [1, 9.5, 12], look: [12.5, 2.8, -9], fov: 48},
  cover: {pos: [6, 13, 42], look: [0.6, -4, -5], fov: 50},
};

// пустоты: x1,y1,x2,y2,r1,r2
const SEG = [[-4.5, 1.2, -5.3, -5, 0.62, 0.7], [-5.3, -5, -3.6, -9.6, 0.7, 1.5], [-3.6, -9.6, -5.6, -16, 1.4, 0.9], [1, 1.2, 0.3, -5.5, 0.66, 0.75], [0.3, -5.5, 2.2, -11, 0.75, 0.9], [2.2, -11, 1.2, -16.5, 0.9, 1],
  [5.5, 1.2, 6.6, -5, 0.6, 0.7], [6.6, -5, 5.6, -11.4, 0.7, 1.4], [5.6, -11.4, 7.4, -17, 1.3, 0.9], [-6.5, -18.6, 1, -19.4, 2.5, 3.1], [1, -19.4, 9, -19, 3.1, 2.6], [9, -19, 34, -21.5, 1.9, 1.7], [-6.5, -18.6, -34, -17, 1.8, 1.6], [-3.6, -9.6, 2.2, -11, 0.4, 0.4]];
const STR = [[-4.5, 0.8, -5.3, -5], [-5.3, -5, -3.8, -9.6], [-3.8, -9.6, -5.6, -15.5], [-5.6, -15.5, -5.7, -22], [1, 0.8, 0.3, -5.5], [0.3, -5.5, 2.1, -11], [2.1, -11, 1.2, -16], [1.2, -16, 1.1, -22], [5.5, 0.8, 6.6, -5], [6.6, -5, 5.7, -11.4], [5.7, -11.4, 7.3, -16.5], [7.3, -16.5, 7.4, -22]];
const f1 = (x) => (Number.isInteger(x) ? x + '.0' : String(x));
const GLSL = `
varying vec3 vW; uniform float uEr, uCw, uFl, uT;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float sg(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * h) - mix(ra, rb, h); }
float smn(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float voidD(vec2 p){ float g = clamp((uEr * 1.35 - max(0., -p.y) / 26.) / .35, 0., 1.); g = g*g*(3.-2.*g); vec2 w = p + .55 * vec2(vn(p * .9) - .5, vn(p * .9 + 37.) - .5); float d = 99.;
${SEG.map((s) => `  d = smn(d, sg(w, vec2(${f1(s[0])},${f1(s[1])}), vec2(${f1(s[2])},${f1(s[3])}), ${f1(s[4])}, ${f1(s[5])}), .5);`).join('\n')}
  return d + (1. - g) * 3.6; }
float strD(vec2 p){ float d = 99.; p.x += .16 * sin(p.y * 1.3 + uT * 2.);
${STR.map((s) => `  d = min(d, sg(p, vec2(${f1(s[0])},${f1(s[1])}), vec2(${f1(s[2])},${f1(s[3])}), .42, .42));`).join('\n')}
  return d; }
`;

export function build(scene, sky) {
  const K = makeKit(scene, {hay: '#e3c25e', hayD: '#c9a546', plank: '#b98a5c', hull: '#b5563c', hull2: '#3f7fa8', plaster: '#fbf1df', spire: '#8f4a3c', concrete: '#c9c6be', firA: '#4d8a68', foam: '#e8f6fb', jet: '#c4e8f6', green: '#86b858'});
  const {add, box, cyl, cloud, M, blob, tree} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -55; c.right = 55; c.top = 55; c.bottom = -55; c.near = 1; c.far = 400; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.1; }
  if (scene.fog) { scene.fog.near = 95; scene.fog.far = 420; }
  const C3 = (h) => new THREE.Color(h), tc = new THREE.Color(), tc2 = new THREE.Color(), o4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), e3 = new THREE.Euler();
  const put = (im, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { const S = Array.isArray(s) ? s : [s, s, s]; im.setMatrixAt(i, o4.compose(v3.set(x, y, z), q0.setFromEuler(e3.set(rx, ry, rz)), s3.set(S[0], S[1], S[2]))); };
  const inst = (geo, material, n, cast = true) => { const im = new THREE.InstancedMesh(geo, material, n); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; };
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const cloudG = new THREE.Group(); sky.add(cloudG);
  [[-60, 78, -230, 7, 3], [36, 96, -250, 8, 11], [95, 70, -220, 6, 21], [-12, 122, -260, 6, 31]].forEach((c) => cloud(cloudG, ...c));

  // ── земля: частая сетка в долине, редкая по краям
  const axis = (fine, end, st) => { const L = [0]; let x = 0, s = st; while (x < end) { if (x > fine) s *= 1.16; x += s; L.push(Math.min(x, end)); } return L; };
  const ax = axis(20, 150, 0.7), xs = [...ax.slice(1).reverse().map((x) => -x), ...ax], zs = axis(44, 118, 0.7).map((z) => -z), nx = xs.length, nz = zs.length;
  const N = nx * nz, gp = new Float32Array(N * 3), gc = new Float32Array(N * 3), gb = new Float32Array(N), gd = new Float32Array(N), gi = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, st = Math.min(1.5, Math.abs(xs[Math.min(nx - 1, i + 1)] - xs[Math.max(0, i - 1)]) / 2); const jx = j ? (hash3(i, j, 1) - 0.5) * st * 0.5 : 0, jz = j && j < nz - 1 ? (hash3(i, j, 2) - 0.5) * 0.35 : 0; const x = xs[i] + jx, z = zs[j] + jz; gp[k * 3] = x; gp[k * 3 + 2] = z; gb[k] = base(x, z); gd[k] = dent(x, z); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; gi.push(a, b, c, b, d, c); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3)); gg.setIndex(gi);
  const land = new THREE.Mesh(gg, VM); land.receiveShadow = true; land.frustumCulled = false; scene.add(land);
  const cMud = C3('#bfa27a'), cMud2 = C3('#a48a68'), cG1 = C3('#8fc05a'), cG2 = C3('#a9c766'), cB1 = C3('#8dbb5c'), cB2 = C3('#6f9f52'), cH1 = C3('#dcc673'), cH2 = C3('#b9c268'), cHole = C3('#4a3d38');
  const mowZ = (mw) => 2 - mw * 46;
  let lk = '';
  const landUpd = (er, gr, mw) => {
    const key = [er, gr, mw].map((v) => v.toFixed(4)).join('_'); if (key === lk) return; lk = key; const mz = mowZ(mw);
    for (let k = 0; k < N; k++) { const x = gp[k * 3], z = gp[k * 3 + 2], b = gb[k], y = b - gd[k] * er; gp[k * 3 + 1] = y; const n = vnoise(x * 0.3 + 50, 1, z * 0.3 + 80);
      const sh = sm((b - 3.6) / 1.1); tc.copy(cMud).lerp(cMud2, n); tc2.copy(cG1).lerp(cG2, n); tc.lerp(tc2, gr * 0.95);
      if (mw > 0.001 && b < 3 && z > mz) tc.lerp(Math.floor((x + 40) / 1.9) % 2 ? cH1 : cH2, sm((z - mz) / 1.2) * 0.9);
      tc2.copy(cB1).lerp(cB2, cl(n + (b - 6) * 0.06)); tc.lerp(tc2, sh); tc.lerp(cHole, cl(gd[k] * er * 0.62)); gc[k * 3] = tc.r; gc[k * 3 + 1] = tc.g; gc[k * 3 + 2] = tc.b; }
    gg.attributes.position.needsUpdate = gg.attributes.color.needsUpdate = true;
  };
  // дальние холмы
  const hillsAt = (z0, cA, cB, h, seed, y0) => { const n = 46, m = 12, P = [], Cc = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = lerp(-260, 260, i / n), z = z0 - j * 8; P.push(x, y0 + h * sm(j / 6) * (0.4 + 0.95 * vnoise(x * 0.02 + seed, 3, z * 0.03 + seed)), z); tc.set(cA).lerp(C3(cB), vnoise(x * 0.06 + seed, 8, z * 0.06 + 40)); Cc.push(tc.r, tc.g, tc.b); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, VM)); };
  hillsAt(-108, '#6f9f6a', '#86ad6c', 15, 13, 3); hillsAt(-190, '#8fb0a6', '#a3bdb4', 34, 62, 0);

  // ── разрез: порода с пустотами (шейдер), задняя стенка пещер с водой
  const U = {uEr: {value: 0}, uCw: {value: -20.5}, uFl: {value: 0}, uT: {value: 0}, uLv: {value: 0}, uSw: {value: 0}};
  const FX = []; for (let x = -60; x <= 60.01; x += 0.5) FX.push(x);
  const strip = (lo, hi, xs_) => { const P = [], D = [], Nn = [], I = [], m = 12; xs_.forEach((x) => { const a = lo(x), b = hi(x); for (let j = 0; j <= m; j++) { const y = lerp(a, b, j / m); P.push(x, y, 0); D.push(b - y); Nn.push(0, 0, 1); } }); for (let i = 0; i < xs_.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('dp', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I); return g; };
  let hk_ = 0; const hook = (m, frag) => { const id = 'cerk' + hk_++; m.customProgramCacheKey = () => id; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float dp; varying float vD; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = dp; vW = (modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD; uniform float uLv, uSw;\n' + GLSL).replace('#include <color_fragment>', '#include <color_fragment>\n' + frag); }; return m; };
  const rockM = hook(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1}), `
    float vd = voidD(vW.xy); if (vd < 0.) discard;
    vec2 p = vW.xy; float y1 = p.y + .5 * sin(p.x * .13) + .25 * sin(p.x * .41); float row = floor(y1 / 1.7), ry = fract(y1 / 1.7);
    float cx = p.x / 3.6 + .5 * mod(row, 2.) + .35 * h21(vec2(row, 3.)); float rx = fract(cx);
    vec3 c = mix(vec3(.80, .74, .62), vec3(.70, .64, .54), h21(vec2(floor(cx), row)) * .8);
    c = mix(c, vec3(.60, .57, .54), smoothstep(-8., -30., p.y) * .55);
    float jn = min(min(ry, 1. - ry) * 1.7, min(rx, 1. - rx) * 3.6); c *= mix(.80, 1., smoothstep(.03, .12, jn));
    vec3 clay = vec3(.70, .45, .28), soil = vec3(.33, .22, .15); float dn = vD + .3 * (vn(p * .8) - .5);
    c = mix(clay * (.94 + .12 * vn(p * 2.)), c, smoothstep(1.5, 1.62, dn)); c = mix(soil, c, smoothstep(.62, .72, dn));
    c *= mix(.62, 1., smoothstep(0., .5, vd)); diffuseColor.rgb = c;`);
  const rock = new THREE.Mesh(strip(() => -40, (x) => base(x, 0), FX), rockM); rock.receiveShadow = true; scene.add(rock);
  const backM = hook(new THREE.MeshBasicMaterial({color: '#ffffff'}), `
    vec2 p = vW.xy; float vd = voidD(p); vec3 c = mix(vec3(.30, .25, .26), vec3(.47, .40, .37), smoothstep(-.2, -2.4, vd)); c *= .9 + .2 * vn(p * vec2(.9, .5));
    float w = uCw + .07 * sin(p.x * 1.4 + uT * 2.2); float on = step(p.y, w);
    vec3 wc = mix(vec3(.13, .36, .55), vec3(.33, .70, .88), exp(-(w - p.y) * .3)); wc = mix(vec3(.80, .94, .98), wc, smoothstep(.06, .2, w - p.y)); wc *= mix(.8, 1., smoothstep(-.02, -.5, vd));
    float sd = strD(p); float st = .55 + .45 * vn(vec2(p.x * 4.5, p.y * .55 + uT * 5.5)); float se = smoothstep(.02, -.1, sd + (1. - uFl) * .55) * step(.01, uFl);
    c = mix(c, mix(vec3(.36, .70, .90), vec3(.88, .97, 1.), st * st), se); c = mix(c, wc, on);
    float fo = smoothstep(1.3, 0., abs(p.y - w) * 2.2) * smoothstep(1.5, .2, sd + .3) * uFl; c = mix(c, vec3(.92, .98, 1.), fo * (.55 + .45 * vn(p * 3. + uT * 3.)));
    diffuseColor.rgb = c;`);
  const back = new THREE.Mesh(strip(() => -40, (x) => base(x, 0) - 0.3, FX), backM); back.position.z = -1.6; back.userData.noLine = true; scene.add(back);
  // сталактиты в большом зале
  const sta = []; { const r = rnd(4); for (let i = 0; i < 22; i++) { const x = -7 + i * 0.78 + r() * 0.4; if ([-5.6, 1.2, 7.4].some((a) => Math.abs(x - a) < 1.3)) continue; const h = 0.8 + r() * 1.7; const m = add(new THREE.ConeGeometry(0.2 + r() * 0.12, h, 6), 'sand', x, -16.4 - h / 2 + 0.35 * Math.sin(x), -0.9, {rot: [Math.PI, 0, 0], cast: false}); sta.push(m); } }
  // вода озера: торец и гладь
  const faceM = hook(new THREE.MeshBasicMaterial({color: '#ffffff'}), `
    float w = uLv; float dd = w - vW.y;
    vec3 c = mix(vec3(.42, .78, .92), vec3(.15, .42, .64), smoothstep(0., 4.6, dd)); c = mix(vec3(.86, .96, 1.), c, smoothstep(.05, .16, dd)); diffuseColor.rgb = c;`);
  const face = new THREE.Mesh(strip((x) => base(x, 0) - 0.5, () => 5.2, FX.filter((x) => Math.abs(x) < 16)), faceM); face.position.z = -0.2; face.frustumCulled = false; scene.add(face); const fp = face.geometry.attributes.position, fX = FX.filter((x) => Math.abs(x) < 16);
  const topG = new THREE.PlaneGeometry(90, 84, 60, 56).rotateX(-Math.PI / 2).translate(0, 0, -42.2); { const p = topG.attributes.position; topG.setAttribute('dp', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1)); }
  const topM = hook(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.55}), `
    vec2 p = vW.xz; float n = vn(p * vec2(.25, .6) + uT * .12); vec3 c = mix(vec3(.13, .42, .62), vec3(.23, .56, .75), n); c = mix(c, vec3(.75, .90, .96), smoothstep(.72, .86, vn(p * vec2(.5, 1.9) + vec2(uT * .35, 0.))) * .4);
    ${HO.map(([a, b, r]) => `{ vec2 q = p - vec2(${f1(a)}, ${f1(b)}); float d = length(q); if (d < 4.2 && uSw > .01) { float a = atan(q.y, q.x) * 2. + log(d + .25) * 4.5 + uT * 3.; float k = exp(-d * .55) * uSw; c = mix(c, vec3(.90, .97, 1.), smoothstep(.1, .9, sin(a)) * k * 1.15); c = mix(c, vec3(.04, .15, .27), smoothstep(.75, .25, d) * uSw); } }`).join('\n')}
    diffuseColor.rgb = c;`);
  const top = new THREE.Mesh(topG, topM); top.receiveShadow = true; scene.add(top);

  // ── щели, по которым ушла вода
  const crk = [[[-2.2, 0.3], [-1.6, -1.8], [-2.3, -3.4], [-1.5, -5.4], [-2.4, -7.4], [-1.9, -9], [-2.6, -10.2]], [[3.2, 0.3], [2.7, -1.6], [3.7, -3.3], [3.1, -5.2], [4.3, -7.2], [3.7, -9.4], [4.8, -11]], [[-6.6, 0.8], [-7.3, -2], [-6.7, -4.4], [-8, -7.2], [-7.2, -10.4], [-8.2, -13.4], [-7.4, -16.6]], [[8, 1.0], [8.7, -1.8], [8.2, -4.6], [9.4, -7.4], [8.7, -10.6], [9.6, -13.8], [9, -16.8]]].map((L) => {
    const path = new THREE.CurvePath(); for (let i = 1; i < L.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(L[i - 1][0], L[i - 1][1], 0.04), new THREE.Vector3(L[i][0], L[i][1], 0.04)));
    const mk = (r, c, z) => { const g = new THREE.TubeGeometry(path, 90, r, 5), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: c})); m.position.z = z; m.scale.z = 0.3; m.userData.noLine = true; m.userData.n = g.index.count; scene.add(m); return m; }; return [mk(0.19, '#54463e', 0), mk(0.12, '#6fc6ee', 0.14)]; }).flat();

  // окаменелости в известняке
  [[-9.4, -5.6, 0.9], [-1.7, -7.6, 0.75], [3.4, -7, 0.55], [9.6, -9, 0.95], [-8.6, -12.4, 0.7], [-1.9, -14, 0.8], [4.4, -14.2, 0.6], [-4.5, -25.6, 1], [5.4, -26, 1.15]].forEach(([x, y, s], i) => { const L = []; for (let k = 0; k <= 40; k++) { const u = k / 40, a = u * 15 + i, R = s * (1 - 0.9 * u); L.push([x + Math.cos(a) * R, y + Math.sin(a) * R, 0]); } const m = K.tube(L, 0.13 * s, 'sand', {n: 90, rs: 5, cast: false}); m.scale.z = 0.5; m.position.z = 0.03; m.userData.noLine = true; });
  // ── деревня, причал, лодки, козолец
  const V = new THREE.Group(); scene.add(V);
  const put3 = (x, z, s, ry, fn) => { const g = new THREE.Group(); g.position.set(x, base(x, z) - 0.05, z); g.scale.setScalar(s); g.rotation.y = ry; V.add(g); fn(g); };
  put3(17.6, -8, 0.72, -0.5, (g) => house(K, 0, -3, 2.6, {parent: g})); put3(20.5, -15.5, 0.62, -0.7, (g) => house(K, 0, -3, 3, {parent: g, wall: 'plaster'})); put3(25, -9.5, 0.66, -0.3, (g) => house(K, 0, -3, 2.6, {parent: g})); put3(-22.5, -20, 0.66, 0.7, (g) => house(K, 0, -3, 2.6, {parent: g}));
  put3(26.5, -20, 0.8, -0.6, (g) => { box(4, 4, 7, 'plaster', 0, 2, 0, {parent: g}); const r = add(new THREE.ConeGeometry(3.4, 2.4, 4), 'spire', 0, 5.2, 0, {parent: g, rot: [0, Math.PI / 4, 0]}); r.scale.z = 1.6; box(2.4, 8.4, 2.4, 'plaster', 0, 4.2, 4.2, {parent: g}); add(new THREE.ConeGeometry(2, 5, 4), 'spire', 0, 10.9, 4.2, {parent: g, rot: [0, Math.PI / 4, 0]}); box(0.8, 1.2, 0.1, 'dark', 0, 6.8, 5.45, {parent: g}); });
  [[-15, -92, 0.3, 1], [-8, -95, -0.2, 0], [7.5, -93, 0.15, 1], [14, -96, -0.3, 0], [21, -92, -0.5, 1], [-23, -95, 0.4, 0]].forEach(([x, z, r, k]) => put3(x, z, 1.5, r, (g) => house(K, 0, -3, 2.6, {parent: g, wall: k ? 'plaster' : 'wall'})));
  put3(0, -98, 1.7, 0.1, (g) => { box(4, 4, 7, 'plaster', 0, 2, 0, {parent: g}); box(2.4, 8.4, 2.4, 'plaster', 0, 4.2, 4.2, {parent: g}); add(new THREE.ConeGeometry(2, 5, 4), 'spire', 0, 10.9, 4.2, {parent: g, rot: [0, Math.PI / 4, 0]}); });
  put3(-15.5, -7, 0.75, 0.35, (g) => { for (let i = 0; i < 5; i++) { box(0.3, 4.6, 0.3, 'woodDark', -5 + i * 2.5, 2.3, 0, {parent: g}); } for (let j = 0; j < 6; j++) box(10.6, 0.13, 0.13, 'wood', 0, 0.7 + j * 0.62, 0.22, {parent: g}); for (const s of [-1, 1]) box(11.6, 0.18, 1.5, 'roof', 0, 4.85, s * 0.6, {parent: g, rot: [s * 0.6, 0, 0]}); for (let i = 0; i < 4; i++) box(2.1, 2.2, 0.5, 'hay', -3.75 + i * 2.5, 1.9, 0.1, {parent: g, r: 0.2}); });
  // причал
  const pz = -5; for (let i = 0; i < 12; i++) box(0.5, 0.12, 1.5, 'plank', 8.2 + i * 0.58, 4.65, pz, {parent: V}); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = 8.5 + i * 2, b = base(x, pz) - 0.5; box(0.2, 5.0 - b, 0.2, 'woodDark', x, (5.0 + b) / 2, pz + s * 0.68, {parent: V}); }
  // лодки
  const hullG = (() => { const g = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); g.scale(1.35, 0.62, 0.56); return g; })();
  const boats = [[-2.6, -4.6, 0.35, 'hull'], [3.4, -7.6, -0.5, 'hull2'], [-6.5, -17.5, 0.9, 'hull'], [8.6, -19, 0.2, 'plaster'], [6.6, -3.4, 1.2, 'hull2']].map(([x, z, ry, c], i) => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; V.add(g); add(hullG, c, 0, 0.42, 0, {parent: g, mat: {side: THREE.DoubleSide}}); const rim = add(new THREE.TorusGeometry(1, 0.05, 5, 24), 'white', 0, 0.42, 0, {parent: g, rot: [Math.PI / 2, 0, 0]}); rim.scale.set(1.35, 0.57, 1.3); for (const a of [-0.55, 0.1, 0.65]) box(0.22, 0.06, 0.92 - Math.abs(a) * 0.35, 'plank', a, 0.32, 0, {parent: g}); for (const s of [-1, 1]) box(1.7, 0.05, 0.07, 'wood', 0.1, 0.52, s * 0.3, {parent: g, rot: [0, s * 0.12, 0.06]}); return {g, x, z, ry, i, b: base(x, z)}; });

  // ── лес на склонах
  { const cone = (r, h, y) => new THREE.ConeGeometry(r, h, 7).translate(0, y, 0), g = mergeGeometries([cone(0.95, 1.7, 1.3), cone(0.74, 1.5, 2.1), cone(0.5, 1.3, 2.9)]), r = rnd(9), L = []; let n = 0; while (L.length < 620 && n++ < 20000) { const x = -75 + r() * 150, z = -1.5 - r() * 104, y = base(x, z); if (y < 6.2 || vnoise(x * 0.08 + 9, 2, z * 0.08 + 40) < 0.4) continue; L.push([x, y - 0.1, z, 0.8 + r() * 0.8]); }
    const im = inst(g, M('firA'), L.length); L.forEach(([x, y, z, s], i) => { put(im, i, x, y, z, s, 0, i); im.setColorAt(i, tc.setHSL(0.36 + 0.05 * hash3(i, 1, 1), 0.28, 0.72 + 0.2 * hash3(i, 2, 1))); });
    [[13.6, -13, 1.3, 0.62, 3], [22, -5.5, 1.5, 0.7, 7], [-14, -13.5, 1.4, 0.7, 12], [-19, -11, 1.6, 0.8, 18], [16.5, -3.2, 1.1, 0.5, 25]].forEach(([x, z, h, c, s]) => tree(x, base(x, z), z, h, c, s)); }
  // трава и стога
  const tuftG = mergeGeometries([-0.12, 0, 0.12].map((a, i) => new THREE.ConeGeometry(0.045, 0.75, 4).translate(0, 0.36, 0).rotateZ(a * 2.4).translate(a, 0, (i - 1) * 0.06)));
  const TF = []; { const r = rnd(21); while (TF.length < 1700) { const z = -0.3 - Math.pow(r(), 1.5) * 42, x = (r() - 0.5) * 2 * (W(z) + 2.2); if (dent(x, z) > 0.25) continue; TF.push([x, base(x, z), z, 0.7 + r() * 0.8, r() * 6]); } }
  const tuft = inst(tuftG, M('green', {emissive: true, ei: 0.3}), TF.length, false); tuft.userData.noLine = true; tuft.receiveShadow = false;
  const HS = [[-2.4, -7], [3.6, -9.5], [-5.6, -9.8], [0.6, -14], [7.4, -14.5], [-9, -19], [5, -21], [-4.5, -28], [11, -34], [-7, -42], [4, -33]].map(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, base(x, z) - 0.05, z); scene.add(g); add(blob(0.95, 30 + i, 0.16, 1.7, 1, 1.25, 1, 2), i % 2 ? 'hay' : 'hayD', 0, 0.85, 0, {parent: g}); add(new THREE.ConeGeometry(0.62, 1.1, 9), 'hay', 0, 2.05, 0, {parent: g}); cyl(0.05, 0.05, 1, 'woodDark', 0, 2.8, 0, {parent: g}); return g; });

  // ── бетонные пробки
  const plugs = HO.map(([x, z, r], i) => { const s = new THREE.Shape(); const a = r * 1.15, b = r * 0.72; s.moveTo(-b, -1.9); s.lineTo(b, -1.9); s.lineTo(a, 0.35); s.lineTo(-a, 0.35); s.closePath(); const g = new THREE.Group(); scene.add(g);
    if (i < 3) add(new THREE.ExtrudeGeometry(s, {depth: r, bevelEnabled: false}), 'concrete', 0, 0, -r + 0.12, {parent: g}); else cyl(a, b, 2.25, 'concrete', 0, -0.78, 0, {parent: g, seg: 14}); const hk = add(new THREE.TorusGeometry(0.26, 0.06, 6, 14, Math.PI), 'dark', 0, 0.34, i < 3 ? -0.5 : 0, {parent: g}); return {g, x, z, y: base(x, z)}; });
  // ── ключи со дна
  const jetG = (() => { const L = [new THREE.LatheGeometry([[0.6, 0], [0.4, 0.2], [0.3, 0.5], [0.24, 0.78], [0.13, 0.95], [0, 1.0]].map(([r, y]) => new THREE.Vector2(r, y)), 9).toNonIndexed()];
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, R = 0.75 + 0.55 * hash3(i, 2, 9), h0 = 0.72 + 0.22 * hash3(i, 5, 9), up_ = 0.18 + 0.16 * hash3(i, 7, 9), P = []; for (let k = 0; k <= 8; k++) { const u = k / 8, r = R * u; P.push(new THREE.Vector3(Math.cos(a) * r, h0 + up_ * 4 * u * (1 - u) * 0.8 - (h0 - 0.12) * u * u, Math.sin(a) * r)); }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 12, 0.07, 5), p = g.attributes.position; for (let k = 0; k <= 12; k++) { const f = 1.35 - k / 12, c = P[0].clone(); new THREE.CatmullRomCurve3(P).getPointAt(k / 12, c); for (let j = 0; j <= 5; j++) { const q = k * 6 + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * f, c.y + (p.getY(q) - c.y) * f * 0.45, c.z + (p.getZ(q) - c.z) * f); } } L.push(g.toNonIndexed()); }
    const g = mergeGeometries(L); g.computeVertexNormals(); return g; })();
  const jets = HO.map(([x, z, r], i) => { const m = add(jetG, 'jet', x, base(x, z) - 0.6, z === 0 ? -1.3 : z, {cast: false, mat: {emissive: true, ei: 0.3, side: THREE.DoubleSide}}); m.userData.noLine = true; return m; });
  const ND = 30, drops = inst(new THREE.IcosahedronGeometry(1, 0), M('foam', {emissive: true, ei: 0.35}), HO.length * ND, false); drops.userData.noLine = true;
  // ── дождь, струя «налей», поля
  const NR = 900, rr = rnd(5), RP = Array.from({length: NR}, () => { const z = -0.6 - rr() * 46, x = (rr() - 0.5) * 2 * (14 - z * 0.45); return [x, z, rr(), base(x, z)]; });
  const rain = inst(new THREE.BoxGeometry(0.035, 1.5, 0.035), new THREE.MeshBasicMaterial({color: '#dceaf2', transparent: true, opacity: 0.6, depthWrite: false}), NR, false); rain.receiveShadow = false; rain.userData.noLine = true;
  const pourM = hook(new THREE.MeshBasicMaterial({color: '#ffffff'}), `float a = atan(vW.z + 7., vW.x + .5); float s = vn(vec2(a * 3.2, vW.y * .22 + uT * 5.)); diffuseColor.rgb = mix(vec3(.30, .66, .88), vec3(.88, .97, 1.), s * s * 1.2);`);
  const pourG = new THREE.CylinderGeometry(1.15, 1.45, 1, 20, 20, true).translate(0, 0.5, 0); pourG.setAttribute('dp', new THREE.Float32BufferAttribute(new Float32Array(pourG.attributes.position.count), 1));
  const pour = new THREE.Mesh(pourG, pourM); pour.position.set(-0.5, 0, -7); scene.add(pour);
  const foam = []; for (let i = 0; i < 12; i++) foam.push(add(blob(0.75, 70 + i, 0.2, 1.4, 1.2, 0.7, 1.2), 'foam', 0, 0, 0, {cast: false, mat: {emissive: true, ei: 0.3}}));
  const pitT = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 84; const g = cv.getContext('2d'); g.fillStyle = '#5fae4e'; g.fillRect(0, 0, 128, 84); g.fillStyle = '#6fbd5a'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 16, 84); g.strokeStyle = '#f6fbf2'; g.lineWidth = 4; g.strokeRect(12, 11, 104, 62); g.beginPath(); g.moveTo(64, 11); g.lineTo(64, 73); g.stroke(); g.beginPath(); g.arc(64, 42, 13, 0, 7); g.stroke();  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; })();
  const FP = []; for (let z = -1; z > -82; z -= 0.96) for (let x = -34; x < 34; x += 1.3) { if (base(x - 0.6, z) < 3.7 && base(x + 0.6, z) < 3.7 && !boats.some((B) => Math.abs(B.x - x) < 1.9 && Math.abs(B.z - z) < 1.45) && !(x > 7.2 && Math.abs(z + 5) < 1.5)) FP.push([x, z]); }
  const pit = inst(new THREE.PlaneGeometry(1.3, 0.96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: pitT, roughness: 1}), FP.length, false); pit.userData.noLine = true;

  function animate(q) {
    const t = q.t ?? 0, lvl = q.lvl ?? 4.2, er = q.er ?? 1, cw = q.cw ?? -20.5, fl = q.fl ?? 0, up = q.up ?? 0, gr = q.gr ?? 0, mw = q.mw ?? 0;
    U.uEr.value = er; U.uCw.value = cw; U.uFl.value = fl; U.uT.value = t; U.uLv.value = lvl; U.uSw.value = q.sw ?? 0;
    landUpd(er, gr, mw); face.visible = top.visible = lvl > -0.6; top.position.y = lvl; if (face.visible) { fX.forEach((x, i) => { const a = base(x, 0) - 0.5, b = Math.max(a, lvl); for (let j = 0; j <= 12; j++) fp.setY(i * 13 + j, lerp(a, b, j / 12)); }); fp.needsUpdate = true; } back.visible = er > 0.001;
    { const k = sm((er - 0.86) / 0.14); sta.forEach((m) => { m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); }); }
    const c = q.crk ?? 0; crk.forEach((m) => { m.visible = c > 0.001; m.geometry.setDrawRange(0, Math.floor(m.userData.n / 30 * cl(c)) * 30); });
    V.visible = (q.vil ?? 1) > 0.5;
    boats.forEach((B) => { const fly = lvl - 0.12, gy = B.b - 0.02, on = cl((fly - gy) / 0.5); B.g.position.set(B.x, Math.max(gy, fly) + 0.04 * Math.sin(t * 1.5 + B.i * 2) * on, B.z); B.g.rotation.set(lerp(0.3 * (B.i % 2 ? 1 : -1), 0.05 * Math.sin(t * 1.2 + B.i), on), B.ry, 0); });
    const mz = mowZ(mw); tuft.visible = gr > 0.02; if (tuft.visible) { TF.forEach(([x, y, z, s, a], i) => { const k = gr * s * cl((y + 0.7 - lvl) / 0.5) * (mw > 0.001 ? lerp(0.12, 1, cl((mz - z) / 0.8)) : 1); put(tuft, i, x, y - 0.03, z, [s, Math.max(0.01, k), s], 0.12 * Math.sin(t * 1.6 + x), a, 0); }); tuft.instanceMatrix.needsUpdate = true; }
    HS.forEach((g, i) => { const k = sm((q.hy ?? 0) * (HS.length + 2) / 3 - i / 3); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });
    const pl = q.pl ?? 0; plugs.forEach((P, i) => { const o = i % 3, k = cl((pl * 1.5 - o * 0.22) / 0.95); P.g.visible = k > 0.002; P.g.position.set(P.x, P.y + 15 * (1 - k * k), P.z); P.g.scale.setScalar(sm(k / 0.15) || 0.01); });
    jets.forEach((m, i) => { const h = up * (3.1 + 0.9 * hash3(i, 3, 3)) * (1 + 0.1 * Math.sin(t * 5 + i * 2) + 0.05 * Math.sin(t * 9 + i)); m.visible = up > 0.01; m.scale.set(0.5 + 0.55 * up, Math.max(0.01, h), 0.5 + 0.55 * up); m.rotation.y = i + 0.35 * Math.sin(t * 2.3 + i); });
    drops.visible = up > 0.01; if (drops.visible) { HO.forEach(([x, z, r], i) => { for (let j = 0; j < ND; j++) { const k = i * ND + j, u = ((t * 0.9 + hash3(i, j, 1)) % 1 + 1) % 1, a = hash3(i, j, 2) * 6.283, v = 1 + hash3(i, j, 3) * 1.7, H = up * 3.5, y = base(x, z) - 0.6 + H * (0.92 + 0.5 * u * hash3(i, j, 4) - 1.5 * u * u); let zz = (z === 0 ? -1.3 : z) + Math.sin(a) * v * u; if (z === 0) zz = Math.min(-0.25, zz); put(drops, k, x + Math.cos(a) * v * u, y, zz, y < Math.max(lvl, 0) ? 1e-4 : (0.1 + 0.08 * hash3(i, j, 5)) * Math.sin(Math.PI * Math.min(1, u + 0.12)) * up, a, u * 3, 0); } }); drops.instanceMatrix.needsUpdate = true; }
    const ra = q.rain ?? 0; rain.visible = ra > 0.01; if (rain.visible) { RP.forEach(([x, z, o, b], i) => { const g0 = Math.max(b, lvl), H = 30, u = ((t * 0.95 + o) % 1 + 1) % 1, y = g0 + H * (1 - u); put(rain, i, x - u * 1.5, y + 0.75, z, hash3(i, 7, 7) < ra ? 1 : 1e-4, 0, 0, -0.05); }); rain.instanceMatrix.needsUpdate = true; }
    const po = q.po ?? 0, by = Math.max(lvl, 0); pour.visible = po > 0.01; const bot = lerp(36, by - 0.2, cl(po * 1.6)), topY = 40 - 0; pour.position.y = bot; pour.scale.set(0.35 + 0.65 * po, topY - bot, 0.35 + 0.65 * po);
    foam.forEach((m, i) => { const a = i / 12 * 6.283 + t * 0.4, k = cl((po - 0.6) / 0.25); m.visible = k > 0.01; const w = 1 + 0.18 * Math.sin(t * 6 + i * 1.7); m.position.set(-0.5 + Math.cos(a) * 1.75, by + 0.1, -7 + Math.sin(a) * 1.75); m.scale.setScalar(Math.max(0.01, k * w)); });
    const ff = q.ff ?? 0; pit.visible = ff > 0.002; if (pit.visible) { FP.forEach(([x, z], i) => { const k = sm((ff * 96 + z) / 9); put(pit, i, x, lvl + 0.3 + (1 - k) * 0.9, z, Math.max(1e-4, k)); }); pit.instanceMatrix.needsUpdate = true; }
  }
  return {animate, wins: K.wins, lamps: K.lamps};
}
