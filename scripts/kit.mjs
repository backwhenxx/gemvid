// Набор настоящих звуков (CC0) вместо синтезированных. node scripts/kit.mjs list | node scripts/kit.mjs get
// list → research/kit/list.json (кандидаты с названиями); get → качает выбранное из research/kit/pick.json в public/kit/<имя>.wav
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const UA = {'User-Agent': 'gemvid-shorts/1.0 (+https://github.com/backwhenxx/gemvid)'};
const Q = {shot: 'pistol shot', shot2: 'gunshot single', whooshair: 'pneumatic air whoosh', wind: 'wind blowing', rain: 'rain falling', thunder: 'thunder', river: 'river stream', waves: 'sea waves shore', drip: 'water drip', pour: 'water pouring', splash: 'water splash', bubbles: 'bubbles underwater', fire: 'campfire crackling', steam: 'steam hiss', clank: 'metal clank', metaldoor: 'heavy metal door close', creak: 'wood creak', thud: 'heavy thud', hammer: 'hammer nail', saw: 'hand saw wood', drill: 'electric drill', truck: 'truck engine idle', motor: 'electric motor hum', train: 'train passing', crack: 'ice crack', rocks: 'rocks falling', dig: 'shovel digging', glass: 'glass breaking', click: 'switch click', chain: 'chain rattle', coins: 'coins drop', whoosh: 'soft whoosh', snow: 'snow crunch', crickets: 'crickets night', birds: 'birds forest morning', bell: 'big church bell single strike', bell2: 'church bell toll', tick: 'grandfather clock ticking'};
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
fs.mkdirSync('research/kit', {recursive: true});
if (process.argv[2] === 'list') {
  const F = 'research/kit/list.json';
  const out = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {};
  let stop = false;
  for (const [k, q] of Object.entries(Q)) {
    if (out[k]?.length || stop) continue;
    for (let n = 0; n < 4; n++) {
      const r = await fetch(`https://api.openverse.org/v1/audio/?q=${encodeURIComponent(q)}&license=cc0,pdm&page_size=20`, {headers: UA});
      if (r.status === 429) { console.log('429', k, r.headers.get('retry-after')); if (Number(r.headers.get('retry-after')) > 90) { stop = true; break; } await wait(Number(r.headers.get('retry-after')) || 30); continue; }
      out[k] = ((await r.json()).results ?? []).map((x) => ({id: x.id, t: x.title, d: Math.round((x.duration ?? 0) / 100) / 10, by: x.creator, tags: (x.tags ?? []).slice(0, 8).map((y) => y.name).join(','), url: x.url, l: x.license}));
      break;
    }
    await wait(1.5);
  }
  fs.writeFileSync(F, JSON.stringify(out, null, 1));
} else {
  const pick = JSON.parse(fs.readFileSync('research/kit/pick.json', 'utf8'));
  fs.mkdirSync('public/kit', {recursive: true});
  for (const [k, p] of Object.entries(pick)) {
    if (fs.existsSync(`public/kit/${k}.wav`)) continue; // уже в наборе — не перекачивать
    try {
      const r = await fetch(p.url, {headers: UA});
      if (!r.ok) throw new Error(r.status);
      fs.writeFileSync('/tmp/k.src', Buffer.from(await r.arrayBuffer()));
      const L = p.len, fo = Math.min(1.5, L * 0.4);
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', '/tmp/k.src', '-ac', '2', '-ar', '44100', '-af', `silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:${L},loudnorm=I=-20:TP=-3,afade=t=in:d=${p.fi ?? Math.min(0.4, L * 0.08)}:curve=qsin,afade=t=out:st=${(L - fo).toFixed(2)}:d=${fo.toFixed(2)}:curve=qsin`, `public/kit/${k}.wav`]);
      console.log('ок', k, p.t);
    } catch (e) { console.log('НЕТ', k, p.t, e.message); }
  }
}
