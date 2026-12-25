// Carnet d’Or — partie 7/8 (07-carnet-dor). Découpé de index.html sans changement de code.

// côté chef
V2.pendList = () => Object.entries(V2._pend).filter(([, x]) => x && typeof x === 'object' && x.email).map(([id, x]) => ({ ...x, id })).sort((a, b) => (a.at || 0) - (b.at || 0));
V2.pendHtml = () => {
  const l = V2.pendList(); if (!l.length) return '';
  const z = { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };
  return `<div class="sheet space-y-2" style="border:2px solid #C2410C"><div class="font-display font-extrabold text-sm text-[#13251e]">🆕 Demandes d’inscription (${l.length})</div>
    <div class="text-[11px] text-slate-600">Ces personnes n’ont accès à rien tant que vous n’avez pas accepté.</div>
    ${l.map(x => { const m = V2.pendMatch(x), chef = V2.chDemande(x), i = V2.esc(x.id); return `<div class="sheet-alt space-y-1.5 text-xs">
      <div><b>${V2.esc(x.prenom)} ${V2.esc(x.nom)}</b> · demande un accès <b>${chef ? 'chef de battue' : 'chasseur'}</b></div>
      <div class="text-[11px] text-slate-600" style="overflow-wrap:anywhere">${V2.esc(x.email)} · Tél : ${V2.esc(x.telephone || 'non donné')} · ${new Date(Number(x.at) || 0).toLocaleString('fr-FR', z)}</div>
      ${m ? `<div class="text-[11px] font-bold text-[#9a3412]">Déjà dans l’équipe (tél. ${V2.esc(m.telephone || 'non renseigné')}) : accepter lui donne accès à cette fiche, sans doublon. Vérifiez que c’est bien cette personne.</div>` : ''}
      ${chef ? `<button type="button" data-pend-ok="${i}" data-pend-role="chef" class="btn w-full text-[11px] py-2">✓ Accepter comme chef de battue</button>` : ''}
      <div class="flex gap-1.5"><button type="button" data-pend-ok="${i}" data-pend-role="chasseur" class="btn ${chef ? 'btn-soft ' : ''}text-[11px] py-2 px-2 flex-1">${chef ? 'Accepter comme chasseur' : '✓ Accepter'}</button><button type="button" data-pend-no="${i}" class="btn btn-danger text-[11px] py-2 px-3">Refuser</button></div></div>`; }).join('')}</div>`;
};
V2.pendPaint = () => {
  const l = V2.pendList(); let chief = false; try { chief = isChiefAuthenticated() && (!!getCurrentHunter() || V2.adminOn); } catch (e) {}
  document.querySelectorAll('[data-pend-list]').forEach(d => { const h = chief ? V2.pendHtml() : ''; if (d.__h !== h) { d.innerHTML = h; d.__h = h; } });
  let b = document.getElementById('pend-banner'); const sig = l.map(x => x.id).join();
  if (!chief || !l.length || V2._pendHide === sig) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'pend-banner'; b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:104px;z-index:2400;background:#C2410C;color:#fff;border-radius:14px;padding:10px 12px;font:800 13px "Plus Jakarta Sans",sans-serif;display:flex;gap:8px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.3)'; document.body.appendChild(b); }
  const h = `<span style="flex:1">🆕 ${l.length === 1 ? V2.esc(l[0].prenom + ' ' + l[0].nom) + ' demande à rejoindre l’équipe' : l.length + ' demandes d’inscription à valider'}</span><button type="button" data-pend-see style="background:#fff;color:#9a3412;border:0;border-radius:10px;padding:8px 12px;font-weight:800">Voir</button><button type="button" data-pend-hide aria-label="Fermer" style="background:none;border:0;color:#fff;padding:8px;font-weight:800">✕</button>`;
  if (b.__h !== h) { b.innerHTML = h; b.__h = h; }
};
V2.pendAccept = async (id, asChief) => {
  const x = V2._pend[id]; if (!x || !isChiefAuthenticated() || V2._pendBusy) return; if (!V2.chDemande(x)) asChief = false;
  const m = V2.pendMatch(x), who = x.prenom + ' ' + x.nom;
  if (!confirm(asChief ? 'Donner à ' + who + ' un accès CHEF DE BATTUE complet ?' : m ? 'Donner à ' + who + ' l’accès à la fiche déjà présente dans l’équipe ?' : 'Accepter ' + who + ' dans l’équipe ?')) return;
  V2._pendBusy = true;
  try {
    if (m) { if (asChief) m.role = 'Chef de battue'; m.email = x.email; m.password = x.password; if (!m.telephone && x.telephone) m.telephone = x.telephone; }
    else {
      const base = (V2.slug(x.prenom) + '.' + V2.slug(x.nom)).replace(/^\.+|\.+$/g, '') || 'chasseur'; let login = base, n = 2;
      while ((s.hunters || []).some(h => h && stripAccents(getHunterLoginId(h)) === login)) login = base + n++;
      if (!Array.isArray(s.hunters)) s.hunters = [];
      s.hunters.push({ id, prenom: x.prenom, nom: x.nom, email: x.email, telephone: x.telephone || '', identifiant: login, password: x.password, pin: String(Math.floor(1000 + Math.random() * 9000)), role: asChief ? 'Chef de battue' : 'Posté', commune: x.commune || s.commune || '', present: false });
    }
    const ok = await saveState({ immediate: true });
    if (!ok) { V2.toast('Pas de réseau : la demande reste affichée, réessayez'); return; }
    if (asChief) V2.chDroit(m ? m.id : id, true);
    await fbRef.child('pendingSignups').child(id).remove();
    V2.toast('✓ ' + who + ' peut maintenant se connecter');
  } catch (e) { V2.toast('Ça n’a pas marché : vérifie le réseau et réessaie'); }
  finally { V2._pendBusy = false; renderLoginSelect(); if (ChiefConsole.render) ChiefConsole.render(); V2.pendPaint(); }
};
V2.slug = x => stripAccents(x).replace(/[^a-z0-9]+/g, '.');
V2.pendRefuse = id => {
  const x = V2._pend[id]; if (!x || !isChiefAuthenticated() || !confirm('Refuser la demande de ' + x.prenom + ' ' + x.nom + ' ?')) return;
  fbRef.child('pendingSignups').child(id).remove().then(() => V2.toast('Demande refusée'), () => V2.toast('Ça n’a pas marché : vérifie le réseau et réessaie'));
};
document.addEventListener('click', e => {
  const c = k => e.target.closest && e.target.closest('[' + k + ']'); let b;
  if ((b = c('data-pend-ok'))) V2.pendAccept(b.getAttribute('data-pend-ok'), b.getAttribute('data-pend-role') === 'chef');
  else if ((b = c('data-pend-no'))) V2.pendRefuse(b.getAttribute('data-pend-no'));
  else if (c('data-pend-see')) { V2._pendHide = V2.pendList().map(x => x.id).join(); go('chef'); ChiefConsole.setTab('equipe'); V2.pendPaint(); setTimeout(() => { const d = document.querySelector('[data-pend-list]'); if (d) d.scrollIntoView({ block: 'start' }); }, 200); }
  else if (c('data-pend-hide')) { V2._pendHide = V2.pendList().map(x => x.id).join(); V2.pendPaint(); }
});
try { fbRef.child('pendingSignups').on('value', sn => { V2._pend = sn.val() || {}; V2._pendRead = true; V2.pendPaint(); V2.signupPaint(); }, () => {}); } catch (e) {}
setInterval(() => { try { V2.pendPaint(); V2.signupPaint(); } catch (e) {} }, 3000);
