// @ts-nocheck
// Мир «Топ-5 самых вместительных стадионов» (02.12, копия piramidy): стадионы в ряд (1 ед. = 20 м).
// Огайо — подкова · Бивер — собирается из секторов (перевезли по кускам) · Мичиган — чаша в яме, снаружи низкий ·
// Рунградо — венец из 16 арок · №1 Нарендра Моди — огромная чаша с навесом и кольцом прожекторов, крикет, дождь и дренаж.
// Зрители: треугольники трибун перекрашиваются снизу вверх (fill 0..1) — без отдельных слоёв, мерцать нечему.
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

const Z = -10, XC = 64, ZC = -16;
// стадионы ряда: x, Rf — край поля, Ro — внешний край трибун, H — высота, kz — сплюснутость, y0 — уровень поля
export const ST = {
  o5: {x: -6, Rf: 2.5, Rm: 4.4, Ro: 6.0, H: 2.0, kz: 0.86, y0: 0.06},
  b4: {x: 10, Rf: 2.5, Rm: 4.5, Ro: 6.2, H: 2.4, kz: 0.86, y0: 0.06},
  m3: {x: 26.5, Rf: 2.5, Rm: 4.6, Ro: 6.4, H: 0.5, kz: 0.86, y0: -1.7},
  r2: {x: 43.5, Rf: 3.4, Rm: 5.6, Ro: 7.4, H: 2.4, kz: 0.86, y0: 0.06},
  n1: {x: XC, Rf: 4.2, Rm: 6.4, Ro: 8.6, H: 2.8, kz: 1, y0: 0.06, z: ZC},
};
for (const k in ST) ST[k].z ??= Z;
const Ym = (s) => lerp(s.y0 + 0.15, s.H, 0.5);
// высота трибуны Мичигана по «радиусу» эллипса (для ямы в земле)
const seatY = (s, r) => r <= s.Rf ? s.y0 : r <= s.Rm ? lerp(s.y0 + 0.15, Ym(s), (r - s.Rf) / (s.Rm - s.Rf)) : r <= s.Rm + 0.3 ? Ym(s) : lerp(Ym(s), s.H, (r - s.Rm - 0.3) / (s.Ro - s.Rm - 0.3));
export function S(x, z) {
  let y = 0.05 * Math.sin(x * 0.3 + z * 0.2) * sm((-z - 2) / 4) + 1.5 * sm((-z - 30) / 12);
  const m = ST.m3, r = Math.hypot(x - m.x, (z - m.z) / m.kz);
  if (r < m.Ro + 0.2) y = Math.min(y, seatY(m, Math.max(r, 0)) - 0.55);
  return y;
}
const B = [(x) => S(x, 0), (x) => S(x, 0) - 0.5, (x) => -1.8 - 0.1 * Math.sin(x * 0.7), (x) => -4.6 + 0.3 * Math.sin(x * 0.3), (x) => -11 + 0.4 * Math.sin(x * 0.2), () => -32];
const LAYERS = ['soil', 'clay', 'sand', 'rock', 'deep'];
const P3 = (s, ang, r, y) => [s.x + Math.sin(ang) * r, y, s.z + Math.cos(ang) * r * s.kz];
export const T = {
  o5: P3(ST.o5, 0.4, ST.o5.Ro - 0.3, ST.o5.H), o5gap: P3(ST.o5, Math.PI / 2 + 0.55, ST.o5.Rf + 0.6, 0.3),
  b4: P3(ST.b4, 0.4, ST.b4.Ro - 0.3, ST.b4.H),
  m3: P3(ST.m3, 0.4, ST.m3.Ro - 0.3, ST.m3.H), m3f: [ST.m3.x + 0.4, ST.m3.y0 + 0.1, Z + 0.3], m3g: [ST.m3.x - 1.75, -0.5, Z + 1.5],
  r2: P3(ST.r2, 0.3, ST.r2.Ro - 0.5, ST.r2.H + 1.5), r2a: P3(ST.r2, -0.25, ST.r2.Ro - 0.4, ST.r2.H + 1.7),
  n1: P3(ST.n1, 0.5, ST.n1.Ro - 0.4, ST.n1.H + 0.4), pitch: [XC, 0.2, ZC], n1f: [XC + 1.8, 0.15, ZC + 1.5], led: P3(ST.n1, -0.5, ST.n1.Rm + 1.1, ST.n1.H + 0.5),
};
export const CAMS = {
  hook: {pos: [XC + 9, 9.5, ZC + 17], look: [XC, 0.8, ZC], fov: 42},
  hook1b: {pos: [XC + 13, 13, ZC + 24], look: [XC, 1.0, ZC], fov: 42},
  wide: {pos: [60, 19, 16], look: [16, 0, -10], fov: 42},
  o5: {pos: [-6 + 3, 10, Z + 17], look: [-6, 0.6, Z], fov: 40},
  o5b: {pos: [-6 + 8, 8, Z + 14], look: [-6, 0.5, Z], fov: 40},
  b4: {pos: [10 - 3, 10, Z + 18], look: [8, 0.6, Z], fov: 42},
  b4b: {pos: [10 + 3, 11, Z + 17], look: [10, 0.6, Z], fov: 40},
  m3: {pos: [26.5 + 1.5, 4.0, Z + 16], look: [26.5, 0.3, Z], fov: 40},
  m3b: {pos: [26.5 + 2.5, 11.5, Z + 13], look: [26.5, -0.6, Z], fov: 40},
  r2: {pos: [43.5 + 3, 11, Z + 19], look: [43.5, 1.0, Z], fov: 42},
  r2b: {pos: [43.5 - 4, 8, Z + 16], look: [43.5, 1.6, Z], fov: 42},
  n1: {pos: [XC + 12, 13, ZC + 22], look: [XC, 0.8, ZC], fov: 44},
  n1b: {pos: [XC + 4, 8.5, ZC + 14], look: [XC, 0.3, ZC], fov: 44},
  n1c: {pos: [XC - 3, 10, ZC + 15], look: [XC, 0.3, ZC], fov: 44},
  end: {pos: [XC + 18, 16, ZC + 30], look: [XC + 4, 0.8, ZC], fov: 46},
  cover: {pos: [XC + 10, 10.5, ZC + 18], look: [XC, 0.8, ZC], fov: 42},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {soil: '#8a6a4e', clay: '#c98a5c', sand: '#dcc28c', rock: '#a08f86', deep: '#7d7280', hillMid: '#93b79a', hillFar: '#b9c9d8',
    turf: '#6fae4f', turf2: '#83bf5c', wet: '#4f7f4a', pitchC: '#d9c08a', track: '#c8664a', conc: '#d8d2c6', concD: '#b9b2a6', roofW: '#f6f2ea', lot: '#8a8d96',
    scarlet: '#c0392b', navy: '#2c4f8c', maize: '#f2c230', rung: '#e9e4d8', hA: '#e8b04a', hB: '#d9714f', hC: '#6fa8c9', hD: '#efe2c6', hE: '#88b87a', rainC: '#8a93a6', ledC: '#fff2c4'});
  const {add, box, cyl, blob, tree, cloud, smoke} = Kc;
  cutFace(Kc, LAYERS, (k, x) => B[k](x), -70, 100, []);
  ground(Kc, S, 'grass', -70, 100, -40, 1.0);
  hills(Kc, 'hillMid', -39.5, -80, (x, z) => S(x, -40) - 0.3 + 5 * sm((-z - 40) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(Kc, 'hillFar', -76, -170, (x, z) => 3 + 12 * sm((-z - 76) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  { const r = rnd(3); for (let i = 0; i < 26; i++) { const x = lerp(-66, 96, r()), y = lerp(-9, -1.8, r()), rr = 0.2 + r() * 0.35; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); } }
  // дорога вдоль ряда и машины
  box(170, 0.12, 3.2, 'asphalt', 15, 0.08, -1.8, {r: 0.02, cast: false}); for (let x = -68; x < 98; x += 2.4) box(1.1, 0.03, 0.14, 'white', x, 0.155, -1.8, {cast: false});
  const cars = []; for (let i = 0; i < 12; i++) { const c = new THREE.Group(); scene.add(c); const bus = i % 4 === 0;
    box(bus ? 1.8 : 0.9, bus ? 0.6 : 0.38, 0.55, bus ? 'white' : ['red', 'white', 'carBody', 'dark'][i % 4], 0, bus ? 0.44 : 0.33, 0, {parent: c, r: 0.08});
    box(bus ? 1.6 : 0.5, bus ? 0.2 : 0.26, 0.57, 'glassDark', bus ? 0 : -0.05, bus ? 0.58 : 0.6, 0, {parent: c, r: 0.04}); cars.push(c); }

  // ── общий конструктор чаши: трибуны (Lathe, без индексов, цвет по треугольникам), торцы, наружная стена
  const crowdMat = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide});
  const profOf = (s) => { const P = [], N = 7; for (let i = 0; i <= N; i++) P.push([lerp(s.Rf, s.Rm, i / N), lerp(s.y0 + 0.15, Ym(s), i / N)]);
    for (let i = 0; i <= N; i++) P.push([lerp(s.Rm + 0.3, s.Ro, i / N), lerp(Ym(s), s.H, i / N)]); P.push([s.Ro + 0.12, s.H], [s.Ro + 0.12, s.y0 < 0 ? -0.35 : -0.1]); return P; };
  const bowls = {};
  const bowl = (key, team, base, o = {}) => {
    const s = ST[key], g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.scale.set(1, 1, s.kz); scene.add(g);
    const pr = profOf(s).map(([r, y]) => new THREE.Vector2(r, y));
    const parts = [];
    const sector = (p0, pl, parent) => {
      const geo = new THREE.LatheGeometry(pr, Math.max(4, Math.round(110 * pl / (Math.PI * 2))), p0, pl).toNonIndexed(); geo.computeVertexNormals();
      const pos = geo.attributes.position, n = pos.count, col = new Float32Array(n * 3), info = [];
      for (let i = 0; i < n; i += 3) { const yc = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, nr = Math.hypot(pos.getX(i), pos.getZ(i)) + Math.hypot(pos.getX(i + 2), pos.getZ(i + 2));
        const r = nr / 2, seat = r > s.Rf - 0.01 && r < s.Ro - 0.01 && !(Math.abs(yc - Ym(s)) < 0.02);
        info.push({f: (yc - s.y0) / (s.H - s.y0), seat, h: hash3(i, key.length, p0 * 10)}); }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = add(geo, '', 0, 0, 0, {parent, material: crowdMat}); m.userData = {info, col, geo, last: -1};
      parts.push(m);
      // торцы сектора (для подковы и разборных секторов)
      if (pl < Math.PI * 2 - 0.01) for (const a of [p0, p0 + pl]) { const sh = new THREE.Shape(); sh.moveTo(s.Rf, s.y0 - 0.05); pr.forEach((v) => sh.lineTo(v.x, v.y)); sh.lineTo(s.Rf, pr[pr.length - 1].y); sh.closePath();
        add(new THREE.ShapeGeometry(sh), 'concD', 0, 0, 0, {parent, rot: [0, a - Math.PI / 2, 0], mat: {side: THREE.DoubleSide}}); }
      return m;
    };
    const C = [new THREE.Color(base), new THREE.Color(team[0]), new THREE.Color(team[1]), new THREE.Color('#f4efe4'), new THREE.Color(Kc.P.conc)];
    const paint = (m, fill) => { const u = m.userData; if (Math.abs(u.last - fill) < 1e-4) return; u.last = fill; const tmp = new THREE.Color();
      u.info.forEach((t, k) => { let c; if (!t.seat) c = C[4]; else if (t.f < fill * 1.08 - 0.04 - t.h * 0.04) c = t.h < 0.55 ? C[1] : t.h < 0.85 ? C[2] : C[3]; else c = C[0];
        tmp.copy(c); for (let j = 0; j < 3; j++) { u.col[(k * 3 + j) * 3] = tmp.r; u.col[(k * 3 + j) * 3 + 1] = tmp.g; u.col[(k * 3 + j) * 3 + 2] = tmp.b; } });
      u.geo.attributes.color.needsUpdate = true; };
    // поле: эллипс газона, полосы стрижки, зачётные зоны цветом команды
    const field = new THREE.Group(); g.add(field);
    cyl(s.Rf + 0.1, s.Rf + 0.1, 0.12, 'turf', 0, s.y0 - 0.0, 0, {parent: field, seg: 40, cast: false});
    if (!o.cricket) { for (let i = 0; i < 8; i++) box(0.6, 0.04, 2.3 / s.kz, i % 2 ? 'turf' : 'turf2', -2.1 + i * 0.6, s.y0 + 0.08, 0, {parent: field, r: 0.005, cast: false});
      for (const sx of [-1, 1]) box(0.45, 0.05, 2.3 / s.kz, '', sx * 2.62, s.y0 + 0.085, 0, {parent: field, r: 0.005, cast: false, material: new THREE.MeshStandardMaterial({color: team[0] === '#f4efe4' ? team[1] : team[0], flatShading: true, roughness: 1})}); }
    if (o.track) add(new THREE.RingGeometry(2.9, s.Rf + 0.05, 48), 'track', 0, s.y0 + 0.09, 0, {parent: field, rot: [-Math.PI / 2, 0, 0], cast: false});
    bowls[key] = {s, g, sector, paint, parts, field};
    return bowls[key];
  };

  // №5 Огайо: подкова, открыта на юго-восток, ротонда с куполом на закрытом конце
  const o5 = bowl('o5', ['#c0392b', '#9aa1a8'], '#cfc8bc');
  { const gap = 1.3, mid = Math.PI / 2 + 0.55; o5.sector(mid + gap / 2, Math.PI * 2 - gap, o5.g);
    const a = mid + Math.PI, r = ST.o5.Ro + 0.5; cyl(0.9, 0.9, 1.9, 'conc', Math.sin(a) * r, 0.95, Math.cos(a) * r, {parent: o5.g, seg: 14});
    add(new THREE.SphereGeometry(0.95, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 'roof', Math.sin(a) * r, 1.9, Math.cos(a) * r, {parent: o5.g}); }
  // №4 Бивер: 16 секторов с зазором-проходом; секторы приезжают со «старого места» слева
  const b4 = bowl('b4', ['#f4efe4', '#2c4f8c'], '#cfc8bc');
  const secB = [];
  for (let k = 0; k < 16; k++) { const sg = new THREE.Group(); b4.g.add(sg); const a0 = k * Math.PI / 8 + 0.008; b4.sector(a0, Math.PI / 8 - 0.016, sg); secB.push(sg); }
  // №3 Мичиган: чаша в яме, снаружи низкий бортик
  const m3 = bowl('m3', ['#f2c230', '#2c4f8c'], '#cfc8bc'); m3.sector(0, Math.PI * 2, m3.g);
  // №2 Рунградо: беговая дорожка, крыша-кольцо и 16 арок-лепестков
  const r2 = bowl('r2', ['#c0392b', '#f4efe4'], '#d8d0c2', {track: true}); r2.sector(0, Math.PI * 2, r2.g);
  const arches = [];
  { const s = ST.r2, R = s.Ro - 0.45;
    for (let k = 0; k < 16; k++) { const a0 = k * Math.PI / 8, pts = [];
      for (let i = 0; i <= 12; i++) { const a = a0 + (i / 12) * Math.PI / 8, u = i / 12; pts.push(new THREE.Vector3(Math.sin(a) * R, s.H + 0.05 + 1.7 * Math.sin(u * Math.PI), Math.cos(a) * R)); }
      const ag = new THREE.Group(); r2.g.add(ag);
      Kc.tube(pts.map((v) => [v.x, v.y, v.z]), 0.13, 'roofW', {parent: ag, n: 24, rs: 6});
      // лепесток: мембрана под аркой, наклонена внутрь
      const sh = []; for (let i = 0; i <= 12; i++) { const a = a0 + (i / 12) * Math.PI / 8, u = i / 12, y = s.H + 0.05 + 1.7 * Math.sin(u * Math.PI); sh.push([Math.sin(a) * R, y, Math.cos(a) * R], [Math.sin(a) * (s.Rm + 0.5), s.H + 0.35 + 0.5 * Math.sin(u * Math.PI), Math.cos(a) * (s.Rm + 0.5)]); }
      const P = [], I = []; sh.forEach((p) => P.push(...p)); for (let i = 0; i < 12; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
      add(geo, 'roofW', 0, 0, 0, {parent: ag, mat: {side: THREE.DoubleSide}});
      arches.push(ag); } }
  // №1 Нарендра Моди: огромная чаша, крикетное поле, навес по кругу, кольцо прожекторов, колонны
  const n1 = bowl('n1', ['#2f6fd0', '#f2c230'], '#cfc8bc', {cricket: true}); n1.sector(0, Math.PI * 2, n1.g);
  const wetMat = new THREE.MeshStandardMaterial({color: '#4f7f4a', flatShading: true, roughness: 1, transparent: true, opacity: 0, depthWrite: false});
  const wet = add(new THREE.CircleGeometry(ST.n1.Rf - 0.05, 40), '', 0, 0.14, 0, {parent: n1.g, material: wetMat, rot: [-Math.PI / 2, 0, 0], cast: false, ro: 3});
  const pitch = box(0.45, 0.06, 1.25, 'pitchC', 0, 0.13, 0, {parent: n1.g, r: 0.01, cast: false});
  const wickets = []; for (const dz of [-0.55, 0.55]) wickets.push(box(0.14, 0.22, 0.04, 'white', 0, 0.25, dz, {parent: n1.g, r: 0.01}));
  add(new THREE.RingGeometry(ST.n1.Rf - 0.35, ST.n1.Rf - 0.25, 48), 'white', 0, 0.13, 0, {parent: n1.g, rot: [-Math.PI / 2, 0, 0], cast: false});
  { const s = ST.n1, pr = [new THREE.Vector2(s.Ro + 0.35, s.H + 0.95), new THREE.Vector2(s.Rm + 1.0, s.H + 0.62)];
    add(new THREE.LatheGeometry(pr, 56), 'roofW', 0, 0, 0, {parent: n1.g, mat: {side: THREE.DoubleSide}});
    for (let k = 0; k < 28; k++) { const a = k * Math.PI * 2 / 28; cyl(0.09, 0.11, 0.98, 'concD', Math.sin(a) * (s.Ro + 0.25), s.H + 0.45, Math.cos(a) * (s.Ro + 0.25), {parent: n1.g, seg: 6}); } }
  const ledMat = new THREE.MeshStandardMaterial({color: '#fff2c4', emissive: new THREE.Color('#fff2c4'), emissiveIntensity: 0.4, flatShading: true, roughness: 1});
  const led = add(new THREE.TorusGeometry(ST.n1.Rm + 1.1, 0.09, 6, 64), '', 0, ST.n1.H + 0.5, 0, {parent: n1.g, rot: [Math.PI / 2, 0, 0], material: ledMat, cast: false});
  // мачты прожекторов у американских стадионов
  for (const key of ['o5', 'b4', 'm3']) { const s = ST[key]; for (const a of [0.8, 2.35, 3.9, 5.45]) { const [x, , z] = P3(s, a, s.Ro + 0.7, 0), h = s.H + 2.4;
    cyl(0.07, 0.1, h, 'metal', x, S(x, z) + h / 2, z, {seg: 6}); box(0.7, 0.4, 0.12, 'conc', x, S(x, z) + h + 0.15, z, {r: 0.03, rot: [0, -a, 0], mat: {emissive: 1, win: 1, ei: 0.15}}); } }
  // парковки с машинами у американских стадионов
  { const r = rnd(5), carC = ['red', 'white', 'carBody', 'dark', 'jarA', 'glassDark'];
    for (const [cx, cz, w, d] of [[-6, -18.6, 9, 2.6], [10, -18.8, 9, 2.6], [26.5, -18.8, 9, 2.6], [2, -4.3, 4.5, 1.3], [18.2, -4.3, 4.6, 1.3], [35, -4.3, 4.5, 1.3]]) {
      box(w, 0.1, d, 'lot', cx, S(cx, cz) + 0.02, cz, {r: 0.02, cast: false});
      for (let i = 0; i < Math.floor(w / 0.5); i++) for (let j = 0; j < Math.floor(d / 0.65); j++) if (r() < 0.75) box(0.36, 0.2, 0.22, carC[Math.floor(r() * 6)], cx - w / 2 + 0.3 + i * 0.5, S(cx, cz) + 0.17, cz - d / 2 + 0.33 + j * 0.65, {r: 0.04, cast: false}); } }
  // деревья между стадионами и вдоль дороги
  { const r = rnd(41); let n = 0;
    for (let i = 0; i < 1500 && n < 60; i++) { const x = lerp(-66, 96, r()), z = lerp(-36, -3.6, r());
      if (Object.values(ST).some((s) => Math.hypot(x - s.x, (z - s.z) / s.kz) < s.Ro + 1.4)) continue;
      if ([[-6, -18.6, 9, 2.6], [10, -18.8, 9, 2.6], [26.5, -18.8, 9, 2.6], [2, -4.3, 4.5, 1.3], [18.2, -4.3, 4.6, 1.3], [35, -4.3, 4.5, 1.3]].some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + 0.6 && Math.abs(z - cz) < d / 2 + 0.6)) continue;
      if (x > 53 && x < 96 && z > -30 && z < -4 && r() < 0.7) continue;
      tree(x, S(x, z) - 0.03, z, 0.6 + r() * 0.3, 0.42 + r() * 0.2, n + 300); n++; } }
  // Ахмедабад вокруг Моди (справа от ряда — №1 в конце, перелёты короче): пёстрые дома с плоскими крышами
  const winsMat = {emissive: 1, win: 1, ei: 0.7};
  { const r = rnd(21); let n = 0;
    for (let i = 0; i < 3000 && n < 44; i++) {
      const x = lerp(54, 97, r()), z = lerp(-36, -4.2, r()), w = 1.2 + r() * 1.1, d = 1.2 + r() * 1.0, h = 0.8 + r() * 1.4;
      if (Math.hypot(x - XC, z - ZC) < ST.n1.Ro + 1.5 + w * 0.7) continue; if (x < 52.5 + w) continue;
      const y0 = S(x, z); box(w, h, d, ['hA', 'hB', 'hC', 'hD', 'hE'][n % 5], x, y0 + h / 2 - 0.05, z, {r: 0.04}); box(w + 0.08, 0.12, d + 0.08, 'white', x, y0 + h, z, {r: 0.02});
      for (let c = 0; c < Math.max(1, Math.floor(w / 0.6)); c++) if (hash3(n, c, 2) > 0.3) box(0.26, 0.32, 0.05, 'glass', x - w / 2 + 0.4 + c * 0.6, y0 + h * 0.55, z + d / 2 + 0.03, {r: 0.01, cast: false, mat: winsMat});
      n++; } }
  // жёлтая рулетка глубины Мичигана: от уровня земли до поля
  const tapeM = new THREE.Mesh((() => { const g = new THREE.PlaneGeometry(0.22, 1); g.translate(0, -0.5, 0); return g; })(), new THREE.MeshBasicMaterial({color: '#ffd23a'}));
  tapeM.position.set(ST.m3.x - 1.75, 0.0, Z + 1.5); tapeM.renderOrder = 6; scene.add(tapeM);
  const tapeCap = box(0.55, 0.1, 0.1, 'dark', ST.m3.x - 1.75, 0.05, Z + 1.5, {r: 0.02, cast: false});
  // дождевая туча и струи над Моди
  const rainCloud = new THREE.Group(); scene.add(rainCloud); rainCloud.position.set(XC, 9, ZC);
  { const r = rnd(9); for (let i = 0; i < 9; i++) add(blob(1.6 + r() * 0.9, 90 + i, 0.14, 1.3, 1.3, 0.6, 1), 'rainC', lerp(-6, 6, r()), r() * 0.6, lerp(-5, 5, r()), {parent: rainCloud, cast: false, recv: false}); }
  const rainMat = new THREE.MeshBasicMaterial({color: '#cfe0f2', transparent: true, opacity: 0.55, depthWrite: false});
  const drops = [], dropG = new THREE.BoxGeometry(0.06, 0.9, 0.06); { const r = rnd(11); for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(dropG, rainMat); m.userData = {x: lerp(-7, 7, r()), z: lerp(-6, 6, r()), ph: r()}; m.renderOrder = 7; scene.add(m); drops.push(m); } }
  const clouds = [cloud(sky, -24, 30, -50, 3.0, 51), cloud(sky, 12, 34, -60, 3.5, 52), cloud(sky, 36, 27, -46, 2.2, 53), cloud(sky, -44, 38, -70, 4.0, 54), cloud(sky, 60, 32, -64, 3.0, 55)];

  // q: o5/b4/m3/r2/n1 — 0..1 рост (b4 — секторы приезжают), *f — зрители, gap — подсветка подковы; mt — рулетка Мичигана;
  // arc — арки Рунградо; ck — крикет; rain — дождь 0..1; dry — газон сохнет; led — прожекторы
  const grow = (key, v) => { const b = bowls[key], gr = sm(v); b.g.visible = gr > 0.003; b.g.scale.y = Math.max(0.001, gr); };
  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    grow('o5', q.o5 ?? 0); grow('m3', q.m3 ?? 0); grow('r2', q.r2 ?? 0); grow('n1', q.n1 ?? 0);
    // Бивер: поле сразу, секторы по очереди едут со старого места (слева) и опускаются на место
    { const v = q.b4 ?? 0, b = bowls.b4; b.g.visible = v > 0.003; b.g.scale.y = 1; b.field.scale.y = Math.max(0.001, sm(v * 8));
      secB.forEach((sg, k) => { const u = sm((v * 1.25 - 0.05 - k * 0.0125 * 4.5) / 0.32); sg.visible = u > 0.001; sg.position.set(0, 7 * (1 - u) * (1 - u), 0); }); }
    for (const key of ['o5', 'b4', 'm3', 'r2', 'n1']) { const f = sm(q[key + 'f'] ?? 0); bowls[key].parts.forEach((m) => bowls[key].paint(m, f)); }
    const mt = sm(q.mt ?? 0), depth = 0 - ST.m3.y0 - 0.1; tapeM.scale.y = Math.max(0.001, depth * mt); tapeM.visible = tapeCap.visible = mt > 0.005;
    const ar = q.arc ?? 0; arches.forEach((ag, k) => { const u = sm(ar * 2.2 - k * 0.075); ag.visible = u > 0.003; ag.scale.set(1, Math.max(0.001, u), 1); });
    const ck = sm(q.ck ?? 0); pitch.visible = ck > 0.003; pitch.scale.set(Math.max(0.001, ck), 1, Math.max(0.001, ck)); wickets.forEach((w) => { w.visible = ck > 0.5; w.scale.y = Math.max(0.001, sm((ck - 0.5) / 0.5)); });
    const rn = q.rain ?? 0; rainCloud.visible = rn > 0.003 && rn < 0.999; rainCloud.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * sm(rn * 3))); rainCloud.position.y = 9 + 3 * (1 - sm(rn * 3)) + 6 * sm((rn - 0.7) / 0.3); rainCloud.position.x = XC + 30 * sm((rn - 0.7) / 0.3);
    const ri = sm(rn * 3) * (1 - sm((rn - 0.75) / 0.25));
    drops.forEach((m) => { const u = ((t * 0.9 + m.userData.ph) % 1 + 1) % 1; m.position.set(XC + m.userData.x - u * 0.8, 8.4 - u * 8.2, ZC + m.userData.z); m.rotation.z = 0.1; m.visible = ri > 0.02 && u > 0.04 && u < 0.96; });
    rainMat.opacity = 0.55 * ri;
    wetMat.opacity = 0.85 * Math.min(sm(rn * 2.2), 1 - sm(q.dry ?? 0)); wet.visible = wetMat.opacity > 0.005;
    ledMat.emissiveIntensity = 0.4 + 3.0 * sm(q.led ?? 0);
    cars.forEach((c, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.03 + i * 0.11) % 1 + 1) % 1; c.position.set(15 + dir * lerp(-83, 83, u), 0.08, -1.8 + dir * 0.75); c.rotation.y = dir > 0 ? 0 : Math.PI; });
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
