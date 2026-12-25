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

