

/* ===== v521 : protection du rôle de chef de battue =====
   La seule liste qui compte est acces/<équipe> (protégée par les règles : seuls un chef ou l'administrateur y écrivent). Le rôle écrit dans une fiche n'est qu'un affichage : il est remis d'accord avec la liste.
   Première équipe : l'administrateur valide (serveur /equipe-creer). Ensuite un chef nomme ou retire un chef. */
V2.chEst = h => /chef/i.test(String((h && h.role) || ''));
/* Premier chef : seulement par l'administrateur, dans une équipe qui n'en a aucun */
V2.chPremier = x => Boolean(V2.adminOn && x && x.nouvelle && !(s.hunters || []).some(V2.chEst));
V2.chCle = () => 'acca_droits_v1|' + ROOT_NAME;
V2.chFile = q => { try { if (q) localStorage.setItem(V2.chCle(), JSON.stringify(q)); else return JSON.parse(localStorage.getItem(V2.chCle()) || '{}') || {}; } catch (e) {} return q || {}; };
V2.chDroit = (id, chef) => { const q = V2.chFile(); q[V2.encKey(id)] = chef ? 'chef' : 'chasseur'; V2.chFile(q); return V2.chEnvoyer(); };
/* Les nominations faites sans réseau attendent ici */
V2.chEnvoyer = async () => { const q = V2.chFile(), l = Object.keys(q); if (!l.length || !V2.fbUser() || !navigator.onLine || (!V2.adminOn && !isChiefAuthenticated())) return;
  for (const k of l) { try { await db.ref('acces/' + ROOT_NAME + '/' + k).set(q[k]); } catch (e) { if (!/denied/i.test(String(e && (e.code || e.message)))) return; V2.toast('Ce changement de chef a été refusé : seul un chef de battue peut le faire'); } const r = V2.chFile(); if (r[k] === q[k]) { delete r[k]; V2.chFile(r); } } };
/* Une fiche qui ne dit pas la même chose que la liste est corrigée, après l'avoir vue trois fois de suite (un autre chef est peut-être en train de nommer quelqu'un) */
V2._chVus = {};
V2.chCorriger = (hs, A) => { if (!Object.values(A).includes('chef')) return false; const q = V2.chFile(); let n = 0; hs.forEach(h => { const k = V2.encKey(h.id), veut = A[k] === 'chef'; if (!A[k] || k in q || V2.chEst(h) === veut) { delete V2._chVus[k]; return; } V2._chVus[k] = (V2._chVus[k] || 0) + 1; if (V2._chVus[k] < 3) return; delete V2._chVus[k]; h.role = veut ? 'Chef de battue' : 'Traqueur et posté'; n++; }); return n > 0; };
/* Tous les boutons du chef qui peuvent changer un rôle passent par ici */
V2.chApres = av => { if (!V2.adminOn && !isChiefAuthenticated()) return; const hs = (s.hunters || []).filter(Boolean), nv = hs.filter(h => V2.chEst(h) && !(av.get(String(h.id)) || {}).chef), ot = hs.filter(h => !V2.chEst(h) && (av.get(String(h.id)) || {}).chef); if (!nv.length && !ot.length) return; let refait = false;
  nv.forEach(h => { if (confirm('Donner les droits de chef de battue à ' + hn(h) + ' ?\n\nIl pourra préparer les battues, gérer l’équipe, voir les codes PIN et nommer d’autres chefs.')) V2.chDroit(h.id, true); else { h.role = (av.get(String(h.id)) || {}).role || 'Traqueur et posté'; refait = true; } });
  ot.forEach(h => { if (hs.some(V2.chEst)) V2.chDroit(h.id, false); else { h.role = av.get(String(h.id)).role; refait = true; alert('Il faut toujours au moins un chef de battue dans l’équipe. Nomme d’abord un autre chef.'); } });
  return refait; };
