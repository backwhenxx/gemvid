// @ts-nocheck
// Настоящие фото внутри нашего 3D-мира (Денис 28.12). Файлы: public/photo/<эпизод>/<имя>.jpg (scripts/photo.mjs).
// Мир объявляет `export const PHOTOS = ['slug/name', …]` — FsScene грузит их до первого кадра; дальше H.photo('slug/name', …).
import * as THREE from 'three';
const store = new Map();
export const loadPhotos = (list, url) => Promise.all(list.map((n) => store.has(n) ? null : new Promise((ok, no) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { store.set(n, im); ok(null); }; im.onerror = () => no(new Error('нет фото ' + n)); im.src = url(`photo/${n}.jpg`); })));
export const hasPhotos = (list) => (list ?? []).every((n) => store.has(n));
// crop: [x, y, w, h] в долях; tone: 'old' (старый отпечаток), 'bw', 'color'
export function photoTexture(name, {crop = [0, 0, 1, 1], tone = 'color', max = 1600} = {}) {
  const im = store.get(name); if (!im) throw new Error('фото не загружено: ' + name + ' (добавь в PHOTOS)');
  const sw = im.naturalWidth * crop[2], sh = im.naturalHeight * crop[3], k = Math.min(1, max / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
  const g = c.getContext('2d'); g.drawImage(im, im.naturalWidth * crop[0], im.naturalHeight * crop[1], sw, sh, 0, 0, c.width, c.height);
  if (tone !== 'color') { const d = g.getImageData(0, 0, c.width, c.height), a = d.data, old = tone === 'old'; for (let i = 0; i < a.length; i += 4) { let l = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]; if (old) l = 24 + l * 0.86; a[i] = old ? l * 1.05 + 4 : l; a[i + 1] = old ? l * 0.985 : l; a[i + 2] = old ? l * 0.86 : l; } g.putImageData(d, 0, 0); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = {ar: c.width / c.height}; return t;
}
