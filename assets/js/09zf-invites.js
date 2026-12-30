/* ===== v575 : les invités et le groupe de la battue (demandes de Rémi, 30/12/2026) =====
   1. Un invité ne voit pas le chat « Toute l'équipe » : seulement les groupes où il est.
   2. Battue publiée = un groupe au nom de la zone, pour les présents, postés, traqueurs, signataires (invités compris) et le chef qui publie.
      cabane/c/bat_<date>_<demi-journée> = un groupe ordinaire avec bat (date), z (zone). Même zone matin et après-midi = un seul groupe.
      partis/<clé> = a quitté ou a été retiré : jamais remis. cabane/batNon/<id> = groupe supprimé : jamais recréé. */
V2.invMoi = () => { const m = V2.moi(); return Boolean(m && V2.locInv(m) && !(V2.estChef && V2.estChef())); };
(() => { const c0 = V2.cabConvs; V2.cabConvs = () => { const l = c0(); return V2.invMoi() ? l.filter(x => x[0] !== V2.CAB_EQ) : l; };
  const e0 = V2.cabEcouteConv; V2.cabEcouteConv = function (cid) { if (cid === V2.CAB_EQ && V2.invMoi()) { V2.CAB.msgs[V2.CAB_EQ] = {}; if (!V2._invMem) { V2._invMem = 1; V2.cabMemOublier(); } return; } return e0.apply(this, arguments); };
  const m0 = V2.cabMembres; V2.cabMembres = cid => { const l = m0(cid); return cid === V2.CAB_EQ ? l.filter(k => !V2.locInv(V2.cabH(k))) : l; };
  const r0 = V2.cabRendu; V2.cabRendu = function () { if (V2.CAB.vue === V2.CAB_EQ && V2.invMoi()) V2.CAB.vue = 'accueil'; return r0.apply(this, arguments); };
  const a0 = V2.cabAller; V2.cabAller = cid => { if ((!cid || String(cid) === V2.CAB_EQ) && V2.invMoi()) { try { go('chat'); } catch (e) {} V2.cabRetour(); return; } return a0(cid); };
  const h0 = V2.cabAccueilHtml; V2.cabAccueilHtml = () => { const h = h0(); if (!V2.invMoi()) return h; const d = document.createElement('div'); d.innerHTML = h; d.querySelectorAll('.cab-fab,.cab-enl,[onclick="V2.cabNouveau()"]').forEach(x => x.remove()); const l = d.querySelector('.cab-liste'); if (l && !l.children.length) l.innerHTML = '<div class="cab-vide"><b>Pas encore de groupe</b>Tu es invité : dès que le chef publie la battue, son groupe apparaît ici.</div>'; return d.innerHTML; }; })();

/* ----- le groupe de la battue ----- */
V2.grpId = (d, n) => 'bat_' + String(d).replace(/\D/g, '') + '_' + n;
/* rangé 7 jours après la battue : il ne remplit plus la liste */
V2.grpVieux = c => { if (!c || !c.bat) return false; const t = new Date(c.bat + 'T12:00').getTime(); return t > 0 && Date.now() - t > 7.5 * 864e5; };
V2.grpNom = (x, d, n) => { const z = (s.zones || []).find(q => q && String(q.id) === String(x.zoneId)), nom = String((z && z.nom) || x.secteur || '').trim() || 'Battue ' + (String(n) === '2' ? 'de l’après-midi' : 'du matin'), j = new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); return nom.slice(0, 40 - j.length - 3) + ' · ' + j; };
/* qui est de la battue : clé → nom */
V2.grpGens = (x, d, n) => { const o = {}, H = s.hunters || [], ids = new Set(Object.values(x.as || {}).filter(Boolean).map(String).concat((x.trackers || []).map(t => String((t && t.hunterId) || '')), Object.keys(x.consignesAck || {})));
  H.forEach(h => { if (h && h.id != null && !absentDemi(h, d, n) && (ids.has(String(h.id)) || isHunterPresentForDate(h, d, n))) o[V2.cleFb(h.id)] = hn(h); }); return o; };
