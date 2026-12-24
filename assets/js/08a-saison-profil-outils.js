// ---------- Boutons d'accès ----------
// bouton rond sur la carte (chef et chasseur)
setInterval(() => { try { const mp = document.getElementById('map'); if (!mp || document.getElementById('bs-fab')) return; const host = mp.parentElement; if (!host) return; const b = document.createElement('button'); b.id = 'bs-fab'; b.type = 'button'; b.setAttribute('aria-label', 'Boussole de sécurité'); b.title = 'Boussole de sécurité'; b.innerHTML = '🧭'; b.onclick = e => { e.stopPropagation(); V2.bsOpen(); }; host.appendChild(b); } catch (e) {} }, 2000);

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
      g.querySelector('small').textContent = k === 'aide' ? 'Visite guidée, questions fréquentes' : [...c.children].map(V2.rgTitre).map(t => t.split(' · ')[0].replace(/ ACCA.*$/, '')).join(' · ');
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

// ===================== v392 : « Carnet commun » — un lot commun de bagues personnelles (résidents), partagé entre proches =====================
// Données : <équipe>/familles/<code> = { nom, membres:{clé:{n,t}}, lots:{id:{sp,nom,nb,saison}}, util:{id:{lot,a,n,date,sp,t}} }
// Seuls les lots et leur utilisation sont partagés ; le reste de Mon Carnet d'Or reste sur le téléphone. Le chef ne le voit pas dans l'appli.
V2.FAM = null;
V2.famKey = () => 'acca_famille_' + ROOT_NAME;
V2.famCode = () => { try { return localStorage.getItem(V2.famKey()) || ''; } catch (e) { return ''; } };
V2.famMoi = () => { const m = V2.moi(); return m ? { k: V2.cleFb(m.id), n: hn(m) } : null; };
V2.famRef = (...p) => fbRef.child(['familles', V2.famCode(), ...p].join('/'));
V2.famEcoute = () => {
  const c = V2.famCode(); if (V2._famEc === c) return; try { if (V2._famRef) V2._famRef.off(); } catch (e) {} V2._famEc = c; V2.FAM = null;
  if (!c || typeof fbRef === 'undefined' || !fbRef) return;
  V2._famRef = fbRef.child('familles').child(c);
  V2._famRef.on('value', x => { V2.FAM = x.val() || null; if (!V2.FAM) { V2.FAM = { absent: true }; } else { V2.famSync(); } try { const d = document.getElementById('v2-ap'); if (d && V2.ap && V2.ap.view === 'bagues') V2.apDraw(); } catch (e) {} }, () => {});
};
setTimeout(V2.famEcoute, 2500); setInterval(V2.famEcoute, 20000);
V2.famLots = () => { const F = V2.FAM, y = V2.apSeason ? V2.apSeason(V2.apToday()) : 0; return F && F.lots ? Object.entries(F.lots).filter(([, l]) => l && (!y || Number(l.saison) === y)) : []; };
V2.famUses = (lid, sauf) => Object.entries((V2.FAM && V2.FAM.util) || {}).filter(([id, u]) => u && u.lot === lid && !(sauf && id.indexOf(sauf) >= 0));
V2.famVal = lid => 'bg_f' + V2.famCode() + '_' + lid;
V2.famDeVal = v => { const m = String(v || '').match(/^bg_f(\d{6})_(\w{4,20})$/); return m && m[1] === V2.famCode() ? m[2] : ''; };
// utilisations de MES prélèvements → envoyées dans le lot commun (ajoutées ou retirées si je change ou supprime)
V2.famSync = () => {
  try {
    const me = V2.famMoi(), F = V2.FAM; if (!me || !F || F.absent || !V2.ap || !Array.isArray(V2.ap.list) || !V2.ap.key) return;
    const voulu = {};
    V2.ap.list.forEach(x => (x.prises || []).forEach((a, i) => { const lid = V2.famDeVal(a.bague); if (lid) voulu[(me.k + '_' + x.id + '_' + i).replace(/[^\w]/g, '_').slice(0, 90)] = { lot: lid, a: me.k, n: me.n, date: x.date, sp: a.sp }; }));
    const actuel = {}; Object.entries(F.util || {}).forEach(([id, u]) => { if (u && u.a === me.k) actuel[id] = u; });
    Object.keys(voulu).forEach(id => { const u = actuel[id], v = voulu[id]; if (!u || u.lot !== v.lot || u.date !== v.date || u.sp !== v.sp) V2.famRef('util', id).set({ ...v, t: Date.now() }).catch(() => {}); });
    Object.keys(actuel).forEach(id => { if (!voulu[id]) V2.famRef('util', id).remove().catch(() => {}); });
  } catch (e) {}
};
(() => { const st0 = V2.apStore; if (st0) V2.apStore = async l => { const r = await st0(l); setTimeout(V2.famSync, 300); return r; }; })();
// actions
V2.famCreer = async () => {
  const me = V2.famMoi(); if (!me) return; const nom = (prompt('Nom du carnet commun (ex. Carnet Jacoby) :', 'Carnet ' + (V2.moi().nom || '')) || '').trim().slice(0, 40); if (!nom) return;
  const code = String(Math.floor(100000 + Math.random() * 900000));
  try { await fbRef.child('familles').child(code).set({ nom, cree: Date.now(), membres: { [me.k]: { n: me.n, t: Date.now() } } }); } catch (e) { return alert('Création impossible pour l’instant (réseau ?).'); }
  localStorage.setItem(V2.famKey(), code); V2.famEcoute(); alert('✓ ' + nom + ' créé.\n\nCode à donner à ceux qui partagent le lot : ' + code);
};
V2.famRejoindre = async () => {
  const me = V2.famMoi(); if (!me) return; const code = String(prompt('Code du carnet commun (6 chiffres) :') || '').replace(/\D/g, ''); if (code.length !== 6) return;
  let v = null; try { v = (await fbRef.child('familles').child(code).once('value')).val(); } catch (e) {}
  if (!v) return alert('Aucun carnet commun avec ce code dans cette équipe.');
  if (!confirm('Rejoindre « ' + (v.nom || 'le carnet commun') + ' » ?\n\nTu verras et utiliseras ses bagues en commun.')) return;
  await fbRef.child('familles').child(code).child('membres').child(me.k).set({ n: me.n, t: Date.now() }).catch(() => {});
  localStorage.setItem(V2.famKey(), code); V2.famEcoute(); V2.toast && V2.toast('✓ Carnet commun rejoint');
};
V2.famQuitter = async () => { const me = V2.famMoi(); if (!me || !confirm('Quitter le carnet commun ?\n\nLes bagues déjà utilisées restent comptées. Tes prélèvements restent dans ton carnet.')) return; try { await V2.famRef('membres', me.k).remove(); } catch (e) {} localStorage.removeItem(V2.famKey()); V2.famEcoute(); V2.apDraw(); };
V2.famLotAjouter = () => {
  const sp = (document.getElementById('fam-sp') || {}).value, nb = Math.floor(Number((document.getElementById('fam-nb') || {}).value)), nom = String((document.getElementById('fam-nom') || {}).value || '').trim().slice(0, 40);
  if (!sp || !(nb >= 1 && nb <= 99)) return alert('Choisis l’espèce et le nombre de bagues (1 à 99).');
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), me = V2.famMoi();
  V2.famRef('lots', id).set({ sp, nom, nb, saison: V2.apSeason(V2.apToday()), par: me ? me.n : '', t: Date.now() }).then(() => V2.toast && V2.toast('✓ Bagues ajoutées au lot')).catch(() => alert('Ajout impossible (réseau ?).'));
};
V2.famLotNb = (id, d) => { const l = ((V2.FAM || {}).lots || {})[id]; if (!l) return; const n = Math.max(V2.famUses(id).length, Math.min(99, Number(l.nb) + d)); if (n < 1) return; V2.famRef('lots', id, 'nb').set(n); };
V2.famLotSuppr = id => { if (V2.famUses(id).length) return alert('Des bagues de ce lot sont déjà utilisées : il ne peut pas être supprimé.'); if (confirm('Supprimer ce lot de bagues ?')) V2.famRef('lots', id).remove(); };
// carte dans l'onglet Bagues de Mon Carnet d'Or
V2.famHtml = () => {
  const e = V2.esc, code = V2.famCode(), F = V2.FAM, ico = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  const tete = `<div style="display:flex;align-items:center;gap:10px"><span style="width:38px;height:38px;border-radius:12px;background:#F4F0E6;border:1px solid #E3DCC8;color:#153b2e;display:flex;align-items:center;justify-content:center;flex-shrink:0">${ico}</span><div style="min-width:0"><div class="font-display font-extrabold text-sm text-[#13251e]">Carnet commun</div><div style="font-size:11.5px;color:#4B5B54">${code && F && !F.absent ? e(F.nom || '') + ' · code ' + e(code) : 'Un lot de bagues de résident, partagé avec tes proches'}</div></div></div>`;
  if (!code || !F || F.absent) return `<div class="sheet" style="margin:10px 0" class="space-y-2">${tete}<div style="font-size:12px;color:#3f4d46;margin:8px 0;line-height:1.45">Frère, père, fils… Chacun voit le même lot et ce qu’il reste. Quand l’un de vous indique une bague du lot sur un prélèvement, le reste baisse chez tous. Seules ces bagues sont partagées : le reste de ton carnet reste sur ton téléphone.${code && F && F.absent ? '<br><b style="color:#b91c1c">Ce carnet commun n’existe plus.</b>' : ''}</div><div style="display:flex;gap:8px"><button type="button" class="btn text-xs py-2.5 flex-1" onclick="V2.famCreer()">Créer le carnet commun</button><button type="button" class="btn btn-soft text-xs py-2.5 flex-1" onclick="V2.famRejoindre()">Rejoindre avec un code</button></div></div>`;
  const lots = V2.famLots(), mem = Object.values(F.membres || {}).filter(Boolean);
  const rows = lots.length ? lots.map(([id, l]) => { const us = V2.famUses(id), rest = Math.max(0, l.nb - us.length), par = {}; us.forEach(([, u]) => { par[u.n] = (par[u.n] || 0) + 1; }); return `<div style="border-top:1px solid #E3DCC8;padding:9px 0;display:flex;gap:8px;align-items:center"><span style="flex:1;min-width:0"><b style="display:block;font-size:13px;color:#13251e">${e(l.sp)}${l.nom ? ' · ' + e(l.nom) : ''}</b><span style="font-size:11.5px;color:#4B5B54">${us.length} utilisée${us.length > 1 ? 's' : ''} sur ${l.nb}${Object.keys(par).length ? ' · ' + Object.entries(par).map(([n, c]) => e(n.split(' ')[0]) + ' ' + c).join(', ') : ''}</span></span><span style="padding:5px 11px;border-radius:99px;font-weight:800;font-size:12.5px;background:${rest ? '#153b2e' : '#b91c1c'};color:#fff">${rest ? 'reste ' + rest : 'épuisé'}</span><span style="display:flex;gap:3px"><button type="button" class="btn btn-soft text-xs px-2.5" style="min-height:36px" aria-label="Une bague de moins" onclick="V2.famLotNb('${e(id)}',-1)">−</button><button type="button" class="btn btn-soft text-xs px-2.5" style="min-height:36px" aria-label="Une bague de plus" onclick="V2.famLotNb('${e(id)}',1)">+</button></span></div>`; }).join('') : `<div style="font-size:12px;color:#4B5B54;border-top:1px solid #E3DCC8;padding-top:8px">Aucune bague dans le lot pour cette saison.</div>`;
  const sps = (V2.apSp || ['Sanglier', 'Cerf', 'Biche', 'Chevreuil', 'Isard', 'Mouflon']).filter(x => x !== 'Autre');
  return `<div class="sheet" style="margin:10px 0">${tete}
    <div style="font-size:11.5px;color:#4B5B54;margin:6px 0">${mem.length} membre${mem.length > 1 ? 's' : ''} : ${mem.map(m => e(m.n)).join(', ')}</div>
    ${rows}
    <details style="border-top:1px solid #E3DCC8;padding-top:8px;margin-top:2px"><summary style="font-size:12.5px;font-weight:800;color:#153b2e;cursor:pointer;min-height:36px;display:flex;align-items:center">+ Ajouter des bagues au lot</summary>
      <div class="grid grid-cols-2 gap-2" style="margin-top:6px"><div><label for="fam-sp">Espèce</label><select id="fam-sp" class="in text-sm">${sps.map(v => `<option>${e(v)}</option>`).join('')}</select></div><div><label for="fam-nb">Nombre</label><input id="fam-nb" class="in text-sm" inputmode="numeric" maxlength="2" placeholder="Ex. 3"></div></div>
      <div style="margin-top:6px"><label for="fam-nom">Précision (facultatif)</label><input id="fam-nom" class="in text-sm" maxlength="40" placeholder="Ex. communal, mâle"></div>
      <button type="button" class="btn text-xs py-2.5 w-full" style="margin-top:8px" onclick="V2.famLotAjouter()">Ajouter au lot</button></details>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:11.5px;color:#4B5B54"><span>Code pour rejoindre : <b>${e(code)}</b></span><button type="button" class="btn btn-soft text-[11px] py-1.5 px-3" onclick="V2.famQuitter()">Quitter</button></div>
  </div>`;
};
(() => { const h0 = V2.apBagHtml; if (h0) V2.apBagHtml = () => h0() + V2.famHtml(); })();
// dans la fiche d'un prélèvement : les bagues du lot familial s'ajoutent à « Ma bague utilisée »
(() => {
  const f0 = V2.apAnForm; if (!f0) return;
  V2.apAnForm = (a, i) => {
    let h = f0(a, i);
    try {
      const lots = V2.famLots(); if (!lots.length || !V2.famCode()) return h;
      const x = V2.ap.draft || {}, e = V2.esc;
      const opts = lots.slice().sort((p, q) => (q[1].sp === a.sp) - (p[1].sp === a.sp)).map(([id, l]) => { const val = V2.famVal(id), autres = (x.prises || []).filter((p, k) => k !== i && p.bague === val).length, rest = l.nb - V2.famUses(id, '_' + x.id + '_').length - autres; return rest > 0 || a.bague === val ? `<option value="${e(val)}" ${a.bague === val ? 'selected' : ''}>${e(l.sp)}${l.nom ? ' · ' + e(l.nom) : ''} (reste ${Math.max(0, rest)})</option>` : ''; }).join('');
      if (!opts) return h;
      const grp = '<optgroup label="Carnet commun">' + opts + '</optgroup>';
      if (h.indexOf('data-an="bague"') >= 0) h = h.replace('<label>Ma bague utilisée</label>', '<label>Bague utilisée</label>').replace(/(<select[^>]*data-an="bague"[^>]*>)(<option value="">Aucune<\/option>)([\s\S]*?)(<\/select>)/, (m, a1, a2, a3, a4) => a1 + a2 + (a3.trim() ? '<optgroup label="Mes bagues perso">' + a3 + '</optgroup>' : '') + grp + a4);
      else h = h.replace('<div class="grid grid-cols-2 gap-2"><div><label>Poids (kg)</label>', `<div><label>Bague utilisée</label><select class="in text-sm" data-an="bague"><option value="">Aucune</option>${grp}</select></div><div class="grid grid-cols-2 gap-2"><div><label>Poids (kg)</label>`);
    } catch (e) {}
    return h;
  };
})();
// le nom de la bague familiale dans les listes du carnet
(() => { const n0 = V2.apBagName; if (n0) V2.apBagName = b => n0(b); })();

