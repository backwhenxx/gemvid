// @ts-nocheck
// Мир «Щит» (25.12, «Разберём!», Ф6): проходческий щит под Парк-авеню. 1 ед. = 1 м, улица y=0, ось тоннеля y=CY, срез z=0 (перед ним земли нет).
// Ось x — вдоль авеню: справа забой, слева вокзал → река → Квинс. Машина стоит головой к +x, торец головы в x=q.hx.
// q: loc 0 город+разрез, 1 макро дисков, 2 двор с деньгами · hx, spin (об/с × t), gap (пустая камера перед головой), chips, grip, push, bk (прицеп), dl (диски загораются),
//    conc (бетон 0..1), pour (шланг), ex (распилена), up/fw/bw (стрелки 0..1), xup/xfw (кресты), gh (14 этажей вниз), sup (подпирает), rust, era (1 — через 1000 лет), dig (раскоп)
//    roll, crk, pop (макро), st1, st2 (миллионы)
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1;
export const SKYFOLLOW = true;
const CY = -43, R = 3.75, Z0 = -17;
export const T = {
  mach: [-5, CY + 3.3, 1.2], disc: [0.3, CY + 2.2, 2.2], shoe: [-9, CY + 3.8, 0.6], jack: [-5.6, CY + 1, 3.1], conc: [-16, CY + 1.5, 0.1], street: [-6, 0.3, 0], gc: [-48, 24, -17], river: [-88, -6, 0.3], queens: [-134, 10, -10],
  rock: [14, CY + 6, 0.1], st1: [-6, 15.4, 6], st2: [6, 17.5, 6], old: [-5, CY + 3.3, 1.2], crush: [0, -1.4, 0.3], taxi: [0, 2, -8],
};
export const CAMS = {
  m0: {pos: [17, -39.4, 19], look: [-3.2, -43.2, 0], fov: 40}, m1: {pos: [26, 2, 140], look: [1, 1, -4], fov: 40},
  c0: {pos: [9, -37, 30], look: [-4.8, -45, 0], fov: 40}, c1: {pos: [5, -38, 37], look: [-6, -45.3, 0], fov: 40},
  s0: {pos: [14, 10, 46], look: [2, 9.5, -8], fov: 42}, s1: {pos: [4, -16, 96], look: [3, -20, 0], fov: 42},
  h0: {pos: [19, -38.5, 17], look: [-2.4, -43, 0], fov: 38}, h1: {pos: [14.5, -41.8, 6.6], look: [-0.4, -43, 0], fov: 40},
  a0: {pos: [10, 13, 36], look: [-3, 0.6, -5], fov: 40}, a1: {pos: [1, 7, 37], look: [-4, -0.4, -1], fov: 40},
  g0: {pos: [-3, -38, 27], look: [-6.4, -44.3, 0], fov: 40}, g1: {pos: [3, -39, 25], look: [-4.4, -44.3, 0], fov: 40},
  w0: {pos: [-26, -29, 60], look: [-33, -41, 0], fov: 40}, w1: {pos: [8, -31, 46], look: [-6, -41, 0], fov: 40}, w2: {pos: [10, -32, 42], look: [-5, -42, 0], fov: 40},
  u1: {pos: [10, 2, 138], look: [1, 1, -4], fov: 40}, f1: {pos: [12, -36, 66], look: [8.4, -42, 0], fov: 40},
  b1: {pos: [-96, -16, 92], look: [-98, -24, 0], fov: 40},
  x0: {pos: [5, -38, 40], look: [-6, -45.4, 0], fov: 40}, x1: {pos: [10, -37, 41], look: [-5, -45.4, 0], fov: 40},
  y0: {pos: [12, 14, 62], look: [2, 10.4, 4], fov: 40}, y1: {pos: [-7, 13, 60], look: [0.4, 10.4, 4], fov: 40},
  p0: {pos: [-16, -33, 50], look: [-10, -45.6, 0], fov: 40}, p1: {pos: [-6, -37, 43], look: [-9.4, -45.4, 0], fov: 40},
  t0: {pos: [-12, 6.5, 44], look: [0, 10.5, -12], fov: 44}, t1: {pos: [4, 5, 27], look: [2, 6.6, -12], fov: 44},
  e0: {pos: [16, 2, 112], look: [-4, -14, -4], fov: 40}, e1: {pos: [6, -24, 58], look: [-5, -33, 0], fov: 40}, e2: {pos: [3, -36, 29], look: [-5.4, -43.6, 0], fov: 40},
};
export const ORBITS = {mid: {c: [-7, CY - 2, 0], r: [36, 40], h: [2, 7], a: [-46, 30], fov: 40}};

const G = (p) => { const g = new THREE.Group(); p.add(g); return g; };
const poly = (P, z = 0) => { const s = new THREE.Shape(); P.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); const g = new THREE.ShapeGeometry(s); g.translate(0, 0, z); return g; };

