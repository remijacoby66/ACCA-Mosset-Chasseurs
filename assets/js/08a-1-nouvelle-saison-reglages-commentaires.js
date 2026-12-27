// ---------- Boutons d'accès ----------
// bouton rond sur la carte (chef et chasseur)
/* v528 : boussole et vue camera retirees de l'appli a la demande de Remi (25/12/2026) ; le code V2.bs / V2.ar reste, sans bouton */

// v387 : petite icône en relief de la boussole, à côté de la date dans la rubrique de la journée
V2.bsIco = () => `<button type="button" class="bs-ico" onclick="V2.bsOpen()" aria-label="Boussole de sécurité" title="Boussole de sécurité"><span class="bs-ico-f"><img src="images/icones/boussole.webp${typeof IMG_V !== 'undefined' ? IMG_V : ''}" alt="" draggable="false"></span><span class="bs-ico-t">Boussole</span></button>`;

// ===================== v389 : assistant « Nouvelle saison » =====================
// Chasseurs : reconduits par défaut ; ceux qu'on décoche sont MASQUÉS (s.huntersMasques) : plus de connexion, plus dans les listes,
// mais leur historique reste et on peut les réactiver. Effacés pour de bon au bout de 3 saisons (règle de conservation).
V2.NS = null;
V2.nsIso = (iso, dy) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? (Number(m[1]) + dy) + '-' + m[2] + '-' + m[3] : ''; };
V2.nsOuvrir = () => {
  if (!V2.estChef()) return alert('Réservé au chef de battue.');
  const cur = String(s.seasonLabel || '').trim(), m = cur.match(/^(\d{4})\s*[-/]\s*(\d{4})$/);
  const garder = {}; (s.hunters || []).forEach(h => { if (h) garder[String(h.id)] = true; });
  V2.NS = { e: 1, cur, label: m ? (Number(m[1]) + 1) + '-' + (Number(m[2]) + 1) : '', deb: V2.nsIso(s.season, 1) || '', fin: V2.nsIso(s.seasonEnd, 1) || '', garder, react: {}, docs: true, quotas: 'reprendre' };
  V2.nsRendu();
};
V2.nsLire = () => { const N = V2.NS; if (!N) return; const v = id => { const e = document.getElementById(id); return e ? e.value : undefined; }; if (v('ns-label') !== undefined) N.label = v('ns-label').trim(); if (v('ns-deb') !== undefined) N.deb = v('ns-deb'); if (v('ns-fin') !== undefined) N.fin = v('ns-fin'); };
V2.nsAller = d => { const N = V2.NS; V2.nsLire(); if (d > 0 && N.e === 1) { if (!N.label) return alert('Donnez un nom à la nouvelle saison (ex. 2027-2028).'); if (!N.deb || !N.fin || N.fin <= N.deb) return alert('Vérifiez les dates : la fermeture doit être après l’ouverture.'); } N.e = Math.max(1, Math.min(5, N.e + d)); V2.nsRendu(); };
V2.nsRendu = () => {
  const N = V2.NS; if (!N) return; const E2 = V2.esc;
  const fr = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const pas = ['Dates', 'Chasseurs', 'Documents', 'Plan de chasse', 'Valider'];
  const masq = s.huntersMasques || [], nGarde = Object.values(N.garder).filter(Boolean).length, nMasque = (s.hunters || []).length - nGarde, nReact = Object.values(N.react).filter(Boolean).length;
  let corps = '';
  if (N.e === 1) corps = `<div class="text-sm text-slate-700 leading-snug">La saison <b>${E2(N.cur || 'en cours')}</b> sera rangée dans l’historique, puis la nouvelle s’ouvrira. Vos zones, postes et points d’intérêt sont gardés.</div>
    <label>Nom de la nouvelle saison</label><input id="ns-label" class="in font-bold" value="${E2(N.label)}" placeholder="Ex. 2027-2028">
    <div class="grid grid-cols-2 gap-2"><div><label>Ouverture</label><input id="ns-deb" type="date" class="in font-bold" value="${E2(N.deb)}"></div><div><label>Fermeture</label><input id="ns-fin" type="date" class="in font-bold" value="${E2(N.fin)}"></div></div>
    <div class="text-[11px] text-slate-500">Les dates servent aux bilans et au plan de chasse. Vérifiez-les avec l’arrêté préfectoral de la saison.</div>`;
  else if (N.e === 2) corps = `<div class="text-sm text-slate-700 leading-snug">Décochez ceux qui ne reviennent pas. Ils sont <b>masqués</b>, pas supprimés : ils ne peuvent plus se connecter et sortent des listes, mais leur historique reste et vous pouvez les réactiver plus tard.</div>
    <div class="flex gap-2"><button type="button" class="btn btn-soft text-xs py-1.5 px-3" onclick="(s.hunters||[]).forEach(h=>{if(h)V2.NS.garder[String(h.id)]=true});V2.nsRendu()">Tout cocher</button><button type="button" class="btn btn-soft text-xs py-1.5 px-3" onclick="(s.hunters||[]).forEach(h=>{if(h&&!V2.nsChef(h))V2.NS.garder[String(h.id)]=false});V2.nsRendu()">Tout décocher</button></div>
    <div class="space-y-1 max-h-[45vh] overflow-y-auto">${(s.hunters || []).filter(Boolean).slice().sort((a, b) => hn(a).localeCompare(hn(b))).map(h => { const id = String(h.id), chef = V2.nsChef(h); return `<label class="sheet-alt flex items-center gap-3 !m-0 cursor-pointer"><input type="checkbox" class="w-5 h-5" ${N.garder[id] ? 'checked' : ''} ${chef ? 'disabled' : ''} onchange="V2.NS.garder['${E2(id)}']=this.checked;V2.nsRendu()"><span class="flex-1 min-w-0"><b class="text-sm">${E2(hn(h))}</b>${chef ? ' <span class="text-[11px] text-[#235946] font-extrabold">· chef</span>' : ''}</span><span class="text-[11px] font-extrabold ${N.garder[id] ? 'text-[#15803d]' : 'text-[#9a470e]'}">${N.garder[id] ? 'Reconduit' : 'Masqué'}</span></label>`; }).join('')}</div>
    ${masq.length ? `<div class="font-extrabold text-sm text-[#13251e] pt-1">Déjà masqués (${masq.length})</div><div class="space-y-1">${masq.filter(Boolean).map(h => `<label class="sheet-alt flex items-center gap-3 !m-0 cursor-pointer"><input type="checkbox" class="w-5 h-5" ${N.react[String(h.id)] ? 'checked' : ''} onchange="V2.NS.react['${E2(String(h.id))}']=this.checked;V2.nsRendu()"><span class="flex-1 text-sm">${E2(hn(h))}</span><span class="text-[11px] font-extrabold text-slate-500">${N.react[String(h.id)] ? 'Réactivé' : 'Reste masqué'}</span></label>`).join('')}</div>` : ''}
    <div class="text-xs font-extrabold text-[#13251e]">${nGarde} reconduit${nGarde > 1 ? 's' : ''} · ${nMasque} masqué${nMasque > 1 ? 's' : ''}${nReact ? ' · ' + nReact + ' réactivé' + (nReact > 1 ? 's' : '') : ''}</div>`;
  else if (N.e === 3) corps = `<div class="text-sm text-slate-700 leading-snug">À chaque saison, la validation annuelle du permis et l’assurance sont à renouveler.</div>
    <label class="sheet-alt flex items-start gap-3 !m-0 cursor-pointer"><input type="checkbox" class="w-5 h-5 mt-0.5" ${N.docs ? 'checked' : ''} onchange="V2.NS.docs=this.checked;V2.nsRendu()"><span class="text-sm"><b>Demander à chaque chasseur reconduit de mettre à jour sa validation et son assurance</b><br><span class="text-xs text-slate-600">Un rappel s’affiche sur son accueil jusqu’à ce qu’il enregistre ses nouveaux documents. Vous voyez qui est à jour dans Équipe.</span></span></label>`;
  else if (N.e === 4) { const t = (s.tags || []).filter(Boolean); corps = `<div class="text-sm text-slate-700 leading-snug">Les prélèvements et les bagues repartent à zéro. Pour les attributions (${typeof gSources === 'function' && gSources().length ? V2.esc(gSrcList(', ')) : 'statuts du plan de chasse'}) :</div>
    ${[['reprendre', 'Reprendre celles de l’an dernier', 'Vous les corrigerez ensuite dans Gibier si besoin.'], ['zero', 'Les remettre à zéro', 'Vous saisirez les nouvelles attributions dans Gibier.']].map(([k, a, b]) => `<label class="sheet-alt flex items-start gap-3 !m-0 cursor-pointer"><input type="radio" name="ns-q" class="w-5 h-5 mt-0.5" ${N.quotas === k ? 'checked' : ''} onchange="V2.NS.quotas='${k}';V2.nsRendu()"><span class="text-sm"><b>${a}</b><br><span class="text-xs text-slate-600">${b}</span></span></label>`).join('')}
    ${t.length ? `<div class="text-xs text-slate-600">Espèces : ${t.map(x => E2(x.l || x.c) + ' (' + (Number(x.q) || 0) + (x.o ? ' + ' + x.o : '') + ')').join(', ')}</div>` : ''}`; }
  else {
    corps = `<div class="text-sm text-slate-700 leading-snug">Vérifiez avant de valider :</div>
    <div class="sheet-alt text-sm space-y-1 !m-0"><div>📅 <b>${E2(N.label)}</b> : du ${fr(N.deb)} au ${fr(N.fin)}</div><div>🗂️ La saison ${E2(N.cur || 'en cours')} va dans l’historique (${(s.kills || []).length} prélèvement${(s.kills || []).length > 1 ? 's' : ''}, ${Object.keys(s.battues || {}).length} jour${Object.keys(s.battues || {}).length > 1 ? 's' : ''} de battue)</div><div>👥 ${nGarde} chasseur${nGarde > 1 ? 's' : ''} reconduit${nGarde > 1 ? 's' : ''}${nMasque ? ', ' + nMasque + ' masqué' + (nMasque > 1 ? 's' : '') : ''}${nReact ? ', ' + nReact + ' réactivé' + (nReact > 1 ? 's' : '') : ''}</div><div>📄 ${N.docs ? 'Rappel de renouvellement des documents' : 'Pas de rappel pour les documents'}</div><div>🏷️ Attributions : ${N.quotas === 'zero' ? 'remises à zéro' : 'reprises de l’an dernier'}</div><div>🗺️ Zones, postes et points d’intérêt gardés</div></div>
    <div class="text-[11px] text-slate-500">Une sauvegarde complète est faite juste avant, sur ce téléphone (Réglages › Données de l’équipe). L’équipe reçoit une notification.</div>`;
  }
  $('mc').innerHTML = `<div class="flex items-start justify-between gap-2"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Étape ${N.e} sur 5 · ${pas[N.e - 1]}</div><h3 class="font-display font-extrabold text-lg text-[#13251e]">✨ Nouvelle saison</h3></div><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="V2.NS=null;closeModal()" aria-label="Fermer">✕</button></div>
    <div class="flex gap-1 my-2" aria-hidden="true">${pas.map((p, i) => `<div class="h-1.5 flex-1 rounded-full ${i < N.e ? 'bg-[#153b2e]' : 'bg-[#e2d6bf]'}"></div>`).join('')}</div>
    <div class="space-y-2">${corps}</div>
    <div class="flex gap-2 pt-3">${N.e > 1 ? `<button type="button" class="btn btn-soft flex-1 text-sm py-2.5" onclick="V2.nsAller(-1)">‹ Retour</button>` : ''}${N.e < 5 ? `<button type="button" class="btn flex-1 text-sm py-2.5" onclick="V2.nsAller(1)">Suivant ›</button>` : `<button type="button" class="btn btn-accent flex-1 text-sm py-2.5" onclick="V2.nsValider()">✓ Ouvrir la saison ${E2(N.label)}</button>`}</div>`;
  $('modal').classList.remove('hidden');
};
V2.nsChef = h => /chef/i.test(String((h && h.role) || '')) || Boolean(h && h.isChef) || (V2.moi() && String(V2.moi().id) === String(h && h.id));
V2.nsValider = async () => {
  const N = V2.NS; if (!N) return;
  if (!confirm('Ouvrir la saison ' + N.label + ' maintenant ?\n\nToute l’équipe passe à la nouvelle saison.')) return;
  try { await V2.svFaire('avant nouvelle saison'); } catch (e) {}
  // 1. archive de la saison qui se termine (même contenu que l'ancien bouton)
  if (!Array.isArray(s.seasonArchives)) s.seasonArchives = [];
  const curLabel = N.cur || 'Saison', dStart = s.season || '1900-01-01', dEnd = s.seasonEnd || '2999-12-31';
  const seasonKills = (s.kills || []).filter(k => k && k.date >= dStart && k.date <= dEnd);
  const boarDeclared = seasonKills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
  const battueDates = Object.keys(s.battues || {}).filter(d => d >= dStart && d <= dEnd).sort(), snap = {};
  battueDates.forEach(d => { snap[d] = JSON.parse(JSON.stringify(s.battues[d])); });
  const arch = { id: 'arch_' + Date.now(), seasonLabel: curLabel, seasonStart: dStart, seasonEnd: dEnd, archivedAt: new Date().toLocaleDateString('fr-FR'), commune: s.commune || '', boarTotal: Math.max(Number(s.boarSeasonTotal) || 0, boarDeclared), cervidTotal: seasonKills.filter(k => !stripAccents(k.sp || '').includes('sanglier')).length, battuesCount: battueDates.length, tags: JSON.parse(JSON.stringify(s.tags || [])), kills: JSON.parse(JSON.stringify(seasonKills)), battues: snap, membres: (s.hunters || []).filter(Boolean).map(h => ({ id: String(h.id), nom: hn(h) })) };
  const ix = s.seasonArchives.findIndex(a => a && a.seasonLabel === curLabel); if (ix >= 0) s.seasonArchives[ix] = arch; else s.seasonArchives.unshift(arch);
  // 2. nouvelle saison
  s.seasonLabel = N.label; s.season = N.deb; s.seasonEnd = N.fin;
  s.boarSeasonTotal = 0; s.boarReport = 0; s.kills = []; s.battues = {};
  // 3. chasseurs : masqués / réactivés
  if (!Array.isArray(s.huntersMasques)) s.huntersMasques = [];
  const partent = (s.hunters || []).filter(h => h && !N.garder[String(h.id)] && !V2.nsChef(h));
  const reviennent = s.huntersMasques.filter(h => h && N.react[String(h.id)]);
  s.hunters = (s.hunters || []).filter(h => h && !partent.includes(h)).concat(reviennent.map(h => { const o = { ...h }; delete o.masqueLe; return o; }));
  s.huntersMasques = s.huntersMasques.filter(h => h && !reviennent.includes(h)).concat(partent.map(h => ({ ...syNoDoc1(h), masqueLe: V2.jour(), masqueSaison: curLabel })));
  // 4. documents à renouveler
  if (N.docs) s.hunters.forEach(h => { if (h) h.renouv = N.label; });
  // 5. attributions
  if (N.quotas === 'zero') (s.tags || []).forEach(t => { if (!t) return; t.q = 0; t.o = 0; if (t.att && typeof t.att === 'object') Object.keys(t.att).forEach(k => { t.att[k] = 0; }); });
  window._selectedArchiveSeasonId = '';
  if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault();
  saveState({ immediate: true });
  try { V2.push && V2.push({ title: 'Nouvelle saison ' + N.label, body: 'La saison ' + N.label + ' est ouverte. Pensez à mettre à jour votre validation et votre assurance dans Mon compte.' }); } catch (e) {}
  V2.NS = null; closeModal(); renderLoginSelect(); renderAll();
  alert('✓ Saison ' + s.seasonLabel + ' ouverte. La saison ' + curLabel + ' reste consultable dans l’historique.');
};
// réactiver un chasseur masqué à tout moment
V2.nsReactiver = id => { const l = s.huntersMasques || [], h = l.find(x => x && String(x.id) === String(id)); if (!h || !confirm('Réactiver ' + hn(h) + ' ?')) return; s.huntersMasques = l.filter(x => x !== h); const o = { ...h }; delete o.masqueLe; delete o.masqueSaison; s.hunters = (s.hunters || []).concat(o); saveState(); renderLoginSelect(); renderAll(); };
V2.nsMasquer = id => { const h = (s.hunters || []).find(x => x && String(x.id) === String(id)); if (!h || V2.nsChef(h) || !confirm('Masquer ' + hn(h) + ' ?\n\nIl ne pourra plus se connecter et sortira des listes. Son historique est gardé et vous pourrez le réactiver.')) return; s.hunters = s.hunters.filter(x => x !== h); s.huntersMasques = (s.huntersMasques || []).concat({ ...syNoDoc1(h), masqueLe: V2.jour(), masqueSaison: s.seasonLabel || '' }); saveState(); renderLoginSelect(); renderAll(); };