V2.grpSync = () => { try {
  const C = V2.CAB, me = V2.cabMoi(); if (!C.on || !C.tous || C.batNon === undefined || !syReady || navigator.onLine === false || !me || V2.adminOn || !isChiefAuthenticated()) return;
  const auj = toIsoLocal(new Date()), ecrit = (p, v) => fbRef.child('cabane/c/' + p).set(v).catch(() => {});
  Object.keys(s.battues || {}).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= auj && !(s.deletedBattues || {})[d]).forEach(d => { const S = (s.battues[d] || {}).sessions || {}, G = {};
    ['1', '2'].forEach(n => { const x = S[n]; if (!x || !x.published || (s.deletedBattueSessions || {})[d + '_' + n]) return; let id = V2.grpId(d, n); const m = S['1'];
      if (n === '2' && m && m.published && m.zoneId && String(m.zoneId) === String(x.zoneId) && G[V2.grpId(d, '1')] && !C.tous[id]) id = V2.grpId(d, '1');
      const g = G[id] = G[id] || { x, n, gens: {} }; Object.assign(g.gens, V2.grpGens(x, d, n)); });
    Object.entries(G).forEach(([id, g]) => { if ((C.batNon || {})[id]) return; const c = C.tous[id], nom = V2.grpNom(g.x, d, g.n), z = String(g.x.zoneId || '');
      if (!c) { if (g.x.heureCloture) return; /* battue déjà clôturée : pas de groupe après coup */ const mb = { [me.k]: true }, no = { [me.k]: me.n }; Object.entries(g.gens).forEach(([k, v]) => { mb[k] = true; no[k] = v; }); const v = C.tous[id] = { type: 'groupe', nom, membres: mb, noms: no, bat: d, z, cree: { a: me.k, n: me.n, t: Date.now() } }; return ecrit(id, v); }
      if (String(c.z || '') !== z) { c.z = z; c.nom = nom; ecrit(id + '/z', z); ecrit(id + '/nom', nom); } /* zone changée après la publication ; un nom changé à la main reste */
      Object.entries(g.gens).forEach(([k, v]) => { if ((c.membres || {})[k] || (c.partis || {})[k]) return; (c.membres = c.membres || {})[k] = true; ecrit(id + '/membres/' + k, true); ecrit(id + '/noms/' + k, v); }); }); });
} catch (e) {} };
setInterval(cdoBg(() => V2.grpSync()), 6000);
(() => { const e0 = V2.cabEcoute; V2.cabEcoute = function () { const av = V2.CAB.on, r = e0.apply(this, arguments); if (!av && V2.CAB.on) try { fbRef.child('cabane/batNon').on('value', x => { V2.CAB.batNon = x.val() || {}; }, () => {}); } catch (e) {} return r; };
  if (V2.CAB.on) try { fbRef.child('cabane/batNon').on('value', x => { V2.CAB.batNon = x.val() || {}; }, () => {}); } catch (e) {}
  const s0 = ChiefConsole.saveCarnet; ChiefConsole.saveCarnet = function () { const r = s0.apply(this, arguments); setTimeout(V2.grpSync, 600); return r; };
  const parti = (cid, k) => { if (/^bat_/.test(cid)) fbRef.child('cabane/c/' + cid + '/partis/' + k).set(true).catch(() => {}); };
  const q0 = V2.cabQuitter; V2.cabQuitter = cid => { const me = V2.cabMoi(), r = q0(cid); if (me && !V2.CAB.conv[cid]) parti(cid, me.k); return r; };
  const t0 = V2.cabRetirer; V2.cabRetirer = (cid, k) => { const f0 = window.confirm; let oui = false; window.confirm = m => (oui = f0.call(window, m)); try { t0(cid, k); } finally { window.confirm = f0; } if (oui) parti(cid, k); };
  const d0 = V2.cabSupprConv; V2.cabSupprConv = cid => { const r = d0(cid); if (/^bat_/.test(cid) && !V2.CAB.conv[cid]) { (V2.CAB.batNon = V2.CAB.batNon || {})[cid] = true; fbRef.child('cabane/batNon/' + cid).set(true).catch(() => {}); } return r; };
  const j0 = V2.cabAjouter; V2.cabAjouter = (cid, ks) => { if (/^bat_/.test(cid)) (ks || []).forEach(k => fbRef.child('cabane/c/' + cid + '/partis/' + k).remove().catch(() => {})); return j0(cid, ks); }; })();
