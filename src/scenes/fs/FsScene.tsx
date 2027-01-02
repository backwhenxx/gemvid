// Фирменный стиль «Сплав» (17.11): один компонент для всех новых миров.
// В episode.json: "type": "fs", props: {world, cam: [a, b], tod: [a, b] | "golden", <параметры мира числами или [от, до]>, tags, banner…}
// Рендер внутри идёт в 2× (сверхвыборка) — убирает рябь тонких граней и карандашных линий.
import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {hasPhotos, loadPhotos} from './photo';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import {loadFont} from '@remotion/google-fonts/Comfortaa';
import {loadFont as loadSerif} from '@remotion/google-fonts/PTSerif';
import {loadFont as loadHook} from '@remotion/google-fonts/Oswald';
import type {SceneProps} from '../../Short';
import {camBetween, Pose} from '../../lib/camPath';
import {Pipeline, P as POST} from './post';
const MBLUR = () => POST.mblur();
import {makeRig, passes as makePasses} from './look';
import {makeRig2, passes2} from './look2';
import * as lavavoda from './worlds/lavavoda';
import * as banyan from './worlds/banyan';
import * as uros from './worlds/uros';
import * as vasa from './worlds/vasa';
import * as guano from './worlds/guano';
import * as rjukan from './worlds/rjukan';
import * as guver from './worlds/guver';
import * as teplo from './worlds/teplo';
import * as yama from './worlds/yama';
import * as kolodec from './worlds/kolodec';
import * as prud from './worlds/prud';
import * as glub from './worlds/glub';
import * as derev from './worlds/derev';
import * as vodopad from './worlds/vodopad';
import * as mosty from './worlds/mosty';
import * as sosul from './worlds/sosul';
import * as ozera from './worlds/ozera';
import * as iglu from './worlds/iglu';
import * as nebo from './worlds/nebo';
import * as pech from './worlds/pech';
import * as bashni from './worlds/bashni';
import * as pogreb from './worlds/pogreb';
import * as zheloba from './worlds/zheloba';
import * as karery from './worlds/karery';
import * as kratery from './worlds/kratery';
import * as aisberg from './worlds/aisberg';
import * as volna from './worlds/volna';
import * as plotiny from './worlds/plotiny';
import * as truby from './worlds/truby';
import * as teleskop from './worlds/teleskop';
import * as piramidy from './worlds/piramidy';
import * as metroglub from './worlds/metroglub';
import * as tonneli from './worlds/tonneli';
import * as rakety from './worlds/rakety';
import * as mayaki from './worlds/mayaki';
import * as fontany from './worlds/fontany';
import * as kolesa from './worlds/kolesa';
import * as peshchery from './worlds/peshchery';
import * as funikuler from './worlds/funikuler';
import * as polder from './worlds/polder';
import * as akveduk from './worlds/akveduk';
import * as dok from './worlds/dok';
import * as razvod from './worlds/razvod';
import * as gcans from './worlds/gcans';
import * as korabli from './worlds/korabli';
import * as podlodki from './worlds/podlodki';
import * as dyuny from './worlds/dyuny';
import * as izverzh from './worlds/izverzh';
import * as gory from './worlds/gory';
import * as vodmost from './worlds/vodmost';
import * as geyser from './worlds/geyser';
import * as shov from './worlds/shov';
import * as katok from './worlds/katok';
import * as krylo from './worlds/krylo';
import * as merzlota from './worlds/merzlota';
import * as vodbash from './worlds/vodbash';
import * as karst from './worlds/karst';
import * as lift from './worlds/lift';
import * as shar from './worlds/shar';
import * as ledokol from './worlds/ledokol';
import * as gradirnya from './worlds/gradirnya';
import * as vetryak from './worlds/vetryak';
import * as gidrant from './worlds/gidrant';
import * as koshglaz from './worlds/koshglaz';
import * as eskalator from './worlds/eskalator';
import * as kachalka from './worlds/kachalka';
import * as basseyny from './worlds/basseyny';
import * as stadiony from './worlds/stadiony';
import * as kolokola from './worlds/kolokola';
import * as meteority from './worlds/meteority';
import * as kesson from './worlds/kesson';
import * as snegpushka from './worlds/snegpushka';
import * as paternoster from './worlds/paternoster';
import * as kanatka from './worlds/kanatka';
import * as nizina from './worlds/nizina';
import * as kruche from './worlds/kruche';
import * as skaly from './worlds/skaly';
import * as dyry from './worlds/dyry';
import * as avsezd from './worlds/avsezd';
import * as gorki from './worlds/gorki';
import * as seysmo from './worlds/seysmo';
import * as taran from './worlds/taran';
import * as kran from './worlds/kran';
import * as gaes from './worlds/gaes';
import * as holod from './worlds/holod';
import * as kyariz from './worlds/kyariz';
import * as neftbak from './worlds/neftbak';
import * as zimnik from './worlds/zimnik';
import * as solbash from './worlds/solbash';
import * as kopenhill from './worlds/kopenhill';
import * as gigant from './worlds/gigant';
import * as angary from './worlds/angary';
import * as geyzery from './worlds/geyzery';
import * as flagi from './worlds/flagi';
import * as sneg from './worlds/sneg';
import * as drevnie from './worlds/drevnie';
import * as patoka from './worlds/patoka';
import * as zanzibar from './worlds/zanzibar';
import * as tulpan from './worlds/tulpan';
import * as svinvoyna from './worlds/svinvoyna';
import * as lestnicy from './worlds/lestnicy';
import * as pereezd from './worlds/pereezd';
import * as poezda from './worlds/poezda';
import * as zhara from './worlds/zhara';
import * as shiplift from './worlds/shiplift';
import * as zir from './worlds/zir';
import * as fan from './worlds/fan';
import * as kompost from './worlds/kompost';
import * as solnduh from './worlds/solnduh';
import * as banya from './worlds/banya';
import * as holodilnik from './worlds/holodilnik';
import * as tuman from './worlds/tuman';
import * as badgir from './worlds/badgir';
import * as ondol from './worlds/ondol';
import * as samovar from './worlds/samovar';
import * as teplica from './worlds/teplica';
import * as sietl from './worlds/sietl';
import * as smrad from './worlds/smrad';
import * as citicorp from './worlds/citicorp';
import * as peigneur from './worlds/peigneur';
import * as salton from './worlds/salton';
import * as pivo from './worlds/pivo';
import * as takoma from './worlds/takoma';
import * as avtobashnya from './worlds/avtobashnya';
import * as batiskaf from './worlds/batiskaf';
import * as kering from './worlds/kering';
import * as pilatus from './worlds/pilatus';
import * as vint from './worlds/vint';
import * as centralia from './worlds/centralia';
import * as muka from './worlds/muka';
import * as vajont from './worlds/vajont';
import * as kuron from './worlds/kuron';
import * as piza from './worlds/piza';
import * as nyos from './worlds/nyos';
import * as choluteca from './worlds/choluteca';
import * as rayon from './worlds/rayon';
import * as grad from './worlds/grad';
import * as smerchi from './worlds/smerchi';
import * as molnii from './worlds/molnii';
import * as veter from './worlds/veter';
import * as pustyni from './worlds/pustyni';
import * as skachki from './worlds/skachki';
import * as prilivy from './worlds/prilivy';
import * as volny from './worlds/volny';
import * as vodovorot from './worlds/vodovorot';
import * as lednik from './worlds/lednik';
import * as gazgolder from './worlds/gazgolder';
import * as pesok from './worlds/pesok';
import * as mose from './worlds/mose';
import * as plavmost from './worlds/plavmost';
import * as flip from './worlds/flip';
import * as snegboln from './worlds/snegboln';
import * as livni from './worlds/livni';
import * as parabola from './worlds/parabola';
import * as stuk from './worlds/stuk';
import * as shirdi from './worlds/shirdi';
import * as pnevmo from './worlds/pnevmo';
import * as silachi from './worlds/silachi';
import * as kamni from './worlds/kamni';
import * as vspyat from './worlds/vspyat';
import * as ostrova from './worlds/ostrova';
import * as snegshuba from './worlds/snegshuba';
import * as lopnula from './worlds/lopnula';
import * as soloma from './worlds/soloma';
import * as burzhuyka from './worlds/burzhuyka';
import * as semena from './worlds/semena';
import * as prosadka from './worlds/prosadka';
import * as nasos from './worlds/nasos';
import * as chemodan from './worlds/chemodan';
import * as solpesh from './worlds/solpesh';
import * as zagib from './worlds/zagib';
import * as telezoloto from './worlds/telezoloto';
import * as seif from './worlds/seif';
import * as banan from './worlds/banan';
import * as atoll from './worlds/atoll';
import * as everest from './worlds/everest';
import * as yabloko from './worlds/yabloko';
import * as sobor from './worlds/sobor';
import * as skafandr from './worlds/skafandr';
import * as klesh from './worlds/klesh';
import * as kapsula from './worlds/kapsula';
import * as niagara from './worlds/niagara';
import * as obelisk from './worlds/obelisk';
import * as ise from './worlds/ise';
import * as metropotop from './worlds/metropotop';
import * as bigben from './worlds/bigben';
import * as eddiston from './worlds/eddiston';
import * as shlyupka from './worlds/shlyupka';
import * as shield from './worlds/shield';
import * as yolka from './worlds/yolka';
import * as halley from './worlds/halley';
import * as lopast from './worlds/lopast';
import * as kamvata from './worlds/kamvata';
import * as kauchuk from './worlds/kauchuk';
import * as kaktus from './worlds/kaktus';
import * as shary from './worlds/shary';
import * as ichu from './worlds/ichu';
import * as cerknica from './worlds/cerknica';
import * as shiphol from './worlds/shiphol';
import * as nalevo from './worlds/nalevo';
import * as zershar from './worlds/zershar';
import * as sekvoya from './worlds/sekvoya';
import * as zapah from './worlds/zapah';
import * as olovo from './worlds/olovo';
import * as motor from './worlds/motor';
import * as ledkor from './worlds/ledkor';
import * as shiptormoz from './worlds/shiptormoz';
import * as pesokshar from './worlds/pesokshar';
import * as trubanogi from './worlds/trubanogi';
import * as podnyali from './worlds/podnyali';
import * as garage from './worlds/garage';

