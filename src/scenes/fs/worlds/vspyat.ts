// @ts-nocheck
// Мир «Топ-5 рек, которые повернули вспять» (21.12, «Минута знаний!»). Пять мест в начале координат, видно одно — q.pl:
// 5 Сент-Джон (пороги и прилив) · 4 Миссисипи (ураган) · 3 Тонлесап (озеро) · 2 Чикаго (канал) · 1 Амазонка (Анды).
// Река всегда течёт вдоль x, камера — почти вдоль реки. Рельеф из двух половин: задняя (z<0) и передняя (z>0); q.cut=1 прячет
// переднюю — виден разрез по середине реки (z=0). Направление: q.d = +1 течёт к +x (к камере), −1 — обратно; стрелки на воде
// разворачиваются волной и меняют цвет, полосы течения перетекают одна в другую (без накопления фазы — кадры независимы).
// q: ti прилив · su нагон, hur ураган · lk озеро полное · dg канал прорыт, pol стоки · up Анды, tl уклон (0 на запад … 1 на восток) · ar стрелки
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 2;
export const SKYFOLLOW = true;
const cl = (x) => Math.min(1, Math.max(0, x));
const n2 = (x, z, f, s = 0) => vnoise(x * f + 90 + s, 3.3, z * f + 90 + s * 2);
const farHill = (x, z, a = 14) => a * sm((Math.abs(z) - 62) / 60) * (0.45 + 0.9 * n2(x, z, 0.03)) + a * sm((-x - 95) / 45) * (0.4 + 0.8 * n2(x, z, 0.04));
// берег: |z| меньше w — дно bed, дальше подъём к top на ширине k
const bank = (z, w, k, bed, top) => lerp(bed, top, sm((Math.abs(z) - w) / k));

// ── формы пяти мест: S(x,z,st) — рельеф, H(x,st) — уровень воды
const F = {
  5: {
    S: (x, z) => { const w = 8.5 + 2.2 * Math.sin(x * 0.12) - 2.2 * Math.exp(-(((x - 2) / 9) ** 2)) + 75 * sm((x - 34) / 40), sill = Math.exp(-(((x - 2) / 7) ** 2));
      const top = 6.5 + 4 * (n2(x, z, 0.07) - 0.4) + farHill(x, z, 12); return bank(z, w, 4.5, -7 + 4.4 * sill + 1.2 * (n2(x, z, 0.3) - 0.5), top); },
    H: (x, st) => lerp(0.3 * st.ti, lerp(-3.4, 3.4, st.ti), sm((x + 5) / 13)),
  },
  4: {
    S: (x, z) => { const w = 12 + 2 * Math.sin(x * 0.06) + 80 * sm((x - 52) / 40), a = Math.abs(z), lev = 2.6 * Math.exp(-(((a - w - 7) / 3) ** 2));
      return bank(z, w, 4, -5, 1.2 + 0.5 * n2(x, z, 0.1)) + lev * (1 - sm((x - 42) / 12)) - 6 * sm((x - 66) / 20) + farHill(x, z, 7); },
    H: (x, st) => lerp(0.2, -0.9, sm((x + 60) / 120)) + 2.7 * sm(st.su * 1.5) * sm((x - lerp(75, -90, sm(st.su))) / 26),
  },
  3: {
    S: (x, z) => { const r2 = ((x + 46) / 46) ** 2 + (z / 44) ** 2, lake = -4.2 + 6 * r2 + 0.7 * (n2(x, z, 0.09) - 0.5);
      const land = 2.6 + 0.8 * n2(x, z, 0.08), mek = -6 + 60 * Math.max(0, Math.abs(x - 48) - 13) * 0.02;
      const ch = bank(z, 5.5 + 1.2 * Math.sin(x * 0.15), 5, -5.2, land);
      return Math.min(land, x < 14 ? Math.min(lake, x > -46 ? ch : 99) : Math.min(ch, mek)) + farHill(x, z, 10); },
    H: (x, st) => lerp(lerp(-3.05, 1.35, st.lk), lerp(-3.8, 2.0, sm(st.lk * 2)), sm((x + 20) / 50)),
  },
  2: {
    S: (x, z, st) => { const lake = 90 * sm((x - 20) / 16), xf = lerp(-24, -140, st.dg), w = 8 + lake, dug = sm((x - xf) / 5);
      const bed = x > -24 ? lerp(-3, -5.4, st.dg * (1 - sm((x - 12) / 14))) : lerp(3, -6.6, dug), k = 1.6 + 5 * sm((x - 20) / 16);
      return bank(z, w, k, bed - 3 * sm((x - 24) / 30), 2.4) + farHill(x, z, 4); },
    H: (x, st) => lerp(0.9 * (1 - sm((x + 30) / 50)), -2.6 * (1 - sm((x + 70) / 95)), st.dg),
  },
  1: {
    S: (x, z, st) => { const a = Math.abs(z), h = LV(x, st), w = 8 + 2.4 * Math.sin(x * 0.08 + 1) + 1.5 * Math.sin(x * 0.21);
      const land = h + 2.2 + 1.8 * (n2(x, z, 0.06) - 0.4) + farHill(x, z, 6) * (1 - 0.6 * st.tl);
      // озеро Пебас на западе (до Анд)
      const r2 = ((x + 50) / 24) ** 2 + (z / 34) ** 2, bas = lerp(-3, 60, cl(r2 - 0.8)) + h, fill = st.fill;
      let y = lerp(h - 3, land, sm((a - w) / 4)); y = Math.min(y, lerp(bas, 60, fill)); y = Math.min(y, land);
      // Анды: гребень поперёк, пики по шуму
      const rg = Math.exp(-(((x + 74 + 6 * Math.sin(z * 0.06)) / 17) ** 2)), pk = 0.45 + 0.95 * n2(x, z, 0.075, 7) + 0.35 * n2(x, z, 0.19, 3);
      const mt = st.up * 25 * rg * pk; y = Math.max(y, lerp(y, h + mt, sm(mt / 3)));
      // Атлантика на востоке
      return lerp(y, Math.min(y, -9), st.tl * sm((x - 46 - 5 * Math.sin(z * 0.1)) / 10)); },
    H: (x, st) => LV(x, st),
  },
};
// уклон Амазонки: до — высоко у +x, после — высоко у −x; к океану — ровно
const LV = (x, st) => { const s = lerp(1, -1, st.tl), u = Math.max(-46, Math.min(48, x)); return s * u * 0.085 + (st.tl > 0 ? 0 : 0); };