// rappels sur l'accueil : documents à renouveler (chasseur) ; fin de saison et documents en retard (chef)
(() => {
  const h0 = V2.apHome;
  V2.apHome = () => {
    let x = '';
    try {
      const me = V2.moi(), chef = V2.estChef();
      if (me && me.renouv && !chef) x += `<button type="button" onclick="go('compte')" class="w-full text-left sheet !py-3 flex items-center gap-3" style="border-left:5px solid #b85d19"><span class="text-2xl">📄</span><span class="flex-1 min-w-0"><b class="text-sm text-[#13251e]">Saison ${V2.esc(me.renouv)} : mettez à jour vos documents</b><span class="block text-xs text-slate-600">Validation annuelle et assurance, dans Mon compte.</span></span><span class="text-xl font-extrabold text-[#9a470e]">›</span></button>`;
      if (chef) {
        const fini = s.seasonEnd && V2.apToday() > s.seasonEnd, nb = (s.hunters || []).filter(h => h && h.renouv).length;
        if (nb) x += `<button type="button" onclick="go('chef');ChiefConsole.setTab('equipe')" class="w-full text-left sheet !py-3 flex items-center gap-3" style="border-left:5px solid #b85d19"><span class="text-2xl">📄</span><span class="flex-1 min-w-0"><b class="text-sm text-[#13251e]">${nb} chasseur${nb > 1 ? 's' : ''} n’${nb > 1 ? 'ont' : 'a'} pas encore mis à jour leurs documents</b><span class="block text-xs text-slate-600">Validation annuelle et assurance de la saison ${V2.esc(s.seasonLabel || '')}.</span></span><span class="text-xl font-extrabold text-[#9a470e]">›</span></button>`;
      }
    } catch (e) {}
    return x + h0();
  };
})();
// rubrique « Chasseurs masqués » dans les données de l'équipe (chef)
(() => {
  const c0 = V2.donneesCard;
  V2.donneesCard = () => { let h = c0(); try { if (!window._donOpen) return h; const l = (s.huntersMasques || []).filter(Boolean); const bloc = `<div class="font-extrabold text-[#13251e] text-sm pt-1">👥 Chasseurs masqués</div><div class="text-slate-600 leading-snug">Ils ne peuvent plus se connecter et ne sont plus dans les listes ; leur historique est gardé.</div>${l.length ? l.map(x => `<div class="sheet-alt flex items-center justify-between gap-2"><span><b>${V2.esc(hn(x))}</b><br><span class="text-slate-500">masqué ${x.masqueLe ? 'le ' + new Date(x.masqueLe + 'T12:00:00').toLocaleDateString('fr-FR') : ''}</span></span><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.nsReactiver('${V2.esc(String(x.id))}')">Réactiver</button></div>`).join('') : '<div class="text-slate-500">Aucun chasseur masqué.</div>'}`; const k = h.lastIndexOf('</div></div>'); if (k > 0) h = h.slice(0, k) + bloc + h.slice(k); } catch (e) {} return h; };
})();
// conservation 3 saisons : les masqués partis depuis 3 saisons sont effacés pour de bon
(() => {
  const sc0 = V2.consScan;
  V2.consScan = () => { const r = sc0(); try { (s.huntersMasques || []).forEach(h => { if (h && h.masqueLe && V2.vieux(h.masqueLe) && !r.membres.some(m => m.id === String(h.id))) r.membres.push({ id: String(h.id), nom: hn(h), d: h.masqueLe, masque: true }); }); } catch (e) {} return r; };
  const ef0 = V2.membreEffacer;
  V2.membreEffacer = (hid, sil) => { const l = s.huntersMasques || []; if (l.some(x => x && String(x.id) === String(hid)) && !(s.hunters || []).some(x => x && String(x.id) === String(hid))) { const h = l.find(x => x && String(x.id) === String(hid)); s.hunters = (s.hunters || []).concat(h); s.huntersMasques = l.filter(x => x !== h); } return ef0(hid, sil); };
})();

// ===================== v389 : Réglages regroupés en 4 groupes dépliables (aucune rubrique supprimée) =====================
V2.RG = [
  ['equipe', '👥', 'Mon équipe & saison', /^(Mon équipe|Ce que Flair IA|Association & Saison|Consigne de sécurité)/],
  ['tel', '📱', 'Mon téléphone', /^(Affichage|Réglages de la carte|Carte hors réseau|Navigation|Mise à jour)/],
  ['donnees', '🛡️', 'Données & sécurité', /^(Sécurité des données|Mes données|Données de l’équipe|Sauvegardes|Données, Exports|Avancé)/],
  ['aide', '❓', 'Aide', /Aide|^Visite guidée/]
];
V2._rgOpen = V2._rgOpen || {};
V2.rgTitre = e => { const t = e.querySelector('.font-display, summary, h3, h2'); return (t ? t.textContent : e.textContent).replace(/[❓🛡️🗄️]/g, '').replace(/\s+/g, ' ').trim(); };
V2.rgFaire = root => {
  try {
    if (!root || root.classList.contains('hidden') || root.closest('.hidden')) return; // v400 : sans recalcul de mise en page
    const cartes = [...root.querySelectorAll('.sheet, .regl-sec, details')].filter(e => !e.closest('.rg-c') && !e.closest('#modal') && !e.parentElement.closest('.sheet, .regl-sec, details'));
    const parG = {}; let premier = null;
    cartes.forEach(e => { const t = V2.rgTitre(e), g = V2.RG.find(x => x[3].test(t)); if (!g) return; (parG[g[0]] = parG[g[0]] || []).push(e); if (!premier) premier = e; });
    if (!premier) return;
    let ancre = root.querySelector('.rg-wrap');
    if (!ancre) { if (Object.keys(parG).length < 2) return; ancre = document.createElement('div'); ancre.className = 'rg-wrap space-y-3'; premier.parentNode.insertBefore(ancre, premier); }
    V2.RG.forEach(([k, ic, nom]) => {
      const l = parG[k]; if (!l || !l.length) return;
      let g = ancre.querySelector('.rg-grp[data-g="' + k + '"]');
      if (!g) { const op = Boolean(V2._rgOpen[k]); g = document.createElement('div'); g.className = 'rg-grp' + (op ? ' op' : ''); g.dataset.g = k; g.innerHTML = `<button type="button" class="rg-h" aria-expanded="${op}" onclick="V2._rgOpen['${k}']=!V2._rgOpen['${k}'];this.parentNode.classList.toggle('op');this.setAttribute('aria-expanded',this.parentNode.classList.contains('op'))"><span class="rg-ic">${ic}</span><span class="rg-t"><b>${nom}</b><small></small></span><span class="rg-ch">›</span></button><div class="rg-c space-y-3"></div>`; const ordre = V2.RG.map(x => x[0]); const apres = [...ancre.children].find(x => ordre.indexOf(x.dataset.g) > ordre.indexOf(k)); ancre.insertBefore(g, apres || null); }
      const c = g.querySelector('.rg-c'); l.forEach(e => c.appendChild(e));
      if (k === 'equipe') g.querySelector('.rg-t b').textContent = c.children.length > 1 ? 'Mon équipe & saison' : 'Mon équipe';
      g.querySelector('small').textContent = k === 'aide' ? 'Visite guidée, questions fréquentes' : k === 'equipe' && c.children.length < 2 ? 'Voir ou changer d’équipe' : [...c.children].map(V2.rgTitre).map(t => t.split(' · ')[0].replace(/ ACCA.*$/, '')).join(' · ');
    });
  } catch (e) {}
};
V2.rgTout = () => { V2.rgFaire(document.getElementById('v-reglages')); try { if (typeof tab !== 'undefined' && tab === 'chef' && typeof ChiefConsole !== 'undefined' && (ChiefConsole.tab ? ChiefConsole.tab() : window._chiefTab) !== undefined) {} } catch (e) {} const r = document.getElementById('v-chef'); if (r && !r.classList.contains('hidden') && (r.querySelector('.rg-wrap') || [...r.querySelectorAll('.sheet, details')].some(e => /^(Association & Saison|Mon équipe|Sécurité des données|Affichage)/.test(V2.rgTitre(e))))) V2.rgFaire(r); }; // seulement l'onglet Réglages du chef
(() => { try { const r0 = renderAll; renderAll = function () { const x = r0.apply(this, arguments); try { V2.rgTout(); } catch (e) {} return x; }; } catch (e) {} })();
/* v465 : on regroupe tout de suite (avant l'affichage), aussi dans l'onglet Réglages du chef : sinon, à chaque mise à jour de l'écran, les rubriques s'affichaient tout ouvertes ou se refermaient */
new MutationObserver(() => { if (V2._rgEnCours) return; const r = document.getElementById('v-reglages'), c = document.getElementById('v-chef'); let chefRegl = false; try { chefRegl = c && !c.classList.contains('hidden') && ChiefConsole.getTab() === 'regl'; } catch (e) {} if ((!r || r.classList.contains('hidden')) && !chefRegl) return;
  V2._rgEnCours = true; try { V2.rgTout(); } catch (e) {} V2._rgEnCours = false; }).observe(document.body, { childList: true, subtree: true });

// v389 : chasseurs masqués affichés en gris à la fin de la liste Équipe, avec « Réactiver »
V2.nsMasquesHtml = () => { const l = (s.huntersMasques || []).filter(Boolean); if (!l.length) return ''; return `<div class="pt-2"><div class="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 mb-1.5">Masqués (${l.length}) · ne peuvent plus se connecter</div>${l.slice().sort((a, b) => hn(a).localeCompare(hn(b))).map(h => `<div class="sheet-alt flex items-center justify-between gap-2 text-xs mb-1.5" style="opacity:.6;filter:grayscale(1)"><span class="min-w-0"><b class="text-[#13251e] line-through decoration-1">${V2.esc(hn(h))}</b><br><span class="text-slate-600">Masqué${h.masqueLe ? ' le ' + new Date(h.masqueLe + 'T12:00:00').toLocaleDateString('fr-FR') : ''} · historique gardé</span></span><button type="button" class="btn btn-soft text-[11px] py-1.5 px-3 shrink-0" style="filter:none" onclick="V2.nsReactiver('${V2.esc(String(h.id))}')">Réactiver</button></div>`).join('')}</div>`; };

// ===================== v392 : commentaires sous chaque journée de battue (Historique, tous les chasseurs) =====================
V2.CJ_ICO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14.5h4.5"/></svg>';
V2.cjListe = d => Object.entries(((s.comJour || {})[d]) || {}).filter(([, c]) => c && c.txt).sort((a, b) => a[1].t - b[1].t);
V2.cjHtml = d => {
  const me = V2.moi(), chef = V2.estChef(), l = V2.cjListe(d), E2 = V2.esc;
  const dFr = new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const coul = id => { const c = ['#235946', '#9a470e', '#1d4ed8', '#7c3aed', '#b91c1c', '#0e7490', '#a16207', '#be185d']; let h = 0; String(id).split('').forEach(x => { h = (h * 31 + x.charCodeAt(0)) >>> 0; }); return c[h % c.length]; };
  const ini = n => String(n || '?').split(/\s+/).map(x => x[0] || '').join('').slice(0, 2).toUpperCase();
  const quand = t => { const m = Math.round((Date.now() - t) / 60000); if (m < 60) return m < 1 ? 'à l’instant' : 'il y a ' + m + ' min'; const h = Math.round(m / 60); if (h < 24) return 'il y a ' + h + ' h'; return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
  return `<div class="p-3 rounded-2xl bg-white border border-[#e6cfb3] space-y-2" data-cj="${E2(d)}">
    <div class="flex items-center gap-2 text-[#153b2e]"><span class="w-9 h-9 rounded-xl bg-[#f4f0e6] border border-[#e3d9c4] flex items-center justify-center shrink-0">${V2.CJ_ICO}</span><div class="min-w-0"><div class="font-extrabold text-sm text-[#13251e]">Commentaires de la journée${l.length ? ' (' + l.length + ')' : ''}</div><div class="text-[11px] text-slate-600">${E2(dFr.charAt(0).toUpperCase() + dFr.slice(1))} · matin et après-midi</div></div></div>
    ${l.length ? l.map(([id, c]) => `<div class="flex gap-2 text-[13px] leading-snug"><span class="w-7 h-7 rounded-full text-white text-[10.5px] font-extrabold flex items-center justify-center shrink-0" style="background:${coul(c.a)};overflow:hidden">${(V2.pfImg && V2.pfImg(c.a)) || E2(ini(c.n))}</span><div class="min-w-0"><b>${E2(c.n)}</b> <span class="break-words">${E2(c.txt)}</span><div class="text-[11px] text-slate-600">${E2(quand(c.t))}${me && (String(c.a) === String(me.id) || chef) ? ` · <button type="button" class="font-bold text-[#9a470e] underline" onclick="V2.cjSuppr('${E2(d)}','${E2(id)}')">supprimer</button>` : ''}</div></div></div>`).join('') : '<div class="text-[12px] text-slate-600">Pas encore de commentaire. Racontez la journée : le gibier vu, une belle poussée, un remerciement…</div>'}
    ${me ? `<div class="flex gap-1.5"><input id="cj-in-${E2(d)}" class="in !py-2 text-[13px] flex-1" maxlength="500" placeholder="Écrire un commentaire…" aria-label="Écrire un commentaire sur cette journée" onkeydown="if(event.key==='Enter'){event.preventDefault();V2.cjEnvoyer('${E2(d)}')}"><button type="button" class="btn text-xs px-3" onclick="V2.cjEnvoyer('${E2(d)}')" aria-label="Envoyer le commentaire"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button></div>` : ''}
  </div>`;
};
V2.cjEnvoyer = d => {
  const me = V2.moi(), i = document.getElementById('cj-in-' + d); if (!me || !i) return; const txt = i.value.trim().slice(0, 500); if (!txt) return;
  if (!s.comJour || typeof s.comJour !== 'object') s.comJour = {};
  if (!s.comJour[d] || typeof s.comJour[d] !== 'object') s.comJour[d] = {};
  s.comJour[d]['c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)] = { a: String(me.id), n: hn(me), t: Date.now(), txt };
  i.value = ''; saveState(); renderAll();
};
V2.cjSuppr = (d, id) => { const c = ((s.comJour || {})[d] || {})[id], me = V2.moi(); if (!c || !me || (String(c.a) !== String(me.id) && !V2.estChef())) return; if (!confirm('Supprimer ce commentaire ?')) return; delete s.comJour[d][id]; if (!Object.keys(s.comJour[d]).length) delete s.comJour[d]; saveState(); renderAll(); };
// vie privée : effacés avec le compte, et au-delà de 3 saisons
(() => {
  const ef0 = V2.membreEffacer;
  V2.membreEffacer = (hid, sil) => { const ok = ef0(hid, sil); if (ok) { try { Object.keys(s.comJour || {}).forEach(d => { Object.keys(s.comJour[d] || {}).forEach(id => { if (String((s.comJour[d][id] || {}).a) === String(hid)) delete s.comJour[d][id]; }); }); if (!sil) saveState(); } catch (e) {} } return ok; };
  const cf0 = V2.consFaire;
  V2.consFaire = async () => { try { Object.keys(s.comJour || {}).forEach(d => { if (V2.vieux(d)) delete s.comJour[d]; }); } catch (e) {} return cf0(); };
})();

