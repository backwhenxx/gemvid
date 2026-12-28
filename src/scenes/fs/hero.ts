// @ts-nocheck
// Детали главного предмета для «Сплава 2»: металл, стекло, срез, болты, пружины, потоки. Природа вокруг — по-прежнему из kit.ts.
import * as THREE from 'three';
import {photoTexture} from './photo';

export const CUT = '#c8372b', CUT2 = '#e0962a', CUT3 = '#3f7fa6'; // фирменные цвета среза: главный, второй, третий — одинаковы во всех роликах
const V2 = (p) => p.map((a) => new THREE.Vector2(...a));

// мелкая фактура, чтобы поверхность не была «пластмассовой»: cast — литьё, brush — шлифовка, conc — бетон, wood — доска
const tex = {};
function grain(kind) {
  if (tex[kind]) return tex[kind];
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n); let s = 7;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const rows = Array.from({length: n}, r);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = kind === 'brush' ? 150 + 70 * (rows[y] - 0.5) + 16 * (r() - 0.5) : kind === 'wood' ? 150 + 40 * Math.sin(y * 0.32 + 1.6 * Math.sin(x * 0.02) + 3 * rows[y >> 3]) + 20 * (r() - 0.5) : 150 + (kind === 'conc' ? 90 : 50) * (r() - 0.5); const i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(3, 3); return (tex[kind] = t);
}
export const pbr = (color, metalness, roughness, o = {}) => {
  const {bump, bk, phys, ...r} = o; const m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({color, metalness, roughness, ...r});
  if (bump) { m.bumpMap = grain(bump); m.bumpScale = bk ?? 0.35; if (bump === 'wood' || bump === 'conc') m.map = grain(bump); } return m;
};
export const MATS = () => ({
  steel: pbr('#cfd6dc', 0.94, 0.22, {bump: 'brush', bk: 0.12}), chrome: pbr('#e8eef3', 1, 0.09), alu: pbr('#b9c2ca', 0.78, 0.4, {bump: 'cast', bk: 0.25}), iron: pbr('#3f464d', 0.7, 0.45, {bump: 'cast', bk: 0.4}),
  brass: pbr('#d9a441', 0.9, 0.25), copper: pbr('#c4703f', 0.9, 0.28), rubber: pbr('#1b1e21', 0, 0.78), black: pbr('#22272b', 0.35, 0.5), ceramic: pbr('#f4f1ea', 0, 0.22, {phys: 1, clearcoat: 0.6}),
  concrete: pbr('#f2ece0', 0, 0.92, {bump: 'conc', bk: 0.8}), wood: pbr('#e2b07c', 0, 0.68, {bump: 'wood', bk: 2.2}), woodDark: pbr('#a87a58', 0, 0.7, {bump: 'wood', bk: 0.8}),
  red: pbr('#c23b2c', 0.25, 0.32, {phys: 1, clearcoat: 0.8, clearcoatRoughness: 0.15}), yellow: pbr('#f0a51c', 0.25, 0.34, {phys: 1, clearcoat: 0.7, clearcoatRoughness: 0.18}), blue: pbr('#2f6fb0', 0.25, 0.34, {phys: 1, clearcoat: 0.7, clearcoatRoughness: 0.18}), green: pbr('#3f7d55', 0.25, 0.36, {phys: 1, clearcoat: 0.7, clearcoatRoughness: 0.18}), white: pbr('#f3efe6', 0.05, 0.4),
  cut: pbr(CUT, 0.05, 0.5, {side: 2}), cut2: pbr(CUT2, 0.05, 0.5, {side: 2}), cut3: pbr(CUT3, 0.05, 0.5, {side: 2}),
  glass: pbr('#dff0f6', 0.1, 0.05, {transparent: true, opacity: 0.13, depthWrite: false, side: 2}), amber: pbr('#d97a06', 0.05, 0.2, {emissive: '#6a2e00', emissiveIntensity: 0.5}), oil: pbr('#d8921c', 0.1, 0.12, {emissive: '#5a3000', emissiveIntensity: 0.5}),
});

