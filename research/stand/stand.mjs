// Локальный стенд «Сплава» без Actions: node research/stand/stand.mjs <slug> <out.png> "сцена:p,сцена:p,…|all" [ширина кадра=270] [колонок=8]
// Кадры мира из episodes/<slug>/episode.json (камера, параметры, подписи и плашки упрощённо). three берётся из /home/claude/3dmodels/vendor.
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import {stripTypeScriptTypes, createRequire} from 'node:module';
const {chromium} = createRequire('/home/claude/x.js')('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), V = process.env.THREE_VENDOR ?? '/home/claude/3dmodels/vendor';
const [slug, out, list, W0 = '270', COL = '8'] = process.argv.slice(2), W = +W0, H = Math.round(W * 16 / 9);
const ep = JSON.parse(fs.readFileSync(`${ROOT}/episodes/${slug}/episode.json`, 'utf8'));
const src = fs.readFileSync(`${ROOT}/src/scenes/fs/FsScene.tsx`, 'utf8');
const cut = (a, b) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(b, i)); };
const js = (s) => stripTypeScriptTypes(s, {mode: 'transform'});
const world = ep.scenes.find((s) => s.type === 'fs').props.world;
const page = `import * as THREE from 'three'; import * as Wm from '/src/scenes/fs/worlds/${world}'; import {Pipeline} from '/src/scenes/fs/post'; import {makeRig, passes} from '/src/scenes/fs/look'; import {camBetween} from '/src/lib/camPath';
${js(cut('const clamp01', 'const World: React.FC').replace(/export const/g, 'const'))}
const SW=${W}, SH=${H}; const cv=document.getElementById('c'); const gl=new THREE.WebGLRenderer({canvas:cv,antialias:false,preserveDrawingBuffer:true}); gl.setPixelRatio(1); gl.setSize(SW,SH); gl.shadowMap.enabled=true; gl.shadowMap.type=THREE.PCFSoftShadowMap; gl.toneMapping=THREE.NoToneMapping;
const scene=new THREE.Scene(), sky=new THREE.Group(); scene.add(sky); const setTod=makeRig(scene,sky); const w=Wm.build(scene,sky); const near=Wm.NEAR??3; const cam=new THREE.PerspectiveCamera(40,SW/SH,near,600); const pipe=new Pipeline(gl,SW,SH,near,600,2), ps=passes();
window.shot=(P,p,t0,sec)=>{ const c=poseOf(Wm,P,p,t0+p*sec,sec); cam.position.copy(c.pos); cam.quaternion.copy(c.q); cam.fov=c.fov*range(P.fovK,p,1); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if(Wm.SKYFOLLOW) sky.position.set(cam.position.x,0,cam.position.z);
 const tod=Array.isArray(P.tod)?P.tod:[P.tod??'day']; if(tod.length<2) setTod(tod[0],tod[0],0,w.lamps,w.wins); else { const at=P.todAt??tod.map((_,i)=>i/(tod.length-1)); let i=0; while(i<tod.length-2&&p>at[i+1]) i++; setTod(tod[i],tod[i+1],ease(clamp01((p-at[i])/Math.max(1e-6,at[i+1]-at[i]))),w.lamps,w.wins); }
 const q={t:t0+p*sec}; for(const k of Object.keys(P)) if(!RESERVED.has(k)&&!k.endsWith('Dur')&&isNum(P[k])) q[k]=range(P[k],clamp01(p/(P[k+'Dur']??1)));
 for(const k of Object.keys(P)){const v=P[k]; if(v&&typeof v==='object'&&Array.isArray(v.h)) q[k]=pathVal(v,p,sec); if(v&&typeof v==='object'&&!Array.isArray(v)&&Array.isArray(v.k)){const at=v.at??v.k.map((_,i)=>i/(v.k.length-1)); let i=0; while(i<v.k.length-2&&p>at[i+1]) i++; const f=ease(clamp01((p-at[i])/Math.max(1e-6,at[i+1]-at[i]))); q[k]=p<=at[0]?v.k[0]:p>=at[at.length-1]?v.k[v.k.length-1]:v.k[i]+(v.k[i+1]-v.k[i])*f;}}
 w.animate(q); pipe.render(scene,cam,sky,ps,q.t,true);
 const o=document.getElementById('o'); let h=''; const k=SW/1080, v=new THREE.Vector3(); for(const g of P.tags??[]){ if(p<(g.at??0)||p>(g.end??1)) continue; let a=typeof g.t==='string'?Wm.T[g.t]:g.t; if(!a){h+='<text x=5 y=40 fill=red font-size=20>НЕТ ТОЧКИ '+g.t+'</text>';continue;} if(typeof a==='function') a=a(q.t); v.set(...a).project(cam); const x0=(v.x*.5+.5)*1080,y0=(1-(v.y*.5+.5))*1920, ax=Math.min(970,Math.max(110,x0)), ay=Math.min(1660,Math.max(220,y0)), wd=g.s.length*46*.56+48, bx=Math.min(1020-wd,Math.max(60,ax+(g.dx??0)-wd/2)); let ly=Math.min(1620,Math.max(240,ay+(g.dy??0))); if(ly>1020&&ly<1230) ly=ly<1125?1020:1230; const cx=bx+wd/2; h+='<line x1='+ax*k+' y1='+ay*k+' x2='+cx*k+' y2='+ly*k+' stroke=#3b2a1c /><circle r=2.5 cx='+ax*k+' cy='+ay*k+' fill='+(x0<0||x0>1080||y0<0||y0>1920?'red':'#3b2a1c')+' /><rect x='+bx*k+' y='+(ly-36)*k+' width='+wd*k+' height='+69*k+' fill=#f6ecd2 stroke=#3b2a1c /><text x='+cx*k+' y='+(ly+10)*k+' font-size='+42*k+' text-anchor=middle>'+g.s+'</text>'; }
 if(P.banner&&p>=(P.bannerAt??0)&&p<=(P.bannerEnd??1)) h+=P.banner.split('\\n').map((s,i)=>'<text x='+SW/2+' y='+((P.bannerY??300)+62+i*72)*k+' font-size='+(P.bannerSize??62)*k+' font-weight=bold text-anchor=middle fill=#FFD54A stroke=#2a1f00 stroke-width=2 paint-order=stroke>'+s+'</text>').join(''); h+='<text x='+SW/2+' y='+1120*k+' font-size='+70*k+' text-anchor=middle fill=white stroke=black stroke-width=2 paint-order=stroke>слово</text>'; o.innerHTML=h; return pipe.r.info.render.triangles; };
window.ready=true;`;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const send = (t, b) => { r.writeHead(200, {'content-type': t}); r.end(b); };
  if (u === '/') return send('text/html', `<meta charset=utf8><style>body{margin:0}svg{position:absolute;left:0;top:0;font-family:serif}</style><script type=importmap>{"imports":{"three":"/v/three.module.js","three/examples/jsm/":"/v/jsm/"}}</script><canvas id=c></canvas><svg id=o width=${W} height=${H}></svg><script type=module src=/p.js></script>`);
  if (u === '/p.js') return send('text/javascript', page);
  if (u.startsWith('/v/')) { const f = path.join(V, u.slice(3)); return fs.existsSync(f) ? send('text/javascript', fs.readFileSync(f)) : (console.log('нет', f), r.writeHead(404), r.end()); }
  for (const x of ['.ts', '.tsx', '']) { const f = path.join(ROOT, u + x); if (fs.existsSync(f) && fs.statSync(f).isFile()) return send('text/javascript', js(fs.readFileSync(f, 'utf8'))); } r.writeHead(404); r.end(); });