const {fontFamily: ROUND} = loadFont('normal', {weights: ['700'], subsets: ['cyrillic', 'latin']});
const {fontFamily: SERIF} = loadSerif('italic', {weights: ['400'], subsets: ['cyrillic', 'latin']});
const {fontFamily: HOOK} = loadHook('normal', {weights: ['700'], subsets: ['cyrillic', 'latin']});
const WORLDS: Record<string, any> = {banyan, uros, vasa, guver, rjukan, guano, lavavoda, skafandr, klesh, yabloko, everest, sobor, ise, kapsula, niagara, trubanogi, bigben, obelisk, metropotop, atoll, podnyali, pesokshar, shiptormoz, ledkor, garage, motor, olovo, zapah, sekvoya, zershar, nalevo, shiphol, cerknica, ichu, shary, eddiston, kaktus, kamvata, lopast, halley, yolka, kauchuk, telezoloto, shlyupka, shield, banan, zagib, seif, solpesh, chemodan, nasos, flip, plavmost, snegboln, mose, pesok, soloma, lopnula, semena, burzhuyka, snegshuba, prosadka, vspyat, ostrova, stuk, parabola, shirdi, ondol, gazgolder, lednik, vodovorot, volny, prilivy, livni, teplo, yama, kolodec, prud, glub, derev, vodopad, mosty, sosul, ozera, iglu, nebo, pech, bashni, pogreb, zheloba, shov, krylo, merzlota, vodbash, katok, karst, lift, karery, aisberg, volna, kratery, plotiny, geyser, shar, ledokol, gradirnya, vetryak, truby, teleskop, korabli, piramidy, metroglub, gcans, gidrant, koshglaz, eskalator, kachalka, basseyny, stadiony, tonneli, rakety, mayaki, fontany, funikuler, polder, dok, razvod, akveduk, kolokola, kolesa, peshchery, meteority, kesson, snegpushka, gaes, paternoster, avsezd, seysmo, taran, kran, gorki, kanatka, nizina, kruche, skaly, holod, dyry, kyariz, neftbak, solbash, zimnik, kopenhill, gigant, podlodki, dyuny, izverzh, gory, vodmost, avtobashnya, batiskaf, kering, pilatus, vint, angary, geyzery, flagi, sneg, drevnie, patoka, centralia, zanzibar, tulpan, svinvoyna, lestnicy, pereezd, poezda, zhara, shiplift, zir, fan, kompost, solnduh, banya, peigneur, pivo, takoma, muka, vajont, grad, smerchi, holodilnik, tuman, badgir, samovar, teplica, sietl, smrad, citicorp, salton, kuron, molnii, veter, pustyni, skachki, piza, nyos, choluteca, rayon, pnevmo, silachi, kamni};
// размер кадра берётся из композиции: Short 1080×1920, Long 1920×1080
const SS = 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * (3 - 2 * x);
// число или [от, до] или [от, до, p0, p1] — меняется на участке сцены p0..p1
const range = (v: any, p: number, d = 0) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * ease(clamp01(v.length > 2 ? (p - v[2]) / Math.max(1e-6, v[3] - v[2]) : p)) : v ?? d);
// всё числовое в props (кроме служебного) уходит в мир как параметр кадра
const RESERVED = new Set(['orbit', 'hook', 'dof', 'focus', 'fovK', 'camDur', 'bannerAt', 'bannerEnd', 'bannerY', 'bannerSize', 'rank', 'rankAt', 'rankKeep', 'rankOut', 'rankY', 'rankSize', 'meterIn', 'meterOut', 'meterY', 'clock', 'days', 'daysEnd']);
const isNum = (v: any) => typeof v === 'number' || (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'number'));