export function makeHero(scene) {
  const M = MATS();
  const add = (g, m, p = scene, x = 0, y = 0, z = 0, o = {}) => { const e = new THREE.Mesh(g, typeof m === 'string' ? M[m] : m); e.position.set(x, y, z); if (o.rot) e.rotation.set(...o.rot); e.castShadow = o.cast !== false && !e.material.transparent; e.receiveShadow = o.recv !== false; if (e.material.transparent) e.userData.noLine = true; p.add(e); return e; };
  const grp = (p = scene, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  // точёная деталь: профиль [радиус, высота]; рёбра остаются острыми (каждый участок — отдельная поверхность)
  const turned = (pts0, m, p, x, y, z, o0 = {}) => { const {rot, ...o} = o0, pts = pts0[0][1] > pts0[pts0.length - 1][1] ? [...pts0].reverse() : pts0, v = V2(pts), g = grp(p, x, y, z); for (let i = 0; i < v.length - 1; i++) add(new THREE.LatheGeometry([v[i], v[i + 1]], o.seg ?? 64, o.a0 ?? 0, o.len ?? Math.PI * 2), m, g, 0, 0, 0, o); if (rot) g.rotation.set(...rot); return g; };
  // тело вращения с вырезанной долькой. Возвращает {body, plug}: plug — сама долька, её можно выдвинуть (открыть разрез на глазах)
  // a0..a1 — углы выреза (0 = на камеру +z, π/2 = вправо +x)
  const qcut = (pts, m, cm, p, o = {}) => {
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI / 2, v = V2([...pts, pts[0]]), G = grp(p), body = grp(G), plug = grp(G);
    const mm = (typeof m === 'string' ? M[m] : m).clone(); mm.side = 2;
    const wall = (g, s, l) => { for (let i = 0; i < v.length - 1; i++) add(new THREE.LatheGeometry([v[i], v[i + 1]], Math.max(8, Math.round((o.seg ?? 80) * l / 6.283)), s, l), mm, g); };
    wall(body, a1, Math.PI * 2 - (a1 - a0)); if (o.plug !== false) wall(plug, a0, a1 - a0);
    const s = new THREE.ShapeGeometry(new THREE.Shape(V2(pts)));
    const cap = (g, a, off) => { const c = add(s, cm, g, Math.sin(off.a) * off.d, 0, Math.cos(off.a) * off.d); c.rotation.y = a - Math.PI / 2; };
    const mid = (a0 + a1) / 2; cap(body, a0, {a: mid, d: 0.004}); cap(body, a1, {a: mid, d: 0.004});
    if (o.plug !== false) { cap(plug, a0, {a: mid, d: 0.012}); cap(plug, a1, {a: mid, d: 0.012}); }
    return {G, body, plug};
  };
  // плоская деталь с фаской по кромке (фаска ловит блик — от этого «дорого»)
  const plate = (pts, depth, m, p, x, y, z, o = {}) => { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(V2(pts)), b = o.b ?? 0.04; return add(new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 32}), m, p, x, y, z, o); };
  const bbox = (w, h, d, m, p, x, y, z, o = {}) => { const b = Math.min(o.b ?? 0.05, w / 3, h / 3, d / 3); const e = plate([[-w / 2 + b, -h / 2 + b], [w / 2 - b, -h / 2 + b], [w / 2 - b, h / 2 - b], [-w / 2 + b, h / 2 - b]], d - 2 * b, m, p, x, y, z, {...o, b}); e.geometry.translate(0, 0, -(d - 2 * b) / 2); return e; };
  const rod = (r, l, m, p, x, y, z, ax = 'y', o = {}) => { const e = add(new THREE.CylinderGeometry(r, o.r2 ?? r, l, o.seg ?? 32), m, p, x, y, z, o); if (ax === 'z') e.rotation.x = Math.PI / 2; if (ax === 'x') e.rotation.z = Math.PI / 2; return e; };
  const ring = (r, w, m, p, x, y, z, ax = 'y', o = {}) => { const e = add(new THREE.TorusGeometry(r, w, o.ts ?? 14, o.seg ?? 64, o.arc ?? 6.2832), m, p, x, y, z, o); if (ax === 'y') e.rotation.x = Math.PI / 2; if (ax === 'x') e.rotation.y = Math.PI / 2; return e; };
  const hose = (pts, r, m, p, o = {}) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a))), o.n ?? 60, r, o.rs ?? 18), m, p, 0, 0, 0, o);
  class Helix extends THREE.Curve { constructor(n, r, h) { super(); Object.assign(this, {n, r, h}); } getPoint(t, o = new THREE.Vector3()) { const a = t * this.n * 6.2832; return o.set(Math.cos(a) * this.r, t * this.h, Math.sin(a) * this.r); } }
  const spring = (n, r, h, w, m, p, x, y, z) => add(new THREE.TubeGeometry(new Helix(n, r, h), n * 28, w, 8), m, p, x, y, z);
  // болты одним вызовом: список [x, y, z, поворот?]
  const bolts = (list, r, m, p, ax = 'y') => { const g = new THREE.CylinderGeometry(r, r, r * 0.9, 6), i = new THREE.InstancedMesh(g, typeof m === 'string' ? M[m] : m, list.length), d = new THREE.Object3D(); list.forEach((a, k) => { d.position.set(a[0], a[1], a[2]); d.rotation.set(ax === 'z' ? Math.PI / 2 : 0, a[3] ?? 0, ax === 'x' ? Math.PI / 2 : 0); d.updateMatrix(); i.setMatrixAt(k, d.matrix); }); i.castShadow = i.receiveShadow = true; p.add(i); return i; };
  // бусины, бегущие по пути (тепло, вода, ток, воздух). set(t, k): t — сдвиг 0..∞, k — видимость 0..1
  const flow = (pts, n, r, color, p, o = {}) => {
    const c = new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a)), false, 'catmullrom', o.tension ?? 0.3); c.arcLengthDivisions = 120;
    const m = new THREE.MeshBasicMaterial({color, transparent: true, opacity: o.op ?? 1, depthWrite: false}); if (o.hot) m.color.multiplyScalar(o.hot);
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 8), m, n), d = new THREE.Object3D(), v = new THREE.Vector3(); im.frustumCulled = false; im.userData.noLine = true; p.add(im);
    return (t, k = 1) => { im.visible = k > 0.01; if (!im.visible) return; for (let i = 0; i < n; i++) { const u = (((t + i / n) % 1) + 1) % 1; c.getPointAt(u, v); const e = Math.min(1, u * 8, (1 - u) * 8) * k; if (o.j) { const w = o.j * Math.min(1, u * 2.5); v.x += w * Math.sin(i * 2.4 + 1); v.y += w * 0.5 * Math.sin(i * 4.1); v.z += w * Math.cos(i * 3.3); } d.position.copy(v); if (o.stretch) { c.getTangentAt(u, v); d.lookAt(d.position.clone().add(v)); d.scale.set(e, e, e * o.stretch); } else d.scale.setScalar(Math.max(1e-4, e)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; };
  };
  // вода: тёмная в глубину, светлая вскользь, с бликом солнца; волна считается от q.t (без случайностей)
  const water = (w, d, p, x, y, z, o = {}) => {
    const u = {uT: {value: 0}}, m = pbr(o.color ?? '#2c7f9e', 0.05, 0.16, {transparent: !!o.op, opacity: o.op ?? 1});
    m.onBeforeCompile = (s) => { s.uniforms.uT = u.uT; const A = o.a ?? 0.05, F = o.f ?? 1.1;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uT;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 wq = vWp.xz*${F.toFixed(2)}; vec2 wg = vec2(0.); for (int i=0;i<5;i++){ float a = float(i)*2.4+.5, f = 1.+float(i)*.7; vec2 dd = vec2(cos(a), sin(a)); wg += dd*cos(dot(wq, dd)*f + uT*(1.1+.3*float(i)))*${A.toFixed(3)}*f; }
        float fw = 1./(1.+length(fwidth(wq))*3.); normal = normalize(normal + (viewMatrix*vec4(-wg.x, 0., -wg.y, 0.)).xyz*fw);`); };
    const e = add(new THREE.PlaneGeometry(w, d), m, p, x, y, z, {rot: [-Math.PI / 2, 0, 0], cast: false}); e.userData.setT = (t) => (u.uT.value = t); return e;
  };
  // пар и дым: мягкие полупрозрачные клубы (не шары!). set(t, k)
  let pt; const vapor = (p, x, y, z, o = {}) => { if (!pt) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 26 : 0, X = 64 + Math.cos(a) * r, Y = 64 + Math.sin(a) * r, q = g.createRadialGradient(X, Y, 0, X, Y, 36); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } pt = new THREE.CanvasTexture(c); }
    const n = o.n ?? 9, s = o.s ?? 1, L = Array.from({length: n}, () => { const e = new THREE.Sprite(new THREE.SpriteMaterial({map: pt, color: o.color ?? '#ffffff', transparent: true, depthWrite: false})); e.userData.noLine = true; p.add(e); return e; });
    return (t, k = 1) => L.forEach((e, i) => { const u = (((t * (o.v ?? 0.25) + i / n) % 1) + 1) % 1; e.visible = k > 0.01; e.position.set(x + s * (0.5 * u * u * (o.dx ?? 1) + 0.16 * Math.sin(i * 2.1 + t)), y + u * 2.6 * s, z + 0.1 * s * Math.cos(i * 3)); e.scale.setScalar(s * (0.5 + 1.5 * u)); e.material.rotation = i + u * 0.8; e.material.opacity = k * (o.op ?? 0.55) * Math.min(1, u * 6) * (1 - u); }); };
  // пламя: мягкие светящиеся клубы внутри объёма. set(t, k, y0, h, r)
  const fire = (p, n = 26) => { const L = []; for (let i = 0; i < n; i++) { const e = add(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({color: '#ffa640', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false}), p, 0, 0, 0, {cast: false, recv: false}); const a = i * 2.4, r = Math.sqrt((i + 0.5) / n); L.push([e, Math.cos(a) * r, Math.sin(a) * r, 0.5 + ((i * 7) % 11) / 14, r]); }
    const l = new THREE.PointLight('#ff7a22', 0, 9, 1.6); p.add(l);
    return (t, k, y0, h, R) => { L.forEach(([e, x, z, q, r], i) => { e.visible = k > 0.01; if (!e.visible) return; const w = R * (0.2 + 0.4 * q) * (0.4 + 0.6 * k) * (0.92 + 0.08 * Math.sin(t * 9 + i * 1.7)), j = R * 0.72; e.position.set(x * j, y0 + h * (0.15 + 0.7 * q * (0.6 + 0.4 * r)), z * j); e.scale.set(w, Math.max(0.05, Math.min(w * 1.2, h * 0.55)), w); e.material.opacity = 0.22 * k; e.material.color.setHSL(0.055 + 0.07 * (1 - r), 1, 0.56); }); l.position.set(R * 0.3, y0 + h * 0.6, R * 0.3); l.intensity = 26 * k; }; };
  // открыть разрез: долька сначала отходит от предмета, потом плавно уезжает вбок ЗА край кадра (не на зрителя и не исчезая на виду — Денис 28.12).
  // k 0..1 — ход; side: 1 вправо, -1 влево; far — насколько далеко увезти (подбирать, чтобы в конце хода была за краем)
  const slide = (plugs, k, o = {}) => { const a = Math.min(1, k / 0.35), b = Math.max(0, (k - 0.2) / 0.8), e = (x) => x * x * (3 - 2 * x), s = o.side ?? 1, g0 = o.gap ?? 1.6;
    plugs.forEach((g) => { g.visible = k < 0.999; g.position.set(s * (g0 * e(a) + (o.far ?? 10) * e(b)), (o.lift ?? 0.5) * e(a), g0 * e(a) * 0.9 - (o.back ?? 3) * e(b)); }); };
  // настоящее фото: frame 'wood' (рамка с паспарту на стену) | 'card' (карточка с белым полем) | 'none'. w — ширина снимка, центр группы = центр снимка, смотрит на +z
  const photo = (name, p, x, y, z, o = {}) => { const g = grp(p, x, y, z), t = photoTexture(name, o), w = o.w ?? 4, h = w / t.userData.ar, k = w / 4;
    const pm = new THREE.MeshStandardMaterial({map: t, color: '#8f8f8f', roughness: 0.85, metalness: 0, envMapIntensity: 0.4, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: o.glow ?? 0.34}); const f = o.frame ?? 'wood';
    const im = add(new THREE.PlaneGeometry(w, h), pm, g, 0, 0, 0.09 * k, {cast: false}); im.userData.photo = true;
    if (f === 'card') bbox(w + 0.34 * k, h + 0.34 * k, 0.05 * k, new THREE.MeshStandardMaterial({color: '#f3ecdc', roughness: 0.9}), g, 0, 0, 0.03 * k);
    if (f === 'wood') { bbox(w + 0.7 * k, h + 0.7 * k, 0.06 * k, new THREE.MeshStandardMaterial({color: '#efe6d2', roughness: 0.95}), g, 0, 0, 0.02 * k); const b = 0.24 * k, W = w + 0.7 * k, H2 = h + 0.7 * k, d = 0.26 * k;
      bbox(W + b * 2, b, d, 'woodDark', g, 0, H2 / 2 + b / 2, d / 2 - 0.02); bbox(W + b * 2, b, d, 'woodDark', g, 0, -H2 / 2 - b / 2, d / 2 - 0.02); bbox(b, H2, d, 'woodDark', g, -W / 2 - b / 2, 0, d / 2 - 0.02); bbox(b, H2, d, 'woodDark', g, W / 2 + b / 2, 0, d / 2 - 0.02); }
    g.userData = {w, h}; if (o.rot) g.rotation.set(...o.rot); return g; };
  return {M, photo, slide, add, grp, turned, qcut, plate, bbox, rod, ring, hose, spring, bolts, flow, water, fire, vapor};
}
