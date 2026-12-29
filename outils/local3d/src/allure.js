// Allures des bêtes à quatre pattes, communes aux animaux sauvages et aux chiens. L'animal avance vers -x.
// Au pas : arrière gauche, avant gauche, arrière droit, avant droit. Au trot : les pattes en diagonale ensemble. Au bond : les avants, puis les arrières ensemble.
// Une patte = trois morceaux. Pendant l'appui, le bout du pied ne bouge pas du sol et toute la patte bascule autour de lui ; en l'air, elle se plie, le pied à la traîne, puis se rouvre avant de se poser.
const { sin, cos, min, max, PI, atan } = Math, doux = v => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); };
/** retard de chaque patte (avant gauche, avant droite, arrière gauche, arrière droite), en part de cycle */
const PAS = [.78, .28, 0, .5], TROT = [.5, 0, 0, .5], BOND = [.54, .64, .02, -.02];
/**
 * O : articulations au repos ; pattes : [{ h : épaule ou hanche, c : cheville }] ; bouts : bout de chaque pied, au repos.
 * o : { lent, trot : vitesses (m/s, à l'échelle de l'animal) ; bond ; leve : hauteur du pied, en part de la patte ; plie : flexion du pied en l'air ; plat : pied posé à plat }
 */
export class Allure {
  constructor(pattes, bouts, o) {
    this.o = o; this.f = Math.random(); this.L = pattes.map((q, i) => { const b = bouts[i], H = max(.01, q.h[1] - b[1]); return { h: q.h, b, av: i < 2, H, r: [b[0] - q.c[0], b[1] - q.c[1]], dx: (q.h[0] - b[0]) * (i < 2 ? .55 : .25), x: 0, y: 0, a: 0, sol: true }; });
    this.H = (this.L[0].H + this.L[2].H) / 2; this.m = this.tr = this.bo = 0; this.dy = this.tan = this.rou = this.lac = this.hoche = this.saut = 0; this.cycle = 1;
  }
  /** Avance de dt à la vitesse u. Donne, pour chaque patte, la cheville (x, y) et la bascule du pied (a) ; pour le corps : dy, tan (tangage), rou (roulis), lac (lacet), hoche (tête). */
  avancer(dt, u) {
    const o = this.o, H = this.H, m = this.m = doux((u - .02 * H) / (o.lent * .35)), bo = this.bo = o.bond != null ? doux((u / o.bond - .8) / .4) : 0, tr = this.tr = doux((u - o.lent * 1.15) / max(.01, o.trot - o.lent * 1.15)) * (1 - bo);
    const appui = .64 - .17 * tr - .30 * bo, A = H * min(1.04, .48 + .44 * min(1.3, u / o.lent)) * (1 + .12 * bo), S = A / appui; this.cycle = S / max(.001, u); const f = this.f = (this.f + u * dt / S) % 1;
    const n2 = f * 4 * PI, n1 = f * 2 * PI;
    for (let i = 0; i < 4; i++) { const L = this.L[i]; let ph = PAS[i]; { let d = TROT[i] - ph; d -= Math.round(d); ph += d * tr; let e = BOND[i] - ph; e -= Math.round(e); ph += e * bo; }
      const c = (f - ph + 2) % 1, K = L.H; let ox, h = 0, a;
      const bascule = x => { const p = atan(x / K); return o.plat && !L.av ? (p > 0 ? p * 1.9 : p * .25) : p * (L.av ? .95 : p > 0 ? 1.45 : 1.0); };
      if (c < appui) { ox = -A / 2 + A * c / appui; a = bascule(ox); L.sol = true; }
      else { const w = (c - appui) / (1 - appui), e = doux(w * .96 + .04 * w * w), t = sin(PI * Math.pow(w, .82)); ox = A / 2 - A * e; h = K * o.leve * (1 + .5 * tr + .9 * bo) * t; a = bascule(ox) + o.plie * (L.av ? 1 : .55) * (1 + .3 * tr) * sin(PI * Math.pow(w, .68)); if (w > .72) a -= .10 * sin(PI * (w - .72) / .28); L.sol = false; }
      ox *= m; h *= m; a *= m; const bx = L.b[0] + L.dx * m + ox, by = L.b[1] + h, ca = cos(a), sa = sin(a); L.bx = bx; L.by = by; L.a = a; L.x = bx - (L.r[0] * ca - L.r[1] * sa); L.y = by - (L.r[0] * sa + L.r[1] * ca); }
    /* le corps : il monte quand une patte passe à la verticale ; les épaules et le bassin à contretemps ; il penche du côté qui porte */
    const g = m * (1 - bo), mi = appui / 2, cr = cos(n2 - 4 * PI * mi), ep = cos(n2 - 4 * PI * (PAS[0] + (tr > .5 ? -.28 : 0) + mi)); this.dy = H * (-.022 * m + (.011 * (cr + ep) / 2 * (1 + tr)) * g); this.tan = (cr - ep) * .012 * g * (1 - tr); this.rou = -.035 * sin(n1 - 2 * PI * mi + PI / 2) * g * (1 - .5 * tr); this.lac = .05 * cos(n1) * g * (1 - .4 * tr); this.hoche = (ep * -.030 + .010 * sin(n2)) * g;
    /* bond : la croupe se ramasse puis se détend */
    { const w = (f - .30) / .26; this.vol = bo * m * (w > 0 && w < 1 ? sin(PI * w) ** 2 : 0); } this.cambre = bo * m * sin(n1 - 2 * PI * .16); this.saut = this.vol * H * .26; if (this.saut) for (const L of this.L) if (!L.sol) { L.y += this.saut * .8; L.by += this.saut * .8; }
    return this;
  }
}
