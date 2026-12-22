V2.debEssence = (d, x, z) => { const dans = (an) => { let c = false; for (let i = 0, j = an.length - 1; i < an.length; j = i++) { const [xi, zi] = an[i], [xj, zj] = an[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  for (const f of d.foret || []) { if (dans(f.anneaux[0]) && !f.anneaux.slice(1).some(dans)) return f; } return null; };
/* modèle d'arbre selon l'essence ; en hiver les feuillus sont bruns ou nus, le mélèze doré */
V2.debModele = (f, hsh, mois) => { const e = (f && f.e || '').toLowerCase(), t = (f && f.t || '').toLowerCase(), hiver = mois >= 11 || mois <= 3;
  const choix = e.includes('mélange') || /mélange|mixte/.test(t) ? (hsh < 0.5 ? 'pin' : 'chene') : '';
  const k = choix || (/sapin|épicéa|epicea|douglas|conif/.test(e) ? 'sapin' : /mélèze|meleze/.test(e) ? 'meleze' : /pin/.test(e) ? 'pin' : /sempervirent|chêne vert|chene vert|liège/.test(e) ? 'chenevert' : /hêtre|hetre/.test(e) ? 'hetre' : /châtaign|chataign/.test(e) ? 'chataignier' : /chêne|chene/.test(e) ? 'chene' : /lande/.test(t) ? 'lande' : 'feuillu');
  const C = { sapin: [0.36, 0.42, 0.17], pin: [0.30, 0.30, 0.22], meleze: hiver ? [0.10, 0.55, 0.42] : [0.25, 0.45, 0.30], chenevert: [0.24, 0.30, 0.20],
    chene: hiver ? [0.075, 0.30, 0.33] : [0.25, 0.42, 0.26], hetre: hiver ? [0.06, 0.34, 0.36] : [0.24, 0.45, 0.30], chataignier: hiver ? [0.07, 0.16, 0.34] : [0.22, 0.45, 0.28], feuillu: hiver ? [0.08, 0.13, 0.36] : [0.24, 0.42, 0.27], lande: [0.17, 0.38, 0.28] }[k];
  return { k, forme: { sapin: 'cone', meleze: 'cone', pin: 'parasol' }[k] || 'boule', h: C[0] + (hsh - 0.5) * 0.04, s: C[1], l: C[2] + (hsh - 0.5) * 0.06 }; };
/* arbres : sommets locaux de la hauteur de végétation ; buissons : taches de 0,8 à 3 m */
V2.debArbres = d => { const { nv, veg, r } = d, cell = 2 * r / nv, arbres = [], buissons = [], V = (x, y) => { const v = veg[y * nv + x]; return v > 0 && v < 70 ? v : 0; };
  for (let y = 3; y < nv - 3; y++) for (let x = 3; x < nv - 3; x++) { const v = V(x, y); if (v < 3) continue; let max = true;
    for (let dy = -2; dy <= 2 && max; dy++) for (let dx = -2; dx <= 2; dx++) { if (!dx && !dy) continue; if (V(x + dx, y + dy) > v) { max = false; break; } }
    if (max) arbres.push({ x: (x + 0.5) * cell - r, z: (y + 0.5) * cell - r, h: v, c: Math.max(1.4, Math.min(5.5, 0.9 + v * 0.17)) }); }
  for (let y = 1; y < nv - 1; y += 2) for (let x = 1; x < nv - 1; x += 2) { const v = V(x, y); if (v >= 0.8 && v < 3) buissons.push({ x: (x + 0.5) * cell - r + (Math.random() - 0.5) * cell, z: (y + 0.5) * cell - r + (Math.random() - 0.5) * cell, h: v }); }
  return { arbres, buissons }; };
/* la scène 3D (three.js, chargé seulement à l'ouverture) */
