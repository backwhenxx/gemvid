// @ts-nocheck
// Мир «Топ-5 самых высоких дымовых труб» (30.11, копия bashni): степь с посёлками (1 ед. = 25 м), пять труб в ряд у своих станций — растёт, дым, лента.
// Митчелл 367,6 · Березовская ГРЭС 370 · Кеннекотт 370,4 · Инко Суперстэк 380 (в 2025 срезали 35 м — кран снимает верх) · Экибастуз ГРЭС-2 419,7 + Эйфелева башня 330.
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

const K = 1 / 25, Z = -6;
export function S(x, z) { return 0.05 * Math.sin(x * 0.3 + z * 0.2) * sm((-z - 2) / 4) + 1.5 * sm((-z - 26) / 12); }
const B = [(x) => S(x, 0), (x) => S(x, 0) - 0.4, (x) => -1.6 - 0.1 * Math.sin(x * 0.7), (x) => -4.4 + 0.3 * Math.sin(x * 0.3), (x) => -11 + 0.4 * Math.sin(x * 0.2), () => -32];
const LAYERS = ['asphalt', 'gravel', 'clay', 'rock', 'deep'];
export const TOWERS = [
  {key: 'b5', x: -28, h: 367.6 * K, rb: 1.15, rt: 0.55, st: 'rw'},
  {key: 'b4', x: -14, h: 370 * K, rb: 1.35, rt: 0.6, st: 'top'},
  {key: 'b3', x: 0, h: 370.4 * K, rb: 1.05, rt: 0.6, st: 'plain'},
  {key: 'b2', x: 14, h: 380 * K, rb: 1.1, rt: 0.62, st: 'plain'},
  {key: 'b1', x: 28, h: 419.7 * K, rb: 1.5, rt: 0.56, st: 'rw'},
];
const tip = (t) => [t.x, t.h - 0.3, Z + 0.4];
export const T = {b5: tip(TOWERS[0]), b4: tip(TOWERS[1]), b3: tip(TOWERS[2]), b2: tip(TOWERS[3]), b1: tip(TOWERS[4]),
  plant5: [-33, 2.0, Z + 1.9], m4: [-14, 6, Z + 1.4], m3: [0, 9, Z + 1], m2: [14, 6, Z + 1.2], slag: [4.6, 0.9, Z + 1.5], cut: [14, 380 * K - 0.7, Z + 0.6], piece: [17.6, 0.9, Z + 1.2], eif: [36, 9, Z + 0.4], base1: [28, 1.5, Z + 1.5]};
