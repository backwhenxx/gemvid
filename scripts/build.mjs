// Полная сборка шортса из папки эпизода.
// node scripts/build.mjs episodes/<имя> [--demo-voice] [--whisper small]
//
// 1) копирует эпизод в public/ep/<имя>
// 2) озвучка: voice.mp3 из ElevenLabs (или тестовый голос espeak с --demo-voice)
// 3) faster-whisper → тайминги слов, выравнивание по тексту сценария
// 4) сцены встают на слова, расставляются звуки (Tone.js)
// 5) рендер Remotion → громкость и превью через FFmpeg → out/<имя>/
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {makeSfx} from './sfx.mjs';
import {fetchSounds} from './sounds.mjs';
import {collectIds, fetchLib} from './library/get.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith('--'));
if (!epArg) throw new Error('Укажи папку эпизода: node scripts/build.mjs episodes/<имя>');
const flag = (n) => args.includes(n);
const opt = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : d;
};

const FPS = 30;
const epDir = path.resolve(epArg);
const slug = path.basename(epDir);
const ep = JSON.parse(fs.readFileSync(path.join(epDir, 'episode.json'), 'utf8'));
const pubBase = `ep/${slug}`;
// Горизонтальный ролик 1920×1080 (обычное видео YouTube): "wide": true в episode.json
const COMP = ep.wide ? 'Long' : 'Short';
const pubDir = path.join(ROOT, 'public', pubBase);
const outDir = path.join(ROOT, 'out', slug);
fs.mkdirSync(outDir, {recursive: true});
// Параллельный рендер: --prep (всё до timeline.json), --part i/N (кусок кадров без звука), --merge (склейка + звук)
const PART = opt('--part', null);
const MERGE = flag('--merge');
if (PART || MERGE) {
  const timeline = JSON.parse(fs.readFileSync(path.join(outDir, 'timeline.json'), 'utf8'));
  const sh2 = (cmd, a) => execFileSync(cmd, a, {stdio: ['ignore', 'inherit', 'inherit']});
  const serveUrl = await bundle({entryPoint: path.join(ROOT, 'src/index.ts'), publicDir: path.join(ROOT, 'public')});
  const inputProps = {timeline};
  const composition = await selectComposition({serveUrl, id: COMP, inputProps, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
  const N = timeline.durationInFrames;
  const partsDir = path.join(outDir, 'parts');
  fs.mkdirSync(partsDir, {recursive: true});
  if (PART) {
    const [i, n] = PART.split('/').map(Number);
    const a = Math.floor((N * i) / n);
    const b = Math.floor((N * (i + 1)) / n) - 1;
    console.log(`[${slug}] часть ${i + 1}/${n}: кадры ${a}–${b}`);
    let lastPct = -10;
    // вкладка иногда виснет на первом кадре тяжёлой 3D-сцены — повторить кусок, а не ронять весь ролик
    for (let k = 1; ; k++) {
     try {
    await renderMedia({
      composition, serveUrl, codec: 'h264', crf: 18, x264Preset: 'veryfast', muted: true, frameRange: [a, b],
      outputLocation: path.join(partsDir, `part_${String(i).padStart(2, '0')}.mp4`), inputProps,
      chromiumOptions: {gl: 'swangle'}, concurrency: Math.max(1, os.cpus().length - (k > 1 ? 2 : 0)), timeoutInMilliseconds: 420000,
      onProgress: ({progress}) => {
        const p = Math.floor(progress * 100);
        if (p >= lastPct + 10) {
          lastPct = p;
          console.log(`[${slug}] часть ${i + 1}: ${p}%`);
        }
      },
    });
     break;
     } catch (e) { if (k >= 3) throw e; lastPct = -10; console.log(`[${slug}] часть ${i + 1}: сбой, повтор ${k + 1}: ${String(e).slice(0, 160)}`); }
    }
    process.exit(0);
  }
  // --merge: видео-куски встык, звук отдельным проходом (без отрисовки кадров), громкость, обложка, превью
  const parts = fs.readdirSync(partsDir).filter((f) => f.endsWith('.mp4')).sort();
  if (!parts.length) throw new Error('Нет кусков в ' + partsDir);
  const list = path.join(partsDir, 'list.txt');
  fs.writeFileSync(list, parts.map((f) => `file '${path.join(partsDir, f)}'`).join('\n'));
  const vid = path.join(ROOT, '.render', `${slug}_v.mp4`);
  const aud = path.join(ROOT, '.render', `${slug}_a.aac`);
  fs.mkdirSync(path.dirname(vid), {recursive: true});
  sh2('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', vid]);
  const nf = parseInt(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', vid]).toString().trim(), 10);
  console.log(`[${slug}] склеено кадров: ${nf} из ${N}`);
  if (nf !== N) throw new Error(`Склейка: ${nf} кадров вместо ${N}`);
  await renderMedia({composition, serveUrl, codec: 'aac', outputLocation: aud, inputProps, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
  const total = N / timeline.fps;
  const final = path.join(outDir, `${slug}.mp4`);
  sh2('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-i', aud, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', final]);
  if (ep.cover) {
    const coverProps = {timeline, cover: ep.cover};
    const coverComp = await selectComposition({serveUrl, id: 'Cover', inputProps: coverProps, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
    await renderStill({composition: coverComp, serveUrl, inputProps: coverProps, output: path.join(outDir, 'cover.png'), chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
  }
  sh2('ffmpeg', ['-y', '-loglevel', 'error', '-i', final, '-vf', `fps=${(12 / total).toFixed(4)},scale=270:-1,tile=6x2`, '-frames:v', '1', '-q:v', '4', path.join(outDir, 'preview.jpg')]);
  console.log(`[${slug}] готово → out/${slug}/${slug}.mp4`);
  process.exit(0);
}
fs.rmSync(pubDir, {recursive: true, force: true});
fs.mkdirSync(pubDir, {recursive: true});
fs.cpSync(epDir, pubDir, {recursive: true});

// Общие 3D-модели из assets/models подтягиваем, если их нет в папке эпизода
for (const s of ep.scenes) {
  const m = s.props?.model;
  if (m && !fs.existsSync(path.join(pubDir, m)) && fs.existsSync(path.join(ROOT, 'assets/models', m))) {
    fs.mkdirSync(path.dirname(path.join(pubDir, m)), {recursive: true});
    fs.copyFileSync(path.join(ROOT, 'assets/models', m), path.join(pubDir, m));
  }
}

const log = (...m) => console.log(`[${slug}]`, ...m);

// Модели/анимации/текстуры/небо из библиотеки (ph:, pht:, phh:, sf:, s3:) → public/lib
const libIds = [...collectIds(ep)];
// мир «бочка на крыше»: текстуры и дома Нью-Йорка
if (ep.scenes.some((s) => s.type === 'tower') || ep.cover?.tower) {
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/scenes/tower/lib.json'), 'utf8'));
  libIds.push(...Object.values(L.tex), ...L.city);
}
if (ep.scenes.some((s) => s.type === 'steam') || ep.cover?.steam) {
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/scenes/steam/lib.json'), 'utf8'));
  libIds.push(...Object.values(L.tex), ...L.city, ...(L.chrysler ? [L.chrysler] : []));
}
if (ep.scenes.some((s) => s.type === 'subway') || ep.cover?.subway) {
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/scenes/subway/lib.json'), 'utf8'));
  libIds.push(...Object.values(L.tex), ...L.city);
}
if (ep.scenes.some((s) => s.type === 'trench') || ep.cover?.trench) libIds.push(...Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/scenes/trench/assets.json'), 'utf8'))));
if (libIds.length) await fetchLib([...new Set(libIds)], ROOT);

// события сцены (props.at: {имя: доля сцены}) → абсолютные секунды props.events, видны этой и всем следующим сценам
const stampEvents = (scs) => {
  let ev = {};
  scs.forEach((s) => {
    for (const [k, v] of Object.entries(s.props?.at ?? {})) ev = {...ev, [k]: s.start + v * (s.end - s.start)};
    s.props = {...(s.props ?? {}), events: ev};
  });
  return scs;
};

// Стоп-кадры всех сцен без озвучки (быстрая проверка картинки): --stills
if (flag('--stills')) {
  const SD = 3;
  const scenesS = ep.scenes.map((s, i) => ({type: s.type, start: i * SD, end: (i + 1) * SD, say: '', props: s.props ?? {}}));
  stampEvents(scenesS);
  const timeline = {fps: 30, durationInFrames: scenesS.length * SD * 30, base: pubBase, voice: null, words: [], scenes: scenesS, sfx: [], music: null,
    accent: ep.accent ?? '#A9BCCB', palette: ep.palette ?? null, captionStyle: ep.captionStyle ?? 'karaoke', wide: !!ep.wide};
  const serveUrl = await bundle({entryPoint: path.join(ROOT, 'src/index.ts'), publicDir: path.join(ROOT, 'public')});
  const inputProps = {timeline};
  const comp = await selectComposition({serveUrl, id: COMP, inputProps, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
  const dir = path.join(outDir, 'stills');
  fs.mkdirSync(dir, {recursive: true});
  // Проба стиля: episode.json "styleTest": {"scenes": [1, 8], "post": {"paint": 1}} — выбранные сцены в полном размере
  // дважды: как есть (→ stills.jpg) и с добавкой к post (→ stills_big.jpg).
  if (ep.styleTest) {
    const T = ep.styleTest;
    const scB = scenesS.map((s) => ({...s, props: {...s.props, post: {...(s.props.post ?? {}), ...T.post}}}));
    const propsB = {timeline: {...timeline, scenes: scB}};
    // у композиции свои «разрешённые» пропсы — для второго варианта её надо выбрать заново
    const compB = await selectComposition({serveUrl, id: COMP, inputProps: propsB, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
    for (const n of T.scenes) {
      const f = Math.round(((n - 1) * SD + SD * 0.7) * 30), nn = String(n).padStart(2, '0');
      await renderStill({composition: comp, serveUrl, inputProps, frame: f, output: path.join(dir, `a_${nn}.jpg`), imageFormat: 'jpeg', jpegQuality: 92, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
      await renderStill({composition: compB, serveUrl, inputProps: propsB, frame: f, output: path.join(dir, `b_${nn}.jpg`), imageFormat: 'jpeg', jpegQuality: 92, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
      log(`проба стиля: сцена ${n}`);
    }
    for (const [pre, out] of [['a_', 'stills.jpg'], ['b_', 'stills_big.jpg']])
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', path.join(dir, `${pre}*.jpg`), '-vf', `tile=${T.scenes.length}x1`, '-frames:v', '1', '-q:v', '2', path.join(outDir, out)], {stdio: 'inherit'});
    process.exit(0);
  }
  for (let i = 0; i < scenesS.length; i++) {
    const f = Math.round((i * SD + SD * 0.7) * 30);
    await renderStill({composition: comp, serveUrl, inputProps, frame: f, output: path.join(dir, `${String(i + 1).padStart(2, '0')}.jpg`), imageFormat: 'jpeg', jpegQuality: 80, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
    // пара соседних кадров — для поиска мерцания (episode.json: "stillPairs": true)
    if (ep.stillPairs) {
      fs.mkdirSync(path.join(outDir, 'stills_b'), {recursive: true});
      await renderStill({composition: comp, serveUrl, inputProps, frame: f + 1, output: path.join(outDir, 'stills_b', `${String(i + 1).padStart(2, '0')}.jpg`), imageFormat: 'jpeg', jpegQuality: 80, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
    }
    log(`кадр сцены ${i + 1}`);
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', path.join(dir, '*.jpg'), '-vf', ep.wide ? 'scale=320:-1,tile=6x10' : 'scale=270:-1,tile=8x3', '-frames:v', '1', '-q:v', '4', path.join(outDir, 'stills.jpg')], {stdio: 'inherit'});
  // крупнее — чтобы рассмотреть детали (людей, животных, предметы)
  const rows = Math.ceil(scenesS.length / 4);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', path.join(dir, '*.jpg'), '-vf', `scale=540:-1,tile=4x${rows}`, '-frames:v', '1', '-q:v', '4', path.join(outDir, 'stills_big.jpg')], {stdio: 'inherit'});
  // разница соседних кадров (усиленная) — вместо мелкого листа: пятна и полосы = мерцание
  if (ep.stillPairs) {
    const dd = path.join(outDir, 'stills_d');
    fs.mkdirSync(dd, {recursive: true});
    for (let i = 0; i < scenesS.length; i++) {
      const n = `${String(i + 1).padStart(2, '0')}.jpg`;
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, n), '-i', path.join(outDir, 'stills_b', n), '-filter_complex', '[0][1]blend=all_mode=difference,format=gray,eq=contrast=5:brightness=0.35', '-q:v', '3', path.join(dd, n)], {stdio: 'inherit'});
    }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', path.join(dd, '*.jpg'), '-vf', `scale=540:-1,tile=4x${rows}`, '-frames:v', '1', '-q:v', '4', path.join(outDir, 'stills.jpg')], {stdio: 'inherit'});
  }
  process.exit(0);
}

// Только обложка, без озвучки и рендера видео: node scripts/build.mjs episodes/<имя> --cover-only
if (flag('--cover-only')) {
  if (!ep.cover) throw new Error('В episode.json нет поля cover');
  const timeline = {fps: 30, durationInFrames: 30, base: pubBase, voice: null, words: [], scenes: [], sfx: [], music: null, accent: ep.accent ?? '#A9BCCB', palette: ep.palette ?? null};
  const serveUrl = await bundle({entryPoint: path.join(ROOT, 'src/index.ts'), publicDir: path.join(ROOT, 'public')});
  const props = {timeline, cover: ep.cover};
  const comp = await selectComposition({serveUrl, id: 'Cover', inputProps: props, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
  await renderStill({composition: comp, serveUrl, inputProps: props, output: path.join(outDir, 'cover.png'), chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
  log('обложка → out/' + slug + '/cover.png');
  process.exit(0);
}
const sh = (cmd, a) => execFileSync(cmd, a, {stdio: ['ignore', 'inherit', 'inherit']});

// ---------- текст ----------
const cleanSay = (s = '') => s.replace(/\[[^\]]*\]/g, ' ').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
const scenesIn = ep.scenes.map((s) => ({...s, say: cleanSay(s.say)}));
const tokens = []; // {text, scene}
scenesIn.forEach((s, i) => s.say.split(' ').filter(Boolean).forEach((t) => tokens.push({text: t, scene: i})));
const fullText = tokens.map((t) => t.text).join(' ');

// ---------- озвучка ----------
let voiceFile = ep.voice ?? 'voice.mp3';
if (!fs.existsSync(path.join(pubDir, voiceFile))) {
  if (!flag('--demo-voice') && !ep.demoVoice) throw new Error(`Нет озвучки ${voiceFile} в ${epDir}`);
  log('озвучки нет — тестовый голос espeak-ng');
  voiceFile = 'voice.mp3';
  const wav = path.join(pubDir, 'voice.wav');
  sh('espeak-ng', ['-v', 'ru', '-s', '165', '-g', '6', '-w', wav, fullText]);
  sh('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-ar', '44100', '-b:a', '160k', path.join(pubDir, voiceFile)]);
  fs.rmSync(wav);
}
const voicePath = path.join(pubDir, voiceFile);
const voiceDur = parseFloat(
  execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voicePath]).toString().trim(),
);

// ---------- тайминги слов ----------
const wordsJson = path.join(outDir, 'words.json');
if (!(flag('--reuse-words') && fs.existsSync(wordsJson))) {
  log('faster-whisper: распознаю озвучку…');
  sh('python3', [path.join(ROOT, 'scripts/transcribe.py'), voicePath, wordsJson, '--prompt', fullText, '--model', opt('--whisper', ep.whisper ?? 'small')]);
}
const heard = JSON.parse(fs.readFileSync(wordsJson, 'utf8')).words;

const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
const lev = (a, b) => {
  const d = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const sim = (a, b) => {
  if (!a || !b) return 0;
  if (a === b) return 2;
  return 1 - lev(a, b) / Math.max(a.length, b.length) >= 0.6 ? 1 : 0;
};

// Выравнивание текста сценария и распознанных слов (DP) → у каждого слова сценария есть время
const align = () => {
  const A = tokens.map((t) => norm(t.text));
  const B = heard.map((w) => norm(w.text));
  const n = A.length;
  const m = B.length;
  const S = Array.from({length: n + 1}, () => new Float32Array(m + 1));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) S[i][j] = Math.max(S[i - 1][j], S[i][j - 1], S[i - 1][j - 1] + sim(A[i - 1], B[j - 1]));
  const match = Array(n).fill(-1);
  for (let i = n, j = m; i > 0 && j > 0; ) {
    const s = sim(A[i - 1], B[j - 1]);
    if (s > 0 && S[i][j] === S[i - 1][j - 1] + s) {
      match[i - 1] = j - 1;
      i--;
      j--;
    } else if (S[i - 1][j] >= S[i][j - 1]) i--;
    else j--;
  }
  const out = tokens.map((t, i) => (match[i] >= 0 ? {text: t.text, start: heard[match[i]].start, end: heard[match[i]].end} : {text: t.text, start: NaN, end: NaN}));
  // Дыры (числа словами, оговорки) — равномерно между соседями
  for (let i = 0; i < out.length; i++) {
    if (!isNaN(out[i].start)) continue;
    let k = i;
    while (k < out.length && isNaN(out[k].start)) k++;
    // начало фразы, которое распознавание пропустило, растягиваем от начала озвучки
    const t0 = i > 0 ? out[i - 1].end : 0;
    const t1 = k < out.length ? out[k].start : Math.max(t0 + 0.3 * (k - i), heard[heard.length - 1]?.end ?? voiceDur);
    const step = (t1 - t0) / (k - i);
    for (let q = i; q < k; q++) {
      out[q].start = t0 + step * (q - i);
      out[q].end = t0 + step * (q - i + 1);
    }
    i = k - 1;
  }
  const matched = match.filter((x) => x >= 0).length;
  log(`выравнивание: ${matched}/${n} слов совпало`);
  return out;
};
const words = tokens.length && heard.length ? align() : [];

// ---------- непрерывность камеры: сцена с cont начинает с конечной камеры предыдущей ----------
ep.scenes.forEach((s, i) => {
  const prev = ep.scenes[i - 1];
  const c = s.props?.cam;
  const pc = prev?.props?.cam;
  if (i > 0 && s.props?.cont && Array.isArray(c) && Array.isArray(pc) && prev.type === s.type) {
    if (JSON.stringify(c[0]) !== JSON.stringify(pc[1])) {
      log(`камера сцены ${i + 1}: старт подогнан под конец сцены ${i} (был скачок)`);
      c[0] = pc[1];
    }
  }
});

// ---------- сцены ----------
const firstWordTime = scenesIn.map((s, i) => {
  const k = tokens.findIndex((t) => t.scene === i);
  return k >= 0 ? words[k].start : null;
});
const voiceEnd = words.length ? Math.min(voiceDur, words[words.length - 1].end + 0.35) : voiceDur;
const scenes = [];
scenesIn.forEach((s, i) => {
  let start = i === 0 ? 0 : firstWordTime[i] ?? scenes[scenes.length - 1]?.end ?? 0;
  if (i > 0) start = Math.max(start - 0.08, scenes[scenes.length - 1].start + 0.5); // смена чуть раньше слова
  if (scenes.length) scenes[scenes.length - 1].end = start;
  scenes.push({type: s.type, start, end: voiceEnd, say: s.say, props: s.props ?? {}});
});
const last = scenes[scenes.length - 1];
if (last.type === 'outro') last.end = Math.max(last.end, last.start + 2.2);
else if (ep.autoOutro !== false) scenes.push({type: 'outro', start: voiceEnd, end: voiceEnd + 2.0, say: '', props: {}});
else last.end = voiceEnd + (ep.tail ?? 1.2);
const total = scenes[scenes.length - 1].end;

// Темп (Денис 26.12: «очень много кадров меняется, каша — чуть-чуть снизить»): планов ≤ 20 в минуту, резких склеек ≤ 9 в минуту
if (!ep.wide && !ep.paceOk) {
  const cuts = scenes.filter((s, i) => i && !s.props?.cont && s.type !== 'outro').length;
  const m = Math.max(1, total / 60);
  const short = scenes.filter((s, i) => i && s.type !== 'outro' && s.end - s.start < 1.6).length;
  log(`темп: планов ${scenes.length}, резких склеек ${cuts}, короче 1,6 с — ${short}, на ${total.toFixed(0)} с`);
  if (scenes.length > Math.ceil(20 * m) || cuts > Math.ceil(9 * m))
    throw new Error(`ТЕМП: планов ${scenes.length} (можно ${Math.ceil(20 * m)}), резких склеек ${cuts} (можно ${Math.ceil(9 * m)}). Объедини соседние сцены в один плавный план (cont: true). PRODUCER.md §0а`);
}

// ---------- звуки ----------
await makeSfx();
const sfx = []; // стартовый «тук/бульк» убран (Денис 27.11)
scenes.forEach((s, i) => {
  if (i === 0 && s.props?.orbit) sfx.push({file: 'sfx/whoosh.wav', at: s.start + 0.02, volume: 0.32}); // «вшух» — только в самом начале (Денис 26.12)
  if (i === 0) return;
  if (s.type === 'outro') {
    sfx.push({file: 'sfx/riser.wav', at: Math.max(0, s.start - 1.55), volume: 0.18}, {file: 'sfx/tuk.wav', at: s.start, volume: 0.5});
    return;
  }
  if (s.type === 'slam' || s.props.slam) sfx.push({file: 'sfx/tuk.wav', at: s.start + 0.05, volume: 0.45});
  if (s.type === 'gauge') sfx.push({file: 'sfx/tuk.wav', at: s.start + 0.1, volume: 0.3});
  if (s.type === 'number') sfx.push({file: 'sfx/ding.wav', at: s.start + Math.min((s.end - s.start) * 0.55, 1.4), volume: 0.3});
  if (s.type === 'physics2d' || s.type === 'physics3d') sfx.push({file: 'sfx/pop.wav', at: s.start + 0.6, volume: 0.25});
  (s.props.sfx ?? []).forEach((c) => sfx.push({file: c.file.startsWith('kit/') ? `${c.file}.wav` : `sfx/${c.file}.wav`, at: s.start + c.at * (s.end - s.start), volume: c.volume ?? 0.35}));
});

// живые звуки и фон из Openverse (CC0 / общественное достояние)
const snd = await fetchSounds(ep, log);
scenes.forEach((s) =>
  (s.props.sounds ?? []).forEach((x) => {
    const g = snd[`sfx:${x.q}`];
    if (g) sfx.push({file: g.file, at: s.start + (x.at ?? 0) * (s.end - s.start), volume: x.volume ?? 0.4, len: x.len ?? 2.5});
  }),
);
const ambience = (ep.ambience ?? [])
  .map((a) => {
    const g = snd[`amb:${a.q}`];
    if (!g) return null;
    const from = scenes[Math.min(a.from ?? 0, scenes.length - 1)].start;
    const to = scenes[Math.min(a.to ?? scenes.length - 1, scenes.length - 1)].end;
    return {file: g.file, from, to, volume: a.volume ?? 0.15};
  })
  .filter(Boolean);
// Денис 26.12: «слишком много звуков, громкие, перебивают голос». Лимит и громкость держит код, а не сценарист:
// не чаще одного звука в 4 с, всего около 1 на 7 с; самый громкий миг звука — на 15 дБ тише голоса, фон — на 24 дБ.
{
  const pcm = (f) => {
    const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], {maxBuffer: 1 << 29});
    return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
  };
  const rms = (x) => {
    const o = [];
    for (let i = 0; i + 1600 <= x.length || (i === 0 && x.length); i += 1600) {
      const n = Math.min(1600, x.length - i);
      let e = 0;
      for (let k = 0; k < n; k++) e += x[i + k] ** 2;
      o.push(Math.sqrt(e / n) + 1e-6);
    }
    return o.sort((a, b) => a - b);
  };
  const pub = (f) => path.join(ROOT, 'public', f);
  const vf = voiceFile ? [path.join(ROOT, 'public', pubBase, voiceFile), path.join(epDir, voiceFile)].find((f) => fs.existsSync(f)) : null;
  const v = vf ? rms(pcm(vf)) : [0.15];
  const voice = v[Math.floor(v.length * 0.65)]; // уровень речи без пауз
  const lvl = {};
  const level = (f, q) => (lvl[f + q] ??= (() => {
    const x = rms(pcm(pub(f)));
    return x[Math.min(x.length - 1, Math.floor(x.length * q))];
  })());
  const all = sfx.filter((c) => fs.existsSync(pub(c.file)));
  const max = Math.max(4, Math.round(total / 7));
  const keep = [];
  for (const c of [...all].sort((a, b) => b.volume - a.volume)) {
    if (keep.length < max && keep.every((k) => Math.abs(k.at - c.at) >= 4)) keep.push(c);
  }
  keep.sort((a, b) => a.at - b.at);
  keep.forEach((c) => (c.volume = Math.min(1, +((voice * 10 ** (-15 / 20)) / level(c.file, 1)).toFixed(4))));
  ambience.forEach((a) => (a.volume = Math.min(1, +((voice * 10 ** (-24 / 20)) / level(a.file, 0.8)).toFixed(4))));
  if (all.length > keep.length) log(`⚠ звуки: в сценарии ${all.length}, оставлено ${keep.length} (лимит ${max}, шаг 4 с). Оставить самому только нужные!`);
  log(`звуки: ${keep.map((c) => `${c.at.toFixed(1)} с ${path.basename(c.file, '.wav')}`).join(' · ')}`);
  sfx.splice(0, sfx.length, ...keep);
}
fs.writeFileSync(path.join(outDir, 'sounds.json'), JSON.stringify(Object.values(snd), null, 1));

// фаза вращения (маяк): луч смотрит на камеру ровно на нужном слове → props.phase всем сценам одинаково
if (ep.lensPhase && words.length) {
  const L = ep.lensPhase;
  const w = words.find((x) => norm(x.text) === norm(L.word));
  if (w) {
    const tf = w.start + 0.15;
    const want = -Math.atan2(L.camZ, L.camX);
    let ph = want - (2 * Math.PI * tf) / (L.period ?? 20);
    ph = ((ph % Math.PI) + Math.PI) % Math.PI;
    scenes.forEach((s) => (s.props = {...s.props, phase: ph}));
    log(`фаза линзы ${ph.toFixed(3)} (вспышка на «${L.word}» в ${tf.toFixed(2)} с)`);
  } else log(`⚠ слово для вспышки «${L.word}» не найдено`);
}
stampEvents(scenes);
const timeline = {
  fps: FPS,
  durationInFrames: Math.ceil(total * FPS),
  base: pubBase,
  voice: voiceFile,
  words,
  scenes,
  sfx,
  music: ep.music === false ? null : {file: 'music/pad.wav', volume: ep.musicVolume ?? 0.1},
  accent: ep.accent ?? '#FF3D8B',
  keys: ep.keys ?? [],
  palette: ep.palette ?? null,
  ambience,
  captionStyle: ep.captionStyle ?? 'karaoke',
  wide: !!ep.wide,
  brand: ep.brand !== false,
};
fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify(timeline, null, 1));
// проверка перелётов камеры по настоящим длительностям сцен (урок «Маяка»: рывок у предмета в конце наезда)
try {
  const types = [...new Set(scenes.map((s) => s.type))];
  for (const t of types) {
    const dir = path.join(ROOT, 'src/scenes', t);
    if (!fs.existsSync(dir)) continue;
    const tsx = fs.readdirSync(dir).find((f) => /Scene\.tsx$/.test(f));
    if (!tsx) continue;
    let out = '';
    try {
      out = execFileSync('python3', ['-I', path.join(ROOT, 'scripts/camcheck.py'), path.join(dir, tsx), epDir], {cwd: ROOT}).toString();
    } catch (e) {
      out = (e.stdout || '').toString();
    }
    out.split('\n').filter((l) => l.startsWith('⚠') || l.startsWith('итого')).forEach((l) => log('камера: ' + l));
  }
} catch (e) {
  log('камера: проверка не запустилась — ' + e.message);
}
log(`сцен: ${scenes.length}, длительность ${total.toFixed(1)} с`);
if (total < 45) log(`⚠ ролик короче 45 с (${total.toFixed(1)} с)`);
if (flag('--prep')) {
  log('подготовка готова (timeline.json) — рендер кусками');
  process.exit(0);
}

// ---------- рендер ----------
log('сборка Remotion…');
const serveUrl = await bundle({entryPoint: path.join(ROOT, 'src/index.ts'), publicDir: path.join(ROOT, 'public')});
const inputProps = {timeline};
const composition = await selectComposition({serveUrl, id: COMP, inputProps, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
const raw = path.join(ROOT, '.render', `${slug}.mp4`);
fs.mkdirSync(path.dirname(raw), {recursive: true});
let lastPct = -10;
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  crf: 18,
  x264Preset: 'veryfast',
  outputLocation: raw,
  inputProps,
  chromiumOptions: {gl: 'swangle'},
  concurrency: Math.max(1, os.cpus().length),
  timeoutInMilliseconds: 180000,
  onProgress: ({progress}) => {
    const p = Math.floor(progress * 100);
    if (p >= lastPct + 10) {
      lastPct = p;
      log(`рендер ${p}%`);
    }
  },
});

// ---------- обложка ----------
if (ep.cover) {
  const coverProps = {timeline, cover: ep.cover};
  const coverComp = await selectComposition({serveUrl, id: 'Cover', inputProps: coverProps, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
  await renderStill({composition: coverComp, serveUrl, inputProps: coverProps, output: path.join(outDir, 'cover.png'), chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 180000});
  log('обложка → out/' + slug + '/cover.png');
}

// ---------- финал: громкость под YouTube (-14 LUFS) и превью ----------
const final = path.join(outDir, `${slug}.mp4`);
sh('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', final]);
sh('ffmpeg', ['-y', '-loglevel', 'error', '-i', final, '-vf', `fps=${(12 / total).toFixed(4)},scale=270:-1,tile=6x2`, '-frames:v', '1', '-q:v', '4', path.join(outDir, 'preview.jpg')]);
log('готово →', path.relative(ROOT, final));
