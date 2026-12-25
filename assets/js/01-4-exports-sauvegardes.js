        function normalizeImportedBackup(parsed) {
            if (!parsed || typeof parsed !== 'object') return null;
            const nowImport = Date.now();
            const nextBattues = (parsed.battues && typeof parsed.battues === 'object')
                ? JSON.parse(JSON.stringify(parsed.battues))
                : JSON.parse(JSON.stringify(s.battues || {}));
            const delBattues = {
                ...(s.deletedBattues && typeof s.deletedBattues === 'object' ? s.deletedBattues : {}),
                ...(parsed.deletedBattues && typeof parsed.deletedBattues === 'object' ? parsed.deletedBattues : {})
            };
            const delSess = {
                ...(s.deletedBattueSessions && typeof s.deletedBattueSessions === 'object' ? s.deletedBattueSessions : {}),
                ...(parsed.deletedBattueSessions && typeof parsed.deletedBattueSessions === 'object' ? parsed.deletedBattueSessions : {})
            };
            Object.keys(nextBattues).forEach(dKey => {
                delete delBattues[dKey];
                delete delSess[`${dKey}_1`];
                delete delSess[`${dKey}_2`];
                const dayObj = nextBattues[dKey];
                if (dayObj && dayObj.sessions && typeof dayObj.sessions === 'object') {
                    ['1', '2'].forEach(sn => {
                        if (dayObj.sessions[sn] && typeof dayObj.sessions[sn] === 'object') {
                            dayObj.sessions[sn]._carnetSavedAt = Math.max(Number(dayObj.sessions[sn]._carnetSavedAt) || 0, nowImport);
                            dayObj.sessions[sn]._zoneUpdatedAt = Math.max(Number(dayObj.sessions[sn]._zoneUpdatedAt) || 0, nowImport);
                            dayObj.sessions[sn]._asUpdatedAt = Math.max(Number(dayObj.sessions[sn]._asUpdatedAt) || 0, nowImport);
                        }
                    });
                }
            });
            const nextKills = Array.isArray(parsed.kills) ? parsed.kills.filter(Boolean) : (s.kills || []);
            const delKills = {
                ...(s.deletedKillIds && typeof s.deletedKillIds === 'object' ? s.deletedKillIds : {}),
                ...(parsed.deletedKillIds && typeof parsed.deletedKillIds === 'object' ? parsed.deletedKillIds : {})
            };
            nextKills.forEach(k => {
                if (k && k.id) delete delKills[String(k.id)];
                if (k && k.date) delete delBattues[String(k.date)];
            });
            return {
                ...s,
                ...parsed,
                updatedAt: nowImport,
                deletedBattues: delBattues,
                deletedBattueSessions: delSess,
                deletedKillIds: delKills,
                name: String(parsed.name || s.name || accaDefaut()).trim() || accaDefaut(),
                seasonLabel: String(parsed.seasonLabel || s.seasonLabel || '2026-2027'),
                season: String(parsed.season || s.season || '2026-09-13'),
                seasonEnd: String(parsed.seasonEnd || s.seasonEnd || '2027-02-28'),
                postes: Array.isArray(parsed.postes) ? parsed.postes.filter(Boolean) : (s.postes || []),
                zones: Array.isArray(parsed.zones) ? parsed.zones.filter(Boolean) : (s.zones || []),
                hunters: Array.isArray(parsed.hunters) ? parsed.hunters.filter(Boolean) : (s.hunters || []),
                kills: nextKills,
                tags: Array.isArray(parsed.tags) ? parsed.tags.filter(Boolean) : (s.tags || []),
                battues: nextBattues,
                mossetPts: Array.isArray(parsed.mossetPts) && parsed.mossetPts.length >= 3 ? parsed.mossetPts : (s.mossetPts || MOS.map(p => [...p]))
            };
        }

        


        
        function triggerDownloadFile(filename, content, mimeType = 'text/csv;charset=utf-8') {
            const blob = new Blob([content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        function exportStatsByCategoryFile() {
            const kills = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
            const catMap = new Map();
            (ANI || []).forEach(([spLabel, codeVal]) => {
                const key = `${spLabel}__${codeVal || ''}`;
                catMap.set(key, { categorie: spLabel, code: codeVal || '', count: 0 });
            });
            kills.forEach(k => {
                const spRaw = String(k.sp || '').trim() || 'Autre';
                const codeRaw = String(k.code || '').trim();
                const key = `${spRaw}__${codeRaw}`;
                if (!catMap.has(key)) {
                    catMap.set(key, { categorie: spRaw, code: codeRaw, count: 0 });
                }
                catMap.get(key).count += 1;
            });
            const boarManual = Number(s.boarSeasonTotal) || 0;
            const boarDeclared = kills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
            const boarFinal = Math.max(boarManual, boarDeclared);
            const boarKey = 'Sanglier__';
            if (catMap.has(boarKey)) {
                catMap.get(boarKey).count = boarFinal;
            }
            const lines = ['Categorie;Code;Quantite'];
            catMap.forEach(entry => {
                lines.push(`${entry.categorie};${entry.code};${entry.count}`);
            });
            triggerDownloadFile(`stats-par-categorie-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            const msg = `✓ Fichier des statistiques par catégorie exporté (${D}).`;
            if ($('stats-export-msg')) $('stats-export-msg').textContent = msg;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function exportStatsCombinedFile() {
            const kills = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
            const boarManual = Number(s.boarSeasonTotal) || 0;
            const boarDeclared = kills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
            const boarFinal = Math.max(boarManual, boarDeclared);
            const cervidDeclared = kills.filter(k => k && !stripAccents(k.sp || '').includes('sanglier')).length;
            const combinedTotal = boarFinal + cervidDeclared;
            const lines = [
                'Indicateur;Valeur',
                `Total confondu (sangliers + cervides);${combinedTotal}`,
                `Sangliers (saison);${boarFinal}`,
                `Cervides / autres declares;${cervidDeclared}`,
                `Total lignes de tir enregistrees;${kills.length}`
            ];
            triggerDownloadFile(`stats-total-confondu-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            const msg = `✓ Fichier du total confondu exporté (${combinedTotal} au total).`;
            if ($('stats-export-msg')) $('stats-export-msg').textContent = msg;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function csvEscapeCell(val) {
            const str = String(val ?? '').replace(/[\r\n]+/g, ' ').trim();
            if (/[;"\n]/.test(str)) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        }

        function getPostDisplayTitle(p) {
            if (!p) return 'Poste';
            const num = String(p.numero || '').trim();
            const nom = String(p.nom || '').trim();
            if (num && nom && stripAccents(nom) !== stripAccents(num)) {
                return `${num} – ${nom}`;
            }
            return num || nom || 'Poste';
        }

        function getOccupiedPostIdsForDateSession(dateIso = D, sessCode = SESS) {
            const occupied = new Set();
            const dayRec = (s.battues && typeof s.battues === 'object') ? s.battues[dateIso] : null;
            if (!dayRec || !dayRec.sessions || typeof dayRec.sessions !== 'object') return occupied;
            const sessObj = dayRec.sessions[sessCode] || dayRec.sessions[dayRec.activeSession] || null;
            if (!sessObj || !sessObj.as || typeof sessObj.as !== 'object') return occupied;
            Object.entries(sessObj.as).forEach(([pid, hid]) => {
                if (pid && hid) occupied.add(String(pid));
            });
            return occupied;
        }

        function buildSatelliteZonesMapHtml(zoneFilterId = '') {
            const allZones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const allPostes = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const chosenZone = zoneFilterId
                ? allZones.find(z => String(z.id) === String(zoneFilterId)) || null
                : null;
            const zonesToInclude = chosenZone ? [chosenZone] : allZones;
            const zoneIdsSet = new Set(zonesToInclude.map(z => String(z.id)));

            const postesToInclude = chosenZone
                ? allPostes.filter(p => p && doesPostBelongToZone(p, chosenZone))
                : allPostes;

            const occupiedSet = getOccupiedPostIdsForDateSession(D, SESS);
            const occupiedCount = postesToInclude.filter(p => p && occupiedSet.has(String(p.id))).length;
            const zoneTitleNom = chosenZone
                ? String(chosenZone.nom || 'Zone').trim()
                : `Toutes les zones (${allZones.length})`;
            const headerLeft = `${String(s.name || accaDefaut()).trim()} – ${zoneTitleNom}`;
            const headerRight = `${fd(D)} · ${sessLabel(SESS)}`;
            const footerLeft = `Vue satellite/hybride · Postes : ${postesToInclude.length} · Occupés : ${occupiedCount}`;
            const zoneBorderColor = (chosenZone && chosenZone.col) ? chosenZone.col : '#facc15';

            const geojsonData = {
                type: 'FeatureCollection',
                features: [
                    ...zonesToInclude.filter(z => Array.isArray(z.pts) && z.pts.length >= 3).map(z => ({
                        type: 'Feature',
                        properties: {
                            type: 'zone',
                            id: String(z.id || ''),
                            nom: String(z.nom || 'Zone').trim(),
                            couleur: chosenZone ? zoneBorderColor : (z.col || '#facc15')
                        },
                        geometry: {
                            type: 'Polygon',
                            coordinates: [[...z.pts.map(pt => [Number(pt[1]), Number(pt[0])]), [Number(z.pts[0][1]), Number(z.pts[0][0])]]]
                        }
                    })),
                    ...postesToInclude.filter(p => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))).map(p => {
                        const zIds = posteZones(p).map(String).filter(zid => !chosenZone || zoneIdsSet.has(zid));
                        const zNames = zIds
                            .map(zid => allZones.find(z => String(z.id) === zid)?.nom)
                            .filter(Boolean);
                        const dayRecOcc = (s.battues && typeof s.battues === 'object') ? s.battues[D] : null;
                        const sessObjOcc = dayRecOcc && dayRecOcc.sessions ? (dayRecOcc.sessions[SESS] || dayRecOcc.sessions[dayRecOcc.activeSession]) : null;
                        const assignedHid = sessObjOcc && sessObjOcc.as ? String(sessObjOcc.as[String(p.id)] || '') : '';
                        const assignedHunterObj = assignedHid ? (s.hunters || []).find(h => String(h.id) === assignedHid) : null;
                        const assignedHunterName = assignedHunterObj ? hn(assignedHunterObj) : '';
                        const isOcc = Boolean(assignedHid || occupiedSet.has(String(p.id)));
                        return {
                            type: 'Feature',
                            properties: {
                                type: 'poste',
                                id: String(p.id || ''),
                                titre: getPostDisplayTitle(p),
                                numero: String(p.numero || '').trim(),
                                nom: String(p.nom || '').trim(),
                                zones: zNames,
                                occupied: isOcc,
                                hunter: assignedHunterName
                            },
                            geometry: {
                                type: 'Point',
                                coordinates: [Number(p.lng), Number(p.lat)]
                            }
                        };
                    })
                ]
            };

            return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${E(headerLeft)} (${E(headerRight)})</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"><\/script>
<style>
html,body{height:100%;margin:0;background:#f4f0e6;color:#13251e;font-family:system-ui,-apple-system,sans-serif}
.wrap{min-height:100%;display:flex;flex-direction:column;background:#ffffff}
.top-bar{background:#153b2e;color:#ffffff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.top-title{font-size:18px;font-weight:800;letter-spacing:-0.01em}
.top-meta{font-size:13px;font-weight:700;color:#d1fae5}
.map-frame{position:relative;flex:1;min-height:420px;background:#1e293b}
#satmap{width:100%;height:100%;min-height:420px}
.post-pill{display:inline-flex;align-items:center;gap:6px;background:rgba(15,23,42,0.88);color:#ffffff;border:1.5px solid rgba(255,255,255,0.85);border-radius:999px;padding:3px 9px 3px 5px;font-size:11.5px;font-weight:800;white-space:nowrap;transform:translate(-14px,-50%);box-shadow:0 3px 10px rgba(0,0,0,0.45)}
.post-dot{width:11px;height:11px;border-radius:9999px;background:#16a34a;border:2px solid #ffffff;flex-shrink:0}
.post-dot.is-occ{background:#ea580c}
.lf{background:none!important;border:0!important}
.bot-bar{background:#ffffff;color:#1e293b;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;font-weight:700;border-top:1px solid #e2e8f0}
.print-btn{background:#153b2e;color:#ffffff;border:0;border-radius:10px;padding:6px 12px;font-size:12px;font-weight:800;cursor:pointer}
@media print{.no-print{display:none!important}.wrap{min-height:auto}}
</style>
</head>
<body>
<div class="wrap">
  <header class="top-bar">
    <div class="top-title">${E(headerLeft)}</div>
    <div class="top-meta">${E(headerRight)}</div>
  </header>
  <div class="map-frame">
    <div id="satmap"></div>
  </div>
  <footer class="bot-bar">
    <div>${E(footerLeft)}</div>
    <button type="button" onclick="window.print()" class="print-btn no-print">🖨 Imprimer / Enregistrer</button>
  </footer>
</div>
<script>
const m = L.map('satmap', { zoomControl: true }).setView([42.675, 2.31], 14);
const satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Satellite' }).addTo(m);
const labelsLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, opacity: 0.72 }).addTo(m);
L.control.layers({ 'Hybride': L.layerGroup([satLayer, labelsLayer]), 'Satellite seul': satLayer }).addTo(m);
const gj = ${JSON.stringify(geojsonData)};
const boundsPts = [];

gj.features.forEach(f => {
  if (f.geometry && f.geometry.type === 'Polygon') {
    const coordsLatLng = f.geometry.coordinates[0].map(c => [c[1], c[0]]);
    const col = f.properties.couleur || '#facc15';
    const poly = L.polygon(coordsLatLng, {
      color: col,
      weight: 3.5,
      opacity: 0.98,
      fillColor: col,
      fillOpacity: 0.14
    }).addTo(m);
    poly.bindPopup('<b>Zone : ' + (f.properties.nom || 'Zone') + '</b>');
    coordsLatLng.forEach(pt => boundsPts.push(pt));
  } else if (f.geometry && f.geometry.type === 'Point') {
    const lat = f.geometry.coordinates[1];
    const lng = f.geometry.coordinates[0];
    const titre = f.properties.titre || f.properties.numero || f.properties.nom || 'Poste';
    const isOcc = Boolean(f.properties.occupied);
    const hName = f.properties.hunter ? String(f.properties.hunter) : '';
    const pillLabel = hName ? (titre + ' · ' + hName) : titre;
    const zTxt = (f.properties.zones && f.properties.zones.length) ? '<br>Zone(s) : ' + f.properties.zones.join(', ') : '';
    const hTxt = hName ? '<br>Chasseur : <b>' + hName + '</b>' : '';
    L.marker([lat, lng], {
      icon: L.divIcon({
        className: 'lf',
        iconSize: [0, 0],
        html: '<div class="post-pill"><span class="post-dot' + (isOcc ? ' is-occ' : '') + '"></span><span>' + pillLabel + '</span></div>'
      })
    }).bindPopup('<b>' + titre + '</b>' + hTxt + zTxt).addTo(m);
    boundsPts.push([lat, lng]);
  }
});

if (boundsPts.length) {
  m.fitBounds(L.latLngBounds(boundsPts).pad(0.14));
}
<\/script>
</body>
</html>`;
        }

        function downloadSatelliteZonesMap(zoneFilterId = '') {
            const zones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const chosenZone = zoneFilterId ? zones.find(z => String(z.id) === String(zoneFilterId)) : null;
            const slug = chosenZone
                ? stripAccents(chosenZone.nom || 'zone').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'zone'
                : 'toutes-zones';
            const html = buildSatelliteZonesMapHtml(zoneFilterId);
            triggerDownloadFile(`carte-satellite-${slug}-${D}.html`, html, 'text/html;charset=utf-8');
            const msg = chosenZone
                ? `✓ Carte satellite exportée pour la zone « ${chosenZone.nom} » avec les noms des postes.`
                : '✓ Carte satellite exportée pour toutes les zones avec les noms des postes.';
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function downloadAllZonesSatelliteMapsSeparately() {
            const zones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            if (!zones.length) {
                alert('Aucune zone définie à exporter.');
                return;
            }
            zones.forEach((z, idx) => {
                setTimeout(() => {
                    downloadSatelliteZonesMap(String(z.id));
                }, idx * 220);
            });
            const msg = `✓ Export lancé pour les ${zones.length} zone(s) séparément.`;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function downloadZonePostsListCsv(zoneFilterId = '') {
            const allZones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const allPostes = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const chosenZone = zoneFilterId ? allZones.find(z => String(z.id) === String(zoneFilterId)) : null;
            const postesToExport = chosenZone
                ? allPostes.filter(p => p && doesPostBelongToZone(p, chosenZone))
                : allPostes;

            const lines = ['Zone;Poste_intitule;Numero;Nom;Latitude;Longitude'];
            postesToExport.forEach(p => {
                const zNames = posteZones(p)
                    .map(zid => allZones.find(z => String(z.id) === String(zid))?.nom)
                    .filter(Boolean);
                const zLabel = chosenZone ? (chosenZone.nom || '') : zNames.join(' / ');
                lines.push([
                    zLabel,
                    getPostDisplayTitle(p),
                    p.numero || '',
                    p.nom || '',
                    p.lat ?? '',
                    p.lng ?? ''
                ].map(csvEscapeCell).join(';'));
            });
            const slug = chosenZone
                ? stripAccents(chosenZone.nom || 'zone').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'zone'
                : 'toutes-zones';
            triggerDownloadFile(`postes-${slug}-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            const msg = chosenZone
                ? `✓ Liste des postes de la zone « ${chosenZone.nom} » téléchargée (.csv).`
                : '✓ Liste de tous les postes par zone téléchargée (.csv).';
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function openSatelliteZoneExportModal() {
            const zones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const postes = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const defaultZoneId = zones[0] ? String(zones[0].id) : '';

            const renderZonePostsPreview = (zid) => {
                const zObj = zid ? zones.find(z => String(z.id) === String(zid)) : null;
                const list = zObj
                    ? postes.filter(p => p && doesPostBelongToZone(p, zObj))
                    : postes;
                return `<div class="sheet-alt space-y-1.5">
                    <div class="text-[11px] font-extrabold text-[#153b2e]">
                        ${zObj ? `Zone « ${E(zObj.nom)} » · ${list.length} poste(s)` : `Toutes les zones · ${list.length} poste(s)`}
                    </div>
                    ${list.length ? `<div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-0.5">
                        ${list.map(p => `<span class="px-2 py-1 rounded-lg bg-white border border-[#d9d1c1] text-[11px] font-bold text-[#13251e]">📍 ${E(getPostDisplayTitle(p))}</span>`).join('')}
                    </div>` : '<div class="text-xs text-slate-400">Aucun poste rattaché à cette sélection.</div>'}
                </div>`;
            };

            const zoneChipsHtml = zones.map(z => {
                const cnt = postes.filter(p => p && doesPostBelongToZone(p, z)).length;
                return `<button type="button" onclick="downloadSatelliteZonesMap('${E(z.id)}')" class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-[#d9d1c1] text-[11px] font-extrabold text-[#13251e] cursor-pointer text-left">
                    🛰 ${E(z.nom || 'Zone')} <span class="text-[#235946]">(${cnt})</span>
                </button>`;
            }).join('');

            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="font-display font-extrabold text-lg text-[#13251e]">🛰 Export carte satellite par zone</h3>
                        <div class="text-xs font-bold text-[#235946]">Choisissez une zone ou exportez chaque zone indépendamment</div>
                    </div>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <div class="space-y-2.5 pt-1 text-xs">
                    <div>
                        <label>Zone sélectionnée</label>
                        <select id="sat-zone-export-sel" class="in text-xs font-bold" onchange="if($('sat-zone-posts-preview'))$('sat-zone-posts-preview').innerHTML=renderZonePreviewHtml(this.value)">
                            <option value="">— Toutes les zones (${zones.length}) —</option>
                            ${zones.map(z => {
                                const cnt = postes.filter(p => p && doesPostBelongToZone(p, z)).length;
                                return `<option value="${E(z.id)}" ${String(z.id) === defaultZoneId ? 'selected' : ''}>${E(z.nom || 'Zone')} (${cnt} poste(s))</option>`;
                            }).join('')}
                        </select>
                    </div>
                    <div id="sat-zone-posts-preview">${renderZonePostsPreview(defaultZoneId)}</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <button type="button" onclick="downloadSatelliteZonesMap($('sat-zone-export-sel').value)" class="btn text-xs py-2 px-2.5 text-center">
                            🛰 Télécharger la zone choisie (.html)
                        </button>
                        <button type="button" onclick="downloadZonePostsListCsv($('sat-zone-export-sel').value)" class="btn btn-accent text-xs py-2 px-2.5 text-center">
                            📍 Télécharger noms des postes (.csv)
                        </button>
                    </div>
                    ${zones.length ? `<div class="sheet-alt space-y-2 pt-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-extrabold text-[#153b2e]">Exporter chaque zone indépendamment</span>
                            <button type="button" onclick="downloadAllZonesSatelliteMapsSeparately()" class="text-[11px] font-extrabold text-[#9a470e] underline cursor-pointer">Tout exporter (1 fichier / zone)</button>
                        </div>
                        <div class="flex flex-wrap gap-1.5">${zoneChipsHtml}</div>
                    </div>` : ''}
                </div>
            `;
            window.renderZonePreviewHtml = renderZonePostsPreview;
            $('modal').classList.remove('hidden');
        }

        function exportSatelliteZonesMapHtml(zoneFilterId = '') {
            if (zoneFilterId) {
                downloadSatelliteZonesMap(zoneFilterId);
                return;
            }
            openSatelliteZoneExportModal();
        }

        function buildCarnetFicheHtml(mode = 'day', targetDate = D) {
            const battuesObj = (s.battues && typeof s.battues === 'object') ? s.battues : {};
            const allDates = Object.keys(battuesObj).sort();
            const datesToRender = mode === 'all'
                ? allDates
                : (allDates.includes(targetDate) ? [targetDate] : (targetDate ? [targetDate] : []));
            const killsAll = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
            const huntersAll = Array.isArray(s.hunters) ? s.hunters.filter(Boolean) : [];
            const postesAll = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const zonesAll = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];

            const dayCards = datesToRender.length ? datesToRender.map(dKey => {
                const dayRec = battuesObj[dKey] || {};
                const sessionsObj = (dayRec.sessions && typeof dayRec.sessions === 'object') ? dayRec.sessions : {};
                const sessHtml = ['1', '2'].map(sn => {
                    const sd = sessionsObj[sn];
                    if (!sd) return '';
                    const zObj = zonesAll.find(z => String(z.id) === String(sd.zoneId || ''));
                    const zoneNom = (zObj && zObj.nom) || sd.secteur || 'Non précisé';
                    const postedEntries = Object.entries(sd.as || {}).map(([pid, hid]) => {
                        const pObj = postesAll.find(p => String(p.id) === String(pid));
                        const hObj = huntersAll.find(h => String(h.id) === String(hid));
                        const _lt = pObj && pObj.ligneId && typeof V2 !== 'undefined' && V2.lgTrouve ? V2.lgTrouve(pObj.ligneId) : null; // v451 : ligne du poste
                        const pLbl = pObj ? `${pObj.numero}${pObj.nom ? ' (' + pObj.nom + ')' : ''}${_lt ? ' · ' + _lt.l.nom : ''}` : pid;
                        const hLbl = hObj ? hn(hObj) : (hid ? 'Chasseur' : 'Libre');
                        return `<div class="px-2.5 py-1 rounded-lg bg-[#f9f6ef] border border-[#d9d1c1] text-xs"><b>${E(pLbl)}</b> : ${E(hLbl)}</div>`;
                    });
                    const trEntries = (sd.trackers || []).map(tr => {
                        const hObj = huntersAll.find(h => String(h.id) === String(tr.hunterId));
                        return `<span class="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#153b2e] text-[11px] font-bold">🐕 ${E(hObj ? hn(hObj) : 'Traqueur')}</span>`;
                    });
                    const sKills = killsAll.filter(k => k && k.date === dKey && ((k.session || '1') === sn || (!k.session && sn === '1')));

                    return `
                        <div class="mt-3 pt-3 border-t border-dashed border-[#d9d1c1] space-y-2">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <span class="px-2.5 py-1 rounded-full bg-[#153b2e] text-white text-xs font-extrabold">${E(sessLabel(sn))}</span>
                                <span class="text-xs font-bold text-[#9a470e]">Zone / Secteur : <b>${E(zoneNom)}</b></span>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs bg-[#fcfaf5] p-2.5 rounded-xl border border-[#e5dec9]">
                                <div><b>Chef de battue :</b> ${E(sd.chefBattue || '—')}</div>
                                <div><b>Secrétaire :</b> ${E(sd.secretaireBattue || '—')}</div>
                                ${(() => { const cl = Object.entries(sd.chefsLigne || {}).map(([lid, hid]) => { const t = typeof V2 !== 'undefined' && V2.lgTrouve ? V2.lgTrouve(lid) : null, h = huntersAll.find(x => String(x.id) === String(hid)); return t && h ? `${E(t.l.nom)} : ${E(hn(h))}` : ''; }).filter(Boolean); return cl.length ? `<div class="sm:col-span-2"><b>Chefs de ligne :</b> ${cl.join(' · ')}</div>` : ''; })()}
                                <div><b>Début traque :</b> ${E(sd.heureDebutTraque || '—')} · <b>Fin :</b> ${E(sd.heureFinTraque || '—')}</div>
                                <div><b>Clôture :</b> ${E(sd.heureCloture || '—')}</div>
                                <div class="sm:col-span-2"><b>Consignes :</b> ${E(sd.consignes || s.defaultConsigneText || '—')}</div><div class="sm:col-span-2" style="font-size:11px"><b>Règles de sécurité en battue (signées par les participants) :</b>${(typeof V2 !== 'undefined' && V2.reglesPrint) ? V2.reglesPrint() : ''}</div>
                            </div>
                            ${postedEntries.length ? `<div>
                                <div class="text-[11px] font-extrabold uppercase text-[#235946] mb-1">Postes affectés (${postedEntries.length})</div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${postedEntries.join('')}</div>
                            </div>` : ''}
                            ${trEntries.length ? `<div>
                                <div class="text-[11px] font-extrabold uppercase text-[#235946] mb-1">Traqueurs (${trEntries.length})</div>
                                <div class="flex flex-wrap gap-1.5">${trEntries.join('')}</div>
                            </div>` : ''}
                            <div>
                                <div class="text-[11px] font-extrabold uppercase text-[#9a470e] mb-1">Prélèvements de la séance (${sKills.length})</div>
                                ${sKills.length ? `<div class="space-y-1 text-xs">
                                    ${sKills.map(k => `<div class="px-2.5 py-1.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
                                        <span><b>${E(k.sp || 'Gibier')}</b>${k.code ? ` (${E(k.code)})` : ''}${k.br ? ` · Bague ${E(k.br)}` : ''}${k.w ? ` · ${E(k.w)} kg` : ''}</span>
                                        <span class="font-bold text-slate-600">${E(k.tireur || '')}${k.poste ? ' · ' + E(k.poste) : ''}</span>
                                    </div>`).join('')}
                                </div>` : '<div class="text-xs text-slate-400">Aucun tir enregistré sur cette séance.</div>'}
                            </div>
                        </div>
                    `;
                }).join('');

                return `
                    <article class="bg-white rounded-3xl p-4 border-2 border-[#d9d1c1] shadow-sm space-y-1 break-inside-avoid">
                        <div class="flex items-center justify-between gap-2 border-b-2 border-[#153b2e] pb-2">
                            <div>
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">${E(s.name || accaDefaut())} · ${E(s.commune || communeDefaut())}</div>
                                <h3 class="font-display font-extrabold text-lg text-[#13251e]">📖 Carnet de battue · ${fd(dKey)}</h3>
                            </div>
                            <span class="px-3 py-1 rounded-full bg-[#f4f0e6] text-[#153b2e] text-xs font-extrabold">${E(getHuntDayInfo(dKey).dayName)}</span>
                        </div>
                        ${sessHtml || '<div class="text-xs text-slate-400 py-3">Aucune séance enregistrée pour cette date.</div>'}
                    </article>
                `;
            }).join('') : `<div class="bg-white rounded-3xl p-5 border-2 border-[#d9d1c1] text-center text-xs text-slate-500">Aucune donnée de battue disponible pour cette sélection.</div>`;

            const titleBadge = mode === 'all'
                ? `Toutes les battues (${datesToRender.length} jour(s))`
                : `Jour sélectionné (${fd(targetDate)})`;

            return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Carnet de battue – ${E(s.name || accaDefaut())} (${E(titleBadge)})</title>
<link rel="stylesheet" href="${new URL('assets/tw.css', location.href).href}">
<style>
body{background:#f4f0e6;color:#13251e;font-family:system-ui,-apple-system,sans-serif}
@media print{
  .no-print{display:none!important}
  body{background:#fff!important;padding:0!important}
  .break-inside-avoid{break-inside:avoid}
}
</style>
</head>
<body class="p-3 sm:p-6">
<div class="max-w-3xl mx-auto space-y-4">
  <div class="no-print bg-[#153b2e] text-white rounded-2xl p-3.5 flex items-center justify-between gap-2 flex-wrap shadow-md">
    <div>
      <div class="text-[10px] font-extrabold uppercase tracking-widest text-emerald-200">Aperçu Carnet de battue · ${E(s.seasonLabel || '2026-2027')}</div>
      <div class="font-display font-extrabold text-base">${E(titleBadge)}</div>
    </div>
    <div class="flex items-center gap-2">
      <button type="button" onclick="window.print()" class="px-3.5 py-2 rounded-xl bg-[#c9661e] hover:bg-[#b85d19] text-white text-xs font-extrabold cursor-pointer">🖨 Imprimer / Enregistrer en PDF</button>
    </div>
  </div>
  ${dayCards}
</div>
</body>
</html>`;
        }

        function downloadCarnetFicheHtml(mode = 'day', targetDate = D) {
            const html = buildCarnetFicheHtml(mode, targetDate);
            const suffix = mode === 'all' ? 'toutes-battues' : `jour-${targetDate}`;
            triggerDownloadFile(`carnet-de-battue-${suffix}.html`, html, 'text/html;charset=utf-8');
            const msg = mode === 'all'
                ? '✓ Fiche Carnet de battue (toutes les battues) téléchargée.'
                : `✓ Fiche Carnet de battue du ${fd(targetDate)} téléchargée.`;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }
