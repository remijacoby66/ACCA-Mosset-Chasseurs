"""Dessine assets/local3d-*/decor/gravure.webp : les rinceaux gravés sur les bascules des express et de la Kipplauf.
Clair = métal lisse, sombre = creux.
Usage : python3 outils/carabines/gravure.py assets/local3d-20/decor/gravure.webp"""
import math, random, sys
from PIL import Image, ImageDraw

K, L, H = 2, 1024, 440            # suréchantillonnage, taille de la planche
random.seed(12)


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


def planche():
    W, Hh = L * K, H * K; im = Image.new('L', (W, Hh), 105); d = ImageDraw.Draw(im); C = []
    for _ in range(26000):          # fond matoir
        x, y = random.random() * W, random.random() * Hh; d.ellipse([x - 2.2, y - 2.2, x + 2.2, y + 2.2], fill=random.choice((60, 75, 150)))
    for r in (58, 48, 40, 32, 25, 19):
        for _ in range(6000):
            x, y = random.uniform(-r * .3, W + r * .3), random.uniform(-r * .3, Hh + r * .3)
            if all(math.hypot(x - a, y - b) > (r + q) * .86 for a, b, q in C): C.append((x, y, r))
    for i, (x, y, r) in enumerate(C): rinceau(d, x, y, r, 1 if i % 2 else -1, random.random() * 6.3)
    return im


planche().resize((L, H), Image.LANCZOS).convert('RGB').save(sys.argv[1], quality=55, method=6)
