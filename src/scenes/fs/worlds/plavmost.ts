// @ts-nocheck
// Мир «Плавучий мост» (23.12, «Минута знаний!»). 1 ед. = 4 м. Мост Эвергрин-Пойнт (Сиэтл, озеро Вашингтон): ось моста вдоль −z,
// постоянный разрез по z=0 поперёк моста: передний понтон в сечении (отсеки 4×2), вода и дно озера срезом (ил, глина, песок, камень).
// Над понтонами — колонны и настил с машинами, дальний берег с елями, небоскрёбы и Спейс-Нидл, гора Рейнир.
// q: t, lvl (уровень озера, ±0.15), sink (0..1 мост осел), fill (0..1 отсеки залиты по очереди), alarm (датчики красные), sens (датчики видны),
//    pump (стрелка откачки), up (стрелки «вода выталкивает»), cab (0..1 якоря опускаются на тросах), ruler (0..1 рейка глубины),
//    pile (0..1 свая уходит в ил), pileA (прозрачность призрака сваи), hl (0..1 понтоны подсвечиваются по очереди), tape (0..1 рулетка вдоль понтона),
//    boat (0..1 яхта), cars (1 — машины едут)
import * as THREE from 'three';
import {makeKit, cutFace, ground, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.5;
const cl = (v) => Math.min(1, Math.max(0, v));
const PW = 5.75, PT = 0.55, PB = -1.55, PL = 27.5, PG = 0.25, NP = 19, DY = 2.0, DT = 2.3, DW = 7.2;
const BL = NP * (PL + PG);
const zc = (i) => -(i * (PL + PG) + PL / 2);
const LX = 118;
// дно: −16 в середине, к берегам и к дальнему концу поднимается до +1.2
const bed = (x, z) => {
  const e = Math.max(sm((Math.abs(x) - 82) / 36), sm((-z - 490) / 37));
  return lerp(-16 + 1.0 * (vnoise(x * 0.03, 0.5, z * 0.03) - 0.5), 1.2, e);
};
const bank = (x, z) => 1.2 + 2.2 * vnoise(x * 0.02, 1.5, z * 0.02) * sm((Math.abs(x) - LX) / 40);
const AX = 15, NA = 5;

export const T = {
  bridge: [0, DT + 0.3, -30], pont: [-2.2, -0.6, 0.06], cells: [1.4, -0.4, 0.06], silt: [-30, -17.2, 0.05], depth: [8.2, -14.5, 0.3],
  anchor: [-AX, -15.2, zc(0)], cable: [-8.5, -8, zc(0)], deck: [1.5, DT + 0.4, -8], city: [-20, 20, -560], sensor: [-2.2, 0.15, 0.08],
  water: [-20, -6, 0.05], pile: [-9, 1, 0.45], lake: [-40, 0.2, -60],
};
export const CAMS = {
  start: {pos: [-7, 3, 15], look: [0, -1.5, -3], fov: 50},
  start2: {pos: [-6, 2.4, 13.5], look: [0, -1.8, -3], fov: 50},
  deep: {pos: [-4, 3, 34], look: [-1, -9, -2], fov: 52},
  pile: {pos: [-14, 2, 27], look: [-8, -8, 0], fov: 52},
  side: {pos: [-17, 9, 16], look: [0, 1, -60], fov: 50},
  pont: {pos: [5, 1.8, 13], look: [-0.5, -0.2, -4], fov: 48},
  cells: {pos: [1.2, 0.2, 9], look: [0, -0.4, 0], fov: 46},
  level: {pos: [7, 1.0, 12], look: [0, 0.6, -6], fov: 48},
  pontW: {pos: [-6, 2.4, 17], look: [0, -0.6, -3], fov: 50},
  along: {pos: [-5.5, 4.2, 6], look: [0, 3, -70], fov: 50},
  cover: {pos: [-9, 3.2, 20], look: [0, -0.8, -5], fov: 48},
  midStart: {pos: [-25.81, 1, 34.86], look: [0, -6, -2], fov: 52},
  midEnd: {pos: [18.61, 4, 38.97], look: [0, -6, -2], fov: 52},
  finStart: {pos: [12.0, 4.5, 17.78], look: [0, -1.5, -3], fov: 50},
};
export const ORBITS = {
  mid: {c: [0, -6, -2], r: [45, 45], h: [7, 10], a: [-35, 24.43], fov: 52},
  fin: {c: [0, -1.5, -3], r: [24, 19.31], h: [6, 4.5], a: [30, -21.25], fov: 50},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

export function build(scene, sky) {
  const K = makeKit(scene, {silt: '#8a7a5c', clay: '#c98a5e', sand: '#e9cf98', rock: '#7d8399', pont: '#cfcac0', pontHi: '#f1d77c', pontE: '#a9a397',
    cellAir: '#efe7d6', cellW: '#3f86b8', lvl: '#f2c230', grass: '#86b45a', deckC: '#b9b4aa', lineY: '#f2c230', cable: '#3a3f4a', sensG: '#5fd06a', sensR: '#ff4a3a',
    towerA: '#9fb4c8', towerB: '#c8ccd2', towerC: '#7f95ad', needle: '#e8e4dc', rainier: '#9aa6b8', boatW: '#f4f1ea', sail: '#fbf7ea', boatR: '#c9463a', roofD: '#4a4f57'});
  const {add, box, cyl, fir, cloud, M} = K;
  const DS = {side: THREE.DoubleSide};
  const X0 = -220, X1 = 220;
  // ── дно озера и берега
  const S0 = (x) => (Math.abs(x) < LX ? bed(x, 0) : bank(x, 0));
  const B = [S0, (x) => Math.min(S0(x) - 0.4, -19.5 + 0.4 * Math.sin(x * 0.11)), (x) => -23.5 + 0.5 * Math.sin(x * 0.07 + 1), (x) => -27 + 0.4 * Math.sin(x * 0.05), () => -34];
  cutFace(K, ['silt', 'clay', 'sand', 'rock'], (k, x) => B[k](x), X0, X1, []);
  ground(K, bed, 'silt', -LX, LX, -BL - 4, 4).receiveShadow = false;
  ground(K, bank, 'grass', X0, -LX, -620, 5);
  ground(K, bank, 'grass', LX, X1, -620, 5);
  { const m = ground(K, (x, z) => 1.2 + 1.8 * vnoise(x * 0.03, 2.5, z * 0.03) * sm(-z / 30), 'grass', -LX - 1, LX + 1, -90, 4); m.position.z = -BL - 4; }
  // ── вода: срез спереди по профилю дна + поверхность
  const wM = new THREE.MeshStandardMaterial({color: '#3f86b0', transparent: true, opacity: 0.5, roughness: 0.35, depthWrite: false, side: THREE.DoubleSide});
  const wT = new THREE.MeshStandardMaterial({color: '#5d9fc4', transparent: true, opacity: 0.82, roughness: 0.28, depthWrite: false, side: THREE.DoubleSide});
  const wf = new THREE.Group(); scene.add(wf);
  { const P = [], N = []; for (let x = -LX; x < LX - 1e-6; x += 1) { const a = x, b = x + 1, ya = Math.min(-0.02, bed(a, 0)), yb = Math.min(-0.02, bed(b, 0));
      for (const [u, y] of [[a, ya], [b, yb], [b, 0], [a, ya], [b, 0], [a, 0]]) { P.push(u, y, 0.03); N.push(0, 0, 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    const o = new THREE.Mesh(g, wM); o.renderOrder = 5; wf.add(o); }
  const wtop = new THREE.Mesh(new THREE.PlaneGeometry(2 * LX, BL + 4), wT); wtop.rotation.x = -Math.PI / 2; wtop.position.set(0, 0, -(BL + 4) / 2); wtop.renderOrder = 6; wf.add(wtop);
  // ── мост (всё, что плавает) в группе br
  const br = new THREE.Group(); scene.add(br);
  const ponts = [];
  for (let i = 0; i < NP; i++) ponts.push(box(PW, PT - PB, PL, 'pont', 0, (PT + PB) / 2, zc(i), {parent: br, r: 0.08}));
  // боковые малые понтоны под широким настилом
  for (let i = 0; i < NP; i++) for (const s of [-1, 1]) box(0.9, 1.2, PL * 0.8, 'pontE', s * (PW / 2 + 0.6), -0.15, zc(i), {parent: br, r: 0.06});
  // колонны и настил
  for (let z = -2.5; z > -BL + 1; z -= 5.5) for (const x of [-2.2, 2.2]) box(0.5, DY - PT, 0.5, 'concrete', x, (DY + PT) / 2, z, {parent: br, r: 0.04});
  box(DW, DT - DY, BL + 30, 'deckC', 0, (DY + DT) / 2, -(BL + 30) / 2, {parent: br, r: 0.04});
  box(DW - 0.3, 0.06, BL + 30, 'asphalt', 0, DT + 0.03, -(BL + 30) / 2 - 0.02, {parent: br, r: 0.02, cast: false});
  for (const x of [-DW / 2 + 0.12, 0, DW / 2 - 0.12]) box(x ? 0.22 : 0.3, 0.28, BL + 30, 'concrete', x, DT + 0.2, -(BL + 30) / 2 - 0.04, {parent: br, r: 0.04});
  for (let z = -6; z > -BL; z -= 33) for (const s of [-1, 1]) { box(0.12, 2.2, 0.12, 'dark', s * (DW / 2 - 0.12), DT + 1.4, z, {parent: br, r: 0.02});
    box(0.9, 0.14, 0.3, 'lamp', s * (DW / 2 - 0.5), DT + 2.5, z, {parent: br, r: 0.04, mat: {emissive: 1, win: 1, ei: 0.5}, cast: false}); }
  // ── сечение переднего понтона: отсеки 4×2, стенки, вода в отсеках, датчики
  const ZS = 0.05, IW = PW - 0.3, IH = PT - PB - 0.3, NCX = 4, NCY = 2, cw = IW / NCX, ch = IH / NCY;
  add(new THREE.PlaneGeometry(IW, IH), 'cellAir', 0, (PT + PB) / 2, ZS, {parent: br, cast: false});
  for (const [w, h, x, y] of [[PW, 0.15, 0, PT - 0.075], [PW, 0.15, 0, PB + 0.075], [0.15, PT - PB, -PW / 2 + 0.075, (PT + PB) / 2], [0.15, PT - PB, PW / 2 - 0.075, (PT + PB) / 2]])
    box(w, h, 0.1, 'pontE', x, y, ZS + 0.04, {parent: br, r: 0.02, cast: false});
  for (let k = 1; k < NCX; k++) box(0.1, IH, 0.08, 'pontE', -IW / 2 + k * cw, (PT + PB) / 2, ZS + 0.03, {parent: br, r: 0.02, cast: false});
  box(IW, 0.1, 0.08, 'pontE', 0, (PT + PB) / 2, ZS + 0.03, {parent: br, r: 0.02, cast: false});
  const cells = [], sG = [], sR = [];
  { const order = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [2, 1], [3, 0], [3, 1]];
    for (const [cx, cy] of order) { const x = -IW / 2 + (cx + 0.5) * cw, y0 = PB + 0.15 + cy * ch;
      const m = add(new THREE.PlaneGeometry(cw - 0.12, 1), 'cellW', x, y0, ZS + 0.015, {parent: br, cast: false}); m.userData = {y0, h: ch - 0.12}; cells.push(m);
      sG.push(add(new THREE.BoxGeometry(0.16, 0.16, 0.06), 'sensG', x + cw / 2 - 0.2, y0 + ch - 0.25, ZS + 0.06, {parent: br, cast: false, mat: {emissive: 1, ei: 1.2}}));
      sR.push(add(new THREE.BoxGeometry(0.17, 0.17, 0.06), 'sensR', x + cw / 2 - 0.2, y0 + ch - 0.25, ZS + 0.065, {parent: br, cast: false, mat: {emissive: 1, ei: 1.6}})); } }
  // стрелки: выталкивающая сила (снизу вверх), откачка (из отсека вверх)
  const ups = [];
  for (const x of [-1.9, 0, 1.9]) { const g = new THREE.Group(); g.position.set(x, PB - 2.9, 0.2); g.rotation.z = Math.PI / 2; br.add(g); add(arrowGeo(2.4, 1.0), 'lvl', 0, 0, 0, {parent: g, cast: false, mat: DS}); ups.push(g); }
  const pumpA = new THREE.Group(); pumpA.position.set(-IW / 2 + 0.5 * cw, PB + 0.3, 0.2); pumpA.rotation.z = Math.PI / 2; br.add(pumpA);
  add(arrowGeo(2.6, 0.7), 'pipe', 0, 0, 0, {parent: pumpA, cast: false, mat: DS});
  // рулетка вдоль борта переднего понтона
  const tape = box(0.1, 0.16, 1, 'lineY', -PW / 2 - 0.08, PT - 0.25, -0.5, {parent: br, r: 0.02, cast: false});
  // ── якоря на тросах (5 понтонов × 2 стороны)
  const anchors = [];
  for (let i = 0; i < NA; i++) for (const s of [-1, 1]) {
    const z = zc(i), ax = s * AX, ay = bed(ax, z) + 0.45;
    const a = box(2.2, 1.1, 2.2, 'concreteCut', ax, ay, z, {r: 0.1});
    const c = cyl(0.07, 0.07, 1, 'cable', 0, 0, 0, {seg: 6, cast: false});
    anchors.push({a, c, s, z, ax, ay});
  }
  // ── рейка глубины
  const RX = 8, RB = bed(RX, 0);
  const rul = box(0.22, 1, 0.1, 'lineY', RX, 0, 0.3, {r: 0.02, cast: false});
  const ticks = []; for (let d = 2.5; d < -RB; d += 2.5) ticks.push(box(0.7, 0.1, 0.1, 'lineY', RX, -d, 0.32, {r: 0.02, cast: false}));
  // ── свая-«призрак»: над илом непрозрачная, в иле — полупрозрачная
  const PX = -9, PS = bed(PX, 0);
  const pileTop = box(0.9, 1, 0.5, 'concrete', PX, 0, 0.45, {r: 0.05, cast: false});
  const pgM = new THREE.MeshStandardMaterial({color: '#cfcac0', transparent: true, opacity: 0.45, depthWrite: false, flatShading: true});
  const pileLow = add(K.rbox(0.9, 1, 0.5, 0.05), 'concrete', PX, 0, 0.45, {material: pgM, cast: false, ro: 7});
  // ── машины
  const r = rnd(7), CC = ['carBody', 'boatR', 'white', 'towerC', 'lineY', 'dark'], cars = [];
  for (let i = 0; i < 18; i++) { const g = new THREE.Group(); br.add(g); const c = CC[i % CC.length];
    box(0.5, 0.26, 1.1, c, 0, 0.2, 0, {parent: g, r: 0.06}); box(0.44, 0.2, 0.55, 'glassDark', 0, 0.42, 0.05, {parent: g, r: 0.05});
    cars.push({g, lane: [-2.5, -1.3, 1.3, 2.5][i % 4], off: r() * 500}); }
  // ── дальний берег: ели, город, Спейс-Нидл, Рейнир
  const fr = rnd(11);
  for (let i = 0; i < 70; i++) { const s = fr() < 0.5 ? -1 : 1, x = s * (LX + 4 + fr() * 50), z = -10 - fr() * 560; fir(x, bank(x, z) - 0.1, z, 2.2 + fr() * 1.6); }
  for (let i = 0; i < 26; i++) { const x = -110 + fr() * 220, z = -BL - 10 - fr() * 40; if (Math.abs(x) < 6) continue; fir(x, 2.0, z, 2.4 + fr() * 1.4); }
  { const TW = [[-62, 18, 5], [-54, 30, 6], [-46, 24, 5], [-39, 40, 6.5], [-31, 34, 5.5], [-23, 46, 7], [-15, 28, 5], [-8, 36, 6], [9, 22, 5], [16, 31, 5.5], [23, 19, 5]];
    TW.forEach(([x, h, w], i) => { const z = -BL - 48 - (i % 3) * 6, c = ['towerA', 'towerB', 'towerC'][i % 3];
      box(w, h, w, c, x, 2 + h / 2, z, {r: 0.1}); box(w * 0.4, h * 0.92, 0.1, 'glassDark', x - w * 0.18, 2 + h * 0.48, z + w / 2 + 0.06, {r: 0.02, cast: false});
      box(w * 0.86, 0.8, w * 0.86, 'roofD', x, 2.4 + h, z, {r: 0.05}); });
    const nx = 34, nz = -BL - 36; cyl(0.45, 0.9, 36, 'needle', nx, 20, nz, {seg: 10}); cyl(3.6, 2.2, 1.6, 'needle', nx, 38.4, nz, {seg: 16}); cyl(3.8, 3.8, 0.4, 'roofD', nx, 39.4, nz, {seg: 16});
    cyl(0.12, 0.3, 4, 'needle', nx, 41.6, nz, {seg: 6});
    add(new THREE.ConeGeometry(70, 42, 9), 'rainier', 95, 20, -590, {cast: false}); add(new THREE.ConeGeometry(30, 18, 9), 'snow', 95, 32, -590, {cast: false}); }
  // ── яхта
  const boat = new THREE.Group(); scene.add(boat);
  { box(0.9, 0.4, 3, 'boatW', 0, 0.1, 0, {parent: boat, r: 0.15}); cyl(0.05, 0.05, 4.2, 'dark', 0, 2.3, 0.2, {parent: boat, seg: 6});
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 3.8); s.lineTo(-1.8, 0); s.closePath(); const sg = new THREE.ShapeGeometry(s); sg.rotateY(Math.PI / 2);
    add(sg, 'sail', 0.04, 0.4, 0.2, {parent: boat, mat: DS, cast: false}); }
  // ── облака
  const clouds = [cloud(sky, -40, 46, -260, 5, 71), cloud(sky, 30, 52, -320, 5.6, 72), cloud(sky, 80, 44, -280, 4.4, 73), cloud(sky, -90, 40, -300, 4.8, 74)];

  const animate = (q) => {
    const t = q.t ?? 0, lvl = q.lvl ?? 0, sink = sm(q.sink ?? 0), fill = cl(q.fill ?? 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.08 * i); });
    wf.position.y = lvl;
    br.position.y = lvl - 0.9 * sink + 0.03 * Math.sin(t * 0.9);
    br.rotation.z = 0.004 * Math.sin(t * 0.7);
    // отсеки
    const al = q.alarm ?? 0, sens = q.sens ?? 0, blink = Math.sin(t * 9) > -0.3;
    cells.forEach((m, i) => { const f = cl(fill * cells.length - i); m.visible = f > 0.01; m.scale.y = Math.max(0.01, f * m.userData.h); m.position.y = m.userData.y0 + 0.06 + f * m.userData.h / 2;
      const red = al > 0.5 && f > 0.05 && blink; sR[i].visible = red && sens > 0.5; sG[i].visible = !red && sens > 0.5; });
    // стрелки
    const u = sm(q.up ?? 0); ups.forEach((g, i) => { g.visible = u > 0.01; g.scale.setScalar(Math.max(0.01, u)); g.position.y = PB - 2.9 + 0.35 * ((t * 0.7 + i * 0.33) % 1); });
    const pp = sm(q.pump ?? 0); pumpA.visible = pp > 0.01; pumpA.scale.setScalar(Math.max(0.01, pp)); pumpA.position.y = PB + 0.3 + 0.25 * ((t * 1.1) % 1);
    const tp = sm(q.tape ?? 0); tape.visible = tp > 0.01; tape.scale.z = Math.max(0.01, PL * tp); tape.position.z = -PL * tp / 2;
    // подсветка понтонов по очереди
    const hl = q.hl ?? 0; ponts.forEach((m, i) => { const lit = hl <= 1 ? hl > 0 && i / NP < hl : i / NP >= hl - 1 && hl < 2; m.material = M(lit ? 'pontHi' : 'pont'); });
    // якоря
    const cb = cl(q.cab ?? 0), by = br.position.y;
    anchors.forEach((o, i) => { const k = sm(cl(cb * 1.6 - (i >> 1) * 0.15));
      const px = o.s * (PW / 2 + 1.05), py = by - 0.6, ex = lerp(px, o.ax, k), ey = lerp(py, o.ay + 0.45, k);
      o.a.visible = o.c.visible = k > 0.01; o.a.position.set(ex, ey - 0.45, o.z);
      const dx = ex - px, dy = ey - py, L = Math.max(0.01, Math.hypot(dx, dy));
      o.c.scale.set(1, L, 1); o.c.position.set((px + ex) / 2, (py + ey) / 2, o.z); o.c.rotation.set(0, 0, Math.atan2(dy, dx) - Math.PI / 2); });
    // рейка
    const rr = sm(q.ruler ?? 0), RL = Math.max(0.01, -RB * rr); rul.visible = rr > 0.01; rul.scale.y = RL; rul.position.y = lvl - RL / 2;
    ticks.forEach((m, i) => { m.visible = rr > 0.01 && (i + 1) * 2.5 < RL; m.position.y = lvl - (i + 1) * 2.5; });
    // свая
    const pl = q.pile ?? 0, pa = q.pileA ?? 1; const pon = pl > 0.005;
    { const bot = lerp(3, PS - 15, sm(pl)), top = bot + 12;
      const a0 = Math.max(bot, PS), a1 = top; pileTop.visible = pon && a1 - a0 > 0.02; pileTop.scale.y = Math.max(0.01, a1 - a0); pileTop.position.y = (a0 + a1) / 2;
      const b0 = bot, b1 = Math.min(top, PS); pileLow.visible = pon && b1 - b0 > 0.02 && pa > 0.01; pileLow.scale.y = Math.max(0.01, b1 - b0); pileLow.position.y = (b0 + b1) / 2; pgM.opacity = 0.45 * pa; }
    // машины
    const cv = q.cars ?? 1;
    cars.forEach((c) => { const toward = c.lane < 0, d = ((t * 6 * cv + c.off) % 500 + 500) % 500, z = toward ? -500 + d : -d - 1;
      const f = cl((-z - 0.8) / 2.5) * cl((505 + z) / 15); c.g.visible = f > 0.02; c.g.scale.setScalar(Math.max(0.02, f)); c.g.position.set(c.lane, DT + 0.06, z); c.g.rotation.y = toward ? 0 : Math.PI; });
    // яхта
    const bp = q.boat ?? -1; boat.visible = bp >= 0 && bp <= 1; boat.position.set(-34 + 6 * bp, lvl + 0.15, -40 - 70 * bp); boat.rotation.y = 0.12; boat.rotation.z = 0.04 * Math.sin(t * 1.3);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
