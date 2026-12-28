/* ===== v563 : SON PORTRAIT DANS LE STYLE DES PERSONNAGES =====
   « Créer depuis ma photo » : la photo du visage part au serveur (/ia-image, mode « dessin »), qui dessine le chasseur en pied, à son visage, avec la tenue du personnage choisi. Le serveur ne garde pas la photo.
   Le dessin remplace partout l'image du personnage (listes, carte, fiche). Au local en 3D, c'est le personnage de la collection qui marche.
   Rangement : profils/<clé>/pd = date du dessin (léger, lu par tous) ; profilsPhotos/<clé>~d = le dessin, une seule image : en haut les couleurs, en bas la découpe en noir et blanc. */
V2.DS_L = 416; V2.DS_H = 608;
V2._dst = (l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
V2._dsImage = u => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('image illisible')); i.src = u; });
/* Le fond est d'une seule couleur, vive : on l'enlève, et on ôte son reflet sur les bords. Rend [couleurs, découpe]. */
V2.dsDecoupe = d => { const { data: p, width: L, height: H } = d, n = L * H, bord = []; for (let x = 0; x < L; x += 3) bord.push(x, x + L * 2); for (let y = 0; y < H * .6; y += 3) bord.push(y * L + 1, y * L + L - 2);
  const med = k => { const v = bord.map(i => p[i * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; }, F = [med(0), med(1), med(2)], cb = (r, g, b) => -.169 * r - .331 * g + .5 * b, cr = (r, g, b) => .5 * r - .419 * g - .081 * b, fb = cb(...F), fr = cr(...F), q = fb * fb + fr * fr; if (q < 2500) throw new Error('fond');
  const A = new Float32Array(n); for (let i = 0; i < n; i++) { const r = p[i * 4], g = p[i * 4 + 1], b = p[i * 4 + 2], u = cb(r, g, b), w = cr(r, g, b), k = (u * fb + w * fr) / q, e = Math.abs(u * fr - w * fb) / q, lum = Math.max(.35, Math.min(1, (r + b) / (F[0] + F[2] + 1))); let a = 1 - Math.max(0, k - e * 1.4) / lum; a = (a - .22) / .56; A[i] = a < 0 ? 0 : a > 1 ? 1 : a; }
  /* seul le plus grand morceau compte */
  const vu = new Int32Array(n), pile = new Int32Array(n); let no = 0, mieux = 0, max = 0; for (let s0 = 0; s0 < n; s0++) { if (vu[s0] || A[s0] < .5) continue; no++; let h = 0, t = 0; pile[h++] = s0; vu[s0] = no; while (h) { const i = pile[--h]; t++; const x = i % L; for (const j of [x ? i - 1 : -1, x < L - 1 ? i + 1 : -1, i - L, i + L]) if (j >= 0 && j < n && !vu[j] && A[j] >= .5) { vu[j] = no; pile[h++] = j; } } if (t > max) { max = t; mieux = no; } }
  if (max < n * .08 || max > n * .7) throw new Error('fond'); for (let i = 0; i < n; i++) if (A[i] >= .5 && vu[i] !== mieux) A[i] = 0;
  for (let i = 0; i < n; i++) { const a = A[i], o = i * 4; if (a > .02 && a < 1) for (let k = 0; k < 3; k++) p[o + k] = Math.max(0, Math.min(255, (p[o + k] - (1 - a) * F[k]) / a)); if (a > .02) { const m = Math.max(p[o + 1], Math.min(p[o], p[o + 2])) - p[o + 1]; if (m > 0 && a < 1) { p[o] -= m * .8; p[o + 2] -= m * .8; } } }
  /* les couleurs débordent un peu sous la découpe, pour des bords propres après compression */
  for (let t = 0; t < 6; t++) { const B = Float32Array.from(A); for (let i = 0; i < n; i++) { if (B[i] > .02) continue; const x = i % L; for (const j of [x ? i - 1 : -1, x < L - 1 ? i + 1 : -1, i - L, i + L]) if (j >= 0 && j < n && B[j] > .02) { p[i * 4] = p[j * 4]; p[i * 4 + 1] = p[j * 4 + 1]; p[i * 4 + 2] = p[j * 4 + 2]; A[i] = .021; break; } } }
  return [d, A.map(a => a < .03 ? 0 : a)]; };
/* image du serveur → la planche à ranger (environ 45 Ko) */
V2.dsPlanche = async u => { const i = await V2._dsImage(u), L = V2.DS_L, H = V2.DS_H, [c, x] = V2._dst(L, H * 2); x.imageSmoothingQuality = 'high'; const k = Math.min(i.width / L, i.height / H), w = L * k, h = H * k; x.drawImage(i, (i.width - w) / 2, (i.height - h) / 2, w, h, 0, 0, L, H);
  const [d, A] = V2.dsDecoupe(x.getImageData(0, 0, L, H)), m = new ImageData(L, H); for (let j = 0; j < A.length; j++) { const v = Math.round(A[j] * 255); m.data[j * 4] = m.data[j * 4 + 1] = m.data[j * 4 + 2] = v; m.data[j * 4 + 3] = 255; if (!v) { d.data[j * 4] = d.data[j * 4 + 1] = d.data[j * 4 + 2] = 128; } d.data[j * 4 + 3] = 255; }
  x.putImageData(d, 0, 0); x.putImageData(m, 0, H); for (const q of [.84, .74, .62]) { const r = c.toDataURL('image/jpeg', q); if (r.length < 9e4) return r; } throw new Error('dessin trop lourd'); };
/* la planche → { portraits, figurines } : la tête, et le chasseur en pied, sur fond transparent */
V2.dsLire = async u => { const i = await V2._dsImage(u), L = i.width, H = i.height >> 1, [c, x] = V2._dst(L, H * 2); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, L, H), m = x.getImageData(0, H, L, H), la = new Int32Array(H), T = [L, 0], X = [L, 0];
  for (let y = 0; y < H; y++) for (let k = 0; k < L; k++) { const a = Math.max(0, Math.min(255, (m.data[(y * L + k) * 4] - 12) * 1.08)); d.data[(y * L + k) * 4 + 3] = a; if (a > 127) { la[y]++; if (k < X[0]) X[0] = k; if (k > X[1]) X[1] = k; } }
  let y0 = 0, y1 = H - 1; while (y0 < H && la[y0] < 3) y0++; while (y1 > y0 && la[y1] < 3) y1--; const h = y1 - y0; if (h < H * .4) throw new Error('dessin illisible'); let cou = y0 + (h * .2 | 0); for (let y = cou; y < y0 + h * .42; y++) if (la[y] < la[cou]) cou = y;
  for (let y = y0; y < y0 + h * .3; y++) for (let k = 0; k < L; k++) if (d.data[(y * L + k) * 4 + 3] > 127) { if (k < T[0]) T[0] = k; if (k > T[1]) T[1] = k; }
  const [s0, sx] = V2._dst(L, H); sx.putImageData(d, 0, 0); const coupe = async (gx, gy, cote, t) => { const [o, ox] = V2._dst(t, t); ox.imageSmoothingQuality = 'high'; ox.drawImage(s0, gx, gy, cote, cote, 0, 0, t, t); return new Promise((ok, ko) => o.toBlob(b => b ? ok(b) : ko(new Error('image')), 'image/webp', .86)); };
  const t = Math.max((cou - y0) * 1.13, (T[1] - T[0]) * 1.02); return { portraits: await coupe((T[0] + T[1] - t) / 2, y0 - t * .03, t, 256), figurines: await coupe((X[0] + X[1]) / 2 - h * .53, y0 - h * .035, h * 1.06, 400) }; };

/* ---------- affichage : chaque téléphone lit le dessin une seule fois, puis le garde ---------- */
/* un personnage à qui on a seulement donné une carabine garde sa tête */
V2.dsArme = p => /^\d{1,2}(-[wuv]\d{1,2})*$/.test(String(p));
V2.dsCle = id => { const i = V2.pfInfo(id), k = V2.pfCle(id); return Number(i.pd) > 0 && V2.persoOk(i.av) && (!i.pv || V2.dsArme(i.pv)) ? k + '~' + Number(i.pd) : ''; };
V2._dsF = new Set(); V2._dsKo = {};
V2.dsPrendre = async () => { if (V2._dsZ) return; V2._dsZ = 1; try { const c = window.caches ? await caches.open(V2.PERSO_CACHE_DS).catch(() => null) : null;
  for (const q of [...V2._dsF]) { try { const adr = d => V2.persoAdr(encodeURIComponent(q), d), [a, b] = c ? await Promise.all(['portraits', 'figurines'].map(d => c.match(adr(d)))) : []; let P, F; if (a && b) { P = await a.blob(); F = await b.blob(); }
      else { if (typeof fbRef === 'undefined' || !fbRef) break; const u = (await fbRef.child('profilsPhotos').child(q.slice(0, q.lastIndexOf('~')) + '~d').once('value')).val(); if (typeof u !== 'string' || !/^data:image\/jpeg;base64,/.test(u) || u.length > 12e4) throw new Error('dessin absent'); const r = await V2.dsLire(u); P = r.portraits; F = r.figurines;
        if (c) { const vieux = q.slice(0, q.lastIndexOf('~') + 1); for (const x of await c.keys()) if (decodeURIComponent(decodeURIComponent(x.url)).includes('/' + vieux)) await c.delete(x); await c.put(adr('portraits'), new Response(P)); await c.put(adr('figurines'), new Response(F)); } }
      V2.persoPose(q, P, F); } catch (e) { V2._dsKo[q] = (V2._dsKo[q] || 0) + 1; console.warn('dessin', e); } V2._dsF.delete(q); } } catch (e) {} V2._dsZ = 0; if (V2._dsF.size) { clearTimeout(V2._dsT); V2._dsT = setTimeout(V2.dsPrendre, 15000); } };
V2.PERSO_CACHE_DS = 'acca-dessins-1';
(() => { const v0 = V2.persoVue; V2.persoVue = (id, d) => { const q = V2.dsCle(id); if (!q) { const p = d === 'portraits' ? V2.pfInfo(id).pv : ''; return p && V2.dsArme(p) && V2.persoN(id) ? V2.persoUrl(V2.persoN(id), d) : v0(id, d); } const i = V2._pfb[q]; if (i) return i[d]; if ((V2._dsKo[q] || 0) < 3 && !V2._dsF.has(q)) { V2._dsF.add(q); clearTimeout(V2._dsT); V2._dsT = setTimeout(V2.dsPrendre, 500); } return v0(id, d); };
  const g0 = V2.persoGeste; V2.persoGeste = (id, g) => (V2.dsCle(id) ? '' : g0(id, g));
  const p0 = V2.persoPrendre; V2.persoPrendre = async (n, dessin) => { if (!dessin) { const me = V2.moi(), i = me ? V2.pfInfo(me.id) : {}; if (i.pd && V2.persoOk(i.av) !== parseInt(n, 10)) await V2.dsOter(true); return p0(n); }
    const me = V2.moi(); if (!me) return; const k = V2.pfCle(me.id), t = Date.now(); await fbRef.child('profilsPhotos').child(k + '~d').set(dessin); V2.persoFermer(); V2._persoM = null; const r = await V2.dsLire(dessin); V2.persoPose(k + '~' + t, r.portraits, r.figurines); await V2.pfMaj({ av: parseInt(n, 10), pv: V2.dsArme(n) && String(n).includes('-') ? String(n) : '', pd: t }); V2._persoM = null; try { renderAll(); } catch (e) {} try { syncMapLayers(); } catch (e) {} V2.toast && V2.toast('✓ Ton portrait est enregistré'); };
  const m0 = V2.membreEffacer; if (m0) V2.membreEffacer = (hid, sil) => { const r = m0(hid, sil); if (r) try { fbRef.child('profilsPhotos').child(V2.pfCle(hid) + '~d').remove(); } catch (e) {} return r; }; })();

/* on revient à l'image du chasseur choisi ; la carabine seule changée garde le portrait */
V2.dsOter = async muet => { const me = V2.moi(); if (!me) return; const k = V2.pfCle(me.id); if (muet) { V2.PF[k] = { ...V2.pfInfo(me.id), pd: '' }; } else { V2.persoFermer(); await V2.pfMaj({ pd: '' }); try { renderAll(); } catch (e) {} } try { await fbRef.child('profilsPhotos').child(k + '~d').remove(); } catch (e) {} };

/* ---------- demande au serveur ---------- */
V2.persoSrv = async () => { const m = V2.mes(); if (V2._persoSrv || !m || !m.s) return !!V2._persoSrv; try { const r = await Promise.race([V2.wcall('/ia-image', { s: m.s, mode: 'perso-ok' }), new Promise(ok => setTimeout(() => ok(null), 5000))]); V2._persoSrv = !!(r && r.ok && r.dessin); } catch (e) {} return !!V2._persoSrv; };
V2.persoSelfie = () => { const m = V2.mes(); return { pret: !!V2._persoSrv, connecte: !!(m && m.s),
  note: 'La photo de ton visage est envoyée à Flair IA, sur le serveur de l’appli, seulement pour faire ce dessin. Elle n’est gardée nulle part. L’équipe verra le dessin, pas la photo.',
  /* photo, tenue : deux images JPEG de 512 points ; o : { sexe, coiffe } */
  demander: async (photo, tenue, o) => { const s0 = V2.mes(); if (!s0 || !s0.s) throw new Error('Connecte-toi avec ton adresse mail et ton code pour faire ce dessin.'); const r = await Promise.race([V2.wcall('/ia-image', { s: s0.s, mode: 'dessin', image: photo, tenue, sexe: o.sexe, coiffe: o.coiffe ? 1 : 0 }), new Promise((_, ko) => setTimeout(() => ko(new Error('Flair IA est trop lent. Réessaie dans un moment.')), 90000))]); if (!r || !r.ok || !r.image) throw new Error((r && r.error) || 'Le serveur ne répond pas. Réessaie avec du réseau.'); const p = await V2.dsPlanche(r.image), v = await V2.dsLire(p); return { planche: p, portrait: URL.createObjectURL(v.portraits), figurine: URL.createObjectURL(v.figurines) }; } }; };