await new Promise((k) => srv.listen(0, '127.0.0.1', k));
const b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl']}); const pg = await b.newPage({viewport: {width: W, height: H}});
pg.on('console', (m) => { if (m.type() === 'error') console.log('[c]', m.text().slice(0, 500)); }); pg.on('pageerror', (e) => console.log('[e]', String(e.stack ?? e).slice(0, 700)));
await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction('window.ready===true', null, {timeout: 90000});
const tl = ep.scenes.map((s) => [s.t0 ?? 0, 2.5]); try { const w = JSON.parse(fs.readFileSync(`${ROOT}/research/stand/${slug}.times.json`)); w.forEach((x, i) => (tl[i] = x)); } catch {}
const shots = list === 'all' ? ep.scenes.flatMap((_, i) => [[i, 0.1], [i, 0.9]]) : list.split(',').map((x) => x.split(':').map(Number));
const dir = fs.mkdtempSync('/tmp/stand-'); let n = 0, T = Date.now();
for (const [i, p] of shots) { const tr = await pg.evaluate(([P, p, t, s]) => window.shot(P, p, t, s), [ep.scenes[i].props, p, tl[i][0], tl[i][1]]); await pg.screenshot({path: `${dir}/${String(n++).padStart(3, '0')}.png`}); }
console.log('кадров', n, Math.round((Date.now() - T) / n), 'мс/кадр'); await b.close(); srv.close();
const {execFileSync} = await import('node:child_process'); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dir}/%03d.png`, '-vf', `tile=${Math.min(+COL, n)}x${Math.ceil(n / Math.min(+COL, n))}:padding=4`, '-frames:v', '1', out]); fs.rmSync(dir, {recursive: true});