// камера мира может быть функцией глобального времени t (едет вместе с движущимся предметом)
// Облёт-хук (Денис 10.12): камера «вшух» облетает главный предмет, как профессиональная съёмка.
// orbit: {c:[x,y,z] центр, r:[r0,r1] радиус, h:[h0,h1] высота над центром, a:[deg0,deg1] угол (0 = со стороны +z), fov, at:[p0,p1]}
// Скорость: быстрый разгон и мягкая посадка (без рывка в конце). Вне участка at — обычная камера cam.
const whip = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const orbitAt = (o: any, p: number) => {
  const k = whip(clamp01(o.at ? (p - o.at[0]) / Math.max(1e-6, o.at[1] - o.at[0]) : p));
  const L = (v: any, d: number) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * k : v ?? d);
  const a = (L(o.a, 0) * Math.PI) / 180, r = L(o.r, 20), h = L(o.h, 6);
  const c = o.c;
  return {pos: [c[0] + r * Math.sin(a), c[1] + h, c[2] + r * Math.cos(a)], look: [c[0], c[1] + L(o.lift, 0), c[2]], fov: L(o.fov, 40)};
};
// путь с заданной скоростью: {h: [[p0, p1, s0, s1, v0, v1], …]} — v в ед./с, стыкуется между сценами без рывка (Эрмит)
export const pathVal = (v: any, p: number, sec: number) => {
  if (typeof v === 'number' || Array.isArray(v)) return range(v, p);
  const H: number[][] = v.h;
  let i = 0;
  while (i < H.length - 1 && p > H[i][1]) i++;
  const [p0, p1, s0, s1, v0, v1] = H[i];
  const d = Math.max(1e-6, p1 - p0), u = clamp01((p - p0) / d), T = d * sec, u2 = u * u, u3 = u2 * u;
  return s0 * (2 * u3 - 3 * u2 + 1) + s1 * (3 * u2 - 2 * u3) + v0 * T * (u3 - 2 * u2 + u) + v1 * T * (u3 - u2);
};
// камера едет за предметом (Ф5 «путь одного предмета»): fol: [план, план] из W.FOL — смещения от W.base(s)
const poseOf = (W: any, P: any, p: number, t = 0, sec = 3) => {
  if (P.fol) {
    const b = W.base(pathVal(P.s, p, sec));
    const g = (n: string) => { const o = W.FOL[n]; return {pos: o.pos.map((x: number, i: number) => x + b[i]), look: o.look.map((x: number, i: number) => x + b[i]), fov: o.fov}; };
    return camBetween(g(P.fol[0]), g(P.fol[1] ?? P.fol[0]), ease(clamp01(p / (P.camDur ?? 1))));
  }
  if (P.orbit) {
    const o = typeof P.orbit === 'string' ? W.ORBITS[P.orbit] : P.orbit;
    const pz = orbitAt(o, p);
    return camBetween(pz, pz, 0);
  }
  const C: Record<string, any> = W.CAMS;
  const g = (n: string) => (typeof C[n] === 'function' ? C[n](t) : C[n]);
  const a = g(P.cam[0]), b = g(P.cam[1] ?? P.cam[0]);
  return camBetween(a, b, ease(clamp01(p / (P.camDur ?? 1))));
};

