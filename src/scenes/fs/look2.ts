// @ts-nocheck
// «Сплав 2» (Денис 28.12): наш мир (небо, погода, гранёная природа, палитра, ярлыки) + главный предмет «как настоящий»:
// отражения, металл и стекло, мягкие тени в щелях, свечение. Включается в мире строкой `export const LOOK = 2`.
// Приёмы света и среза изучены по doorlessai/explainer-video (MIT), код свой.
import * as THREE from 'three';
import {TOD} from './look';
import {P} from './post';

const C = (h) => new THREE.Color(h);
// Одно и то же время суток рождает и солнце, и небо, и отражения в металле — поэтому предмет не выглядит вклеенным.
export function makeRig2(scene, sky, gl, W = {}) {
  const span = W.SHADOW ?? 26, tg = W.SUNAT ?? [0, -2, -2];
  const sun = new THREE.DirectionalLight('#fff', 3); sun.target.position.set(...tg); scene.add(sun, sun.target); sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 120 + span * 2});
  sun.shadow.mapSize.set(3072, 3072); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02 + span * 0.0012; sun.shadow.radius = 4;
  const hemi = new THREE.HemisphereLight('#fff', '#888', 0.7); scene.add(hemi);
  const rim = new THREE.DirectionalLight('#dbe6f6', 1.5); rim.position.set(14, 9, -14); scene.add(rim);
  const mkU = () => ({top: {value: C('#5ea6e6')}, mid: {value: C('#f3e4cf')}, low: {value: C('#f6ead8')}, sd: {value: new THREE.Vector3(0, 1, 0)}, sc: {value: C('#fff')}, sk: {value: 0}});
  const dome = (u, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; uniform vec3 top, mid, low, sd, sc; uniform float sk; void main(){ vec3 n = normalize(vP); float h = n.y;
      vec3 c = mix(low, mid, smoothstep(0.0, 0.11, h)); c = mix(c, top, smoothstep(0.03, 0.34, h));
      float s = max(dot(n, sd), 0.); c += sc*(pow(s, 6.)*.16 + pow(s, 60.)*.35 + sk*smoothstep(.986, .994, s)*14.); gl_FragColor = vec4(c, 1.); }`}));
  const u = mkU(); sky.add(dome(u, W.SKYR ?? 400));
  const fg = W.FOG ?? [36, 170]; scene.fog = new THREE.Fog('#e9eef2', fg[0], fg[1]);
  // комната отражений: небо того же часа, солнце, тёплая земля, две белые полосы (их видно длинным бликом на металле)
  const es = new THREE.Scene(), eu = mkU(); es.add(dome(eu, 50));
  const gm = new THREE.MeshBasicMaterial({color: '#9a8468', side: 2}); const gr = new THREE.Mesh(new THREE.CircleGeometry(49, 32), gm); gr.rotation.x = -Math.PI / 2; gr.position.y = -6; es.add(gr);
  const card = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(i, i, i), side: 2})); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); return m; };
  const cards = [card(-9, 5, 7, 1.6, 11, 1), card(9, 4, 6, 1.1, 10, 1), card(0, 11, 2, 9, 2.4, 1)];
  const dk = (x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 16), new THREE.MeshBasicMaterial({color: '#1c2026', side: 2})); m.position.set(x, 3, z); m.lookAt(0, 0, 0); es.add(m); };
  dk(-13, 1); dk(13, -1);
  const pm = new THREE.PMREMGenerator(gl); let key = '', rt = null;
  const t1 = new THREE.Color(), t2 = new THREE.Color(), mixC = (a, b, k) => t1.set(a).lerp(t2.set(b), k);
  const dir = new THREE.Vector3();
  return (a, b, k, lamps, wins) => {
    const A = TOD[a] ?? TOD.day, B = TOD[b] ?? A, L = (x, y) => x + (y - x) * k;
    const I = L(A.sunI, B.sunI);
    sun.color.copy(mixC(A.sun, B.sun, k)); sun.intensity = I * 1.35;
    dir.set(L(A.sunPos[0], B.sunPos[0]), L(A.sunPos[1], B.sunPos[1]), L(A.sunPos[2], B.sunPos[2]));
    sun.position.copy(dir).multiplyScalar(Math.max(1, span / 14)).add(sun.target.position);
    hemi.color.copy(mixC(A.sky, B.sky, k)); hemi.groundColor.copy(mixC(A.gnd, B.gnd, k)); hemi.intensity = L(A.hemiI, B.hemiI) * 0.5;
    rim.intensity = 0.7 + I * 0.4;
    for (const w of [u, eu]) {
      w.top.value.copy(mixC(A.top, B.top, k)); w.mid.value.copy(mixC(A.mid, B.mid, k)); w.low.value.copy(mixC(A.low, B.low, k));
      w.sc.value.copy(mixC(A.sun, B.sun, k)); w.sd.value.copy(dir).normalize();
    }
    eu.sk.value = 1; eu.top.value.lerp(t1.set('#dfe3e6'), 0.6); scene.fog.color.copy(mixC(A.fog, B.fog, k));
    const kk = `${a}|${b}|${Math.round(k * 24)}`;
    if (kk !== key) { key = kk; gm.color.copy(mixC(A.gnd, B.gnd, k)).multiplyScalar(0.55); cards.forEach((m, i) => m.material.color.copy(mixC(A.sun, B.sun, k)).multiplyScalar([3.4, 2.2, 2.6][i] * (0.35 + I * 0.28))); const o = rt; rt = pm.fromScene(es, 0.02); scene.environment = rt.texture; if (o) o.dispose(); }
    scene.environmentIntensity = 0.5;
    for (const l of lamps) l.intensity = (l.userData.base ?? 10) * L(A.lamp, B.lamp);
    for (const m of wins) m.emissiveIntensity = (m.userData.base ?? 1) * L(A.win, B.win);
  };
}

// мягкие тени в щелях и стыках (без них предмет «висит»)
const ao = (o = {}) => ({half: true, u: {uTan: 0.36, uR: o.r ?? 0.9, uK: o.k ?? 1.15}, f: /* glsl */`
  uniform float uTan, uR, uK;
  vec3 vp(vec2 uv){ float z = linDepth(uv); vec2 n = uv*2.-1.; return vec3(n.x*uTan*uRes.x/uRes.y*z, n.y*uTan*z, -z); }
  void main(){ float rd = rawDepth(vUv); if (rd > .99999) { gl_FragColor = vec4(1.); return; }
    vec3 p = vp(vUv), n = normalize(nrm(vUv)); float R = uR*(-p.z)*0.055; float pr = min(R/(uTan*-p.z)*.5, .09);
    float rot = fract(52.9829189*fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))))*6.2832, s = 0.;
    for (int i=0;i<14;i++){ float a = float(i)*2.39996+rot, r = pr*sqrt((float(i)+.5)/14.); vec3 q = vp(vUv+vec2(cos(a), sin(a)*uRes.x/uRes.y)*r) - p; float d = length(q);
      s += max(dot(n, q)/max(d,1e-4) - .12, 0.) * smoothstep(R*2.2, R*.2, d); }
    gl_FragColor = vec4(vec3(clamp(1. - s/14.*uK*2.1, .22, 1.)), 1.); }`});
// уменьшенный кадр для свечения; битый пиксель (не число) гасится здесь, иначе он расползается чёрной кляксой на пол-экрана
const shrink = () => ({mip: true, u: {}, f: /* glsl */`
  void main(){ vec3 c = vec3(0.); float n = 0.; for(int i=0;i<4;i++){ vec3 s = texture2D(tScene, vUv+vec2(i<2?-.5:.5, (i==0||i==2)?-.5:.5)/uRes).rgb; float l = s.r+s.g+s.b; if (l >= 0. && l < 1e4) { c += min(s, vec3(6.)); n += 1.; } } gl_FragColor = vec4(c/max(n,1.), 1.); }`});
// размытая тень щелей (в альфе) + свечение ярких мест (в цвете) — на половинном размере: так втрое быстрее (28.12)
const soften = () => ({half: true, f: /* glsl */`
  uniform sampler2D tMip;
  vec3 br(vec2 uv, float l){ vec2 t = exp2(l)*.75/vec2(textureSize(tMip,0)); vec3 c = vec3(0.); for(int i=0;i<4;i++){ vec2 o = vec2(i<2?-1.:1., (i==0||i==2)?-1.:1.)*t; c += min(textureLod(tMip, uv+o, l).rgb, vec3(6.)); } return max(c*.25-.95, 0.); }
  void main(){ float d0 = linDepth(vUv), a = 0., w = 0.; vec2 t = 2./uRes;
    for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 q = vUv+vec2(float(x),float(y))*t; float k = exp(-abs(linDepth(q)-d0)/d0*90.); a += texture2D(tDiffuse, q).r*k; w += k; }
    gl_FragColor = vec4(sqrt(clamp((br(vUv,1.)*.3 + br(vUv,2.5)*.35 + br(vUv,4.)*.35)*.2, 0., 1.)), a/max(w, 1e-4)); }`, u: {}});
// тень щелей + свечение + «киношная» кривая
const develop = (o = {}) => ({u: {uExp: o.exp ?? 1, uBloom: o.bloom ?? 0.16}, f: /* glsl */`
  uniform float uExp, uBloom;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){ vec4 s = texture2D(tDiffuse, vUv); float a = s.a; vec3 c = texture2D(tScene, vUv).rgb; float l = luma(c); for(int i=0;i<4 && !(l >= 0. && l < 1e4);i++){ c = texture2D(tScene, vUv+vec2(i<2?-2.:2., (i==0||i==2)?-2.:2.)/uRes).rgb; l = luma(c); }
    c *= mix(mix(vec3(.82,.86,1.)*a, vec3(1.), a), vec3(1.), smoothstep(.9, 2.2, l));
    c += s.rgb*s.rgb*5.*uBloom*2.2;
    c *= uExp; c = mix(clamp(c,0.,1.), aces(c*.92), .62); gl_FragColor = vec4(pow(c, vec3(1./2.2)), 1.); }`});
// глубина резкости: размытие считается на половинном размере и подмешивается только там, где не в фокусе
const COC = 'uniform float uFocus, uK, uMax; float cocAt(vec2 uv){ return clamp(abs(linDepth(uv)-uFocus)/uFocus*uK, 0., 1.); }';
const blurHalf = (o) => ({half: true, aux: true, u: {uFocus: 20, uK: o.k, uMax: o.max}, f: COC + /* glsl */`
  void main(){ float d = linDepth(vUv), coc = cocAt(vUv), r = coc*uMax*uS; if (r < .6) { gl_FragColor = texture2D(tDiffuse, vUv); return; } vec3 acc = vec3(0.); float n = 0.;
    for(int i=0;i<26;i++){ float a = float(i)*2.39996, rr = r*sqrt((float(i)+.5)/26.); vec2 q = vUv+vec2(cos(a),sin(a))*rr/uRes; float d2 = linDepth(q), c2 = clamp(abs(d2-uFocus)/uFocus*uK,0.,1.);
      float w = (d2 < d-.5 || c2 >= coc*.6) ? 1. : .25; if (c2 < .06) w = .02; acc += texture2D(tDiffuse, q).rgb*w; n += w; }
    gl_FragColor = vec4(acc/n, 1.); }`});
const focusMix = (o) => ({u: {uFocus: 20, uK: o.k, uMax: o.max}, f: COC + /* glsl */`
  uniform sampler2D tAux; void main(){ float r = cocAt(vUv)*uMax*uS; gl_FragColor = vec4(mix(texture2D(tDiffuse, vUv).rgb, texture2D(tAux, vUv).rgb, smoothstep(.6, 2.2, r)), 1.); }`});

const line = (o = {}) => ({u: {uOp: o.op, uF: new THREE.Vector2(...o.fog)}, f: /* glsl */`
  uniform float uOp; uniform vec2 uF;
  void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float e = edgeAt(wobble(vUv, .8, 60., uSeed), uS, .012, .62); float z = linDepth(vUv);
    gl_FragColor = vec4(mix(c, c*c*.55, clamp(e*uOp*(1.-smoothstep(uF.x*.5, uF.y*.6, z)),0.,1.)), 1.); }`});

export const passes2 = (o = {}) => [
  shrink(), ao({k: o.ao ?? 1.15}),
  soften(),
  develop({bloom: o.bloom ?? 0.16, exp: o.exp ?? 0.97}),
  line({op: o.line ?? 0.42, fog: o.fog ?? [36, 170]}), // наш карандаш, но тонкий, цветом самого предмета и тающий вдали
  ...(o.dof ? [blurHalf({k: o.dof, max: 13}), focusMix({k: o.dof, max: 13})] : []),
  P.finish({sat: 1.05, con: 1.06, sh: [0.0, 0.006, 0.028], hi: [0.026, 0.012, -0.014], canvas: 0, vig: 0.16, grain: 0}),
];
