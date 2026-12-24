"""Dessine assets/local3d-*/decor/gravure.webp : les gravures des carabines.
Rouge : relief (clair = métal lisse, sombre = creux). Vert : incrustation d'or.
Haut : bascules des express et de la Kipplauf (rinceaux, sanglier). Bas : carcasses bronzées (cerf).
Usage : python3 outils/carabines/gravure.py assets/local3d-19/decor/gravure.webp"""
import math, random, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ICI = Path(__file__).resolve().parents[2]
K, L, H = 2, 1024, 440            # suréchantillonnage, taille d'une des deux planches
E = L * K / .210                  # points par mètre
X0, Y0 = -.115, .024              # coin haut gauche des planches, en mètres
random.seed(12)
px = lambda x, y: ((x - X0) * E, (Y0 - y) * E)


def bete(nom, large, sens=1):
    """Animal en bas-relief : relief tiré de la photo, silhouette en or."""
    im = Image.open(ICI / 'images/animaux' / nom).convert('RGBA')
    if sens < 0: im = ImageOps.mirror(im)
    w = round(large * E); h = round(im.height * w / im.width); im = im.resize((w, h), Image.LANCZOS)
    a = im.getchannel('A'); g = im.convert('L')
    m = np.asarray(a) > 128; v = np.asarray(g).astype(float); lo, hi = np.percentile(v[m], [3, 97])
    v = np.clip((v - lo) / (hi - lo), 0, 1) ** 1.0 * 205 + 45
    return Image.fromarray(v.astype('uint8')), a


def rinceau(d, x, y, r, sens, a0):
    """Volute à feuilles : un trait qui s'enroule, des feuilles le long du dehors."""
    P = []; n = 70
    for i in range(n + 1):
        t = i / n; q = r * (.78 - .62 * t); a = a0 + sens * t * 1.45 * 2 * math.pi
        P.append((x + q * math.cos(a), y + q * math.sin(a), max(2.2, r * .13 * (1 - .5 * t))))
    feuilles = []
    for i in range(0, n - 14, 8):
        px_, py_, w = P[i]; qx, qy, _ = P[i + 1]; ang = math.atan2(qy - py_, qx - px_) - sens * .62; l = r * .66 * (1 - i / n * .55)
        feuilles.append([(px_ + l * s * math.cos(ang + sens * .75 * s), py_ + l * s * math.sin(ang + sens * .75 * s), max(1.4, l * .17 * math.sin(math.pi * min(1, .25 + s * .75)))) for s in [k / 9 for k in range(10)]])
    for marge, c in ((3.2, 25), (0, 232)):
        for F in feuilles:
            for a, b, w in F: d.ellipse([a - w - marge, b - w - marge, a + w + marge, b + w + marge], fill=c)
        for a, b, w in P: d.ellipse([a - w - marge, b - w - marge, a + w + marge, b + w + marge], fill=c)
    for F in feuilles: d.line([(a, b) for a, b, _ in F[1:-1]], fill=120, width=2)
    d.ellipse([x - r * .15, y - r * .15, x + r * .15, y + r * .15], fill=240, outline=25, width=3)


def planche_gravee():
    W, Hh = L * K, H * K; im = Image.new('L', (W, Hh), 105); d = ImageDraw.Draw(im); g = Image.new('L', (W, Hh), 0)
    for _ in range(26000):          # fond matoir
        x, y = random.random() * W, random.random() * Hh; d.ellipse([x - 2.2, y - 2.2, x + 2.2, y + 2.2], fill=random.choice((45, 60, 150)))
    cx, cy = px(-.006, -.0325); rx, ry = .0285 * E, .0172 * E; C = []
    for r in (92, 76, 62, 50, 40, 31, 24):
        for _ in range(5000):
            x, y = random.uniform(-r * .3, W + r * .3), random.uniform(-r * .3, Hh + r * .3)
            if ((x - cx) / (rx + r * 1.02)) ** 2 + ((y - cy) / (ry + r * 1.02)) ** 2 < 1: continue
            if all(math.hypot(x - a, y - b) > (r + q) * .86 for a, b, q in C): C.append((x, y, r))
    for i, (x, y, r) in enumerate(C): rinceau(d, x, y, r, 1 if i % 2 else -1, random.random() * 6.3)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=92, outline=25, width=6); d.ellipse([cx - rx + 12, cy - ry + 12, cx + rx - 12, cy + ry - 12], outline=200, width=3)
    for i in range(26):             # sol hachuré sous la bête
        y = cy + ry * (.60 + .012 * i); l = rx * .74 * math.sqrt(max(0, 1 - (.62 + .012 * i) ** 2)); x = cx + random.uniform(-l, l * .6); d.line([x, y, x + random.uniform(30, 90), y], fill=165, width=2)
    v, a = bete('sanglier.webp', .0405, -1); p = (round(cx - v.width / 2), round(cy - v.height / 2)); im.paste(v, p, a); g.paste(a, p)
    ImageDraw.Draw(g).ellipse([cx - rx + 3, cy - ry + 3, cx + rx - 3, cy + ry - 3], outline=255, width=6)
    return im, g


def planche_bronzee():
    W, Hh = L * K, H * K; im = Image.new('L', (W, Hh), 225); g = Image.new('L', (W, Hh), 0)
    cx, cy = px(-.002, -.021); v, a = bete('cerf.webp', .0300, 1); p = (round(cx - v.width / 2), round(cy - v.height / 2)); im.paste(v, p, a); g.paste(a, p)
    return im, g


R = Image.new('L', (L * K, 2 * H * K)); G = R.copy()
for i, f in enumerate((planche_gravee, planche_bronzee)):
    a, b = f(); R.paste(a, (0, i * H * K)); G.paste(b, (0, i * H * K))
R, G = (c.resize((L, 2 * H), Image.LANCZOS) for c in (R, G))
Image.merge('RGB', (R, G, Image.new('L', R.size))).save(sys.argv[1], quality=86, method=6)
