// ===== v266 : « Mon Carnet d'Or », prélèvements personnels + battue dans un seul total =====
// Reste dans la mémoire du téléphone (IndexedDB) : jamais envoyé à la base, absent de la battue, de l'équipe et du tableau de chasse.
// grand gibier ; cerf, biche, daguet et faon sont séparés car ils ont des bagues différentes
V2.apCat = { 'Sanglier': ['Mâle', 'Laie', 'Jeune'], 'Chevreuil': ['Brocard', 'Chevrette', 'Chevrillard'], 'Cerf': [], 'Biche': [], 'Daguet': [], 'Faon': [], 'Isard': ['Bouc', 'Chèvre', 'Jeune'], 'Chamois': ['Bouc', 'Chèvre', 'Jeune'], 'Mouflon': ['Bélier', 'Brebis', 'Agneau'], 'Daim': ['Mâle', 'Femelle', 'Faon'] };
V2.apSp = [...Object.keys(V2.apCat), 'Autre'];
V2.apCats = [...new Set(['Mâle', 'Femelle', 'Jeune', ...Object.values(V2.apCat).flat()])];
// noms déclarés en battue ramenés aux mêmes noms que le carnet (« Brocard » → Chevreuil, « Laie » → Sanglier…)
V2.apFam = sp => { const x = stripAccents(sp || ''); return /sanglier|laie|marcassin/.test(x) ? 'Sanglier' : /chevreuil|brocard|chevrette|chevrillard/.test(x) ? 'Chevreuil' : /sika/.test(x) ? 'Cerf sika' : /daim|daine/.test(x) ? 'Daim' : /indetermine/.test(x) ? 'Cerf indéterminé' : /daguet/.test(x) ? 'Daguet' : /faon|bichette/.test(x) ? 'Faon' : /biche/.test(x) ? 'Biche' : /cerf/.test(x) ? 'Cerf' : /isard/.test(x) ? 'Isard' : /chamois/.test(x) ? 'Chamois' : /mouflon/.test(x) ? 'Mouflon' : String(sp || 'Autre').trim() || 'Autre'; };
V2.apGrp = f => f === 'Sanglier' ? 'Sangliers' : /^(Chevreuil|Cerf|Biche|Daguet|Faon|Daim|Cerf sika|Cerf indéterminé)$/.test(f) ? 'Cervidés' : /^(Isard|Chamois|Mouflon)$/.test(f) ? 'Isards & mouflons' : 'Autres';
V2.apGroupes = (bt, pr) => { const m = {}; bt.forEach(k => { const f = V2.apFam(k.sp); (m[f] = m[f] || [0, 0])[0]++; }); pr.forEach(a => { const f = V2.apFam(a.sp); (m[f] = m[f] || [0, 0])[1]++; });
  const ordre = ['Sangliers', 'Cervidés', 'Isards & mouflons', 'Autres'], ordC = ['Cerf', 'Biche', 'Daguet', 'Faon', 'Cerf indéterminé', 'Cerf sika', 'Chevreuil', 'Daim', 'Isard', 'Chamois', 'Mouflon'];
  return ordre.map(g => { const rows = Object.keys(m).filter(f => V2.apGrp(f) === g).sort((a, b) => (ordC.indexOf(a) + 1 || 99) - (ordC.indexOf(b) + 1 || 99) || a.localeCompare(b)).map(f => [f, m[f][0], m[f][1]]);
    return { g, rows, b: rows.reduce((n, x) => n + x[1], 0), p: rows.reduce((n, x) => n + x[2], 0) }; }).filter(x => x.rows.length); };