const World: React.FC<{P: any; life: number; t0: number}> = ({P, life, t0}) => {
  const frame = useCurrentFrame();
  const {fps, width: SW, height: SH} = useVideoConfig();
  const {gl} = useThree();
  const Wm = WORLDS[P.world ?? 'teplo'];
  const S = useMemo(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMapping = THREE.NoToneMapping;
    const scene = new THREE.Scene();
    const sky = new THREE.Group();
    scene.add(sky);
    const v2 = Wm.LOOK === 2; // «Сплав 2» (28.12): включает сам мир — export const LOOK = 2
    const setTod = v2 ? makeRig2(scene, sky, gl, Wm) : makeRig(scene, sky);
    const w = Wm.build(scene, sky);
    const near = Wm.NEAR ?? 3;
    const camera = new THREE.PerspectiveCamera(40, SW / SH, near, 600);
    const far = Wm.FAR ?? 600;
    camera.far = far;
    const pipe = new Pipeline(gl, SW, SH, near, far, v2 ? 1.5 : SS, v2);
    const passes = v2 ? passes2({fog: Wm.FOG, ...(Wm.GRADE ?? {}), ...(P.post ?? {}), dof: P.dof}) : makePasses();
    const mb = P.orbit ? MBLUR() : null;
    if (mb) (passes as any[]).splice(v2 ? 4 : 1, 0, mb); // смаз движения только в сценах с облётом
    return {scene, sky, setTod, w, camera, pipe, passes, mb, prevYaw: null as null | number};
  }, []);
  useFrame(() => {
    const p = clamp01(frame / life);
    const c = poseOf(Wm, P, p, typeof P.t === 'number' ? P.t : t0 + frame / fps, life / fps);
    const cam = S.camera;
    cam.position.copy(c.pos);
    cam.quaternion.copy(c.q);
    cam.fov = c.fov * range(P.fovK, p, 1);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    if (Wm.SKYFOLLOW) S.sky.position.set(cam.position.x, 0, cam.position.z);
    // время суток: строка или список ключевых точек ['night', 'day', 'night'] — равномерно по сцене (todAt — свои доли)
    const tod: string[] = Array.isArray(P.tod) ? P.tod : [P.tod ?? 'day'];
    if (tod.length < 2) S.setTod(tod[0], tod[0], 0, S.w.lamps, S.w.wins);
    else {
      const at: number[] = P.todAt ?? tod.map((_, i) => i / (tod.length - 1));
      let i = 0;
      while (i < tod.length - 2 && p > at[i + 1]) i++;
      S.setTod(tod[i], tod[i + 1], ease(clamp01((p - at[i]) / Math.max(1e-6, at[i + 1] - at[i]))), S.w.lamps, S.w.wins);
    }
    const q: any = {t: t0 + frame / fps};
    for (const k of Object.keys(P)) if (!RESERVED.has(k) && !k.endsWith('Dur') && isNum(P[k])) q[k] = range(P[k], clamp01(p / (P[k + 'Dur'] ?? 1)));
    // ключевые точки: {k: [значения], at: [доли сцены]} — плавно по участкам
    for (const k of Object.keys(P)) {
      const v = P[k];
      if (v && typeof v === 'object' && Array.isArray(v.h)) q[k] = pathVal(v, p, life / fps);
      if (v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.k)) {
        const at: number[] = v.at ?? v.k.map((_: number, i: number) => i / (v.k.length - 1));
        let i = 0;
        while (i < v.k.length - 2 && p > at[i + 1]) i++;
        const f = ease(clamp01((p - at[i]) / Math.max(1e-6, at[i + 1] - at[i])));
        q[k] = p <= at[0] ? v.k[0] : p >= at[at.length - 1] ? v.k[v.k.length - 1] : v.k[i] + (v.k[i + 1] - v.k[i]) * f;
      }
    }
    S.w.animate(q);
    if (P.dof) for (const ps of S.passes as any[]) if (ps.u.uFocus !== undefined) S.pipe.mat(ps).uniforms.uFocus.value = (P.focus ? range(P.focus, p) : c.dist); // резкость — на главном предмете
    if (S.mb) {
      // смаз по горизонтали ∝ скорости поворота камеры (выдержка 180°), не больше 70 px
      const o = typeof P.orbit === 'string' ? Wm.ORBITS[P.orbit] : P.orbit;
      const d = 0.5 / life;
      const a0 = orbitAt(o, clamp01(p - d)), a1 = orbitAt(o, clamp01(p + d));
      const yaw = (v: number[]) => Math.atan2(v[0] - o.c[0], v[2] - o.c[2]);
      let dy = yaw(a1.pos) - yaw(a0.pos);
      if (dy > Math.PI) dy -= 2 * Math.PI;
      if (dy < -Math.PI) dy += 2 * Math.PI;
      const fpx = SH / 2 / Math.tan((cam.fov * Math.PI) / 360);
      const len = Math.max(-70, Math.min(70, dy * fpx * 0.5));
      S.pipe.mat(S.mb).uniforms.uDir.value.set(len, 0);
    }
    S.pipe.render(S.scene, cam, S.sky, S.passes, q.t, true);
  }, 1);
  return null;
};

