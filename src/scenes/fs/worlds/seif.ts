// @ts-nocheck
// Мир «Сейф» (24.12, «Минута знаний!», Ф0 «собери сам»): дверь банковского хранилища собирается слоями. 1 ед. ≈ 0,25 м, центр двери (0,0,0), ось — z, к зрителю +z.
// Три декорации в одном начале координат: q.set 0 — банк, 1 — дом кассира, 2 — Хиросима (смена только на cont:false).
// Дверь: F сталь → H закалённая → C медь → B ступенчатый корпус. Вырез-«долька» (q.w 0..1 → 90°) открывает срез: грань x=0 смотрит вправо.
// q: out (дверь выдвинута к зрителю), h/c/b (слой на месте), s (ступеньки), ex (слои разъехались), drill (z кончика сверла), brk, spk, tor, heat, spr,
//    pour, nit, boom, bamp, jolt, open (угол, рад), lock, back, tl, d2, hand, hand1, stop, car, ropen
import * as THREE from 'three';
import {makeKit, hills, house, ground, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1.2;
const OUT = 4.6, PXH = -7.2, PZH = 0.4, FL = -8;
export const T = {
  hole: [0, 2.6, -0.3], hard: [0, 3.2, OUT - 1.05], copper: [0, 3.4, OUT - 1.8], heat: [0.1, 3.85, -0.4], crack: [0, 5.15, 0.2], crackS: [0, 6.35, 0.2], step: [0, 5.95, -0.7],
  window: [1.0, 2.0, 0.1], lock: [-12.6, 1.6, 4.6], dial: [-12.3, 1.4, 7.2], vault2: [5.5, 4.5, 0.3], papers: [2.2, -2.2, -11],
  exF: [2, -3.2, 11.2], exC: [0, 4.6, 4.9], exB: [0, 4.4, 1.6], exT: [0, 1.4, 0.4],
};
export const CAMS = {
  start: {pos: [9, 3.2, 34], look: [0, -0.6, 0], fov: 40}, start2: {pos: [11, 3.4, 30], look: [0, 0.2, 0], fov: 40},
  drill: {pos: [15, 4.6, 17], look: [0.4, 2.1, 0.4], fov: 40}, asm: {pos: [18, 5.2, 23], look: [0.2, 1.6, 1.6], fov: 40},
  hard: {pos: [14, 4.6, 14], look: [0.3, 2.4, 0.2], fov: 40}, torch: {pos: [14, 5.6, 13], look: [0.4, 3.0, 0.2], fov: 40},
  crack: {pos: [13, 7.4, 14], look: [0.2, 4.4, 0.2], fov: 40}, boom: {pos: [17, 6, 30], look: [0.4, 0.2, 2], fov: 40}, step: {pos: [14, 7.6, 15], look: [0.2, 4.4, -0.6], fov: 40},
  homeA: {pos: [10, 4.6, 24], look: [0.6, 3.0, 0], fov: 40}, homeB: {pos: [6, 3.6, 16], look: [0.7, 2.6, 0], fov: 40},
  backA: {pos: [2, 3.4, 33], look: [-11.4, -0.2, 4], fov: 40}, backB: {pos: [-5, 2.6, 21], look: [-12.6, 0.7, 5], fov: 40}, dial: {pos: [-6.6, 2.2, 16.5], look: [-12.5, 1.1, 5.4], fov: 40},
  dial2: {pos: [-8.2, 1.9, 14], look: [-12.4, 1.2, 5.6], fov: 40},
  full: {pos: [8, 3.4, 35], look: [0, -0.4, 0], fov: 40}, full2: {pos: [6, 2.8, 31], look: [0, -0.4, 0], fov: 40},
  ruinA: {pos: [46, 27, 92], look: [-1, 3, -6], fov: 40}, ruinB: {pos: [34, 19, 76], look: [-1, 2.4, -5], fov: 40}, ruinC: {pos: [16, 6, 47], look: [0, 0.2, 0], fov: 40}, ruinD: {pos: [7, 1.8, 24], look: [0.6, -0.8, -3], fov: 40},
  cover: {pos: [14, 5, 30], look: [0, 0.4, 1.5], fov: 40},
  midEnd: {pos: [38.065, 7.6, 23.25], look: [0, 0.6, 5.5], fov: 40},
};
export const ORBITS = {
  // облёт вокруг разъехавшихся слоёв; конец = CAMS.midEnd
  mid: {c: [0, 0.6, 5.5], r: [42, 42], h: [3, 7], a: [8, 65], fov: 40},
};

const arc = (r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([r * Math.cos(a), r * Math.sin(a)]); } return o; };
// сектор без дольки 0..w (рад); ri — внутренний радиус (0 — диск)
const pie = (r, w, th, ri = 0) => {
  const N = 56, sh = new THREE.Shape(), full = w < 0.004;
  const P = arc(r, full ? 0 : w, Math.PI * 2, N);
  if (full) { P.pop(); P.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
    if (ri) { const h = new THREE.Path(), Q = arc(ri, 0, Math.PI * 2, N); Q.pop(); Q.forEach((p, i) => (i ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1]))); h.closePath(); sh.holes.push(h); } }
  else { const Q = ri ? arc(ri, w, Math.PI * 2, N).reverse() : [[0, 0]]; [...P, ...Q].forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath(); }
  return new THREE.ExtrudeGeometry(sh, {depth: th, bevelEnabled: false});
};
// слои: роль, верх z, толщина, радиус без ступенек / со ступеньками
const LAY = [['steelF', 0, 0.7, 5, 6.2], ['hardS', -0.7, 0.7, 5, 5.7], ['copper', -1.4, 0.8, 5, 5.2], ['steelB', -2.2, 1.6, 5, 4.6]];
const GAP = 0.3, RO = 7.6;

