/* ===== V 1.96 : carte 3D, bouton « Forêt » — la hauteur réelle des arbres, relevée au laser par l'IGN (LiDAR HD). Demandé seulement quand on appuie : la vue simple reste la plus légère et la plus lisible pour suivre une piste. ===== */
V2.FO = { CLE: 'acca_map3d_foret', MIN: 14, MAX: 15, EXAG: 1.25 };
V2.foPref = () => { try { return localStorage.getItem(V2.FO.CLE) === '1'; } catch (e) { return false; } };
/** Un carreau du dessus des arbres ; là où le laser manque, le sol de l'IGN */
V2.demForet = async (z, x, y, signal) => {
  const vk = z + '/' + x + '/' + y, V = V2.FO.vides || (V2.FO.vides = new Set()); if (z < V2.FO.MIN || V.has(vk)) return V2.demIgn(z, x, y, signal);
  const n = 2 ** z, R = 6378137, sz = 2 * Math.PI * R / n, mnx = -Math.PI * R + x * sz, mxy = Math.PI * R - y * sz, cle = 'https://cdo.dem/foret/' + z + '/' + x + '/' + y + '.png'; let cache = null;
  try { cache = await caches.open('cdo-dem-v1'); const hit = await cache.match(cle); if (hit) return await hit.arrayBuffer(); } catch (e) {}
  const u = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IGNF_LIDAR-HD_MNS_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&STYLES=&CRS=EPSG:3857&BBOX=' + [mnx, mxy - sz, mnx + sz, mxy].join(',') + '&WIDTH=256&HEIGHT=256&FORMAT=image/x-bil;bits=32';
  const r = await fetch(u, { signal }); if (!r.ok) throw new Error('laser ' + r.status); const b = await r.arrayBuffer(); if (b.byteLength !== 262144) throw new Error('taille'); const f = new Float32Array(b);
  const bon = h => h > 1 && h < 5000 || h > -20 && h < 0; let vide = 0, der = null; for (let i = 0; i < f.length; i++) { if (bon(f[i])) { if (der === null) for (let j = 0; j < i; j++) f[j] = f[i]; der = f[i]; } else { vide++; if (der !== null) f[i] = der; } } if (der === null || vide > f.length * .04) { V.add(vk); throw new Error('pas de laser ici'); }
  const c = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(256, 256) : Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d'), im = g.createImageData(256, 256), d = im.data;
  for (let i = 0, p = 0; i < f.length; i++, p += 4) { const v = f[i] + 32768, e = Math.floor(v); d[p] = e >> 8; d[p + 1] = e & 255; d[p + 2] = Math.floor((v - e) * 256); d[p + 3] = 255; }
  g.putImageData(im, 0, 0); const blob = c.convertToBlob ? await c.convertToBlob({ type: 'image/png' }) : await new Promise(ok => c.toBlob(ok, 'image/png')), out = await blob.arrayBuffer();
  try { if (cache) await cache.put(cle, new Response(out.slice(0), { headers: { 'content-type': 'image/png' } })); } catch (e) {} return out;
};
V2.foProto = () => { if (V2._foProto || typeof maplibregl === 'undefined' || !maplibregl.addProtocol) return; V2._foProto = true; const cours = {};
  maplibregl.addProtocol('cdoforet', async (params, ac) => { const m = String(params.url).match(/(\d+)\/(\d+)\/(\d+)/), z = +m[1], x = +m[2], y = +m[3], k = z + '/' + x + '/' + y;
    const p = cours[k] || (cours[k] = V2.demForet(z, x, y).catch(() => V2.demIgn(z, x, y)).finally(() => { delete cours[k]; })); try { return { data: (await p).slice(0) }; } catch (e) { const r = await fetch(V2.DEM_URL.replace('{z}', z).replace('{x}', x).replace('{y}', y), { signal: ac && ac.signal }); if (!r.ok) throw new Error('relief ' + r.status); return { data: await r.arrayBuffer() }; } }); };
/** Met ou retire la forêt en volume sur une carte 3D */
V2.foMettre = (m, oui) => { try {
  if (!m || !m.getSource('dem') || !!m._foret === !!oui) return; m._foret = !!oui;
  if (oui) { V2.foProto(); if (!m.getSource('demf')) { const s = { type: 'raster-dem', tiles: ['cdoforet://{z}/{x}/{y}'], tileSize: 256, maxzoom: V2.FO.MAX, encoding: 'terrarium', attribution: '© IGN' }; m.addSource('demf', s); m.addSource('demfh', Object.assign({}, s, { minzoom: 11 })); }
    if (!m.getLayer('relieff')) m.addLayer({ id: 'relieff', type: 'hillshade', source: 'demfh', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-illumination-direction': 315, 'hillshade-shadow-color': '#0f1d16', 'hillshade-highlight-color': 'rgba(255,246,225,0.55)', 'hillshade-accent-color': '#1c3326' } }, m.getLayer('relief') ? 'relief' : 'o-f');
    if (m.getLayer('relief')) m.setLayoutProperty('relief', 'visibility', 'none'); m.setTerrain({ source: 'demf', exaggeration: V2.FO.EXAG }); }
  else { m.setTerrain({ source: 'dem', exaggeration: V2.E3_EXAG }); if (m.getLayer('relief')) m.setLayoutProperty('relief', 'visibility', 'visible'); if (m.getLayer('relieff')) m.removeLayer('relieff'); for (const s of ['demfh', 'demf']) if (m.getSource(s)) m.removeSource(s); }
} catch (e) { console.warn('foret', e); } };
V2.foBouton = () => { const E3 = V2.e3; if (!E3 || !E3.m) return; let b = document.getElementById('e3-foret'); if (!b && E3.el) { b = document.createElement('button'); b.id = 'e3-foret'; b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 2 3 10h2.2L2 16h5v5h2v-5h5l-3.2-6H13zM17 6l-2.2 3.6L17.5 15l1 2H15v1h1.5v3h1.6v-3H22l-2.6-4.6H21z"/></svg><span>Forêt</span>'; b.addEventListener('click', V2.foBascule); E3.el.appendChild(b); }
  if (b) { const o = !!E3.m._foret; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o ? 'true' : 'false'); b.setAttribute('aria-label', o ? 'Retirer la hauteur des arbres' : 'Montrer la hauteur des arbres'); } };
V2.foBascule = () => { const E3 = V2.e3; if (!E3 || !E3.m) return; const oui = !E3.m._foret; if (oui && navigator.onLine === false) V2.toast('Sans réseau, seuls les endroits déjà vus auront leurs arbres'); try { localStorage.setItem(V2.FO.CLE, oui ? '1' : '0'); } catch (e) {} V2.foMettre(E3.m, oui); V2.foBouton(); if (oui && E3.m.getZoom() < 13.4) V2.toast('Approche-toi pour voir les arbres en hauteur'); };
(() => { const f0 = V2.e3on; V2.e3on = async (...a) => { const r = await f0(...a); try { const E3 = V2.e3; if (E3.on && E3.m) { V2.foMettre(E3.m, V2.foPref()); V2.foBouton(); } } catch (e) {} return r; }; })();
