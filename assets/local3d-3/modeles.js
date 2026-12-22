// Les 40 personnages de la planche : visage, coiffure, tenue et couleurs de chacun.
import { rad } from './forme.js';

const PEAU = { clair: '#f6cdb0', rose: '#f3c0a0', beige: '#eab48c', mat: '#d79c70', brun: '#a86f49', fonce: '#7f4f33', ebene: '#643c27' };
const LEVRE = { clair: '#dd9384', rose: '#d98a78', beige: '#c97c66', mat: '#b86c56', brun: '#8f5242', fonce: '#6e3d32', ebene: '#5a3028' };
const POIL = { noir: ['#2a201d', '#171110', '#5c4a44'], brun: ['#4a2f1f', '#2d1b11', '#86593a'], chatain: ['#7c5030', '#54331c', '#b9824f'], clair: ['#a5713f', '#7a4e28', '#dda868'], blond: ['#dcb268', '#b08444', '#f8dfa0'], gris: ['#a3a19f', '#7a7877', '#d6d5d3'], blanc: ['#e4e2de', '#bdbab5', '#ffffff'], roux: ['#a54b22', '#743013', '#df8248'] };
const OLIVE = '#5d6d3f', SAPIN = '#375440', KAKI = '#857850', SABLE = '#b6a27a', BRUN = '#5f4833', CREME = '#d9cbb0', JEAN = '#4a6a8c', ORANGE = '#f6720f', ARDOISE = '#4c5a55', NOIR = '#2c2d30';
const camo = (a = '#75704c', b = '#474a2c', c = '#a3966b') => ({ c: [a, b, c], motif: 'camo', ech: 3.4 }), bois = () => ({ c: ['#7b6b4c', '#4a412b', '#a99a72'], motif: 'roseaux', ech: 2.6 });
const buffle = { c: ['#b3282a', '#2d1719'], motif: 'carreaux', ech: 8.5 }, brunCar = { c: ['#a9824f', '#3d2b1e', '#e0cda6'], motif: 'ecossais', ech: 10 }, grisCar = { c: ['#d5cdbb', '#4d463c', '#8f8674'], motif: 'ecossais', ech: 9 }, beigeCar = { c: ['#cdb894', '#6b4d33', '#efe2c6'], motif: 'ecossais', ech: 10 };
const uni = (c, lis) => ({ c: [c], lis }), toile = c => ({ c: [c, melange(c, '#1c130c', .3)], motif: 'toile', ech: 3 }), laine = c => ({ c: [c], motif: 'maille', ech: 6 }), poilu = c => ({ c: [c], motif: 'polaire', ech: 5 }), jean = c => ({ c: [c, melange(c, '#ffffff', .28)], motif: 'jean', ech: 5 });
export function melange(a, b, k) { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), p = h(a), q = h(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

const F = (o = {}) => ({ sexe: 'f', cils: 1, levres: 1.25, joues: .95, forme: 'fin', nez: 'petit', sourcil: { ep: .72, arc: 1.25 }, bouche: 'dents', ...o });
const H = (o = {}) => ({ sexe: 'h', forme: 'ovale', nez: 'droit', bouche: 'dents', sourcil: {}, coupe: 'court', ...o });
const casq = c => ({ coiffe: 'casquette', cCoiffe: c }), FLUO = casq(uni(ORANGE)), CAMO = casq(camo()), VIF = { gilet: 'fluo', cGilet: uni(ORANGE), radio: 1 };
const botte = c => ({ chaussure: 'botte', cBotte: uni(c, .28) }), brod = (c = '#a8743c') => ({ chaussure: 'brodequin', cBotte: toile(c) }), basse = (c = '#a06d38') => ({ chaussure: 'basse', cBotte: toile(c) }), cargo = c => ({ pantalon: 'cargo', cPant: typeof c === 'string' ? toile(c) : c }), enJean = (c = JEAN, r = 1) => ({ pantalon: 'jean', cPant: jean(c), revers: r });
const haut = (g, c, o = {}) => ({ haut: g, cHaut: typeof c === 'string' ? toile(c) : c, ...o }), VB = 'botte';

/** Numéro → description complète. */
export const MODELES = [null,
  H({ peau: 'beige', poil: 'noir', barbe: 'pleine', bouche: 'large', ...FLUO, ...haut('pull', laine(SAPIN)), ...VIF, ...cargo('#5a6048'), ...brod() }),
  H({ peau: 'beige', poil: 'brun', barbe: 'pleine', forme: 'carre', ...CAMO, ...haut('veste', bois(), { ouvert: 1 }), dessous: OLIVE, ...cargo(bois()), ...brod('#7a4e2e'), radio: 1 }),
  F({ peau: 'rose', poil: 'chatain', yeux: '#4b6f86', coupe: 'long', coiffe: 'chapka', cCoiffe: toile('#8a7355'), ...haut('parka', OLIVE), ...enJean(JEAN, 0), pantalon: 'slim', ...botte('#4f6149') }),
  H({ peau: 'rose', poil: 'brun', forme: 'rond', bouche: 'sourire', ...FLUO, casque: '#5b7050', ...haut('chemise', buffle), ...VIF, ...enJean(), ...brod() }),
  F({ forme: 'ovale', pose: 'hanche', peau: 'beige', poil: 'brun', coupe: 'boucle', coiffe: 'bob', cCoiffe: camo(), ...haut('polaire', poilu(CREME)), ...cargo(OLIVE), revers: 1, ...brod('#7f5636') }),
  H({ pose: 'poches', peau: 'rose', poil: 'chatain', bouche: 'sourire', yeux: '#5b7a5a', ...casq(toile(KAKI)), ...haut('veste', camo(), { ouvert: 1 }), dessous: OLIVE, jumelles: 1, ...cargo(KAKI), ...botte('#4b5a48') }),
  H({ pose: 'croises', peau: 'beige', poil: 'noir', coupe: 'meche', forme: 'fin', casque: '#5b7050', ...haut('chemise', grisCar), ...cargo(SABLE), ...basse('#6b442c') }),
  H({ pose: 'hanche', yeux: '#5b7a5a', peau: 'rose', poil: 'chatain', lunettes: 'rectangle', ...FLUO, casque: '#5b7050', ...haut('chemise', buffle, { ouvert: 1 }), dessous: '#f1efe9', ...cargo(SABLE), ...botte('#56683f') }),
  F({ yeux: '#5b7a5a', taches: 1, peau: 'clair', poil: 'roux', coupe: 'queue', bouche: 'large', ...FLUO, ...haut('pull', laine(BRUN)), ...VIF, radio: 0, ...cargo(OLIVE), ...botte('#4b5a48') }),
  H({ peau: 'beige', poil: 'brun', barbe: 'courte', ...CAMO, ...haut('veste', bois(), { ouvert: 1 }), dessous: KAKI, trompe: 1, ...cargo(bois()), ...basse('#5f3f2a') }),
  F({ forme: 'coeur', pose: 'hanche', peau: 'rose', poil: 'clair', coupe: 'long', yeux: '#5b7a5a', coiffe: 'bonnet', cCoiffe: uni(ORANGE), ...haut('parka', SAPIN), ...enJean(), ...brod('#74492d') }),
  H({ nez: 'droit', pose: 'poches', peau: 'rose', poil: 'clair', coupe: 'epis', yeux: '#4b7f9e', bouche: 'sourire', ...haut('chemise', buffle), dessous: '#f1efe9', ...enJean(), ...basse() }),
  F({ forme: 'ovale', pose: 'hanche', peau: 'brun', poil: 'noir', coupe: 'chignon', ...haut('polaire', poilu(CREME)), ...cargo('#6b5a3c'), revers: 1, ...brod('#74492d') }),
  H({ pose: 'hanche', peau: 'beige', poil: 'brun', lunettes: 'rectangle', ...casq(toile('#56704c')), ...haut('chemise', brunCar, { ouvert: 1 }), dessous: '#a7a9a6', ...cargo('#8a7148'), ...botte('#56683f') }),
  F({ forme: 'rond', pose: 'poches', peau: 'clair', poil: 'blanc', coupe: 'carre', age: 1, yeux: '#6f8fa3', coiffe: 'bob', cCoiffe: toile(SABLE), ...haut('cire', '#80623d'), ...cargo(SAPIN), revers: 1, ...brod() }),
  H({ peau: 'ebene', poil: 'noir', barbe: 'courte', nez: 'large', coiffe: 'gavroche', cCoiffe: { c: ['#6b6256', '#4a433a'], motif: 'toile', ech: 5 }, ...haut('cire', '#5a4128', { ouvert: 1 }), dessous: '#b9b7a4', ...cargo('#66683f'), ...botte('#5c6750') }),
  H({ pose: 'croises', yeux: '#4b7f9e', peau: 'rose', poil: 'roux', barbe: 'pleine', forme: 'carre', nez: 'droit', ...FLUO, ...haut('chemise', buffle), gilet: 'poches', cGilet: toile(ARDOISE), ...cargo(SABLE), ...basse() }),
  H({ pose: 'dos', peau: 'rose', poil: 'chatain', barbe: 'troisjours', forme: 'long', bouche: 'coin', coiffe: 'bob', cCoiffe: camo(), ...haut('veste', camo(), { capuche: 0 }), ...cargo(camo()), ...basse('#5f3f2a') }),
  F({ forme: 'coeur', peau: 'clair', poil: 'blond', coupe: 'nattes', yeux: '#4b7f9e', taches: 1, coiffe: 'bonnet', cCoiffe: uni(ORANGE), ...haut('parka', OLIVE), ...enJean(), ...brod('#a8743c') }),
  H({ nez: 'long', pose: 'hanches', peau: 'beige', poil: 'brun', coupe: 'epis', forme: 'carre', lunettes: 'rectangle', bouche: 'sourire', ...haut('doudoune', uni(SAPIN, .12)), ceinture: 1, ...cargo(SABLE), ...basse('#7a4e2e') }),
  F({ forme: 'ovale', nez: 'fin', pose: 'hanche', peau: 'mat', poil: 'brun', coupe: 'ondule', bouche: 'dents', ...haut('veste', camo(), { capuche: 0 }), ...cargo(OLIVE), revers: 1, ...brod('#74492d') }),
  H({ peau: 'brun', poil: 'noir', barbe: 'bouc', bouche: 'large', ...CAMO, ...haut('pull', laine(OLIVE)), ...VIF, ...cargo('#5a6048'), ...basse('#5f3f2a') }),
  H({ nez: 'long', peau: 'clair', poil: 'blanc', barbe: 'pleine', age: 1, lunettes: 'rondes', coupe: 'degarni', yeux: '#6f8fa3', coiffe: 'chapeau', cCoiffe: toile(KAKI), ...haut('chemise', beigeCar), gilet: 'poches', cGilet: toile(OLIVE), ceinture: 1, sac: 1, ...cargo(OLIVE), revers: 1, ...brod() }),
  F({ forme: 'rond', nez: 'rond', pose: 'hanche', taches: 1, yeux: '#5b7a5a', peau: 'clair', poil: 'roux', coupe: 'boucle', lunettes: 'rondes', monture: '#6b4326', ...haut('tshirt', uni(CREME)), salopette: 1, ...enJean(), ...botte('#5a743d') }),
  H({ nez: 'rond', peau: 'rose', poil: 'brun', forme: 'rond', bouche: 'coin', ...CAMO, ...haut('pull', laine('#2f4f5c')), ...VIF, ...cargo('#6b5a3c'), ...basse() }),
  F({ forme: 'ovale', peau: 'clair', poil: 'blond', coupe: 'long', yeux: '#5b7a5a', ...CAMO, ...haut('veste', bois(), { capuche: 0 }), jumelles: 1, ...cargo(bois()), ...basse('#5f4a36') }),
  H({ peau: 'rose', poil: 'gris', barbe: 'courte', age: 1, lunettes: 'rectangle', ventre: .7, forme: 'rond', nez: 'rond', ...casq(toile('#7a6844')), ...haut('parka', SAPIN), ...cargo('#5d6440'), ...botte('#56683f') }),
  H({ nez: 'long', pose: 'hanches', peau: 'beige', poil: 'brun', coupe: 'raie', ...haut('polaire', poilu(OLIVE), { empiecement: 1, cHaut2: poilu('#4a4640'), logo: 0 }), ceinture: 1, ...cargo(SABLE), ...basse('#6b442c') }),
  F({ forme: 'coeur', nez: 'rond', peau: 'fonce', poil: 'noir', coupe: 'afro', ...haut('polaire', poilu(CREME)), ...cargo(OLIVE), revers: 1, ...brod('#74492d') }),
  H({ nez: 'large', peau: 'beige', poil: 'chatain', bouche: 'large', ...CAMO, casque: '#6a7446', ...haut('chemise', brunCar, { ouvert: 1 }), dessous: '#c2a98a', ...cargo('#7a5a38'), ...botte('#55594c') }),
  F({ forme: 'ovale', nez: 'long', pose: 'hanche', peau: 'rose', poil: 'gris', coupe: 'carre', age: 1, lunettes: 'rondes', bouche: 'sourire', coiffe: 'bonnet', cCoiffe: uni('#2f5a45'), ...haut('chemise', buffle), ...cargo(SAPIN), revers: 1, ...brod() }),
  H({ nez: 'long', yeux: '#4b6f86', peau: 'rose', poil: 'clair', coiffe: 'gavroche', cCoiffe: { c: ['#6e6450', '#453d30'], motif: 'toile', ech: 5 }, ...haut('cire', '#67492c', { ouvert: 1 }), dessous: '#c6c5b6', ...cargo(OLIVE), ...botte('#4e6b3a') }),
  H({ peau: 'beige', poil: 'brun', barbe: 'courte', bouche: 'large', ...FLUO, ...haut('chemise', buffle), ...VIF, ...cargo(ARDOISE), ...basse() }),
  H({ pose: 'hanche', peau: 'mat', poil: 'gris', barbe: 'courte', age: 1, forme: 'rond', ventre: .8, bouche: 'sourire', ...CAMO, casque: '#e8622a', ...haut('polaire', poilu('#7b5a3a'), { logo: 0 }), ...cargo('#7d7a4f'), ...botte('#5c6750') }),
  F({ forme: 'ovale', nez: 'fin', peau: 'beige', poil: 'noir', coupe: 'carre', coiffe: 'bonnet', cCoiffe: uni('#6d4c3a'), ...haut('parka', OLIVE), ...enJean(JEAN, 0), pantalon: 'slim', ...botte('#5a625c') }),
  H({ nez: 'rond', pose: 'hanches', peau: 'clair', poil: 'blanc', barbe: 'longue', coupe: 'degarni', age: 1, lunettes: 'rectangle', monture: '#5a3d28', ventre: .5, bouche: 'dents', coiffe: 'chapeau', cCoiffe: toile('#9a8a62'), ...haut('chemise', beigeCar), gilet: 'matelasse', cGilet: uni('#40554c', .10), ceinture: 1, ...cargo(SABLE), ...basse('#6b5138') }),
  F({ forme: 'coeur', pose: 'hanche', peau: 'clair', poil: 'blond', coupe: 'ondule', yeux: '#4b7f9e', ...FLUO, ...haut('polaire', poilu(BRUN), { logo: 0 }), ...cargo('#8a7148'), revers: 1, ...brod('#74492d') }),
  H({ peau: 'rose', poil: 'brun', forme: 'carre', lunettes: 'rectangle', bouche: 'large', ...CAMO, ...haut('cire', bois(), { ouvert: 1, cHaut2: toile('#4f3a28') }), dessous: '#b9b2a6', ...cargo('#6b6a42'), ...botte('#5a625c') }),
  F({ forme: 'ovale', pose: 'hanches', peau: 'rose', poil: 'brun', coupe: 'queue', ...FLUO, casque: '#5b7050', ...haut('veste', bois(), { capuche: 0 }), gilet: 'poches', cGilet: toile('#6b7a4c'), ceinture: 1, ...cargo('#8b8258'), revers: 1, ...brod() }),
  F({ forme: 'rond', pose: 'poches', peau: 'rose', poil: 'gris', coupe: 'carre', age: 1, yeux: '#6f8fa3', ...casq(toile('#4e6a4a')), ...haut('tshirt', uni('#c3c0b6'), { manchesLongues: 1 }), salopette: 1, ...enJean('#56799c'), ...brod('#a8743c') }),
];

/** Matières de chaque zone pour un modèle. */
export function matieres(v) {
  const p = PEAU[v.peau], P = POIL[v.poil], h = v.cHaut, g = v.cGilet || uni(ORANGE), c = v.cCoiffe || uni(ORANGE), foncer = (x, k = .28) => ({ ...x, c: x.c.map(a => melange(a, '#1a120c', k)) }), po = (l, q = P) => ({ c: q, genre: 'poil', lis: l }), sourcil = v.poil === 'blanc' || v.poil === 'gris' ? P.map(a => melange(a, '#4a4442', .35)) : v.poil === 'blond' ? POIL.clair : P;
  const h2 = v.cHaut2 || { tshirt: h, pull: foncer(h, .18), chemise: foncer(h, .25), polaire: foncer(h, .35), veste: uni('#4a3d2a'), parka: foncer(h, .4), doudoune: foncer(h, .25), cire: toile('#4a3222') }[v.haut];
  return {
    peau: { c: [p], genre: 'peau' }, levre: { c: [LEVRE[v.peau]], genre: 'peau' }, oeil: { c: ['#fbf9f6', v.yeux || '#5a3a24'], genre: 'oeil' }, cil: { c: [v.poil === 'blond' || v.poil === 'blanc' ? '#4a3326' : '#1d1412'] }, sourcil: po(.25, sourcil), cheveux: po(.8), barbe: po(.45), bouche: { c: ['#ffffff'], genre: 'bouche', lis: v.bouche === 'rire' ? 2 : 0 },
    coiffe: c, coiffe2: foncer(c, v.coiffe === 'bonnet' ? .10 : .14), coiffe3: uni(v.coiffe === 'bob' ? melange(c.c[0], '#1a120c', .35) : '#4b3526'), fourrure: { c: ['#d8c4a4', '#a18b6c'], genre: 'fourrure' }, elast: uni('#b5342c'),
    haut: h, haut2: h2, dessous: uni(v.dessous || '#a9ab95'), gilet: g, bord: uni(v.gilet === 'fluo' ? '#4a3626' : '#2f342c'), bande: { c: ['#dfe4e6'], genre: 'reflet' },
    pantalon: v.cPant, ceinture: toile('#5b3f28'), revers: { ...v.cPant, c: v.cPant.c.map(a => melange(a, '#ffffff', v.cPant.motif === 'jean' ? .42 : .12)) }, cuir: { c: ['#7d5a38', '#573b22'], motif: 'toile', ech: 3, lis: .12 },
    chaussure: { ...v.cBotte, genre: v.chaussure === VB ? 'brillant' : 'tissu' }, semelle: uni(v.chaussure === VB ? '#3a3c34' : '#3b2a1f', .06), lacet: v.chaussure === VB ? foncer(v.cBotte, .22) : uni(melange(v.cBotte.c[0], '#1a120c', .55)),
    monture: { c: [v.monture || '#1f1f22'], genre: 'brillant', lis: .45 }, verre: { c: ['#101418', '#4a5a66'], genre: 'verre' }, casque: { c: [v.casque || '#5b7050'], genre: 'brillant', lis: .35 }, mousse: uni(NOIR, .12), metal: { c: ['#c9b48a'], genre: 'metal' }, noir: { c: ['#26282b'], genre: 'brillant', lis: .25 }, bouton: { c: ['#4b3726'], genre: 'brillant', lis: .3 }, cou: uni(ORANGE), sac: toile('#74704a'), sac2: toile('#5a4a30'), ecran: { c: ['#9fc3a0'], genre: 'brillant', lis: .4 },
  };
}
export const reglagesVisage = v => ({ fard: [v.sexe === 'f' ? .55 : .38, v.barbe === 'troisjours' ? .8 : v.barbe && v.barbe !== 'aucune' ? .35 : 0, v.taches ? .8 : 0, 0], poil: POIL[v.poil][0] });