const hOf = (pl, x, st, z = 0) => F[pl].H(x, st);
export const T = {
  tide: [14, 3.4, -5], sill: [2, 0.8, -3], river5: [-22, 0.4, -2], light: [1, 15.5, -15],
  steam: [-2, 6, -4], hur: [60, 32, -18], levee: [4, 3.6, -20], sea4: [44, 2, 0],
  mek: [46, 2.2, -6], lake3: [-40, 1.5, -8], stilt: [-19, 3.6, -20], ch3: [6, 1, -1],
  city: [-6, 16, -20], riv2: [0, 0, -1],  crib: [40, 5, -10], canal: [-46, -2.4, 0], bed2: [-38, -6.4, 0.1], sew: [16, 0.4, 0], lake2: [42, 0.4, 2],
  andes: [-74, 17, -34], pebas: [-48, -3.6, -8], atl: [56, -3.6, -6], sed: [-34, -0.5, 0.2], am: [10, -0.6, 0], east: [44, 5, -12], sed0: [-30, -5.4, 0.2],
};
export const CAMS = {
  // Амазонка
  a0: {pos: [46, 17, 6], look: [-6, 5.5, -3], fov: 42}, a1: {pos: [43, 18.5, 7.5], look: [-10, 4.5, -3], fov: 42},
  aw: {pos: [54, 24, 13], look: [-10, 5, -5], fov: 42}, awb: {pos: [46, 21, 11], look: [-16, 5, -5], fov: 42},
  w0: {pos: [-6, 16, 9], look: [-52, 1, -8], fov: 42}, w1: {pos: [0, 18, 11], look: [-54, 2, -8], fov: 42},
  c0: {pos: [8, 13, 23], look: [-38, 6.5, -10], fov: 42}, c1: {pos: [18, 13, 25], look: [-30, 6, -10], fov: 42}, c2: {pos: [30, 13, 24], look: [-18, 4, -9], fov: 42},
  o0: {pos: [72, 20, 14], look: [14, 2, -5], fov: 42},
  // Сент-Джон
  j0: {pos: [38, 12, 6], look: [0, 2.5, -4], fov: 42}, j1: {pos: [36, 12, 6], look: [0, 3, -4], fov: 42}, j2: {pos: [32, 11, 6], look: [-2, 3, -4.3], fov: 42}, j3: {pos: [28, 12, 7], look: [-8, 2.5, -4], fov: 42},
  // Миссисипи
  m0: {pos: [38, 13, 7], look: [-6, 5, -5], fov: 42}, m1: {pos: [30, 12, 9], look: [-10, 4, -5], fov: 42}, m2: {pos: [24, 15, 11], look: [-18, 1, -4], fov: 42}, ms: {pos: [-42, 13, 8], look: [16, 10, -7], fov: 42}, ms2: {pos: [-36, 12, 8], look: [18, 10, -7], fov: 42},
  // Тонлесап
  t0: {pos: [56, 21, 11], look: [4, 0, -4], fov: 42}, t1: {pos: [40, 20, 11], look: [-8, 0, -4], fov: 42}, t2: {pos: [10, 22, 8], look: [-34, 0, -13], fov: 42}, t3: {pos: [6, 17, 7], look: [-34, 1, -16], fov: 42},
  // Чикаго
  g0: {pos: [54, 18, 10], look: [4, 6, -8], fov: 42}, g1: {pos: [80, 27, 14], look: [22, 0, -5], fov: 42}, g2: {pos: [2, 12, 20], look: [-40, 4.6, -8], fov: 42}, g3: {pos: [-6, 11, 19], look: [-46, 4, -8], fov: 42}, g4: {pos: [46, 22, 12], look: [-6, 5, -8], fov: 42}, g5: {pos: [52, 20, 11], look: [2, 6, -8], fov: 42},
  j0b: {pos: [37, 12, 6], look: [0, 2.7, -4], fov: 42},
  t1b: {pos: [36, 20, 10], look: [-12, 0, -5], fov: 42},
  a0b: {pos: [49, 18, 7.5], look: [-5, 5.3, -3], fov: 42},
  g4b: {pos: [49, 21, 11.5], look: [-2, 5.5, -8], fov: 42},
  c0b: {pos: [10, 13, 23.5], look: [-36, 6.4, -10], fov: 42},
  awc: {pos: [30, 19, 9.5], look: [-28, 2.6, -6], fov: 42},
  cover: {pos: [46, 17, 6], look: [-6, 5.5, -3], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {roofA: '#c8553d', roofB: '#4f8a72', roofC: '#d98a3a', stilt: '#7a5a40', steelD: '#4a5058', hull: '#f4efe4', wheel: '#c0392b', stack: '#30333a', storm: '#6d7885', stormL: '#98a4ae',
    tw1: '#d8c4a4', tw2: '#a9b7c4', tw3: '#c98f6c', foam: '#f4fafc', palm: '#5f9a4e', sail: '#fff4e2', canopy: '#4f9a55', canopy2: '#7dba58', canopy3: '#3f8560', crib: '#b5654a'});
  const {add, box, cyl, blob, tree, fir, cloud, M} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -80; c.right = 80; c.top = 80; c.bottom = -80; c.near = 1; c.far = 600; c.updateProjectionMatrix();
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12; }
  if (scene.fog) { scene.fog.near = 90; scene.fog.far = 330; }
  const PL = {}; for (const k of [1, 2, 3, 4, 5]) { PL[k] = new THREE.Group(); scene.add(PL[k]); }
  const C = (h) => new THREE.Color(h), tc = C('#fff');
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide});

  // ── рельеф: сетка на половину, перестраивается при смене параметров
  const NX = 170, NZ = 58;
  const xs = [], zs = []; for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1; xs.push(52 * u + 96 * Math.pow(u, 5)); } for (let j = 0; j <= NZ; j++) { const v = j / NZ; zs.push(34 * v + 110 * Math.pow(v, 3)); }
  const layersCol = [C('#7a5a48'), C('#d9a05f'), C('#c07f58'), C('#a98d86'), C('#7f86a3')];
  const land = (pl, colf, bounds) => {
    const S = F[pl].S, halves = [-1, 1].map((sg) => {
      const P = new Float32Array((NX + 1) * (NZ + 1) * 3), Cc = new Float32Array(P.length), I = [], XZ = [];
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { let x = xs[i], z = zs[j]; if (j && i && j < NZ && i < NX) { x += (hash3(i, j, 1) - 0.5) * (xs[i + 1] - xs[i]) * 0.5; z += (hash3(i, j, 2) - 0.5) * (zs[j + 1] - zs[j]) * 0.5; } XZ.push([x, z * sg]); }
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; if (sg < 0) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setIndex(I);
      const m = new THREE.Mesh(g, VM); m.receiveShadow = true; m.castShadow = true; m.frustumCulled = false; PL[pl].add(m); return {g, P, Cc, XZ, m};
    });
    // срез по z=0: слои
    const strips = layersCol.map((c) => { const g = new THREE.BufferGeometry(), P = new Float32Array((NX + 1) * 6), N = new Float32Array((NX + 1) * 6), I = []; for (let i = 0; i <= NX; i++) { N[i * 6 + 2] = N[i * 6 + 5] = 1; if (i < NX) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: c, roughness: 1, side: THREE.DoubleSide})); m.frustumCulled = false; m.receiveShadow = true; PL[pl].add(m); return {g, P, m}; });
    let last = '';
    return (st, key, cut) => {
      halves[1].m.visible = !cut; strips.forEach((s) => (s.m.visible = cut));
      if (key === last) return false; last = key;
      for (const h of halves) { h.XZ.forEach(([x, z], i) => { const y = S(x, z, st); h.P[i * 3] = x; h.P[i * 3 + 1] = y; h.P[i * 3 + 2] = z; colf(tc, x, y, z, st); h.Cc[i * 3] = tc.r; h.Cc[i * 3 + 1] = tc.g; h.Cc[i * 3 + 2] = tc.b; });
        h.g.attributes.position.needsUpdate = true; h.g.attributes.color.needsUpdate = true; h.g.computeVertexNormals(); }
      xs.forEach((x, i) => { const s0 = S(x, 0, st), b = [s0, ...bounds(x, s0, st), Math.min(-13 + 1.2 * Math.sin(x * 0.11), s0 - 9), -46]; for (let k = 1; k < b.length; k++) b[k] = Math.min(b[k], b[k - 1]);
        strips.forEach((s, k) => s.P.set([x, b[k], 0, x, b[k + 1], 0], i * 6)); });
      strips.forEach((s) => (s.g.attributes.position.needsUpdate = true));
      return true;
    };
  };

  // ── вода: поверхность H(x) (рельеф сам прячет лишнее), стенка на срезе, две бегущие текстуры течения
  const stTex = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const g = cv.getContext('2d'); g.clearRect(0, 0, 512, 512); const r = rnd(71); g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x = r() * 512, y = 14 + r() * 484, l = 50 + r() * 110; g.strokeStyle = `rgba(255,255,255,${0.35 + 0.4 * r()})`; g.lineWidth = 5 + r() * 6; for (const o of [-512, 0, 512]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + l / 2, y + 6, x + o + l, y); g.stroke(); } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; });
  const WZ = 26;
  const water = (pl, colf, o = {}) => {
    const w0 = o.zmax ?? 100, wz = []; for (let j = 0; j <= WZ; j++) { const v = j / WZ * 2 - 1; wz.push(Math.sign(v) * (22 * Math.abs(v) + (w0 - 22) * Math.pow(Math.abs(v), 3))); }
    const n = (NX + 1) * (WZ + 1), P = new Float32Array(n * 3), Cc = new Float32Array(n * 3), I1 = [], I2 = [];
    for (let j = 0; j < WZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; (j < WZ / 2 ? I1 : I2).push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setIndex([...I1, ...I2]);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.55, flatShading: true})); m.frustumCulled = false; m.receiveShadow = true; PL[pl].add(m);
    // полосы — узкая лента по руслу
    const SZ = o.sw ?? 9, flow = [1, -1].map((dir) => { const t = stTex(), G = new THREE.BufferGeometry(), p = new Float32Array((NX + 1) * 6), uv = new Float32Array((NX + 1) * 4), cc = new Float32Array((NX + 1) * 8), I = [];
      xs.forEach((x, i) => { uv.set([x / 26, 0, x / 26, SZ * 2 / 26], i * 4); const a = o.fade ? o.fade(x) : 1; cc.set([1, 1, 1, a, 1, 1, 1, a], i * 8); if (i < NX) { const a2 = i * 2; I.push(a2, a2 + 1, a2 + 2, a2 + 1, a2 + 3, a2 + 2); } });
      G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(cc, 4)); G.setIndex(I);
      const mm = new THREE.Mesh(G, new THREE.MeshBasicMaterial({map: t, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide})); mm.renderOrder = 6; mm.frustumCulled = false; PL[pl].add(mm); return {t, G, p, mm, dir}; });
    const cg = new THREE.BufferGeometry(), cp = new Float32Array((NX + 1) * 6), ccol = new Float32Array((NX + 1) * 6), ci = []; for (let i = 0; i < NX; i++) { const a = i * 2; ci.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.BufferAttribute(ccol, 3)); cg.setIndex(ci);
    const cm = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide})); cm.frustumCulled = false; PL[pl].add(cm);
    let last = '';
    return (st, key0, cut, d, t, spd = 1) => { const key = key0 + cut;
      flow.forEach((f) => { const w = Math.max(0, d * f.dir); f.mm.visible = w > 0.01; f.mm.material.opacity = 0.75 * w; f.t.offset.x = -f.dir * t * 0.22 * spd; });
      cm.visible = cut; g.setDrawRange(0, cut ? I1.length : I1.length + I2.length);
      if (key === last) return; last = key;
      for (let j = 0; j <= WZ; j++) for (let i = 0; i <= NX; i++) { const k = (j * (NX + 1) + i) * 3, x = xs[i], z = wz[j]; P[k] = x; P[k + 1] = F[pl].H(x, st); P[k + 2] = z; colf(tc, x, z, st); const v = 1 + 0.1 * (hash3(i, j, 8) - 0.5); Cc[k] = tc.r * v; Cc[k + 1] = tc.g * v; Cc[k + 2] = tc.b * v; }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
      xs.forEach((x, i) => { const y = F[pl].H(x, st), b = F[pl].S(x, 0, st), tp = Math.max(y, b); flow.forEach((f) => f.p.set([x, y + 0.1, -SZ, x, y + 0.1, cut ? 0 : SZ], i * 6)); cp.set([x, tp, 0.08, x, b, 0.08], i * 6);
        colf(tc, x, 0, st); const u = 0.82, lo = 0.5; ccol.set([tc.r * u, tc.g * u, tc.b * u, tc.r * lo, tc.g * lo, tc.b * lo], i * 6); });
      flow.forEach((f) => (f.G.attributes.position.needsUpdate = true)); cg.attributes.position.needsUpdate = true; cg.attributes.color.needsUpdate = true;
    };
  };

  // ── стрелки на воде
  const arrG = (() => { const s = new THREE.Shape(); [[-3.6, -0.85], [0.7, -0.85], [0.7, -2.1], [3.9, 0], [0.7, 2.1], [0.7, 0.85], [-3.6, 0.85]].forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 0.6, bevelEnabled: false}); g.rotateX(-Math.PI / 2); return g; })();
  const cA = C('#fff6e0'), cB = C('#f0782c');
  const arrows = (pl, list, sc = 1) => { const L = list.map((e) => { const m = new THREE.Mesh(arrG, new THREE.MeshStandardMaterial({color: '#fff', flatShading: true, roughness: 0.9, emissive: '#fff', emissiveIntensity: 0.18})); m.castShadow = true; PL[pl].add(m); return {m, x: e[0], z: e[1]}; });
    return (st, d, ar, t) => { const u = (1 - d) / 2, n = L.length; L.forEach((a, i) => { const o = i / n, v = sm((u * 1.5 - o * 0.5)), s = Math.max(0.001, sm(ar * 1.6 - o * 0.6) * sm((F[pl].H(a.x, st) - F[pl].S(a.x, 0, st) - 0.6) / 1.2)) * sc; a.m.visible = s > 0.01; a.m.scale.setScalar(s);
      a.m.rotation.y = Math.PI * v; a.m.position.set(a.x + 0.5 * Math.sin(t * 2.2 - i * 0.7), F[pl].H(a.x, st) + 0.55 + 0.6 * Math.sin(Math.PI * v), a.z); a.m.material.color.copy(cA).lerp(cB, v); a.m.material.emissive.copy(a.m.material.color); }); }; };

  // ── заготовки
  const own = (pl, fn) => { const n = scene.children.length; fn(); scene.children.slice(n).forEach((o) => PL[pl].add(o)); };
  const o4 = new THREE.Matrix4(), qz = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const inst = (pl, geo, role, n, o = {}) => { const im = new THREE.InstancedMesh(geo, o.material || M(role), n); im.castShadow = o.cast !== false; im.receiveShadow = true; im.frustumCulled = false; (o.parent || PL[pl]).add(im); im.put = (i, x, y, z, sx, sy, sz, a = 0) => im.setMatrixAt(i, o4.compose(v3.set(x, y, z), qz.setFromAxisAngle(UP, a), s3.set(sx, sy, sz))); return im; };
  const st0 = {ti: 0, su: 0, lk: 0, dg: 0, up: 1, tl: 1, fill: 1};
  const palm = (pl, x, z, h, s, parent) => { const y = F[pl].S(x, z, st0), g = new THREE.Group(); g.position.set(x, y - 0.2, z); (parent || PL[pl]).add(g); cyl(0.16, 0.28, h, 'trunk', 0, h / 2, 0, {parent: g, seg: 7});
    for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7 + s, m = add(blob(1.0, 70 + k + s * 9, 0.15, 1.3, 1.7, 0.2, 0.5), 'palm', Math.cos(a) * 1.15, h - 0.2, Math.sin(a) * 1.15, {parent: g}); m.rotation.set(0, -a, -0.35); } return g; };
  const hut = (g, w, h, d, wall, roof) => { box(w, h, d, wall, 0, h / 2, 0, {parent: g, r: 0.05}); const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.4, 0); s.lineTo(d / 2 + 0.4, 0); s.lineTo(0, d * 0.55); s.closePath(); const e = new THREE.ExtrudeGeometry(s, {depth: w + 0.8, bevelEnabled: false}); e.rotateY(Math.PI / 2); add(e, roof, -w / 2 - 0.4, h, 0, {parent: g});
    for (const zz of [-1, 1]) { box(w * 0.2, h * 0.4, 0.1, 'glass', -w * 0.24, h * 0.55, zz * (d / 2 + 0.03), {parent: g, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}}); box(w * 0.18, h * 0.65, 0.1, 'door', w * 0.2, h * 0.33, zz * (d / 2 + 0.03), {parent: g, cast: false}); }
    box(0.1, h * 0.4, d * 0.3, 'glass', w / 2 + 0.03, h * 0.55, 0, {parent: g, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}}); };
  const boatOf = (pl, len, hull, sail) => { const g = new THREE.Group(); PL[pl].add(g); const s = new THREE.Shape(), w = len * 0.16; s.moveTo(-len / 2, -w); s.lineTo(len * 0.2, -w); s.lineTo(len / 2, 0); s.lineTo(len * 0.2, w); s.lineTo(-len / 2, w); s.closePath(); const h = new THREE.ExtrudeGeometry(s, {depth: len * 0.16, bevelEnabled: false}); h.rotateX(-Math.PI / 2); add(h, hull, 0, -len * 0.05, 0, {parent: g});
    if (sail) { cyl(0.09, 0.11, len * 1.15, 'wood', 0.1 * len, len * 0.6, 0, {parent: g, seg: 7}); const t = new THREE.Shape(); t.moveTo(0, 0); t.lineTo(-len * 0.5, 0); t.lineTo(0, len * 0.95); t.closePath(); add(new THREE.ExtrudeGeometry(t, {depth: 0.08, bevelEnabled: false}), 'sail', 0.08 * len, len * 0.2, -0.04, {parent: g}); }
    else box(len * 0.34, len * 0.13, len * 0.22, 'roofC', -len * 0.08, len * 0.18, 0, {parent: g}); return g; };

  const gA = C('#93c160'), gB = C('#b4cf70'), gD = C('#6fa455'), rk = C('#8b8f9e'), rk2 = C('#a6a39f'), sand = C('#e6cf9c'), mudC = C('#a8835c'), sn = C('#f6f8fb'), dirt = C('#8a6a4a');
  const speck = (c, a, b, x, z) => c.copy(a).lerp(b, hash3(Math.round(x * 1.3), Math.round(z * 1.3), 5));

  // ═════ №5 Сент-Джон
  const L5 = land(5, (c, x, y, z) => { if (y < 4.6) speck(c, rk, rk2, x, z); else speck(c, gA, gD, x, z); }, (x, s) => [s - 1, s - 1.4, -12]);
  const W5 = water(5, (c, x, z, st) => c.set('#3f8fae').lerp(tc2('#2f78b4'), sm((x + 2) / 16)), {sw: 8});
  const A5 = arrows(5, [[24, -2.6], [13, -2.6], [2, -2.6], [-10, -2.6], [-22, -2.6]]);
  own(5, () => { const r = rnd(12); for (let i = 0; i < 74; i++) { const x = -70 + r() * 108, z = (r() < 0.72 ? -1 : 1) * (15 + r() * 34); if (Math.hypot(x - 1, z + 15) < 6 || (z > 0 && x > 6)) continue; const y = F[5].S(x, z); if (y < 5) continue; fir(x, y - 0.2, z, 0.9 + r() * 0.9); } });
  { const g = new THREE.Group(), x = 1, z = -15; g.position.set(x, F[5].S(x, z) - 0.4, z); PL[5].add(g); for (let i = 0; i < 4; i++) cyl(1.35 - i * 0.16, 1.5 - i * 0.16, 1.9, i % 2 ? 'red' : 'white', 0, 0.95 + i * 1.9, 0, {parent: g, seg: 12}); cyl(1.3, 1.3, 0.25, 'dark', 0, 7.7, 0, {parent: g, seg: 12}); cyl(0.7, 0.7, 1.1, 'lamp', 0, 8.35, 0, {parent: g, seg: 10, mat: {emissive: 1, ei: 0.9}}); add(new THREE.ConeGeometry(1.1, 0.9, 12), 'red', 0, 9.35, 0, {parent: g}); }
  [[-13, -19, 0.3], [-24, -20, -0.2], [14, -17, 0.1]].forEach(([x, z, a], i) => { const g = new THREE.Group(); g.position.set(x, F[5].S(x, z) - 0.3, z); g.rotation.y = a; PL[5].add(g); hut(g, 4.6, 2.6, 3.6, ['wall', 'white', 'brick'][i], ['roofA', 'roofB', 'roofA'][i]); });
  // камни порогов
  { const r = rnd(8); for (let i = 0; i < 17; i++) { const x = -4 + r() * 12, z = (r() - 0.5) * 17; if (Math.abs(z + 2.6) < 2.6) continue; add(blob(1.0 + r() * 1.1, 30 + i, 0.3, 1.4, 1.2, 0.9, 1.1, 1), i % 2 ? 'rock' : 'stone', x, -0.7 + r() * 0.7, z, {parent: PL[5]}); } }
  const foam5 = []; for (let i = 0; i < 54; i++) foam5.push(add(blob(0.5, 200 + i, 0.25, 1.4, 1.4, 0.45, 1.0, 0), 'foam', 0, 0, 0, {parent: PL[5], cast: false, mat: {emissive: 1, ei: 0.25}}));
  const boat5 = boatOf(5, 5.2, 'red', true);
  // пунктир «уровень реки» на срезе
  // ═════ №4 Миссисипи
  const L4 = land(4, (c, x, y, z) => { if (y < 0.4) speck(c, mudC, sand, x, z); else speck(c, gA, gB, x, z); }, (x, s) => [s - 1, s - 5, s - 11]);
  const W4 = water(4, (c, x, z, st) => c.set('#8f8a62').lerp(tc2('#3c7f9e'), Math.max(sm((x - 40) / 26), 0.85 * sm(st.su * 1.5) * sm((x - lerp(75, -90, sm(st.su))) / 26))), {sw: 11});
  const A4 = arrows(4, [[22, 3.4], [10, 3.4], [-2, 3.4], [-14, 3.4], [-26, 3.4]], 1.1);
  const ship4 = new THREE.Group(); PL[4].add(ship4);
  { const g = ship4, w = 4.2; const s = new THREE.Shape(); s.moveTo(-7, -w / 2); s.lineTo(5, -w / 2); s.lineTo(7.6, 0); s.lineTo(5, w / 2); s.lineTo(-7, w / 2); s.closePath(); const h = new THREE.ExtrudeGeometry(s, {depth: 1.2, bevelEnabled: false}); h.rotateX(-Math.PI / 2); add(h, 'hull', 0, -0.35, 0, {parent: g});
    for (let k = 0; k < 3; k++) { const L = 11 - k * 2.2; box(L, 1.25, w - 0.9 - k * 0.5, 'white', -0.8, 1.55 + k * 1.6, 0, {parent: g, r: 0.04}); box(L + 0.9, 0.22, w - 0.2 - k * 0.5, k === 2 ? 'roofA' : 'wood', -0.8, 2.3 + k * 1.6, 0, {parent: g, r: 0.03});
      for (let i = 0; i < Math.floor(L / 1.4); i++) for (const e of [-1, 1]) box(0.6, 0.65, 0.08, 'glass', -0.8 - L / 2 + 0.9 + i * 1.4, 1.6 + k * 1.6, e * ((w - 0.9 - k * 0.5) / 2 + 0.03), {parent: g, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}}); }
    for (const e of [-1, 1]) { cyl(0.28, 0.28, 4, 'stack', 3.2, 6.2, e * 0.9, {parent: g, seg: 9}); cyl(0.42, 0.3, 0.4, 'stack', 3.2, 8.3, e * 0.9, {parent: g, seg: 9}); } }
  const wheel4 = new THREE.Group(); wheel4.position.set(-8.1, 1.3, 0); ship4.add(wheel4); for (let k = 0; k < 8; k++) { const p = box(0.18, 3.6, 3.4, 'wheel', 0, 0, 0, {parent: wheel4, r: 0.03}); p.rotation.z = k * Math.PI / 8; }
  const bend = []; for (const [x, z, h, s] of [[14, -24, 7, 0.4], [4, -26, 7.6, 1.2], [-9, -23.5, 6.6, 2.1], [-22, -26, 7.4, 0.8], [27, -24, 6.8, 1.7], [-34, -24, 7, 0.1], [-16, 25, 7, 0.9], [-32, 26, 7.2, 2.4]]) bend.push(palm(4, x, z, h, s));
  [[9, -31, 0.2], [-3, -33, -0.1], [-15, -31, 0.15], [-28, -33, 0], [22, -33, 0.1], [-40, -31, 0.2]].forEach(([x, z, a], i) => { const g = new THREE.Group(); g.position.set(x, F[4].S(x, z) - 0.3, z); g.rotation.y = a; PL[4].add(g); hut(g, 6, 3.2 + (i % 2) * 1.4, 4.6, ['wall', 'white', 'tw1'][i % 3], ['roofA', 'roofB', 'roofC'][i % 3]); });
  const hur = new THREE.Group(); hur.position.set(66, 34, -20); PL[4].add(hur); const hurS = new THREE.Group(); hur.add(hurS); hur.rotation.z = 0.5;
  for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 17; i++) { const a = arm * 2.094 + i * 0.24, R = 4.5 + i * 1.55; add(blob(2.6 + i * 0.1, 300 + arm * 20 + i, 0.2, 1.4, 1.3, 0.55, 1.1, 1), i % 3 ? 'storm' : 'stormL', Math.cos(a) * R, 0.5 * Math.sin(i), Math.sin(a) * R, {parent: hurS, cast: false, recv: false}); }
  const wave4 = []; for (let i = 0; i < 20; i++) wave4.push(add(blob(0.8, 400 + i, 0.25, 1.4, 1.0, 0.7, 1.5, 0), 'foam', 0, 0, 0, {parent: PL[4], cast: false, mat: {emissive: 1, ei: 0.25}}));

  // ═════ №3 Тонлесап
  const L3 = land(3, (c, x, y, z) => { if (y < 1.2) speck(c, mudC, C3c('#c2a06c'), x, z); else { const f = Math.floor((x + 200) / 5) + Math.floor((z + 200) / 6); if (y < 4) c.copy(((f % 3) + 3) % 3 === 0 ? gB : ((f % 3) + 3) % 3 === 1 ? gA : C3c('#d3cf73')); else speck(c, gD, gA, x, z); } }, (x, s) => [s - 1, s - 5, s - 11]);
  const W3 = water(3, (c, x, z, st) => c.set('#5aa0a8').lerp(tc2('#b08a58'), sm((x - lerp(18, -70, sm(st.lk))) / 34) * 0.38), {sw: 6});
  const A3 = arrows(3, [[36, -1], [25, -1], [14, -1], [3, -1], [-8, -1], [-20, -4], [-31, -7]], 0.95);
  const boats3 = [[-30, -10, 4, 'wood', 0.4], [-40, -16, 4.4, 'roofB', 1.3], [-36, 4, 4, 'roofA', 2.4], [40, -12, 5, 'wood', 1.2]].map(([x, z, l, c, a]) => { const b = boatOf(3, l, c, false); b.userData = {x, z}; b.rotation.y = a; return b; });
  [[-17, -17, 0.5], [-21, -25, 0.2], [-13, -24, 0.9], [-28, -32, -0.1], [-39, -34, 0], [-50, -34, 0.1], [-20, 17, -0.4]].forEach(([x, z, a], i) => { const y0 = F[3].S(x, z), fl = 3.1, g = new THREE.Group(); g.position.set(x, fl, z); g.rotation.y = a; PL[3].add(g);
    for (const sx of [-1.7, 0, 1.7]) for (const sz of [-1.3, 1.3]) { const h = fl - y0 + 1.5; cyl(0.13, 0.13, h, 'stilt', sx, -h / 2, sz, {parent: g, seg: 6}); } box(4.6, 0.25, 3.6, 'wood', 0, 0.05, 0, {parent: g, r: 0.03}); const hg = new THREE.Group(); hg.position.y = 0.15; g.add(hg); hut(hg, 3.7, 1.9, 2.7, ['wood', 'tw1', 'barrel'][i % 3], ['roofA', 'roofB', 'roofC'][i % 3]); });
  for (const [x, z, h, s] of [[-6, -15, 7, 0.3], [2, -13, 6.4, 1.1], [9, -16, 7.4, 2], [18, -14, 6.6, 0.7], [-8, 14, 6.8, 1.6], [6, 15, 7, 2.6], [20, 15, 6.5, 0.2], [27, -20, 7.6, 1.9], [-4, -25, 7, 0.5], [12, -27, 7.2, 1.3]]) palm(3, x, z, h, s);

  // ═════ №2 Чикаго
  const L2 = land(2, (c, x, y, z, st) => { if (y < 1.6) speck(c, dirt, mudC, x, z); else if (x > 12 && Math.abs(z) < 90) speck(c, sand, C3c('#efe0b8'), x, z); else if (z < 0 && x > -34) speck(c, C3c('#a9a7a2'), C3c('#bdb9b0'), x, z); else speck(c, gA, gB, x, z); }, (x, s) => [s - 1, Math.min(s - 1, 0), -9]);
  const W2 = water(2, (c, x, z, st) => { const lakeC = sm((x - 14) / 14), pl = st.pol * (1 - sm((Math.hypot((x - 16) * 0.75, z) - 22 * st.pol) / 14)); c.set('#4f93a8').lerp(tc2('#3f9ad0'), lakeC); { const v = x < 16 ? Math.max(pl, st.pol) : pl; if (v > 0) { c.lerp(tc2('#66753f'), Math.min(1, v * 1.7)); c.lerp(tc2('#75562e'), 0.92 * cl(v * 1.7 - 0.7)); } } }, {sw: 7});
  const A2 = arrows(2, [[26, -1.6], [14, -1.6], [2, -1.6], [-10, -1.6], [-22, -1.6], [-34, -1.6], [-46, -1.6]], 0.95);
  const winT = (seed, base, dark) => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 64, 128); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { g.fillStyle = hash3(i, j, seed) > 0.72 ? '#ffd98a' : dark; g.fillRect(4 + i * 16, 4 + j * 16, 9, 10); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const tower = (x, z, w, h, d, k) => { const base = ['#d8c4a4', '#9fb2c2', '#c48a68', '#e6ddcc', '#6f8496'][k % 5], dark = ['#6b5f52', '#3f5a72', '#5d3e34', '#7a746a', '#2f4356'][k % 5]; const t = winT(k, base, dark); t.repeat.set(Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(h / 10)));
    const side = new THREE.MeshStandardMaterial({map: t, roughness: 1}), top = new THREE.MeshStandardMaterial({color: base, roughness: 1}); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, side, side]); const y = 2.2; b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; PL[2].add(b); box(w + 0.5, 0.5, d + 0.5, 'stone', x, y + h + 0.25, z, {parent: PL[2], r: 0.04});
    if (k % 3 === 0) { box(w * 0.55, 3, d * 0.55, 'stone', x, y + h + 2, z, {parent: PL[2]}); cyl(0.1, 0.3, 6, 'white', x, y + h + 6.4, z, {parent: PL[2], seg: 6}); } };
  [[10, -15, 6, 14, 6, 0], [2, -15.5, 6.5, 21, 6.5, 1], [-6, -15, 6, 16, 6, 2], [-14, -15.5, 6.5, 26, 6.5, 3], [-22.5, -15, 6.5, 13, 6, 4], [7, -25, 7, 30, 7, 4], [-2, -26, 7, 25, 7, 0], [-11, -26, 7.5, 36, 7.5, 1], [-20, -25, 7, 22, 7, 2], [-29, -26, 7, 15, 7, 3], [3, -38, 8, 38, 8, 3], [-8, -39, 8, 30, 8, 2], [-19, -38, 8, 33, 8, 6], [13, -36, 7, 20, 7, 5]].forEach((e) => tower(...e));
  const front2 = [];
  own(2, () => { [[-34, -13], [-42, -14.5], [-51, -13], [-60, -15], [-70, -13], [-38, 13], [-49, 14], [-61, 13], [-12, 13], [0, 14], [-24, 13.5]].forEach(([x, z], i) => { const o = tree(x, 2.2, z, 2.6 + (i % 3) * 0.5, 1.2, i * 7 + 3); if (z > 0) front2.push(o.g); }); });
  // водозабор в озере: круглый дом на сваях
  { const g = new THREE.Group(); g.position.set(40, 0, -10); PL[2].add(g); cyl(2.6, 2.8, 8, 'stone', 0, -2.6, 0, {parent: g, seg: 14}); cyl(2.1, 2.1, 2.4, 'crib', 0, 2.5, 0, {parent: g, seg: 14}); add(new THREE.ConeGeometry(2.7, 1.5, 14), 'roofB', 0, 4.4, 0, {parent: g}); for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3, b = box(0.7, 1, 0.12, 'glass', Math.sin(a) * 2.12, 2.7, Math.cos(a) * 2.12, {parent: g, cast: false, mat: {emissive: 1, win: 1, ei: 0.8}}); b.rotation.y = a; } }
  const spoil = []; { const r = rnd(21); for (let i = 0; i < 30; i++) { const x = -30 - i * 2.4, m = add(blob(1.5 + r() * 0.7, 500 + i, 0.28, 1.3, 1.3, 0.8, 1.1, 1), i % 2 ? 'clay' : 'stone', x, 2.6, (i % 2 ? -1 : 1) * (11.5 + r() * 2), {parent: PL[2]}); m.userData.x = x; spoil.push(m); } }

  // ═════ №1 Амазонка
  const L1 = land(1, (c, x, y, z, st) => { const h = LV(x, st), up = y - h; if (up > 12 + 4 * n2(x, z, 0.2)) c.copy(sn); else if (up > 6) speck(c, rk, rk2, x, z); else if (up < 0.5) speck(c, sand, mudC, x, z); else speck(c, gD, gA, x, z); },
    (x, s, st) => { const f = st.fill * 6.5 * (1 - sm((x + 60) / 100)) + 0.8; return [s - 0.8, s - 0.8 - f, s - 0.8 - f - 5]; });
  const W1 = water(1, (c, x, z, st) => c.set('#5f9fae').lerp(tc2('#3a86c0'), Math.max(st.tl * sm((x - 44) / 10), (1 - st.fill) * sm((-x - 28) / 12))), {sw: 9});
  const A1 = arrows(1, [[30, -2.6], [18, -2.6], [6, -2.6], [-6, -2.6], [-18, -2.6], [-30, -2.6]], 1.15);
  const trees1 = []; { const r = rnd(44); for (let i = 0; i < 2601; i++) { const u = r() * 2 - 1, x = 62 * u + 20 * u ** 5 - 4, z = (r() < 0.62 ? -1 : 1) * (8 + r() * r() * 62 + r() * 6); trees1.push([x, z, 1.0 + r() * 0.9, r() * 6]); } }
  const canG = [blob(1, 5, 0.25, 1.4, 1.1, 0.9, 1.1, 1), blob(1, 9, 0.25, 1.4, 1.0, 1.05, 1.0, 1), blob(1, 14, 0.28, 1.4, 1.2, 0.8, 1.1, 1)].map((g) => g.translate(0, 0.45, 0));
  const canI = ['canopy', 'canopy2', 'canopy3'].map((rl, k) => inst(1, canG[k], rl, Math.ceil(trees1.length / 3)));
  const setTrees = (st, cut) => { trees1.forEach(([x, z, s, a], i) => { const im = canI[i % 3], j = Math.floor(i / 3), y = F[1].S(x, z, st), h = LV(x, st); const ok = sm((y - h - 1.0) / 0.8) * (1 - sm((y - h - 6) / 4)) * (cut && z > -1 ? 0 : 1), q = Math.max(0.0001, s * ok); im.put(j, x, y - 0.2, z, q, q, q, a); }); canI.forEach((m) => (m.instanceMatrix.needsUpdate = true)); };

  const clouds = [cloud(sky, -190, 44, -62, 6, 61), cloud(sky, -210, 62, -20, 7, 62), cloud(sky, -200, 50, 22, 6, 63), cloud(sky, -180, 74, -48, 6, 64), cloud(sky, 190, 44, -60, 6, 65)];
  let lastT = '';

  const animate = (q) => {
    const t = q.t, pl = Math.round(q.pl ?? 1), d = q.d ?? 1, ar = q.ar ?? 1, cut = (q.cut ?? 0) > 0.5;
    for (const k of [1, 2, 3, 4, 5]) PL[k].visible = k === pl;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    const tl = q.tl ?? 1, up = q.up ?? 1, st = {ti: q.ti ?? 0, su: q.su ?? 0, lk: q.lk ?? 0, dg: q.dg ?? 0, pol: q.pol ?? 0, up, tl, fill: q.fill ?? tl};
    const kk = (...a) => a.map((v) => v.toFixed(4)).join();
    if (pl === 5) { const k = kk(st.ti); L5(st, 'x', cut); W5(st, k, cut, d, t, 1.4); A5(st, d, ar, t);
      foam5.forEach((m, i) => { const o1 = hash3(i, 1, 2), o2 = hash3(i, 3, 4), sg = i % 2 ? 1 : -1, w = Math.max(0, d * sg), ph = (t * 0.55 + o1) % 1, x = 1.5 + sg * lerp(-8, 10, ph), z = (o2 - 0.5) * 14; m.position.set(x, F[5].H(x, st) + 0.12 + 0.35 * Math.sin(ph * Math.PI), z); m.scale.setScalar(Math.max(0.001, w * Math.sin(ph * Math.PI) * (1.5 + 1.3 * o2))); m.visible = w > 0.01; });
      boat5.position.set(12, F[5].H(12, st) + 0.1 + 0.12 * Math.sin(t * 1.6), 4.2); boat5.rotation.set(0.05 * Math.sin(t * 1.3), 2.6, 0.05 * Math.sin(t * 1.7)); }
    if (pl === 4) { const k = kk(st.su); L4(st, 'x', cut); W4(st, k, cut, d, t, 1.2); A4(st, d, ar, t); const h = q.hur ?? 0;
      const x4 = q.shx ?? 0; ship4.position.set(x4, F[4].H(x4, st) + 0.05 + (0.1 + 0.25 * h) * Math.sin(t * 1.5), -4.6); ship4.rotation.set(0.05 * h * Math.sin(t * 1.9), 0, (0.015 + 0.04 * h) * Math.sin(t * 1.4)); wheel4.rotation.z = -t * 2.2;
      hur.visible = h > 0.01; hur.scale.setScalar(Math.max(0.01, lerp(0.45, 1, sm(h)))); hurS.rotation.y = t * 0.55;
      bend.forEach((g, i) => { g.rotation.z = h * (0.3 + 0.07 * Math.sin(t * 5 + i * 1.7)); });
      const xf = lerp(75, -90, sm(st.su)) + 10; wave4.forEach((m, i) => { const z = lerp(-11, 11, (i + 0.5) / 20), x = xf + 1.6 * Math.sin(i * 1.9) + Math.abs(z) * 0.25; m.visible = st.su > 0.03 && st.su < 0.97; m.position.set(x, F[4].H(x, st) + 0.35 + 0.25 * Math.sin(t * 7 + i), z); }); }
    if (pl === 3) { const k = kk(st.lk); L3(st, 'x', cut); W3(st, k, cut, d, t); A3(st, d, ar, t); boats3.forEach((b, i) => b.position.set(b.userData.x, F[3].H(b.userData.x, st) + 0.1 + 0.08 * Math.sin(t * 1.5 + i), b.userData.z)); }
    if (pl === 2) { L2(st, kk(st.dg), cut); W2(st, kk(st.dg, st.pol), cut, d, t); A2(st, d, ar, t); const xf = lerp(-24, -140, st.dg); front2.forEach((g) => (g.visible = !cut)); spoil.forEach((m) => { const s = sm((m.userData.x - xf - 2) / 6); m.visible = s > 0.01 && !(cut && m.position.z > 0); m.scale.setScalar(Math.max(0.01, s)); }); }
    if (pl === 1) { const k = kk(up, tl, st.fill); L1(st, k, cut); W1(st, k, cut, d, t); A1(st, d, ar, t); const k2 = k + cut; if (k2 !== lastT) { lastT = k2; setTrees(st, cut); } }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
// временные цвета без выделения памяти
const _t2 = new THREE.Color(), _t3 = new THREE.Color();
function tc2(h) { return _t2.set(h); }
function C3c(h) { return _t3.set(h).clone(); }
