// @ts-nocheck
// Мир «Плотина с холодильником внутри» (02.01.2027, «Разберём!», Ф0 «собери сам» + история; плотина Гувера, США, 1933–1935).
// 1 ед. ≈ 3,1 м. Каньон вдоль z, верхний бьеф — z < 0, нижний — z > 0. Плотина: 10 столбов по x × 5 полос по z × 20 слоёв, вся геометрия блоков считается на каждый кадр из чисел.
// Срез — плоскость x = 0 (sec = 1: правая половина каньона и плотины не рисуется, камера справа).
// q: sec 0|1, lv 0..70 уровень бетона, st 0..1 лесенка столбов, gp щель между столбами, hl высота столба-героя (0 — как у всех), hh его жар 0..1, sp 0 монолит | 1 столбы (рисунок жара),
//    hot 0..1 жар в срезе, rh 0..1 жар просвечивает снаружи, cold 0..1, ck 0..1 трещины, gy 0..70 раствор в щелях, lk 0..1 озеро, jt 0..1 струи через щели, fin 0|1 готовая плотина (дорога, башни, ГЭС, река), lit 0..1 окна
//    gh 0|1 прозрачная плотина с трубами, py 0..72 до какой высоты видны трубы, br 0..1 гора хлеба, cw 0|1 канатка с бадьёй (bx, by, po — льёт), coil 0..1 змеевик, cf 0..1 вода в змеевике, cg 0..1 цемент в змеевике, ds 0|1 стол Кроу, pl 0|1 завод холода, ice 0..1 лёд, vp 0..1 пар
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 2000, FOG = [300, 1300], SHADOW = 92, SUNAT = [0, 30, 20], SKYR = 1200;
const cl = (v) => Math.min(1, Math.max(0, v)), PI2 = Math.PI * 2;
const NX = 10, NJ = 5, NL = 20, LH = 3.5, TOP = 70;
const zd = (y) => -2 + 44 * Math.pow(cl((TOP - y) / TOP), 1.25), ZE = [-8, zd(56), zd(42), zd(28), zd(14), 42], // границы полос — ровно на швах слоёв, иначе на грани уступы
  arch = (x) => -9 * (1 - Math.min(1, (x / 40) ** 2));
const HI = 5, HJ = 2, HT = 21; // столб-герой: x 0..8, верх 21
const DA = 0.3, D0 = [33, 64, 100], dk = (x, y, z) => [D0[0] + x * Math.cos(DA) + z * Math.sin(DA), D0[1] + y, D0[2] - x * Math.sin(DA) + z * Math.cos(DA)]; // стол Кроу: местные → мировые
export const T = {
  mid: [0.2, 30, 2], edge: [0.2, 42, 4.5], coil: [4, 21.6, 8], plant: [-6, 8.5, 84], ice: [8, 6, 80], gap: [8, 40, 9], lake: [6, 66, -60], pipes: [10, 34, 16], hat: dk(-0.75, 1.95, 0.1), crack: [0.2, 50, -4], hero: [4, 24, 10],
};
export const CAMS = {
  h0: {pos: [34, 84, 176], look: [0, 33, 0], fov: 46}, h1: {pos: [26, 76, 158], look: [0, 33, 0], fov: 46},
  h2: {pos: [30, 79, 166], look: [0, 33, 0], fov: 46},
  p0: {pos: [14, 62, 138], look: [0, 20, 0], fov: 48}, p2: {pos: [30, 104, 128], look: [0, 46, 0], fov: 48}, p1: {pos: [22, 82, 132], look: [0, 32, 0], fov: 48},
  s0: {pos: [118, 44, 84], look: [0, 27, 6], fov: 44}, s1: {pos: [98, 42, 62], look: [0, 27, 6], fov: 44}, s2: {pos: [64, 46, 40], look: [0, 36, 2], fov: 44}, s3: {pos: [104, 50, 70], look: [0, 30, 4], fov: 44},
  b0: {pos: [20, 20, 132], look: [0, 17, 60], fov: 50}, b1: {pos: [24, 30, 150], look: [0, 23, 50], fov: 50},
  c0: {pos: [34, 92, 128], look: [0, 34, 0], fov: 46}, c1: {pos: [40, 78, 92], look: [0, 28, 4], fov: 46}, c2: {pos: [34, 92, 98], look: [0, 40, 2], fov: 46},
  d0: {pos: dk(0.8, 3.5, 6.6), look: dk(0.1, 0.9, -2), fov: 52}, d1: {pos: dk(0.4, 3.1, 5.5), look: dk(0.1, 1, -2), fov: 52}, d2: {pos: dk(0.25, 2.5, 4.3), look: dk(0.05, 0.75, -1.4), fov: 52},
  k0: {pos: [17, 41, 37], look: [4, 22, 8], fov: 44}, k1: {pos: [13, 35, 29], look: [4, 21, 8], fov: 44}, k3: {pos: [15, 41, 34], look: [4, 23, 8], fov: 44}, k2: {pos: [18, 39, 36], look: [4, 22, 8], fov: 44},
  i0: {pos: [22, 25, 134], look: [0.5, 15, 76], fov: 48}, i1: {pos: [15, 18, 122], look: [0.8, 14.5, 77], fov: 48}, i2: {pos: [13, 17, 125], look: [0.2, 14, 77], fov: 48},
  g0: {pos: [32, 92, 104], look: [0, 42, 0], fov: 44}, g1: {pos: [22, 80, 72], look: [1, 47, 0], fov: 44}, g2: {pos: [32, 104, 118], look: [0, 42, -12], fov: 50}, g3: {pos: [24, 66, 84], look: [1, 40, 2], fov: 44}, g4: {pos: [30, 92, 104], look: [0, 42, 0], fov: 46},
  x0: {pos: [30, 48, 122], look: [0, 32, 0], fov: 46}, x1: {pos: [44, 58, 108], look: [0, 34, 0], fov: 46},
  l0: {pos: [44, 118, 128], look: [0, 48, -20], fov: 50}, l1: {pos: [30, 98, 150], look: [0, 40, -8], fov: 48},
  cover: {pos: [30, 78, 166], look: [0, 37, 0], fov: 46},
};