function makeDoor(K, root) {
  const {box, cyl, add, M} = K;
  const piv = new THREE.Group(); piv.position.set(PXH, 0, PZH); root.add(piv);
  const D = new THREE.Group(); piv.add(D);
  const ring = new THREE.Group(); root.add(ring);
  const L = LAY.map((l) => { const g = new THREE.Group(); D.add(g); const m = add(new THREE.BufferGeometry(), l[0], 0, 0, l[1] - l[2], {parent: g}); return {g, m}; });
  const R = LAY.map((l, i) => add(new THREE.BufferGeometry(), i % 2 ? 'frame2' : 'frame', 0, 0, l[1] - l[2], {parent: ring}));
  // лицо двери: обод, штурвал, лимб, петли
  const F = L[0].g;
  const rim = add(new THREE.TorusGeometry(1, 0.045, 6, 48), 'brass', 0, 0, 0.02, {parent: F});
  const wheel = new THREE.Group(); wheel.position.set(-1.9, -2.0, 0.75); F.add(wheel);
  add(new THREE.TorusGeometry(1.45, 0.16, 8, 28), 'brass', 0, 0, 0, {parent: wheel}); cyl(0.42, 0.5, 0.9, 'brass', 0, 0, -0.25, {parent: wheel, rot: [Math.PI / 2, 0, 0], seg: 12});
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; const b = box(3.9 / 2, 0.2, 0.2, 'brass', Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0, {parent: wheel}); b.rotation.z = a; }
  const dialF = new THREE.Group(); dialF.position.set(-2.3, 1.7, 0.2); F.add(dialF);
  cyl(0.85, 0.95, 0.4, 'dark', 0, 0, 0, {parent: dialF, rot: [Math.PI / 2, 0, 0], seg: 20}); cyl(0.42, 0.5, 0.5, 'brass', 0, 0, 0.35, {parent: dialF, rot: [Math.PI / 2, 0, 0], seg: 14});
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; const b = box(0.07, 0.2, 0.06, 'white', Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0.23, {parent: dialF, r: 0.01}); b.rotation.z = a - Math.PI / 2; }
  for (const s of [-1, 1]) box(3.6, 1.0, 0.7, 'frame2', -5.2, s * 3.1, 0.4, {parent: F, r: 0.1});
  for (const s of [-1, 1]) for (const x of [-6.2, -5.0, -4.0]) cyl(0.16, 0.16, 0.2, 'brass', x, s * 3.1, 0.82, {parent: F, rot: [Math.PI / 2, 0, 0], seg: 8});
  cyl(0.55, 0.55, 9.4, 'frame2', -7.7, 0, 0.95, {parent: ring, seg: 12}); for (const y of [-4.9, 4.9]) cyl(0.75, 0.75, 0.5, 'brass', -7.7, y, 0.95, {parent: ring, seg: 12});
  // заклёпки рамы
  const riv = []; for (let i = 0; i < 24; i++) { const a = (i + 0.5) * Math.PI / 12; if (Math.abs(Math.cos(a)) > 0.8 && Math.cos(a) < 0) continue; const m = cyl(0.2, 0.2, 0.22, 'brass', Math.cos(a) * 7.05, Math.sin(a) * 7.05, 0.34, {parent: ring, rot: [Math.PI / 2, 0, 0], seg: 8}); riv.push([a, m]); }
  // изнанка: ригели, кольцо, коробка часового замка
  const back = new THREE.Group(); L[3].g.add(back);
  const rods = []; for (let i = 0; i < 12; i++) { const a = (i + 0.5) * Math.PI / 6, g = new THREE.Group(); g.rotation.z = a; g.position.z = -4.2; back.add(g); rods.push(cyl(0.26, 0.26, 2.0, 'chrome', 3.3, 0, 0, {parent: g, rot: [0, 0, Math.PI / 2], seg: 10})); box(0.5, 0.9, 0.75, 'brass', 3.6, 0, 0, {parent: g, r: 0.06}); }
  add(new THREE.TorusGeometry(2.55, 0.17, 8, 36), 'brass', 0, 0, -4.2, {parent: back});
  cyl(0.55, 0.7, 0.6, 'brass', 0, -1.35, -4.1, {parent: back, rot: [-Math.PI / 2, 0, 0], seg: 12});
  const tl = new THREE.Group(); back.add(tl);
  box(6.3, 2.5, 0.6, 'dark', 0, 1.1, -4.75, {parent: tl, r: 0.12}); for (const y of [-0.22, 2.42]) box(6.5, 0.16, 0.75, 'brass', 0, y, -4.78, {parent: tl}); for (const x of [-3.2, 3.2]) box(0.16, 2.7, 0.75, 'brass', x, 1.1, -4.78, {parent: tl});
  const okM = new THREE.MeshStandardMaterial({color: '#d9b45a', emissive: new THREE.Color('#000'), roughness: 0.8});
  const dials = [0, -2.05, 2.05].map((x, i) => { const g = new THREE.Group(); g.position.set(x, 1.1, -5.12); tl.add(g);
    const rm = okM.clone(); const r = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.1, 8, 28), rm); g.add(r);
    cyl(0.88, 0.88, 0.16, 'white', 0, 0, 0, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 28, mat: {emissive: 1, ei: 0.3}});
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; const b = box(k % 3 ? 0.05 : 0.09, k % 3 ? 0.12 : 0.2, 0.05, 'dark', Math.cos(a) * 0.72, Math.sin(a) * 0.72, -0.1, {parent: g, r: 0.01}); b.rotation.z = a - Math.PI / 2; }
    const hh = (len, w, z) => { const h = new THREE.Group(); g.add(h); box(w, len, 0.05, 'red', 0, len / 2 - 0.08, z, {parent: h, r: 0.01}); return h; };
    return {g, rm, m: hh(0.68, 0.08, -0.17), hr: hh(0.46, 0.11, -0.24)}; });
  let kD = '', kR = '';
  const set = (o) => {
    const w = (o.w ?? 0) * Math.PI / 2, s = o.s ?? 0, k = w.toFixed(4) + '_' + s.toFixed(4);
    if (k !== kD) { kD = k; LAY.forEach((l, i) => { const r = lerp(l[3], l[4], s); L[i].m.geometry.dispose(); L[i].m.geometry = pie(r, w, l[2]); R[i].geometry.dispose(); R[i].geometry = pie(RO, w, l[2] + (i ? 0 : 0.25), r + GAP); });
      rim.scale.set(lerp(5, 6.2, s) - 0.35, lerp(5, 6.2, s) - 0.35, 1); rim.geometry.dispose(); rim.geometry = new THREE.TorusGeometry(1, 0.03, 6, 56, Math.PI * 2 - w); rim.rotation.z = w;
      riv.forEach(([a, m]) => { m.visible = a > w + 0.03; }); }
    const pr = [1, o.h ?? 1, o.c ?? 1, o.b ?? 1], ex = o.ex ?? 0;
    L.forEach((l, i) => { l.g.visible = pr[i] > 0.002; l.g.position.set(0, (1 - pr[i]) * 19, ex * (3 - i) * 2.2); });
    const j = o.jolt ?? 0;
    piv.rotation.y = -(o.open ?? 0); D.position.set(-PXH + j * 1.2, -j * 1.7, -PZH + (o.out ?? 0) * OUT + j * 8.5); D.rotation.set(j * 0.26, j * 0.22, -j * 0.1);
    back.visible = (o.back ?? 0) > 0.01; tl.visible = (o.tl ?? 1) > 0.002; tl.position.y = (1 - (o.tl ?? 1)) * 14;
    rods.forEach((r) => { r.position.x = 3.3 + 1.0 * (o.lock ?? 0); });
    const hd = (o.hand ?? 0) * Math.PI * 2, h1 = (o.hand1 ?? o.hand ?? 0) * Math.PI * 2;
    dials.forEach((d, i) => { const a = i ? hd : h1; d.m.rotation.z = a; d.hr.rotation.z = a / 12 + 1.2; const v = i ? (o.d2 ?? 1) : 1; d.g.visible = v > 0.01; d.g.scale.setScalar(Math.max(0.01, v)); });
    const st = o.stop ?? 0; dials[0].rm.color.set('#d9b45a').lerp(new THREE.Color('#e0362a'), st); dials[0].rm.emissive.set('#e0362a').multiplyScalar(st * 0.8);
    const gn = (o.okk ?? 0); for (const i of [1, 2]) { dials[i].rm.color.set('#d9b45a').lerp(new THREE.Color('#43b85c'), gn); dials[i].rm.emissive.set('#2fae4c').multiplyScalar(gn * 0.7); }
    wheel.rotation.z = (o.spin ?? 0) * Math.PI * 2;
  };
  return {D, piv, ring, L, set};
}
// стена с круглым проёмом
const wallGeo = (x0, x1, y0, y1, th) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); const h = new THREE.Path(), P = arc(RO - 0.06, 0, Math.PI * 2, 56); P.pop(); P.forEach((p, i) => (i ? h.lineTo(...p) : h.moveTo(...p))); h.closePath(); s.holes.push(h); return new THREE.ExtrudeGeometry(s, {depth: th, bevelEnabled: false}); };
function interior(K, root, papers) {
  const {box, add} = K, E = {mat: {emissive: 1, ei: papers ? 0.45 : 0.32}, parent: root};
  add(new THREE.BoxGeometry(17, 15.4, 11.6), 'vaultIn', 0, 0, -9.7, {parent: root, mat: {side: THREE.BackSide, emissive: 1, ei: 0.4}, cast: false, recv: false});
  const r = rnd(7);
  for (const y of [-5.2, -1.6, 2.0, 5.2]) { box(16, 0.28, 3, 'shelf', 0, y, -13.4, E);
    for (let i = 0; i < 11; i++) { const x = -7.2 + i * 1.44;
      if (papers) { const h = 1.0 + r() * 1.2; if (r() < 0.6) for (let k = 0; k < 3; k++) box(0.36, h, 1.6, ['paperA', 'paperB', 'paperC'][Math.floor(r() * 3)], x - 0.42 + k * 0.42, y + 0.16 + h / 2, -12.9, E); else for (let k = 0; k < 3; k++) box(1.15, 0.26, 1.5, 'paperA', x, y + 0.29 + k * 0.29, -12.9, E); }
      else { const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) box(0.52, 0.42, 1.5, 'gold', x - 0.3 + j * 0.6, y + 0.36 + k * 0.45, -12.7, E); } } }
}