// v394 : verser ses bagues personnelles restantes dans le Carnet commun
V2.famVerser = async id => {
  const b = (V2.ap.bag || []).find(y => y.id === id); if (!b || !V2.famCode()) return;
  const u = V2.apBagUsed(b.id), rest = Math.max(0, b.nb - u); if (!rest) return alert('Il ne reste aucune bague libre dans ce lot.');
  if (!confirm('Mettre ' + rest + ' bague' + (rest > 1 ? 's' : '') + ' « ' + V2.apBagName(b) + ' » dans le carnet commun ?\n\nTous les membres du carnet commun pourront les utiliser.' + (u ? '\nTes ' + u + ' bague(s) déjà utilisée(s) restent dans ton carnet.' : ''))) return;
  const lid = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), me = V2.famMoi();
  try { await V2.famRef('lots', lid).set({ sp: b.sp, nom: b.nom || '', nb: rest, saison: b.saison, par: me ? me.n : '', t: Date.now() }); } catch (e) { return alert('Transfert impossible pour l’instant (réseau ?).'); }
  try { await V2.apBagStore(u ? V2.ap.bag.map(y => y.id === b.id ? { ...y, nb: u, maj: Date.now() } : y) : V2.ap.bag.filter(y => y.id !== b.id)); } catch (e) {}
  V2.apDraw(); V2.toast && V2.toast('✓ Bagues mises dans le carnet commun');
};
(() => {
  const f0 = V2.famHtml; if (!f0) return;
  V2.famHtml = () => {
    let h = f0(); const F = V2.FAM; if (!V2.famCode() || !F || F.absent) return h;
    const e = V2.esc, l = (V2.apBagCur ? V2.apBagCur() : []).filter(b => V2.apBagRest(b) > 0); if (!l.length) return h;
    const bloc = `<div style="border-top:1px solid #E3DCC8;padding-top:8px;margin-top:2px"><div style="font-size:12.5px;font-weight:800;color:#153b2e;margin-bottom:4px">Mettre mes bagues dans le commun</div>${l.map(b => `<div style="display:flex;align-items:center;gap:8px;padding:5px 0"><span style="flex:1;min-width:0;font-size:12.5px;color:#13251e">${e(V2.apBagName(b))} <span style="color:#4B5B54">· ${V2.apBagRest(b)} libre${V2.apBagRest(b) > 1 ? 's' : ''}</span></span><button type="button" class="btn btn-soft text-[11.5px] py-1.5 px-3" style="min-height:36px" onclick="V2.famVerser('${e(b.id)}')">Mettre dans le commun</button></div>`).join('')}</div>`;
    return h.replace('<details style="border-top', bloc + '<details style="border-top');
  };
})();