V2.chAvant = () => new Map((s.hunters || []).filter(Boolean).map(h => [String(h.id), { chef: V2.chEst(h), role: h.role || '' }]));
/* L'envoi aux autres téléphones attend la réponse à « Donner les droits de chef ? » : sinon la fiche partirait avant un « Annuler » */
V2.chEnveloppe = f0 => function () { const av = V2.chAvant(), envoi = saveState; let dem = null, r, refait = false; saveState = (...a) => { dem = a; return Promise.resolve(true); }; try { r = f0.apply(this, arguments); } finally { saveState = envoi; }
  try { refait = V2.chApres(av); } catch (e) { console.warn('chefs', e); } if (dem || refait) saveState(...(dem || [{ immediate: true }])); if (refait) { renderLoginSelect(); renderAll(); if (ChiefConsole.render && tab === 'chef') ChiefConsole.render(); } return r; };
V2.chDernier = id => { const c = (s.hunters || []).filter(V2.chEst); if (c.length !== 1 || String(c[0].id) !== String(id)) return false; alert('C’est le seul chef de battue de l’équipe. Nomme d’abord un autre chef.'); return true; };
['toggleChiefRoleOnCommune', 'saveChiefAccountEdit', 'createChiefAccountOnCommune', 'saveTeamHunterEdit', 'addHunter', 'saveGuest'].forEach(n => { if (typeof ChiefConsole[n] === 'function') ChiefConsole[n] = V2.chEnveloppe(ChiefConsole[n]); });
addChiefAccountFromSettings = V2.chEnveloppe(addChiefAccountFromSettings); saveChiefAccountById = V2.chEnveloppe(saveChiefAccountById);
(() => { const d0 = deleteChiefAccountById; deleteChiefAccountById = V2.chEnveloppe(function (id) { if (V2.chDernier(id)) return; return d0.apply(this, arguments); }); const h0 = ChiefConsole.delHunter; if (h0) ChiefConsole.delHunter = function (id) { if (V2.chDernier(id)) return; return h0.apply(this, arguments); }; })();
/* Mon propre droit, lu dans la liste : un compte chasseur ne reste jamais dans l'espace chef */
V2.chMoi = async () => { try { const me = getCurrentHunter(), m = V2.mes(); if (!me || V2.adminOn || !V2.fbUser() || !navigator.onLine || !m || !Array.isArray(m.equipes)) return; const eq = m.equipes.find(q => q.root === ROOT_NAME && String(q.id) === String(me.id)); if (!eq) return;
  const v = await db.ref('acces/' + ROOT_NAME + '/' + V2.encKey(me.id)).once('value').then(x => x.val(), () => null); if (v !== 'chef' && v !== 'chasseur') return; const avant = eq.chef; if (Boolean(avant) !== (v === 'chef')) { eq.chef = v === 'chef'; try { localStorage.setItem(V2.MES_KEY, JSON.stringify(m)); } catch (e) {} if (eq.chef) V2.toast('Tu es maintenant chef de battue. Déconnecte-toi, puis choisis « Chef de battue ».'); }
  if (v === 'chasseur' && isChiefAuthenticated()) { V2.chFile({}); persistHunterSession(me, 'hunter'); try { const k = 'acca_mosset_remembered_id_v1', o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && o.roleMode) { o.roleMode = 'hunter'; localStorage.setItem(k, JSON.stringify(o)); } } catch (e) {} V2.toast('Ton compte est un compte chasseur'); go('accueil'); renderAll(); setTimeout(() => location.reload(), 1800); } } catch (e) {} };
setTimeout(V2.chMoi, 7000); setInterval(V2.chMoi, 60000);
/* Inscription : plus de choix de rôle */
V2.regRolePeint = () => { const t = $('reg-role-txt'), r = $('reg-role'); if (!t || !r) return; const n = r.value === 'Chef de battue'; t.textContent = n ? '📋 Nouvelle équipe : l’administrateur doit valider votre demande.' : '🎯 Vous entrez comme chasseur. Le chef de battue doit accepter votre demande. Vous êtes chef de battue ? Inscrivez-vous, puis un chef de l’équipe vous donnera le rôle.'; };
{ const r = $('reg-role'); if (r) r.value = 'Chasseur'; V2.regRolePeint(); }
(() => { const p0 = V2.teamSelPaint; V2.teamSelPaint = () => { p0(); const r = $('reg-team-sel'), l = V2.eqCache()[ACTIVE_INSEE]; if (r && ACTIVE_INSEE !== MOSSET_INSEE && Array.isArray(l) && !l.length && r.options.length && r.options[0].value !== '__new__') r.options[0].textContent = 'Aucune équipe ici pour l’instant'; }; V2.teamSelPaint(); })();