const hw = (z) => 12 + Math.max(0, z - 55) * 0.38 + Math.max(0, -45 - z) * 0.55, xc = (z) => (z < -90 ? -60 * (1 - Math.cos((z + 90) / 130)) * 0.6 : z > 210 ? 50 * sm((z - 210) / 200) : 0);
const G = (x, z) => { const d = Math.abs(x - xc(z)) - hw(z), near = sm(1 - Math.max(0, Math.abs(z - 12) - 30) / 25), n = vnoise(x * 0.05 + 11, z * 0.05 + 5, 1) - 0.5, n2 = vnoise(x * 0.13 + 3, z * 0.13 + 9, 2) - 0.5;
  const bed = 0.5 * n2 * sm((Math.abs(x)) / 4); if (d <= 0) return bed; const pl = 92 + 26 * n * sm(d / 60) + 30 * sm((d - 110) / 160) * (0.4 + vnoise(x * 0.012 + 4, z * 0.012, 7)) + 5 * n2;
  const w = bed + d * 2.9 + (16 * n + 8 * n2) * cl(d / 9) * (1 - 0.8 * near); return w < pl - 8 ? w : pl - 8 * Math.exp(-(w - pl + 8) / 8); };
const ROCK = ['#7a4b39', '#96603f', '#835240', '#b07a50', '#684539', '#a36c4b', '#8d5843'];

const vcol = (g, hex) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], 3 * i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const bx = (w, h, d, x, y, z, c, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); return vcol(g, c); };
const cy = (r1, r2, h, x, y, z, c, n = 16) => { const g = new THREE.CylinderGeometry(r1, r2, h, n); g.translate(x, y, z); return vcol(g, c); };

