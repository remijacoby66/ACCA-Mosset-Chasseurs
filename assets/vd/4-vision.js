/* ===== Champ de vision depuis un poste : relief IGN (RGE ALTI) + hauteur de la végétation (LiDAR HD de l'IGN) ===== */
window.V2 = window.V2 || {};
V2.VIS = { cell: 2.5, eye: 1.6, cible: 0.8 };
V2.visGrille = async (L, bb, n) => { const u = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=' + L + '&STYLES=&CRS=EPSG:3857&BBOX=' + bb.join(',') + '&WIDTH=' + n + '&HEIGHT=' + n + '&FORMAT=image/x-bil;bits=32';
  const r = await fetch(u); if (!r.ok) throw new Error('ign ' + r.status); const b = await r.arrayBuffer(); if (b.byteLength !== n * n * 4) throw new Error('taille'); return new Float32Array(b); };
/* calcule, pour chaque case autour du poste, si un animal (0,8 m de haut) y serait vu par un chasseur debout au poste */
V2.visCalc = async ({ lat, lng, r = 300, eye = V2.VIS.eye, cible = V2.VIS.cible }) => {
  const R = 6378137, k = 1 / Math.cos(lat * Math.PI / 180), X = lng * Math.PI / 180 * R, Y = R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const n = Math.min(480, Math.round(2 * r / V2.VIS.cell)), cell = 2 * r / n, nd = Math.round(2 * r / 5), h = r * k, bb = [X - h, Y - h, X + h, Y + h];
  /* relief au pas de 5 m (sa vraie finesse ici), lu en douceur ; hauteur de la végétation au pas de 2,5 m */
  const [mnt, mnh] = await Promise.all([V2.visGrille('ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES', bb, nd), V2.visGrille('IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', bb, n).catch(() => null)]);
  let sansVeg = !mnh; if (mnh) { let z = 0; for (let i = 0; i < mnh.length; i += 97) if (!(mnh[i] > -50 && mnh[i] < 120)) z++; if (z > mnh.length / 97 * 0.3) sansVeg = true; }
  const sD = nd / n; /* passage d'une case de végétation à une case de relief */
  const gAt = (fx, fy) => { let x = fx * sD - 0.5 + 0.5 * sD, y = fy * sD - 0.5 + 0.5 * sD; x = Math.max(0, Math.min(nd - 1.001, x)); y = Math.max(0, Math.min(nd - 1.001, y)); const x0 = x | 0, y0 = y | 0, dx = x - x0, dy = y - y0, i = y0 * nd + x0;
    const a = mnt[i], b = mnt[i + 1], c = mnt[i + nd], d = mnt[i + nd + 1]; if (!(a > -500 && b > -500 && c > -500 && d > -500)) return NaN; return a * (1 - dx) * (1 - dy) + b * dx * (1 - dy) + c * (1 - dx) * dy + d * dx * dy; };
  const vAt = (fx, fy) => { if (sansVeg) return 0; const x = Math.round(fx), y = Math.round(fy); if (x < 0 || y < 0 || x >= n || y >= n) return 0; const v = mnh[y * n + x]; return v > 0.4 && v < 80 ? v : 0; };
  const c = (n - 1) / 2, g0 = gAt(c, c); if (!(g0 > -500)) throw new Error('pas de relief ici');
  const z0 = g0 + eye, out = new Uint8Array(n * n), T = new Float32Array(n * n), st = [0, 0, 0, 0, 0];
  /* 0 = hors cercle, 1 = caché par le relief, 2 = caché par la végétation, 3 = vu à travers les arbres, 4 = bien vu */
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x - c, dy = y - c, d = Math.hypot(dx, dy), i = y * n + x; if (d * cell > r) continue; if (d < 1.2) { out[i] = 4; T[i] = 1; st[4]++; continue; }
    const gt = gAt(x, y); if (!(gt > -500)) continue; const zt = gt + cible, m = Math.ceil(d); let tr = 1, bloque = false;
    for (let s2 = 1; s2 < m; s2++) { const f = s2 / m, px = c + dx * f, py = c + dy * f, g = gAt(px, py); if (!(g > -500)) continue;
      const hs = z0 + (zt - z0) * f - g; if (hs < -0.2) { bloque = true; break; }
      if (s2 * cell > 3) { const v = vAt(px, py); if (v > 0.5 && hs < v) { const k2 = v < 3 ? 0.16 : (hs < 2.5 ? 0.035 : 0.12); tr *= Math.exp(-k2 * cell); if (tr < 0.05) break; } } }
    const cl = bloque ? 1 : tr < 0.22 ? 2 : tr < 0.6 ? 3 : 4; out[i] = cl; T[i] = bloque ? 0 : tr; st[cl]++; }
  const tot = st[1] + st[2] + st[3] + st[4] || 1;
  return { n, cell, r, out, T, sansVeg, z0, g0, bb, lat, lng,
    pct: { vu: Math.round(st[4] / tot * 100), arbres: Math.round(st[3] / tot * 100), veg: Math.round(st[2] / tot * 100), relief: Math.round(st[1] / tot * 100) } };
};
/* image : vert = bien vu, vert pâle = à travers les arbres, gris = caché (relief plus foncé que végétation), anneaux de 100 m */
