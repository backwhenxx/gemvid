// Свободные фото с Викисклада. node scripts/photo.mjs search <тег> "<запрос>" → research/photo/<тег>.jpg (лист с номерами) + .json
//                               node scripts/photo.mjs get <эпизод> "имя=File:Название.jpg|имя2=File:…" → public/photo/<эпизод>/<имя>.jpg + credits.json
// Только CC0, общественное достояние и CC BY. CC BY-SA, NC, ND и «неясно» не берём. Автора — в описание ролика, в кадре ничего.
import fs from 'node:fs'; import {execFileSync} from 'node:child_process';
const [mode, tag, arg] = process.argv.slice(2), API = 'https://commons.wikimedia.org/w/api.php', H = {'User-Agent': 'gemvid-photo/1.0 (https://github.com/backwhenxx/gemvid)'};
if (!/^[a-z0-9_-]+$/.test(tag ?? '')) throw new Error('плохое имя');
const api = async (p) => (await fetch(`${API}?${new URLSearchParams({format: 'json', formatversion: '2', action: 'query', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: mode === 'get' ? '1920' : '500', ...p})}`, {headers: H})).json();
const txt = (s) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const ok = (l) => /^(cc0|public domain|pd\b|no restrictions|cc by \d)/i.test(l) && !/sa|nc|nd/i.test(l.replace(/^cc by/i, ''));
const info = (p) => { const i = p.imageinfo?.[0]; if (!i) return null; const m = i.extmetadata ?? {}; return {title: p.title, lic: txt(m.LicenseShortName?.value), author: txt(m.Artist?.value).slice(0, 120), date: txt(m.DateTimeOriginal?.value).slice(0, 40), desc: txt(m.ImageDescription?.value).slice(0, 200), w: i.width, h: i.height, url: i.thumburl ?? i.url, page: i.descriptionurl, mime: i.mime}; };
const load = async (u, f) => { for (let k = 0; k < 4; k++) { const r = await fetch(u, {headers: H}); if (r.ok) { fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); return; } await new Promise((q) => setTimeout(q, 3000 * (k + 1))); } throw new Error('не скачалось: ' + u); };
if (mode === 'search') {
  const seen = new Map(); for (const q of arg.split('|')) for (const f of ['', ' haslicense:unrestricted', ' haslicense:attribution']) { const d = await api({generator: 'search', gsrnamespace: '6', gsrlimit: '50', gsrsearch: q.trim() + ' filetype:bitmap' + f}); for (const p of d.query?.pages ?? []) { const x = info(p); if (x && ok(x.lic) && x.w >= 900 && /jpeg|png/.test(x.mime)) seen.set(x.title, x); } }
  const L = [...seen.values()].slice(0, 30), dir = '/tmp/ph'; fs.mkdirSync(dir, {recursive: true}); fs.mkdirSync('research/photo', {recursive: true});
  for (let i = 0; i < L.length; i++) { await load(L[i].url, `${dir}/r${i}`); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${dir}/r${i}`, '-vf', `scale=300:220:force_original_aspect_ratio=decrease,pad=300:220:(ow-iw)/2:(oh-ih)/2,drawtext=text=${i}:x=6:y=6:fontsize=30:fontcolor=yellow:box=1:boxcolor=black,setsar=1,format=yuvj420p`, '-frames:v', '1', `${dir}/s${String(i).padStart(2, '0')}.jpg`]); }
  if (L.length) execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', `${dir}/s%02d.jpg`, '-vf', `tile=5x${Math.ceil(L.length / 5)}`, '-frames:v', '1', `research/photo/${tag}.jpg`]);
  fs.writeFileSync(`research/photo/${tag}.json`, JSON.stringify(L.map((x, i) => ({n: i, ...x})), null, 1)); console.log('найдено', L.length);
} else {
  const dir = `public/photo/${tag}`, C = fs.existsSync(`${dir}/credits.json`) ? JSON.parse(fs.readFileSync(`${dir}/credits.json`)) : {}; fs.mkdirSync(dir, {recursive: true});
  for (const it of arg.split('|')) { const e = it.indexOf('='), name = it.slice(0, e).trim(), title = it.slice(e + 1).trim(); if (!/^[a-z0-9_-]+$/.test(name)) throw new Error('плохое имя ' + name);
    const x = info((await api({titles: title})).query.pages[0]); if (!x) throw new Error('нет файла ' + title); if (!ok(x.lic)) throw new Error(`лицензия не подходит: ${title} — ${x.lic}`);
    await load(x.url, '/tmp/one'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '/tmp/one', '-vf', "scale='min(1920,iw)':-2", '-q:v', '3', '-frames:v', '1', `${dir}/${name}.jpg`]);
    C[name] = {title: x.title, author: x.author, license: x.lic, page: x.page, date: x.date}; console.log(name, x.lic, x.author); }
  fs.writeFileSync(`${dir}/credits.json`, JSON.stringify(C, null, 1));
}
