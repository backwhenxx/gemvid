// Мгновенные кадры любого мира «fs» без Actions: node research/lab2/lab.mjs <эпизод> [кадров на сцену=2] [ширина=540] [сцены через запятую]
//   или node research/lab2/lab.mjs world:<мир> '<json-список props>'
// Берёт сцены из episode.json, рисует настоящим кодом (look/look2/post/мир) в местном Chrome. Результат: /tmp/lab/sheet.jpg (по порядку, слева направо).
// Нет подписей, заголовков и субтитров — их проверять на stills. Время сцен — из out/<эпизод>/timeline.json, иначе по 3 с.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), NT = process.env.NPM_TOOLS ?? '/opt/npm-tools/node_modules', req = createRequire(NT + '/x.js');
const esbuild = req('esbuild'), {chromium} = req('playwright');
const [A, B, C, D] = process.argv.slice(2); let list = [];
if (A.startsWith('world:')) list = JSON.parse(B).map((p) => ({P: {world: A.slice(6), ...p}, p: p.p ?? 0.5, t: p.tt ?? 1, life: 90}));
else { const ep = JSON.parse(fs.readFileSync(`${ROOT}/episodes/${A}/episode.json`)), tf = `${ROOT}/out/${A}/timeline.json`; const tl = fs.existsSync(tf) ? JSON.parse(fs.readFileSync(tf)).scenes : []; const n = +(B ?? 2), only = D ? D.split(',').map(Number) : null; let t0 = 0;
  ep.scenes.forEach((s, i) => { if (s.type !== 'fs') return; const d = tl[i] ? tl[i].end - tl[i].start : Math.max(1.5, s.say.length / 14), st = tl[i]?.start ?? t0; t0 = st + d; if (only && !only.includes(i)) return; for (let k = 0; k < n; k++) { const p = n === 1 ? 0.5 : (k + 0.15) / (n - 0.7); list.push({P: s.props, p, t: st + p * d, life: d * 30, i}); } }); }
