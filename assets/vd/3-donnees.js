/* ===== Vue debout v2 : toutes les données de l'IGN autour du point (relief, photo, arbres, essences, bâtiments, chemins, eau, murets, haies, lignes électriques, lieux-dits) ===== */
V2.D2 = { R: 300, nDem: 301, nVeg: 480, ortho: 3072, horizon: 20000, nHor: 230 };
V2.d2wms = async (layer, bb, w, h, fmt) => { const u = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=' + layer + '&STYLES=&CRS=EPSG:3857&BBOX=' + bb.join(',') + '&WIDTH=' + w + '&HEIGHT=' + h + '&FORMAT=' + fmt; const r = await fetch(u); if (!r.ok) throw new Error('ign ' + r.status); return r; };
V2.d2wfs = async (type, lat, lng, rm, n = 1000) => { const dl = rm / 111320, dg = rm / (111320 * Math.cos(lat * Math.PI / 180));
  const u = 'https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=' + type + '&OUTPUTFORMAT=application/json&COUNT=' + n + '&SRSNAME=EPSG:4326&BBOX=' + [lng - dg, lat - dl, lng + dg, lat + dl].join(',') + ',urn:ogc:def:crs:OGC:1.3:CRS84';
  try { const j = await (await fetch(u)).json(); return j.features || []; } catch (e) { return []; } };
V2.d2Donnees = async ({ lat, lng }) => { const D = V2.D2, r = D.R, R = 6378137, k = 1 / Math.cos(lat * Math.PI / 180), X = lng * Math.PI / 180 * R, Y = R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const bb = [X - r * k, Y - r * k, X + r * k, Y + r * k], bH = [X - D.horizon * k, Y - D.horizon * k, X + D.horizon * k, Y + D.horizon * k];
  const loc = (lo, la) => [(lo - lng) * Math.PI / 180 * R * Math.cos(lat * Math.PI / 180), -(la - lat) * Math.PI / 180 * R]; /* x = est, z = sud, en mètres */
  const bil = r2 => r2.arrayBuffer().then(b => new Float32Array(b)), img = r2 => r2.blob().then(b => createImageBitmap(b));
  const ortho = await V2.d2wms('ORTHOIMAGERY.ORTHOPHOTOS', bb, D.ortho, D.ortho, 'image/jpeg').then(img).catch(() => V2.d2wms('ORTHOIMAGERY.ORTHOPHOTOS', bb, 2048, 2048, 'image/jpeg').then(img));
  const [dem, veg, hdem, hortho, bat, routes, eau, lin, haies, lignes, pyl, foret, ld, oro, hab, veget] = await Promise.all([
    V2.d2wms('ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES', bb, D.nDem, D.nDem, 'image/x-bil;bits=32').then(bil),
    V2.d2wms('IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', bb, D.nVeg, D.nVeg, 'image/x-bil;bits=32').then(bil).catch(() => null),
    V2.d2wms('ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES', bH, D.nHor, D.nHor, 'image/x-bil;bits=32').then(bil).catch(() => null),
    V2.d2wms('ORTHOIMAGERY.ORTHOPHOTOS', bH, 2048, 2048, 'image/jpeg').then(img).catch(() => null),
    V2.d2wfs('BDTOPO_V3:batiment', lat, lng, r * 1.4), V2.d2wfs('BDTOPO_V3:troncon_de_route', lat, lng, r * 1.4), V2.d2wfs('BDTOPO_V3:troncon_hydrographique', lat, lng, r * 1.4),
    V2.d2wfs('BDTOPO_V3:construction_lineaire', lat, lng, r * 1.4), V2.d2wfs('BDTOPO_V3:haie', lat, lng, r * 1.4), V2.d2wfs('BDTOPO_V3:ligne_electrique', lat, lng, 2500), V2.d2wfs('BDTOPO_V3:pylone', lat, lng, 2500),
    V2.d2wfs('LANDCOVER.FORESTINVENTORY.V2:formation_vegetale', lat, lng, r * 1.4, 400), V2.d2wfs('BDTOPO_V3:lieu_dit_non_habite', lat, lng, 2500), V2.d2wfs('BDTOPO_V3:detail_orographique', lat, lng, 3500),
    V2.d2wfs('BDTOPO_V3:zone_d_habitation', lat, lng, 3500), V2.d2wfs('BDTOPO_V3:zone_de_vegetation', lat, lng, r * 1.4, 400)]);
  const lignesLoc = f => { const g = f.geometry || {}, L = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []; return L.map(l => l.map(c => loc(c[0], c[1]).concat(c[2] != null ? [c[2]] : []))); };
  const polysLoc = f => { const g = f.geometry || {}, P = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; return P.map(p => p.map(a => a.map(c => loc(c[0], c[1])))); };
  const ptLoc = f => { const g = f.geometry || {}; if (g.type === 'Point') return loc(g.coordinates[0], g.coordinates[1]); const p = polysLoc(f)[0]; if (!p) return null; let x = 0, z = 0; p[0].forEach(c => { x += c[0]; z += c[1]; }); return [x / p[0].length, z / p[0].length]; };
  return { lat, lng, r, k, bb, bH, loc, dem, veg, hdem, ortho, hortho,
    batiments: bat.map(f => ({ p: f.properties || {}, polys: polysLoc(f) })), routes: routes.map(f => ({ p: f.properties || {}, l: lignesLoc(f) })), eau: eau.map(f => ({ p: f.properties || {}, l: lignesLoc(f) })),
    lineaires: lin.map(f => ({ p: f.properties || {}, l: lignesLoc(f) })), haies: haies.map(f => ({ p: f.properties || {}, l: lignesLoc(f), polys: polysLoc(f) })), lignes: lignes.map(f => ({ p: f.properties || {}, l: lignesLoc(f) })), pylones: pyl.map(f => ({ p: f.properties || {}, pt: ptLoc(f) })),
    foret: foret.flatMap(f => polysLoc(f).map(an => ({ e: String((f.properties || {}).essence || ''), t: String((f.properties || {}).tfv || ''), anneaux: an }))),
    vegetation: veget.flatMap(f => polysLoc(f).map(an => ({ n: String((f.properties || {}).nature || ''), anneaux: an }))),
    noms: [...oro.map(f => ({ n: (f.properties || {}).toponyme, t: /Sommet|Pic/.test((f.properties || {}).nature || '') ? 'som' : /Col/.test((f.properties || {}).nature || '') ? 'col' : 'rel', i: +(f.properties || {}).importance || 6, pt: ptLoc(f) })),
      ...hab.map(f => ({ n: (f.properties || {}).toponyme, t: 'hab', i: +(f.properties || {}).importance || 6, pt: ptLoc(f) })), ...ld.map(f => ({ n: (f.properties || {}).toponyme, t: 'ld', i: +(f.properties || {}).importance || 7, pt: ptLoc(f) }))].filter(o => o.n && o.pt) }; };