// ── машина: x=0 — торец головы, тело в −x
function machine(parent) {
  const root = G(parent), K = makeKit(root, {body: '#f0952e', body2: '#fff1d8', head: '#3f5f86', head2: '#5f83ad', steel: '#7d8a9a', chrome: '#e3eaf0', discC: '#eef3f8', hub: '#e8542e', core: '#38414f', motor: '#d8432f', cab: '#3f8f96', belt: '#2f3540', frame: '#e9c04a'});
  const {add, box, cyl, M} = K, RX = [0, 0, Math.PI / 2];
  const front = G(root), rear = G(root), bk = G(root), head = G(front);
  cyl(3.5, 3.5, 0.9, 'head', -0.85, 0, 0, {parent: head, rot: RX, seg: 36}); cyl(3.05, 3.5, 0.4, 'head2', -0.2, 0, 0, {parent: head, rot: [0, 0, -Math.PI / 2], seg: 36});
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, g = G(head); g.rotation.x = a; box(0.35, 1.5, 0.7, 'core', -0.12, 2.65, 0, {parent: g, r: 0.05}); box(0.5, 0.35, 1.3, 'body', -0.6, 3.48, 0, {parent: g, r: 0.05}); box(0.12, 1.7, 0.42, 'body2', 0.05, 1.35, 0.55, {parent: g, r: 0.03}); }
  const discs = []; const dg = new THREE.CylinderGeometry(0.31, 0.31, 0.13, 18), hg = new THREE.CylinderGeometry(0.16, 0.16, 0.2, 10), sg = K.rbox(0.3, 0.42, 0.72, 0.05);
  for (let i = 0; i < 45; i++) { const r = 0.35 + 2.95 * Math.sqrt((i + 0.3) / 45), a = i * 2.39996; const g = G(head); g.rotation.x = a;
    add(sg, 'core', 0.0, r, 0, {parent: g}); const mt = new THREE.MeshStandardMaterial({color: '#eef3f8', emissive: new THREE.Color('#ffb02e'), emissiveIntensity: 0, roughness: 0.6}); const m = new THREE.Mesh(dg, mt); m.position.set(0.16, r, 0); m.castShadow = true; g.add(m); add(hg, 'hub', 0.16, r, 0, {parent: g}); discs.push(mt); }
  // обечайки из четвертей (разлетаются при распиле)
  const Q = []; const shell = (par, x0, x1, r, role) => { for (let i = 0; i < 4; i++) { const g = G(par), len = x1 - x0; const geo = new THREE.CylinderGeometry(r, r, len, 10, 3, true, i * Math.PI / 2 + Math.PI / 4, Math.PI / 2); add(geo, role, (x0 + x1) / 2, 0, 0, {parent: g, rot: RX, mat: {side: THREE.DoubleSide}});
    for (const xx of [x0 + 0.18, x1 - 0.18]) add(new THREE.CylinderGeometry(r + 0.09, r + 0.09, 0.3, 10, 1, true, i * Math.PI / 2 + Math.PI / 4, Math.PI / 2), 'steel', xx, 0, 0, {parent: g, rot: RX, mat: {side: THREE.DoubleSide}});
    const am = i * Math.PI / 2 + Math.PI / 2; Q.push([g, Math.sin(am), Math.cos(am)]); } };
  // цилиндр повёрнут на 90°: угол θ → (y, z) = (sin θ, cos θ)
  shell(front, -5.4, -1.35, 3.4, 'body'); shell(rear, -12.2, -6.9, 3.36, 'body2');
  cyl(3.02, 3.02, 3.2, 'steel', -5.7, 0, 0, {parent: front, rot: RX, seg: 28});
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; cyl(0.2, 0.2, 3.4, 'chrome', -5.6, 3.14 * Math.sin(a), 3.14 * Math.cos(a), {parent: front, rot: RX, seg: 10}); }
  cyl(2.5, 2.5, 3.6, 'core', -3.2, 0, 0, {parent: front, rot: RX, seg: 20}); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cyl(0.42, 0.42, 2.2, 'motor', -3.6, 2.55 * Math.sin(a), 2.55 * Math.cos(a), {parent: front, rot: RX, seg: 12}); }
  cyl(2.1, 2.1, 5, 'core', -9.6, 0, 0, {parent: rear, rot: RX, seg: 20}); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.4; box(3.2, 0.7, 0.7, i % 2 ? 'cab' : 'motor', -9.6, 2.3 * Math.sin(a), 2.3 * Math.cos(a), {parent: rear, r: 0.08}); }
  cyl(3.2, 3.2, 0.3, 'steel', -12.1, 0, 0, {parent: rear, rot: RX, seg: 28});
  // полоса и люки на видимом борту
  for (const x of [-10.9, -9.5, -8.1]) box(0.75, 0.75, 0.12, 'cab', x, 0.9, 3.3, {parent: rear, r: 0.04});
  for (let i = 0; i < 5; i++) box(0.36, 0.95, 0.1, 'core', -4.7 + i * 0.66, -0.4, 3.42, {parent: front, r: 0.03, rot: [0, 0, 0.5]});
  const shoes = [1, -1].map((s) => { const g = G(rear); box(3.6, 0.5, 2.5, 'hub', -9.5, s * 3.42, -0.1, {parent: g, r: 0.08}); for (let i = 0; i < 5; i++) box(0.3, 0.16, 2.3, 'core', -10.9 + i * 0.7, s * 3.7, -0.1, {parent: g, r: 0.03}); for (const x of [-10.4, -8.6]) cyl(0.28, 0.28, 1.2, 'chrome', x, s * 2.9, 0, {parent: g, seg: 12}); return [g, s]; });
  // прицеп: рамы, конвейер, шкафы, колёса
  for (let c = 0; c < 3; c++) { const x = -17.2 - c * 7.4;
    for (const z of [-1.3, 1.3]) { box(6.8, 0.28, 0.28, 'frame', x, -1.9, z, {parent: bk}); box(6.8, 0.22, 0.22, 'frame', x, 1.35, z, {parent: bk}); for (const xx of [-3.2, 0, 3.2]) box(0.24, 3.2, 0.24, 'frame', x + xx, -0.3, z, {parent: bk}); for (const xx of [-2.4, 2.4]) cyl(0.42, 0.42, 0.3, 'core', x + xx, -2.35, z, {parent: bk, rot: [Math.PI / 2, 0, 0], seg: 16}); }
    box(2.4, 1.9, 1.2, ['cab', 'body', 'motor'][c], x - 1.5, -0.75, 0.9, {parent: bk, r: 0.08}); box(2.2, 1.5, 1.2, ['body2', 'cab', 'body2'][c], x + 1.7, -0.95, 0.9, {parent: bk, r: 0.08});
    for (const xx of [-2.6, 0, 2.6]) box(0.8, 0.14, 0.18, 'lampE', x + xx, 1.1, 1.45, {parent: bk, material: new THREE.MeshBasicMaterial({color: '#ffe9a8'})}); }
  box(24, 0.22, 1.5, 'belt', -24.3, 1.75, 0, {parent: bk, r: 0.04}); box(24, 0.16, 0.12, 'frame', -24.3, 1.95, 0.8, {parent: bk});
  const bg = K.blob(0.34, 5, 0.3, 1.5, 1, 0.8, 1, 0), beltR = Array.from({length: 22}, (_, i) => add(bg, 'steel', 0, 2.08, (hash3(i, 1, 1) - 0.5) * 0.8, {parent: bk, cast: false, rot: [i, i * 2, 0]}));
  const cols = []; root.traverse((o) => { if (o.isMesh && o.material.color && !cols.find((c) => c[0] === o.material)) cols.push([o.material, o.material.color.clone()]); });
  const ru = [new THREE.Color('#9a5230'), new THREE.Color('#7a3f2a'), new THREE.Color('#b0683c')];
  let last = -1;
  return (o) => {
    const t = o.t, ex = sm(o.ex ?? 0), pu = (o.push ?? 0) * 1.7;
    head.rotation.x = o.ang ?? 0; front.position.x = pu + ex * 1.6; rear.position.x = (o.rearx ?? 0) - ex * 1.2; bk.position.x = (o.rearx ?? 0) + (o.bkx ?? 0); bk.visible = (o.bk ?? 0) > 0.5;
    Q.forEach(([g, y, z], i) => { const f = z > 0.5 ? 4.6 : Math.abs(z) < 0.5 ? 2.6 : 0.2; g.position.set((i < 4 ? 1 : -1) * ex * 0.5, y * ex * 2.0 * (Math.abs(y) > 0.5 ? 0.35 : 0) - (z > 0.5 ? ex * 0.9 : 0), Math.max(0, z > 0.5 ? 1 : Math.abs(z) < 0.5 ? 0.5 : 0) * ex * f); g.rotation.x = z > 0.5 ? ex * 0.45 : 0; });
    shoes.forEach(([g, s]) => { g.position.y = s * (0.06 * (o.grip ?? 0) - 0.42 * (1 - (o.grip ?? 0))) + s * 0; });
    const dl = o.dl ?? 0; discs.forEach((m, i) => { m.emissiveIntensity = 0.85 * Math.min(1, Math.max(0, dl * 46 - i)); });
    beltR.forEach((m, i) => { const u = (((i / 22) + (o.beltT ?? 0) * 0.12) % 1 + 1) % 1; m.position.x = -12.6 - u * 23.4; });
    const r = o.rust ?? 0; if (r !== last) { last = r; cols.forEach(([m, c], i) => m.color.copy(c).lerp(ru[i % 3], r * 0.82)); }
  };
}

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 150; scene.fog.far = 540; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -85; c.right = 85; c.top = 95; c.bottom = -75; c.near = -260; c.far = 420; c.updateProjectionMatrix(); o.shadow.mapSize.set(4096, 4096); } });
  const earth = G(scene), city = G(scene), eraG = G(scene), mac = G(scene), yard = G(scene), lab = G(scene);
  const PAL2 = {pave: '#cfc8bb', asph: '#5b6070', soil: '#8a6a50', r1: '#7f8db0', r2: '#7583a6', r3: '#67749a', bandL: '#97a6c8', bandD: '#66739a', mica: '#c9d2e4', shot: '#b9ac9c', rib: '#8d7f70', rail: '#5a4c42', concr: '#d6d1c6', concr2: '#bfb9ac', water: '#3f8fc8', bed: '#a08a68', curb: '#e0dacd', median: '#7fb05a', roofT: '#8d8a86', taxi: '#f7c41f', gcw: '#eadfc6', gcd: '#cbbd9e', green: '#4f8f78', cash: '#6fae6a', cashD: '#4d8a52', band: '#f6ecd2', sandD: '#d9b98a', plank: '#b98a58', chrys: '#c9ccd0', headM: '#3f5f86', headM2: '#5f83ad', discM: '#dfe6ee', mdark: '#3a4052'};
  const E = makeKit(earth, PAL2), C = makeKit(city, PAL2), ER = makeKit(eraG, PAL2), MK = makeKit(mac, PAL2), Y = makeKit(yard, PAL2), L = makeKit(lab, PAL2);
  const flat = (hex, o = {}) => new THREE.MeshBasicMaterial({color: hex, ...o});
  const plane = (K, g, role, o = {}) => K.add(g, role, 0, 0, 0, {cast: false, ...o});

  // ── лицо среза: мостовая, грунт, сланец; река слева
  const top = [[-62, 0], [-68, -9], [-78, -15], [-98, -15], [-106, -9], [-112, 0]], bed = top.map(([x, y]) => [x + (x > -88 ? 5 : -5), y - 4]);
  const X0 = -420, X1 = 420;
  plane(E, poly([[X1, 0], [X1, -0.7], [-62.5, -0.7], [-62, 0]]), 'asph'); plane(E, poly([[X0, 0], [X0, -0.7], [-111.5, -0.7], [-112, 0]]), 'asph');
  plane(E, poly([[X1, -0.7], [X1, -4], ...bed, [X0, -4], [X0, -0.7], [-111.5, -0.7], ...top.slice(1, 5).reverse(), [-62.5, -0.7]]), 'soil');
  const TT = CY + R, TB = CY - R;
  plane(E, poly([[X1, -4], [X1, TT], [X0, TT], [X0, -4], ...bed.slice().reverse()]), 'r1');
  plane(E, poly([[X1, TB], [X1, -78], [X0, -78], [X0, TB]]), 'r2'); plane(E, poly([[X1, -78], [X1, -240], [X0, -240], [X0, -78]]), 'r3');
  { const g = new THREE.PlaneGeometry(420, 2 * R); g.translate(210, 0, 0); var strip = E.add(g, 'r1', 0, CY, 0, {cast: false}); }
  const endCap = E.add(new THREE.CircleGeometry(R, 28).rotateY(Math.PI / 2 * -1), 'r2', 0, CY, 0, {cast: false, mat: {side: THREE.DoubleSide}});
  // полосы сланца (наклонные), слюда
  { const r = rnd(4), S = 0.55; const bandIn = (x, w, y0, y1, role) => plane(E, poly([[x + y0 * S, y0], [x + w + y0 * S, y0], [x + w * 0.8 + y1 * S, y1], [x + y1 * S, y1]], 0.12), role, {recv: true});
    var sb = [];
    for (let i = 0; i < 46; i++) { const x = -150 + i * 7.4 + r() * 4, w = 0.6 + r() * 1.7, role = i % 3 ? 'bandL' : 'bandD'; const yT = -5 - r() * 9, yB = -60 - r() * 45; const x0 = x + yT * S; if (x0 > -130 && x0 < -44) continue;
      bandIn(x, w, yT, TT + 0.1, role); bandIn(x, w, TB - 0.1, yB, role); const m = bandIn(x, w, TT, TB, role); sb.push([m, x + TB * S - 0.3]); }
    const mg = new THREE.PlaneGeometry(0.45, 0.45), mm = new THREE.InstancedMesh(mg, flat('#a3b1d0'), 240), D = new THREE.Object3D(); for (let i = 0; i < 240; i++) { const y = -7 - r() * 80; D.position.set(-55 + r() * 130, Math.abs(y - CY) < R + 1 ? y - 10 : y, 0.2); D.rotation.z = r() * 3; D.scale.set(0.4 + r() * 0.7, 0.2 + r() * 0.3, 1); D.updateMatrix(); mm.setMatrixAt(i, D.matrix); } mm.userData.noLine = true; mm.frustumCulled = false; earth.add(mm); }
  // вода в разрезе
  plane(E, poly([[-62.7, -1], ...top.slice(1, 5), [-111.3, -1]], 0.1), 'w', {material: flat('#4a9ad0')});
  { const g = new THREE.PlaneGeometry(50, 300); g.rotateX(-Math.PI / 2); g.translate(-87, -1, -150); E.add(g, 'water', 0, 0, 0, {cast: false}); }

  // ── тоннель: половина цилиндра, рёбра, лоток, лампы
  const XL = -150;
  const tun = E.add(new THREE.CylinderGeometry(R, R, 1, 26, 1, true, Math.PI / 2, Math.PI), 'shot', 0, CY, 0, {rot: [0, 0, Math.PI / 2], cast: false, mat: {side: THREE.DoubleSide}});
  const flo = E.box(1, 0.4, 2.7, 'rail', 0, CY - 2.95, -1.4, {r: 0.01, cast: false});
  const ribG = new THREE.TorusGeometry(R - 0.1, 0.17, 6, 18, Math.PI); ribG.rotateZ(Math.PI / 2); ribG.rotateY(-Math.PI / 2);
  const ribs = []; for (let x = -148; x < 40; x += 3.2) ribs.push([E.add(ribG, 'rib', x, CY, -0.05, {cast: false}), x]);
  const lampG = new THREE.SphereGeometry(0.2, 10, 8), lamps = []; for (let x = -146.4; x < 40; x += 6.4) { const m = new THREE.Mesh(lampG, flat('#ffe9a8')); m.position.set(x, CY + 2.5, -2.5); earth.add(m); lamps.push([m, x]); }
  // шахта в Квинсе
  E.box(9, 43, 0.3, 'shot', -134, -21, 0.1, {r: 0.01, cast: false}); for (let i = 0; i < 9; i++) E.box(9, 0.35, 0.4, 'rib', -134, -3 - i * 4.4, 0.25, {r: 0.02, cast: false});

  // ── бетон вокруг машины
  const XB = -24, cf = E.add(new THREE.PlaneGeometry(1, 1), 'concr', 0, 0, 0.0, {cast: false}), ct = E.add(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 'concr2', 0, 0, 0, {cast: false});
  const spk = []; { const r = rnd(12); const g = E.blob(0.16, 3, 0.3, 1.4, 1, 0.8, 0.4, 0); for (let i = 0; i < 90; i++) { const x = XB + 0.6 + r() * 27, y = CY - 3.4 + r() * 6.8; spk.push([E.add(g, i % 2 ? 'r1' : 'concr2', x, y, 0.06, {cast: false}), y, x]); } }
  const bulk = E.box(0.7, 2 * R, R, 'steel', XB - 0.35, CY, -R / 2, {r: 0.02, mat: {}}); 
  const hose = E.pipe([[-60, CY + 2.6, -0.6], [-27, CY + 2.6, -0.6], [-15.5, CY + 2.9, -0.4], [-15.2, CY + 2.2, -0.4]], 0.34, 'red', {bend: 1.0});
  const jet = E.cyl(0.42, 0.3, 1, 'concr', -15.2, 0, -0.4, {seg: 12}); const jet2 = E.cyl(0.42, 0.3, 1, 'concr', -18.6, 0, -0.4, {seg: 12});

  // ── авеню за срезом: разделитель с ёлками, такси, тротуар, дома
  const gnd = (K, x0, x1, z0, z1, role, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z0 - z1); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return K.add(g, role, 0, 0, 0, {cast: false}); };
  for (const [a, b] of [[-62, 420], [-420, -112]]) { gnd(C, a, b, 0, -420, 'pave', 0); }
  gnd(C, -58, 420, -3.6, -13, 'asph', 0.35); C.box(470, 0.6, 3.4, 'curb', 177, 0.3, -1.8, {r: 0.04, cast: false}); C.box(470, 0.3, 2.6, 'median', 177, 0.72, -1.8, {r: 0.04, cast: false}); C.box(470, 0.5, 0.5, 'curb', 177, 0.3, -13.2, {r: 0.04, cast: false});
  { const dash = []; for (let x = -54; x < 90; x += 5) dash.push(x); const m = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.1, 0.24), C.M('white'), dash.length), D = new THREE.Matrix4(); dash.forEach((x, i) => m.setMatrixAt(i, D.makeTranslation(x, 0.62, -8.3))); m.frustumCulled = false; city.add(m); }
  const lg = new THREE.SphereGeometry(0.13, 8, 6), LP = []; for (let x = -52; x < 84; x += 8.5) { C.fir(x, 0.8, -1.9, 1.15); for (let i = 0; i < 16; i++) { const u = i / 16, y = 1.6 + u * 3.6, rr = (1.32 - u * 1.12) * 1.02, a = i * 2.4; LP.push([x + rr * Math.sin(a), y, -1.9 + rr * Math.cos(a)]); } }
  const lm = new THREE.InstancedMesh(lg, flat('#ffe28a'), LP.length); { const D = new THREE.Matrix4(); LP.forEach((p, i) => lm.setMatrixAt(i, D.makeTranslation(...p))); } lm.frustumCulled = false; city.add(lm);
  const cTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#56718c'; g.fillRect(10, 12, 44, 38); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const lit = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const q = rnd(9); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (q() < 0.5) { g.fillStyle = '#ffcf80'; g.fillRect(x * 64 + 10, y * 64 + 12, 44, 38); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.25); return t; })();
  const bm = ['#d9a583', '#a9b4c8', '#efdcb8', '#b78a78', '#c6bfb2', '#8fa9b8'].map((col) => { const m = new THREE.MeshStandardMaterial({color: col, map: cTex, roughness: 1, flatShading: true, emissive: new THREE.Color('#ffffff'), emissiveMap: lit}); m.userData.base = 0.26; C.wins.push(m); return m; });
  const bld = (x, z, w, d, h, k, y0 = 0) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); uv.setXY(i, uv.getX(i) * Math.round((f < 2 ? d : w) / 3.4), uv.getY(i) * Math.round(h / 3.6)); } const m = new THREE.Mesh(g, bm[k % 6]); m.position.set(x, y0 + h / 2, z); m.receiveShadow = m.castShadow = true; city.add(m); C.box(w + 0.7, 0.8, d + 0.7, 'roofT', x, y0 + h + 0.4, z, {r: 0.05, cast: false}); };
  { const r = rnd(21);
    const row = [[-20, 20, 31, 0], [3, 22, 19, 2], [27, 22, 37, 1], [50, 20, 24, 3], [73, 22, 33, 4], [97, 22, 21, 5], [121, 22, 35, 0], [145, 22, 25, 2]];
    row.forEach(([x, w, h, k]) => { bld(x, Z0 - 11, w, 22, h, k); if (h > 28) bld(x, Z0 - 12, w * 0.62, 14, 9 + (h % 7) * 2, k, h + 0.8); C.box(w - 1, 4.2, 0.5, 'gcd', x, 2.1, Z0 + 0.2, {r: 0.04}); for (let i = 0; i < 4; i++) C.box(w / 5.4, 3.0, 0.3, i === 1 ? 'glassDark' : 'glass', x - w / 2 + (i + 0.5) * w / 4, 1.8, Z0 + 0.55, {r: 0.03, cast: false, mat: i === 1 ? {} : {emissive: 1, ei: 0.35, win: 1}}); C.box(w * 0.9, 0.35, 2.0, ['red', 'green', 'shutter'][k % 3], x, 4.3, Z0 + 1.2, {r: 0.05}); });
    for (let j = 1; j < 5; j++) for (let i = -2; i < 9; i++) { const x = -40 + i * 30 + (r() - 0.5) * 6, h = 34 + r() * 70 + (r() < 0.2 ? 30 : 0); if (x < -58) continue; bld(x, Z0 - 12 - j * 46, 20 + r() * 4, 22, h, Math.floor(r() * 6)); }
    // высотки-силуэты
    const tw = (x, z, st) => st.forEach(([w, a, b]) => bld(x, z, w, w, b - a, 4, a));
    tw(40, -92, [[30, 0, 40], [20, 40, 104], [13, 104, 116]]); C.add(new THREE.CylinderGeometry(0.6, 2.2, 22, 8), 'chrys', 40, 128, -92);
    tw(-14, -84, [[24, 0, 30], [16, 30, 88]]); for (let i = 0; i < 4; i++) C.add(new THREE.CylinderGeometry(i === 3 ? 0.3 : 5.4 - i * 1.6, 7.4 - i * 1.7, 5.4, 8), 'chrys', -14, 91.5 + i * 5.2, -84, {rot: [0, 0.39, 0]}); C.add(new THREE.ConeGeometry(0.7, 14, 6), 'chrys', -14, 117, -84); }
  // вокзал: каменный фасад, три арки, колонны, часы
  { const x = -46, z = Z0 - 8; C.box(27, 17, 16, 'gcw', x, 8.5, z, {r: 0.1}); C.box(29, 1.6, 18, 'gcd', x, 17.6, z, {r: 0.1}); C.box(24, 3, 13, 'gcw', x, 19.8, z, {r: 0.1}); C.box(25, 0.7, 14, 'green', x, 21.6, z, {r: 0.1});
    for (let i = -1; i <= 1; i++) { const g = new THREE.Shape(); g.moveTo(-2.5, 0); g.lineTo(-2.5, 7.5); g.absarc(0, 7.5, 2.5, Math.PI, 0, true); g.lineTo(2.5, 0); g.closePath(); const s = new THREE.Mesh(new THREE.ShapeGeometry(g, 10), C.M('glass', {emissive: 1, ei: 0.5, win: 1})); s.position.set(x + i * 7.6, 2.6, Z0 + 0.25); city.add(s); C.box(5, 0.25, 0.2, 'gcd', x + i * 7.6, 7, Z0 + 0.45, {cast: false}); C.box(0.25, 9, 0.2, 'gcd', x + i * 7.6, 7, Z0 + 0.45, {cast: false}); }
    for (const c of [-12, -10.4, -4.6, -3, 3, 4.6, 10.4, 12]) C.cyl(0.55, 0.62, 13.4, 'gcw', x + c, 8.8, Z0 + 0.8, {seg: 12}); C.cyl(1.9, 1.9, 0.7, 'gcd', x, 20.4, Z0 + 0.0, {rot: [Math.PI / 2, 0, 0], seg: 24}); C.cyl(1.5, 1.5, 0.3, 'white', x, 20.4, Z0 + 0.5, {rot: [Math.PI / 2, 0, 0], seg: 24, mat: {emissive: 1, ei: 0.4}}); C.box(0.18, 1.1, 0.1, 'dark', x, 20.9, Z0 + 0.8, {cast: false}); C.box(0.8, 0.18, 0.1, 'dark', x + 0.35, 20.4, Z0 + 0.8, {cast: false});
    bld(x, Z0 - 42, 34, 16, 84, 5); }
  // Квинс: невысокие дома, кран, баржа на реке
  { const r = rnd(5); for (let i = 0; i < 12; i++) { bld(-122 - i * 13 - (i > 0 ? 14 : 0), Z0 - 4 - (i % 2) * 5, 11, 12, 9 + r() * 12, i); bld(-124 - i * 15, Z0 - 40, 13, 14, 12 + r() * 20, i + 2); }
    C.box(1.2, 30, 1.2, 'taxi', -127, 15, -4); C.box(26, 1.1, 1.1, 'taxi', -132, 30, -4); C.box(3, 2.4, 2.6, 'concr2', -121, 29, -4); C.box(0.15, 14, 0.15, 'dark', -138, 23, -4, {cast: false}); C.box(3.4, 1.8, 2.4, 'steel', -138, 15.4, -4);
    var barge = G(city); C.box(17, 2.4, 6, 'red', 0, 0.2, 0, {parent: barge, r: 0.2}); C.box(4, 3.6, 4, 'white', -5, 3, 0, {parent: barge, r: 0.1}); C.box(9, 1.6, 4.4, 'sandD', 2.6, 1.9, 0, {parent: barge, r: 0.4}); }
  hills(C, 'hillFar', -330, -410, (x, z) => 6 + 16 * (0.5 + 0.5 * Math.sin(x * 0.012 + 0.4)) + 5 * vnoise(x * 0.015, 5, z * 0.02), 12);
  const cars = []; for (let i = 0; i < 22; i++) { const c = G(city), role = i % 11 === 7 ? 'carBody' : 'taxi'; C.box(4.7, 1.0, 1.9, role, 0, 0.85, 0, {parent: c, r: 0.22}); C.box(2.5, 0.85, 1.7, 'glassDark', -0.2, 1.7, 0, {parent: c, r: 0.25}); C.box(2.0, 0.16, 1.6, role, -0.2, 2.16, 0, {parent: c, r: 0.05}); if (role === 'taxi') { C.box(0.8, 0.34, 0.36, 'white', -0.2, 2.42, 0, {parent: c, r: 0.05, mat: {emissive: 1, ei: 0.7}}); C.box(4.2, 0.22, 0.05, 'dark', 0, 0.95, 0.97, {parent: c, r: 0.01, cast: false}); }
    for (const x of [-1.5, 1.5]) C.cyl(0.42, 0.42, 1.96, 'tyre', x, 0.42, 0, {parent: c, rot: [Math.PI / 2, 0, 0], seg: 14}); for (const z of [-0.6, 0.6]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), flat('#fff3c4')); m.position.set(2.34, 0.95, z); c.add(m); const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flat('#ff4a36')); b.position.set(-2.34, 0.95, z); c.add(b); } cars.push(c); }
  const clouds = [[-90, 130, -250, 11], [60, 150, -280, 14], [150, 118, -240, 11], [-10, 176, -300, 12]].map((c, i) => E.cloud(sky, c[0], c[1], c[2], c[3], 51 + i));

  // ── через тысячу лет: лес, заросшие обломки башен, раскоп
  gnd(ER, X0, X1, 0, -420, 'grass', 0.3); plane(ER, poly([[X0, 0.5], [X1, 0.5], [X1, -1.1], [X0, -1.1]], 0.15), 'grass');
  { const r = rnd(33); for (let i = 0; i < 46; i++) { const x = -70 + r() * 150, z = -6 - r() * 70; if (Math.abs(x + 5) < 9 && z > -14) continue; const s = 1.8 + r() * 2.4; if (i % 3) ER.fir(x, 0.2, z, s); else ER.tree(x, 0.2, z, 4 + r() * 3, 2 + r() * 1.4, i); }
    for (const [x, z, w, h, a] of [[-34, -40, 15, 30, 0.1], [28, -34, 14, 21, -0.14], [52, -70, 18, 44, 0.05], [4, -88, 16, 36, -0.06]]) { const g = G(eraG); g.position.set(x, 0, z); g.rotation.z = a; ER.box(w, h, w, 'stone', 0, h / 2 - 2, 0, {parent: g, r: 0.1}); for (let f = 1; f < h / 4; f++) for (let k = -1; k <= 1; k++) ER.box(w * 0.22, 2.2, 0.3, 'glassDark', k * w * 0.3, f * 4 - 2, w / 2 + 0.12, {parent: g, cast: false}); for (let k = 0; k < 6; k++) ER.add(ER.blob(2.2 + r() * 2.2, 70 + k, 0.25, 1.4), k % 2 ? 'leaf' : 'leaf2', (r() - 0.5) * w, h - 2 - (k > 3 ? r() * h * 0.6 : 0), (r() - 0.2) * w * 0.6, {parent: g}); }
    hills(ER, 'hillMid', -120, -400, (x, z) => 8 + 22 * vnoise(x * 0.02, 3, z * 0.02) + 6 * Math.sin(x * 0.03), 12); }
  const pit = ER.add((() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, -0.5, 0); return g; })(), 'sandD', -5.5, 0.4, 0.3, {cast: false});
  const lev = []; for (let i = 0; i < 9; i++) { const y = -2 - i * 4.3, g = G(eraG); g.position.set(-5.5, y, 0); ER.box(17, 0.4, 1.8, 'plank', 0, 0, 1.2, {parent: g, r: 0.03}); for (const s of [-1, 1]) ER.box(0.35, 4.4, 0.35, 'woodDark', s * 8.1, 2.1, 1.7, {parent: g, r: 0.03}); const la = ER.box(0.2, 4.7, 0.2, 'wood', (i % 2 ? 4.6 : -4.6), 2.1, 1.5, {parent: g, rot: [0, 0, 0.3]}); ER.box(0.2, 4.7, 0.2, 'wood', (i % 2 ? 5.6 : -3.6), 2.1, 1.5, {parent: g, rot: [0, 0, 0.3]}); const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), flat('#ffe28a')); b.position.set(i % 2 ? -6 : 6, 1.6, 1.8); g.add(b); lev.push([g, y]); }

  // ── макро: три диска катятся по скале
  { const {box, add} = MK; box(60, 14, 34, 'r1', 0, -9.2, -17, {r: 0.05}); box(70, 40, 1, 'r3', 0, 8, -36, {cast: false}); box(70, 60, 1, 'r3', -26, 0, -20, {rot: [0, 0.9, 0], cast: false}); box(70, 60, 1, 'r3', 26, 0, -20, {rot: [0, -0.9, 0], cast: false});
    const r = rnd(6); for (let i = 0; i < 20; i++) plane(MK, poly([[-28 + i * 3 + r(), -2.4], [-27.2 + i * 3 + r() * 1.2, -2.4], [-30.6 + i * 3, -13], [-31.4 + i * 3, -13]], 0.06), i % 3 ? 'bandL' : 'bandD'); 
    var carr = G(mac); MK.box(44, 24, 13, 'headM', 0, 19.1, -1, {parent: carr, r: 0.2}); for (let i = 0; i < 9; i++) MK.cyl(0.45, 0.45, 0.4, 'metal', -14 + i * 3.5, 7.9, 5.6, {parent: carr, rot: [Math.PI / 2, 0, 0], seg: 8});
    var wh = [-8, 0, 8].map((x) => { const g = G(carr); g.position.set(x, 3.05, 0); const lat = new THREE.LatheGeometry([[0.9, -0.75], [2.3, -0.62], [3.05, -0.16], [3.05, 0.16], [2.3, 0.62], [0.9, 0.75]].map((p) => new THREE.Vector2(...p)), 40); lat.rotateZ(Math.PI / 2); MK.add(lat, 'discM', 0, 0, 0, {parent: g}); MK.cyl(1.3, 1.3, 1.9, 'red', 0, 0, 0, {parent: g, rot: [0, 0, Math.PI / 2], seg: 24}); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; MK.cyl(0.16, 0.16, 2.0, 'white', 0, 0.95 * Math.sin(a), 0.95 * Math.cos(a), {parent: g, rot: [0, 0, Math.PI / 2], seg: 8, cast: false}); }
      for (const s of [-1, 1]) { MK.box(0.8, 5.4, 2.6, 'headM2', x + s * 1.75, 5.2, 0, {parent: carr, r: 0.12}); MK.cyl(0.7, 0.7, 0.5, 'metal', x + s * 2.2, 3.05, 0, {parent: carr, rot: [0, 0, Math.PI / 2], seg: 16}); } return g; });
    // верхний слой скалы: дорожки между бороздами из кусков, которые выщёлкивает
    var chipsM = []; for (let c = 0; c < 4; c++) for (let j = 0; j < 9; j++) { const x = -12 + c * 8, z = -1.45 - j * 3.1, w = c === 0 || c === 3 ? 7 : 7; const g = new THREE.BoxGeometry(w, 2.1, 3.0, 5, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i); if (py < 0) p.setY(i, py + 0.5 * Math.abs(px) / 3.5 * 1.8 - 0.05); else { p.setY(i, py + (hash3(Math.round(px * 3), j, c) - 0.5) * 0.14); } } g.computeVertexNormals(); chipsM.push([MK.add(g, (c + j) % 2 ? 'r1' : 'bandL', x, -1.15, z), x, z, hash3(c, j, 7), c]); }
    var groove = [-8, 0, 8].map((x) => MK.box(1, 0.3, 1, 'mdark', x, -2.05, 0, {r: 0.01, cast: false}));
    // трещины на переднем торце
    var crk = []; const ck = (P, d) => { const q = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L0 = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(new THREE.BoxGeometry(L0 + 0.1, 0.24 * (1 - i / P.length * 0.6), 0.1), flat('#ff5a2c')); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.16); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); mac.add(m); q.push(m); } crk.push([q, d]); };
    for (const x of [-8, 0, 8]) { ck([[x, -2.3], [x - 0.3, -3.6], [x + 0.3, -4.8], [x, -6.2]], 0.2); for (const s of [-1, 1]) { ck([[x, -2.3], [x + s * 1.3, -3.1], [x + s * 2.5, -3.0], [x + s * 4, -3.5]], 0); ck([[x, -2.3], [x + s * 1.0, -3.6], [x + s * 1.9, -4.9], [x + s * 2.4, -6.0]], 0.15); } }
    var crushM = [-8, 0, 8].map((x) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24, Math.PI, Math.PI), flat('#ff8a3c')); m.position.set(x, -2.25, 0.12); mac.add(m); return m; }); }

  // ── двор с деньгами: 1 пачка-ящик = 1 млн
  gnd(Y, -200, 200, 60, -3.4, 'pave', 0.9); Y.box(30, 0.5, 16, 'concr', 0, 0.95, 6, {r: 0.05});
  const cash = (x) => Array.from({length: 9}, (_, i) => { const g = G(yard); g.position.set(x, 1.2 + i * 1.72, 4); Y.box(7, 1.6, 4.2, i % 2 ? 'cash' : 'cashD', 0, 0.82, 0, {parent: g, r: 0.08}); Y.box(1.5, 1.66, 4.28, 'band', 0, 0.82, 0, {parent: g, r: 0.05}); Y.cyl(0.55, 0.55, 0.1, 'cashD', 0, 0.82, 2.16, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 18}); for (const s of [-1, 1]) Y.box(1.6, 0.9, 0.08, i % 2 ? 'cashD' : 'cash', s * 2.2, 0.82, 2.12, {parent: g, r: 0.02, cast: false}); return g; });
  const s1 = cash(-6), s2 = cash(6);
  const yNew = G(yard), yOld = G(yard); yNew.position.set(-2.4, 3.2, 12); yNew.scale.setScalar(0.62); yOld.position.set(9.4, 3.2, 12); yOld.scale.setScalar(0.62);
  const mNew = machine(yNew), mOld = machine(yOld);

  // ── главная машина, крошка, пыль
  const mg = G(earth); mg.position.y = CY; const M0 = machine(mg);
  const cg = E.blob(0.26, 9, 0.35, 1.6, 1, 0.7, 1, 0), chips = Array.from({length: 46}, (_, i) => E.add(cg, i % 3 ? 'bandL' : 'r2', 0, 0, 0, {cast: false}));
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, 'rgba(255,255,255,0.75)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const dust = (par, n) => Array.from({length: n}, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: soft, color: '#d8cdbd', transparent: true, depthWrite: false, fog: false})); m.userData.noLine = true; m.renderOrder = 6; par.add(m); return m; });
  const dst = dust(earth, 9), dst2 = dust(mac, 7);

  // ── стрелки, кресты, 14 этажей
  const yel = flat('#ffc928'), red = flat('#e63a26');
  const arrow = (w) => { const g = G(lab), sh = new THREE.Mesh(new THREE.BoxGeometry(w, 1, 0.5).translate(0, 0.5, 0), yel), hd = new THREE.Mesh(poly([[-w * 1.15, 0], [w * 1.15, 0], [0, w * 1.7]], 0.26), yel); g.add(sh, hd); return (len) => { g.visible = len > 0.3; sh.scale.y = Math.max(0.01, len - w * 1.7); hd.position.y = Math.max(0.01, len - w * 1.7); }; };
  const mk = (w, x, y, rz) => { const a = arrow(w); const g = lab.children[lab.children.length - 1]; g.position.set(x, y, 4.4); g.rotation.z = rz; return a; };
  const aUp = mk(2.6, -5, CY + 5.2, 0), aFw = mk(1.9, 2.6, CY, -Math.PI / 2), aBw = mk(1.9, -15, CY, Math.PI / 2), aBu = mk(1.9, -134, CY + 2, 0);
  const cross = (x, y, s) => { const g = G(lab); g.position.set(x, y, 5.2); for (const a of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(s * 2.6, s * 0.55, 0.4), red); m.rotation.z = a * Math.PI / 4; if (a < 0) m.position.z = 0.1; g.add(m); } return (k) => { g.visible = k > 0.02; g.scale.setScalar(Math.max(0.01, k * (1 + 0.25 * Math.sin(Math.min(1, k) * Math.PI)))); }; };
  const xU = cross(-5, 2, 5), xF = cross(17, CY, 2.6);
  const FLH = 43 / 14, fl = Array.from({length: 14}, (_, i) => { const g = G(lab); g.position.set(13.5, -(i + 0.5) * FLH, 0); L.box(11, FLH - 0.22, 1.2, i % 2 ? 'wall' : 'gcw', 0, 0, 0.75, {parent: g, r: 0.05}); for (let k = 0; k < 4; k++) L.box(1.6, 1.7, 0.2, 'carBody', -3.9 + k * 2.6, 0, 1.42, {parent: g, r: 0.03, cast: false}); return g; });
  const sups = [-22, -17.5].flatMap((x) => [x]).map((x) => { const a = mk(0.8, x, CY - 0.6, 0); return a; });

  const animate = (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0), hx = q.hx ?? 0, era = (q.era ?? 0) > 0.5, gap = q.gap ?? 0;
    earth.visible = lab.visible = loc === 0; city.visible = loc !== 1 && !era; eraG.visible = loc === 0 && era; mac.visible = loc === 1; yard.visible = loc === 2;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.7 + 0.25 * i); });
    if (city.visible) { cars.forEach((c, i) => { const ln = i % 2, v = 9 + (ln ? 2 : 0); const u = (((Math.floor(i / 2) * 25.1 + (ln ? 11 : 0) + 6 * hash3(i, 2, 3) + t * v) % 276) + 276) % 276; c.position.set(ln ? 210 - u : -58 + u, 0.42, ln ? -10.8 : -6.0); c.rotation.y = ln ? Math.PI : 0; c.visible = c.position.x > -55; }); barge.position.set(-88 + 5 * Math.sin(t * 0.15), 0.2 + 0.2 * Math.sin(t * 0.9), -9); }
    const ang = q.ang ?? t * 1.5 * (q.spin ?? 0);
    if (loc === 0) {
      const push = q.push ?? 0, hd = hx + push * 1.7, end = hd + gap + 0.02;
      strip.position.x = end; endCap.position.x = end - 0.03; tun.scale.y = end - XL; tun.position.x = (end + XL) / 2; flo.scale.x = end - XL; flo.position.x = (end + XL) / 2;
      ribs.forEach(([m, x]) => { m.visible = x < end - 0.4; }); lamps.forEach(([m, x]) => { m.visible = x < end - 0.6; }); sb.forEach(([m, x]) => { m.visible = x > end; });
      mg.position.x = hx; M0({t, ang, push, grip: q.grip ?? 1, bk: q.bk ?? 1, ex: q.ex, dl: q.dl, rust: q.rust, beltT: (q.chips ?? 0) > 0.02 ? t : 0});
      const co = q.conc ?? 0, y1 = CY - R + co * 2 * R, on = co > 0.004; cf.visible = ct.visible = on; const w = end - XB;
      cf.scale.set(w, Math.max(0.01, y1 - (CY - R)), 1); cf.position.set((end + XB) / 2, (y1 + CY - R) / 2, 0.02); const dp = Math.sqrt(Math.max(0.01, R * R - (y1 - CY) ** 2)); ct.scale.set(w, 1, dp); ct.position.set((end + XB) / 2, y1, -dp / 2);
      spk.forEach(([m, y, x]) => { m.visible = on && y < y1 - 0.2 && x < end - 0.3; }); bulk.visible = on || (q.pour ?? 0) > 0.01;
      const po = (q.pour ?? 0) > 0.05; hose.visible = po; for (const [j, x] of [[jet, 0], [jet2, 1]]) { j.visible = po && co < 0.97 && !(x && co < 2); const ty = CY + 2.4; j.scale.y = Math.max(0.05, ty - y1); j.position.y = (ty + y1) / 2; }
      const ch = q.chips ?? 0; chips.forEach((m, i) => { const u = ((t * (0.9 + 0.5 * hash3(i, 2, 2)) + hash3(i, 1, 5)) % 1 + 1) % 1, a = hash3(i, 3, 1) * Math.PI - Math.PI / 2, r0 = 1.2 + 2.2 * hash3(i, 4, 4); m.visible = ch > 0.03; m.position.set(hd + 0.35 - u * 0.5 + 0.5 * hash3(i, 9, 9), CY + r0 * Math.sin(a) + 1.6 * u - 6.5 * u * u, r0 * Math.cos(a) + 0.4 + u * 2.2 * hash3(i, 6, 6)); m.rotation.set(u * 5 + i, i, u * 4); m.scale.setScalar(ch * (0.6 + 0.9 * hash3(i, 7, 7)) * Math.min(1, u * 8, (1 - u) * 5)); });
      dst.forEach((m, i) => { const u = ((t * 0.35 + i / 9) % 1 + 1) % 1; m.position.set(hd + 0.2 - u * 2.4, CY - 2.6 + 4.6 * hash3(i, 1, 8) + u, 3.2 + u); m.scale.setScalar(2 + u * 3.4); m.material.opacity = ch * 0.34 * Math.sin(u * Math.PI); m.visible = ch > 0.03; });
      aUp(48 * (q.up ?? 0)); aFw(12 * (q.fw ?? 0)); aBw(118 * Math.min(1, (q.bw ?? 0))); aBu(48 * (q.bu ?? 0)); xU(q.xup ?? 0); xF(q.xfw ?? 0);
      const gh = (q.gh ?? 0) * 14; fl.forEach((g, i) => { const k = sm(gh - i); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); g.position.y = -(i + 0.5 * k) * FLH; });
      sups.forEach((a) => a(3.9 * (q.sup ?? 0)));
      if (era) { const d = 0.4 + (q.dig ?? 0) * 39.6; pit.scale.set(18, d, 1); lev.forEach(([g, y]) => { g.visible = -y < d - 1.5; }); }
    }
    if (loc === 1) {
      const rl = q.roll ?? 0, z = lerp(-19, -1.2, rl), cr = q.crk ?? 0, pop = q.pop ?? 0; carr.position.z = z; carr.position.y = -0.5 - 1.35; wh.forEach((g) => { g.rotation.x = (z / 3.05); });
      groove.forEach((m) => { m.scale.z = z + 34; m.position.z = (z - 34) / 2; });
      chipsM.forEach(([m, x, zz, h, c]) => { const past = Math.min(1, Math.max(0, (z - zz - 1.2) / 5)), fr = zz > -3 ? pop : zz > -6 ? Math.max(0, pop * 1.25 - 0.25) : past; const u = fr, jump = Math.sin(Math.min(1, u) * Math.PI * 0.62); m.position.set(x + (h - 0.5) * 3 * u, -1.15 + jump * (zz > -6 ? 3.0 : 2.2) - (zz > -6 ? 5.5 : 3.0) * u * u, zz + (zz > -6 ? 7.5 * u : -1.2 * u)); m.rotation.set(u * (1.2 + h), 0, u * (h - 0.5) * 1.6); m.scale.setScalar(zz > -6 ? 1 - 0.25 * u : 1 - 0.75 * u); m.visible = zz > -6 || u < 0.98; });
      crk.forEach(([Q, d]) => Q.forEach((m, i) => { const k = Math.min(1, Math.max(0, (cr * 1.3 - d) * Q.length - i)); m.scale.set(Math.max(0.01, k), 1, 1); m.visible = k > 0.02; })); crushM.forEach((m) => { const k = 1.5 * Math.min(1, cr * 3) + 0.1 * Math.sin(t * 14) * Math.min(1, cr * 3); m.scale.setScalar(Math.max(0.01, k)); m.visible = cr > 0.01; });
      dst2.forEach((m, i) => { const u = Math.min(1, pop * 1.2); m.position.set(-11 + i * 3.7, -0.5 + u * 2.5, 1.4 + u * 2); m.scale.setScalar(2 + u * 5); m.material.opacity = 0.45 * Math.sin(u * Math.PI); m.visible = pop > 0.01; });
    }
    if (loc === 2) {
      const a = (q.st1 ?? 0), b = (q.st2 ?? 0); [[s1, a], [s2, b]].forEach(([S, n]) => S.forEach((g, i) => { const k = Math.min(1, Math.max(0, n - i)); g.visible = k > 0.01; g.position.y = 1.2 + i * 1.72 + (1 - sm(k)) * 9; g.scale.setScalar(0.4 + 0.6 * sm(k)); }));
      mNew({t, ang: t * 0.8, grip: 0, bk: 0, push: 0}); mOld({t, ang: 0.3, grip: 0, bk: 0, push: 0, ex: 0.55, rust: 0.7}); yNew.visible = (q.nw ?? 1) > 0.02; yNew.scale.setScalar(0.62 * Math.max(0.02, sm(q.nw ?? 1)));
    }
  };
  animate({t: 0});
  return {animate, T, wins: C.wins, lamps: C.lamps};
}
