#!/usr/bin/env python3
"""Проверка ударений (Денис 26.12: «часто ударение говорит неправильно»). Работает в Actions (stress.yml).
1) ТЕКСТ: метки U+0301 в voice.txt сверяются с двумя независимыми акцентуаторами (silero-stress, RUAccent).
2) ЗВУК: voice.mp3 выравнивается по буквам, для каждой гласной — длина, громкость, высота → stress_feat.json;
   если есть scripts/stress_model.json, печатает слова, где в записи ударение слышно не там.
python3 scripts/stress_ai.py <slug> [<slug>…]  → episodes/<slug>/stress.json
"""
import json, os, re, sys, subprocess
import numpy as np
A = '\u0301'; V = 'аеёиоуыэюя'; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def clean(t):
    t = re.sub(r'\[[^\]]*\]', ' ', t).replace('\u0300', '')
    return re.sub(r'\s+', ' ', t).strip()

def words(t):
    out = []
    for m in re.finditer(r'[А-Яа-яЁё' + A + r']+(?:-[А-Яа-яЁё' + A + r']+)*', t):
        for part in m.group(0).split('-'):
            w, mark = '', None
            for ch in part.lower():
                if ch == A: mark = sum(c in V for c in w) - 1
                else: w += ch
            if mark is None and 'ё' in w: mark = sum(c in V for c in w[:w.index('ё') + 1]) - 1
            if w: out.append((w, mark))
    return out

def plus(t):
    out = []
    for m in re.finditer(r'[А-Яа-яЁё+]+', t):
        w, mark = '', None
        for ch in m.group(0).lower():
            if ch == '+': mark = sum(c in V for c in w)
            else: w += ch
        if mark is None and 'ё' in w: mark = sum(c in V for c in w[:w.index('ё') + 1]) - 1
        if w: out.append((w, mark))
    return out

def show(w, i):
    k = -1; r = ''
    for ch in w:
        r += ch
        if ch in V:
            k += 1
            if k == i: r += A
    return r

def show2(w, i):
    k = -1; r = ''
    for ch in w:
        r += ch
        if ch.lower() in V:
            k += 1
            if k == i: r += A
    return r

def accentors():
    acc = {}
    try:
        from silero_stress import load_accentor
        a = load_accentor(); acc['silero'] = lambda s: a(s)
    except Exception as e: print('silero нет:', e)
    try:
        from ruaccent import RUAccent
        r = RUAccent(); r.load(omograph_model_size='turbo3.1', use_dictionary=True, tiny_mode=False); acc['ruaccent'] = lambda s: r.process_all(s)
    except Exception as e: print('ruaccent нет:', e)
    return acc

def text_check(t, acc):
    src = words(t); plain = clean(t).replace(A, ''); res = {}
    for n, f in acc.items():
        got = []
        for s in re.split(r'(?<=[.!?…:])\s+', plain):
            if s.strip():
                try: got += plus(f(s))
                except Exception as e: print(n, 'ошибка', e)
        import difflib
        x = [w.replace('ё', 'е') for w, _ in src]; y = [w.replace('ё', 'е') for w, _ in got]
        m = {}
        for b in difflib.SequenceMatcher(None, x, y, autojunk=False).get_matching_blocks():
            for k in range(b.size): m[b.a + k] = got[b.b + k][1]
        res[n] = m
    rows = []
    for i, (w, mark) in enumerate(src):
        nv = sum(c in V for c in w)
        rows.append({'i': i, 'w': w, 'nv': nv, 'mark': mark if nv > 1 else 0, **{n: res[n].get(i) for n in res}})
    return rows

_m = None
def audio_feat(slug, rows):
    global _m
    import torch, torchaudio
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
    if _m is None:
        n = 'jonatasgrosman/wav2vec2-large-xlsr-53-russian'
        _m = (Wav2Vec2Processor.from_pretrained(n), Wav2Vec2ForCTC.from_pretrained(n).eval())
    P, M = _m; voc = P.tokenizer.get_vocab()
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/episodes/{slug}/voice.mp3', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).copy()
    x = (pcm - pcm.mean()) / (pcm.std() + 1e-6); em = []; S = 16000 * 20
    with torch.inference_mode():
        for a in range(0, len(x), S):
            seg = x[max(0, a - 16000):a + S + 16000]
            if len(seg) < 800: continue
            e = M(torch.tensor(seg)[None]).logits[0].log_softmax(-1)
            l = (a - max(0, a - 16000)) // 320; em.append(e[l:l + min(S, len(x) - a) // 320])
    em = torch.cat(em)[None]
    tg = []; own = []; sep = voc.get('|')
    for r in rows:
        k = -1
        for ch in r['w']:
            if ch in V: k += 1
            c = ch if ch in voc else {'ё': 'е'}.get(ch)
            if c in voc: tg.append(voc[c]); own.append((r['i'], k if ch in V else None, ch))
        if sep is not None: tg.append(sep); own.append((None, None, '|'))
    al, sc = torchaudio.functional.forced_align(em, torch.tensor([tg]), blank=P.tokenizer.pad_token_id)
    sp = torchaudio.functional.merge_tokens(al[0], sc[0].exp(), blank=P.tokenizer.pad_token_id)
    import librosa
    f0 = librosa.yin(pcm, fmin=70, fmax=400, sr=16000, frame_length=1024, hop_length=320)
    rms = 20 * np.log10(librosa.feature.rms(y=librosa.effects.preemphasis(pcm, coef=.6), frame_length=480, hop_length=320)[0] + 1e-5)
    out = {}
    for j, s in enumerate(sp):
        i, k, ch = own[j]
        if k is None: continue
        a = s.start; b = sp[j + 1].start if j + 1 < len(sp) else s.end; p = sp[j - 1].end if j else a
        b2 = min(b, a + 15); lo = max(p, a - 4); e = rms[lo:max(b2, lo + 1)]
        out.setdefault(i, []).append([ch, float(a * .02), float((b2 - a) * .02), float((b2 - lo) * .02), float(e.max()), float(e.mean()), float(np.median(f0[lo:max(b2, lo + 1)])), float(s.score)])
    return out