export function build(scene, sky) {
  const PAL2 = {steelF: '#aebccb', steelB: '#8d9db0', hardS: '#4d5c78', copper: '#d9824a', frame: '#7d8ba0', frame2: '#66748a', brass: '#d9b45a', chrome: '#e6ecf2', gold: '#f2c04a', vaultIn: '#7c6a58', shelf: '#5f6b7c',
    wallS: '#ead9bb', wallD: '#d3bd97', tileA: '#efe4cf', tileB: '#b98f6c', paperA: '#f7efdc', paperB: '#b9553f', paperC: '#4f7d78', fire: '#ff9a3c', fireY: '#ffd860', hot: '#ff6a2c', hotY: '#ffb347', hotW: '#fff0b8', nitro: '#d8df3c', gunB: '#d8573f', green: '#3f8f6a'};
  const bank = new THREE.Group(), home = new THREE.Group(), ruin = new THREE.Group(); scene.add(bank, home, ruin);
  const K = makeKit(bank, PAL2), {box, cyl, add, blob, tube} = K;
  // ── банк: стена, пилястры, карниз, пол плиткой, стойка, столбики
  add(wallGeo(-46, 46, FL, 19, 3.8), 'wallS', 0, 0, -3.8);
  for (const x of [-34, -22.5, 11.5, 22.5, 34]) { box(2.6, 25, 1.0, 'wallD', x, 4.6, 0.5, {r: 0.08}); box(3.4, 1.6, 1.5, 'wallD', x, FL + 0.8, 0.75, {r: 0.1}); }
  box(92, 0.9, 0.5, 'wallD', 0, 10.6, 0.25, {r: 0.08}); box(92, 1.4, 1.2, 'wallD', 0, 17.4, 0.6, {r: 0.1});
  interior(K, bank, false);
  { const ti = [[], []]; for (let i = 0; i < 24; i++) for (let j = 0; j < 13; j++) ti[(i + j) % 2].push([-46 + i * 4, 2 + j * 4]);
    const g = new THREE.BoxGeometry(3.94, 1, 3.94), m4 = new THREE.Matrix4();
    ti.forEach((a, k) => { const m = new THREE.InstancedMesh(g, K.M(k ? 'tileB' : 'tileA'), a.length); a.forEach((p, i) => m.setMatrixAt(i, m4.makeTranslation(p[0], FL - 0.5, p[1]))); m.receiveShadow = true; m.frustumCulled = false; bank.add(m); });
    box(110, 1, 70, 'wallD', 0, FL - 0.9, 26, {cast: false}); }
  box(9, 5, 3.4, 'woodDark', 27, FL + 2.5, 5, {r: 0.1}); box(9.8, 0.4, 4.2, 'wood', 27, FL + 5.2, 5, {r: 0.08});
  cyl(0.6, 0.8, 0.25, 'brass', 25.1, FL + 5.5, 5, {seg: 12}); cyl(0.1, 0.1, 1.5, 'brass', 25.1, FL + 6.3, 5, {seg: 6}); cyl(0.45, 1.1, 0.8, 'green', 25.1, FL + 7.2, 5, {seg: 14});
  for (const [x, z] of [[9.6, 5], [9.6, 12]]) { cyl(0.6, 0.75, 0.3, 'brass', x, FL + 0.15, z, {seg: 12}); cyl(0.14, 0.14, 3.6, 'brass', x, FL + 2, z, {seg: 8}); add(new THREE.SphereGeometry(0.3, 10, 8), 'brass', x, FL + 3.9, z); }
  tube([[9.6, FL + 3.5, 5], [9.6, FL + 2.6, 8.5], [9.6, FL + 3.5, 12]], 0.16, 'jarB', {n: 20});
  const door = makeDoor(K, bank);
  // ── отметины на срезе двери (плоскость x = 0+): дыра от сверла, пятна жара, медь
  const marks = new THREE.Group(); door.L[0].g.add(marks);
  const strip = (role, x, parent, o = {}) => add(new THREE.BoxGeometry(0.04, 1, 1), role, x, 0, 0, Object.assign({parent, cast: false}, o));
  const hole = strip('dark', 0.03, marks);
  const half = (r, role, x) => { const s = new THREE.Shape(); s.absarc(0, 0, r, -Math.PI / 2, Math.PI / 2, false); s.closePath(); const g = new THREE.ShapeGeometry(s, 20); g.rotateY(Math.PI / 2); return add(g, role, x, 3.85, 0, {parent: marks, cast: false, recv: false, mat: {emissive: 1, ei: 1.1, side: THREE.DoubleSide}}); };
  // ShapeGeometry(+x) после поворота смотрит в −z: полукруг уходит от лица вглубь
  const heatR = [half(1.35, 'hot', 0.05), half(0.95, 'hotY', 0.09), half(0.55, 'hotW', 0.13)];
  const scorch = half(0.9, 'dark', 0.03); scorch.material = K.M('dark', {side: THREE.DoubleSide});
  const cop = ['hot', 'hotY', 'hotW'].map((r, i) => strip(r, 0.03 + i * 0.03, door.L[2].g, {recv: false, mat: {emissive: 1, ei: 0.9}}));
  // ── дрель
  const dr = new THREE.Group(); bank.add(dr); dr.position.set(0.34, 2.6, 0); const RZ = {rot: [Math.PI / 2, 0, 0]};
  const bit = new THREE.Group(); dr.add(bit); const tip = new THREE.Group(); bit.add(tip);
  add(new THREE.ConeGeometry(0.3, 0.6, 8), 'chrome', 0, 0, 0.3, {parent: tip, rot: [-Math.PI / 2, 0, 0]}); cyl(0.28, 0.28, 0.8, 'chrome', 0, 0, 1.0, {parent: tip, seg: 8, ...RZ});
  cyl(0.28, 0.28, 2.4, 'chrome', 0, 0, 2.6, {parent: bit, seg: 8, ...RZ});
  for (let i = 0; i < 9; i++) { const g = i < 3 ? tip : bit; const m = add(new THREE.TorusGeometry(0.3, 0.075, 5, 12), 'casing', 0, 0, 0.7 + i * 0.36, {parent: g}); m.rotation.set(0.5, 0, i * 0.8); }
  cyl(0.55, 0.42, 1.0, 'dark', 0, 0, 4.2, {parent: dr, seg: 12, ...RZ}); cyl(1.05, 0.8, 0.9, 'casing', 0, 0, 5.1, {parent: dr, seg: 14, ...RZ}); cyl(1.05, 1.05, 3.0, 'gunB', 0, 0, 7.0, {parent: dr, seg: 14, ...RZ}); cyl(0.7, 1.05, 0.6, 'dark', 0, 0, 8.8, {parent: dr, seg: 14, ...RZ});
  box(0.9, 3.0, 1.2, 'dark', 0, -2.0, 7.6, {parent: dr, r: 0.2, rot: [0.2, 0, 0]}); box(0.3, 0.6, 0.4, 'jarA', 0, -1.2, 6.7, {parent: dr, r: 0.05});
  const sparks = []; for (let i = 0; i < 12; i++) sparks.push(add(new THREE.TetrahedronGeometry(0.17), 'fireY', 0, 0, 0, {cast: false, recv: false, mat: {emissive: 1, ei: 1.6}}));
  // ── резак
  const tc = new THREE.Group(); bank.add(tc);
  cyl(0.2, 0.3, 0.9, 'copper', 0, 0, 1.9, {parent: tc, seg: 10, rot: [-Math.PI / 2, 0, 0]}); cyl(0.24, 0.24, 3.6, 'brass', 0, 0, 4.1, {parent: tc, seg: 10, ...RZ}); cyl(0.42, 0.42, 2.4, 'dark', 0, 0, 7.0, {parent: tc, seg: 10, ...RZ});
  tube([[0, 0.15, 8.1], [1.2, -0.6, 10.5], [4.5, -5, 12], [9, -11, 12.5]], 0.17, 'jarB', {parent: tc}); tube([[0, -0.15, 8.1], [0.7, -1.2, 10.3], [3.6, -5.8, 11.6], [8, -11.4, 12]], 0.17, 'pipe', {parent: tc});
  const flame = add(new THREE.ConeGeometry(0.26, 1.5, 10), 'cold', 0, 0, 0.75, {parent: tc, rot: [-Math.PI / 2, 0, 0], cast: false, recv: false, mat: {emissive: 1, ei: 1.1}}), flame2 = add(new THREE.ConeGeometry(0.13, 0.95, 8), 'hotW', 0.1, 0.05, 1.0, {parent: tc, rot: [-Math.PI / 2, 0, 0], cast: false, recv: false, mat: {emissive: 1, ei: 1.5}});
  const drips = []; for (let i = 0; i < 6; i++) drips.push(add(blob(0.24, 30 + i, 0.15, 1.4, 0.8, 1.35, 0.8), i % 2 ? 'hotY' : 'hot', 0, 0, 0, {cast: false, recv: false, mat: {emissive: 1, ei: 1.2}}));
  // ── нитроглицерин: склянка, струйка, лоток, жидкость в щели
  const fl = new THREE.Group(); bank.add(fl); cyl(0.75, 0.75, 1.5, 'nitro', 0, 0, 0, {parent: fl, seg: 14}); cyl(0.3, 0.75, 0.7, 'ice', 0, 1.1, 0, {parent: fl, seg: 14}); cyl(0.3, 0.3, 0.5, 'ice', 0, 1.65, 0, {parent: fl, seg: 12});
  const stream = cyl(0.09, 0.09, 1, 'nitro', 0, 0, 0, {seg: 6, cast: false}), cup = box(0.8, 0.22, 0.8, 'white', 0, 0, 0, {r: 0.05, cast: false}), liq = add(new THREE.BoxGeometry(0.34, 0.27, 1), 'nitro', -0.08, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.35}});
  // ── взрыв в щели
  const fires = [], smk = [], spike = new THREE.ConeGeometry(0.62, 1, 5); spike.translate(0, 0.5, 0); const smM = new THREE.MeshStandardMaterial({color: '#cfc6ba', roughness: 1, flatShading: true, transparent: true, opacity: 0, depthWrite: false});
  for (let i = 0; i < 15; i++) { const a = Math.PI / 2 + (i / 14) * Math.PI * 1.5; for (const y of [0, 1]) { // языки вспышки: острые гранёные конусы из щели наружу и к зрителю
      const aa = a + (y ? 0.08 : 0), m = add(spike, y ? 'fireY' : 'fire', 0, 0, 0, {cast: false, recv: false, mat: {emissive: 1, ei: y ? 1.3 : 1.0}});
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(aa) * 0.75, Math.sin(aa) * 0.75, 0.66).normalize()); fires.push([aa, m, (y ? 2.3 : 4.2) * (0.7 + 0.6 * hash3(i, y, 5)), y]); } const s = add(blob(1.0, 110 + i, 0.25, 1.5), 'smoke', 0, 0, 0, {cast: false, recv: false, material: smM}); s.renderOrder = 5; s.userData.noLine = true; smk.push([a, s]); }

  // ── дом кассира (ночь)
  const K1 = makeKit(home, {grass: '#7fae58'});
  K1.cyl(150, 150, 1, 'grass', 0, -0.5, 0, {seg: 40, cast: false}); hills(K1, 'hillMid', -70, -130, (x, z) => 3 + 9 * vnoise(x * 0.04, 1, z * 0.04), 6);
  house(K1, 0, -6, 0, {}); for (const [x, z, s] of [[-7.5, -5, 1.5], [-10.5, -9, 1.9], [7.5, -9, 1.7], [11, -14, 2.0], [-5.2, -12, 1.8], [4, -14, 1.6]]) K1.fir(x, 0, z, s);
  for (const [x, z, w] of [[-20, -26, 'wall'], [16, -30, 'brick'], [-4, -34, 'wall']]) house(K1, x, z - 6, z, {wall: w});
  K1.box(60, 0.06, 4.2, 'asphalt', 0, 0.05, 6.2, {cast: false}); for (let i = -6; i < 7; i++) K1.box(1.6, 0.05, 0.16, 'white', i * 4.4, 0.12, 6.2, {cast: false, r: 0.01});
  K1.box(1.3, 0.08, 3.6, 'stone', -1.25, 0.06, 2.2, {cast: false}); K1.cyl(0.08, 0.1, 4.4, 'dark', 4.6, 2.2, 3.2, {seg: 8}); K1.add(new THREE.SphereGeometry(0.34, 12, 8), 'glass', 4.6, 4.5, 3.2, {mat: {emissive: 1, ei: 1.8}, cast: false});
  const smokeH = K1.smoke(1.35, 6.0, -4.2, 6, 0.8);
  const car = new THREE.Group(); home.add(car); K1.box(4.2, 0.85, 1.8, 'dark', 0, 0.85, 0, {parent: car, r: 0.18}); K1.box(2.3, 0.75, 1.6, 'glassDark', 0.25, 1.6, 0, {parent: car, r: 0.22}); K1.box(1.9, 0.1, 1.5, 'dark', 0.25, 2.0, 0, {parent: car});
  for (const x of [-1.3, 1.3]) for (const z of [-0.85, 0.85]) K1.cyl(0.42, 0.42, 0.3, 'tyre', x, 0.45, z, {parent: car, rot: [Math.PI / 2, 0, 0], seg: 14});
  for (const z of [-0.6, 0.6]) K1.box(0.12, 0.26, 0.36, 'glass', -2.12, 0.95, z, {parent: car, mat: {emissive: 1, ei: 2}, cast: false});

  // ── Хиросима: выгоревший банк, уцелевшее хранилище
  const K2 = makeKit(ruin, Object.assign({}, PAL2, {steelF: '#8f8478', steelB: '#77736e', frame: '#6f675f', frame2: '#5c554f', brass: '#9c8256', chrome: '#a9a49c', conc: '#cfc6b6', concB: '#685d53', char: '#463d37', dirt: '#a39484', hillR: '#9aa39c', vaultIn: '#b08a5c'}));
  const SR = (x, z) => FL + 0.9 * (vnoise(x * 0.12 + 3, 0, z * 0.12) - 0.5) * sm((Math.hypot(x, z) - 14) / 16);
  { const m = ground(K2, (x, z) => SR(x, z + 120), 'dirt', -130, 130, -250, 2.6); m.position.z = 120; }
  hills(K2, 'hillR', -110, -170, (x, z) => FL + 6 + 20 * vnoise(x * 0.025 + 5, 0, z * 0.03), 6);
  K2.add(wallGeo(-9.6, 9.6, FL, 9.2, 3.8), 'conc', 0, 0, -3.8); K2.box(19.2, 1.4, 16.4, 'conc', 0, 9.95, -8.2, {r: 0.1}); for (const s of [-1, 1]) K2.box(1.0, 17.2, 12.2, 'conc', s * 8.8, 0.6, -10, {r: 0.05}); K2.box(18.5, 17.1, 0.8, 'conc', 0, 0.55, -16.3, {r: 0.05});
  interior(K2, ruin, true); const d2 = makeDoor(K2, ruin);
  // остов здания: простенки с проёмами разной высоты, перемычки
  const pier = (x, z, h, w = 2.2, dd = 1.6) => K2.box(w, h, dd, 'concB', x, FL + h / 2 - 0.3, z, {r: 0.06});
  for (const [x, h] of [[-30, 17], [-24.5, 21], [15, 20], [20.5, 14], [26, 18]]) pier(x, 7, h); K2.box(7.6, 1.5, 1.5, 'concB', -27.2, 5.2, 7, {r: 0.06}); K2.box(7.6, 1.5, 1.5, 'concB', 17.8, 3.8, 7, {r: 0.06}); K2.box(7.4, 1.5, 1.5, 'concB', 23.2, 3.8, 7, {r: 0.06});
  for (const [z, h] of [[0, 19], [-7, 23], [-14, 16], [-21, 20]]) { pier(-30, z, h, 1.6, 2.2); pier(26, z, h - 4, 1.6, 2.2); } for (const [x, h] of [[-24, 22], [-17, 25], [-10, 23], [-3, 26], [4, 22], [11, 24], [18, 17]]) pier(x, -24, h); K2.box(44, 1.5, 1.5, 'concB', -4, 9.4, -24, {r: 0.06}); K2.box(1.5, 1.5, 22, 'concB', -30, 5.2, -3.5, {r: 0.06});
  { const r = rnd(12); for (let i = 0; i < 130; i++) { const a = r() * 6.283, d = 17 + r() * 46, x = Math.cos(a) * d, z = Math.sin(a) * d - 4; if (Math.abs(x) < 14 && z > -4 && z < 26 || x < -4 && x > -22 && z > -2 && z < 15) continue; const s = 0.5 + r() * 1.3; K2.add(blob(s, 200 + i, 0.35, 1.8, 1.3, 0.65, 1), i % 3 ? 'concB' : 'char', x, SR(x, z) + s * 0.2, z); }
    for (let i = 0; i < 34; i++) { const x = -95 + r() * 190, z = -42 - r() * 60, h = 2 + r() * r() * 12; K2.box(3 + r() * 4, h, 3 + r() * 3, i % 2 ? 'concB' : 'char', x, FL + h / 2 - 0.4, z, {r: 0.1}); } }
  K2.tree(34, FL, 16, 5, 1.6, 5, {bare: true}); K2.tree(-38, FL, -8, 6, 1.8, 9, {bare: true});
  const c2 = makeKit(sky, {}); const cl = [[-70, 62, -190, 9], [50, 74, -210, 11], [-10, 90, -220, 8]].map((c, i) => c2.cloud(sky, c[0], c[1], c[2], c[3], 40 + i));

  const wins = [...K.wins, ...K1.wins, ...K2.wins], lamps = [];
  const animate = (q) => {
    const t = q.t, S = Math.round(q.set ?? 0); bank.visible = S === 0; home.visible = S === 1; ruin.visible = S === 2;
    cl.forEach((c, i) => { c.position.x = [-70, 50, -10][i] + t * 0.25; });
    if (S === 1) { smokeH(t); car.position.set(q.car ?? 6, 0, 6.2); return; }
    if (S === 2) { d2.set({w: 0, s: 1, open: q.ropen ?? 0, out: q.rout ?? 0, lock: 0, back: 1, hand: t * 0.02, spin: q.spin ?? 0}); return; }
    door.set({w: q.w ?? 0, s: q.s ?? 0, h: q.h ?? 0, c: q.c ?? 0, b: q.b ?? 0, ex: q.ex, jolt: q.jolt, open: q.open, out: q.out, back: q.back, tl: q.tl, d2: q.d2, lock: q.lock, hand: q.hand, hand1: q.hand1, stop: q.stop, okk: q.okk, spin: q.spin});
    const sec = (q.w ?? 0) > 0.985; marks.visible = sec; cop.forEach((m) => { m.visible = sec && (q.spr ?? 0) > 0.01; });
    // сверло
    const z = q.drill ?? 40, brk = q.brk ?? 0, on = z < 24; dr.visible = on; const buzz = on && z < 0.2 && brk < 0.05 ? 0.025 * Math.sin(t * 60) : 0;
    dr.position.set(0.34 + buzz, 2.6 + buzz, z); bit.rotation.z = -t * 9;
    tip.position.set(brk * 1.6, -7 * brk * brk + 1.2 * brk, brk * 2.4); tip.rotation.set(brk * 3.4, brk * 1.2, 0); tip.visible = brk < 0.98;
    const hd = Math.min(0.7, q.hole ?? 0); hole.visible = hd > 0.01; hole.scale.set(1, 0.66, Math.max(0.01, hd)); hole.position.set(0.03, 2.6, -hd / 2);
    const sp = q.spk ?? 0, dz = -Math.min(0.7, hd); sparks.forEach((m, i) => { const u = (t * 1.7 + i / 12) % 1, a = i * 2.4; m.visible = sp > 0.05 && u < 0.85; m.position.set(0.5 + (0.6 + 1.6 * Math.abs(Math.cos(a))) * u, 2.6 + Math.sin(a) * 1.7 * u - 2.2 * u * u, dz + 0.2 + 2.2 * u); m.scale.setScalar(sp * (1 - u * 0.7)); m.rotation.set(i, t * 3 + i, 0); });
    // резак и жар
    const tr = q.tor ?? 0; tc.visible = tr > 0.01; tc.position.set(0.5 + (1 - tr) * 3, 3.85 + (1 - tr) * 3, 0.1 + (1 - tr) * 16); const fk = tr > 0.97 ? 1 + 0.07 * Math.sin(t * 21) : 0.001; flame.visible = flame2.visible = tr > 0.97; flame.scale.set(1, fk, 1); flame2.scale.set(1, fk, 1);
    const ht = q.heat ?? 0; heatR.forEach((m) => { m.visible = ht > 0.02; m.scale.set(1, Math.max(0.01, ht), Math.max(0.01, ht)); }); const bn = q.burn ?? 0; scorch.visible = bn > 0.02; scorch.scale.set(1, Math.max(0.01, bn), Math.max(0.01, bn));
    const spr = q.spr ?? 0; cop.forEach((m, i) => { const l = spr * [4.6, 3.0, 1.4][i], y1 = Math.min(4.96, 3.85 + l / 2), y0 = Math.max(0.05, 3.85 - l); m.scale.set(1, Math.max(0.01, y1 - y0), 0.72 - i * 0.14); m.position.set(0.03 + i * 0.03, (y0 + y1) / 2, -1.8); });
    const dp = q.drip ?? 0; drips.forEach((m, i) => { const u = (t * 0.75 + i / 6) % 1; m.visible = dp > 0.05; m.position.set(0.15 + 0.3 * Math.sin(i * 2.2), 3.3 - 11 * u * u, 0.35 + 0.35 * u); m.scale.setScalar(dp * Math.min(1, u * 6) * (1 - 0.3 * u)); });
    // нитроглицерин
    const rF = lerp(5, 6.2, q.s ?? 0) + GAP / 2, po = q.pour ?? 0, ni = q.nit ?? 0; fl.visible = po > 0.02; cup.visible = po > 0.02 || ni > 0.02; cup.position.set(-0.1, rF - 0.3, 0.66); const tl = sm((po - 0.5) * 2);
    fl.position.set(-0.1 - 1.9 - (1 - Math.min(1, po * 2)) * 4, rF + 2.0 + (1 - Math.min(1, po * 2)) * 5, 0.7); fl.rotation.z = -1.95 * tl; stream.visible = tl > 0.95; stream.scale.y = 1.35; stream.position.set(-0.2, rF + 0.62, 0.7);
    const LL = ni * ((q.s ?? 0) > 0.5 ? 0.9 : 1.7 + 0.25); liq.visible = ni > 0.01; liq.scale.z = Math.max(0.01, LL); liq.position.set(-0.08, rF, 0.27 - LL / 2);
    // взрыв
    const bo = q.boom ?? 0, am = q.bamp ?? 1; fires.forEach(([a, m, len, y]) => { const u = Math.min(1, bo / 0.6), e = sm(u / 0.22) * (1 - sm((u - 0.35) / 0.65)); m.visible = bo > 0.005 && u < 0.995; m.scale.set(Math.max(0.01, e * am * (y ? 0.7 : 1.15)), Math.max(0.01, e * am * len * 1.25), Math.max(0.01, e * am * (y ? 0.7 : 1.15))); m.position.set(Math.cos(a) * rF, Math.sin(a) * rF, (y ? 0.45 : 0.3) + (q.jolt ?? 0) * 1.5); });
    smM.opacity = 0.55 * sm(bo / 0.25) * (1 - sm((bo - 0.55) / 0.45)); smk.forEach(([a, m], i) => { m.visible = bo > 0.05 && bo < 0.995; m.scale.setScalar(am * (0.5 + 1.7 * sm(bo))); const r = rF + bo * 2.6 * am; m.position.set(Math.cos(a) * r, Math.sin(a) * r + bo * 1.2, 0.8 + bo * 4.6 * am); });
  };
  return {animate, wins, lamps};
}
