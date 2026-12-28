// @ts-nocheck
// Старый гараж с настоящими фотографиями на стене (Денис 28.12): камера заезжает внутрь и подъезжает к снимку. ОБРАЗЕЦ для историй с фото.
// Для своего ролика: скопировать файл, поменять PHOTOS (public/photo/<эпизод>/…), мелочи на верстаке и подписи. q: lamp 0..1 (лампа), dust 0..1 (пылинки в луче)
import * as THREE from 'three';
import {makeKit, rnd, sm} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 500, FOG = [70, 260], SHADOW = 20, SUNAT = [0, 4, -4], SKYR = 300, GRADE = {ao: 1.3};
export const PHOTOS = ['garage/car', 'garage/wheel', 'garage/front'];
export const T = {car: [0, 8.2, -7.6], wheel: [7.6, 9.6, -7.6], front: [-7.4, 9.4, -7.6], helmet: [-3.6, 4.6, -4.4]};
export const ORBITS = {hook: {c: [0, 6.5, -6], r: [30, 24], h: [3, 1.5], a: [-34, 14], fov: 40}};
export const CAMS = {
  in0: {pos: [8.5, 7.0, 26], look: [0.6, 6.4, -6], fov: 41}, in1: {pos: [4.2, 7.4, 19], look: [0.2, 6.9, -7], fov: 40},
  car0: {pos: [3.0, 7.6, 16.5], look: [0, 7.3, -7.7], fov: 39}, car1: {pos: [0.9, 8.0, 14.2], look: [0, 7.7, -7.7], fov: 39},
  wheel0: {pos: [5.2, 9.2, 8.5], look: [7.4, 9.3, -7.7], fov: 36}, wheel1: {pos: [6.9, 9.5, 5.4], look: [7.6, 9.4, -7.7], fov: 36},
  front0: {pos: [-5.2, 9.2, 8.5], look: [-7.4, 9.3, -7.7], fov: 36}, front1: {pos: [-6.9, 9.5, 5.4], look: [-7.6, 9.4, -7.7], fov: 36},
  desk0: {pos: [-8.4, 6.6, 6.5], look: [-2.2, 5.4, -5.2], fov: 42}, desk1: {pos: [-6.8, 6.0, 3.6], look: [-2.7, 5.0, -5], fov: 40},
  cover: {pos: [4, 8, 19], look: [0, 6.6, -7], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene), H = makeHero(scene), {M, bbox, rod, ring, turned, grp, add} = H, r = rnd(11);
  const plaster = pbr('#b9a88f', 0, 0.95, {bump: 'conc', bk: 0.6}), beam = pbr('#6d4c36', 0, 0.75, {bump: 'wood', bk: 1.2}), floor = pbr('#8d8478', 0, 0.8, {bump: 'conc', bk: 0.5}), tin = pbr('#7e8a8f', 0.7, 0.45, {bump: 'cast'});
  // ── пол, стены, балки. Передней стены нет — это ворота, в них светит солнце
  bbox(44, 0.6, 60, floor, scene, 0, -0.3, 12, {b: 0.05}); bbox(44, 17, 0.8, plaster, scene, 0, 8.5, -8.4, {b: 0.02});
  for (const s of [-1, 1]) bbox(0.8, 17, 34, plaster, scene, s * 15.5, 8.5, 8, {b: 0.02});
  for (let i = 0; i < 23; i++) bbox(1.3, 3.1, 0.25, i % 5 === 2 ? 'woodDark' : beam, scene, -15 + i * 1.36, 1.6, -7.9, {b: 0.05}); bbox(31, 0.3, 0.5, 'woodDark', scene, 0, 3.25, -7.8, {b: 0.06});
  for (const x of [-12.4, 12.4]) bbox(0.9, 17, 0.9, beam, scene, x, 8.5, -7.6, {b: 0.08}); for (let i = 0; i < 4; i++) bbox(31, 0.9, 0.8, beam, scene, 0, 15.6, -6 + i * 7, {b: 0.08});
  for (let i = 0; i < 24; i++) bbox(31.4, 0.3, 1.66, i % 4 === 1 ? 'woodDark' : beam, scene, 0, 16.6, -7.8 + i * 1.7, {b: 0.05}); // дощатый потолок: неба в гараже не видно
  // ── фотографии: главная по центру, две по бокам
  H.photo('garage/car', scene, 0, 8.4, -7.85, {w: 7.2, crop: [0.08, 0.12, 0.86, 0.82]}); H.photo('garage/wheel', scene, 7.6, 9.6, -7.85, {w: 3.5, tone: 'old', rot: [0, 0, -0.012]}); H.photo('garage/front', scene, -7.6, 9.6, -7.85, {w: 3.5, tone: 'old', rot: [0, 0, 0.015]});
  // ── лампа на проводе прямо над главным снимком
  const lamp = grp(scene, 0, 13.4, -5.6); rod(0.05, 3, 'black', lamp, 0, 1.9, 0); turned([[0.28, 0.5], [0.3, 0.2], [1.25, -0.35], [1.32, -0.42], [1.2, -0.38], [0.24, 0.14]], pbr('#2f5f4c', 0.3, 0.4, {side: 2}), lamp);
  const bulb = new THREE.MeshStandardMaterial({color: '#fff1cf', emissive: '#ffcf86', emissiveIntensity: 3}); add(new THREE.SphereGeometry(0.3, 20, 14), bulb, lamp, 0, -0.22, 0, {cast: false}); const spot = new THREE.SpotLight('#ffcf8f', 0, 26, 0.95, 0.7, 1.3); spot.position.set(0, 13.0, -4.6); spot.target.position.set(0, 6.5, -7.8); scene.add(spot, spot.target);
  // ── верстак под снимком и вещи гонщика: шлем, очки-полоса, перчатки не лепим
  for (let i = 0; i < 3; i++) bbox(20, 0.45, 1.5, 'wood', scene, 0, 3.5, -6.9 + i * 1.54, {b: 0.06}); bbox(20, 0.9, 0.35, 'woodDark', scene, 0, 2.85, -3.2, {b: 0.05}); for (const x of [-9.4, 9.4]) for (const z of [-6.8, -3.6]) bbox(0.8, 3.3, 0.8, 'woodDark', scene, x, 1.65, z, {b: 0.06});
  { const h = grp(scene, -3.6, 3.75, -4.6); h.rotation.y = 0.5; const sh = add(new THREE.SphereGeometry(1.05, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), 'white', h, 0, 0.35, 0); sh.scale.set(0.92, 1.02, 1.08); const st = add(new THREE.SphereGeometry(1.062, 40, 24, Math.PI / 2 - 0.16, 0.32, 0, Math.PI * 0.5), 'red', h, 0, 0.36, 0); st.scale.set(0.92, 1.02, 1.08); const s2 = st.clone(); s2.rotation.y = Math.PI; h.add(s2); ring(0.98, 0.09, 'woodDark', h, 0, 0.2, 0, 'y').scale.set(0.96, 1.08, 1); H.hose([[0.9, 0.15, 0.1], [1.25, 0.03, 0.5], [1.5, 0.03, 1.0], [1.2, 0.03, 1.3]], 0.05, 'woodDark', h); }
  { const c = grp(scene, 6.6, 3.73, -5.4); turned([[0, 0], [0.8, 0], [0.84, 0.06], [0.84, 1.5], [0.3, 2.1], [0.2, 2.3], [0.2, 2.45], [0, 2.45]], 'red', c); H.hose([[0, 2.4, 0], [0.5, 2.9, 0], [1.1, 2.7, 0]], 0.07, 'steel', c); }
  { const c = grp(scene, 3.4, 3.73, -4.4); for (let i = 0; i < 3; i++) turned([[0, 0], [0.42, 0], [0.42, 1.0], [0.36, 1.05], [0, 1.05]], ['yellow', 'blue', 'green'][i], c, i * 0.95, 0, (i % 2) * 0.35); }
  { const w = grp(scene, 0.2, 3.86, -3.9); w.rotation.set(-Math.PI / 2, 0, 1.2); bbox(0.42, 3, 0.12, 'chrome', w, 0, 0, 0, {b: 0.05}); ring(0.42, 0.13, 'chrome', w, 0, 1.75, 0, 'z'); ring(0.34, 0.11, 'chrome', w, 0, -1.7, 0, 'z'); }
  { const l = []; for (let i = 0; i < 9; i++) l.push([-0.9 + r() * 3, 3.8, -4.3 + r() * 0.9, r() * 3]); H.bolts(l, 0.13, 'steel', scene); }
  // ── колёса: стопка справа, одно со спицами у верстака; бочка слева
  const tyre = (p, x, y, z, rot) => { const g = grp(p, x, y, z); const t = add(new THREE.TorusGeometry(1.75, 0.55, 18, 48), 'rubber', g); t.scale.z = 1.15; g.rotation.set(...rot); return g; };
  for (let i = 0; i < 4; i++) tyre(scene, 12.2 + (i % 2) * 0.12, 0.6 + i * 1.2, -4.2, [Math.PI / 2, 0, i]);
  { const g = tyre(scene, 6.4, 2.28, -0.9, [-0.2, -0.35, 0]); ring(1.32, 0.1, 'chrome', g, 0, 0, 0.12, 'z'); ring(1.32, 0.1, 'chrome', g, 0, 0, -0.12, 'z'); rod(0.24, 0.6, 'chrome', g, 0, 0, 0, 'z'); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, b = a + (i % 2 ? 0.5 : -0.5), z = i % 4 < 2 ? 0.2 : -0.2, A = new THREE.Vector3(Math.cos(b) * 0.24, Math.sin(b) * 0.24, z), B = new THREE.Vector3(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0), m = rod(0.022, A.distanceTo(B), 'chrome', g, ...A.clone().add(B).multiplyScalar(0.5).toArray()); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); } }
  { const b = grp(scene, -12.2, 0, -3.6); turned([[0, 0], [1.7, 0], [1.75, 0.1], [1.75, 1.5], [1.85, 1.6], [1.75, 1.7], [1.75, 3.2], [1.85, 3.3], [1.75, 3.4], [1.75, 4.9], [1.7, 5], [0, 4.92]], pbr('#2f5d7a', 0.45, 0.45, {bump: 'cast'}), b); }
  // ── ящик и канистра на полу впереди — низ кадра не пустой
  { const b = grp(scene, -3.4, 0, 1.2); b.rotation.y = 0.35; for (let i = 0; i < 3; i++) bbox(4, 0.62, 0.2, 'wood', b, 0, 0.36 + i * 0.7, 1.2, {b: 0.04}); for (const s of [-1, 1]) bbox(0.2, 2.1, 2.4, 'wood', b, s * 1.95, 1.06, 0, {b: 0.04}); bbox(4, 0.62, 0.2, 'wood', b, 0, 1.76, -1.2, {b: 0.04}); for (let i = 0; i < 4; i++) rod(0.3, 2.6 + r(), ['chrome', 'copper', 'steel', 'brass'][i], b, -1.2 + i * 0.8, 1.5, -0.2 + r() * 0.4).rotation.z = (r() - 0.5) * 0.35; }
  // ── полка слева с банками
  bbox(6.4, 0.25, 1.4, 'woodDark', scene, 12, 7.6, -7.1, {b: 0.05}); for (let i = 0; i < 3; i++) turned([[0, 0], [0.5, 0], [0.5, 1.1 + r() * 0.5], [0, 1.2 + r() * 0.5]], [tin, 'red', 'brass'][i], scene, 10.6 + i * 1.2, 7.74, -7);
  // ── пылинки в луче
  const dg = new THREE.SphereGeometry(0.035, 6, 5), dm = new THREE.MeshBasicMaterial({color: '#fff2d0', transparent: true, opacity: 0.5, depthWrite: false}), D = Array.from({length: 46}, (_, i) => { const m = add(dg, dm, scene, 0, 0, 0, {cast: false, recv: false}); return [m, r() * 14 - 7, r() * 10 + 3, r() * 7.5 - 7, r() * 6]; });
  return {animate: (q) => { const t = q.t ?? 0, k = q.lamp ?? 1; spot.intensity = 62 * k; bulb.emissiveIntensity = 0.4 + 1.6 * k; lamp.rotation.z = 0.025 * Math.sin(t * 0.9); dm.opacity = 0.5 * (q.dust ?? 1); for (const [m, x, y, z, a] of D) m.position.set(x + 0.5 * Math.sin(t * 0.25 + a), y + 0.4 * Math.sin(t * 0.18 + a * 2), z); }, T, wins: [], lamps: []};
}