V2.ap = { key: '', list: [], bag: [], bd: null, ready: false, err: false, view: 'bilan', draft: null };
/* v530 : l'iPhone coupe parfois la mémoire de l'appli quand elle passe en arrière-plan (« connection is closing »), ou ne répond plus : on la rouvre et on recommence, au lieu d'abandonner */
V2.apDb = () => V2._apDb || (V2._apDb = new Promise((ok, no) => { const t = setTimeout(() => no(new Error('mémoire muette')), 5000), r = indexedDB.open('carnet_approche', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => { clearTimeout(t); const d = r.result; d.onclose = () => { V2._apDb = null; }; d.onversionchange = () => { V2._apDb = null; d.close(); }; ok(d); }; r.onerror = () => { clearTimeout(t); no(r.error); }; }));
V2.apTx = async f => { for (let n = 0; ; n++) { const c = V2.apDb(); try { const d = await c; return await new Promise((ok, no) => f(d, ok, no)); } catch (e) { if (V2._apDb === c) V2._apDb = null; if (n >= 2 || (e && e.name === 'QuotaExceededError')) throw e; await new Promise(z => setTimeout(z, 120 * (n + 1))); } } };
V2.apRead = key => V2.apTx((d, ok, no) => { const x = d.transaction('c'), q = x.objectStore('c').get(key); q.onsuccess = () => ok(Array.isArray(q.result) ? q.result : []); q.onerror = () => no(q.error); x.onabort = () => no(x.error || new Error('coupée')); });
V2.apWrite = (key, list) => V2.apTx((d, ok, no) => { const x = d.transaction('c', 'readwrite'); x.objectStore('c').put(list, key); x.oncomplete = () => ok(true); x.onerror = x.onabort = () => no(x.error || new Error('coupée')); });
V2.apLoad = async () => { // recharge quand un autre chasseur se connecte sur ce téléphone
  const me = getCurrentHunter(), key = me ? V2.apKeyOf(me.id) : '';
  if (key === V2.ap.key && V2.ap.ready) return;
  V2.ap.key = key; V2.ap.bd = null; V2.ap.draft = null; V2.ap.list = []; V2.ap.bag = []; V2.ap.pap = V2.papClean(null); V2.ap.ready = false; V2.ap.err = false; if (!key) return;
  try { const [l, g] = await Promise.all([V2.apRead(key), V2.apRead(key + '|bagues')]); if (V2.ap.key !== key) return; V2.ap.list = l.map(V2.apClean).filter(Boolean); V2.ap.bag = g; try { const pp = await V2.apRead(key + '|papiers'); if (V2.ap.key === key) V2.ap.pap = V2.papClean(pp[0]); } catch (e) {} } catch (e) { if (V2.ap.key !== key) return; V2.ap.err = true; }
  V2.ap.ready = true; V2.apHomePaint();
};
V2.apSeason = iso => { const [y, m] = String(iso).split('-').map(Number); return m >= 6 ? y : y - 1; }; // l'approche commence en juin
V2.apToday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
V2.apDebut = () => V2.apSeason(V2.apToday()) + '-06-01'; // une saison à la fois : les précédentes ne sont plus affichées
// bagues personnelles : sans lien avec les bagues ACCA / ONF de la battue
V2.apBagCur = () => V2.ap.bag.filter(b => b.saison === V2.apSeason(V2.apToday()));
V2.apPrises = () => V2.apCur().flatMap(x => x.prises);
V2.apBagUsed = id => V2.ap.list.reduce((n, x) => n + x.prises.filter(a => a.bague === id).length, 0);
V2.apBagRest = b => Math.max(0, b.nb - V2.apBagUsed(b.id));
V2.apBagName = b => b.sp + (b.nom ? ' · ' + b.nom : '');
V2.apBagStore = async l => { await V2.apWrite(V2.ap.key + '|bagues', l); V2.ap.bag = l; V2.apHomePaint(); };
V2.apBagClean = b => { if (!b || typeof b !== 'object') return null; const n = Math.floor(Number(b.nb)), y = Math.floor(Number(b.saison)), sp = String(b.sp || '').trim().slice(0, 40); return sp && n >= 1 && n <= 99 && y > 2000 && y < 2100 ? { id: /^bg_\w{6,40}$/.test(b.id) ? b.id : 'bg_' + Date.now() + Math.random().toString(36).slice(2, 8), sp, nom: String(b.nom || '').trim().slice(0, 60), nb: n, saison: y, maj: Number(b.maj) || 0 } : null; };
V2.apBagHtml = () => {
  const e = V2.esc, l = V2.apBagCur(), d = V2.ap.bd;
  const rows = l.map(b => { const u = V2.apBagUsed(b.id), rest = V2.apBagRest(b); return `<button type="button" data-ap="bag-voir" data-id="${e(b.id)}" style="display:flex;width:100%;text-align:left;gap:8px;align-items:center;padding:9px 0;border:0;border-top:1px solid #E3DCC8;background:none"><span style="flex:1;min-width:0"><b style="display:block;font-size:13px;color:#13251e">${e(V2.apBagName(b))}</b><span style="font-size:11px;color:#4B5B54">${u} utilisée${u > 1 ? 's' : ''} sur ${b.nb}${u > b.nb ? ' · <b style="color:#b91c1c">dépassé</b>' : ''}</span></span><span style="padding:5px 11px;border-radius:99px;font-weight:800;font-size:12px;background:${rest ? '#dcfce7' : '#fee2e2'};color:${rest ? '#14532d' : '#7f1d1d'}">Reste ${rest}</span></button>`; }).join('');
  const form = d ? `<div style="border-top:1px solid #E3DCC8;padding-top:10px" class="space-y-2"><div class="grid grid-cols-2 gap-2"><div><label>Espèce</label><select class="in text-sm" data-bg="sp">${V2.apSp.filter(x => x !== 'Autre').concat(V2.apSp.includes(d.sp) ? [] : [d.sp]).map(v => `<option ${v === d.sp ? 'selected' : ''}>${e(v)}</option>`).join('')}</select></div><div><label>Nombre</label><input class="in text-sm" inputmode="numeric" data-bg="nb" maxlength="2" value="${e(d.nb)}"></div></div><div><label>Précision (facultatif)</label><input class="in text-sm" data-bg="nom" maxlength="60" placeholder="Ex. brocard, chasse privée…" value="${e(d.nom)}"></div><div id="bg-err" class="text-xs font-bold text-[#b91c1c]"></div><div class="flex gap-2"><button type="button" class="btn text-xs py-2.5 flex-1" data-ap="bag-ok">Enregistrer</button><button type="button" class="btn btn-soft text-xs py-2.5" data-ap="bag-non">Annuler</button>${d.id ? '<button type="button" class="btn btn-danger text-xs py-2.5" data-ap="bag-sup">Supprimer</button>' : ''}</div></div>` : `<button type="button" class="btn btn-soft w-full text-xs py-2.5" style="margin-top:6px" data-ap="bag-plus" ${V2.ap.err ? 'disabled' : ''}>＋ Ajouter mes bagues</button>`;
  return `<div class="sheet" style="margin:10px 0"><div class="font-display font-extrabold text-sm text-[#13251e]">🏷 Mes bagues personnelles</div><div style="font-size:11px;color:#4B5B54;margin:2px 0 6px">À part de celles du plan de chasse de l’équipe : la battue n’est pas touchée.</div>${rows}${form}</div>`;
};
V2.apBattue = () => { try { const me = getCurrentHunter(), nom = stripAccents(hn(me)); return (s.kills || []).filter(k => k && (String(k.hunterId || '') === String(me.id) || (!k.hunterId && k.tireur && stripAccents(k.tireur) === nom))); } catch (e) { return []; } };
V2.apLine = () => { if (V2.ap.err) return 'Mémoire du téléphone indisponible'; const a = V2.apBattue().length, p = V2.apPrises().length, n = a + p; return n ? n + ' prélèvement' + (n > 1 ? 's' : '') + ' cette saison · ' + a + ' en battue, ' + p + ' perso' : 'Tes prélèvements, en battue et seul'; };
V2.apHome = () => `<button type="button" onclick="V2.apOpen()" class="w-full text-left flex items-center gap-3 cursor-pointer" style="background:linear-gradient(135deg,#153B2E,#235946);border:2px solid #D9C9A0;border-radius:20px;padding:14px 16px;color:#fff;box-shadow:0 4px 14px rgba(19,37,30,.18)"><span style="width:46px;height:46px;border-radius:14px;background:rgba(246,213,142,.16);display:flex;align-items:center;justify-content:center;font-size:24px;flex:none" aria-hidden="true">📖</span><span style="flex:1;min-width:0"><span class="block font-display font-extrabold text-base" style="color:#F6D58E">Mon Carnet d’Or</span><span class="block text-xs font-bold" style="color:#fff" data-ap-line>${V2.esc(V2.apLine())}</span><span class="block text-[11px]" style="color:#BFD8CC">🔒 Visible par toi seul</span></span><span style="font-size:22px;font-weight:800;color:#F6D58E">›</span></button>`;
V2.apHomePaint = () => document.querySelectorAll('[data-ap-line]').forEach(e => { const x = V2.apLine(); if (e.textContent !== x) e.textContent = x; });
V2.apClose = () => { if (V2._gm) { try { V2._gm.remove(); } catch (e) {} V2._gm = null; } const d = document.getElementById('v2-ap'); if (d) d.remove(); V2.apHomePaint(); };
V2.apOpen = async () => {
  if (!getCurrentHunter()) return; await V2.apLoad(); V2.ap.view = 'accueil'; V2.ap.bd = null; V2.ap._cnt = 0; V2.ap.xp = null;
  let d = document.getElementById('v2-ap'); if (!d) { d = document.createElement('div'); d.id = 'v2-ap'; d.style.cssText = 'position:fixed;inset:0;z-index:2450;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center'; document.body.appendChild(d); }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
  d.classList.remove('cdo-sheet-in'); void d.offsetWidth; d.classList.add('cdo-sheet-in'); setTimeout(() => d.classList.remove('cdo-sheet-in'), 450); V2.apDraw(); V2.compte(d); setTimeout(V2.apMeteoRattrape, 800);
};
V2.apShell = (titre, corps, retour) => `<div id="ap-box" class="hdr-sec" style="background:#F6F2E8;width:100%;max-width:560px;height:94dvh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 14px calc(28px + env(safe-area-inset-bottom,0px))"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">${retour ? '<button type="button" class="btn btn-soft text-xs py-2 px-3" data-ap="liste">← Retour</button>' : ''}${retour ? '' : '<button type="button" class="ap-ret" data-ap="fermer" aria-label="Retour">‹ Retour</button>'}<div class="font-display font-extrabold text-lg text-[#13251e]" style="flex:1">${titre}</div></div>${corps}</div>`;
V2.apAnTxt0 = a => a.sp + (a.sexe ? ' · ' + a.sexe : '') + (a.poids ? ' · ' + a.poids + ' kg' : '') + (a.dist ? ' · tir à ' + a.dist + ' m' : '');
V2.apAnTxt = a => { const t = V2.apAnTxt0(a), r = V2.troRes ? V2.troRes(a) : null; return r ? t + ' · 🏆 ' + V2.troTxt(r) : t; };
V2.apTitre = x => { const l = x.prises; if (!l.length) return 'Sortie sans prise'; if (l.length === 1) return V2.apAnTxt(l[0]); const m = {}; l.forEach(a => { m[a.sp] = (m[a.sp] || 0) + 1; }); return l.length + ' prises : ' + Object.keys(m).map(k => m[k] + ' ' + k).join(', '); };
V2.apDraw = () => {
  const d = document.getElementById('v2-ap'); if (!d) return; const A = V2.ap, e = V2.esc;
  if (A.view === 'form') return V2.apForm(d);
  const cur = V2.apCur(), pr = V2.apPrises(), bt = V2.apBattue(), tot = pr.length + bt.length, y = V2.apSeason(V2.apToday());
  const tab = (k, n) => `<button type="button" data-ap="${k}" aria-pressed="${A.view === k}" style="flex:1;min-height:42px;border:0;border-radius:12px;font-weight:800;font-size:13px;background:${A.view === k ? '#153b2e' : 'transparent'};color:${A.view === k ? '#fff' : '#4B5B54'}">${n}</button>`;
  const pct = tot ? Math.round(bt.length / tot * 100) : 0;
  const hero = `${V2.apFiltreHtml ? V2.apFiltreHtml() : ''}<div style="background:linear-gradient(135deg,#153B2E,#235946);color:#fff;border-radius:20px;padding:16px;border:2px solid #D9C9A0"><div style="display:flex;align-items:center;gap:14px"><div style="font-size:46px;font-weight:800;line-height:1;color:#F6D58E" data-cnt="${tot}">${tot}</div><div style="flex:1"><div style="font-size:15px;font-weight:800">Prélèvement${tot > 1 ? 's' : ''} au total</div><div style="font-size:12px;color:#BFD8CC">Saison ${y}-${y + 1}</div></div></div>${tot ? `<div style="display:flex;height:8px;border-radius:99px;overflow:hidden;background:rgba(255,255,255,.18);margin:12px 0 8px"><span style="width:${pct}%;background:#E8A04C"></span><span style="flex:1;background:#7CC7A0"></span></div>` : '<div style="height:10px"></div>'}<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800"><span><span style="color:#E8A04C">●</span> ${bt.length} en battue</span><span><span style="color:#7CC7A0">●</span> ${pr.length} personnel${pr.length > 1 ? 's' : ''}</span></div></div>`;
  let corps = '';
  if (A.view === 'bagues') corps = V2.apBagHtml();
  else if (A.view === 'papiers') corps = V2.papHtml();
  else if (A.view === 'liste') {
    const l = cur.slice().sort((a, b) => (b.date + b.heure).localeCompare(a.date + a.heure));
    corps = (l.map(x => `<button type="button" data-ap="voir" data-id="${e(x.id)}" style="display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:#fff;border:1px solid #E3DCC8;border-radius:16px;padding:10px;margin-bottom:8px">${x.photo ? `<img src="${e(x.photo)}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:12px;flex:none">` : `<span style="width:56px;height:56px;border-radius:12px;background:${x.prises.length ? '#dcfce7' : '#EDE9DD'};display:flex;align-items:center;justify-content:center;font-size:24px;flex:none">${x.prises.length ? '🎯' : '👣'}</span>`}<span style="flex:1;min-width:0"><b style="display:block;font-size:14px;color:#13251e">${e(V2.apTitre(x))}${x.prises.some(a => a.bague || a.bracelet) ? ' 🏷' : ''}</b><span style="display:block;font-size:12px;color:#4B5B54">${e(fd(x.date))}${x.heure ? ' à ' + e(x.heure) : ''} · ${e(x.mode)}${x.lieu ? ' · 📍 ' + e(x.lieu) : ''}</span>${x.trace ? `<span style="display:block;font-size:11.5px;font-weight:800;color:#9A3412;margin-top:2px">〰 ${e(V2.gpxResume(x.trace))}</span>` : ''}<span style="display:block;font-size:11.5px;color:#6b7a72;margin-top:2px">${e(V2.apCond(x))}</span></span><span style="color:#153b2e;font-weight:800">›</span></button>`).join('') || '<div class="sheet text-sm text-slate-600 text-center">Aucune sortie notée pour le moment.</div>');;
  } else {
    const G = V2.apGroupes(bt, pr), td = (v, c = '') => `<td style="text-align:center;padding:9px 4px;font-size:15px;font-weight:800;color:${v ? '#13251e' : '#9aa59f'};${c}">${v}</td>`, th = (x, al) => `<th scope="col" style="text-align:${al};padding:6px 4px;font-size:11px;font-weight:800;color:#4B5B54">${x}</th>`, g = 'background:#FBF3DF;';
    const ico = { 'Sangliers': '🐗', 'Cervidés': '🦌', 'Isards & mouflons': '🐐🐏', 'Autres': '•' };
    const bloc = x => { const seul = x.rows.length === 1 && (x.g === 'Sangliers' || x.g === 'Autres');
      const tete = `<tr style="border-top:2px solid #D9C9A0;background:#F3EEDF"><td style="padding:10px 6px;font-size:14.5px;font-weight:800;color:#153b2e"><span style="display:flex;align-items:center;gap:8px"><span style="font-size:21px;line-height:1;white-space:nowrap;flex:none">${ico[x.g]}</span><span>${e(seul ? x.rows[0][0] === 'Sanglier' ? 'Sangliers' : x.rows[0][0] : x.g)}</span></span></td>${td(x.b, 'color:#153b2e')}${td(x.p, 'color:#153b2e')}${td(x.b + x.p, g + 'color:#153b2e;font-size:16px')}</tr>`;
      return tete + (seul ? '' : x.rows.map(([f, b, p]) => `<tr style="border-top:1px solid #EAE3D2"><td style="padding:8px 6px 8px 22px;font-size:13.5px;font-weight:700;color:#4B5B54">${V2.spIco(f)}${e(f)}</td>${td(b, 'font-size:14px;font-weight:700')}${td(p, 'font-size:14px;font-weight:700')}${td(b + p, g + 'font-size:14px')}</tr>`).join('')); };
    corps = `<div class="sheet"><div class="font-display font-extrabold text-sm text-[#13251e]" style="margin-bottom:4px">Par espèce</div>${G.length ? `<table style="width:100%;border-collapse:collapse"><thead><tr>${th('Espèce', 'left')}${th('Battue', 'center')}${th('Perso', 'center')}${th('Total', 'center')}</tr></thead><tbody>${G.map(bloc).join('')}<tr style="border-top:2px solid #153b2e"><td style="padding:10px 6px;font-size:14px;font-weight:800;color:#153b2e">Total général</td>${td(bt.length)}${td(pr.length)}${td(tot, g + 'font-size:17px;color:#153b2e')}</tr></tbody></table>` : '<div class="text-sm text-slate-600">Rien pour le moment. Tes tirs déclarés en battue s’ajouteront ici tout seuls.</div>'}</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:10px 0">${[[cur.length, 'Sorties perso'], [cur.filter(x => x.mode === 'Approche').length, 'Approche'], [cur.filter(x => x.mode === 'Affût').length, 'Affût']].map(([n, x]) => `<div style="background:#fff;border:1px solid #E3DCC8;border-radius:14px;padding:10px 4px;text-align:center"><div style="font-size:20px;font-weight:800;color:#13251e;line-height:1">${n}</div><div style="font-size:11px;font-weight:800;color:#4B5B54;margin-top:4px">${x}</div></div>`).join('')}</div>
    ${(() => { const ds = pr.map(a => Number(a.dist)).filter(n => n > 0); return ds.length ? `<div class="sheet" style="display:flex;justify-content:space-between;gap:8px;margin-bottom:10px"><span style="font-size:13px;font-weight:800;color:#13251e">Distance de tir moyenne</span><span style="font-size:13px;font-weight:800;color:#153b2e">${Math.round(ds.reduce((x, n) => x + n, 0) / ds.length)} m <span style="color:#4B5B54;font-weight:700">(max ${Math.max(...ds)} m)</span></span></div>` : ''; })()}
    <div class="sheet space-y-2" style="margin-bottom:10px"><div class="font-display font-extrabold text-sm text-[#13251e]">Mon bilan de saison en PDF</div><label class="flex items-center gap-2 !m-0 !normal-case !tracking-normal" style="font-size:12px;font-weight:700;color:#4B5B54"><input type="checkbox" id="ap-lieux" ${A.lieux ? 'checked' : ''}> Afficher mes lieux de chasse</label><button type="button" class="btn w-full text-xs py-2.5" data-ap="pdf" ${tot || cur.length ? '' : 'disabled'}>📄 Créer mon bilan PDF</button></div>
    ${V2.troBilan ? V2.troBilan() : ''}
    ${V2.apCondStats(cur)}
    <button type="button" class="btn btn-soft w-full text-xs py-2.5" data-ap="cal" style="margin-bottom:8px">📅 Mon calendrier : sorties et battues</button>
    <button type="button" class="btn btn-soft w-full text-xs py-2.5" data-ap="detail">Voir le détail de mes battues</button>
    <div class="sheet text-[11px] text-slate-600 space-y-2" style="margin-top:12px"><div>🔒 Tes prélèvements personnels et tes bagues restent <b>à toi seul</b> (chiffrés, sur tous tes appareils). Ils ne touchent ni la battue, ni le tableau de chasse. ${V2.csCtx() ? 'Tu les retrouves sur tous tes appareils avec ton adresse mail et ton code.' : 'Ils sont dans ce téléphone : connecte-toi avec ton adresse mail pour les retrouver ailleurs, ou fais une sauvegarde.'}</div>
    <div class="flex gap-2"><button type="button" class="btn btn-soft text-xs py-2 flex-1" data-ap="sauver" ${A.list.length || A.bag.length ? '' : 'disabled'}>💾 Sauvegarder</button><label class="btn btn-soft text-xs py-2 flex-1 text-center cursor-pointer !m-0 !normal-case">📂 Restaurer<input type="file" accept=".json,application/json" class="hidden" id="ap-rest"></label></div>
    <div><b>Rappel :</b> ce carnet ne remplace pas les déclarations obligatoires (plan de chasse, bracelet, demandes de ta société ou de la fédération).</div></div>`;
  }
  d.innerHTML = V2.apShell('📖 Mon Carnet d’Or', `${A.err ? '<div class="sheet text-xs font-bold text-[#b91c1c]">La mémoire de ce téléphone n’est pas accessible (navigation privée ?). Rien ne peut être enregistré.</div>' : ''}${hero}
    ${V2.papRappel()}
    <button type="button" class="btn btn-accent w-full py-3" style="margin:12px 0" data-ap="nouveau" ${A.err ? 'disabled' : ''}>＋ Ajouter un prélèvement ou une sortie</button>
    <button type="button" class="btn btn-soft w-full py-2.5 text-sm" style="margin:-4px 0 12px" onclick="V2.ventOuvrir()">🌬 Mon cône de vent : par où approcher</button>
    <div style="display:flex;gap:4px;background:#EDE9DD;border-radius:15px;padding:4px;margin-bottom:10px">${tab('bilan', 'Bilan perso')}${tab('liste', 'Sorties (' + cur.length + ')')}${tab('bagues', 'Bagues')}${tab('papiers', 'Fédération')}</div>${A.view === 'liste' ? '<button type="button" class="btn btn-soft w-full text-sm py-2.5" style="margin-bottom:10px" data-ap="cal">📅 Voir mes sorties et battues sur le calendrier</button>' : ''}${corps}`);
};
V2.apRedraw = () => { const b = document.getElementById('ap-box'), y = b ? b.scrollTop : 0; V2.apDraw(); const c = document.getElementById('ap-box'); if (c) c.scrollTop = y; };
V2.apDraftKey = () => 'acca_ap_draft|' + V2.ap.key;
V2.apNew = () => { const n = new Date(); return { id: '', date: V2.apToday(), heure: String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'), mode: 'Approche', prise: true, prises: [V2.apAnimal()], act: 0, lieu: '', note: '', photo: '' }; };
// bagues encore libres pour cet animal, en comptant les autres animaux de la même sortie
V2.apFree = (b, i) => { const x = V2.ap.draft; return b.nb - V2.ap.list.filter(y => y.id !== x.id).reduce((n, y) => n + y.prises.filter(a => a.bague === b.id).length, 0) - x.prises.filter((a, k) => k !== i && a.bague === b.id).length; };
V2.apAnForm = (a, i) => {
  const x = V2.ap.draft, e = V2.esc, spx = V2.apSp.includes(a.sp) ? a.sp : 'Autre', cats = V2.apCat[spx] || ['Mâle', 'Femelle', 'Jeune'], bs = V2.ap.bag.filter(b => b.id === a.bague || (b.saison === V2.apSeason(x.date) && V2.apFree(b, i) > 0));
  return `<div class="space-y-3" style="border:2px solid #153b2e;border-radius:16px;padding:12px;background:#fff"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:14px;color:#153b2e">Animal ${i + 1}</b>${x.prises.length > 1 ? '<button type="button" class="btn btn-soft text-xs py-2 px-3" data-ap="an-moins">Retirer</button>' : ''}</div>
    <div><label>Espèce</label><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${V2.apSp.map(v => `<button type="button" data-ap-sp="${e(v)}" aria-pressed="${v === spx}" style="min-height:44px;border-radius:12px;padding:4px;font-weight:800;font-size:13px;border:2px solid ${v === spx ? '#C2410C' : '#d9d1c1'};background:${v === spx ? '#FFF1E6' : '#fff'};color:${v === spx ? '#9A3412' : '#13251e'}">${V2.spIco(v)}${e(v)}</button>`).join('')}</div>${spx === 'Autre' ? `<input class="in text-sm mt-2" data-an="sp" maxlength="40" placeholder="Quelle espèce ?" value="${e(a.sp === 'Autre' ? '' : a.sp)}">` : ''}</div>
    ${cats.length ? `<div><label>Animal</label><div style="display:flex;gap:6px">${cats.map(v => `<button type="button" data-ap-sx="${e(v)}" aria-pressed="${a.sexe === v}" style="flex:1;min-height:44px;border-radius:12px;font-weight:800;font-size:13px;border:2px solid ${a.sexe === v ? '#153b2e' : '#d9d1c1'};background:${a.sexe === v ? '#153b2e' : '#fff'};color:${a.sexe === v ? '#fff' : '#13251e'}">${e(v)}</button>`).join('')}</div></div>` : ''}
    ${bs.length ? `<div><label>Ma bague utilisée</label><select class="in text-sm" data-an="bague"><option value="">Aucune</option>${bs.map(b => `<option value="${e(b.id)}" ${b.id === a.bague ? 'selected' : ''}>${e(V2.apBagName(b))} (reste ${Math.max(0, V2.apFree(b, i))})</option>`).join('')}</select></div>` : ''}
    <div class="grid grid-cols-2 gap-2"><div><label>Poids (kg)</label><input class="in text-sm" inputmode="decimal" data-an="poids" maxlength="6" value="${e(a.poids)}"></div><div><label>Distance de tir (m)</label><input class="in text-sm" inputmode="numeric" data-an="dist" maxlength="4" placeholder="Ex. 120" value="${e(a.dist || '')}"></div></div><div><label>N° de bague</label><input class="in text-sm" data-an="bracelet" maxlength="30" value="${e(a.bracelet)}"></div>${V2.troBloc ? V2.troBloc(a, i) : ''}</div>`;
};
V2.apForm = d => {
  const x = V2.ap.draft, e = V2.esc, seg = (k, opts) => `<div style="display:flex;gap:6px">${opts.map(([v, n]) => `<button type="button" data-ap-set="${k}" data-v="${e(v)}" style="flex:1;min-height:44px;border-radius:12px;font-weight:800;font-size:13px;border:2px solid ${String(x[k]) === v ? '#153b2e' : '#d9d1c1'};background:${String(x[k]) === v ? '#153b2e' : '#fff'};color:${String(x[k]) === v ? '#fff' : '#13251e'}">${n}</button>`).join('')}</div>`;
  const top = document.getElementById('ap-box') ? document.getElementById('ap-box').scrollTop : 0;
  const an = x.prise ? x.prises.map((a, i) => i === x.act ? V2.apAnForm(a, i) : `<button type="button" data-ap-act="${i}" style="display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:1px solid #d9d1c1;border-radius:14px;background:#F6F2E8;padding:11px 12px"><b style="flex:1;font-size:13px;color:#13251e">${i + 1}. ${e(V2.apAnTxt(a))}${a.bague || a.bracelet ? ' 🏷' : ''}</b><span style="font-size:12px;font-weight:800;color:#153b2e">Modifier</span></button>`).join('') + `<button type="button" class="btn btn-soft w-full text-xs py-2.5" data-ap="an-plus">＋ Ajouter un autre animal</button>` : '';
  d.innerHTML = V2.apShell(x.id ? 'Modifier' : 'Nouvelle sortie', `<div class="sheet space-y-3">
    ${seg('prise', [['true', '🎯 Prélèvement'], ['false', '👣 Sortie sans prise']])}
    ${seg('mode', [['Approche', 'Approche'], ['Affût', 'Affût'], ['Autre chasse', 'Autre']])}
    <div class="grid grid-cols-2 gap-2"><div><label>Date</label><input type="date" class="in text-sm" data-ap-f="date" max="${V2.apToday()}" value="${e(x.date)}"></div><div><label>Heure</label><input type="time" class="in text-sm" data-ap-f="heure" value="${e(x.heure)}"></div></div>
    <div style="font-size:12.5px;font-weight:700;color:#153b2e;background:#EEF3EC;border-radius:10px;padding:8px 10px">${e(V2.apCond(x))}${x.meteo ? '' : ' · la météo s’ajoute à l’enregistrement'}</div>
    <div><label>Lieu</label><input class="in text-sm" data-ap-f="lieu" maxlength="80" placeholder="Ex. Col de Jau, lisière nord" value="${e(x.lieu)}"></div>
    ${x.prise ? `<div class="font-display font-extrabold text-sm text-[#13251e]">Animaux prélevés (${x.prises.length})</div>` + an : ''}
    <div><label>Note</label><textarea class="in text-sm" rows="3" data-ap-f="note" maxlength="600" placeholder="Vent, distance, ce que tu as vu…">${e(x.note)}</textarea></div>
    ${V2.gpxBloc(x)}
    ${x.photo ? `<img src="${e(x.photo)}" alt="Photo" style="width:100%;border-radius:14px">` : ''}
    <div class="flex gap-2"><label class="btn btn-soft text-xs py-2.5 flex-1 text-center cursor-pointer !m-0 !normal-case">📷 ${x.photo ? 'Changer la photo' : 'Ajouter une photo'}<input type="file" accept="image/*" class="hidden" id="ap-photo"></label>${x.photo ? '<button type="button" class="btn btn-soft text-xs py-2.5" data-ap="sansphoto">Retirer</button>' : ''}</div>
    <div id="ap-err" class="text-xs font-bold text-[#b91c1c]"></div>
    <button type="button" class="btn btn-accent w-full py-3" data-ap="enregistrer">Enregistrer</button>
    ${x.id ? '<button type="button" class="btn btn-danger w-full text-xs py-2.5" data-ap="supprimer">Supprimer cette sortie</button>' : ''}</div>`, true);
  document.getElementById('ap-box').scrollTop = top;
  if (x.trace) setTimeout(() => V2.gpxCarte('ap-trace-map', x.trace), 30);
};
V2.apKeep = () => { try { const x = V2.ap.draft; if (x && !x.id) localStorage.setItem(V2.apDraftKey(), JSON.stringify({ ...x, photo: '' })); } catch (e) {} };
V2.apDropDraft = () => { try { localStorage.removeItem(V2.apDraftKey()); } catch (e) {} };
V2.apImg = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); const k = Math.min(1, 1100 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.72)); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });
V2.apAnimal = () => ({ sp: 'Sanglier', sexe: '', poids: '', dist: '', bague: '', bracelet: '' });
V2.apAnClean = a => { const c = (v, n) => String(v == null ? '' : v).slice(0, n); return { sp: c(a && a.sp, 40).trim() || 'Autre', sexe: a && V2.apCats.includes(a.sexe) ? a.sexe : '', poids: c(a && a.poids, 6), dist: /^\d{1,4}$/.test(String((a && a.dist) || '')) ? String(Number(a.dist)) : '', bague: a && /^bg_\w{6,40}$/.test(a.bague || '') ? a.bague : '', bracelet: c(a && a.bracelet, 30), ...(a && a.tro && V2.troClean ? { tro: V2.troClean(a.tro) } : {}) }; };
V2.apClean = x => { // sauvegarde ou ancienne version : on ne garde que des champs connus
  if (!x || typeof x !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return null; const c = (v, n) => String(v == null ? '' : v).slice(0, n);
  const l = Array.isArray(x.prises) ? x.prises.filter(a => a && typeof a === 'object') : x.prise ? [x] : [];
  return { id: /^ap_[\w]{6,40}$/.test(x.id) ? x.id : 'ap_' + Date.now() + Math.random().toString(36).slice(2, 8), date: x.date, heure: /^\d{2}:\d{2}$/.test(x.heure) ? x.heure : '', mode: ['Affût', 'Autre chasse'].includes(x.mode) ? x.mode : 'Approche', prises: l.slice(0, 30).map(V2.apAnClean), lieu: c(x.lieu, 80), note: c(x.note, 600), photo: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.photo || '') ? x.photo : '', meteo: V2.apMeteoClean(x.meteo), trace: V2.gpxClean(x.trace), maj: Number(x.maj) || 0, ...(x.pos && isFinite(+x.pos.lat) && isFinite(+x.pos.lng) && Math.abs(+x.pos.lat) <= 90 ? { pos: { lat: +(+x.pos.lat).toFixed(6), lng: +(+x.pos.lng).toFixed(6) } } : {}) };
};
V2.apStore = async list => { await V2.apWrite(V2.ap.key, list); V2.ap.list = list; V2.apHomePaint(); };
V2.apSave = async () => {
  const x = V2.ap.draft, say = m => { const b = document.getElementById('ap-err'); if (b) b.textContent = m; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return say('Choisis une date.'); if (x.date > V2.apToday()) return say('La date est dans le futur.');
  const l = x.prise ? x.prises.map(a => ({ ...a, sp: a.sp.trim(), poids: String(a.poids).trim().replace(',', '.'), dist: String(a.dist || '').trim().replace(/\s*m$/i, '') })) : [];
  const stop = (i, m) => { if (x.act !== i) { x.act = i; V2.apDraw(); } say((l.length > 1 ? 'Animal ' + (i + 1) + ' : ' : '') + m); };
  for (let i = 0; i < l.length; i++) { const a = l[i]; if (!a.sp || a.sp === 'Autre') return stop(i, 'précise l’espèce.'); if (a.poids && !(Number(a.poids) > 0 && Number(a.poids) < 500)) return stop(i, 'vérifie le poids.'); if (a.dist && !(/^\d{1,4}$/.test(a.dist) && Number(a.dist) >= 1 && Number(a.dist) <= 1500)) return stop(i, 'vérifie la distance, en mètres.'); a.poids = a.poids.replace('.', ','); }
  const c = V2.apClean({ ...x, prises: l, maj: Date.now() });
  try { await V2.apStore(V2.ap.list.filter(y => y.id !== c.id).concat(c)); } catch (e) { return say('Enregistrement impossible : mémoire du téléphone pleine ou bloquée.'); }
  if (!x.id) V2.apDropDraft(); V2.ap.draft = null; V2.ap.view = 'liste'; V2.apDraw(); if (c.prises.length && !x.id) V2.bravo(); V2.toast('✓ Enregistré dans ton carnet');
  if (!c.meteo || (x.date0 && x.date0 !== c.date) || (x.heure0 !== undefined && x.heure0 !== c.heure)) V2.apMeteoFill(c.id, true);
};
V2.apShare = async f => {
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: f.name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
// PDF fabriqué sur le téléphone, sans internet : chaque page A4 est dessinée puis placée dans le fichier
V2.apPdfFile = (pages, nom) => {
  const en = new TextEncoder(), parts = [], pos = []; let len = 0; const add = x => { const b = typeof x === 'string' ? en.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, f) => { pos[n] = len; add(n + ' 0 obj\n'); f(); add('\nendobj\n'); };
  add('%PDF-1.4\n'); obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>')); obj(2, () => add('<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] >>'));
  pages.forEach((c, i) => {
    const n = 3 + i * 3, bin = atob(c.toDataURL('image/jpeg', 0.88).split(',')[1]), img = Uint8Array.from(bin, x => x.charCodeAt(0)), st = 'q 595 0 0 842 0 0 cm /I Do Q';
    obj(n, () => add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I ' + (n + 1) + ' 0 R >> >> /Contents ' + (n + 2) + ' 0 R >>'));
    obj(n + 1, () => { add('<< /Type /XObject /Subtype /Image /Width ' + c.width + ' /Height ' + c.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + img.length + ' >>\nstream\n'); add(img); add('\nendstream'); });
    obj(n + 2, () => add('<< /Length ' + st.length + ' >>\nstream\n' + st + '\nendstream'));
  });
  const x = len, tot = 3 + pages.length * 3; add('xref\n0 ' + tot + '\n0000000000 65535 f \n'); for (let n = 1; n < tot; n++) add(String(pos[n]).padStart(10, '0') + ' 00000 n \n'); add('trailer\n<< /Size ' + tot + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF');
  return new File(parts, nom, { type: 'application/pdf' });
};
V2.apPdf = () => {
  const W = 1240, H = 1754, M = 80, me = getCurrentHunter(), y0 = V2.apSeason(V2.apToday()), sais = y0 + '-' + (y0 + 1), lieux = Boolean(V2.ap.lieux), cur = V2.apCur().slice().sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure)), pr = V2.apPrises(), bt = V2.apBattue().slice().sort((a, b) => String(a.date).localeCompare(String(b.date))), tot = pr.length + bt.length, pages = []; let g, y;
  const F = (s, w = 500) => { g.font = w + ' ' + s + 'px "Plus Jakarta Sans","DM Sans",system-ui,sans-serif'; }, T = (s, x, yy, o = {}) => { F(o.s || 26, o.w || 500); g.fillStyle = o.c || '#13251e'; g.textAlign = o.a || 'left'; let v = String(s); if (o.m && g.measureText(v).width > o.m) { while (v.length > 1 && g.measureText(v + '…').width > o.m) v = v.slice(0, -1); v += '…'; } g.fillText(v, x, yy); };
  const box = (x, yy, w, h, rad, c) => { g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(x, yy, w, h, rad); else g.rect(x, yy, w, h); g.fill(); };
  const wrap = (s, m, sz, w) => { F(sz, w); const out = []; let l = ''; String(s).split(' ').forEach(k => { const n = l ? l + ' ' + k : k; if (g.measureText(n).width > m && l) { out.push(l); l = k; } else l = n; }); if (l) out.push(l); return out; };
  const page = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); pages.push(c); y = 100; }, need = h => { if (y + h > H - 110) { page(); return true; } return false; };
  const titre = s => { need(120); y += 34; T(s, M, y, { s: 32, w: 800, c: '#153b2e' }); y += 14; box(M, y, W - 2 * M, 4, 2, '#D9C9A0'); y += 44; };
  page(); box(0, 0, W, 250, 0, '#153B2E'); box(0, 250, W, 8, 0, '#D9C9A0');
  let tx = M; const logo = document.querySelector('img[alt="Logo Carnet d’Or"]'); try { if (logo && logo.complete && logo.naturalWidth) { g.save(); g.beginPath(); g.arc(M + 80, 125, 80, 0, 7); g.clip(); g.drawImage(logo, M, 45, 160, 160); g.restore(); tx = M + 200; } } catch (e) {}
  T('Mon Carnet d’Or', tx, 100, { s: 50, w: 800, c: '#F6D58E' }); T('Bilan de chasse · Saison ' + sais, tx, 150, { s: 30, w: 700, c: '#fff' }); T((me ? hn(me) : '') + ' · ' + getHeaderCommuneName(), tx, 196, { s: 26, w: 500, c: '#BFD8CC', m: W - tx - M }); y = 310;
  [[tot, 'Prélèvements'], [bt.length, 'En battue'], [pr.length, 'Personnels'], [cur.length, 'Sorties perso']].forEach(([n, l], i) => { const w = (W - 2 * M - 60) / 4, x = M + i * (w + 20); box(x, y, w, 150, 22, i ? '#F6F2E8' : '#FBF3DF'); T(n, x + w / 2, y + 82, { s: 60, w: 800, a: 'center', c: '#153b2e' }); T(l, x + w / 2, y + 124, { s: 23, w: 700, a: 'center', c: '#4B5B54' }); }); y += 175;
  const G = V2.apGroupes(bt, pr);
  const col = [760, 930, 1100], row = (a, o = {}) => { need(56); if (o.bg) box(M, y - 34, W - 2 * M, 52, 10, o.bg); T(a[0], M + 16, y, { s: 27, w: o.w || 700, m: 560 }); a.slice(1).forEach((v, i) => T(v, col[i], y, { s: 27, w: o.w || 700, a: 'center', c: o.c || (v ? '#13251e' : '#9aa59f') })); y += 56; };
  titre('Par espèce'); row(['Espèce', 'Battue', 'Perso', 'Total'], { w: 800, c: '#4B5B54' }); G.forEach(x => { const seul = x.rows.length === 1 && (x.g === 'Sangliers' || x.g === 'Autres'); row([seul && x.rows[0][0] === 'Sanglier' ? 'Sangliers' : seul ? x.rows[0][0] : x.g, x.b, x.p, x.b + x.p], { w: 800, bg: '#EFE8D6', c: '#153b2e' }); if (!seul) x.rows.forEach(([f, b, p]) => row(['     ' + f, b, p, b + p], { w: 500 })); }); row(['Total général', bt.length, pr.length, tot], { w: 800, bg: '#FBF3DF', c: '#153b2e' });
  const ds = pr.map(a => Number(a.dist)).filter(n => n > 0), pw = pr.map(a => Number(String(a.poids).replace(',', '.'))).filter(n => n > 0);
  if (ds.length || pw.length) { need(50); y += 8; T([ds.length ? 'Distance de tir moyenne : ' + Math.round(ds.reduce((x, n) => x + n, 0) / ds.length) + ' m (max ' + Math.max(...ds) + ' m)' : '', pw.length ? 'Plus lourd : ' + String(Math.max(...pw)).replace('.', ',') + ' kg' : ''].filter(Boolean).join('   ·   '), M + 16, y, { s: 25, w: 700, c: '#4B5B54' }); y += 40; }
  if (cur.length) { titre('Mes sorties personnelles'); cur.forEach(x => {
    const l = x.prises.length ? x.prises.map(a => V2.apAnTxt(a) + (a.bracelet ? ' · bague n° ' + a.bracelet : '')) : ['Sans prise'], ls = l.flatMap(v => wrap(v, W - 2 * M - 320, 26, 800)), ex = lieux && x.lieu ? wrap('Lieu : ' + x.lieu, W - 2 * M - 320, 23, 500) : [];
    const h = Math.max(86, (ls.length + ex.length) * 38 + 30); need(h); T(fd(x.date) + (x.heure ? ' · ' + x.heure : ''), M, y + 6, { s: 25, w: 800, m: 280 }); T(x.mode, M, y + 40, { s: 23, c: '#4B5B54' }); let k = y + 6; ls.forEach(v => { T(v, M + 310, k, { s: 26, w: 800, c: x.prises.length ? '#13251e' : '#64748b' }); k += 38; }); ex.forEach(v => { T(v, M + 310, k, { s: 23, c: '#4B5B54' }); k += 34; });
    y += h; box(M, y - 34, W - 2 * M, 2, 0, '#E3DCC8'); y += 8; }); }
  if (bt.length) { titre('Mes prélèvements en battue'); bt.forEach(k => { need(52); T(fd(k.date), M, y, { s: 25, w: 800 }); T([k.sp, k.w ? k.w + ' kg' : '', k.br ? 'bague n° ' + k.br : ''].filter(Boolean).join(' · '), M + 310, y, { s: 26, w: 700, m: W - 2 * M - 320 }); box(M, y + 18, W - 2 * M, 2, 0, '#E3DCC8'); y += 54; }); }
  const bg = V2.apBagCur(); if (bg.length) { titre('Mes bagues personnelles'); bg.forEach(b => { need(52); T(V2.apBagName(b), M, y, { s: 26, w: 700, m: 700 }); T(V2.apBagUsed(b.id) + ' utilisée(s) sur ' + b.nb + ', reste ' + V2.apBagRest(b), W - M, y, { s: 25, w: 700, a: 'right', c: '#4B5B54' }); box(M, y + 18, W - 2 * M, 2, 0, '#E3DCC8'); y += 54; }); }
  pages.forEach((c, i) => { g = c.getContext('2d'); T('Bilan personnel créé le ' + fd(V2.apToday()) + '. Ne remplace pas les déclarations obligatoires.', M, H - 50, { s: 20, c: '#64748b' }); T((i + 1) + ' / ' + pages.length, W - M, H - 50, { s: 20, w: 700, a: 'right', c: '#64748b' }); });
  return V2.apPdfFile(pages, 'bilan-chasse-' + sais + '.pdf');
};
V2.apExport = async () => {
  const me = getCurrentHunter(), nom = 'mon-carnet-dor-' + V2.apToday() + '.json', f = new File([JSON.stringify({ type: 'carnet-approche', version: 1, chasseur: me ? hn(me) : '', fait: new Date().toISOString(), sorties: V2.ap.list, bagues: V2.ap.bag, papiers: V2.ap.pap })], nom, { type: 'application/json' });
  await V2.apShare(f);
};
V2.apImport = async f => {
  let j; try { j = JSON.parse(await f.text()); if (j.type !== 'carnet-approche' || !Array.isArray(j.sorties)) throw 0; } catch (e) { return alert('Ce fichier n’est pas une sauvegarde de Mon Carnet d’Or.'); }
  const l = j.sorties.map(V2.apClean).filter(Boolean), m = new Map(V2.ap.list.map(x => [x.id, x])); let n = 0;
  l.forEach(x => { const o = m.get(x.id); if (!o || (o.maj || 0) < x.maj) { m.set(x.id, x); n++; } });
  const bm = new Map(V2.ap.bag.map(x => [x.id, x])), bl = (Array.isArray(j.bagues) ? j.bagues : []).map(V2.apBagClean).filter(Boolean); let nb = 0;
  bl.forEach(x => { const o = bm.get(x.id); if (!o || (o.maj || 0) < x.maj) { bm.set(x.id, x); nb++; } });
  const pj = j.papiers ? V2.papClean(j.papiers) : null, pn = pj && pj.maj > (V2.ap.pap.maj || 0);
  if (!l.length && !bl.length && !pn) return alert('Cette sauvegarde est vide.');
  if (!confirm((j.chasseur ? 'Sauvegarde de ' + String(j.chasseur).slice(0, 60) + '. ' : '') + n + ' sortie(s) et ' + nb + ' ligne(s) de bagues à ajouter ou mettre à jour dans ton carnet. Continuer ?')) return;
  try { await V2.apStore([...m.values()]); await V2.apBagStore([...bm.values()]); if (pn) await V2.papStore(pj); V2.apDraw(); V2.toast('✓ ' + n + ' sortie(s) restaurée(s)'); } catch (e) { alert('Restauration impossible : mémoire du téléphone pleine ou bloquée.'); }
};
document.addEventListener('click', async ev => {
  const d = document.getElementById('v2-ap'); if (!d || !d.contains(ev.target)) return; const A = V2.ap;
  const st = ev.target.closest('[data-ap-set]'); if (st) { const k = st.getAttribute('data-ap-set'), v = st.getAttribute('data-v'); A.draft[k] = k === 'prise' ? v === 'true' : v; if (k === 'prise' && A.draft.prise && !A.draft.prises.length) { A.draft.prises = [V2.apAnimal()]; A.draft.act = 0; } V2.apKeep(); return V2.apDraw(); }
  const sb = ev.target.closest('[data-ap-sp]'); if (sb) { const v = sb.getAttribute('data-ap-sp'), n = A.draft.prises[A.draft.act]; if (n.sp !== v) { n.sp = v; n.sexe = ''; } V2.apKeep(); return V2.apDraw(); }
  const sx = ev.target.closest('[data-ap-sx]'); if (sx) { const n = A.draft.prises[A.draft.act], v = sx.getAttribute('data-ap-sx'); n.sexe = n.sexe === v ? '' : v; V2.apKeep(); return V2.apDraw(); }
  const ac = ev.target.closest('[data-ap-act]'); if (ac) { A.draft.act = Number(ac.getAttribute('data-ap-act')); return V2.apDraw(); }
  const b = ev.target.closest('[data-ap]'), a = b ? b.getAttribute('data-ap') : ''; if (!a) return;
  if (a === 'fermer') V2.apClose();
  else if (a === 'bilan' || a === 'liste' || a === 'bagues' || a === 'papiers') { A.view = a; A.bd = null; V2.apRedraw(); }
  else if (a === 'detail') V2.monBilan(String(getCurrentHunter().id));
  else if (a === 'nouveau') { let x = null; try { x = JSON.parse(localStorage.getItem(V2.apDraftKey()) || 'null'); } catch (e) {} const cl = x && V2.apClean(x); A.draft = cl ? { ...V2.apNew(), ...cl, prise: x.prise !== false, prises: cl.prises.length ? cl.prises : [V2.apAnimal()], act: 0, id: '' } : V2.apNew(); A.view = 'form'; V2.apDraw(); document.getElementById('ap-box').scrollTop = 0; }
  else if (a === 'voir') { const x = A.list.find(y => y.id === b.getAttribute('data-id')); if (x) { A.draft = { ...x, date0: x.date, heure0: x.heure, prise: x.prises.length > 0, prises: x.prises.map(a => ({ ...a })), act: x.prises.length === 1 ? 0 : -1 }; A.view = 'form'; V2.apDraw(); document.getElementById('ap-box').scrollTop = 0; } }
  else if (a === 'an-plus') { if (A.draft.prises.length >= 30) return; A.draft.prises.push({ ...V2.apAnimal(), sp: A.draft.prises.length ? A.draft.prises[A.draft.prises.length - 1].sp : 'Sanglier' }); A.draft.act = A.draft.prises.length - 1; V2.apKeep(); V2.apDraw(); }
  else if (a === 'tro-on' || a === 'tro-off') { const pa = A.draft.prises[A.draft.act]; if (pa) { if (a === 'tro-on') pa.tro = pa.tro || {}; else if (!Object.values(pa.tro || {}).some(Boolean) || confirm('Retirer la cotation de ce trophée ?')) delete pa.tro; V2.apKeep(); V2.apRedraw(); } }
  else if (a === 'an-moins') { A.draft.prises.splice(A.draft.act, 1); A.draft.act = A.draft.prises.length === 1 ? 0 : -1; V2.apKeep(); V2.apDraw(); }
  else if (a === 'sansphoto') { A.draft.photo = ''; V2.apDraw(); }
  else if (a === 'enregistrer') { b.disabled = true; await V2.apSave(); b.disabled = false; }
  else if (a === 'supprimer') { if (!confirm('Supprimer cette sortie de ton carnet ?')) return; try { await V2.apStore(A.list.filter(y => y.id !== A.draft.id)); A.view = 'liste'; A.draft = null; V2.apDraw(); } catch (e) { alert('Suppression impossible : vérifie le réseau et réessaie.'); } }
  else if (a === 'sauver') V2.apExport();
  else if (a === 'cal') V2.calOpen('carnet');
  else if (a === 'gpx-sup') { if (!confirm('Retirer la trace GPX de cette sortie ?')) return; A.draft.trace = null; V2.apKeep(); V2.apDraw(); }
  else if (a === 'gpx-3d') V2.gpx3d(A.draft.trace);
  else if (a === 'pap-voir') V2.papVoir(b.getAttribute('data-k'));
  else if (a === 'pap-sup') { const k = b.getAttribute('data-k'); if (!confirm('Retirer cette photo de ton téléphone ?')) return; const ph = { ...V2.ap.pap.ph }; delete ph[k]; try { await V2.papStore({ ...V2.ap.pap, ph }); V2.apRedraw(); } catch (e) {} }
  else if (a === 'pdf') { try { await V2.apShare(V2.apPdf()); } catch (x) { alert('Le PDF n’a pas pu être créé. Réessaie.'); } }
  else if (a === 'bag-plus') { A.bd = { id: '', sp: 'Chevreuil', nb: '1', nom: '', saison: V2.apSeason(V2.apToday()) }; V2.apRedraw(); }
  else if (a === 'bag-voir') { const g = A.bag.find(y => y.id === b.getAttribute('data-id')); if (g) { A.bd = { ...g }; V2.apRedraw(); } }
  else if (a === 'bag-non') { A.bd = null; V2.apRedraw(); }
  else if (a === 'bag-ok') { const g = V2.apBagClean({ ...A.bd, maj: Date.now() }), er = document.getElementById('bg-err'); if (!g) { er.textContent = 'Indique un nombre entre 1 et 99.'; return; } try { await V2.apBagStore(A.bag.filter(y => y.id !== g.id).concat(g)); A.bd = null; V2.apRedraw(); } catch (x) { er.textContent = 'Enregistrement impossible : mémoire du téléphone pleine ou bloquée.'; } }
  else if (a === 'bag-sup') { if (!confirm('Supprimer ces bagues de ton carnet ? Les prises notées restent.')) return; try { await V2.apBagStore(A.bag.filter(y => y.id !== A.bd.id)); A.bd = null; V2.apRedraw(); } catch (x) { alert('Suppression impossible : vérifie le réseau et réessaie.'); } }
});
document.addEventListener('input', ev => { const g = ev.target.getAttribute && ev.target.getAttribute('data-bg'); if (g && V2.ap.bd) { V2.ap.bd[g] = ev.target.value; return; } const k = ev.target.getAttribute && ev.target.getAttribute('data-ap-f'); const tk = ev.target.getAttribute && ev.target.getAttribute('data-tro'); if (tk && V2.ap.draft && V2.ap.draft.prises[V2.ap.draft.act]) { const pa = V2.ap.draft.prises[V2.ap.draft.act]; pa.tro = pa.tro || {}; pa.tro[tk] = ev.target.value; V2.apKeep(); const rs = document.getElementById('tro-res'); if (rs) rs.innerHTML = V2.troResHtml(pa, V2.ap.draft.act); return; } const an = ev.target.getAttribute && ev.target.getAttribute('data-an'); if (an && V2.ap.draft && V2.ap.draft.prises[V2.ap.draft.act]) { V2.ap.draft.prises[V2.ap.draft.act][an] = ev.target.value; V2.apKeep(); return; } if (!k || !V2.ap.draft) return; V2.ap.draft[k] = ev.target.value; V2.apKeep(); });
document.addEventListener('change', async ev => {
  const x = ev.target; if (!x.closest || !x.closest('#v2-ap')) return;
  if (x.id === 'ap-lieux') { V2.ap.lieux = x.checked; return; }
  if (x.id === 'ap-rest' && x.files[0]) { const f = x.files[0]; x.value = ''; return V2.apImport(f); }
  if (x.id === 'ap-gpx' && x.files[0]) { const f = x.files[0], dr = V2.ap.draft; x.value = ''; let t; try { t = V2.gpxLire(await f.text()); } catch (er) { const b = document.getElementById('ap-err'); if (b) b.textContent = 'Fichier GPX illisible. Exporte bien ta sortie en GPX depuis l’appli de ta montre.'; return; }
    if (V2.ap.draft !== dr) return; dr.trace = t; const dd = t.deb ? V2.gpxLocal(t.deb) : null;
    if (dd && (!dr.id ? true : (dd.date !== dr.date && confirm('Ta trace date du ' + fd(dd.date) + ' à ' + dd.heure + '. Mettre cette date et cette heure à la sortie ?')))) { dr.date = dd.date; dr.heure = dd.heure; }
    V2.apKeep(); V2.apDraw(); V2.toast('✓ Trace ajoutée : ' + V2.gpxResume(t)); return; }
  const pf = x.getAttribute('data-pap-ph'); if (pf && x.files && x.files[0]) { const f = x.files[0]; x.value = ''; try { const im = await V2.apImg(f); await V2.papStore({ ...V2.ap.pap, ph: { ...V2.ap.pap.ph, [pf]: im } }); V2.apRedraw(); V2.toast('✓ Photo gardée dans ton téléphone'); } catch (e) { alert('Photo illisible ou mémoire pleine.'); } return; }
  const pc = x.getAttribute('data-pap'); if (pc) { const P = { ...V2.ap.pap }; if (pc === 'valide') { P.valide = x.checked; P.saison = V2.apSeason(V2.apToday()); if (x.checked && !P.valDate) P.valDate = V2.apToday(); } else P[pc] = x.value; try { await V2.papStore(P); V2.apRedraw(); } catch (e) { alert('Enregistrement impossible : réessaie. Si ça continue, ferme et rouvre l’application.'); } return; }
  if (x.id === 'ap-photo' && x.files[0]) { const dr = V2.ap.draft; try { const p = await V2.apImg(x.files[0]); if (V2.ap.draft === dr) { dr.photo = p; V2.apDraw(); } } catch (e) { const b = document.getElementById('ap-err'); if (b) b.textContent = 'Photo illisible.'; } }
});