const w = +(C ?? 540), h = Math.round(w * 16 / 9), worlds = [...new Set(list.map((x) => x.P.world))], out = '/tmp/lab'; fs.mkdirSync(out, {recursive: true});
// из FsScene берём те же функции движения, чтобы не расходилось с рендером
const src = fs.readFileSync(`${ROOT}/src/scenes/fs/FsScene.tsx`, 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
fs.writeFileSync(`${out}/m.ts`, `// @ts-nocheck
import * as THREE from 'three'; import {camBetween} from '${ROOT}/src/lib/camPath'; import {Pipeline} from '${ROOT}/src/scenes/fs/post'; import {makeRig, passes} from '${ROOT}/src/scenes/fs/look'; import {makeRig2, passes2} from '${ROOT}/src/scenes/fs/look2'; import {loadPhotos} from '${ROOT}/src/scenes/fs/photo';
${worlds.map((x) => `import * as ${x} from '${ROOT}/src/scenes/fs/worlds/${x}';`).join('\n')}
const W = {${worlds.join(',')}};
${cut('const clamp01', '// камера мира может быть').replace(/: any|: number|: string/g, '')}
${cut('const whip', 'const World: React.FC')}
const gl = new THREE.WebGLRenderer({preserveDrawingBuffer: true}); gl.setSize(${w}, ${h}); document.body.append(gl.domElement); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.NoToneMapping; const cache = {};
window.shot = ({P, p, t, life}) => { const Wm = W[P.world], v2 = Wm.LOOK === 2, S = (cache[P.world + (P.dof ?? 0)] ??= (() => { const scene = new THREE.Scene(), sky = new THREE.Group(); scene.add(sky); const tod = v2 ? makeRig2(scene, sky, gl, Wm) : makeRig(scene, sky), w = Wm.build(scene, sky), near = Wm.NEAR ?? 3, far = Wm.FAR ?? 600, cam = new THREE.PerspectiveCamera(40, ${w}/${h}, near, far); return {scene, sky, tod, w, cam, pipe: new Pipeline(gl, ${w}, ${h}, near, far, v2 ? 1.5 : 2, v2), ps: v2 ? passes2({fog: Wm.FOG, ...(Wm.GRADE ?? {}), ...(P.post ?? {}), dof: P.dof}) : passes()}; })());
  const c = poseOf(Wm, P, p, t, life / 30), cam = S.cam; cam.position.copy(c.pos); cam.quaternion.copy(c.q); cam.fov = c.fov * range(P.fovK, p, 1); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (Wm.SKYFOLLOW) S.sky.position.set(cam.position.x, 0, cam.position.z);
  const td = Array.isArray(P.tod) ? P.tod : [P.tod ?? 'day'], x = p * (td.length - 1), i = Math.min(Math.max(0, td.length - 2), Math.floor(x)); S.tod(td[i], td[i + 1] ?? td[i], td.length > 1 ? ease(x - i) : 0, S.w.lamps, S.w.wins);
  const q = {t}; for (const k of Object.keys(P)) { const v = P[k]; if (!RESERVED.has(k) && !k.endsWith('Dur') && isNum(v)) q[k] = range(v, clamp01(p / (P[k + 'Dur'] ?? 1))); if (v && Array.isArray(v.h)) q[k] = pathVal(v, p, life / 30); if (v && Array.isArray(v.k)) { const at = v.at ?? v.k.map((_, i) => i / (v.k.length - 1)); let i = 0; while (i < v.k.length - 2 && p > at[i + 1]) i++; q[k] = v.k[i] + (v.k[i + 1] - v.k[i]) * ease(clamp01((p - at[i]) / Math.max(1e-6, at[i + 1] - at[i]))); } }
  S.w.animate(q); if (P.dof) for (const z of S.ps) if (z.u.uFocus !== undefined) S.pipe.mat(z).uniforms.uFocus.value = P.focus ? range(P.focus, p) : c.dist; S.pipe.render(S.scene, cam, S.sky, S.ps, t, true); return gl.domElement.toDataURL('image/jpeg', 0.92); };
Promise.all(Object.values(W).map((x) => loadPhotos(x.PHOTOS ?? [], (f) => '/' + f))).then(() => { window.READY = 1; }, (e) => { console.log('error ' + e); });`);
const alias = {three: `${ROOT}/research/lab2/three.module.js`, 'three/examples/jsm/utils/BufferGeometryUtils.js': `${ROOT}/research/lab2/BufferGeometryUtils.js`};
await esbuild.build({entryPoints: [`${out}/m.ts`], bundle: true, format: 'esm', outfile: `${out}/m.js`, alias, logLevel: 'error'});
fs.writeFileSync(`${out}/index.html`, '<!doctype html><style>body{margin:0}</style><script type=module src=m.js></script>');
const srv = http.createServer((q, r) => { const f = q.url.startsWith('/photo/') ? path.join(ROOT, 'public', path.normalize(decodeURIComponent(q.url))) : out + (q.url === '/' ? '/index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': f.endsWith('js') ? 'text/javascript' : f.endsWith('jpg') ? 'image/jpeg' : 'text/html'}); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), pg = await b.newPage({viewport: {width: w, height: h}}); let bad = 0;
pg.on('pageerror', (e) => { bad++; console.log('ОШИБКА', String(e).slice(0, 500)); }); pg.on('console', (m) => { if (/error|THREE/i.test(m.text()) && !/404/.test(m.text())) console.log(m.text().slice(0, 700)); });
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForFunction(() => window.READY, null, {timeout: 60000}); fs.readdirSync(out).filter((f) => /^f\d+\.jpg$/.test(f)).forEach((f) => fs.unlinkSync(`${out}/${f}`));
const T0 = Date.now(); for (let i = 0; i < list.length; i++) fs.writeFileSync(`${out}/f${String(i).padStart(3, '0')}.jpg`, Buffer.from((await pg.evaluate((x) => window.shot(x), list[i])).split(',')[1], 'base64'));
console.log(`кадров ${list.length}, ${((Date.now() - T0) / 1000).toFixed(0)} с, ошибок ${bad}`); await b.close(); srv.close();
const col = Math.min(+(process.env.COL ?? 8), list.length); execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', `${out}/f%03d.jpg`, '-vf', `scale=${process.env.TW ?? 240}:-1,tile=${col}x${Math.ceil(list.length / col)}`, '-frames:v', '1', `${out}/sheet.jpg`]);