const cam = (x, y, d) => ({pos: [x + 5, y + 1.5, d], look: [x, y, Z], fov: 40});
export const CAMS = {
  hook: {pos: [39, 9, 23], look: [32.5, 10.5, Z], fov: 40},
  hook2: {pos: [37.5, 10, 27], look: [32, 10, Z], fov: 40},
  b5: cam(-28, 8, 30), b4: cam(-14, 8, 31), b3: cam(0, 8, 31), b2: cam(14, 8.5, 32), b2cut: {pos: [19, 13, 24], look: [15.5, 10.5, Z], fov: 40}, b1: cam(30, 9, 34),
  wide: {pos: [31, 12, 46], look: [29, 9, Z], fov: 40},
  cover: {pos: [33, 11, 38], look: [30.5, 9.5, Z], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {asphalt: '#6f7177', gravel: '#9a948c', clay: '#c98a5c', rock: '#8a8fa6', deep: '#77707c',     grass: '#b3b86a', pearl: '#b8635a', skyW: '#dfe3e6', concrete: '#cfc8bc', smoke: '#e4e0d8', stripeR: '#c4504a', stripeW: '#ece6da', soot: '#3a3a3e', coal: '#34343a', slagC: '#b0703e', hallA: '#c9b08e', hallB: '#a9b4be', eiffel: '#8a5f45', yellowK: '#e8b23a', cloudDark: '#7d8290', glassA: '#7fa3c4', glassB: '#9cb7cf', glassC: '#6e93b5', pier: '#d9d4cb', stoneW: '#e2d6bf', greenR: '#4f8f6a', gold: '#d8b04a', clockF: '#f4efe2', crane: '#e0a83a', core: '#a8a49c', bldA: '#d8c7ad', bldB: '#c4ccd4', bldC: '#e6d9c3'});
  const {add, box, cyl, blob, tree, cloud, smoke} = Kc;
  cutFace(Kc, LAYERS, (k, x) => B[k](x), -60, 60, []);
  ground(Kc, S, 'grass', -60, 60, -40, 1.2);
  hills(Kc, 'hillMid', -39.5, -80, (x, z) => S(x, -40) - 0.3 + 6 * sm((-z - 40) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(Kc, 'hillFar', -76, -170, (x, z) => 4 + 16 * sm((-z - 76) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  { const r = rnd(3); for (let i = 0; i < 22; i++) { const x = lerp(-56, 56, r()), y = lerp(-9, -1.8, r()), rr = 0.2 + r() * 0.35; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); } }
  // проспект и поперечные улицы (поверх травы на 0.12)
  box(120, 0.12, 3.2, 'asphalt', 0, 0.08, -1.8, {r: 0.02, cast: false}); for (let x = -58; x < 58; x += 2.4) box(1.1, 0.03, 0.14, 'white', x, 0.155, -1.8, {cast: false});
  for (const x of [-35, -21, -7, 7, 21, 35]) box(2.4, 0.1, 30, 'asphalt', x, 0.07, -18, {r: 0.02, cast: false});
  const cars = []; for (let i = 0; i < 10; i++) { const c = new THREE.Group(); scene.add(c); box(0.9, 0.38, 0.5, ['red', 'white', 'blue', 'yellowCar', 'dark'][i % 5], 0, 0.33, 0, {parent: c, r: 0.08}); box(0.5, 0.26, 0.45, 'glassDark', -0.05, 0.6, 0, {parent: c, r: 0.06}); cars.push(c); }

  // кварталы с окнами (не ближе 3 к башням)
  const winsMat = {emissive: 1, win: 1, ei: 0.7};
  { const r = rnd(21); let n = 0;
    for (let i = 0; i < 1500 && n < 60; i++) {
      const x = lerp(-56, 56, r()), z = lerp(-36, -3.6, r()), w = 1.8 + r() * 1.6, d = 1.8 + r() * 1.4, h = 1.5 + r() * 5.5 * (1 - 0.3 * sm(-z / 30));
      if (Math.abs(x - 36) < 4.5 + w / 2 && z > -12) continue;
      if (TOWERS.some((t) => Math.abs(t.x - x) < 7.5 + w / 2 && Math.abs(Z - z) < 5.5 + d / 2)) continue;
      if ([-35, -21, -7, 7, 21, 35].some((sx) => Math.abs(sx - x) < 1.3 + w / 2)) continue;
      if (Math.abs(z + 1.8) < 1.7 + d / 2) continue;
      const y0 = S(x, z); box(w, h, d, ['bldA', 'bldB', 'bldC'][n % 3], x, y0 + h / 2, z, {r: 0.05}); box(w + 0.1, 0.18, d + 0.1, 'stone', x, y0 + h + 0.05, z, {r: 0.03});
      const fl = Math.floor((h - 0.6) / 0.8), cols = Math.max(1, Math.floor((w - 0.4) / 0.6));
      for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) if (hash3(n, f, c) > 0.25) box(0.32, 0.4, 0.06, 'glass', x - (cols - 1) * 0.3 + c * 0.6, y0 + 0.8 + f * 0.8, z + d / 2 + 0.03, {r: 0.01, cast: false, mat: winsMat});
      n++;
    } }
  { const r = rnd(31); for (let i = 0, n = 0; i < 300 && n < 34; i++) { const x = lerp(-56, 56, r()), z = lerp(-4.2, -0.6, r()); if (Math.abs(z + 1.8) < 1.9) continue; tree(x, S(x, z) - 0.03, z, 0.6 + r() * 0.3, 0.45 + r() * 0.2, n + 300); n++; } }

  // ── пять труб у своих станций; труба растёт снизу (scale.y), потом дым и лента
  const towers = {}, smokes = {};
  const mk = (t) => { const g = new THREE.Group(); g.position.set(t.x, S(t.x, Z), Z); scene.add(g); towers[t.key] = g; return g; };
  // станция: машинный зал с окнами-лентами, котельная, угольный склад или шлак
  const plant = (x, z, w, role, seed, pile) => {
    const y0 = S(x, z), h = 2.4, d = 3.2;
    box(w, h, d, role, x, y0 + h / 2, z, {r: 0.05}); box(w + 0.12, 0.2, d + 0.12, 'stone', x, y0 + h + 0.08, z, {r: 0.03});
    for (let i = 0; i < Math.floor((w - 0.6) / 0.9); i++) box(0.5, 1.1, 0.06, 'glass', x - w / 2 + 0.75 + i * 0.9, y0 + 1.35, z + d / 2 + 0.035, {r: 0.01, cast: false, mat: winsMat});
    box(w * 0.45, 3.6, 2.4, role === 'hallA' ? 'hallB' : 'hallA', x + w * 0.2, y0 + 1.8, z - 2.6, {r: 0.05});
    if (pile) add(blob(1.3, seed, 0.25, 1.2, 1.5, 0.45, 1.1), pile, x - w / 2 - 1.8, y0 + 0.1, z + 1.2, {cast: false});
  };
  const segs = (t, g) => { // труба из открытых колец (без совпадающих граней), сверху тёмное жерло и площадки
    const H = t.h, N = 14;
    for (let k = 0; k < N; k++) {
      const u0 = k / N, u1 = (k + 1) / N, r0 = lerp(t.rb, t.rt, u0), r1 = lerp(t.rb, t.rt, u1);
      let role = 'concrete'; if (t.st === 'rw' && k >= N - 6) role = k % 2 ? 'stripeW' : 'stripeR'; if (t.st === 'top' && k >= N - 2) role = k % 2 ? 'stripeR' : 'stripeW';
      add(new THREE.CylinderGeometry(r1, r0, H / N, 16, 1, true), role, 0, H * (u0 + u1) / 2, 0, {parent: g});
    }
    add(new THREE.RingGeometry(t.rt * 0.72, t.rt, 16), 'soot', 0, H - 0.02, 0, {parent: g, rot: [-Math.PI / 2, 0, 0], cast: false});
    add(new THREE.CircleGeometry(t.rt * 0.73, 16), 'soot', 0, H - 0.35, 0, {parent: g, rot: [-Math.PI / 2, 0, 0], cast: false});
    for (const u of [0.55, 0.85]) add(new THREE.TorusGeometry(lerp(t.rb, t.rt, u) + 0.09, 0.07, 4, 20), 'dark', 0, H * u, 0, {parent: g, rot: [Math.PI / 2, 0, 0], cast: false});
  };
  // 5. Митчелл, Западная Вирджиния: красно-белый верх, зал, угольный склад
  { const t = TOWERS[0], g = mk(t); segs(t, g); plant(-33, Z + 0.2, 6, 'hallA', 11, 'coal'); }
  // 4. Березовская ГРЭС, Шарыпово: широкая бетонная, два кольца сверху; рядом посёлок
  { const t = TOWERS[1], g = mk(t); segs(t, g); plant(-19, Z + 0.2, 6.5, 'hallB', 12, 'coal'); }
  // 3. Кеннекотт, Юта: медеплавильный, рыжий отвал шлака
  { const t = TOWERS[2], g = mk(t); segs(t, g); plant(-4.8, Z + 0.2, 5.5, 'hallA', 13, null); add(blob(1.6, 14, 0.22, 1.2, 1.7, 0.5, 1.2), 'slagC', 4.8, S(4.8, Z) + 0.1, Z + 1.0, {cast: false}); }
  // 2. Инко Суперстэк, Садбери: верхние 35 м — отдельная группа, кран снимает её и кладёт на землю
  const cutG = new THREE.Group(), crane = new THREE.Group(), hook = new THREE.Group(); let cutH = 0;
  { const t = TOWERS[3], g = mk(t); const H = t.h; cutH = 35 * K; const Hl = H - cutH;
    const tl = {...t, h: Hl, rt: lerp(t.rb, t.rt, Hl / H)}; segs({...tl, st: 'plain'}, g);
    add(new THREE.CircleGeometry(tl.rt * 0.95, 16), 'soot', 0, Hl - 0.3, 0, {parent: g, rot: [-Math.PI / 2, 0, 0], cast: false});
    g.add(cutG); cutG.position.y = Hl; // верхушка: от Hl до H
    for (let k = 0; k < 3; k++) { const r0 = lerp(tl.rt, t.rt, k / 3), r1 = lerp(tl.rt, t.rt, (k + 1) / 3); add(new THREE.CylinderGeometry(r1, r0, cutH / 3, 16, 1, true), 'concrete', 0, cutH * (k + 0.5) / 3, 0, {parent: cutG}); }
    add(new THREE.RingGeometry(t.rt * 0.72, t.rt, 16), 'soot', 0, cutH - 0.02, 0, {parent: cutG, rot: [-Math.PI / 2, 0, 0], cast: false});
    add(new THREE.RingGeometry(tl.rt * 0.72, tl.rt, 16), 'soot', 0, 0.02, 0, {parent: cutG, rot: [Math.PI / 2, 0, 0], cast: false});
    plant(9.2, Z + 0.2, 5.5, 'hallB', 15, null);
    // башенный кран за трубой справа
    const cx = t.x + 3.6, cz = Z - 1.2, cy = S(cx, cz); crane.position.set(cx, cy, cz); scene.add(crane);
    box(0.42, 17, 0.42, 'yellowK', 0, 8.5, 0, {parent: crane, r: 0.02});
    for (let k = 0; k < 17; k++) box(0.46, 0.06, 0.46, 'dark', 0, 0.5 + k, 0, {parent: crane, r: 0.01, cast: false});
    box(8, 0.32, 0.32, 'yellowK', -2.6, 17.1, 0, {parent: crane, r: 0.02}); box(1.2, 0.8, 0.6, 'dark', 1.8, 16.7, 0, {parent: crane, r: 0.04}); box(0.7, 0.6, 0.7, 'yellowK', 0, 17.6, 0, {parent: crane, r: 0.03});
    scene.add(hook);
  }
  const hookLine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), new THREE.MeshBasicMaterial({color: '#2b2b30'})); hookLine.geometry.translate(0, -0.5, 0); scene.add(hookLine);
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 1.5), new THREE.MeshBasicMaterial({color: '#2b2b30'})); scene.add(trolley);
  // 1. Экибастуз ГРЭС-2: самая толстая, красно-белая; рядом Эйфелева башня (330 м) для масштаба
  { const t = TOWERS[4], g = mk(t); segs(t, g); plant(22.6, Z + 0.4, 6.5, 'hallA', 16, null); }
  const eif = new THREE.Group(); eif.position.set(36, S(36, Z), Z); scene.add(eif);
  { const g = new THREE.Group(); g.scale.setScalar(1.1); eif.add(g);
    const seg = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); const c = new THREE.CylinderGeometry(r1, r0, L, 5); c.translate(0, L / 2, 0); const m = add(c, 'eiffel', A.x, A.y, A.z, {parent: g}); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); };
    const lv = [[0, 2.2], [2.3, 0.95], [4.6, 0.55], [11.2, 0.13]];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 3; k++) seg([sx * lv[k][1], lv[k][0], sz * lv[k][1]], [sx * lv[k + 1][1], lv[k + 1][0], sz * lv[k + 1][1]], k ? 0.12 - k * 0.03 : 0.2, 0.12 - k * 0.03);
    box(2.3, 0.18, 2.3, 'eiffel', 0, 2.3, 0, {parent: g, r: 0.02}); box(1.3, 0.14, 1.3, 'eiffel', 0, 4.6, 0, {parent: g, r: 0.02});
    box(0.4, 0.3, 0.4, 'eiffel', 0, 11.25, 0, {parent: g, r: 0.03}); cyl(0.04, 0.08, 0.6, 'eiffel', 0, 11.7, 0, {parent: g, seg: 6});
    for (const r of [0, Math.PI / 2]) { const m = add(new THREE.TorusGeometry(1.25, 0.08, 4, 12, Math.PI), 'eiffel', 0, 0.95, 0, {parent: g}); m.rotation.y = r; }
  }
  for (const t of TOWERS) smokes[t.key] = smoke(t.x, S(t.x, Z) + t.h + 0.2, Z, 7, 1.9);
  const smokeCut = smoke(TOWERS[3].x, S(TOWERS[3].x, Z) + TOWERS[3].h - cutH + 0.2, Z, 7, 1.9);
  // жёлтые ленты: от вершины до земли, справа от трубы
  const tapes = {};
  for (const t of TOWERS) {
    const g = new THREE.PlaneGeometry(0.22, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); const yt = S(t.x, Z) + t.h;
    m.position.set(t.x - 2.6, yt, Z + 3.2); m.renderOrder = 6; scene.add(m);
    const cap = box(0.55, 0.12, 0.1, 'dark', m.position.x, yt + 0.06, Z + 3.2, {r: 0.02, cast: false});
    const lead = box(Math.abs(m.position.x - t.x) - 0.3, 0.06, 0.06, 'dark', (t.x + m.position.x) / 2 - 0.15, yt, Z + 3.2, {cast: false});
    tapes[t.key] = (p) => { m.scale.y = Math.max(0.001, t.h * p); m.visible = cap.visible = lead.visible = p > 0.005; };
  }
  const clouds = [cloud(sky, -20, 30, -50, 3.0, 51), cloud(sky, 12, 34, -60, 3.5, 52), cloud(sky, 34, 27, -46, 2.2, 53), cloud(sky, -40, 36, -70, 4.0, 54)];

  // q: b5..b1 — 0..0.55 труба растёт, 0.55..1 лента; дым после роста; cut 0..1 — кран снимает верх Инко; eif 0..1 — Эйфелева башня растёт
  const T2 = TOWERS[3], cx = T2.x + 3.6;
  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    const cu = q.cut ?? 0;
    for (const tw of TOWERS) { const p = q[tw.key] ?? 0, gr = sm(p / 0.55), tp = sm((p - 0.55) / 0.45); const g = towers[tw.key]; g.visible = gr > 0.003; g.scale.set(1, Math.max(0.001, gr), 1); tapes[tw.key](tp);
      const on = tw.key === 'b1' ? sm((p - 0.3) / 0.25) : sm((p - 0.45) / 0.3); if (tw.key === 'b2') { smokes.b2(t, on * (1 - sm(cu / 0.08))); smokeCut(t, on * sm((cu - 0.85) / 0.15)); } else smokes[tw.key](t, on); }
    // верх Инко (локально в группе трубы): подъём 0..0.3, вбок 0.3..0.6, опускание с поворотом 0.6..1 — ложится на землю справа
    const up = sm(cu / 0.3), sd = sm((cu - 0.3) / 0.3), dn = sm((cu - 0.6) / 0.4), Hl = T2.h - cutH;
    const yUp = Hl + 1.6, yEnd = 0.7;
    cutG.position.set(lerp(0, 3.4, sd) - 0.7 * dn, lerp(Hl, yUp, up) + (yEnd - yUp) * dn, 0); cutG.rotation.z = -dn * Math.PI / 2;
    // трос: от стрелы крана к верхнему краю куска (пока висит)
    const g0 = S(T2.x, Z), topY = g0 + cutG.position.y + cutH * Math.cos(cutG.rotation.z), topX = T2.x + cutG.position.x + cutH * Math.sin(-cutG.rotation.z) * 0.5;
    hookLine.visible = cu > 0.001 && cu < 0.97; hookLine.position.set(topX, S(cx, Z - 1.2) + 17, Z); hookLine.scale.y = Math.max(0.01, S(cx, Z - 1.2) + 17 - topY);
    trolley.visible = hookLine.visible; trolley.position.set(topX, S(cx, Z - 1.2) + 16.85, Z - 0.6);
    const ep = q.eif ?? 0; eif.visible = ep > 0.003; eif.scale.set(1, Math.max(0.001, sm(ep)), 1);
    cars.forEach((c, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.035 + i * 0.13) % 1 + 1) % 1; c.position.set(dir * lerp(-58, 58, u), 0.08, -1.8 + dir * 0.75); c.rotation.y = dir > 0 ? 0 : Math.PI; });
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
