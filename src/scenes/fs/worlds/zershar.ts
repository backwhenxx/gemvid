// @ts-nocheck
// Мир «Ёлочный шар» (28.12, «Разберём!», Ф2 «из чего это сделано»). Места (loc), все в одном начале координат, 1 ед. = 1 см (loc 3 — 1 ед. = 10 см, loc 4 — 10 см):
//  0 стол мастера: пузырь в штативе, льётся раствор / свинец · 1 горелка: трубка течёт, растёт пузырь · 2 разрез стекла: серебро садится · 3 завод: ящик 600 шт., машина-лента, море шаров
//  4 ёлка: шар, пластик, игрушки на прищепках · 5 тот же стол: чан с лаком, колпачок
// Шар: makeBall — стекло, жидкость по уровню (lv), зеркало растёт снизу (sv), краска (pt), круглое окно в стенке (op). Отражения — функция env в шейдере, без envMap.
// q: lv, jet, flask, sv, lead, fume | heat, sag, bub, fl | sug, set, lay | heap, run | cap, dip, pt, op | tw
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const softTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
const sprayGeo = () => { const P = []; const v = (a) => P.push(...a);
  const leaf = (o, a, L, w) => { const dx = Math.sin(a), dz = Math.cos(a), A = [o[0], o[1], o[2]], B = [o[0] + dx * L, o[1] - 0.05 * L, o[2] + dz * L], m = [o[0] + dx * L * 0.4, o[1], o[2] + dz * L * 0.4];
    const l = [m[0] - dz * w, m[1], m[2] + dx * w], r = [m[0] + dz * w, m[1], m[2] - dx * w], u = [m[0], m[1] + w * 0.75, m[2]], d = [m[0], m[1] - w * 0.75, m[2]];
    for (const [p, q] of [[l, u], [u, r], [r, d], [d, l]]) { v(A); v(p); v(q); v(B); v(q); v(p); } };
  leaf([0, 0, 0], 0, 1, 0.1);
  [[0.12, 0.44], [0.34, 0.42], [0.55, 0.33], [0.74, 0.22]].forEach(([s, L]) => { for (const k of [-1, 1]) leaf([0, 0, s], k * 0.85, L, 0.075); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
export const T = {
  silver: [-3.6, 2.2, 12.2], sugar: [3.5, 2.4, 12], ball: [3.4, 11.6, 3], lead: [1.5, 7, 4.6], tube: [-5, 8.4, 0.8], egg: [5.6, 2.8, 8.4], skin: [2.6, 12.4, 3],
  ion: [-3.2, 8.2, 1.4], sug2: [2.8, 9.4, 1.4], lay: [2.4, 0.5, 2.2], glass: [-2.6, -5, 2.2], crate: [-10.4, 5.4, 19], ribbon: [-3, 13.2, 0], bulb: [4, 10.6, 0.5], inside: [1.6, 13.2, 3], out: [-3.6, 15, 3],
  glassB: [-1.5, 10.8, 7.7], plast: [1.5, 7.7, 8.5], clip: [-1.55, 5.5, 8],
};
export const CAMS = {
  h0: {pos: [5.5, 14.5, 35], look: [0.5, 9.4, 0], fov: 42}, h1: {pos: [2.5, 12.5, 29.5], look: [0.2, 9.2, 0], fov: 42}, ing: {pos: [-0.6, 13.5, 33], look: [0, 6.6, 2], fov: 42}, q1: {pos: [-3.5, 12, 26], look: [0, 8.6, 0], fov: 42},
  c0: {pos: [-5, 11.5, 31], look: [0, 9, 0], fov: 42}, c1: {pos: [3.5, 14.5, 32], look: [0.3, 9.6, 0], fov: 42}, c2: {pos: [2, 12, 27], look: [0, 9.6, 0], fov: 42},
  b0: {pos: [-5, 12.5, 32], look: [0, 6.6, 0], fov: 42}, b1: {pos: [-1.5, 11, 27], look: [0, 7, 0], fov: 42}, b2: {pos: [4, 11.5, 31], look: [0.2, 7, 0], fov: 42},
  g0: {pos: [2, 5.5, 30], look: [0, 3.4, 0], fov: 42}, g1: {pos: [-1.5, 4.6, 25], look: [0, 2.6, 0], fov: 42}, g2: {pos: [-3, 7, 20], look: [0, 1.2, 0], fov: 42},
  f0: {pos: [-6.5, 14, 42], look: [-10.2, 6.2, 16], fov: 42}, f1: {pos: [4, 14, 33], look: [0, 9.4, 0], fov: 42}, f2: {pos: [7, 25, 47], look: [0, 6, 6], fov: 42},
  p0: {pos: [4, 17, 38], look: [0, 10.4, 0], fov: 42}, p1: {pos: [1.5, 15, 31], look: [0, 11.4, 0], fov: 42}, k0: {pos: [-4, 14, 32], look: [0, 9.2, 0], fov: 42}, k1: {pos: [1, 13, 27], look: [0, 9.6, 0], fov: 42},
  t0: {pos: [-0.4, 9.8, 14], look: [-1.3, 9.5, 7], fov: 42}, t1: {pos: [1, 9.4, 21], look: [0, 8, 6], fov: 42}, t2: {pos: [-2.2, 9.9, 13.2], look: [-1.45, 9.5, 7], fov: 42},
  cover: {pos: [0.5, 9.6, 15.5], look: [-0.9, 9.3, 7], fov: 42},
};
const ENV = /* glsl */`
uniform vec3 uE0, uE1, uE2, uBo; uniform float uG;
float bx(float x, float w, float s){ return smoothstep(w+s, w-s, abs(x)); }
vec3 env(vec3 r){
  float h = r.y, az = atan(r.x, r.z);
  vec3 c = mix(uE1, uE2, smoothstep(0., .85, h));
  float fl = smoothstep(.0, -.05, h); float pd = max(.05, -h); vec2 fp = r.xz/pd; float pk = smoothstep(.0,.05,abs(fract(fp.x*.55)-.5));
  vec3 fc = uE0*(.35+1.1*smoothstep(-.05,-.75,h))*(.55+.45*pk); float wl = smoothstep(.06,.1,abs(fract(az*3.2)-.5)); c = mix(c*(.3+1.15*smoothstep(0.,.75,h))*(.72+.28*wl), fc, fl);
  if(uBo.x >= 0.){ float bo = smoothstep(-.60,-.62,h); fc = mix(fc, vec3(.05,.11,.2), bo); fc = mix(fc, uBo, smoothstep(-.67,-.69,h)); c = mix(c, fc, fl); }
  float jx = (az-.25)*4.2, jid = floor(jx), jf = abs(fract(jx)-.5); float jn = fract(sin(jid*37.7)*91.3); float jh = .14+.13*jn;
  if(az > -.45 && az < 1.45 && uG < .5) c = mix(c, jn < .33 ? vec3(.75,.3,.06) : jn < .66 ? vec3(.12,.3,.5) : vec3(.6,.1,.07), step(jf,.33)*step(.03,h)*step(h,jh)*.85);
  float x = (az+.92)/.36, y = (h-.45)/.24;
  c = mix(c, vec3(1.15,1.28,1.5), bx(x,1.,.05)*bx(y,1.,.05)*(1.-.75*bx(x,.05,.03))*(1.-.75*bx(y-.1,.06,.03)));
  x = (az-1.75)/.3; c = mix(c, vec3(.8,.9,1.1), bx(x,1.,.07)*bx(y,1.,.07)*(1.-.75*bx(x,.06,.03)));
  c += vec3(1.7,1.15,.55)*smoothstep(.955,.985, dot(r, normalize(vec3(.62,.42,.66))));
  if(uG > .5){ vec2 g = vec2(az*2.6, h*4.2); vec2 id = floor(g); float k = fract(sin(dot(id, vec2(12.9,78.2)))*43758.5); vec2 f = fract(g)-.5 - .28*(vec2(fract(k*17.3), fract(k*41.7))*2.-1.);
    c += (k > .5 ? vec3(1.5,1.,.35) : vec3(1.3,.45,.25))*smoothstep(.2,.1,length(f*vec2(1.,.8)))*step(.82,k)*.8; }
  return c; }
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
const VS = /* glsl */`varying vec3 vN, vW, vL; void main(){ vL = position; mat4 M = modelMatrix;
#ifdef USE_INSTANCING
M = modelMatrix*instanceMatrix;
#endif
vec4 w = M*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(M)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 90; scene.fog.far = 360; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.far = 140; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {wallA: '#6f8f8c', wallB: '#678683', wains: '#dcc7a4', frame: '#efe2ca', table: '#a8764a', tableB: '#99693f', iron: '#4c525c', brass: '#d9a441', dark: '#3a3f4b', enamel: '#e9e3d4', enamelB: '#3f6f9c', egg: '#f3dcc0', eggIn: '#fffaf0', cloth: '#c9553f', clothB: '#e9dcc0',
    brickA: '#a8604a', floorF: '#8b8f98', floorG: '#7f838d', mach: '#4f8a86', machB: '#3f6e74', gold: '#e6b23c', plank: '#b9875a', plankB: '#ad7a4f', sofa: '#4f7f86', gift1: '#b8402f', gift2: '#e2b04a', gift3: '#4a8f6a', bow: '#f4ead8', pin: '#d9b27c'});
  const {add, box, cyl, blob} = K;
  const L = [0, 1, 2, 3, 4, 5].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const tex = softTex(), spray = sprayGeo(), M4 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1);
  const basic = (color, o = {}) => new THREE.MeshBasicMaterial({color, ...o}), C = (h) => new THREE.Color(h);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.5, ...o});
  const ENVS = [{uE0: {value: C('#8a5c38')}, uE1: {value: C('#54706e')}, uE2: {value: C('#8fa19a')}, uG: {value: 0}, uBo: {value: C('#6d8787')}}, {uE0: {value: C('#7a4a34')}, uE1: {value: C('#2f6b52')}, uE2: {value: C('#6f8f86')}, uG: {value: 1}, uBo: {value: new THREE.Color(-1, 0, 0)}}, {uE0: {value: C('#8d929c')}, uE1: {value: C('#b98a72')}, uE2: {value: C('#dfe3ea')}, uG: {value: 0}, uBo: {value: new THREE.Color(-1, 0, 0)}}]; ENVS.push({...ENVS[0], uBo: {value: C('#8a1a14')}}, {...ENVS[0], uBo: {value: new THREE.Color(-1, 0, 0)}});

  // ── материалы шара: стекло, зеркало, краска
  const glassMat = (E = 0) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: DS, uniforms: {...ENVS[E], uHeat: {value: 0}, uA: {value: 1}, uOp: {value: 0}}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uHeat, uA, uOp; ${ENV}
    void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if(!gl_FrontFacing) n = -n; float f = pow(1. - abs(dot(n, v)), 2.4); if(uOp > .001 && dot(normalize(vL), normalize(vec3(.3,.3,.9))) > 1. - .2*uOp) discard;
      vec3 e = env(reflect(v, n)); float hi = smoothstep(.75, 1.3, max(e.r, e.b)); vec3 c = mix(vec3(.62,.82,.86), e, .35) + e*hi*.6; float a = .07 + .7*f + .55*hi;
      float g = uHeat*exp(-vL.x*vL.x/9.); c = mix(c, vec3(2.0,.62,.12)*(1.+.4*f), clamp(g*1.1,0.,1.)); a = mix(a, .93, clamp(g,0.,1.)); gl_FragColor = vec4(c, a*uA*(gl_FrontFacing ? 1. : .45)); }`});
  const mirMat = (E = 0) => new THREE.ShaderMaterial({side: DS, uniforms: {...ENVS[E], uLv: {value: -9}, uDull: {value: 0}, uOp: {value: 0}}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uLv, uDull, uOp; ${ENV}
    void main(){ float nn = n3(vL*1.1)*1.5 + n3(vL*3.7)*.5 - 1.; float d = uLv + nn - vL.y; if(d < 0.) discard; if(uOp > .001 && dot(normalize(vL), normalize(vec3(.3,.3,.9))) > 1. - .2*uOp) discard;
      vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if(!gl_FrontFacing) n = -n; vec3 e = env(reflect(v, n)); float f = pow(1. - abs(dot(n, v)), 3.);
      float L0 = dot(e, vec3(.3,.5,.2)); vec3 c = mix(vec3(L0), e, .62)*vec3(1.2,1.24,1.3); c = pow(c, vec3(1.55))*vec3(1.95,2.02,2.12) + .012 + .22*f*f; float g = dot(c, vec3(.33)); c = mix(c, vec3(.36,.39,.45)*(.3+g*.9), uDull); c = mix(vec3(.23,.17,.12), c, smoothstep(0., .9, d)); gl_FragColor = vec4(c, 1.); }`});
  const pntMat = (col, E = 0) => new THREE.ShaderMaterial({side: DS, uniforms: {...ENVS[E], uLv: {value: 99}, uCol: {value: C(col)}, uOp: {value: 0}}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; uniform float uLv, uOp; uniform vec3 uCol; ${ENV}
    void main(){ if(vL.y > uLv) discard; if(uOp > .001 && dot(normalize(vL), normalize(vec3(.3,.3,.9))) > 1. - .2*uOp) discard; vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if(!gl_FrontFacing) n = -n; vec3 e = env(reflect(v, n)); float f = pow(1. - abs(dot(n, v)), 3.);
      float df = .55 + .5*max(0., dot(n, normalize(vec3(-.5,.75,.6)))); vec3 c = uCol*(df*.75 + .9*e) + e*smoothstep(.7,1.3,e.b)*.35 + e*f*.35; gl_FragColor = vec4(c, 1.); }`});
  const R = 5, prof = (r, k, stem) => { const P = [], a1 = Math.acos(0.75 / R); for (let i = 0; i <= 30; i++) { const a = lerp(-Math.PI / 2, a1, i / 30); P.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r)); } P.push(new THREE.Vector2(0.75 * k, R + 0.25)); P.push(new THREE.Vector2(0.72 * k, R + stem)); return new THREE.LatheGeometry(P, 56); };
  const GL = {}; const geo = (r, k, s) => (GL[`${r}_${k}_${s}`] ??= prof(r, k, s));
  const makeBall = (parent, o = {}) => {
    const s = o.stem ?? 4.6, E = o.E ?? 0, g = new THREE.Group(); parent.add(g); g.position.set(...(o.at ?? [0, 0, 0])); g.scale.setScalar(o.s ?? 1);
    const me = (ge, m, ro) => { const x = new THREE.Mesh(ge, m); x.renderOrder = ro; x.frustumCulled = false; g.add(x); return x; };
    const gm = glassMat(E), mm = mirMat(E), pm = pntMat(o.col ?? '#c8281e', E), lm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.FrontSide, uniforms: {uLv: {value: 0}, uCol: {value: C('#7fc4e6')}, uAl: {value: 0.62}}, vertexShader: VS, fragmentShader: 'varying vec3 vN, vW, vL; uniform float uLv, uAl; uniform vec3 uCol; void main(){ if(vL.y > uLv) discard; vec3 v = normalize(vW-cameraPosition); float f = 1.-abs(dot(normalize(vN), v)); gl_FragColor = vec4(uCol*(1.05-.45*f), uAl+.2*f); }'});
    const glass = me(geo(5, 1, s), gm, 8), mir = me(geo(4.93, 0.9, s * 0.8), mm, 2), pnt = me(geo(5.06, 1.08, s * 0.55), pm, 3), liq = me(geo(4.88, 0.85, s), lm, 5);
    const topM = basic('#d6f1fb', {transparent: true, opacity: 0.8, depthWrite: false}), top = me(new THREE.CircleGeometry(1, 40), topM, 6); top.rotation.x = -Math.PI / 2; mir.castShadow = pnt.castShadow = false;
    const sh = me(new THREE.SphereGeometry(4.6, 16, 12), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), 0); sh.castShadow = true; sh.userData.noLine = true; liq.userData.noLine = top.userData.noLine = true;
    const set = (p) => { const lv = p.lv ?? 0; liq.visible = top.visible = lv > 0.005; const y = lerp(-4.85, 4.7, lv); lm.uniforms.uLv.value = y; const rr = Math.sqrt(Math.max(0.3, 4.86 * 4.86 - y * y)); top.position.y = y; top.scale.set(rr, rr, 1);
      lm.uniforms.uCol.value.set(p.lc ?? '#7fc4e6'); lm.uniforms.uAl.value = p.la ?? 0.5; topM.color.set(p.tc ?? '#d6f1fb'); topM.opacity = p.ta ?? 0.75;
      const sv = p.sv ?? 0; mir.visible = sv > 0.005; mm.uniforms.uLv.value = lerp(-6.2, 11.5, sv); mm.uniforms.uDull.value = p.dull ?? 0; pnt.visible = (p.pt ?? 0) > 0.005; pm.uniforms.uLv.value = lerp(-5.2, 9, p.pt ?? 0);
      mm.uniforms.uOp.value = pm.uniforms.uOp.value = gm.uniforms.uOp.value = p.op ?? 0; sh.visible = p.shadow ?? true; };
    set(o); return {g, set, pm, gm, mm};
  };

  // ── мастерская: стена, окно, стол, полка с банками
  const flakes = [];
  const bench = (p, wx) => {
    for (let i = -10; i <= 10; i++) box(6, 80, 1, i % 2 ? 'wallA' : 'wallB', i * 6, 20, -30.5, {parent: p, r: 0.03, cast: false});
    box(130, 0.9, 1.6, 'frame', 0, 2.5, -29.4, {parent: p, r: 0.1}); box(130, 22, 0.7, 'wains', 0, -9, -29.7, {parent: p, r: 0.05});
    { const x = wx; box(15, 20, 1, 'frame', x, 18, -29.6, {parent: p, r: 0.1}); add(new THREE.PlaneGeometry(13, 18), 'x', x, 18, -29.0, {parent: p, cast: false, recv: false, material: basic('#5f83b8')});
      const sn = new THREE.Shape(); sn.moveTo(-6.5, -9); sn.lineTo(6.5, -9); sn.lineTo(6.5, -4.6); sn.quadraticCurveTo(2, -2.8, -1, -4.4); sn.quadraticCurveTo(-4, -5.6, -6.5, -3.8); sn.closePath(); add(new THREE.ShapeGeometry(sn, 10), 'x', x, 18, -28.8, {parent: p, cast: false, recv: false, material: basic('#d3dff0')});
      box(3.4, 2.6, 0.1, 'x', x - 2.4, 14.6, -28.75, {parent: p, cast: false, material: basic('#8a5a4a')}); add(new THREE.CircleGeometry(2.7, 3, Math.PI / 2), 'x', x - 2.4, 16.6, -28.6, {parent: p, cast: false, material: basic('#eef3fb')}); add(new THREE.PlaneGeometry(0.9, 0.9), 'x', x - 2.6, 14.7, -28.6, {parent: p, cast: false, material: basic('#ffd47a')});
      for (let i = 0; i < 16; i++) flakes.push([add(new THREE.CircleGeometry(0.18, 8), 'x', x, 0, -28.4, {parent: p, cast: false, recv: false, material: basic('#f4f8ff')}), x - 6 + 12 * hash3(i, x, 1), hash3(i, x, 2)]);
      box(0.6, 18, 0.5, 'frame', x, 18, -28.2, {parent: p, r: 0.05}); box(13, 0.6, 0.5, 'frame', x, 20, -28.2, {parent: p, r: 0.05}); box(17, 1, 3, 'frame', x, 8, -28.4, {parent: p, r: 0.15}); }
    const sx = -wx * 1.05; for (const y of [12, 22]) { box(20, 0.8, 4, 'woodDark', sx, y, -27.6, {parent: p, r: 0.1});
      for (let i = 0; i < 6; i++) { const h = 3 + 2.4 * hash3(i, y, sx), rr = 1.1 + 0.4 * hash3(i, y, 3), c = ['jarA', 'enamelB', 'jarC', 'enamel', 'cloth', 'brass'][(i + y) % 6]; cyl(rr, rr, h, c, sx - 8 + i * 3.2, y + 0.4 + h / 2, -27.6, {parent: p, seg: 14}); cyl(rr * 0.6, rr * 0.8, 0.8, 'woodDark', sx - 8 + i * 3.2, y + 0.7 + h, -27.6, {parent: p, seg: 10}); } }
    for (let i = -7; i <= 7; i++) box(5.94, 2, 46, i % 2 ? 'table' : 'tableB', i * 6, -1, 3, {parent: p, r: 0.12});
    const pl = new THREE.PointLight('#ffc98a', 420, 80, 1.6); pl.position.set(17, 22, 18); p.add(pl);
  };
  const jar = (p, x, z, r, h, col, fill = 0.7) => { cyl(r * 0.9, r * 0.9, h * fill, col, x, 0.1 + h * fill / 2, z, {parent: p, seg: 18}); const m = cyl(r, r, h, 'x', x, h / 2, z, {parent: p, seg: 22, open: true, material: glassMat(0), cast: false, ro: 7}); return m; };
  const sugar = (p, x, z, k = 1) => { const S = []; for (let i = 0; i < 9; i++) { const l = i < 5 ? 0 : i < 8 ? 1 : 2, a = i * 1.26 + l; S.push(box(1.5 * k, 1.4 * k, 1.5 * k, '#fdfbf5', x + (l === 2 ? 0 : Math.sin(a) * (1.7 - l * 0.8) * k), (0.72 + l * 1.42) * k, z + (l === 2 ? 0 : Math.cos(a) * (1.7 - l * 0.8) * k), {parent: p, r: 0.12 * k, rot: [0, a * 1.7, 0]})); } return S; };
  const tubes = (p, x, z, a) => { for (let i = 0; i < 4; i++) { const m = cyl(0.42, 0.42, 17, 'x', x, 0.45 + (i === 3 ? 0.75 : 0), z + (i === 3 ? 1 : i) * 0.95, {parent: p, seg: 12, open: true, material: glassMat(0), cast: false, ro: 7}); m.rotation.set(0, a, Math.PI / 2); } };

  // ── 0: пузырь в штативе
  bench(L[0], -13);
  const BY = 9.4, B0 = makeBall(L[0], {at: [0, BY, 0]});
  const stand = (p) => { box(9, 1, 7, 'iron', -8, 0.55, -4, {parent: p, r: 0.2}); cyl(0.38, 0.38, 24, 'metal', -8, 12.5, -4, {parent: p, seg: 12}); const a = cyl(0.3, 0.3, 8.4, 'metal', -4.2, 17.2, -2.1, {parent: p, seg: 10}); a.quaternion.setFromUnitVectors(YA, V1.set(7.2, 0, 3.6).normalize()); box(1.6, 1.8, 1.6, 'brass', -8, 17.2, -4, {parent: p, r: 0.2}); add(new THREE.TorusGeometry(1.05, 0.3, 8, 24), 'brass', 0, 17.2, 0, {parent: p, rot: [Math.PI / 2, 0, 0]}); };
  stand(L[0]);
  cyl(7, 5.2, 3.2, 'enamel', 0, 1.7, 0, {parent: L[0], seg: 32, open: true, mat: {side: DS}}); add(new THREE.TorusGeometry(7, 0.28, 8, 36), 'enamelB', 0, 3.3, 0, {parent: L[0], rot: [Math.PI / 2, 0, 0]}); cyl(6.5, 6.5, 0.2, '#a9cfd6', 0, 2.6, 0, {parent: L[0], seg: 32, cast: false});
  jar(L[0], -3.6, 10.6, 1.8, 4.2, '#c9ced6', 0.62); sugar(L[0], 3.5, 10.8, 0.95); tubes(L[0], 1, 14, 0.16);
  { const m = box(8, 0.35, 5, 'cloth', -7, 0.2, 14.5, {parent: L[0], r: 0.15, rot: [0, 0.3, 0]}); box(8.05, 0.37, 0.7, 'clothB', -7, 0.21, 14.5, {parent: L[0], r: 0.1, rot: [0, 0.3, 0]}); }
  { const g = new THREE.Group(); g.position.set(7.5, 0.3, 15); g.rotation.y = 0.9; L[0].add(g); cyl(0.2, 0.26, 7, 'brass', 0, 0.2, 0, {parent: g, rot: [0, 0, Math.PI / 2], seg: 8}); const s = add(new THREE.SphereGeometry(1.2, 14, 8), 'brass', -4.4, 0.3, 0, {parent: g}); s.scale.set(1.2, 0.4, 0.9); }
  // колба и ковш
  const flP = [[0.01, 0], [3, 0], [3.1, 0.5], [0.95, 5], [0.9, 7], [1.15, 7.2]].map((p) => new THREE.Vector2(...p)), flask = new THREE.Group(); L[0].add(flask); { const m = new THREE.Mesh(new THREE.LatheGeometry(flP, 28), glassMat(0)); m.renderOrder = 9; flask.add(m); }
  const flLq = new THREE.Mesh(new THREE.LatheGeometry([[0.01, 0.2], [2.7, 0.25], [2.75, 0.6], [0.8, 4.9], [0.01, 4.9]].map((p) => new THREE.Vector2(...p)), 24), std('#8fd0ee', {transparent: true, opacity: 0.75, depthWrite: false, emissive: '#4f9fc8', emissiveIntensity: 0.3})); flLq.renderOrder = 8; flLq.userData.noLine = true; flask.add(flLq);
  const ladle = new THREE.Group(); L[0].add(ladle); { const m = add(new THREE.SphereGeometry(2.3, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 'iron', 0, 0, 0, {parent: ladle, mat: {side: DS}}); cyl(2.1, 2.1, 0.12, 'x', 0, -0.35, 0, {parent: ladle, seg: 22, cast: false, material: std('#9aa2ae', {metalness: 0.2, roughness: 0.3, emissive: '#6d7480', emissiveIntensity: 0.4})}); cyl(0.3, 0.34, 12, 'iron', 8, 0.4, 0, {parent: ladle, rot: [0, 0, Math.PI / 2], seg: 8}); }
  const jetG = new THREE.CylinderGeometry(0.2, 0.26, 1, 10); jetG.translate(0, -0.5, 0); const jetM = std('#a5dcf5', {emissive: '#6fb8de', emissiveIntensity: 0.45}), jet = add(jetG, 'x', 0, 0, 0, {parent: L[0], material: jetM, cast: false, ro: 4});
  const puff = (parent, n, color) => { const Ls = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, color, transparent: true, opacity: 0, depthWrite: false})); s.renderOrder = 22; s.userData.noLine = true; parent.add(s); Ls.push(s); } return Ls; };
  const fume = puff(L[0], 16, '#a9c46a'), steam = puff(L[0], 8, '#eef4f6');

  // ── 1: горелка
  bench(L[1], 13); const TY = 9.2;
  const tN = 96, tS = 32, tGeo = new THREE.BufferGeometry(), tPos = new Float32Array((tN + 1) * (tS + 1) * 3), tNor = new Float32Array(tPos.length); { const I = []; for (let i = 0; i < tN; i++) for (let j = 0; j < tS; j++) { const a = i * (tS + 1) + j, b = a + 1, c = a + tS + 1, d = c + 1; I.push(a, b, c, b, d, c); } tGeo.setIndex(I); tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tGeo.setAttribute('normal', new THREE.BufferAttribute(tNor, 3)); }
  const tMat = glassMat(0), tM = new THREE.Mesh(tGeo, tMat); tM.position.y = TY; tM.renderOrder = 8; tM.frustumCulled = false; L[1].add(tM);
  const marks = [-10.5, 10.5].map((x) => { const g = new THREE.Group(); g.position.set(x, TY, 0); L[1].add(g); cyl(1.02, 1.02, 1.5, 'cloth', 0, 0, 0, {parent: g, rot: [0, 0, Math.PI / 2], seg: 14}); box(1.52, 0.4, 0.5, 'clothB', 0, 0.98, 0, {parent: g, r: 0.05}); return g; });
  for (const x of [-7.6, 7.6]) { box(1.4, 7.4, 3, 'wood', x, 3.9, 0, {parent: L[1], r: 0.15}); for (const z of [-0.95, 0.95]) { const m = cyl(0.62, 0.62, 1.8, 'metal', x, 7.85, z, {parent: L[1], seg: 14, rot: [0, 0, Math.PI / 2]}); } box(3.6, 0.6, 5, 'woodDark', x, 0.35, 0, {parent: L[1], r: 0.1}); }
  cyl(0.85, 1, 3.4, 'brass', 0, 1.9, 0, {parent: L[1], seg: 18}); cyl(2.2, 2.5, 0.7, 'iron', 0, 0.4, 0, {parent: L[1], seg: 22}); cyl(1.05, 0.95, 0.5, 'iron', 0, 3.7, 0, {parent: L[1], seg: 18}); K.tube([[2.2, 0.5, 0], [6, 0.4, 3], [12, 0.4, 2], [20, 0.4, 5]], 0.35, 'cloth', {parent: L[1]});
  const flG = new THREE.ConeGeometry(1, 1, 14, 4, true); flG.translate(0, 0.5, 0); const flA = [['#3f7fe8', 1.0, 0.5], ['#6fb4ff', 0.62, 0.7], ['#ffb347', 0.8, 0.45]].map(([c, r, o], i) => { const m = add(flG, 'x', 0, 3.9, 0, {parent: L[1], cast: false, recv: false, ro: 9 + i, material: basic(c, {transparent: true, opacity: o, depthWrite: false, side: DS})}); m.userData.noLine = true; m.userData.r = r; return m; });
  const hotL = new THREE.PointLight('#ff8a3a', 0, 50, 1.5); hotL.position.set(0, 9, 6); L[1].add(hotL);
  // яйцо и половинки скорлупы
  { const eg = (x, y, z, th0, th1, rot, sc = 1) => { const g = new THREE.SphereGeometry(1.75 * sc, 22, 14, 0, Math.PI * 2, th0, th1); g.scale(1, 1.28, 1); const o = add(g, 'egg', x, y, z, {parent: L[1], rot, mat: {side: THREE.FrontSide, smooth: true}}); const g2 = new THREE.SphereGeometry(1.66 * sc, 22, 14, 0, Math.PI * 2, th0, th1); g2.scale(1, 1.28, 1); add(g2, 'eggIn', x, y, z, {parent: L[1], rot, cast: false, mat: {side: THREE.BackSide, smooth: true}}); return o; };
    eg(5.4, 2.1, 9, Math.PI * 0.48, Math.PI * 0.52, [0.35, 0, -0.2]); eg(1.9, 1.75, 11.5, Math.PI * 0.5, Math.PI * 0.5, [-0.9, 0.5, 0.7]); eg(-6.4, 1.72, 10.5, 0, Math.PI, [0, 0.4, Math.PI / 2 - 0.1]); }
  tubes(L[1], -1, 15.4, -0.12);

  // ── 2: разрез: стекло внизу, раствор сверху
  { const p = L[2]; add(new THREE.PlaneGeometry(70, 60), 'x', 0, 24, -9, {parent: p, cast: false, material: basic('#5aa9cf')}); box(70, 40, 9, 'x', 0, 20, -4.4, {parent: p, r: 0.1, cast: false, material: basic('#7cc3e2', {transparent: true, opacity: 0.35, depthWrite: false})});
    box(70, 14, 10, 'x', 0, -7, -3.6, {parent: p, r: 0.15, material: std('#a9dcd0', {roughness: 0.25, emissive: '#5fa79a', emissiveIntensity: 0.25})});
    for (let i = 0; i < 9; i++) { const m = add(new THREE.PlaneGeometry(0.5 + 0.7 * hash3(i, 1, 1), 26), 'x', -16 + i * 4 + 2 * hash3(i, 2, 2), -7, 1.46, {parent: p, cast: false, material: basic('#d8f5ee', {transparent: true, opacity: 0.35, depthWrite: false})}); m.rotation.z = -0.6; m.scale.y = 0.62; m.userData.noLine = true; }
    for (let i = 0; i < 14; i++) add(new THREE.SphereGeometry(0.16 + 0.2 * hash3(i, 3, 3), 10, 8), 'x', -9 + 18 * hash3(i, 4, 4), -2 - 9 * hash3(i, 5, 5), 1.5, {parent: p, cast: false, material: basic('#e9fbf7')}); }
  const NX = 17, NZ = 5, NA = NX * NZ * 2, ag = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 18, 14), std('#ffffff', {roughness: 0.25, emissive: '#5f7da6', emissiveIntensity: 0.28}), NA); ag.castShadow = true; ag.frustumCulled = false; L[2].add(ag);
  const AD = Array.from({length: NA}, (_, i) => { const l = Math.floor(i / (NX * NZ)), k = i % (NX * NZ), a = k % NX, b = Math.floor(k / NX); return {h: [lerp(-10.5, 10.5, hash3(i, 1, 7)), lerp(2.6, 15, hash3(i, 2, 7)), lerp(-3.4, 2.2, hash3(i, 3, 7))], s: [(a - (NX - 1) / 2) * 1.24 + (b % 2) * 0.62 + l * 0.3, 0.62 + l * 1.02, 0.8 - b * 1.08 + l * 0.4], p: 0.62 * hash3(i, 5, 7) + (l ? 0.12 : 0), w: hash3(i, 6, 7) * 6.28}; });
  const cAg0 = C('#5d8fb0'), cAg1 = C('#c3d2e4'), ct = new THREE.Color();
  const sgB = []; for (let i = 0; i < 13; i++) sgB.push([box(1.5, 1.5, 1.5, 'x', 0, 0, 0, {parent: L[2], r: 0.16, material: std('#ffffff', {emissive: '#fff6e8', emissiveIntensity: 0.25})}), lerp(-6.8, 6.8, (i * 0.618) % 1), hash3(i, 8, 1), lerp(-1.5, 2.6, hash3(i, 9, 1))]);
  const layM = new THREE.ShaderMaterial({uniforms: {uT: {value: 0}}, vertexShader: VS, fragmentShader: 'varying vec3 vN, vW, vL; uniform float uT; void main(){ float s = vW.x*.32 + vW.y*.5 + vW.z*.35; float b = .5+.5*sin(s*2.1); vec3 c = mix(vec3(.36,.43,.54), vec3(.95,1.,1.08), smoothstep(.25,.8,b)); float g = smoothstep(.9,.0,abs(vW.x + 12. - uT*24.)*.45); gl_FragColor = vec4(c*(vN.y > .5 ? 1. : .8) + g*.7, 1.); }'}), lay = new THREE.Mesh(new THREE.BoxGeometry(70, 1, 8.6), layM); lay.position.z = -2.35; L[2].add(lay);

  // ── 3: завод
  { const p = L[3]; for (let i = -6; i <= 6; i++) for (let j = -2; j <= 5; j++) box(11.94, 1, 11.94, (i + j) % 2 ? 'floorF' : 'floorG', i * 12, -0.5, j * 12, {parent: p, r: 0.06, cast: false}); box(160, 60, 1, 'brickA', 0, 29, -26, {parent: p, r: 0.05, cast: false});
    for (let i = -3; i <= 3; i++) { box(13, 22, 0.8, 'frame', i * 20, 24, -25.4, {parent: p, r: 0.1, cast: false}); add(new THREE.PlaneGeometry(11.4, 20.4), 'x', i * 20, 24, -24.9, {parent: p, cast: false, material: basic('#bcd6ec')}); for (const x of [-2, 2]) box(0.4, 20.4, 0.3, 'frame', i * 20 + x, 24, -24.6, {parent: p, r: 0.05, cast: false}); for (const y of [19, 24, 29]) box(11.4, 0.4, 0.3, 'frame', i * 20, y, -24.6, {parent: p, r: 0.05, cast: false}); }
    for (let i = -2; i <= 2; i++) { box(1.6, 60, 1.6, 'machB', i * 20 + 10, 29, -23.6, {parent: p, r: 0.1, cast: false}); }
    // станина
    for (const x of [-15, -5, 5, 15]) for (const z of [-3.6, 1.6]) box(1, 9, 1, 'machB', x, 4.5, z, {parent: p, r: 0.1}); box(36, 1.2, 1.2, 'mach', 0, 8.4, -3.6, {parent: p, r: 0.15}); box(36, 1.2, 1.2, 'mach', 0, 7.0, 1.7, {parent: p, r: 0.15}); box(38, 3.2, 4.4, 'mach', 0, 17.4, -1.4, {parent: p, r: 0.4}); for (const x of [-17, 17]) box(1.6, 10, 4.4, 'mach', x, 13, -1.4, {parent: p, r: 0.3}); box(38.2, 0.5, 4.5, 'gold', 0, 16.2, -1.35, {parent: p, r: 0.1});
    // печь слева
    box(9, 14, 10, 'brickA', -24, 12, -2, {parent: p, r: 0.3}); box(10, 1.2, 11, 'iron', -24, 19.4, -2, {parent: p, r: 0.2}); box(0.6, 2.4, 4.2, 'x', -19.3, 13.6, -1, {parent: p, cast: false, material: basic('#ffb04a')});
    for (const y of [12.2, 14.7]) cyl(0.9, 0.9, 5, 'metal', -17.4, y, -1, {parent: p, seg: 18, rot: [Math.PI / 2, 0, 0]}); }
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(38, 3, 76, 1), new THREE.ShaderMaterial({side: DS, uniforms: {uT: {value: 0}}, vertexShader: 'varying vec3 vL; void main(){ vL = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vL; uniform float uT; void main(){ float k = smoothstep(-17., 13., vL.x); vec3 c = mix(vec3(2.2,.75,.14), vec3(.62,.8,.86), smoothstep(.2,.9,k)); float s = fract((vL.x - uT)/2.3); c *= .86 + .2*smoothstep(.0,.12,s)*smoothstep(1.,.88,s); gl_FragColor = vec4(c, 1.); }'})); belt.rotation.x = -Math.PI / 2; belt.position.set(0, 13.4, -1); L[3].add(belt);
  const NB = 19, bulbG = (() => { const P = [[0.001, -1]]; for (let i = 1; i <= 10; i++) { const a = lerp(-Math.PI / 2, 1.05, i / 10); P.push([Math.cos(a), Math.sin(a)]); } P.push([0.34, 1.25], [0.32, 1.7]); return new THREE.LatheGeometry(P.map((q) => new THREE.Vector2(...q)), 22); })();
  const bulbM = new THREE.ShaderMaterial({uniforms: {...ENVS[2]}, vertexShader: VS, fragmentShader: `varying vec3 vN, vW, vL; ${ENV} void main(){ vec3 v = normalize(vW-cameraPosition), n = normalize(vN); vec3 e = env(reflect(v,n)); float f = pow(1.-abs(dot(n,v)),2.); float k = smoothstep(-15., 10., vW.x); vec3 g = mix(vec3(.55,.72,.78), e, .4)+.3*f; gl_FragColor = vec4(mix(vec3(2.1,.7,.13)*(.8+.4*f), g, smoothstep(.15,.75,k)), 1.); }`});
  const bulbs = new THREE.InstancedMesh(bulbG, bulbM, NB); bulbs.frustumCulled = false; L[3].add(bulbs);
  const noz = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.26, 2.4, 10), K.M('metal'), NB); noz.frustumCulled = false; noz.castShadow = true; L[3].add(noz);
  const silB = (n) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.ShaderMaterial({uniforms: {...ENVS[2]}, vertexShader: VS.replace('varying vec3 vN', 'varying vec3 vC; varying vec3 vN').replace('vL = position;', 'vL = position; vC = vec3(1.);\n#ifdef USE_INSTANCING_COLOR\nvC = instanceColor;\n#endif\n'), fragmentShader: `varying vec3 vC, vN, vW, vL; ${ENV} void main(){ vec3 v = normalize(vW-cameraPosition), n = normalize(vN); vec3 e = env(reflect(v,n)); float df = .5+.5*max(0.,dot(n,normalize(vec3(-.5,.75,.6)))); vec3 m = pow(e, vec3(1.5)); gl_FragColor = vec4(vC*(.06+df*.2+m*.92), 1.); }`}), n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, C('#dfe6ea')); return m; };
  // ящик на 600 шаров (12×10×5) на столе
  { const p = L[3], x = -10.4, z = 16; box(17, 1, 12, 'wood', x, 2.5, z, {parent: p, r: 0.1}); for (const a of [-7.6, 7.6]) for (const b of [-5, 5]) box(1, 2.2, 1, 'woodDark', x + a, 1, z + b, {parent: p, r: 0.05}); box(12.6, 2.2, 0.35, 'pin', x, 4.1, z + 5.1, {parent: p, r: 0.05}); box(12.6, 2.2, 0.35, 'pin', x, 4.1, z - 5.1, {parent: p, r: 0.05}); for (const s of [-1, 1]) box(0.35, 2.2, 10.2, 'pin', x + s * 6.2, 4.1, z, {parent: p, r: 0.05});
    const m = silB(600); p.add(m); for (let i = 0; i < 600; i++) { const a = i % 12, b = Math.floor(i / 12) % 10, c = Math.floor(i / 120); m.setMatrixAt(i, M4.compose(V1.set(x - 5.5 + a, 3.5 + c * 0.82, z - 4.5 + b), Q1.identity(), V2.setScalar(0.49))); } }
  box(60, 0.8, 5, 'iron', 0, 2.6, 4, {parent: L[3], r: 0.2}); for (let i = -4; i <= 4; i++) box(0.8, 2.4, 4, 'machB', i * 7, 1.2, 4, {parent: L[3], r: 0.1}); for (let i = 0; i < 30; i++) cyl(0.32, 0.32, 5.2, 'metal', -29 + i * 2, 3.1, 4, {parent: L[3], seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
  const cv = silB(48); L[3].add(cv);
  for (const [x, c, ry] of [[-15.6, 'plank', 0.06], [-10.2, 'pin', -0.05], [-4.8, 'plankB', 0.08]]) { const g = new THREE.Group(); g.position.set(x, 0, 25); g.rotation.y = ry; L[3].add(g); box(4.8, 3, 4.4, c, 0, 1.55, 0, {parent: g, r: 0.12}); box(4.9, 0.5, 4.5, 'woodDark', 0, 0.7, 0, {parent: g, r: 0.08}); box(5, 0.35, 4.6, c, 0, 3.2, 0, {parent: g, r: 0.1}); cyl(0.9, 0.9, 0.12, 'cloth', 0, 1.9, 2.22, {parent: g, seg: 20, rot: [Math.PI / 2, 0, 0]}); }
  const NH = 5200, heap = silB(NH); L[3].add(heap); const HD = []; { const r = rnd(7); for (let i = 0; i < NH; i++) { const rr = 34 * Math.sqrt((i + 0.5) / NH), a = i * 2.39996; HD.push([15 + Math.cos(a) * rr * 1.25, 4.5 + Math.sin(a) * rr * 0.95, rr, r()]); } }

  // ── 4: ёлка (1 ед. = 10 см)
  const makeTree = (parent, x, o = {}) => {
    const s = o.s ?? 1, g = new THREE.Group(); g.position.set(x, o.y ?? 0, o.z ?? 0); g.scale.setScalar(s); parent.add(g);
    const r = rnd(o.seed ?? 5), B = [], tiers = o.art ? 9 : 12;
    for (let i = 0; i < tiers; i++) { const u = i / (tiers - 1), n = Math.round(lerp(o.art ? 13 : 16, 5, u)), R = lerp(6.3, 1.5, Math.pow(u, 0.92)) * (o.art ? 0.9 : 1);
      for (let j = 0; j < n; j++) B.push({y: lerp(5, 18.4, u) + (o.art ? 0 : (r() - 0.5) * 0.7), a: ((j + (i % 2) * 0.5) / n) * Math.PI * 2 + (o.art ? 0 : (r() - 0.5) * 0.25), l: R * (o.art ? 1 : 0.88 + r() * 0.24), d: lerp(0.32, -0.45, u) + (o.art ? 0 : (r() - 0.5) * 0.14), c: 0.82 + r() * 0.36, u}); }
    const mat = new THREE.MeshStandardMaterial({color: '#fff', flatShading: true, roughness: 1, side: DS}), im = new THREE.InstancedMesh(spray, mat, B.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
    B.forEach((b, i) => im.setColorAt(i, new THREE.Color(b.c, b.c, b.c * 0.96)));
    const core = add(new THREE.ConeGeometry(2.6, 14, 9), 'x', 0, 11.4, 0, {parent: g, material: new THREE.MeshStandardMaterial({color: '#1f5a44', flatShading: true, roughness: 1})});
    const tr = cyl(0.3, 0.95, 18, o.art ? 'metal' : 'trunk', 0, 10.4, 0, {parent: g, seg: 9});
    const top = cyl(0.05, 0.3, 2, 'leafDark', 0, 19.4, 0, {parent: g, seg: 6});
    const balls = [];
    if (o.deco) { const cols = ['#d0392b', '#e9b838', '#f4ead8', '#3f86c4'];
      B.forEach((b, i) => { if (i % 5 === 2 && b.u < 0.93) { const m = add(new THREE.SphereGeometry(0.52 - 0.14 * b.u, 14, 10), 'x', 0, 0, 0, {parent: g, material: new THREE.MeshStandardMaterial({color: cols[balls.length % 4], roughness: 0.25, metalness: 0.15})}); balls.push([m, b]); } });
      const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? 0.55 : 1.3; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } st.closePath();
      const sm_ = add(new THREE.ExtrudeGeometry(st, {depth: 0.35, bevelEnabled: false}), 'x', 0, 21.1, -0.17, {parent: g, material: new THREE.MeshStandardMaterial({color: '#ffd257', emissive: '#ffb52e', emissiveIntensity: 0.55, roughness: 0.4})}); balls.star = sm_; }
    let bulbs; if (o.deco) { const n = 54; bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), basic('#ffe29a'), n); bulbs.frustumCulled = false; g.add(bulbs);
      for (let i = 0; i < n; i++) { const u = i / n, R = lerp(5.7, 1.2, Math.pow(u, 0.92)), a = u * Math.PI * 2 * 6.5; bulbs.setMatrixAt(i, M4.makeTranslation(Math.sin(a) * R, lerp(4.6, 18.4, u) - 0.25, Math.cos(a) * R)); } }
    const cG = new THREE.Color('#3f9563'), cD = new THREE.Color('#b58a45'), cB = new THREE.Color('#2c2623'), c = new THREE.Color(); if (o.art) cG.set('#3fa08e');
    let last = '';
    const set = (w = 0, ch = 0) => { const key = w.toFixed(4) + ch.toFixed(4); if (key === last) return; last = key;
      c.copy(cG).lerp(cD, sm(w)).lerp(cB, sm(ch)); mat.color.copy(c); core.material.color.set('#1f5a44').lerp(cD, 0.7 * w).lerp(cB, ch); core.scale.set(1 - 0.75 * Math.max(w * 0.8, ch), 1, 1 - 0.75 * Math.max(w * 0.8, ch));
      const thin = 1 - 0.42 * w - 0.35 * ch;
      B.forEach((b, i) => { const dr = b.d + 0.34 * w * (1 - 0.4 * b.u) + 0.1 * ch; Q1.setFromAxisAngle(YA, b.a); Q2.setFromAxisAngle(XA, dr); Q1.multiply(Q2); im.setMatrixAt(i, M4.compose(V1.set(0, b.y, 0), Q1, V2.set(b.l * thin, b.l * thin, b.l * (1 - 0.06 * w)))); });
      im.instanceMatrix.needsUpdate = true;
      balls.forEach(([m, b]) => { const dr = b.d + 0.34 * w * (1 - 0.4 * b.u), q = b.l * 0.93; m.position.set(Math.sin(b.a) * q * Math.cos(dr), b.y - Math.sin(dr) * q - 0.6, Math.cos(b.a) * q * Math.cos(dr)); }); };
    set(0, 0);
    return {g, set, bulbs, tr};
  };
  { const p = L[4]; for (let i = -14; i <= 14; i++) box(6, 74, 1, i % 2 ? 'wallA' : 'wallB', i * 6, 37, -13.5, {parent: p, r: 0.03, cast: false}); for (let x = -80, i = 0; x < 80; x += 5, i++) box(4.94, 1, 120, i % 2 ? 'plank' : 'plankB', x, -0.5, 30, {parent: p, r: 0.04, cast: false});
    for (let x = -60; x < 60; x += 3) { const u = ((x % 24) + 24) % 24 / 24; add(new THREE.SphereGeometry(0.36, 8, 6), 'x', x, 25 - 12 * u * (1 - u), -11.6, {parent: p, cast: false, material: basic((x / 3) % 2 ? '#ffd98a' : '#ff9a62')}); }
    box(11, 9, 6, 'sofa', -13, 4.5, -8, {parent: p, r: 0.8}); box(9, 12, 0.8, 'frame', 14, 17, -12.6, {parent: p, r: 0.1}); add(new THREE.PlaneGeometry(7.6, 10.6), 'x', 14, 17, -12.1, {parent: p, cast: false, material: basic('#5f83b8')});
    const pl = new THREE.PointLight('#ffb066', 260, 60, 1.6); pl.position.set(-10, 16, 18); p.add(pl);
    const gift = (x, z, w, h, col, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); box(w, h, w, col, 0, h / 2, 0, {parent: g, r: 0.08}); box(w + 0.08, h + 0.08, w * 0.18, 'bow', 0, h / 2, 0, {parent: g, r: 0.02}); box(w * 0.18, h + 0.1, w + 0.1, 'bow', 0, h / 2, 0, {parent: g, r: 0.02}); }; gift(-4.6, 8, 4.4, 2.6, 'gift1', 0.3); gift(3.4, 9, 3.6, 3.2, 'gift3', -0.3); gift(0, 11, 2.6, 1.6, 'gift2', 0.6); }
  const tree = makeTree(L[4], 0, {deco: 1, seed: 5});
  // крупные лапы впереди, на них игрушки
  const NBR = 9, br = new THREE.InstancedMesh(spray, std('#3f9563', {flatShading: true, roughness: 1, side: DS}), NBR); br.frustumCulled = false; br.castShadow = true; L[4].add(br);
  [[-0.9, 11.9, 3.4, -0.18, 5.2, 0.12], [-2.8, 11.4, 3, -0.75, 4.6, 0.2], [1.7, 9.6, 3.6, 0.1, 4.9, 0.14], [3.4, 10.2, 3, 0.7, 4.4, 0.2], [-1.3, 7.4, 4, -0.08, 4.6, 0.16], [-3.8, 7.6, 3, -0.7, 4.6, 0.22], [2.6, 5.9, 4, 0.4, 4.6, 0.22], [0.4, 5, 4.4, 0, 4.4, 0.24], [0.5, 12.6, 3, 0.35, 4, 0.1]].forEach(([x, y, z, a, l, d], i) => { Q1.setFromAxisAngle(YA, a); Q2.setFromAxisAngle(XA, d); Q1.multiply(Q2); br.setMatrixAt(i, M4.compose(V1.set(x, y, z), Q1, V2.set(l, l, l))); });
  const capOn = (g, k = 1) => { cyl(0.95 * k, 1.12 * k, 1.1 * k, 'x', 0, 5.65 * k, 0, {parent: g, seg: 14, cast: false, material: std('#e6b23c', {metalness: 0.15, roughness: 0.35, emissive: '#8a5c10', emissiveIntensity: 0.35, flatShading: true})}); add(new THREE.TorusGeometry(0.62 * k, 0.12 * k, 8, 20), 'gold', 0, 6.7 * k, 0, {parent: g}); };
  const B4 = makeBall(L[4], {at: [-1.5, 9.62, 7.4], s: 0.24, stem: 0.8, E: 1, sv: 1, pt: 1}); capOn(B4.g); K.tube([[-1.5, 11.2, 7.4], [-1.45, 11.45, 7.4], [-1.4, 11.55, 7.4]], 0.03, 'gold', {parent: L[4], n: 8});
  { const g = new THREE.Group(); g.position.set(1.5, 7.3, 7.5); g.scale.setScalar(0.215); L[4].add(g); add(new THREE.SphereGeometry(5, 26, 18), 'x', 0, 0, 0, {parent: g, material: std('#3f86c4', {roughness: 0.9})}); for (const y of [-1.6, 0, 1.6]) { const m = add(new THREE.TorusGeometry(Math.sqrt(25 - y * y) + 0.05, 0.22, 6, 40), 'bow', 0, y, 0, {parent: g, rot: [Math.PI / 2, 0, 0], cast: false}); } capOn(g); K.tube([[1.5, 8.75, 7.5], [1.5, 8.9, 7.6], [1.5, 9.1, 7.7]], 0.03, 'gold', {parent: L[4], n: 8}); }
  // бабушкины: шишка и домик на прищепках
  const clip = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); L[4].add(g); for (const s of [-1, 1]) box(0.17, 0.75, 0.32, 'pin', s * 0.13, -0.1, 0, {parent: g, r: 0.04, rot: [0, 0, s * 0.12]}); add(new THREE.TorusGeometry(0.14, 0.045, 6, 12), 'metal', 0, -0.02, 0.12, {parent: g}); return g; };
  { const g = clip(-1.55, 5.75, 7.9); const cm = pntMat('#d9b24a', 1); for (let i = 0; i < 7; i++) { const u = i / 6, r = 0.78 * Math.sin(Math.PI * (0.24 + 0.62 * u)); const m = add(new THREE.ConeGeometry(r, 0.5, 9), 'x', 0, 0.45 + i * 0.24, 0, {parent: g, material: cm, cast: false}); m.rotation.y = i * 0.35; } g.children.slice(-7).forEach((m) => (m.position.y -= 0)); }
  { const g = clip(1.0, 4.2, 8.3); box(1.25, 1.1, 1, 'x', 0, 0.85, 0, {parent: g, r: 0.08, material: pntMat('#5aa890', 1)}); const m = add(new THREE.ConeGeometry(1.08, 0.85, 4), 'snow', 0, 1.82, 0, {parent: g, rot: [0, Math.PI / 4, 0]}); add(new THREE.PlaneGeometry(0.36, 0.42), 'x', 0, 0.85, 0.52, {parent: g, cast: false, material: basic('#ffd47a')}); }

  // ── 5: лак и колпачок
  bench(L[5], 13); const PX = new THREE.Group(); L[5].add(PX);
  { cyl(7.2, 6.6, 9.4, 'enamel', 0, 4.75, 0, {parent: PX, seg: 36, open: true, mat: {side: DS}}); add(new THREE.TorusGeometry(7.2, 0.3, 8, 40), 'enamelB', 0, 9.4, 0, {parent: PX, rot: [Math.PI / 2, 0, 0]}); box(14.8, 0.5, 14.8, 'woodDark', 0, 0.25, 0, {parent: PX, r: 0.1}); cyl(7.12, 6.98, 1.5, 'enamelB', 0, 6.2, 0, {parent: PX, seg: 36, open: true}); for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.32; add(new THREE.CircleGeometry(0.62, 16), 'cloth', Math.sin(a) * 6.96, 3.4, Math.cos(a) * 6.96, {parent: PX, rot: [0, a, 0], cast: false}); } for (const s of [-1, 1]) add(new THREE.TorusGeometry(1.5, 0.3, 8, 18), 'enamelB', s * 8, 7, 0, {parent: PX}); }
  const lac = cyl(6.95, 6.95, 0.2, 'x', 0, 8.1, 0, {parent: PX, seg: 36, cast: false, material: std('#c4261c', {roughness: 0.2, emissive: '#7a120c', emissiveIntensity: 0.35})}), rings = [0, 1].map(() => add(new THREE.TorusGeometry(1, 0.05, 6, 48), 'x', 0, 8.24, 0, {parent: PX, rot: [Math.PI / 2, 0, 0], cast: false, material: basic('#f0857a', {transparent: true, depthWrite: false})}));
  const B5 = makeBall(L[5], {at: [0, 22, 0], stem: 4.6, E: 3}); const holdG = new THREE.Group(); L[5].add(holdG); { add(new THREE.TorusGeometry(1.05, 0.32, 8, 22), 'brass', 0, 0, 0, {parent: holdG, rot: [Math.PI / 2, 0, 0]}); cyl(0.32, 0.32, 24, 'metal', -1.3, 12, 0, {parent: holdG, seg: 10}); }
  const drops = []; for (let i = 0; i < 5; i++) drops.push(add(blob(0.34, i, 0.1, 1, 0.8, 1.25, 0.8, 1), 'x', 0, 0, 0, {parent: L[5], cast: false, material: std('#c4261c', {roughness: 0.2})}));
  const B6 = makeBall(L[5], {at: [0, 8.2, 0], stem: 0.8, E: 4, sv: 1, pt: 1}), cup = new THREE.Group(); L[5].add(cup); cyl(3.4, 4.4, 3.4, 'wood', 0, 1.8, 0, {parent: cup, seg: 26}); add(new THREE.TorusGeometry(3.3, 0.4, 8, 30), 'woodDark', 0, 3.5, 0, {parent: cup, rot: [Math.PI / 2, 0, 0]});
  const cap = new THREE.Group(); L[5].add(cap); capOn(cap);
  { const p = L[5]; const br2 = [[-6.4, 11, 'jarA', 2.6], [6.4, 11.5, 'enamelB', 2.2]]; br2.forEach(([x, z, c, h]) => { cyl(1.8, 1.8, h, 'enamel', x, h / 2 + 0.05, z, {parent: p, seg: 20}); cyl(1.6, 1.6, 0.1, c, x, h + 0.08, z, {parent: p, seg: 20, cast: false}); }); for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.position.set(-2.8 + i * 2.4, 0.4, 14 + (i % 2)); g.rotation.y = 0.5 - i * 0.25; p.add(g); cyl(0.2, 0.28, 7, ['wood', 'cloth', 'woodDark'][i], 0, 0, 0, {parent: g, rot: [0, 0, Math.PI / 2], seg: 8}); cyl(0.4, 0.3, 1.4, 'x', -4, 0, 0, {parent: g, rot: [0, 0, Math.PI / 2], seg: 8, material: std(['#c4261c', '#e2b04a', '#3f86c4'][i])}); } }

  const setTube = (sag, bub, rot) => { const Rb = 0.85 + 4.15 * bub; const f = (x) => { let r = 0.85 * (1 - 0.3 * sag * Math.exp(-x * x / 5) * (1 - bub)); if (bub > 0.001) { const s = Rb * Rb - x * x; const rb = s > 0 ? Math.sqrt(s) : 0; const k = 0.6; r = Math.log(Math.exp(r / k) + Math.exp(rb / k)) * k - k * Math.LN2 * Math.exp(-Math.abs(r - rb)); } return r; };
    for (let i = 0; i <= tN; i++) { const u = i / tN * 2 - 1, x = 13 * (0.55 * u + 0.45 * u * u * u), r = f(x), dr = (f(x + 0.02) - f(x - 0.02)) / 0.04, y0 = -1.5 * sag * Math.exp(-x * x / 6) * (1 - bub), n = 1 / Math.hypot(1, dr); for (let j = 0; j <= tS; j++) { const a = j / tS * 6.28319, k = (i * (tS + 1) + j) * 3, c = Math.cos(a), s = Math.sin(a); tPos[k] = x; tPos[k + 1] = y0 + c * r; tPos[k + 2] = s * r; tNor[k] = -dr * n; tNor[k + 1] = c * n; tNor[k + 2] = s * n; } } tGeo.attributes.position.needsUpdate = tGeo.attributes.normal.needsUpdate = true; };
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  const animate = (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0); L.forEach((g, i) => (g.visible = i === loc));
    flakes.forEach(([m, x, ph]) => { const u = (ph + t * 0.05) % 1; m.position.y = 26.6 - 17 * u; m.position.x = x + 0.5 * Math.sin(t * 0.7 + ph * 9); });
    if (loc === 0) {
      const ld = cl(q.lead ?? 0), sv = cl(q.sv ?? 0), lv = cl(q.lv ?? 0);
      B0.set({lv, sv, dull: ld, lc: ld > 0.5 ? '#33353b' : '#86cbea', la: ld > 0.5 ? 0.97 : 0.42, tc: ld > 0.5 ? '#80868f' : '#d6f1fb', ta: ld > 0.5 ? 1 : 0.75});
      const j = cl(q.jet ?? 0), fk = cl(q.flask ?? 0), useL = ld > 0.5; flask.visible = !useL && fk > 0.01; ladle.visible = useL && fk > 0.01;
      const away = 14 * (1 - sm(fk)); flask.position.set(6.9 + away, 20.4 + away * 0.3, 0); flask.rotation.z = 1.72 - 0.5 * (1 - sm(fk)); ladle.position.set(2.4 + away, 21.2 + away * 0.3, 0); ladle.rotation.z = 0.55 * sm(fk);
      flLq.scale.setScalar(1 - 0.12 * lv);
      const y0 = useL ? 20.3 : 19.35, yl = BY + lerp(-4.85, 4.7, lv), jt = cl(j * 2), jb = cl(j * 2 - 1); jet.visible = j > 0.01 && j < 0.99; jet.position.set(0.1, lerp(y0, yl, jb), 0); jet.scale.set(useL ? 1.25 : 1, Math.max(0.01, lerp(y0, yl, jb) - lerp(y0, yl, jt)), 1); jetM.color.set(useL ? '#8f97a3' : '#a5dcf5'); jetM.emissive.set(useL ? '#565d68' : '#6fb8de');
      const fu = cl(q.fume ?? 0); fume.forEach((m, i) => { const u = (t * 0.3 + i / 16) % 1; m.position.set(1.6 * Math.sin(i * 2.4 + u * 3) * (0.3 + u), 18.6 + 8 * u, 0.8 * Math.cos(i * 1.7)); m.scale.setScalar(1.6 + 4 * u); m.material.opacity = 0.75 * fu * sm(u * 5) * (1 - u); m.visible = fu > 0.01; });
      steam.forEach((m, i) => { const u = (t * 0.16 + i / 8) % 1, s = i % 2 ? 1 : -1; m.position.set(s * (5.4 + Math.sin(i * 3) * 0.6), 3 + 5 * u, 1.5 * Math.cos(i)); m.scale.setScalar(1.4 + 2.4 * u); m.material.opacity = 0.26 * sm(u * 5) * (1 - u); });
    }
    if (loc === 1) {
      const he = cl(q.heat ?? 0), bu = cl(q.bub ?? 0), fl = cl(q.fl ?? 1); setTube(cl(q.sag ?? 0), bu, t); tMat.uniforms.uHeat.value = he; marks.forEach((g) => (g.rotation.x = t * 1.6));
      flA.forEach((m, i) => { const k = 0.93 + 0.07 * Math.sin(t * (9 + i * 3) + i); m.scale.set(m.userData.r * (0.6 + 0.4 * fl), Math.max(0.01, (i === 1 ? 2.4 : 5.2 - i * 0.3) * k * lerp(0.28, 1, fl)), m.userData.r * (0.6 + 0.4 * fl)); }); hotL.intensity = 80 * he;
    }
    if (loc === 2) {
      const st = cl(q.set ?? 0), la = cl(q.lay ?? 0);
      AD.forEach((d, i) => { const u = sm((st - d.p) / 0.26), k = i % 3 === 0 ? 1 : 0.8; V1.set(lerp(d.h[0] + 0.35 * Math.sin(t * 0.9 + d.w), d.s[0], u), lerp(d.h[1] + 0.3 * Math.sin(t * 1.1 + d.w * 2), d.s[1], u * u), lerp(d.h[2], d.s[2], u)); ag.setMatrixAt(i, M4.compose(V1, Q1.identity(), V2.setScalar(lerp(0.72 * k, 1, u)))); ag.setColorAt(i, ct.copy(cAg0).lerp(cAg1, sm(u * 2.5))); }); ag.instanceMatrix.needsUpdate = true; ag.instanceColor.needsUpdate = true;
      const s = q.sug ?? 0; sgB.forEach(([m, x, ph, z], i) => { const u = cl((s - ph * 0.45) / 0.55), away = cl(st * 1.6 - 0.5 - ph * 0.4) * (i % 3 ? 1 : 0.35), f = 1 - (1 - u) * (1 - u); m.visible = u > 0.01 && away < 0.98; m.position.set(x, lerp(17 + 4 * ph, 5 + 7.5 * hash3(i, 3, 5), f) + 0.25 * Math.sin(t + i), z); m.rotation.set(t * 0.5 + i, t * 0.4 + i * 2, 0); m.scale.setScalar(Math.max(0.01, 1 - sm(away))); });
      lay.visible = la > 0.01; layM.uniforms.uT.value = la; lay.scale.y = Math.max(0.01, 2.3 * sm(la)); lay.position.y = 0.02 + 1.15 * sm(la);
    }
    if (loc === 3) {
      const v = 6.9, off = (t * v) % 2.3; belt.material.uniforms.uT.value = off;
      for (let i = 0; i < NB; i++) { const x = -17.2 + i * 2.3 + off, k = sm((x + 16) / 13), drop = Math.max(0, x - 14.4), s = lerp(0.16, 1.0, k); bulbs.setMatrixAt(i, x > 24 ? ZERO : M4.compose(V1.set(x, 13.3 - 1.55 * s - 0.28 * drop * drop, -1 + drop * 0.5), Q1.setFromAxisAngle(ZA, -drop * 0.25), V2.set(s, s * lerp(1.5, 1, k), s))); noz.setMatrixAt(i, x > 16 ? ZERO : M4.compose(V1.set(x, 14.9 - 0.5 * sm((x + 16) / 4), -1), Q1.identity(), V2.setScalar(1))); } bulbs.instanceMatrix.needsUpdate = noz.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 48; i++) cv.setMatrixAt(i, M4.compose(V1.set(-28 + (((i >> 1) * 2.3 + t * 3.2) % 55.2), 4.3, i % 2 ? 2.9 : 5.1), Q1.identity(), V2.setScalar(0.98))); cv.instanceMatrix.needsUpdate = true;
      const h = cl(q.heap ?? 0); heap.visible = h > 0.005; HD.forEach(([x, z, rr, r0], i) => { const top = 6.2 * Math.max(0, 1 - rr / 30) * h, u = sm((h * 1.25 * 34 - rr) / 5), m = -22 < x && x < -1 && z > 9 && z < 29, bad = z < 7.8 && x < 31 && x > -31 ? 1 : 0; heap.setMatrixAt(i, u < 0.02 || m || bad ? ZERO : M4.compose(V1.set(x, 0.75 + top * (0.75 + 0.35 * r0) - 1.6 * (1 - u), z), Q1.identity(), V2.setScalar(0.92 * u))); }); heap.instanceMatrix.needsUpdate = true;
    }
    if (loc === 4) { tree.bulbs.material.color.set('#ffdf90').multiplyScalar(0.92 + 0.08 * Math.sin(t * 1.6)); B4.g.rotation.z = 0.035 * Math.sin(t * 1.3); }
    if (loc === 5) {
      const cp = q.cap ?? -1, isCap = cp >= 0; PX.visible = B5.g.visible = holdG.visible = !isCap; B6.g.visible = cup.visible = cap.visible = isCap;
      if (!isCap) { const d = q.dip ?? 0, y = d < 1 ? lerp(21.5, 2.5, sm(d)) : lerp(2.5, 17.6, sm(d - 1)), pt = d >= 1 ? 0.76 : cl((13.3 - y) / 14.2); B5.g.position.y = y; holdG.position.y = y + 8.2; B5.set({sv: 1, pt, op: cl(q.op ?? 0)}); const near = cl(1 - Math.abs(y - 8) / 6); rings.forEach((m, i) => { const u = (t * 0.7 + i / 2) % 1; m.scale.setScalar(5.2 + 1.5 * u); m.material.opacity = near * (1 - u) * 0.9; });
        drops.forEach((m, i) => { const u = (t * 1.1 + i / 5) % 1, on = d > 1.45 && d < 2.6 && y - 5 > 9.2; m.visible = on; m.position.set(0.7 * Math.sin(i * 3), lerp(y - 5.2, 8.2, u * u), 0.7 * Math.cos(i * 2)); m.scale.setScalar(Math.max(0.01, sm(u * 6))); }); }
      else { const u = cl(cp), f = 1 - Math.pow(1 - u, 3), up = sm(cl(cp - 1)); B6.g.position.y = 8.2 + 2.4 * up; cap.position.set(0, 8.2 + 2.4 * up + 11 * (1 - f), 0); cap.rotation.y = 5 * (1 - f); }
    }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
