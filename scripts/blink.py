#!/usr/bin/env python3
"""Одиночный битый кадр: «прыгнул и вернулся». python3 scripts/blink.py v.mp4 — печатает номера кадров (пусто = чисто).
Случай 26.12 (halley-524): один кадр из 1890 отрисован сбойно, cutcheck видит два скачка подряд не на границе сцен."""
import subprocess, sys
import numpy as np
p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-vf', 'scale=108:192', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], stdout=subprocess.PIPE)
F, n, bad = [], 0, 0
while True:
    b = p.stdout.read(108 * 192)
    if len(b) < 108 * 192: break
    F = (F + [np.frombuffer(b, np.uint8).reshape(192, 108).astype(float)])[-3:]; n += 1
    if len(F) == 3:
        m = (np.minimum(abs(F[1] - F[0]), abs(F[1] - F[2])) * (abs(F[2] - F[0]) < 4)).mean()
        if m > 0.8: bad += 1; print(f'⚠ кадр {n - 2} ({(n - 2) / 30:.2f} с): {m:.2f}')
print(f'кадров {n}, битых {bad}')