// v394 : raccourci « Carnet commun » sur l'accueil de Mon Carnet d'Or (sous le cône de vent)
(() => { const f0 = V2.famHtml; if (f0) V2.famHtml = () => '<div id="fam-card">' + f0() + '</div>'; })();
V2.famAller = () => { V2.ap.view = 'bagues'; V2.ap.bd = null; V2.apDraw(); setTimeout(() => { const c = document.getElementById('fam-card'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); };
V2.famRaccourci = () => {
  try {
    const d = document.getElementById('v2-ap'); if (!d || (V2.ap && V2.ap.view === 'form')) return; const v = d.querySelector('button[onclick="V2.ventOuvrir()"]'); if (!v || d.querySelector('#fam-rac')) return;
    const F = V2.FAM, on = V2.famCode() && F && !F.absent, lots = on ? V2.famLots() : [];
    const rest = lots.reduce((n, [id, l]) => n + Math.max(0, l.nb - V2.famUses(id).length), 0);
    const sous = on ? (lots.length ? rest + ' bague' + (rest > 1 ? 's' : '') + ' restante' + (rest > 1 ? 's' : '') + ' · ' + lots.map(([id, l]) => V2.esc(l.sp) + ' ' + Math.max(0, l.nb - V2.famUses(id).length)).join(', ') : 'Aucune bague dans le lot') : 'Partager un lot de bagues avec tes proches';
    const b = document.createElement('button'); b.type = 'button'; b.id = 'fam-rac'; b.className = 'btn btn-soft w-full'; b.style.cssText = 'margin:-4px 0 12px;display:flex;align-items:center;gap:10px;text-align:left;padding:9px 14px;min-height:52px';
    b.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg><span style="flex:1;min-width:0"><b style="display:block;font-size:14px">Carnet commun</b><span style="display:block;font-size:11.5px;font-weight:600;color:#4B5B54;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sous}</span></span><span aria-hidden="true" style="font-size:18px">›</span>`;
    b.onclick = V2.famAller; const g = v.parentElement, grille = g && g !== d && getComputedStyle(g).display.indexOf('grid') >= 0; if (grille) { b.style.margin = '0 0 10px'; g.insertAdjacentElement('beforebegin', b); } else v.insertAdjacentElement('afterend', b);
  } catch (e) {}
};
(() => { const d0 = V2.apDraw; if (d0) V2.apDraw = (...a) => { const r = d0(...a); V2.famRaccourci(); return r; }; })();

// v395 : ajouter (ou retirer) des chasseurs de l'équipe dans le Carnet commun, sans code à taper
V2.famInvitCheck = async () => {
  try {
    const me = V2.famMoi(); if (!me || V2.famCode() || typeof fbRef === 'undefined' || !fbRef || V2._famInvBusy) return; V2._famInvBusy = true;
    const iv = (await fbRef.child('familles_invit').child(me.k).once('value')).val();
    if (iv && /^\d{6}$/.test(String(iv.code))) {
      const m = (await fbRef.child('familles').child(String(iv.code)).child('membres').child(me.k).once('value')).val();
      if (m) { localStorage.setItem(V2.famKey(), String(iv.code)); V2.famEcoute(); V2.toast && V2.toast((iv.par ? iv.par.split(' ')[0] + ' t’a ajouté' : 'Tu as été ajouté') + ' au carnet commun « ' + (iv.nom || '') + ' »'); try { V2.apDraw(); } catch (e) {} }
      fbRef.child('familles_invit').child(me.k).remove().catch(() => {});
    }
  } catch (e) {} V2._famInvBusy = false;
};
setTimeout(V2.famInvitCheck, 4000); setInterval(V2.famInvitCheck, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(V2.famInvitCheck, 1500); });
// si quelqu'un me retire, mon téléphone se détache tout seul
(() => { const e0 = V2.famEcoute; V2.famEcoute = () => { e0(); const r = V2._famRef; if (r && !r._famRet) { r._famRet = 1; r.on('value', x => { const v = x.val(), me = V2.famMoi(); if (v && me && v.membres && !v.membres[me.k] && V2.famCode()) { localStorage.removeItem(V2.famKey()); V2.famEcoute(); V2.toast && V2.toast('Tu ne fais plus partie du carnet commun'); try { V2.apDraw(); } catch (e) {} } }, () => {}); } }; })();
V2.famAjouter = () => {
  const me = V2.famMoi(), F = V2.FAM; if (!me || !F || F.absent) return; const e = V2.esc;
  const deja = F.membres || {}, l = (s.hunters || []).filter(h => h && h.id && !deja[V2.cleFb(h.id)]).sort((a, b) => hn(a).localeCompare(hn(b)));
  let d = document.getElementById('fam-aj'); if (d) d.remove(); d = document.createElement('div'); d.id = 'fam-aj';
  d.style.cssText = 'position:fixed;inset:0;z-index:2600;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center';
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Ajouter au carnet commun" style="background:#F6F2E8;width:100%;max-width:560px;max-height:82dvh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 14px calc(20px + env(safe-area-inset-bottom,0px))">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">Ajouter au carnet commun</b><button type="button" aria-label="Fermer" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" onclick="document.getElementById('fam-aj').remove()">✕</button></div>
    <div style="font-size:12px;color:#4B5B54;margin-bottom:8px">Coche les chasseurs de l’équipe. Ils verront le lot de bagues et pourront l’utiliser.</div>
    ${l.length ? `<input id="fam-aj-q" class="in text-sm" placeholder="Chercher un nom" style="margin-bottom:6px" oninput="const q=this.value.toLowerCase();document.querySelectorAll('#fam-aj label[data-n]').forEach(x=>x.style.display=x.getAttribute('data-n').includes(q)?'':'none')">` + l.map(h => `<label data-n="${e(hn(h).toLowerCase())}" style="display:flex;align-items:center;gap:10px;min-height:46px;border-top:1px solid #E3DCC8;font-size:14px;color:#13251e;cursor:pointer"><input type="checkbox" value="${e(h.id)}" style="width:20px;height:20px;accent-color:#153b2e">${e(hn(h))}</label>`).join('') : '<div style="font-size:13px;color:#4B5B54;padding:10px 0">Tous les chasseurs de l’équipe sont déjà dans le carnet commun.</div>'}
    ${l.length ? '<button type="button" class="btn w-full py-3 text-sm" style="margin-top:12px" onclick="V2.famAjouterOk()">Ajouter</button>' : ''}
  </div>`;
  d.addEventListener('click', ev => { if (ev.target === d) d.remove(); }); document.body.appendChild(d);
};
V2.famAjouterOk = async () => {
  const me = V2.famMoi(), F = V2.FAM, code = V2.famCode(); if (!me || !F || !code) return;
  const ids = [...document.querySelectorAll('#fam-aj input[type=checkbox]:checked')].map(x => x.value); if (!ids.length) return alert('Coche au moins un chasseur.');
  let n = 0;
  for (const id of ids) { const h = (s.hunters || []).find(x => x && String(x.id) === String(id)); if (!h) continue; const k = V2.cleFb(h.id);
    try { await fbRef.child('familles').child(code).child('membres').child(k).set({ n: hn(h), t: Date.now(), par: me.n }); await fbRef.child('familles_invit').child(k).set({ code, nom: F.nom || '', par: me.n, t: Date.now() }); n++; } catch (e) {} }
  const d = document.getElementById('fam-aj'); if (d) d.remove();
  if (!n) return alert('Ajout impossible pour l’instant (réseau ?).');
  V2.toast && V2.toast('✓ ' + n + ' chasseur' + (n > 1 ? 's' : '') + ' ajouté' + (n > 1 ? 's' : '') + ' au carnet commun');
};
V2.famRetirer = async k => {
  const F = V2.FAM, m = F && F.membres && F.membres[k]; if (!m) return;
  if (!confirm('Retirer ' + m.n + ' du carnet commun ?\n\nLes bagues qu’il a déjà utilisées restent comptées.')) return;
  try { await V2.famRef('membres', k).remove(); fbRef.child('familles_invit').child(k).remove().catch(() => {}); } catch (e) { alert('Impossible pour l’instant (réseau ?).'); }
};
// liste des membres avec « Retirer », et bouton « Ajouter quelqu’un »
(() => {
  const f0 = V2.famHtml; if (!f0) return;
  V2.famHtml = () => {
    let h = f0(); const F = V2.FAM, me = V2.famMoi(); if (!V2.famCode() || !F || F.absent || !me) return h; const e = V2.esc;
    const mem = Object.entries(F.membres || {}).filter(([, m]) => m).sort((a, b) => (a[0] === me.k ? -1 : b[0] === me.k ? 1 : String(a[1].n).localeCompare(String(b[1].n))));
    const bloc = `<div style="margin:6px 0 4px"><div style="font-size:11.5px;color:#4B5B54;margin-bottom:4px">${mem.length} membre${mem.length > 1 ? 's' : ''}</div><div style="display:flex;flex-wrap:wrap;gap:6px">${mem.map(([k, m]) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 4px 4px 11px;border-radius:99px;background:#fff;border:1px solid #E3DCC8;font-size:12.5px;font-weight:700;color:#13251e">${e(m.n)}${k === me.k ? ' <span style="font-weight:600;color:#4B5B54">(toi)</span>&nbsp;' : `<button type="button" aria-label="Retirer ${e(m.n)}" onclick="V2.famRetirer('${e(k)}')" style="width:30px;height:30px;border:0;border-radius:99px;background:#F4F0E6;color:#4B5B54;font-size:14px">✕</button>`}</span>`).join('')}<button type="button" class="btn btn-soft text-[12px] py-1.5 px-3" style="min-height:36px" onclick="V2.famAjouter()">+ Ajouter quelqu’un</button></div></div>`;
    return h.replace(/<div style="font-size:11\.5px;color:#4B5B54;margin:6px 0">\d+ membres? : [\s\S]*?<\/div>/, bloc);
  };
})();

// v397 : Carnet commun plus lisible — les bagues d'abord, le détail sur appui, la gestion rangée à part
V2._famOuv = V2._famOuv || {};
V2.famDate = d => { try { return new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return d || ''; } };
V2.famPrenom = (n, k) => { const me = V2.famMoi(); if (me && k === me.k) return 'Toi'; const p = String(n || '').trim().split(/\s+/); const pr = p.find(w => w !== w.toUpperCase()) || p[0] || ''; return pr.charAt(0).toUpperCase() + pr.slice(1).toLowerCase(); };
V2.famPill = rest => rest ? `<span style="flex-shrink:0;padding:6px 12px;border-radius:99px;font-weight:800;font-size:13px;background:#DCFCE7;color:#166534">Reste ${rest}</span>` : `<span style="flex-shrink:0;padding:6px 12px;border-radius:99px;font-weight:800;font-size:13px;background:#FEE2E2;color:#B91C1C">Épuisé</span>`;
(() => {
  const avant = V2.famHtml;
  V2.famHtml = () => {
    const F = V2.FAM, me = V2.famMoi(), code = V2.famCode();
    if (!code || !F || F.absent || !me) return avant();
    const e = V2.esc, ouv = k => (V2._famOuv[k] ? ' open' : ''), tog = k => `ontoggle="V2._famOuv['${k}']=this.open"`;
    const mem = Object.entries(F.membres || {}).filter(([, m]) => m).sort((a, b) => (a[0] === me.k ? -1 : b[0] === me.k ? 1 : String(a[1].n).localeCompare(String(b[1].n))));
    const lots = V2.famLots().sort((a, b) => String(a[1].sp).localeCompare(String(b[1].sp)));
    let tot = 0, lib = 0;
    const rows = lots.map(([id, l]) => {
      const us = V2.famUses(id).sort((a, b) => String(b[1].date).localeCompare(String(a[1].date))), nb = Number(l.nb) || 0, rest = Math.max(0, nb - us.length); tot += nb; lib += rest;
      const pc = nb ? Math.min(100, Math.round(us.length * 100 / nb)) : 0;
      const liste = us.length ? us.map(([, u]) => `<div style="display:flex;gap:8px;align-items:baseline;padding:6px 0;border-top:1px dashed #E3DCC8;font-size:13px;color:#13251e"><span style="width:92px;flex-shrink:0;color:#4B5B54">${e(V2.famDate(u.date))}</span><b style="font-weight:700">${e(V2.famPrenom(u.n, u.a))}</b></div>`).join('') : '<div style="font-size:12.5px;color:#4B5B54;padding:6px 0;border-top:1px dashed #E3DCC8">Aucune bague utilisée pour l’instant.</div>';
      return `<details${ouv('l' + id)} ${tog('l' + id)} style="border-top:1px solid #E3DCC8">
        <summary style="list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:11px 0;min-height:56px">
          <span style="flex:1;min-width:0"><b style="display:block;font-size:15px;color:#13251e">${e(l.sp)}${l.nom ? ` <span style="font-weight:600;color:#4B5B54">· ${e(l.nom)}</span>` : ''}</b>
            <span style="display:block;height:6px;border-radius:99px;background:#E9E2D0;margin:6px 0 4px;overflow:hidden"><span style="display:block;height:100%;width:${pc}%;background:${rest ? '#153b2e' : '#B91C1C'}"></span></span>
            <span style="display:block;font-size:12px;color:#4B5B54">${us.length} utilisée${us.length > 1 ? 's' : ''} sur ${nb}</span></span>
          ${V2.famPill(rest)}<span aria-hidden="true" style="color:#4B5B54;font-size:18px">›</span></summary>
        <div style="padding:0 0 12px">${liste}
          ${l.par ? `<div style="font-size:11.5px;color:#4B5B54;margin-top:6px">Lot ajouté par ${e(V2.famPrenom(l.par))}</div>` : ''}
          <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famLotNb('${e(id)}',-1)" ${nb <= Math.max(1, us.length) ? 'disabled' : ''}>Une bague de moins</button><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famLotNb('${e(id)}',1)">Une bague de plus</button>${us.length ? '' : `<button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px;color:#B91C1C!important" onclick="V2.famLotSuppr('${e(id)}')">Supprimer</button>`}</div>
        </div></details>`;
    }).join('');
    const sps = (V2.apSp || ['Sanglier', 'Cerf', 'Biche', 'Chevreuil', 'Isard', 'Mouflon']).filter(x => x !== 'Autre');
    const perso = (V2.apBagCur ? V2.apBagCur() : []).filter(b => V2.apBagRest(b) > 0);
    const ico = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    const sec = t => `<div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#8a6d2b;margin:14px 0 2px">${t}</div>`;
    return `<div id="fam-card"><div class="sheet" style="margin:10px 0">
      <div style="display:flex;align-items:center;gap:10px"><span style="width:40px;height:40px;border-radius:12px;background:#F4F0E6;border:1px solid #E3DCC8;color:#153b2e;display:flex;align-items:center;justify-content:center;flex-shrink:0">${ico}</span>
        <div style="min-width:0;flex:1"><div class="font-display font-extrabold text-[17px] text-[#13251e]">Carnet commun</div><div style="font-size:12.5px;color:#4B5B54;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(F.nom || '')} · ${mem.map(([k, m]) => e(V2.famPrenom(m.n, k))).join(', ')}</div></div></div>
      ${lots.length ? `<div style="display:flex;align-items:baseline;gap:8px;margin:12px 0 4px;padding:12px 14px;border-radius:14px;background:#153b2e;color:#F6F2E8"><b style="font-size:30px;line-height:1;color:#F6D58E">${lib}</b><span style="font-size:13.5px;font-weight:600">bague${lib > 1 ? 's' : ''} libre${lib > 1 ? 's' : ''} sur ${tot} cette saison</span></div>` : ''}
      ${sec('Les bagues du lot')}
      ${rows || '<div style="font-size:13px;color:#4B5B54;padding:8px 0">Aucune bague dans le lot pour cette saison.</div>'}
      <details${ouv('aj')} ${tog('aj')} style="border-top:1px solid #E3DCC8;padding-top:2px"><summary style="list-style:none;font-size:13.5px;font-weight:800;color:#153b2e;cursor:pointer;min-height:48px;display:flex;align-items:center">+ Ajouter des bagues au lot</summary>
        <div class="grid grid-cols-2 gap-2"><div><label for="fam-sp">Espèce</label><select id="fam-sp" class="in text-sm">${sps.map(v => `<option>${e(v)}</option>`).join('')}</select></div><div><label for="fam-nb">Nombre</label><input id="fam-nb" class="in text-sm" inputmode="numeric" maxlength="2" placeholder="Ex. 3"></div></div>
        <div style="margin-top:6px"><label for="fam-nom">Précision (facultatif)</label><input id="fam-nom" class="in text-sm" maxlength="40" placeholder="Ex. communal, mâle"></div>
        <button type="button" class="btn text-xs py-2.5 w-full" style="margin:8px 0 10px" onclick="V2.famLotAjouter()">Ajouter au lot</button></details>
      ${perso.length ? sec('Mes bagues perso libres') + `<div style="font-size:12px;color:#4B5B54;margin-bottom:2px">Tu peux les mettre dans le lot commun.</div>` + perso.map(b => `<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #E3DCC8"><span style="flex:1;min-width:0;font-size:14px;font-weight:700;color:#13251e">${e(V2.apBagName(b))} <span style="font-weight:600;color:#4B5B54">· ${V2.apBagRest(b)} libre${V2.apBagRest(b) > 1 ? 's' : ''}</span></span><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famVerser('${e(b.id)}')">Mettre dans le commun</button></div>`).join('') : ''}
      <details${ouv('ge')} ${tog('ge')} style="border-top:1px solid #E3DCC8;margin-top:12px"><summary style="list-style:none;font-size:13.5px;font-weight:800;color:#153b2e;cursor:pointer;min-height:48px;display:flex;align-items:center;justify-content:space-between">Membres et réglages <span aria-hidden="true" style="color:#4B5B54">›</span></summary>
        ${mem.map(([k, m]) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px dashed #E3DCC8"><span style="flex:1;font-size:14px;font-weight:700;color:#13251e">${e(m.n)}${k === me.k ? ' <span style="font-weight:600;color:#4B5B54">(toi)</span>' : ''}</span>${k === me.k ? '' : `<button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famRetirer('${e(k)}')">Retirer</button>`}</div>`).join('')}
        <button type="button" class="btn btn-soft text-xs py-2.5 w-full" style="margin-top:8px" onclick="V2.famAjouter()">+ Ajouter quelqu’un de l’équipe</button>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 4px;font-size:12.5px;color:#4B5B54"><span>Code pour rejoindre : <b style="color:#13251e;letter-spacing:.06em">${e(code)}</b></span><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.famQuitter()">Quitter le carnet</button></div>
      </details>
    </div></div>`;
  };
})();


// v398 : une seule barre dans Mon Carnet d'Or — Accueil · Journal · Carte · Bagues, toujours la même.
// Bilan perso et Fédération s'ouvrent depuis les tuiles de l'accueil, avec « ‹ Retour ».
V2.CDO_TITRES = { bilan: 'Bilan perso', details: 'Bilan détaillé', papiers: 'Fédération' };
V2.cdoRetour = v => `<div style="display:flex;align-items:center;gap:10px;margin:2px 0 10px"><button type="button" class="btn btn-soft text-sm" style="min-height:44px;padding:0 14px" data-cdo="v" data-v="${v === 'details' ? 'bilan' : 'accueil'}" aria-label="Retour">‹ Retour</button><b class="font-display" style="font-size:18px;color:#13251e">${V2.CDO_TITRES[v] || ''}</b></div>`;
V2.cdoBarre = () => {
  try {
    const d = document.getElementById('v2-ap'), A = V2.ap; if (!d || !A) return; const v = A.view;
    if (v === 'bilan') { const t = d.querySelector('.cdo-tabs'); if (t && !d.querySelector('.cdo-ret')) t.insertAdjacentHTML('afterend', '<div class="cdo-ret">' + V2.cdoRetour('bilan') + '</div>'); return; }
    if (!['bagues', 'papiers', 'details'].includes(v)) return;
    const vieux = d.querySelector('button[data-ap="bilan"][aria-pressed]'); if (!vieux) return; const barre = vieux.parentElement, box = barre.parentElement;
    // on enlève l'ancien en-tête (grand bandeau, boutons) : la page commence par la barre commune
    let x = barre.previousElementSibling; while (x) { const p = x.previousElementSibling; const garder = /b91c1c/.test(x.outerHTML.slice(0, 200)) || x.querySelector('[data-ap="close"],[aria-label="Fermer"],[aria-label="Retour"]') || x === box.firstElementChild; if (!garder) x.remove(); x = p; }
    const w = document.createElement('div'); w.className = 'cdo'; w.style.cssText = 'margin:0';
    w.innerHTML = V2.cdoTabs(v) + (v === 'bagues' ? '' : V2.cdoRetour(v)); barre.replaceWith(w);
    const n = box.querySelector('[data-ap="cal"].btn'); if (n && v !== 'liste') { /* bouton calendrier de l'ancienne liste : sans objet ici */ }
  } catch (e) {}
};
(() => { const d0 = V2.apDraw; V2.apDraw = (...a) => { const r = d0(...a); V2.cdoBarre(); return r; }; })();

// ===================== v401 : profil — photo et surnom, visibles par toute l'équipe =====================
// Données : <équipe>/profils/<clé> = { sn, v, n } (léger, lu par tous) ; <équipe>/profilsPhotos/<clé> = petite photo (environ 8 Ko).
// Chaque téléphone garde les photos en mémoire et ne retélécharge une photo que si elle a changé (v).
V2.PF = V2.PF || {};
V2.pfCle = id => V2.cleFb(String(id || ''));
V2._pfRam = V2._pfRam || {};
V2.pfMem = k => { if (V2._pfRam[k]) return V2._pfRam[k]; try { const o = JSON.parse(localStorage.getItem('acca_pf_' + ROOT_NAME + '_' + k) || 'null'); if (o) V2._pfRam[k] = o; return o; } catch (e) { return null; } };
// v402 : la photo est d'abord gardée en mémoire vive ; si la mémoire du téléphone est pleine, elle s'affiche quand même
V2.pfGarde = (k, o) => { if (o) V2._pfRam[k] = o; else delete V2._pfRam[k]; try { if (o) localStorage.setItem('acca_pf_' + ROOT_NAME + '_' + k, JSON.stringify(o)); else localStorage.removeItem('acca_pf_' + ROOT_NAME + '_' + k); } catch (e) {} };
V2.pfPhoto = id => { const k = V2.pfCle(id), p = V2.PF[k], m = V2.pfMem(k); if (!p || !p.v) return ''; return m && m.v === p.v ? m.d : ''; };
V2.pfSurnom = id => { const p = V2.PF[V2.pfCle(id)]; return p && p.sn ? String(p.sn) : ''; };
V2.pfImg = id => { const d = V2.pfPhoto(id); return d ? `<img src="${d}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">` : ''; };
V2.pfIni = n => String(n || '?').trim().split(/\s+/).map(x => x[0] || '').join('').slice(0, 2).toUpperCase();
V2.pfAv = (id, taille, nom) => { const t = taille || 32, im = V2.pfImg(id); return `<span class="pf-av" style="width:${t}px;height:${t}px;font-size:${Math.round(t * .38)}px">${im || V2.esc(V2.pfIni(nom || (((s.hunters || []).find(h => h && String(h.id) === String(id)) || {}).prenom || '') + ' ' + ((((s.hunters || []).find(h => h && String(h.id) === String(id)) || {}).nom) || '')))}</span>`; };
V2.pfSnHtml = id => { const x = V2.pfSurnom(id); return x ? `<span class="pf-sn">« ${V2.esc(x)} »</span>` : ''; };
V2._pfAtt = {};
V2.pfCharger = async k => { if (V2._pfAtt[k]) return; V2._pfAtt[k] = 1; try { const p = V2.PF[k]; const d = (await fbRef.child('profilsPhotos').child(k).once('value')).val(); if (typeof d === 'string' && /^data:image\/(jpeg|webp|png);base64,/.test(d) && d.length < 60000) { V2.pfGarde(k, { v: p.v, d }); V2.pfRedessine(); } } catch (e) {} V2._pfAtt[k] = 0; };
V2.pfRedessine = () => { clearTimeout(V2._pfR); V2._pfR = setTimeout(() => { try { renderAll(); } catch (e) {} try { if (document.getElementById('v2-ap') && V2.ap && V2.ap.view === 'bagues') V2.apDraw(); } catch (e) {} }, 250); };
V2.pfEcoute = () => {
  if (V2._pfOn || typeof fbRef === 'undefined' || !fbRef) return; V2._pfOn = 1;
  fbRef.child('profils').on('value', x => {
    const v = x.val() || {}; let chg = JSON.stringify(v) !== JSON.stringify(V2.PF); V2.PF = v;
    Object.entries(v).forEach(([k, p]) => { if (!p) return; const m = V2.pfMem(k); if (p.v && (!m || m.v !== p.v)) V2.pfCharger(k); if (!p.v && m) V2.pfGarde(k, null); });
    if (chg) V2.pfRedessine();
  }, () => { V2._pfOn = 0; });
};
setTimeout(V2.pfEcoute, 2000); setInterval(V2.pfEcoute, 30000);
// réduit la photo choisie à 160 × 160 (recadrée au centre), environ 8 Ko
V2.pfReduire = async f => {
  const T = 160, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
  const dessine = (src, w, h) => { const m = Math.min(w, h); g.fillStyle = '#E9E2D0'; g.fillRect(0, 0, T, T); g.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, T, T); };
  let fait = false;
  if (window.createImageBitmap) { try { const b = await createImageBitmap(f); dessine(b, b.width, b.height); try { b.close(); } catch (e) {} fait = true; } catch (e) {} }
  if (!fait) { const url = URL.createObjectURL(f); try { const im = await new Promise((ok, ko) => { const x = new Image(); x.onload = () => ok(x); x.onerror = ko; x.src = url; }); dessine(im, im.naturalWidth || im.width, im.naturalHeight || im.height); } finally { URL.revokeObjectURL(url); } }
  const d = c.toDataURL('image/jpeg', .8); if (!/^data:image\/jpeg;base64,/.test(d) || d.length < 500) throw new Error('vide'); return d;
};
V2.pfChoisir = () => {
  // v402 : le champ est posé dans la page (sinon l'iPhone ne rend pas la photo choisie)
  let i = document.getElementById('pf-fichier'); if (i) i.remove();
  i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.id = 'pf-fichier';
  i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const f = i.files && i.files[0]; if (!f) return; V2.toast && V2.toast('Photo en cours…');
    let d = ''; try { d = await V2.pfReduire(f); } catch (e) { i.remove(); return alert('Cette photo n’a pas pu être lue (format non pris en charge). Essaie une autre photo, ou une capture d’écran de la photo.'); }
    i.remove(); await V2.pfEnregistrer({ photo: d }); });
  i.click();
};
V2.pfEnregistrer = async ({ photo, sn, sansPhoto, st } = {}) => {
  const me = V2.moi(); if (!me) return; const k = V2.pfCle(me.id), p = { ...(V2.PF[k] || {}) }; p.n = hn(me);
  if (typeof sn === 'string') p.sn = sn.trim().slice(0, 24);
  if (typeof st === 'string') { const t = st.trim().slice(0, 40); if (t) p.st = t; else delete p.st; }
  try {
    if (photo) { const v = Date.now(); await fbRef.child('profilsPhotos').child(k).set(photo); p.v = v; V2.pfGarde(k, { v, d: photo }); }
    if (sansPhoto) { await fbRef.child('profilsPhotos').child(k).remove(); p.v = 0; V2.pfGarde(k, null); }
    if (!p.sn && !p.v && !p.st && !p.c && !p.f && !p.av && !(p.r && p.r.length)) await fbRef.child('profils').child(k).remove(); else await fbRef.child('profils').child(k).set(p);
    V2.PF[k] = p; V2.pfRedessine(); V2.toast && V2.toast('✓ Profil enregistré');
  } catch (e) { const m = String((e && (e.code || e.message)) || ''); alert(/permission|denied/i.test(m) ? 'La base de l’équipe refuse l’enregistrement de la photo (droits). Préviens le chef.' : 'Enregistrement impossible pour l’instant (réseau ?). Réessaie avec du réseau.'); try { V2.logErr && V2.logErr('profil: ' + m); } catch (x) {} }
};
V2.pfSurnomEdit = () => { const me = V2.moi(); if (!me) return; const x = prompt('Ton surnom (vu par l’équipe, laisse vide pour l’enlever) :', V2.pfSurnom(me.id)); if (x === null) return; V2.pfEnregistrer({ sn: x }); };
V2.pfCarte = () => {
  const me = V2.moi(); if (!me) return ''; const e = V2.esc, ph = V2.pfPhoto(me.id), sn = V2.pfSurnom(me.id);
  return `<div class="sheet pf-carte" style="display:flex;align-items:center;gap:14px">
    <button type="button" onclick="V2.pfChoisir()" aria-label="${ph ? 'Changer ma photo' : 'Ajouter une photo'}" style="position:relative;border:0;background:none;padding:0;flex-shrink:0">${V2.pfAv(me.id, 76, hn(me))}<span style="position:absolute;right:-2px;bottom:-2px;width:28px;height:28px;border-radius:99px;background:#153b2e;color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #F6F2E8"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg></span></button>
    <div style="flex:1;min-width:0"><div class="font-display font-extrabold text-[17px] text-[#13251e]">Mon profil</div>
      <div style="font-size:13px;color:#13251e;font-weight:700;margin-top:2px">${e(hn(me))}${sn ? ` <span style="font-weight:600;color:#4B5B54">« ${e(sn)} »</span>` : ''}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.pfChoisir()">${ph ? 'Changer la photo' : 'Ajouter une photo'}</button><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.pfSurnomEdit()">${sn ? 'Changer le surnom' : 'Mettre un surnom'}</button>${ph ? '<button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="if(confirm(\'Enlever ta photo ?\'))V2.pfEnregistrer({sansPhoto:true})">Enlever la photo</button>' : ''}</div>
      <div style="font-size:11px;color:#4B5B54;margin-top:6px">Photo et surnom visibles par l’équipe.</div></div></div>`;
};
// la carte « Mon profil » en haut de Mon compte
(() => { const r0 = rPut; rPut = function (el, html) { try { if (el && el.id === 'v-compte' && typeof html === 'string' && V2.moi() && html.indexOf('logoutHunter()') >= 0) html = V2.pfCarte() + html; } catch (e) {} return r0.call(this, el, html); }; })();
// l'accueil : photo et surnom à côté du bonjour
(() => { const h0 = V2.hero; if (!h0) return; V2.hero = me => { let h = h0(me); try { if (me) { const sn = V2.pfSurnom(me.id), ph = V2.pfPhoto(me.id); if (ph) h = h.replace('<div class="tx">', `<button type="button" class="pf-hero" onclick="go('compte')" aria-label="Mon profil">${V2.pfAv(me.id, 42)}</button><div class="tx">`); } } catch (e) {} return h; }; })();
// Carnet commun : les membres avec leur photo
(() => { const f0 = V2.famHtml; if (!f0) return; V2.famHtml = () => { let h = f0(); try { const F = V2.FAM; if (!F || F.absent) return h; Object.entries(F.membres || {}).forEach(([k, m]) => { if (!m || !V2.pfPhoto(k)) return; h = h.split(`<span style="flex:1;font-size:14px;font-weight:700;color:#13251e">${V2.esc(m.n)}`).join(`<span style="flex:1;font-size:14px;font-weight:700;color:#13251e;display:flex;align-items:center;gap:8px">${V2.pfAv(k, 30)}${V2.esc(m.n)}`); }); } catch (e) {} return h; }; })();
// droits RGPD : le profil part avec le compte, et il est dans « Mes données »
(() => { const m0 = V2.membreEffacer; if (!m0) return; V2.membreEffacer = (hid, sil) => { const r = m0(hid, sil); if (r) { const k = V2.pfCle(hid); try { fbRef.child('profils').child(k).remove(); fbRef.child('profilsPhotos').child(k).remove(); V2.pfGarde(k, null); } catch (e) {} } return r; }; })();

// ===================== v403 : lecture du n° de bague par photo =====================
// La lecture se fait sur le téléphone (rien n'est envoyé). Fichiers dans assets/ocr (environ 7 Mo, téléchargés une seule fois,
// au premier usage), puis gardés pour marcher sans réseau.
V2.OCR_SEL = 'input.kf-br, #ek_br, input[data-an="bracelet"], #he-new-br';
V2.ocrUrl = f => new URL('assets/ocr/' + f, location.href).href;
V2.ocrPret = () => { try { return localStorage.getItem('acca_ocr_ok') === '1'; } catch (e) { return false; } };
V2.ocrScript = () => window.Tesseract ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = V2.ocrUrl('tesseract.min.js'); s.onload = ok; s.onerror = () => ko(new Error('script')); document.head.appendChild(s); });
V2.ocrWorker = async () => {
  if (V2._ocrW) return V2._ocrW;
  await V2.ocrScript();
  const w = await Tesseract.createWorker('eng', 1, { workerPath: V2.ocrUrl('worker.min.js'), corePath: new URL('assets/ocr/', location.href).href, langPath: new URL('assets/ocr', location.href).href, workerBlobURL: false, gzip: true });
  await w.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-/', tessedit_pageseg_mode: '6' });
  try { localStorage.setItem('acca_ocr_ok', '1'); } catch (e) {}
  return (V2._ocrW = w);
};
// photo → image nette en noir et blanc, plus grande, pour aider la lecture
V2.ocrPrepare = async f => {
  let src, w, h; if (window.createImageBitmap) { try { src = await createImageBitmap(f); w = src.width; h = src.height; } catch (e) {} }
  if (!src) { const u = URL.createObjectURL(f); src = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; }); w = src.naturalWidth; h = src.naturalHeight; }
  const k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.drawImage(src, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data; let mn = 255, mx = 0;
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; d[i] = y; if (y < mn) mn = y; if (y > mx) mx = y; }
  const r = Math.max(1, mx - mn); for (let i = 0; i < d.length; i += 4) { const y = (d[i] - mn) * 255 / r; d[i] = d[i + 1] = d[i + 2] = y; }
  g.putImageData(im, 0, 0); return c;
};
// numéros plausibles : au moins 3 chiffres, éventuellement avec des lettres (ex. SA 012345, 66-1042)
V2.ocrCandidats = t => {
  const l = String(t || '').toUpperCase().replace(/[|]/g, '1').split(/\n+/).map(x => x.trim()).filter(Boolean), out = [];
  l.forEach(x => { (x.match(/[A-Z]{0,4}[ -]?[0-9][0-9 -]{1,14}[0-9]/g) || []).forEach(m => { const v = m.replace(/\s+/g, ' ').trim(); if ((v.match(/\d/g) || []).length >= 3) { out.push(v); const g = v.split(/[ -]/).pop(); if (g && g !== v && /^\d{3,}$/.test(g)) out.push(g); } }); });
  out.slice().forEach(v => { const m2 = v.match(/^([A-Z]{2,4})(\d{2})(\d{3,})$/); if (m2) { out.push(m2[1] + m2[2] + ' ' + m2[3]); out.push(m2[3]); } });
  return [...new Set(out)].slice(0, 4);
};
V2.ocrFeuille = html => { let d = document.getElementById('ocr-f'); if (d) d.remove(); d = document.createElement('div'); d.id = 'ocr-f'; d.style.cssText = 'position:fixed;inset:0;z-index:12000;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center'; d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Lecture de la bague" style="background:#F6F2E8;width:100%;max-width:560px;border-radius:22px 22px 0 0;padding:16px 14px calc(18px + env(safe-area-inset-bottom,0px))">${html}</div>`; d.addEventListener('click', ev => { if (ev.target === d) d.remove(); }); document.body.appendChild(d); return d; };
V2.ocrRemplir = (inp, v) => { if (!inp) return; inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.toast && V2.toast('✓ N° de bague rempli : ' + v); };
V2.ocrLire = inp => {
  if (!V2.ocrPret() && !navigator.onLine) return alert('La lecture de bague doit être téléchargée une première fois avec du réseau (environ 7 Mo). Ensuite elle marchera sans réseau.');
  let i = document.getElementById('ocr-fichier'); if (i) i.remove();
  i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.id = 'ocr-fichier'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => {
    const f = i.files && i.files[0]; i.remove(); if (!f) return;
    const e = V2.esc; V2.ocrFeuille(`<b class="font-display" style="font-size:18px;color:#13251e">Lecture de la bague…</b><div style="font-size:13px;color:#4B5B54;margin-top:6px">${V2.ocrPret() ? 'Quelques secondes.' : 'Première fois : téléchargement de la lecture (environ 7 Mo). Ensuite, plus besoin de réseau.'}</div><div style="height:6px;border-radius:99px;background:#E9E2D0;margin-top:12px;overflow:hidden"><div id="ocr-barre" style="height:100%;width:8%;background:#153b2e;transition:width .3s"></div></div>`);
    let txt = ''; try { const c = await V2.ocrPrepare(f); const b = document.getElementById('ocr-barre'); if (b) b.style.width = '35%'; const w = await V2.ocrWorker(); if (b) b.style.width = '70%'; const r = await w.recognize(c); txt = (r && r.data && r.data.text) || ''; } catch (x) { const d0 = document.getElementById('ocr-f'); if (d0) d0.remove(); return alert(navigator.onLine ? 'La lecture n’a pas pu démarrer sur ce téléphone. Tape le numéro à la main.' : 'Pas de réseau pour télécharger la lecture la première fois. Tape le numéro à la main.'); }
    const cs = V2.ocrCandidats(txt); window.__ocrInp = inp;
    V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">${cs.length ? 'Numéro lu' : 'Aucun numéro lu'}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
      <div style="font-size:12.5px;color:#4B5B54;margin-bottom:8px">${cs.length ? 'Vérifie toujours avec la bague. Touche le bon numéro, ou corrige-le.' : 'Reprends la photo plus près, bien à plat et avec de la lumière, ou tape le numéro.'}</div>
      ${cs.map(v => `<button type="button" class="btn w-full py-3 text-base" style="margin-bottom:6px;letter-spacing:.06em" onclick="V2.ocrRemplir(window.__ocrInp, this.dataset.v)" data-v="${e(v)}">${e(v)}</button>`).join('')}
      <div style="display:flex;gap:6px;margin-top:4px"><input id="ocr-edit" class="in text-base" style="flex:1;letter-spacing:.06em" value="${e(cs[0] || '')}" autocapitalize="characters" placeholder="Numéro"><button type="button" class="btn btn-soft text-sm px-4" onclick="V2.ocrRemplir(window.__ocrInp, document.getElementById('ocr-edit').value.trim())">OK</button></div>
      <button type="button" class="btn btn-soft w-full text-sm py-2.5" style="margin-top:8px" onclick="V2.ocrLire(window.__ocrInp)">Reprendre la photo</button>`);
  });
  i.click();
};
V2.OCR_ICO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h1M11 9v6M14 9v6M17 12h0"/></svg>';
V2.ocrBoutons = () => { try { document.querySelectorAll(V2.OCR_SEL).forEach(inp => { if (inp.dataset.ocr) return; inp.dataset.ocr = '1'; const b = document.createElement('button'); b.type = 'button'; b.className = 'ocr-btn'; b.setAttribute('aria-label', 'Lire le numéro de bague avec une photo'); b.innerHTML = V2.OCR_ICO; b.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); V2.ocrLire(inp); }; const w = document.createElement('span'); w.className = 'ocr-w'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp); w.appendChild(b); }); } catch (e) {} };
new MutationObserver(ms => { if (V2._ocrT) return; if (!ms.some(m => m.addedNodes && m.addedNodes.length)) return; V2._ocrT = requestAnimationFrame(() => { V2._ocrT = 0; V2.ocrBoutons(); }); }).observe(document.body, { childList: true, subtree: true });
setTimeout(V2.ocrBoutons, 1500);

// ===================== v403 : déclaration à la voix =====================
// « Sanglier mâle, 80 kilos, poste 12, bague 1042, à 40 mètres » → le formulaire se remplit ; on vérifie puis on enregistre.
// Android : reconnaissance du téléphone. iPhone : idem si Safari le permet, sinon le micro du clavier (dictée), qui marche aussi sans réseau.
V2.vxNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
V2.VX_NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
V2.vxChiffres = t => t.replace(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante)\b/g, m => String(V2.VX_NB[m]));
V2.vxAnalyse = (texte, especes) => {
  let t = ' ' + V2.vxChiffres(V2.vxNorm(texte)).replace(/(\d)\s*,\s*(\d)/g, '$1.$2') + ' ', r = { texte: String(texte || '') };
  const sps = (especes || []).slice().sort((a, b) => b.length - a.length);
  for (const sp of sps) { if (t.indexOf(' ' + V2.vxNorm(sp)) >= 0) { r.sp = sp; break; } }
  if (/\bmarcassin|bete rousse|jeune\b/.test(t)) r.sexe = 'jeune'; else if (/\b(femelle|laie|chevre|brebis|chevrette)\b/.test(t)) r.sexe = 'femelle'; else if (/\b(male|malle|brocard|bouc|belier|vieux|solitaire)\b/.test(t)) r.sexe = 'male';
  let m = t.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogrammes?)\b/); if (m) r.poids = m[1];
  m = t.match(/\bposte\s*(?:n\s*°|numero|n°)?\s*([a-z]?\d+[a-z]?|[a-z]+\d*)/); if (m) r.poste = m[1];
  m = t.match(/\b(?:bague|bracelet)\s*(?:n\s*°|numero|n°)?\s*((?:[a-z]{1,4}\s?)?\d[\d -]*)/); if (m) r.bague = m[1].trim().replace(/[\s-]+$/, '').replace(/\s+/g, '').toUpperCase();
  m = t.match(/(\d+)\s*(m|metre|metres)\b/); if (m) r.dist = m[1];
  if (!r.sp) { const alias = [[/\b(laie|marcassin|solitaire|ragot)\b/, 'Sanglier'], [/\b(brocard|chevrette|chevrillard)\b/, 'Chevreuil'], [/\b(cerf|daguet)\b/, 'Cerf']]; for (const [re, sp] of alias) if (re.test(t)) { const c = sps.find(x => V2.vxNorm(x) === V2.vxNorm(sp)) || (re.source.indexOf('brocard') >= 0 && sps.find(x => /brocard|chevrette|chevrillard/i.test(x))); if (c) { r.sp = c; break; } } }
  m = t.match(/\b(?:tireur|tire par|par)\s+([a-z-]{2,20})/); if (m) r.tireur = m[1];
  return r;
};
V2.vxResume = r => [r.sp, r.sexe === 'male' ? 'mâle' : r.sexe === 'femelle' ? 'femelle' : r.sexe === 'jeune' ? 'jeune' : '', r.poids ? r.poids + ' kg' : '', r.poste ? 'poste ' + r.poste : '', r.bague ? 'bague ' + r.bague : '', r.dist ? r.dist + ' m' : '', r.tireur ? 'tireur ' + r.tireur : ''].filter(Boolean).join(' · ');
V2.vxDispo = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition || (window.MediaRecorder && navigator.mediaDevices));
V2.vxIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="22"/></svg>';
// la feuille d'écoute : texte modifiable, puis « Remplir »
V2.vxOuvrir = (especes, appliquer) => {
  V2._vx = { especes, appliquer }; const ok = V2.vxDispo();
  const d = V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">Dire le prélèvement</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="V2.vxStop();document.getElementById('ocr-f').remove()">✕</button></div>
    <div style="font-size:12.5px;color:#4B5B54;margin-bottom:8px">Par exemple : « Sanglier mâle, 80 kilos, poste 12, bague 1042, à 40 mètres ».${ok ? '' : '<br><b>Touche la case, puis le micro du clavier pour dicter.</b>'}</div>
    ${ok ? `<button type="button" id="vx-mic" class="vx-mic" onclick="V2.vxEcoute()" aria-label="Parler">${V2.vxIco}<span>Toucher pour parler</span></button>` : ''}
    <textarea id="vx-txt" class="in text-base" rows="2" style="margin-top:8px" placeholder="Ce que tu as dit apparaît ici" oninput="V2.vxMaj()"></textarea>
    <div id="vx-res" style="font-size:13px;font-weight:700;color:#153b2e;min-height:20px;margin:8px 2px"></div>
    <button type="button" class="btn w-full py-3 text-base" onclick="V2.vxRemplir()">Remplir le formulaire</button>`);
  if (ok) setTimeout(V2.vxEcoute, 250); else setTimeout(() => { const x = document.getElementById('vx-txt'); if (x) x.focus(); }, 200);
  return d;
};
V2.vxMaj = () => { const x = document.getElementById('vx-txt'), r = document.getElementById('vx-res'); if (!x || !r) return; const a = V2.vxAnalyse(x.value, V2._vx && V2._vx.especes); const t = V2.vxResume(a); r.textContent = t ? 'Compris : ' + t : (x.value.trim() ? 'Je n’ai pas reconnu d’espèce, de poids ou de poste.' : ''); };
V2.vxStop = () => { try { V2._vxRec && V2._vxRec.abort(); } catch (e) {} V2._vxRec = null; const b = document.getElementById('vx-mic'); if (b) b.classList.remove('on'); };
V2.vxEcoute = () => {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return; V2.vxStop();
  const rec = new R(); V2._vxRec = rec; rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
  const b = document.getElementById('vx-mic'), x = document.getElementById('vx-txt'); if (b) { b.classList.add('on'); b.querySelector('span').textContent = 'J’écoute…'; }
  const base = x ? x.value.trim() : '';
  rec.onresult = ev => { let s = ''; for (let i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; if (x) { x.value = (base ? base + ' ' : '') + s; V2.vxMaj(); } };
  rec.onerror = ev => { const e = String(ev && ev.error || ''); if (b) { b.classList.remove('on'); b.querySelector('span').textContent = 'Toucher pour parler'; }
    if (/not-allowed|service-not-allowed/.test(e)) { const m = document.getElementById('vx-res'); if (m) m.textContent = 'Le micro n’est pas autorisé pour l’appli. Utilise le micro du clavier dans la case ci-dessus.'; if (x) x.focus(); }
    else if (/network/.test(e)) { const m = document.getElementById('vx-res'); if (m) m.textContent = 'Pas de réseau pour la reconnaissance : utilise le micro du clavier dans la case.'; if (x) x.focus(); } };
  rec.onend = () => { if (b) { b.classList.remove('on'); b.querySelector('span').textContent = 'Toucher pour parler'; } V2._vxRec = null; };
  try { rec.start(); } catch (e) { if (x) x.focus(); }
};
V2.vxRemplir = () => { const x = document.getElementById('vx-txt'); const a = V2.vxAnalyse(x ? x.value : '', V2._vx && V2._vx.especes); if (!V2.vxResume(a)) return alert('Je n’ai rien reconnu. Redis par exemple : « Sanglier mâle 80 kilos poste 12 ».'); V2.vxStop(); const f = document.getElementById('ocr-f'); if (f) f.remove(); try { V2._vx.appliquer(a); V2.toast && V2.toast('✓ Rempli : ' + V2.vxResume(a) + ' — vérifie puis enregistre'); } catch (e) {} };
// --- déclaration de tir (battue)
V2.vxBattue = prefix => {
  const sel = document.getElementById(prefix + 'sp'); const sps = sel ? [...sel.options].map(o => o.value) : [];
  V2.vxOuvrir(sps.concat(['Chevreuil']), a => {
    let sp = a.sp; if (sp === 'Chevreuil') sp = a.sexe === 'femelle' ? 'Chevrette' : a.sexe === 'jeune' ? 'Chevrillard' : 'Brocard'; if (sp === 'Cerf' && a.sexe === 'femelle' && sps.includes('Biche')) sp = 'Biche'; if (sp === 'Cerf' && a.sexe === 'jeune' && sps.includes('Faon')) sp = 'Faon';
    if (sp && sel && sps.includes(sp)) { sel.value = sp; try { kfSync(prefix); } catch (e) {} }
    const w = document.getElementById(prefix + 'w'); if (w && a.poids) w.value = a.poids;
    const br = document.getElementById(prefix + 'br'); if (br && a.bague) br.value = a.bague;
    const ps = document.getElementById(prefix + 'p'); if (ps && a.poste && !ps.disabled) { const o = [...ps.options].find(o => { const p = (s.postes || []).find(x => String(x.id) === o.value); return p && V2.vxNorm(String(p.numero || p.nom || '')).replace(/^poste\s*/, '') === a.poste; }); if (o) { ps.value = o.value; ps.dispatchEvent(new Event('change', { bubbles: true })); } }
    const hs = document.getElementById(prefix + 'h'); if (hs && a.tireur && !hs.disabled) { const o = [...hs.options].find(o => o.value && V2.vxNorm(o.textContent).split(/\s+/).includes(a.tireur)); if (o) { hs.value = o.value; hs.dispatchEvent(new Event('change', { bubbles: true })); } }
  });
};
// --- Carnet d'Or
V2.vxCarnet = () => {
  V2.vxOuvrir(V2.apSp.filter(x => x !== 'Autre'), a => {
    const A = V2.ap, x = A.draft; if (!x) return; x.prise = true; if (!x.prises || !x.prises.length) x.prises = [V2.apAnimal()]; const i = Math.min(x.act || 0, x.prises.length - 1), an = { ...x.prises[i] };
    if (a.sp) an.sp = a.sp; const cats = V2.apCat[an.sp] || [];
    if (a.sexe && cats.length) { const c = a.sexe === 'male' ? cats[0] : a.sexe === 'femelle' ? cats[1] : cats[2]; if (c) an.sexe = c; }
    if (a.poids) an.poids = a.poids; if (a.dist) an.dist = a.dist; if (a.bague) an.bracelet = a.bague;
    if (a.poste) x.note = ((x.note || '') + (x.note ? ' · ' : '') + 'Poste ' + a.poste).slice(0, 500);
    x.prises[i] = an; V2.apRedraw ? V2.apRedraw() : V2.apDraw();
  });
};
// boutons micro posés dans les formulaires
V2.vxBoutons = () => {
  try {
    document.querySelectorAll('form[onsubmit^="submitKillForm"]').forEach(f => { if (f.querySelector('.vx-btn')) return; const m = (f.getAttribute('onsubmit') || '').match(/submitKillForm\(event,'([^']*)'\)/); const p = m ? m[1] : ''; const b = document.createElement('button'); b.type = 'button'; b.className = 'vx-btn'; b.innerHTML = V2.vxIco + '<span>Dire le prélèvement</span>'; b.onclick = () => V2.vxBattue(p); f.insertBefore(b, f.firstChild); });
    const box = document.getElementById('ap-box'); if (box && V2.ap && V2.ap.view === 'form' && !box.querySelector('.vx-btn')) { const an = box.querySelector('[data-an="bracelet"]'); if (an) { const b = document.createElement('button'); b.type = 'button'; b.className = 'vx-btn'; b.innerHTML = V2.vxIco + '<span>Dire le prélèvement</span>'; b.onclick = V2.vxCarnet; const h = box.firstElementChild; if (h && h.nextSibling) box.insertBefore(b, h.nextSibling); else box.appendChild(b); } }
  } catch (e) {}
};
new MutationObserver(ms => { if (V2._vxT) return; if (!ms.some(m => m.addedNodes && m.addedNodes.length)) return; V2._vxT = requestAnimationFrame(() => { V2._vxT = 0; V2.vxBoutons(); }); }).observe(document.body, { childList: true, subtree: true });

// ===================== v403 : vue réalité augmentée au poste =====================
// La caméra montre le paysage ; par-dessus : horizon qui suit l'inclinaison, règle de cap, postes occupés (photo + nom),
// habitations, routes et local de chasse avec leur distance, bandes rouges des angles interdits (règle des 30°).
V2.bsIncl = e => { if (typeof e.beta === 'number') V2.bs.beta = V2.bs.beta == null ? e.beta : V2.bs.beta + (e.beta - V2.bs.beta) * .3; };
(() => {
  const o0 = V2.bsOpen, c0 = V2.bsClose;
  V2.bsOpen = async (mode) => { if (mode) V2.bs.mode = mode; const r = await o0(); try { window.addEventListener('deviceorientation', V2.bsIncl, true); } catch (e) {} if (mode === 'cam' && V2.bs.mode !== 'cam') V2.bsMode('cam'); return r; };
  V2.bsClose = () => { try { window.removeEventListener('deviceorientation', V2.bsIncl, true); } catch (e) {} return c0(); };
})();
V2.BS_ICO = {
  poste: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  maison: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  route: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3L5 21M16 3l3 18M12 4v3M12 11v3M12 18v2"/></svg>'
};
V2.bsDistTxt = d => d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m';
V2.bsAr = (cibles, cap) => {
  const ar = document.getElementById('bs-ar'); if (!ar) return; const W = ar.clientWidth || innerWidth, H = ar.clientHeight || innerHeight, esc = V2.esc;
  const FOV = W > H ? 66 : 50, VFOV = W > H ? 40 : 66; // champ de vue moyen d'un appareil photo de téléphone
  if (cap == null) { ar.innerHTML = '<div class="ar-msg">Tourne doucement le téléphone… la boussole cherche le nord.</div>'; return; }
  const beta = V2.bs.beta == null ? 90 : V2.bs.beta, hz = H / 2 + (beta - 90) / VFOV * H; // ligne d'horizon
  let h = '';
  // bandes rouges des angles interdits
  cibles.forEach(c => { const e = V2.geo.ecart(c.cap, cap); if (Math.abs(e) > FOV / 2 + V2.ANGLE) return; const x1 = W / 2 + (e - V2.ANGLE) / FOV * W, x2 = W / 2 + (e + V2.ANGLE) / FOV * W; h += `<div class="bs-band" style="left:${Math.max(0, x1)}px;width:${Math.max(0, Math.min(W, x2) - Math.max(0, x1))}px"></div>`; });
  // horizon
  if (hz > -20 && hz < H + 20) h += `<div class="ar-hz" style="top:${hz}px"></div>`;
  // règle de cap
  let reg = ''; for (let a = Math.ceil((cap - FOV / 2) / 5) * 5; a <= cap + FOV / 2; a += 5) { const x = W / 2 + V2.geo.ecart(a, cap) / FOV * W, aa = (a % 360 + 360) % 360, card = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' }[aa]; reg += `<span class="ar-tick${aa % 15 ? '' : ' g'}" style="left:${x}px">${card ? `<b${aa === 0 ? ' class="n"' : ''}>${card}</b>` : (aa % 15 ? '' : aa)}</span>`; }
  h += `<div class="ar-regle">${reg}<i class="ar-cap">${Math.round(cap)}°</i></div>`;
  // étiquettes, les plus proches devant ; empilées pour ne pas se chevaucher
  const vis = cibles.map(c => ({ ...c, e: V2.geo.ecart(c.cap, cap) })).filter(c => Math.abs(c.e) <= FOV / 2 + 3).sort((a, b) => b.d - a.d), pris = [];
  vis.forEach(c => {
    const x0 = W / 2 + c.e / FOV * W, x = Math.max(86, Math.min(W - 86, x0)); let y = hz - 46 - Math.max(0, 60 - c.d / 20); // plus c'est loin, plus c'est près de l'horizon
    while (pris.some(p => Math.abs(p[0] - x) < 120 && Math.abs(p[1] - y) < 40)) y -= 42; pris.push([x, y]);
    const dans = Math.abs(c.e) < V2.ANGLE, av = c.k === 'poste' && c.hid && V2.pfAv ? V2.pfAv(c.hid, 26, c.qui) : '';
    h += `<div class="ar-tag ${c.k}${dans ? ' dans' : ''}" style="left:${x}px;top:${y}px"><span class="ar-i">${av || V2.BS_ICO[c.k] || ''}</span><span class="ar-t"><b>${esc(c.k === 'poste' && c.qui ? c.qui : c.nom)}</b><small>${esc(c.k === 'poste' && c.qui ? c.nom + ' · ' : '')}${V2.bsDistTxt(c.d)}</small></span><i class="ar-pied" style="height:${Math.max(8, hz - y - 30)}px;margin-left:${Math.round(x0 - x)}px"></i></div>`;
  });
  // ce qui est hors du champ : petites flèches sur les côtés
  const g = cibles.filter(c => V2.geo.ecart(c.cap, cap) < -FOV / 2 - 3).length, d = cibles.filter(c => V2.geo.ecart(c.cap, cap) > FOV / 2 + 3).length;
  if (g) h += `<div class="ar-cote g">‹ ${g}</div>`; if (d) h += `<div class="ar-cote d">${d} ›</div>`;
  h += '<div class="bs-mire"></div>';
  if (V2.bs.acc && V2.bs.acc > 40) h += `<div class="ar-msg bas">GPS peu précis (± ${V2.bs.acc} m) : distances approximatives.</div>`;
  ar.innerHTML = h;
};
// accès direct à la vue caméra
V2.arOuvrir = () => V2.bsOpen('cam');
// petit bouton en relief « vue caméra », à côté de la boussole (accueil chasseur et chef)
(() => { const i0 = V2.bsIco; V2.bsIco = () => `<span class="bs-duo">${i0()}<button type="button" class="bs-ico ar-ico" onclick="V2.arOuvrir()" aria-label="Vue caméra au poste (réalité augmentée)" title="Vue caméra au poste"><span class="bs-ico-f"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#153b2e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V6a2 2 0 0 1 2-2h2M17 4h2a2 2 0 0 1 2 2v2M21 16v2a2 2 0 0 1-2 2h-2M7 20H5a2 2 0 0 1-2-2v-2"/><path d="M12 7l-3.5 6h7z" fill="#dc2626" stroke="#dc2626"/><circle cx="12" cy="16.5" r="1.2" fill="#153b2e"/></svg></span></button></span>`; })();


// v404 : « Dessiner la zone sur la carte » depuis la liste des zones : ouvre le tracé guidé, nom et couleur déjà remplis
V2.zoneDessiner = (nom, col) => {
  try { if (typeof subTabs !== 'undefined') subTabs.territoire = 'map'; go('territoire'); } catch (e) {}
  setTimeout(() => { try { activateMapTool('zone'); const n = document.getElementById('mt-z-nom'), c = document.getElementById('mt-z-col'); if (n) n.value = nom || ''; if (c && col) { if (![...c.options].some(o => o.value === col)) c.add(new Option('Couleur choisie', col)); c.value = col; } V2.zdBar && V2.zdBar(); } catch (e) {} }, 250);
};

// v405 : chez le chef, « Postes & Zones » s'ouvre depuis la Carte (l'onglet du bas laisse la place au Chat)
(() => { try { const s0 = setSubTab; setSubTab = function (section, sub) { try { if (section === 'territoire' && sub === 'posts' && isChiefAuthenticated() && typeof ChiefConsole !== 'undefined') { ChiefConsole.setTab('zones'); return; } } catch (e) {} return s0.apply(this, arguments); }; } catch (e) {} })();

