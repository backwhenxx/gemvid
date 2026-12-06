# Склейка озвучки глав (research/voice/vz0..vz8.mp3) в voice.mp3 с паузой между главами + фон по главам
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chapters import CH
D = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(D, '..', '..')
GAP = 0.7
AMB = ['underground ambience low hum', 'countryside ambience', 'countryside birds morning', 'river water lapping',
       'heavy rain', 'city traffic distant', 'birds countryside', 'cave water dripping', 'underground ambience low hum']
parts, t, amb = [], 0.0, []
for i in range(9):
    f = os.path.join(R, 'research/voice', f'vz{i}.mp3')
    d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())
    amb.append({'q': AMB[i], 'from': round(t, 2), 'to': round(t + d + GAP, 2), 'volume': 0.03})
    parts.append(f)
    t += d + GAP
fc = ''.join(f'[{i}:a]aresample=44100,apad=pad_dur={GAP}[a{i}];' for i in range(9)) + ''.join(f'[a{i}]' for i in range(9)) + 'concat=n=9:v=0:a=1[o]'
cmd = ['ffmpeg', '-y', '-loglevel', 'error'] + sum([['-i', p] for p in parts], []) + ['-filter_complex', fc, '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(D, 'voice.mp3')]
subprocess.check_call(cmd)
E = json.load(open(os.path.join(D, 'episode.json')))
# в episode.json фон задаётся номерами сцен (from/to — индексы), не секундами
k = 0
for i, (_, items) in enumerate(CH):
    amb[i]['from'], amb[i]['to'] = k, k + len(items) - 1
    k += len(items)
E['ambience'] = amb
json.dump(E, open(os.path.join(D, 'episode.json'), 'w'), ensure_ascii=False, indent=1)
print('итого', round(t, 1), 'с')
