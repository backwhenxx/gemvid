// @ts-nocheck
// Мир «Свиная война» (11.12, «Хм, интересно!»): остров Сан-Хуан, 1859–1872. Каркас — как zanzibar.ts.
// Остров-эллипс (центр 0,-26; полуоси 38×30), вокруг пролив; две пунктирные «границы» по бокам (запад — США, восток — Британия).
// На острове: хижина фермера и огород с картошкой, ферма британской компании (амбар, загон), лагерь США (палатки, флаг,
// земляной вал с 14 пушками), британский лагерь (белая казарма, палатки, флаг). В проливе — британские корабли.
// Свинью не показываем (правило канала) — только последствия: перерытый огород, сломанный забор.
// q: t, dg (огород перерыт 0..1), fb (забор сломан 0..1), gp (дымок выстрела 0..1), us (лагерь США 0..1), cn (пушки 0..1),
//    sh (корабли входят 0..1), uk (британский лагерь 0..1), bl (границы видны 0..1), be (восточная граница гаснет 0..1)
import * as THREE from 'three';
import {makeKit, house, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const WY = -0.45, CX = 0, CZ = -26, RX = 38, RZ = 30;

export const T = {
  cabin: [-6, 3.6, -8.2], garden: [-5.5, 0.4, -2.6], farmB: [8, 2.6, -9], usCamp: [-20, 1.6, -13], usFlag: [-20.6, 6.4, -13],
  guns: [-18, 1.0, -5], ships: [6, 2.6, 18], ukCamp: [20, 2.0, -15], ukFlag: [19.4, 6.4, -14], west: [-44, 0, 12], east: [44, 0, 12],
  island: [0, 2, -22], puff: [-4.4, 1.6, -5.8],
};
export const CAMS = {
  map: {pos: [0, 100, 140], look: [0, 0, -20], fov: 50},
  map2: {pos: [-12, 92, 128], look: [0, 0, -20], fov: 50},
  ships2: {pos: [-2, 8, 42], look: [10, 1, 16], fov: 46},
  both2: {pos: [6, 38, 56], look: [0, 0, -12], fov: 48},
  island: {pos: [6, 26, 52], look: [-2, 0, -10], fov: 46},
  farm: {pos: [3, 5, 12], look: [-6, 1.2, -4.5], fov: 44},
  garden: {pos: [-2.5, 3.0, 5], look: [-6, 0.3, -2.6], fov: 42},
  farmB: {pos: [15, 6, 7], look: [8, 1.6, -8], fov: 44},
  camp: {pos: [-9, 10, 12], look: [-20, 1.5, -9], fov: 46},
  ships: {pos: [-6, 9, 44], look: [8, 1, 16], fov: 46},
  standoff: {pos: [-36, 12, 30], look: [0, 1, 8], fov: 46},
  both: {pos: [0, 42, 62], look: [0, 0, -12], fov: 48},
  uk: {pos: [27, 7, 6], look: [20, 3, -14], fov: 44},
  ukflag: {pos: [24, 6.5, -4], look: [20, 5.2, -14], fov: 40},
  cover: {pos: [4, 12, 26], look: [-6, 1.5, -4], fov: 44},
};
export const ORBITS = {
  hook: {c: [-6, 1, -4], r: [28, 14], h: [12, 5], a: [-70, 25], fov: 44},
  mid: {c: [-6, 1, 6], r: [44, 30], h: [16, 9], a: [50, -30], fov: 46},
  fin: {c: [-6, 1, -4], r: [14, 28], h: [5, 12], a: [25, -70], fov: 44},
};

// флаги — текстуры на холсте
function flagTex(kind) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 200; const g = c.getContext('2d');
  if (kind === 'us') {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f6f2ea' : '#b8322f'; g.fillRect(0, i * 200 / 13, 384, 200 / 13 + 1); }
    g.fillStyle = '#2f3f78'; g.fillRect(0, 0, 160, 108);
    g.fillStyle = '#f6f2ea'; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(14 + i * 26 + (j % 2) * 6, 13 + j * 20, 4.5, 0, 7); g.fill(); }
  } else {
    g.fillStyle = '#26407a'; g.fillRect(0, 0, 384, 200);
    const diag = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(384, 200); g.moveTo(384, 0); g.lineTo(0, 200); g.stroke(); };
    diag(38, '#f6f2ea'); diag(13, '#c0302e');
    g.fillStyle = '#f6f2ea'; g.fillRect(0, 70, 384, 60); g.fillRect(162, 0, 60, 200);
    g.fillStyle = '#c0302e'; g.fillRect(0, 82, 384, 36); g.fillRect(174, 0, 36, 200);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#8fbd62', soil: '#7a5236', soilDark: '#4f3524', potato: '#c9a46a', potLeaf: '#5f9e4a', tent: '#f1ece0',
    barn: '#a8463a', earth: '#8c8a58', hullB: '#2f343b', upW: '#f4f1e8', buff: '#d8b47a', iron: '#3f4650', sandB: '#e9d6a8',
    lineW: '#3f6fb8', lineE: '#c0443a', logW: '#9a6a44', blockW: '#f3efe4'});
  const {add, box, cyl, tube, cloud, blob, smoke, fir} = K;

  if (scene.fog) { scene.fog.near = 80; scene.fog.far = 340; } // дальние планы острова целиком — без «молока»
  const inIsland = (x, z, m = 0) => ((x - CX) / (RX - m)) ** 2 + ((z - CZ) / (RZ - m)) ** 2 < 1;

  // ── вода, дно, остров, дальние берега
  const wM = K.M('water', {water: 1, opacity: 0.9, smooth: true});
  { const g = new THREE.PlaneGeometry(500, 400); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wM); m.position.set(0, WY, 40); m.renderOrder = 5; scene.add(m); }
  { const g = new THREE.PlaneGeometry(500, 400); g.rotateX(-Math.PI / 2); add(g, 'sandB', 0, -4.6, 40, {cast: false}); }
  { const g = new THREE.CircleGeometry(1, 72); g.rotateX(-Math.PI / 2); const m = add(g, 'grass', CX, 0, CZ, {cast: false}); m.scale.set(RX, 1, RZ); }
  { const g = new THREE.CylinderGeometry(1, 1.06, 4.4, 72, 1, true); const m = add(g, 'sandB', CX, -2.25, CZ, {cast: false}); m.scale.set(RX, 1, RZ); }
  // пляжная кромка — кольцо чуть ниже травы
  { const g = new THREE.RingGeometry(0.965, 1.0, 72, 1); g.rotateX(-Math.PI / 2); const m = add(g, 'sandB', CX, -0.12, CZ, {cast: false}); m.scale.set(RX + 0.6, 1, RZ + 0.6); }
  hills(K, 'hillMid', -96, -140, (x, z) => 1 + 7 * sm((-z - 96) / 30) * (0.6 + 0.4 * Math.sin(x * 0.05 + 1)) + 0.8 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(K, 'hillFar', -150, -230, (x, z) => 8 + 14 * sm((-z - 150) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + vnoise(x * 0.08, 3, z * 0.08), 5);

  // ── зоны (где не сажать ели)
  const ZONES = [[-12, -1, -12, 1.5], [3, 13, -14, -4], [-28, -11, -20, -2], [12, 28, -22, -8]];
  const free = (x, z) => !ZONES.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  { const r = rnd(7); let n = 0;
    for (let k = 0; k < 900 && n < 120; k++) { const x = CX + (r() * 2 - 1) * RX, z = CZ + (r() * 2 - 1) * RZ;
      if (!inIsland(x, z, 4) || !free(x, z)) continue; if (z > -14 && r() < 0.6) continue;
      fir(x, 0, z, 1.4 + r() * 1.1); n++; } }

  // ── хижина фермера и огород
  const HP = house(K, -6, -10.2, -6.6, {w: 4.2, wall: 'logW'});
  const GX0 = -9, GX1 = -3, GZ0 = -4.6, GZ1 = -1.0;
  box(GX1 - GX0 + 0.4, 0.1, GZ1 - GZ0 + 0.4, 'soil', (GX0 + GX1) / 2, 0.05, (GZ0 + GZ1) / 2, {r: 0.02, cast: false});
  const plants = [], holes = [], spuds = [];
  { const r = rnd(31); let i = 0;
    for (let z = GZ0 + 0.35; z < GZ1 - 0.2; z += 0.6) {
      box(GX1 - GX0 - 0.3, 0.16, 0.3, 'soil', (GX0 + GX1) / 2, 0.16, z, {r: 0.06, cast: false});
      for (let x = GX0 + 0.4; x < GX1 - 0.3; x += 0.55) {
        const p = add(blob(0.22, 200 + i, 0.25, 1.6, 1, 0.75, 1), 'potLeaf', x + (r() - 0.5) * 0.1, 0.38, z, {}); p.userData = {k: hash3(i, 2, 5)}; plants.push(p);
        if (hash3(i, 7, 1) < 0.45) { const h = add(blob(0.3, 400 + i, 0.25, 1.4, 1.3, 0.25, 1.1), 'soilDark', x + 0.1, 0.27, z + 0.05, {cast: false}); h.userData = {k: hash3(i, 2, 5)}; holes.push(h);
          for (let s = 0; s < 2; s++) { const sp = add(blob(0.07, 600 + i * 3 + s, 0.3, 1.5, 1.3, 0.9, 1), 'potato', x + (hash3(i, s, 3) - 0.5) * 0.7, 0.31, z + (hash3(i, s, 4) - 0.3) * 0.5, {cast: false}); sp.userData = {k: hash3(i, 2, 5)}; spuds.push(sp); } }
        i++; } } }
  // забор огорода (жерди), одна секция ломается
  const post = (x, z) => box(0.1, 1.0, 0.1, 'wood', x, 0.52, z, {r: 0.02});
  for (let x = GX0 - 0.3; x <= GX1 + 0.31; x += 1.1) { post(x, GZ1 + 0.4); post(x, GZ0 - 0.4); }
  for (let z = GZ0 - 0.4; z <= GZ1 + 0.41; z += 0.9) { post(GX0 - 0.3, z); post(GX1 + 0.3, z); }
  const rails = (x0, x1, z) => { for (const y of [0.4, 0.8]) box(x1 - x0, 0.08, 0.05, 'wood', (x0 + x1) / 2, y, z, {r: 0.015}); };
  rails(GX0 - 0.3, GX1 + 0.3, GZ0 - 0.4); rails(GX0 - 0.3, -6.1, GZ1 + 0.4); rails(-4.9, GX1 + 0.3, GZ1 + 0.4);
  for (const x of [GX0 - 0.3, GX1 + 0.3]) for (const y of [0.4, 0.8]) box(0.05, 0.08, GZ1 - GZ0 + 0.8, 'wood', x, y, (GZ0 + GZ1) / 2, {r: 0.015});
  const brk = new THREE.Group(); brk.position.set(-6.1, 0, GZ1 + 0.4); scene.add(brk);
  for (const y of [0.4, 0.8]) box(1.2, 0.08, 0.05, 'wood', 0.6, y, 0, {parent: brk, r: 0.015});
  const puff = add(blob(0.4, 77, 0.2, 1.6), 'smoke', ...T.puff, {cast: false});
  const cabSmoke = smoke(HP.chimney[0], HP.chimney[1] + 0.3, HP.chimney[2], 5, 0.6);

  // ── ферма британской компании: амбар и загон
  box(5, 3, 3.6, 'barn', 8, 1.5, -9.5, {r: 0.03});
  { const sh = new THREE.Shape(); sh.moveTo(-2.7, 0); sh.lineTo(2.7, 0); sh.lineTo(0, 1.6); sh.closePath();
    const eg = new THREE.ExtrudeGeometry(sh, {depth: 4.0, bevelEnabled: false}); add(eg, 'woodDark', 8, 3.0, -11.5); }
  box(1.4, 2.0, 0.1, 'white', 8, 1.0, -7.66, {r: 0.01, cast: false});
  for (let x = 4.5; x <= 11.6; x += 1.0) post(x, -5.2);
  for (let z = -5.2; z >= -7.6; z -= 0.8) { post(4.5, z); post(11.5, z); }
  for (const y of [0.4, 0.8]) { box(7.0, 0.08, 0.05, 'wood', 8, y, -5.2, {r: 0.015}); for (const x of [4.5, 11.5]) box(0.05, 0.08, 2.4, 'wood', x, y, -6.4, {r: 0.015}); }
  box(1.6, 0.4, 0.6, 'wood', 6, 0.22, -6.4, {r: 0.03}); // корыто

  // ── флаг на мачте
  const mkFlag = (x, z, tex) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    cyl(0.06, 0.09, 6.4, 'white', 0, 3.2, 0, {parent: g, seg: 8}); add(new THREE.SphereGeometry(0.12, 8, 6), 'buff', 0, 6.45, 0, {parent: g});
    const FW = 1.9, FH = 1.0, geo = new THREE.PlaneGeometry(FW, FH, 16, 6); geo.translate(FW / 2 + 0.08, -FH / 2, 0);
    const base = geo.attributes.position.array.slice();
    const f = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: tex, side: THREE.DoubleSide, roughness: 0.9})); f.castShadow = true; g.add(f);
    return (t, up) => { const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x0 = base[i * 3], y0 = base[i * 3 + 1], u = x0 / FW, w = Math.sin(u * 6.5 - t * 2.6) * 0.6 + Math.sin(u * 3.7 - t * 1.7 + y0) * 0.4; p.setXYZ(i, x0, y0 - 0.04 * u * u, FW * 0.1 * u * w); }
      p.needsUpdate = true; geo.computeVertexNormals(); f.position.y = lerp(1.2, 6.3, sm(up)); f.visible = up > 0.01; g.visible = true; };
  };
  // ── палатка (двускатная)
  const tentGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.9, 0); sh.lineTo(0.9, 0); sh.lineTo(0, 1.3); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, {depth: 2.0, bevelEnabled: false}); g.translate(0, 0, -1); return g; })();
  const mkTents = (pts) => pts.map(([x, z, ry], i) => { const m = add(tentGeo, 'tent', x, 0.02, z, {rot: [0, ry, 0]}); m.userData = {i}; return m; });

  // ── лагерь США: флаг, палатки, земляной вал с пушками
  const usFlag = mkFlag(-20.6, -13, flagTex('us'));
  const usT = []; { const r = rnd(41); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) usT.push([-26 + i * 2.6 + (r() - 0.5) * 0.3, -17 + j * 3.2, (r() - 0.5) * 0.2]); }
  const usTents = mkTents(usT);
  box(11.6, 0.6, 2.4, 'earth', -18.4, 0.3, -5, {r: 0.25});
  const cannons = []; for (let k = 0; k < 14; k++) { const g = new THREE.Group(); g.position.set(-23.6 + k * 0.8, 0.62, -5.1); scene.add(g);
    const b = cyl(0.09, 0.12, 1.0, 'iron', 0, 0.36, 0.18, {parent: g, seg: 8}); b.rotation.x = Math.PI / 2 - 0.12;
    for (const s of [-1, 1]) { const w = cyl(0.2, 0.2, 0.06, 'woodDark', s * 0.18, 0.2, 0, {parent: g, seg: 10}); w.rotation.z = Math.PI / 2; }
    cannons.push(g); }

  // ── британский лагерь: белая казарма-блокгауз, палатки, флаг
  const ukG = new THREE.Group(); scene.add(ukG);
  box(6, 2.4, 3, 'blockW', 22, 1.2, -18.5, {parent: ukG, r: 0.03});
  { const sh = new THREE.Shape(); sh.moveTo(-3.3, 0); sh.lineTo(3.3, 0); sh.lineTo(0, 1.4); sh.closePath(); const eg = new THREE.ExtrudeGeometry(sh, {depth: 3.6, bevelEnabled: false}); add(eg, 'roof', 22, 2.4, -20.3, {parent: ukG}); }
  for (let x = 19.8; x <= 24.3; x += 1.1) box(0.45, 0.65, 0.08, 'shutter', x, 1.3, -16.95, {parent: ukG, r: 0.01, cast: false});
  box(2.4, 2.6, 2.4, 'blockW', 15.5, 1.3, -18, {parent: ukG, r: 0.03}); box(3.0, 1.2, 3.0, 'woodDark', 15.5, 3.2, -18, {parent: ukG, r: 0.03, rot: [0, Math.PI / 4, 0]});
  const ukFlag = mkFlag(19.4, -14, flagTex('uk'));
  const ukT = [[14, -12, 0.1], [16.6, -12, -0.1], [24.5, -12.5, 0.05], [27, -13.5, -0.1]];
  const ukTents = mkTents(ukT);

  // ── британские корабли (пароходофрегаты)
  const mkShip = (L, B) => {
    const g = new THREE.Group(); scene.add(g);
    const sh = new THREE.Shape(); sh.moveTo(-L / 2, 0.2); sh.lineTo(L / 2 - 0.6, 0.2); sh.lineTo(L / 2 + 0.3, 1.3); sh.lineTo(-L / 2 - 0.2, 1.3); sh.closePath();
    const eg = new THREE.ExtrudeGeometry(sh, {depth: B, bevelEnabled: false}); eg.translate(0, -0.6, -B / 2); add(eg, 'hullB', 0, 0, 0, {parent: g});
    box(L - 0.6, 0.18, B + 0.04, 'white', -0.3, 0.3, 0, {parent: g, r: 0.02});
    box(L * 0.95, 0.08, B * 0.92, 'wood', 0, 0.74, 0, {parent: g, r: 0.02});
    cyl(0.24, 0.27, 1.5, 'buff', 0.02 * L, 1.5, 0, {parent: g, seg: 10});
    for (const mx of [-0.33, 0.0, 0.3]) { const mh = 3.4 + L * 0.12; cyl(0.05, 0.07, mh, 'woodDark', mx * L + 0.6, 0.75 + mh / 2, 0, {parent: g, seg: 6});
      for (const yy of [0.5, 0.8]) box(0.05, 0.05, B * 0.9, 'woodDark', mx * L + 0.6, 0.75 + mh * yy, 0, {parent: g, r: 0.01});
      box(0.05, mh * 0.34, B * 1.5, 'tent', mx * L + 0.72, 0.75 + mh * 0.64, 0, {parent: g, r: 0.01, cast: false, rot: [0, 0.6, 0]}); }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const gb = cyl(0.05, 0.06, 0.5, 'iron', -L * 0.38 + k * L * 0.18, 0.5, s * (B / 2 + 0.18), {parent: g, seg: 6}); gb.rotation.x = Math.PI / 2; }
    return g;
  };
  const FIN = [[-16, 16, 0.12, 10], [-2, 20, 0.02, 12], [12, 18, -0.04, 10], [24, 14, -0.18, 9]];
  const fleet = FIN.map(([x, z, ry, L]) => { const s = mkShip(L, 1.4 + L * 0.06); s.userData.fin = [x, z, ry]; return s; });
  const fSmoke = FIN.map(([x, z]) => smoke(x + 0.2, WY + 2.5, z, 5, 0.6));

  // ── две «границы» на воде: пунктир (запад — синий, восток — красный)
  const lineM = (role) => K.M(role, {smooth: true}).clone();
  const mW = lineM('lineW'), mE = lineM('lineE'); [mW, mE].forEach((m) => { m.transparent = true; m.depthWrite = false; });
  const dash = new THREE.BoxGeometry(1.3, 0.12, 3.2);
  const mkLine = (x, m) => { const g = new THREE.Group(); scene.add(g); for (let z = -84; z <= 56; z += 5.5) { const d = new THREE.Mesh(dash, m); d.position.set(x + 2.5 * Math.sin(z * 0.035), WY + 0.35, z); d.rotation.y = 0.09 * Math.cos(z * 0.035); d.renderOrder = 7; g.add(d); } return g; };
  const lW = mkLine(-44, mW), lE = mkLine(44, mE);

  const clouds = [cloud(sky, -30, 34, -90, 3, 51), cloud(sky, 12, 38, -100, 3.4, 52), cloud(sky, 40, 33, -86, 2.6, 53), cloud(sky, -56, 31, -80, 2.6, 54)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    cabSmoke(t, 1);
    // огород
    const dg = q.dg ?? 0;
    plants.forEach((p) => { const e = sm((dg - p.userData.k * 0.7) / 0.3); const s = p.userData.k < 0.5 ? 1 - 0.75 * e : 1; p.scale.set(s, s, s); p.rotation.z = (p.userData.k < 0.5 ? 0.6 : 0) * e; });
    holes.forEach((h) => { const e = sm((dg - h.userData.k * 0.7) / 0.3); h.scale.setScalar(Math.max(0.001, e)); h.visible = e > 0.01; });
    spuds.forEach((s) => { const e = sm((dg - s.userData.k * 0.7 - 0.05) / 0.3); s.scale.setScalar(Math.max(0.001, e)); s.visible = e > 0.01; });
    const fb = sm(q.fb ?? 0); brk.rotation.z = -0.5 * fb; brk.rotation.y = 0.35 * fb; brk.position.y = 0.0;
    // дымок выстрела
    const gp = q.gp ?? 0, ge = sm(gp * 3) * (1 - sm((gp - 0.3) / 0.7));
    puff.visible = ge > 0.02; puff.scale.setScalar(0.4 + gp * 2.2); puff.position.set(T.puff[0] + gp * 0.8, T.puff[1] + gp * 1.4, T.puff[2]);
    // лагерь США
    const us = q.us ?? 0; usFlag(t, sm(us / 0.18));
    usTents.forEach((m, i) => { const thr = i < 3 ? 0.05 + i * 0.04 : 0.3 + (i - 3) * 0.055, e = sm((us - thr) / 0.08); m.scale.set(1, Math.max(0.001, e), 1); m.visible = e > 0.01; });
    const cn = q.cn ?? 0; cannons.forEach((g, k) => { const e = sm((cn - k * 0.055) / 0.2); g.position.z = -5.1 - 2.2 * (1 - e); g.position.y = 0.62 - 0.7 * (1 - e); g.visible = e > 0.01; });
    // британский лагерь
    const uk = q.uk ?? 0; ukFlag(t, sm(uk / 0.25));
    const ub = sm((uk - 0.2) / 0.4); ukG.position.y = -3.0 * (1 - ub); ukG.visible = ub > 0.01;
    ukTents.forEach((m, i) => { const e = sm((uk - 0.45 - i * 0.1) / 0.12); m.scale.set(1, Math.max(0.001, e), 1); m.visible = e > 0.01; });
    // корабли
    const sh = q.sh ?? 0;
    fleet.forEach((s, i) => { const [x, z, ry] = s.userData.fin, e = sm(sh * 1.25 - i * 0.08);
      s.position.set(x + 46 * (1 - e), WY + 0.2 + 0.03 * Math.sin(t * 1.1 + i), z + 6 * (1 - e)); s.rotation.y = ry - 0.2 * (1 - e); s.visible = e > 0.001; });
    fSmoke.forEach((f, i) => { const [x, z] = FIN[i], e = sm(sh * 1.25 - i * 0.08); f(t + i * 0.7, e > 0.98 ? 1 : 0); });
    // границы
    const bl = sm(q.bl ?? 0), be = sm(q.be ?? 0);
    mW.opacity = 0.9 * bl; mE.opacity = 0.9 * bl * (1 - be); lW.visible = bl > 0.01; lE.visible = bl * (1 - be) > 0.01;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
