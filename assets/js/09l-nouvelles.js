/* ===== v531 : les petites nouvelles de l'équipe, en notification (serveur v314, route /nouvelle) =====
   Le téléphone qui agit signale la nouvelle ; le serveur la vérifie, puis l'envoie regroupée dans la minute.
   pres = présent ou absent → les chefs ; vote = réponse à un sondage → son auteur ; groupe = ajouté à un groupe → les membres ;
   photo = photo de battue → toute l'équipe ; comm = commentaire de battue → les chefs et ceux qui ont écrit ce jour-là ; sign = signature → les chefs (éteint au départ). */
V2.NV = { cle: 'acca_nouvelles_v1', busy: false, T: [
  ['pres', 'Un chasseur est présent ou absent', 'chef', true], ['sign', 'Un chasseur a signé les consignes', 'chef', false],
  ['vote', 'Une réponse à mon sondage', '', true], ['groupe', 'On m’ajoute à un groupe du chat', '', true],
  ['photo', 'Une photo de battue dans l’Historique', '', true], ['comm', 'Un commentaire de battue', '', true]] };
V2.nvLire = () => { try { const l = JSON.parse(localStorage.getItem(V2.NV.cle) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
V2.nvEcrire = l => { try { localStorage.setItem(V2.NV.cle, JSON.stringify(l.slice(-40))); } catch (e) {} };
/* o.k = même chose : la dernière remplace la précédente (présent puis absent) */
V2.nvDire = (y, o, k) => { try { const m = V2.mes(), me = V2.moi(); if (!me || !m || !m.s || V2.adminOn || !V2.WORKER_URL) return; const c = y + '|' + ROOT_NAME + '|' + k, l = V2.nvLire().filter(x => x.c !== c); l.push({ c, at: Date.now(), n: 0, q: { y, root: ROOT_NAME, n: hn(me), ...o } }); V2.nvEcrire(l); clearTimeout(V2._nvT); V2._nvT = setTimeout(V2.nvPartir, 3500); } catch (e) {} };
/* 409 = pas encore arrivé dans la base (réseau lent) : on réessaie. Gardé hors réseau, oublié au bout de 6 heures. */
V2.nvPartir = async () => { const N = V2.NV; if (N.busy || !navigator.onLine) return; const l0 = V2.nvLire().filter(x => x && x.q && Date.now() - x.at < 6 * 3600000 && x.n < 8); V2.nvEcrire(l0); if (!l0.length) return; N.busy = true;
  try { for (const x of l0) { const m = V2.mes(); if (!m || !m.s) break; let st = 0; try { const r = await V2.wcall('/nouvelle', { ...x.q, s: m.s }); st = r.ok ? 200 : r.status || 0; } catch (e) { st = 0; }
      const l = V2.nvLire(), i = l.findIndex(z => z.c === x.c && z.at === x.at); if (i < 0) continue; if (st === 0) break; if (st === 409 || st >= 500) l[i].n++; else l.splice(i, 1); V2.nvEcrire(l); } } finally { N.busy = false; }
  if (V2.nvLire().length) { clearTimeout(V2._nvT); V2._nvT = setTimeout(V2.nvPartir, 20000); } };
window.addEventListener('online', () => setTimeout(V2.nvPartir, 5000)); setTimeout(V2.nvPartir, 9000);
/* les branchements : on ne signale que ce que le chasseur fait lui-même */
(() => { const f0 = declarePresenceFromHunterApp; declarePresenceFromHunterApp = function () { const d = D, n = SESS, lire = () => { const m = getCurrentHunter(); return m ? isHunterPresentForDate(m, d, n) : null; }, touche = () => { const m = getCurrentHunter(); return m ? JSON.stringify([(m.absentByDate || {})[d], (m.presentBySession || {})[d + '_' + n]]) : ''; }, a = touche(), r = f0.apply(this, arguments); try { if (touche() !== a) V2.nvDire('pres', { d, ss: n, on: Boolean(lire()) }, d + n); } catch (e) {} return r; }; })();
(() => { const f0 = V2.doSign; V2.doSign = async function () { const d = D, n = SESS, r = await f0.apply(this, arguments); try { const me = V2.moi(), sd = getSessionData(d, n), a = me && sd && (sd.consignesAck || {})[me.id]; if (a) V2.nvDire('sign', { d, ss: n }, d + n); } catch (e) {} return r; }; })();
(() => { const f0 = V2.cabVoter; V2.cabVoter = (cid, id, i) => { const r = f0(cid, id, i); V2.nvDire('vote', { c: cid, id }, cid + id); return r; }; })();
(() => { const f0 = V2.cabGroupeCreer; V2.cabGroupeCreer = async ks => { const av = new Set(Object.keys(V2.CAB.conv)), r = await f0(ks); try { const c = Object.keys(V2.CAB.conv).find(x => !av.has(x) && V2.CAB.conv[x].type === 'groupe'); if (c) V2.nvDire('groupe', { c }, c); } catch (e) {} return r; }; })();
(() => { const ids = d => new Set(Object.keys((s.comJour || {})[d] || {})), f0 = V2.cjEnvoyer; V2.cjEnvoyer = d => { const a = ids(d), r = f0(d); for (const id of ids(d)) if (!a.has(id)) V2.nvDire('comm', { d, id }, id); return r; }; })();
(() => { const miens = d => { const k = V2.pjMoi(); return (((V2.PJ.d[d] || {}).l) || []).filter(o => o.a === k).map(o => o.id); }, f0 = V2.pjAjout; V2.pjAjout = async (d, f) => { const a = new Set(miens(d)), r = await f0(d, f); for (const id of miens(d)) if (!a.has(id)) V2.nvDire('photo', { d, id }, id); return r; }; })();
/* toucher la notification d'une photo ou d'un commentaire ouvre la bonne journée */
V2.nvJour = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return; let n = 0; const essai = () => { n++; if (!V2.moi()) return n < 40 && setTimeout(essai, 500); try { go('accueil'); if (V2.estChef() && isChiefAuthenticated()) { const b = document.querySelector('#v-accueil [data-v="historique"]'); if (b) b.click(); } hunterHistDate = d; window._hstOuvert = true; if (!isChiefAuthenticated()) selectHomeRubrique('historique'); renderAll(); setTimeout(() => { const c = document.querySelector('[data-cj="' + d + '"]'); if (c) c.scrollIntoView({ block: 'center' }); }, 900); } catch (e) {} }; essai(); };
try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.type === 'jour') V2.nvJour(String(ev.data.d || '')); }); } catch (e) {}
try { const q = new URLSearchParams(location.search), j = q.get('jour'); if (j) { history.replaceState(null, '', location.pathname); setTimeout(() => V2.nvJour(j), 1500); } } catch (e) {}
/* Réglages › Mon téléphone › Notifications : ce que je reçois sur ce téléphone */
V2.nvOn = y => { const e = (V2.cabPref().ev || {})[y], t = V2.NV.T.find(x => x[0] === y); return e === undefined ? t[3] : Boolean(e); };
V2.nvMet = (y, on) => { V2.cabPrefSet({ ev: { ...(V2.cabPref().ev || {}), [y]: on ? 1 : 0 } }, true); V2.toast(on ? '✓ Tu seras prévenu' : 'Tu ne seras plus prévenu pour ça'); };
V2.nvCarte = () => { let chef = false; try { chef = V2.estChef(); } catch (e) {} return `<div class="nv-c"><b>Ce que je reçois sur ce téléphone</b>${V2.NV.T.filter(t => !t[2] || chef).map(t => `<label><span>${t[1]}</span><input type="checkbox" ${V2.nvOn(t[0]) ? 'checked' : ''} onchange="V2.nvMet('${t[0]}',this.checked)"></label>`).join('')}<p>Les alertes de sécurité et ton poste arrivent toujours. Pour les messages, le réglage est dans le Chat.</p></div>`; };
(() => { const f0 = V2.pushCard; V2.pushCard = () => { const h = f0(), i = h.lastIndexOf('</div>'); return i < 0 ? h : h.slice(0, i) + V2.nvCarte() + h.slice(i); }; })();