// Подписи «как в атласе»: бумажный ярлык, от него линия с точкой к предмету
const Tags: React.FC<{P: any; life: number; t0: number}> = ({P, life, t0}) => {
  const frame = useCurrentFrame();
  const {fps, width: SW, height: SH} = useVideoConfig();
  const wide = SW > SH;
  const tt = typeof P.t === 'number' ? P.t : t0 + frame / fps;
  const Wm = WORLDS[P.world ?? 'teplo'];
  const cam = useMemo(() => new THREE.PerspectiveCamera(40, SW / SH, WORLDS[P.world ?? 'teplo'].NEAR ?? 3, 600), []);
  if (!P.tags?.length) return null;
  const p = clamp01(frame / life);
  const c = poseOf(Wm, P, p, tt, life / fps);
  cam.position.copy(c.pos);
  cam.quaternion.copy(c.q);
  cam.fov = c.fov * range(P.fovK, p, 1);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const v = new THREE.Vector3();
  const pr = (pt: any) => {
    let a = typeof pt === 'string' ? (pt[0] === '@' ? Wm.base(pathVal(P.s, p, life / fps)).map((x: number, i: number) => x + Wm.FT[pt.slice(1)][i]) : Wm.T[pt]) : pt;
    if (typeof a === 'function') a = a(tt);
    v.set(a[0], a[1], a[2]).project(cam);
    return [(v.x * 0.5 + 0.5) * SW, (1 - (v.y * 0.5 + 0.5)) * SH];
  };
  return (
    <svg width={SW} height={SH} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      {P.tags.map((tg: any, i: number) => {
        const op = clamp01((frame - (tg.at ?? 0) * life) / 8) * (1 - clamp01((frame - (tg.end ?? 1) * life + 8) / 8));
        if (op <= 0) return null;
        // точка-якорь всегда в кадре (слои тянутся вбок — сдвиг по x остаётся на том же слое);
        // ярлык целиком внутри кадра и не на строке субтитров (y≈1120)
        const [ax0, ay0] = pr(tg.t);
        const ax = Math.min(SW - 110, Math.max(110, ax0));
        const ay = Math.min(SH - (wide ? 170 : 260), Math.max(wide ? 150 : 220, ay0));
        const line = tg.dx !== undefined || tg.dy !== undefined;
        const fs = tg.size ?? 46;
        const w = Math.min(SW - 120, tg.s.length * fs * 0.56 + 48);
        const h = fs * 1.5;
        const bx = Math.min(SW - 60 - w, Math.max(60, ax + (tg.dx ?? 0) - w / 2));
        let ly = Math.min(SH - (wide ? 190 : 300), Math.max(wide ? 170 : 240, ay + (tg.dy ?? 0)));
        // не на строке субтитров (Short y≈1120, Long y≈930 — ниже неё ярлыков нет)
        if (wide) ly = Math.min(ly, 840);
        else if (ly > 1020 && ly < 1230) ly = ly < 1125 ? 1020 : 1230;
        const lx = Math.min(bx + w - 20, Math.max(bx + 20, ax + (tg.dx ?? 0)));
        return (
          <g key={i} opacity={op}>
            {line ? <path d={`M${ax} ${ay} Q${(ax + lx) / 2 + 24} ${(ay + ly) / 2 - 10} ${lx} ${ly}`} stroke="#3b2a1c" strokeWidth={3} fill="none" /> : null}
            {line ? <circle cx={ax} cy={ay} r={7} fill="#3b2a1c" /> : null}
            <rect x={bx + 4} y={ly - fs * 0.78 + 5} width={w} height={h} fill="rgba(59,42,28,0.35)" />
            <rect x={bx} y={ly - fs * 0.78} width={w} height={h} fill="#f6ecd2" stroke="#3b2a1c" strokeWidth={2.5} />
            <text x={bx + w / 2} y={ly + fs * 0.22} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={fs} fill="#3b2a1c" textLength={w - 40} lengthAdjust="spacingAndGlyphs">{tg.s}</text>
          </g>
        );
      })}
    </svg>
  );
};


