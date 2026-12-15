# Froisse les affiches : relief de papier (plis + bosses), éclairé, appliqué en multiplication.
# Usage : python3 -I froisser.py  (lit rendu/*.png, écrit ../img/*.webp)
import os, sys
import numpy as np
from PIL import Image, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, '..', 'img')
os.makedirs(SORTIE, exist_ok=True)


def flou(a, r):
    # flou gaussien par FFT (bords qui bouclent, sans importance pour du bruit)
    h, w = a.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    g = np.exp(-2 * (np.pi * r) ** 2 * (fx * fx + fy * fy))
    return np.fft.irfft2(np.fft.rfft2(a) * g, s=(h, w)).astype(np.float32)


def relief(w, h, graine):
    rng = np.random.default_rng(graine)
    z = np.zeros((h, w), np.float32)
    # bosses douces
    for r, k in ((120, 1.0), (40, .35), (12, .08)):
        n = flou(rng.standard_normal((h, w)).astype(np.float32), r)
        z += (n - n.mean()) / (n.std() + 1e-9) * k
    # plis : lignes droites, crête ou creux, qui s'estompent vers leurs bouts
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    for _ in range(rng.integers(9, 15)):
        x0, y0 = rng.uniform(0, w), rng.uniform(0, h)
        a = rng.uniform(0, np.pi)
        dx, dy = np.cos(a), np.sin(a)
        d = (xx - x0) * dy - (yy - y0) * dx          # distance à la ligne
        t = (xx - x0) * dx + (yy - y0) * dy          # position le long
        L = rng.uniform(.2, .8) * max(w, h)
        env = np.clip(1 - np.abs(t) / L, 0, 1) ** .7
        largeur = rng.uniform(6, 26)
        z += np.sign(rng.uniform(-1, 1)) * np.exp(-np.abs(d) / largeur) * env * rng.uniform(.6, 1.6)
    return z


def ombrage(z):
    gy, gx = np.gradient(z)
    k = 9.0
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(z)
    n = np.sqrt(nx * nx + ny * ny + nz * nz)
    lx, ly, lz = -.5, -.6, .62
    l = np.sqrt(lx * lx + ly * ly + lz * lz)
    s = (nx * lx + ny * ly + nz * lz) / (n * l)
    return s


def froisser(nom, graine, largeur_sortie):
    src = Image.open(os.path.join(ICI, 'rendu', nom + '.png')).convert('RGB')
    w, h = src.size
    a = np.asarray(src, np.float32) / 255
    s = ombrage(relief(w, h, graine))
    s = (s - np.median(s)) / (s.std() + 1e-9)
    ombre = np.clip(1 + np.minimum(s, 0) * .085, .55, 1)[..., None]
    lum = np.clip(np.maximum(s, 0) * .05, 0, .25)[..., None]
    grain = (np.random.default_rng(graine + 1).standard_normal((h, w, 1)) * .012).astype(np.float32)
    out = a * ombre
    out = out + (1 - out) * lum + grain
    out = np.clip(out, 0, 1)
    im = Image.fromarray((out * 255).astype(np.uint8))
    if largeur_sortie != w:
        im = im.resize((largeur_sortie, round(h * largeur_sortie / w)), Image.LANCZOS)
    im.save(os.path.join(SORTIE, nom + '.webp'), quality=80, method=6)
    print(nom, im.size)


if __name__ == '__main__':
    affiches = 'ondine ferraille gravier koen mule archipel sillage pollen format basalte'.split()
    for i, n in enumerate(affiches):
        froisser(n, 100 + i, 720)
    for i, n in enumerate(['exp-design', 'exp-dev', 'exp-strat']):
        froisser(n, 300 + i, 800)
    for i, n in enumerate(['news-1', 'news-2', 'news-3']):
        froisser(n, 500 + i, 1000)