def score(model, feats):
    X = np.array([f[2:7] for f in feats]); X[:, 4] = np.log(X[:, 4]); X = X - X.mean(0)
    n = len(feats); z = X @ np.array(model['w'])
    z += np.array([model['v'].get(f[0], 0) for f in feats]); z[-1] += model['last']
    z = z - z.max(); p = np.exp(z); return p / p.sum()

if __name__ == '__main__':
    acc = accentors(); mp = f'{ROOT}/scripts/stress_model.json'; model = json.load(open(mp)) if os.path.exists(mp) else None
    for slug in sys.argv[1:]:
        d = f'{ROOT}/episodes/{slug}'; t = open(d + '/voice.txt', encoding='utf8').read(); rows = text_check(clean(t), acc)
        print(f'=== {slug}')
        for r in rows:
            if r['nv'] < 2: continue
            al = [r[n] for n in acc if r.get(n) is not None]
            if r['mark'] is None:
                if len(set(al)) > 1: print(f"  ⚠ без метки, словари спорят: {r['w']} →", ' / '.join(show(r['w'], a) for a in al))
            elif al and all(a != r['mark'] for a in al): print(f"  ✖ метка против словарей: {show(r['w'], r['mark'])} → {' / '.join(sorted({show(r['w'], a) for a in al}))}")
            elif r['mark'] not in al[:] or len(set(al)) > 1: print(f"  · словари расходятся: метка {show(r['w'], r['mark'])}, есть и", ' / '.join(show(r['w'], a) for a in al if a != r['mark']))
        # размеченный текст: метка на каждом слове, где согласны словари (или уже стоит метка сценариста, не спорящая с ними)
        it = iter(rows); amb = []
        def put(m):
            out = []
            for part in m.group(0).split('-'):
                base = part.replace(A, '')
                if not base: out.append(part); continue
                r = next(it); al = [r[n] for n in acc if r.get(n) is not None]; k = r['mark']
                if r['nv'] < 2 or 'ё' in base.lower(): out.append(part if r['nv'] > 1 else base); continue
                if k is None:
                    if al and len(set(al)) == 1: k = al[0]
                    elif al: amb.append(base)
                elif al and all(x != k for x in al): amb.append(part)
                out.append(show2(base, k) if k is not None else base)
            return '-'.join(out)
        body = re.split(r'(\[[^\]]*\])', t)
        marked = ''.join(x if x.startswith('[') else re.sub(r'[А-Яа-яЁё' + A + r']+(?:-[А-Яа-яЁё' + A + r']+)*', put, x) for x in body)
        open(d + '/voice_marked.txt', 'w', encoding='utf8').write(marked)
        print('  решить вручную (словарь, правило):', ', '.join(amb) if amb else 'нет спорных слов')
        if os.path.exists(d + '/voice.mp3'):
            try:
                F = audio_feat(slug, rows)
                for r in rows:
                    r['f'] = F.get(r['i'])
                    if model and r['f'] and r['nv'] > 1 and len(r['f']) == r['nv']:
                        want = r['mark'] if r['mark'] is not None else next((r[n] for n in acc if r.get(n) is not None), None)
                        p = score(model, r['f']); r['p'] = [round(float(q), 3) for q in p]
                        if want is not None and p[want] < model.get('thr', .05):
                            print(f"  🔊 {r['f'][0][1]:.1f} с: слышно «{show(r['w'], int(p.argmax()))}», нужно «{show(r['w'], want)}» (уверенность {p.max():.2f})")
            except Exception as e:
                import traceback; traceback.print_exc()
        json.dump(rows, open(d + '/stress.json', 'w'), ensure_ascii=False)