export function build(scene, sky) {
  const K = makeKit(scene), H = makeHero(scene), {M, add} = H, r = rnd(41);
  const vm = (rough = 0.9, o = {}) => new THREE.MeshStandardMaterial({vertexColors: true, roughness: rough, flatShading: true, ...o});
  const L = H.grp(), R = H.grp(); // половины мира: в срезе правая прячется
  for (const [x, y, z, s] of [[-190, 250, -520, 15], [90, 290, -620, 19], [250, 230, -420, 13], [-60, 210, -760, 14], [-330, 240, -90, 13], [-380, 260, 130, 14]]) K.cloud(sky, x, y, z, s, x);

  // ── каньон
  { const out = (a, n, s, q) => { const l = []; let v = a; for (let i = 0; i < n; i++) { v += s; s *= q; l.push(v); } return l; };
    const X1 = out(64, 11, 6, 1.32), xs = [...X1.map((v) => -v).reverse(), ...Array.from({length: 33}, (_, i) => -64 + i * 4), ...X1], zs = [...out(65, 15, 7, 1.24).map((v) => -v).reverse(), ...Array.from({length: 57}, (_, i) => -65 + i * 5), ...out(215, 7, 9, 1.5)];
    const V = (i, j) => { let x = xs[i], z = zs[j]; const e = i > 0 && i < xs.length - 1 && j > 0 && j < zs.length - 1 && Math.abs(x) > 1; if (e) { x += (hash3(i, j, 1) - 0.5) * 1.6; z += (hash3(i, j, 2) - 0.5) * 2; } return [x, G(x, z), z]; };
    const PS = [[], []], CS = [[], []], c = new THREE.Color();
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = V(i, j), b = V(i + 1, j), d = V(i, j + 1), e = V(i + 1, j + 1), s = xs[i] + xs[i + 1] < 0 ? 0 : 1;
      for (const t of (i + j) % 2 ? [[a, d, b], [b, d, e]] : [[a, d, e], [a, e, b]]) { const y = (t[0][1] + t[1][1] + t[2][1]) / 3, mx = Math.max(t[0][1], t[1][1], t[2][1]), x = (t[0][0] + t[1][0] + t[2][0]) / 3, z = (t[0][2] + t[1][2] + t[2][2]) / 3; for (const p of t) PS[s].push(...p);
        c.set(mx < 1.2 ? '#c9ab82' : y > 84 ? '#bd9066' : ROCK[((Math.floor((y + 9 * vnoise(x * 0.04, z * 0.04, 3)) / 8) % 7) + 7) % 7]).multiplyScalar(0.9 + 0.2 * hash3(i, j, 5)); for (let k = 0; k < 3; k++) CS[s].push(c.r, c.g, c.b); } }
    [L, R].forEach((g, s) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(PS[s], 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(CS[s], 3)); q.computeVertexNormals(); add(q, vm(0.95), g); });
    const pl = add(new THREE.CircleGeometry(1900, 40), new THREE.MeshStandardMaterial({color: '#b98f68', roughness: 1}), scene, 0, -75, 0, {rot: [-Math.PI / 2, 0, 0], cast: false}); pl.userData.noLine = true; }
  // срез скалы под плотиной
  const secG = H.grp();
  { const P = [], C = [], c = new THREE.Color(), lay = (k, z) => -4 - k * 7 - (k ? 3.2 * vnoise(z * 0.06 + k * 3, k, 1) : 0), q = (z0, z1, a0, a1, b0, b1, col) => { c.set(col); for (const [z, y] of [[z1, a1], [z0, b0], [z0, a0], [z1, a1], [z1, b1], [z0, b0]]) { P.push(0, y, z); C.push(c.r, c.g, c.b); } };
    for (let z = -260; z < 260; z += 3) { const in_ = z + 1.5 > -17.2 && z + 1.5 < 33; if (!in_) q(z, z + 3, 0, 0, -4, -4, hash3(z, 1, 1) > 0.5 ? '#c4a67c' : '#bb9c72'); for (let k = 0; k < 8; k++) q(z, z + 3, lay(k, z), lay(k, z + 3), lay(k + 1, z), lay(k + 1, z + 3), ROCK[(k * 3 + 1) % 7]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); add(g, vm(0.95, {side: 2}), secG, 0, 0, 0, {cast: false});
    const bl = []; for (let i = 0; i < 46; i++) { const z = -70 + r() * 170, y = -8 - r() * 34, s = 0.8 + r() * 1.9, b = K.blob(s, i + 3, 0.3, 1.3, 0.25, 0.8, 1.3, 0); b.translate(0.12, y, z); bl.push(vcol(b, ['#5a3a30', '#c08a5c', '#d1a878'][i % 3])); } add(mergeGeometries(bl), vm(), secG, 0, 0, 0, {cast: false}); }

  // ── бетон: столбы из слоёв
  const U = {uHot: {value: 0}, uRh: {value: 0}, uCold: {value: 0}, uSp: {value: 0}, uTop: {value: TOP}};
  const heat = (m) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; attribute vec4 aC; varying vec3 vA; varying vec4 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aP; vC = aC;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vA; varying vec4 vC; uniform float uHot, uRh, uCold, uSp, uTop; float gH;
        vec3 ramp(float h){ return mix(mix(vec3(.42,.05,.02), vec3(.95,.22,.03), smoothstep(.1,.55,h)), vec3(1.,.62,.14), smoothstep(.55,1.,h)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dzd = (-2.+44.*pow(clamp((70.-vA.y)/70.,0.,1.),1.25) - vA.z)*.78; float dm = min(min(vA.z+8., dzd), uTop - vA.y); float ms = smoothstep(0., 15., dm);
        float cs = .62 + .38*(1.-pow(max(abs(vC.x),abs(vC.y)),3.)); gH = uHot*mix(ms, cs*vC.w, uSp);
        gH = max(gH, uRh*exp(-(vA.x*vA.x/900. + (vA.y-30.)*(vA.y-30.)/1000.)));
        diffuseColor.rgb *= 1. + vC.z*(.35+.65*uSp); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.72,.9,1.1), uCold); diffuseColor.rgb = mix(diffuseColor.rgb, ramp(gH), smoothstep(.04,.42,gH));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += ramp(gH)*gH*.85;'); }; m.customProgramCacheKey = () => 'guver-heat'; return m; };
  const mkB = (mat) => { const N = 1000 * 36, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), aP = new Float32Array(N * 3), aC = new Float32Array(N * 4), g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['aP', aP, 3], ['aC', aC, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
    const e = add(g, mat); e.frustumCulled = false; const F = [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4], [0, 1, 2, 3]];
    return {e, set: (o) => { let n = 0; const v = [], w = []; for (let i = 0; i < (o.sec ? NX / 2 : NX); i++) for (let j = 0; j < NJ; j++) { const top = o.top(i, j) - (o.ins ?? 0); for (let l = 0; l < NL; l++) { const y0 = l ? l * LH : -4, y1 = Math.min((l + 1) * LH, top); if (y1 <= y0 + 0.02) break; const gz = o.gap / 2, ins = o.ins ?? 0;
        let za = Math.min(ZE[j + 1], zd(y0)), zb = Math.min(ZE[j + 1], zd(y1)); if (za <= ZE[j] + 0.05) break; const X0 = -40 + i * 8, X1 = X0 + 8, x0 = X0 + gz, x1 = X1 - gz - (o.sec && i === NX / 2 - 1 ? ins - gz : 0), z0 = ZE[j] + (j ? gz : ins), oa = za < ZE[j + 1], ob = zb < ZE[j + 1]; za = Math.max(z0, za - (oa ? ins : j === NJ - 1 ? ins : gz)); zb = Math.max(z0, zb - (ob ? ins : gz));
        const sx1 = o.sec && i === NX / 2 - 1 && !ins ? X1 : x1, q = [[x0, y0, z0], [sx1, y0, z0], [sx1, y0, za], [x0, y0, za], [x0, y1, z0], [sx1, y1, z0], [sx1, y1, zb], [x0, y1, zb]];
        const tone = (hash3(i, j * 3, l) - 0.5) * 0.17 + (l % 2 ? 0.03 : -0.03), ht = o.heat ? o.heat(i, j, l) : 1;
        for (let k = 0; k < 8; k++) w[k] = [q[k][0], q[k][1], q[k][2] + arch(q[k][0])];
        for (let f = 0; f < 6; f++) { if ((f === 5 && l) || (f === 4 && y1 < top - 0.01 && l < NL - 1)) continue; const I = F[f], a = w[I[0]], b = w[I[1]], c = w[I[2]], d = w[I[3]];
          let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
          if (f === 2 || f === 3) { const e1 = Math.abs(nx) < 1e-6; if (e1) continue; } const m = Math.hypot(nx, ny, nz); if (m < 1e-6) continue; nx /= m; ny /= m; nz /= m;
          for (const k of [0, 1, 2, 0, 2, 3]) { const u = w[I[k]], s = q[I[k]]; pos[n * 3] = u[0]; pos[n * 3 + 1] = u[1]; pos[n * 3 + 2] = u[2]; nor[n * 3] = nx; nor[n * 3 + 1] = ny; nor[n * 3 + 2] = nz; aP[n * 3] = s[0]; aP[n * 3 + 1] = s[1]; aP[n * 3 + 2] = s[2];
            aC[n * 4] = (s[0] - X0 - 4) / 4; aC[n * 4 + 1] = (2 * s[2] - ZE[j] - ZE[j + 1]) / (ZE[j + 1] - ZE[j]); aC[n * 4 + 2] = tone; aC[n * 4 + 3] = ht; n++; } } } }
      g.setDrawRange(0, n); for (const k of ['position', 'normal', 'aP', 'aC']) g.attributes[k].needsUpdate = true; }}; };
  const blocks = mkB(heat(new THREE.MeshStandardMaterial({color: '#d8ccb4', roughness: 0.92}))), grout = mkB(new THREE.MeshStandardMaterial({color: '#f0a21e', roughness: 0.5, emissive: '#a05a00', emissiveIntensity: 0.45}));
  const ghost = mkB(new THREE.MeshStandardMaterial({color: '#dfe9f2', roughness: 0.4, transparent: true, opacity: 0.15, depthWrite: false})); ghost.e.userData.noLine = true; ghost.e.castShadow = false; ghost.e.renderOrder = 3;
  const off = (i, j) => LH * (Math.floor(hash3(i * 3 + 1, j * 5 + 2, 8) * 5) - 2);

  // трещины на срезе
  const CK = [[[70, -5, 1.5], [60, -3.4, 1.3], [53, -5, 1.1], [44, -1.5, 0.9], [36, -2.4, 0.6], [27, 2, 0]], [[33, 16.9, 1.6], [30, 12, 1.2], [31.5, 7, 0.8], [26, 2.5, 0]], [[14, 33.5, 1.5], [12, 26, 1.1], [15, 18, 0.8], [11, 11, 0]], [[20, -8, 1.3], [21.5, -3, 0.9], [17, 2, 0.5], [18, 6, 0]]];
  const ckG = new THREE.BufferGeometry(); ckG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CK.length * 24 * 18), 3)); const ckM = add(ckG, new THREE.MeshBasicMaterial({color: '#150805', side: 2}), secG, 0, 0, 0, {cast: false, recv: false}); ckM.frustumCulled = false;
  const setCk = (k) => { ckM.visible = k > 0.01; if (!ckM.visible) return; const a = ckG.attributes.position.array; let n = 0; const put = (y, z) => { a[n++] = 0.14; a[n++] = y; a[n++] = z - 9; };
    for (const c of CK) { const m = c.length - 1, e = k * m; const at = (u) => { const i = Math.min(m - 1, Math.floor(u)), f = u - i, A = c[i], B = c[i + 1]; return [lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f) * cl((e - u) * 1.2) * k]; };
      const horiz = Math.abs(c[m][1] - c[0][1]) > Math.abs(c[m][0] - c[0][0]); for (let s = 0; s < 18; s++) { const A = at(Math.min(e, (s / 18) * m)), B = at(Math.min(e, ((s + 1) / 18) * m)), o = (P, g) => (horiz ? [P[0] + g * P[2] / 2, P[1]] : [P[0], P[1] + g * P[2] / 2]), p = [o(A, -1), o(A, 1), o(B, 1), o(B, -1)]; for (const i of [0, 1, 2, 0, 2, 3]) put(...p[i]); } }
    ckG.setDrawRange(0, n / 3); ckG.attributes.position.needsUpdate = true; };

  // ── озеро и река
  const mkW = (x0, x1, za, zb, y, g) => { const nx = 24, P = [], I = []; for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx); for (const z of [za(x), zb(x)]) P.push(x, -z, 0); } for (let i = 0; i < nx; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const w = H.water(10, 10, g, 0, y, 0, {a: 0.035, f: 0.5, color: '#2a86a8'}), q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); q.setIndex(I); q.computeVertexNormals(); if (q.attributes.normal.array[2] < 0) { q.setIndex(I.reverse()); q.computeVertexNormals(); } w.geometry = q; w.material.customProgramCacheKey = () => 'guver-water'; return w; };
  const up = (x) => (Math.abs(x) < 40 ? -7 + arch(x) : -7), lakeL = mkW(-320, 0, () => -760, up, 0, L), lakeR = mkW(0, 320, () => -760, up, 0, R);
  const lakeF = add(new THREE.PlaneGeometry(700, 1), pbr('#2b7c9e', 0, 0.35), secG, 0.02, 0, -17 - 350, {rot: [0, Math.PI / 2, 0], cast: false}); lakeF.geometry.translate(0, 0.5, 0);
  const fin = H.grp(), towers = H.grp(fin), rivG = H.grp(fin), riv = mkW(-90, 90, () => 36, () => 420, 1.5, rivG);
  const jets = []; for (let i = 0; i < 7; i++) { const x = -24 + i * 8, y = [52, 34, 58, 44, 62, 38, 50][i], z = zd(y) + arch(x), dz = 7 + i % 3 * 2; jets.push(H.flow([[x, y, z - 1], [x, y - 1, z + dz * 0.6], [x + 0.3, y - 9, z + dz * 1.5], [x + 0.4, Math.max(2, y * 0.35), z + dz * 2 + 6], [x + 0.5, 1, Math.max(z + dz * 2.2 + 8, 44)]], 110, 0.42, '#dff3fb', scene, {stretch: 5, j: 0.45, op: 0.6})); }

  // ── готовая плотина: дорога, башни, ГЭС
  { const g = []; for (let i = 0; i < 20; i++) { const x = -38 + i * 4, z = -5 + arch(x), a = Math.atan2(arch(x + 2) - arch(x - 2), 4); g.push(bx(4.2, 0.7, 7.4, x, 70.5, z, '#8a8f93', -a), bx(4.2, 1.5, 0.5, x, 71.4, z + 3.7, '#efe6d4', -a), bx(4.2, 1.5, 0.5, x, 71.4, z - 3.7, '#efe6d4', -a)); if (i % 3 === 1) g.push(cy(0.14, 0.18, 4, x, 72.8, z + 3.2, '#4a4f55', 8)); }
    for (const x of [-9, 9]) { const z = 0.2 + arch(x); g.push(bx(5, 9, 4, x, 72, z, '#efe6d4'), bx(5.6, 0.7, 4.6, x, 76.7, z, '#d9ccb2')); }
    add(mergeGeometries(g.splice(0)), vm(0.8), fin); const IT = [[-13, -27], [13, -27], [-25, -24], [25, -24]]; for (const [x, z] of IT) { g.push(cy(3, 3.3, 82, x, 36, z, '#efe6d4', 20), cy(3.6, 3.6, 1.1, x, 77.5, z, '#d9ccb2', 20), cy(2.2, 2.6, 3, x, 79.5, z, '#efe6d4', 20), cy(0.3, 2.4, 1.6, x, 81.8, z, '#a7563c', 20)); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI2; g.push(bx(0.5, 76, 0.7, x + 3.25 * Math.sin(a), 38, z + 3.25 * Math.cos(a), '#d9ccb2', a)); } }
    towers.add(add(mergeGeometries(g.splice(0)), vm(0.8), towers));
    for (const s of [-1, 1]) g.push(bx(6, 11, 46, s * 11.5, 5, 64, '#eadfca'), bx(6.6, 0.8, 46.6, s * 11.5, 10.9, 64, '#c9b996')); g.push(bx(24, 11, 7, 0, 5, 40, '#eadfca'), bx(24.6, 0.8, 7.6, 0, 10.9, 40, '#c9b996'));
    add(mergeGeometries(g), vm(0.8), fin); }
  const winM = new THREE.MeshStandardMaterial({color: '#3a4650', emissive: '#ffc46a', emissiveIntensity: 1, roughness: 0.3}), wg = []; for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const e = new THREE.BoxGeometry(0.3, 5, 1.7); e.translate(s * 8.45, 6, 44.5 + k * 4); wg.push(e); } for (let k = 0; k < 4; k++) { const e = new THREE.BoxGeometry(1.7, 5, 0.3); e.translate(-6 + k * 4, 6, 43.55); wg.push(e); } add(mergeGeometries(wg), winM, fin, 0, 0, 0, {cast: false});
  const lg = []; for (let i = 0; i < 20; i++) if (i % 3 === 1) { const x = -38 + i * 4, e = new THREE.SphereGeometry(0.42, 10, 8); e.translate(x, 75, -5 + arch(x) + 3.2); lg.push(e); } const lampM = new THREE.MeshStandardMaterial({color: '#fff2d0', emissive: '#ffd58a', emissiveIntensity: 1.2}); add(mergeGeometries(lg), lampM, fin, 0, 0, 0, {cast: false});

  // ── камни и стройка на дне
  const bedG = [[], []]; for (let i = 0; i < 120; i++) { const z = 46 + r() * 130, w = hw(z) + 2, x = (r() * 2 - 1) * w, s = 0.5 + r() * r() * 2.6; if (Math.abs(x) < 6 && s > 1.4) continue; if (z > 66 && z < 92 && Math.abs(x) < 14) continue; const b = K.blob(s, i + 9, 0.3, 1.3, 1.2, 0.75, 1, 0); b.translate(x, 0.2 + Math.max(0, G(x, z)), z); if (x < -s * 1.4 || x > s * 1.4) bedG[x < 0 ? 0 : 1].push(vcol(b, ['#a3714f', '#8a5a42', '#c29a6e', '#6f4a3b'][i % 4])); }
  [L, R].forEach((g, s) => add(mergeGeometries(bedG[s]), vm(0.95), g));
  const site = H.grp(); { const g = []; for (let k = 0; k < 7; k++) g.push(bx(9, 0.7, 0.9, -11 + k * 0.1, 0.9 + Math.floor(k / 3) * 0.8, 116 + (k % 3) * 1.05, k % 2 ? '#c99358' : '#b57f48', 0.2)); for (let k = 0; k < 6; k++) { const e = new THREE.CylinderGeometry(0.42, 0.42, 11, 14); e.rotateZ(Math.PI / 2); e.rotateY(-0.35); e.translate(13 + (k % 3) * 0.3, 0.9 + Math.floor(k / 3) * 0.8, 120 + (k % 3) * 0.95); g.push(vcol(e, '#9aa7b2')); } for (let k = 0; k < 9; k++) g.push(cy(0.75, 0.75, 1.9, -3 + (k % 3) * 1.7, 1.2 + Math.floor(k / 6) * 1.95, 124 + (Math.floor(k / 3) % 2) * 1.7, ['#b8432f', '#3f7fa6', '#d8cdb6'][k % 3], 18)); add(mergeGeometries(g), vm(0.6), site); }

  // ── канатка с бадьёй
  const cw = H.grp(); H.rod(0.16, 150, 'black', cw, 0, 112, 8, 'x'); H.rod(0.16, 150, 'black', cw, 0, 112, 9.4, 'x'); const bk = H.grp(cw); H.turned([[0, 0], [1.3, 0], [2.5, 2.6], [2.5, 5.2], [2.75, 5.2], [2.75, 5.6], [2.3, 5.6]], new THREE.MeshStandardMaterial({color: '#c8372b', roughness: 0.4, metalness: 0.3}), bk, 0, 0, 0, {seg: 28}); H.rod(2.35, 0.2, M.concrete, bk, 0, 5, 0); H.ring(2.6, 0.18, 'steel', bk, 0, 3, 0);
  const rope = H.rod(0.13, 1, 'black', cw, 0, 0, 0), trol = H.bbox(4, 1.4, 2.6, 'iron', cw, 0, 112, 8.7), pour = H.rod(0.95, 1, new THREE.MeshStandardMaterial({color: '#a89e8c', roughness: 0.5}), cw, 0, 0, 0, 'y', {r2: 0.7, seg: 18});

  // ── змеевик на столбе-герое
  const YC = HT + 0.38, cz = [3.8, 11.5], CP = [[1, HT - 8, 12.95], [1, YC, 12.95]]; [1, 2.5, 4, 5.5, 7].forEach((x, k) => { const a = k % 2 ? cz[0] : cz[1], b = k % 2 ? cz[1] : cz[0]; CP.push([x, YC, k ? a : a], [x, YC, b]); }); CP.push([7, YC, 12.95], [7, HT - 8, 12.95]); { const last = CP.length - 3; if (CP[last][2] < 5) CP.splice(last + 1, 0, [7, YC, 11.5]); }
  const coil = K.pipe(CP, 0.36, 'metal', {bend: 0.7, n: 620, rs: 12, material: pbr('#c9d3db', 0.85, 0.25)}), cN = coil.geometry.index.count, cc = coil.userData.curve, smp = (a, b) => Array.from({length: 60}, (_, i) => { const p = cc.getPointAt(lerp(a, b, i / 59)); return [p.x, p.y + 0.34, p.z + 0.1]; });
  const f1 = H.flow(smp(0.02, 0.5), 26, 0.34, '#3fb2ee', scene, {tension: 0}), f2 = H.flow(smp(0.5, 0.98), 26, 0.34, '#ff8a2a', scene, {tension: 0}), f3 = H.flow(smp(0.02, 0.98), 74, 0.4, '#f5a81c', scene, {tension: 0});

  // ── все трубы в теле плотины
  const pipG = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NJ; j++) for (let l = 0; l < NL; l += 2) { const y = (l + 0.5) * LH, z0 = ZE[j] + 0.9, z1 = Math.min(ZE[j + 1], zd(y + 1)) - 0.9; if (z1 - z0 < 1.6) continue; const X = -40 + i * 8, n = z1 - z0 > 5 ? 3 : 2, b = (w, d, x, z) => { const g = new THREE.BoxGeometry(w, 0.6, d); g.rotateY(-Math.atan2(arch(x + 1) - arch(x - 1), 2)); g.translate(x, y, z + arch(x)); pipG.push(g); };
    for (let k = 0; k < n; k++) b(7.1, 0.6, X + 4, lerp(z0, z1, k / (n - 1))); for (let k = 0; k < n - 1; k++) { const s = (z1 - z0) / (n - 1); b(0.6, s, X + (k % 2 ? 0.7 : 7.3), z0 + s * (k + 0.5)); } }
  const uP = {uPy: {value: 0}, uT: {value: 0}}, pipM = new THREE.MeshStandardMaterial({color: '#dfe8ee', roughness: 0.35, metalness: 0.2}); pipM.onBeforeCompile = (s) => { Object.assign(s.uniforms, uP); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform float uPy, uT;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vQ.y > uPy) discard; float fr = smoothstep(7., 0., uPy - vQ.y); diffuseColor.rgb = mix(mix(vec3(.03,.26,.55), vec3(.25,.72,.95), .5+.5*sin(vQ.x*.35+vQ.y*.2-uT*3.)), vec3(1.,.72,.2), fr);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*.5;'); }; pipM.customProgramCacheKey = () => 'guver-pipes';
  const pipA = add(mergeGeometries(pipG), pipM, scene, 0, 0, 0, {cast: false}); pipA.userData.noLine = true;

  // ── гора хлеба
  const LV = []; for (let k = 0; k < 15; k++) { const R0 = 15.5 - k * 1.05, n = Math.floor((PI2 * R0) / 3.3); for (let q = 0; q < 4; q++) { const rr = R0 - q * 2.5; if (rr < 0.5) break; const m = Math.max(1, Math.floor((PI2 * rr) / 4.1)); for (let i = 0; i < m; i++) LV.push([rr * Math.cos((i / m) * PI2 + k), 1 + k * 1.6, 72 + rr * 0.9 * Math.sin((i / m) * PI2 + k), -((i / m) * PI2 + k) + Math.PI / 2 + (r() - 0.5) * 0.7]); } }
  const lfG = [vcol(new THREE.SphereGeometry(1, 20, 12).scale(2.1, 1.05, 1.2), '#ffffff')]; for (let k = -1; k < 2; k++) { const e = new THREE.SphereGeometry(1, 10, 6); e.scale(0.2, 0.16, 0.72); e.rotateY(0.5); e.translate(k * 0.85, 0.98 - Math.abs(k) * 0.12, 0); lfG.push(vcol(e, '#fff0cc')); } lfG.forEach((g, i) => { if (i) { const c = g.attributes.color.array; for (let n = 0; n < c.length; n += 3) { c[n] = 1.25; c[n + 1] = 1.55; c[n + 2] = 2.1; } } });
  const lf = mergeGeometries(lfG), loaf = new THREE.InstancedMesh(lf, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.62}), LV.length); loaf.castShadow = loaf.receiveShadow = true; loaf.frustumCulled = false; scene.add(loaf); const o3 = new THREE.Object3D(), col = new THREE.Color(); LV.forEach((_, i) => loaf.setColorAt(i, col.set(['#d2904a', '#c27a38', '#dda05a', '#b56f33'][i % 4])));
  const setLoaf = (k) => { loaf.visible = k > 0.001; if (!loaf.visible) return; const e = k * (LV.length + 40); LV.forEach((p, i) => { const u = cl((e - i) / 40), s = u > 0 ? 1 : 1e-4; o3.position.set(p[0], p[1] + (1 - u) * (1 - u) * 46, p[2]); o3.rotation.set((1 - u) * 2, p[3], 0); o3.scale.setScalar(s * (0.25 + 0.75 * Math.min(1, u * 5))); o3.updateMatrix(); loaf.setMatrixAt(i, o3.matrix); }); loaf.instanceMatrix.needsUpdate = true; };

  // ── стол Фрэнка Кроу на краю каньона
  const ds = H.grp(scene, ...D0); ds.rotation.y = DA; { for (let k = 0; k < 9; k++) H.bbox(0.92, 0.14, 9, k % 2 ? 'wood' : 'woodDark', ds, -3.8 + k * 0.95, -1.9, 1.4, {b: 0.02}); for (const x of [-3.9, -1.3, 1.3, 3.9]) H.bbox(0.18, 1.9, 0.18, 'woodDark', ds, x, -0.95, -2.7); for (const y of [-0.9, -0.1]) H.bbox(8.2, 0.16, 0.12, 'wood', ds, 0, y, -2.7);
    for (const x of [-3.5, 3.5]) H.bbox(0.4, 40, 0.4, 'woodDark', ds, x, -22, -2.2); H.bbox(4.6, 0.16, 2.9, 'wood', ds, 0, 0, 0); for (const [x, z] of [[-2, 1.1], [2, 1.1], [-2, -1.1], [2, -1.1]]) H.bbox(0.22, 1.8, 0.22, 'woodDark', ds, x, -0.95, z);
    // шляпа
    const ht = H.grp(ds, -0.7, 0.1, -0.25), fm = pbr('#efe6d2', 0, 0.85), br = new THREE.RingGeometry(0.5, 1.12, 48, 6), bp = br.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), q = (Math.hypot(x, y) - 0.5) / 0.62; bp.setXYZ(i, x * 0.92, y * 1.08, 0.3 * q * q * (Math.abs(x) / 1.1) ** 1.5 * 1.4 + 0.03); } br.computeVertexNormals(); add(br, pbr('#efe6d2', 0, 0.85, {side: 2}), ht, 0, 0.04, 0, {rot: [-Math.PI / 2, 0, 0]});
    const cr = new THREE.SphereGeometry(0.58, 40, 24, 0, PI2, 0, Math.PI / 2), cp = cr.attributes.position; for (let i = 0; i < cp.count; i++) { let x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i); y = 0.86 * Math.pow(y / 0.58, 0.55); y -= 0.2 * Math.exp(-x * x / 0.03) * cl((y - 0.5) * 3); cp.setXYZ(i, x * 0.92, y, z * 1.08); } cr.computeVertexNormals(); add(cr, fm, ht, 0, 0.06, 0); const bd = H.turned([[0.585, 0], [0.592, 0.2]], pbr('#5b3a28', 0, 0.7), ht, 0, 0.1, 0); bd.scale.set(0.93, 1, 1.09); ht.rotation.y = 0.5;
    // чертёж плотины
    const c = document.createElement('canvas'); c.width = 1024; c.height = 700; const g = c.getContext('2d'); g.fillStyle = '#2f6a93'; g.fillRect(0, 0, 1024, 700); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; for (let i = 0; i < 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 700); g.stroke(); } for (let i = 0; i < 700; i += 64) { g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(24, 24, 976, 652); const X = (z) => 260 + (z + 8) * 10.5, Y = (y) => 610 - y * 7.4; g.beginPath(); g.moveTo(X(-8), Y(0)); g.lineTo(X(-8), Y(70)); for (let y = 70; y >= 0; y -= 5) g.lineTo(X(zd(y)), Y(y)); g.closePath(); g.stroke(); g.lineWidth = 3; for (let y = 7; y < 70; y += 7) { g.beginPath(); g.moveTo(X(-8), Y(y)); g.lineTo(X(zd(y)), Y(y)); g.stroke(); } for (const z of [2, 12, 22, 32]) { let y = 0; while (y < 70 && zd(y) > z) y++; g.beginPath(); g.moveTo(X(z), Y(0)); g.lineTo(X(z), Y(y)); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; add(new THREE.PlaneGeometry(2.3, 1.57), new THREE.MeshStandardMaterial({map: t, roughness: 0.9}), ds, 1.05, 0.115, -0.25, {rot: [-Math.PI / 2, 0, -0.16], cast: false});
    H.rod(0.045, 1.5, 'yellow', ds, -0.9, 0.17, 1.15, 'x', {seg: 6}).rotation.y = 0.5; }
  const wt = H.grp(H.grp(scene, ...dk(0.75, 0.1, 0.85))); { H.turned([[0, 0], [0.4, 0], [0.44, 0.05], [0.44, 0.1], [0.38, 0.14], [0.36, 0.12]], 'brass', wt); add(new THREE.CircleGeometry(0.36, 40), new THREE.MeshStandardMaterial({color: '#fbf6ea', roughness: 0.5}), wt, 0, 0.122, 0, {rot: [-Math.PI / 2, 0, 0], cast: false}); for (let k = 0; k < 12; k++) { const e = H.bbox(0.025, 0.012, k % 3 ? 0.05 : 0.09, 'black', wt, 0.3 * Math.sin((k / 12) * PI2), 0.13, 0.3 * Math.cos((k / 12) * PI2), {b: 0.003}); e.rotation.y = (k / 12) * PI2; } H.ring(0.1, 0.022, 'brass', wt, 0, 0.06, -0.54); wt.scale.setScalar(1.25); wt.rotation.y = DA; }
  const hm = H.grp(wt, 0, 0.145, 0), hh_ = H.grp(wt, 0, 0.15, 0); H.bbox(0.03, 0.012, 0.28, 'black', hm, 0, 0, 0.13, {b: 0.004}); H.bbox(0.045, 0.012, 0.19, 'black', hh_, 0, 0, 0.085, {b: 0.004});

  // ── завод холода
  const pl = H.grp(); { const W = pbr('#e9eef2', 0.05, 0.55), B = pbr('#2f6fb0', 0.2, 0.4); H.bbox(13, 8, 10, W, pl, -8, 4, 78, {b: 0.15}); H.bbox(13.8, 0.8, 10.8, B, pl, -8, 8.3, 78, {b: 0.15}); H.bbox(13.1, 1, 10.1, B, pl, -8, 0.9, 78, {b: 0.1});
    for (let k = 0; k < 3; k++) { H.bbox(2.4, 2.4, 0.2, 'black', pl, -12.3 + k * 3.1, 5, 83.05, {b: 0.06}); H.bbox(2, 2, 0.1, pbr('#9fd0e6', 0.1, 0.15, {emissive: '#3f8fb8', emissiveIntensity: 0.35}), pl, -12.3 + k * 3.1, 5, 83.18, {b: 0.03}); }
    H.bbox(2.7, 4.6, 0.3, 'blue', pl, -3.2, 2.7, 83.1, {b: 0.06}); const sn = H.grp(pl, -8, 11.4, 82); H.rod(2.3, 0.35, B, sn, 0, 0, 0, 'z'); H.ring(2.3, 0.16, W, sn, 0, 0, 0.15, 'z'); for (let k = 0; k < 3; k++) { const a = H.grp(sn, 0, 0, 0.3); a.rotation.z = (k * Math.PI) / 3; H.bbox(0.28, 3.7, 0.16, W, a, 0, 0, 0, {b: 0.05}); for (const s of [-1, 1]) for (const d of [-1, 1]) { const e = H.bbox(0.2, 0.85, 0.16, W, a, d * 0.3, s * 1.25, 0, {b: 0.04}); e.rotation.z = -d * s * 0.8; } } H.rod(0.2, 3, 'iron', pl, -9.5, 9.6, 81.7); H.rod(0.2, 3, 'iron', pl, -6.5, 9.6, 81.7);
    for (let k = 0; k < 4; k++) H.turned([[0, 0], [1, 0], [1, 2.1], [0.7, 2.6], [0, 2.6]], 'steel', pl, -12.5 + k * 2.6, 8.7, 76, {seg: 28}); }
  const main = [[[-5, 2, 73], [-5, 2, 46], [-5, 9, 38]], [[-3, 2, 73], [-3, 2, 46], [-3, 9, 38]]].map((p, k) => { K.pipe(p, 0.62, 'metal', {parent: pl, bend: 3, rs: 14, material: k ? M.copper : M.blue}); return H.flow(k ? p.map((a) => [a[0], a[1] + 0.72, a[2]]).reverse() : p.map((a) => [a[0], a[1] + 0.72, a[2]]), 16, 0.3, k ? '#ff8a2a' : '#7fd4ff', pl); });
  const IC = []; for (let k = 0; k < 5; k++) for (let j = 0; j < 5 - k; j++) for (let i = 0; i < 6 - k; i++) IC.push([2.8 + k * 0.95 + i * 1.95, 1.15 + k * 1.95, 74 + k * 0.95 + j * 1.95, (hash3(i, j, k) - 0.5) * 0.14]);
  const ib = H.bbox(1.85, 1.85, 1.85, pbr('#bfe4f6', 0, 0.12, {phys: 1, clearcoat: 1, emissive: '#3c8fb8', emissiveIntensity: 0.16}), scene, 0, -500, 0, {b: 0.12}); ib.visible = false; const icm = new THREE.InstancedMesh(ib.geometry, ib.material, IC.length); icm.castShadow = icm.receiveShadow = true; icm.frustumCulled = false; pl.add(icm);
  const setIce = (k) => { const e = k * (IC.length + 9); IC.forEach((p, i) => { const u = cl((e - i) / 9); o3.position.set(p[0], p[1] + (1 - u * u) * 24, p[2]); o3.rotation.set(0, p[3], 0); o3.scale.setScalar(u > 0 ? 1 : 1e-4); o3.updateMatrix(); icm.setMatrixAt(i, o3.matrix); }); icm.instanceMatrix.needsUpdate = true; };
  const frost = [H.vapor(pl, 6, 0.6, 85, {s: 3, n: 8, op: 0.4, v: 0.14}), H.vapor(pl, 1, 0.6, 84, {s: 2.6, n: 7, op: 0.35, v: 0.13})];
  const steam = [[-18, 70, -8], [2, 70, -12], [20, 70, -8]].map(([x, y, z], i) => H.vapor(scene, x, y, z, {s: 9, n: 9, op: 0.5, v: 0.13 + i * 0.01}));

  const animate = (q) => {
    const t = q.t ?? 0, sec = q.sec > 0.5, lv = q.lv ?? TOP, st = q.st ?? 0, gap = q.gp ?? 0, gh = q.gh > 0.5, F = q.fin > 0.5;
    R.visible = !sec; secG.visible = sec; fin.visible = F; site.visible = !F && !sec; rivG.visible = F; towers.visible = !gh;
    U.uHot.value = q.hot ?? 0; U.uRh.value = q.rh ?? 0; U.uCold.value = q.cold ?? 0; U.uSp.value = q.sp ?? 0; U.uTop.value = Math.max(1, lv);
    const top = (i, j) => (q.hl > 0 && i === HI && j === HJ ? q.hl : q.hl > 0 && i === HI && j > HJ ? 10.5 : q.hl > 0 && i > HI && j >= HJ ? 14 - (i - HI) * 1.75 : Math.min(TOP, Math.max(0, lv + off(i, j) * st)));
    blocks.e.visible = !gh; if (!gh) blocks.set({sec, gap, top, heat: (i, j) => (q.hl > 0 && i === HI && j === HJ ? q.hh ?? 1 : 1)});
    grout.e.visible = (q.gy ?? 0) > 0.05 && !gh; if (grout.e.visible) grout.set({sec, gap: 0, ins: 0.5, top: () => q.gy});
    ghost.e.visible = pipA.visible = gh; if (gh) { ghost.set({sec, gap: 0, top: () => TOP}); uP.uPy.value = q.py ?? 72; uP.uT.value = t; }
    setCk(sec ? q.ck ?? 0 : 0);
    const lk = q.lk ?? 0, ly = -3 + 69 * lk; lakeL.visible = lakeR.visible = lk > 0.01; lakeL.position.y = lakeR.position.y = ly; lakeL.userData.setT(t); lakeR.userData.setT(t); riv.userData.setT(t); lakeF.visible = lk > 0.05; lakeF.scale.y = Math.max(0.01, ly);
    jets.forEach((f, i) => f(t * 0.42 + i * 0.13, cl((q.jt ?? 0) * 1.6 - i * 0.08))); winM.emissiveIntensity = 0.15 + 1.5 * (q.lit ?? 0.3);
    cw.visible = (q.cw ?? 0) > 0.5; if (cw.visible) { const x = q.bx ?? 4, y = q.by ?? 60; bk.position.set(x, y, 8.7); trol.position.x = x; rope.position.set(x, (y + 5.6 + 112) / 2, 8.7); rope.scale.y = 112 - y - 5.6; const p0 = q.hl > 0 ? q.hl : lv, h = Math.max(0.1, y - p0) * cl(q.po ?? 0); pour.visible = (q.po ?? 0) > 0.02; pour.scale.set(1, h, 1); pour.position.set(x, y - h / 2, 8.7); }
    const ck = q.coil ?? 0; coil.visible = ck > 0.005; coil.geometry.setDrawRange(0, Math.floor((cN * cl(ck)) / 72) * 72); f1(t * 0.16, q.cf ?? 0); f2(t * 0.16, q.cf ?? 0); f3(t * 0.08, q.cg ?? 0);
    setLoaf(q.br ?? 0); ds.visible = wt.visible = (q.ds ?? 0) > 0.5; hm.rotation.y = -t * 1.6; hh_.rotation.y = -t * 0.14 - 1;
    pl.visible = (q.pl ?? 0) > 0.5; if (pl.visible) { setIce(q.ice ?? 1); frost.forEach((f) => f(t, 0.9)); main.forEach((f, i) => f(t * 0.3, 1)); }
    steam.forEach((f, i) => f(t + i * 3, q.vp ?? 0));
  };
  return {animate, wins: K.wins, lamps: K.lamps};
}