// Заголовок-хук (Денис 10.12: солидно, для взрослых — без мигания и «светофора»).
// Слова плавно выезжают снизу из-под маски, белые; *слово* — одно акцентное, ровный жёлтый + линия-подчёркивание.
// hook: {lines: ['ЧТО БУДЕТ,', 'ЕСЛИ *ТУДА*', 'УПАДЁШЬ?'], at: 0, end: 1, y: 300, size: 112, step: 3}
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const HookTitle: React.FC<{H: any; life: number}> = ({H, life}) => {
  const frame = useCurrentFrame();
  const at = (H.at ?? 0) * life, end = (H.end ?? 1) * life, step = H.step ?? 3, size = H.size ?? 112;
  const out = 1 - clamp01((frame - end + 8) / 8);
  if (frame < at || out <= 0) return null;
  let n = 0;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: (H.y ?? 300) - size * 0.5, padding: `${size * 0.5}px 50px`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: size * 0.02, opacity: out, background: 'radial-gradient(ellipse 60% 55% at 50% 50%, rgba(12,16,22,0.42), rgba(12,16,22,0) 100%)'}}>
      {H.lines.map((ln: string, li: number) => (
        <div key={li} style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: size * 0.26}}>
          {ln.split(' ').map((w0: string, wi: number) => {
            const hot = /^\*.*\*[,.?!…]*$/.test(w0);
            const w = w0.replace(/\*/g, '');
            const f = frame - at - step * n++;
            const k = easeOut(f / 10);
            const u = easeOut((f - 8) / 12);
            return (
              <span key={wi} style={{position: 'relative', display: 'inline-block', overflow: 'hidden', padding: `0 ${size * 0.03}px ${size * 0.08}px`}}>
                <span style={{display: 'inline-block', fontFamily: HOOK, fontWeight: 700, fontSize: size, lineHeight: 1.08, letterSpacing: size * 0.01, textTransform: 'uppercase',
                  color: hot ? '#FFD54A' : '#FFFFFF', textShadow: `0 ${size * 0.04}px ${size * 0.12}px rgba(0,0,0,0.55), 0 0 ${size * 0.02}px rgba(0,0,0,0.6)`,
                  transform: `translateY(${(1 - k) * 105}%)`, opacity: clamp01(f / 4)}}>{w}</span>
                {hot ? <span style={{position: 'absolute', left: size * 0.03, bottom: size * 0.02, height: size * 0.06, width: `calc((100% - ${size * 0.06}px) * ${u})`, background: '#FFD54A', boxShadow: '0 2px 8px rgba(0,0,0,0.45)'}} /> : null}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const FsScene: React.FC<SceneProps> = ({scene, durationInFrames, life: lifeIn}) => {
  const P = scene.props;
  const frame = useCurrentFrame();
  const {width: SW, height: SH} = useVideoConfig();
  const life = lifeIn ?? Math.max(1, durationInFrames - 10);
  // настоящие фото мира (export const PHOTOS) должны загрузиться до первого кадра
  const photos: string[] = WORLDS[P.world ?? 'teplo'].PHOTOS ?? [];
  const [ready, setReady] = useState(() => hasPhotos(photos));
  const [hold] = useState(() => (ready ? null : delayRender('фото ' + photos.join(' '))));
  useEffect(() => {
    if (hold === null) return;
    loadPhotos(photos, staticFile).then(() => setReady(true)).catch((e) => cancelRender(e));
  }, []);
  useEffect(() => {
    if (ready && hold !== null) continueRender(hold);
  }, [ready]);
  const bIn = clamp01((frame - (P.bannerAt ?? 0) * life) / 8);
  const bOut = 1 - clamp01((frame - (P.bannerEnd ?? 1) * life + 8) / 8);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={SW} height={SH} camera={{fov: 40, position: [0, 3, 30], near: 3, far: 600}} gl={{preserveDrawingBuffer: true, antialias: false}}>
        {ready ? <World P={P} life={life} t0={scene.start ?? 0} /> : null}
      </ThreeCanvas>
      <Tags P={P} life={life} t0={scene.start ?? 0} />
      {P.rank !== undefined ? (
        // топ: номер места и название пункта (бумажный ярлык в стиле подписей)
        <div style={{position: 'absolute', left: 48, right: 48, top: P.rankY ?? 170, display: 'flex', alignItems: 'center', gap: 22, opacity: (P.rankKeep ? 1 : clamp01((frame - (P.rankAt ?? 0) * life) / 8)) * (P.rankOut ? 1 - clamp01((frame - life + 8) / 8) : 1), transform: `translateY(${P.rankKeep ? 0 : (1 - clamp01((frame - (P.rankAt ?? 0) * life) / 10)) * -30}px)`}}>
          <div style={{flex: '0 0 auto', width: 168, height: 168, borderRadius: 84, background: '#f6ecd2', border: '5px solid #3b2a1c', boxShadow: '6px 7px 0 rgba(59,42,28,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: ROUND, fontWeight: 700, fontSize: 104, color: '#c8483a', lineHeight: 1}}>
            {P.rank}
          </div>
          {P.rankTitle ? (
            <div style={{background: '#f6ecd2', border: '4px solid #3b2a1c', boxShadow: '6px 7px 0 rgba(59,42,28,0.35)', padding: '10px 22px', fontFamily: SERIF, fontStyle: 'italic', fontSize: P.rankSize ?? 52, lineHeight: 1.1, color: '#3b2a1c', maxWidth: 760}}>
              {P.rankTitle}
            </div>
          ) : null}
        </div>
      ) : null}
      {typeof P.meter === 'string' ? (
        // длинный ролик: глубина в правом верхнем углу (бумажный ярлык)
        <div style={{position: 'absolute', right: 56, top: P.meterY ?? 48, opacity: (P.meterIn ? clamp01(frame / 8) : 1) * (P.meterOut ? 1 - clamp01((frame - life + 8) / 8) : 1), background: '#f6ecd2', border: '4px solid #3b2a1c', boxShadow: '6px 7px 0 rgba(59,42,28,0.35)', padding: '8px 22px', fontFamily: ROUND, fontWeight: 700, fontSize: 54, lineHeight: 1.1, color: '#c8483a'}}>
          {P.meter}
        </div>
      ) : null}
      {Array.isArray(P.clock) ? (
        // бегущие часы (Ф4 «выключи это»): clock: [минуты от, до] — сколько прошло после выключения
        <div style={{position: 'absolute', left: 48, top: 60, background: '#23272f', border: '5px solid #f6ecd2', borderRadius: 14, boxShadow: '6px 7px 0 rgba(59,42,28,0.35)', padding: '6px 24px 10px', color: '#FFD54A', fontFamily: HOOK, fontWeight: 700, lineHeight: 1.05, textAlign: 'center'}}>
          <div style={{fontSize: 26, color: '#f6ecd2', letterSpacing: 2}}>ПРОШЛО</div>
          <div style={{fontSize: 78, fontVariantNumeric: 'tabular-nums', letterSpacing: 2}}>
            {(() => { const m = Math.floor(P.clock[0] + (P.clock[1] - P.clock[0]) * clamp01(frame / life) + 1e-6); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; })()}
          </div>
        </div>
      ) : null}
      {Array.isArray(P.days) ? (
        // счётчик дней (Ф5 «путь»): days: [от, до]
        <div style={{position: 'absolute', left: 48, top: 170, background: '#23272f', border: '5px solid #f6ecd2', borderRadius: 14, boxShadow: '6px 7px 0 rgba(59,42,28,0.35)', padding: '6px 28px 10px', color: '#FFD54A', fontFamily: HOOK, fontWeight: 700, lineHeight: 1.05, textAlign: 'center'}}>
          <div style={{fontSize: 34, color: '#f6ecd2', letterSpacing: 3}}>ДЕНЬ</div>
          <div style={{fontSize: 104, minWidth: 110, fontVariantNumeric: 'tabular-nums'}}>{Math.round(P.days[0] + (P.days[1] - P.days[0]) * clamp01(frame / life / (P.daysEnd ?? 0.9)))}</div>
        </div>
      ) : null}
      {P.hook ? <HookTitle H={P.hook} life={life} /> : null}
      {P.banner ? (
        <div style={{position: 'absolute', left: 50, right: 50, top: P.bannerY ?? 300, display: 'flex', justifyContent: 'center', opacity: bIn * bOut, transform: `scale(${0.85 + 0.15 * bIn})`}}>
          <div style={{textAlign: 'center', fontFamily: ROUND, fontWeight: 700, fontSize: P.bannerSize ?? 62, lineHeight: 1.15, whiteSpace: 'pre-line', color: '#FFD54A', WebkitTextStroke: '8px #2a1f00', paintOrder: 'stroke fill', textTransform: 'uppercase', padding: '14px 30px', borderRadius: 28, background: 'rgba(10,22,34,0.55)'}}>
            {P.banner}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
