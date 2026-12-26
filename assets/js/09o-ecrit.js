// ===================== v543 : « est en train d'écrire » en direct =====================
// Base : cabane/ecrit/<discussion>/<clé> = heure du téléphone qui écrit (entière = il écrit, avec ,5 = il enregistre un vocal ; les anciennes versions lisent les deux pareil).
// L'heure reçue ne sert qu'à voir que ça CHANGE : chaque téléphone compte avec sa propre horloge (avant : invisible dès 7 secondes de décalage entre deux téléphones).
V2.EC = { qui: {}, ref: {}, cid: '', t: 0, dernier: 0 };
V2.EC_DUREE = 6000;
V2.cabEcritOn = () => {}; /* remplacé : toutes mes discussions sont écoutées, pas seulement celle qui est ouverte */
V2.ecEcoute = cid => { const E = V2.EC; if (!cid || E.ref[cid]) return; const r = E.ref[cid] = fbRef.child(V2.cabP2(cid, 'ecrit')); let premier = true; E.qui[cid] = {};
  r.on('value', x => { const v = x.val() || {}, av = E.qui[cid] || {}, now = Date.now(), n = {};
    Object.keys(v).forEach(k => { const t = Number(v[k]) || 0; n[k] = av[k] && av[k].t === t ? av[k] : { t, vu: premier && Math.abs(now - t) > V2.EC_DUREE ? 0 : now }; });
    premier = false; E.qui[cid] = n; V2.cabEcritMaj(); }, () => { E.ref[cid] = null; }); };
(() => { const e0 = V2.cabEcouteConv; V2.cabEcouteConv = function (cid) { const r = e0.apply(this, arguments); try { V2.ecEcoute(cid); } catch (e) {} return r; }; if (V2.CAB.on) Object.keys(V2.CAB.ecoute).forEach(V2.ecEcoute); })();
V2.ecListe = cid => { const me = V2.cabMoi(), now = Date.now(); return Object.entries(V2.EC.qui[cid] || {}).filter(([k, o]) => k !== (me && me.k) && now - o.vu < V2.EC_DUREE && now >= o.vu).map(([k, o]) => { const h = V2.cabH(k); return h ? { k, id: h.id, n: String(h.prenom || hn(h)).split(' ')[0], voc: o.t % 1 !== 0 } : null; }).filter(Boolean); };
V2.ecTexte = (cid, l) => { if (!l.length) return ''; const c = V2.CAB.conv[cid] || {}, voc = l.every(x => x.voc);
  if (l.length > 2) return l.length + ' chasseurs écrivent…'; if (l.length === 2) return l[0].n + ' et ' + l[1].n + (voc ? ' enregistrent un vocal…' : ' écrivent…');
  return (c.type === 'prive' ? '' : l[0].n + ' ') + (voc ? 'enregistre un vocal…' : 'est en train d’écrire…'); };
// ----- affichage : bulle avec les points qui bougent, sous-titre de la discussion, liste des discussions -----
V2.cabEcritMaj = () => { if (typeof tab === 'undefined' || tab !== 'chat') return; const v = document.getElementById('v-chat'), cid = V2.CAB.vue, e = V2.esc; if (!v) return;
  if (cid === 'accueil') { v.querySelectorAll('.cab-cv').forEach(b => { const m = String(b.getAttribute('onclick')).match(/cabOuvrir\('([^']+)'/), a = b.querySelector('.cab-cva'); if (!m || !a) return; const t = V2.ecTexte(m[1], V2.ecListe(m[1])); V2.ecMettre(a, t); }); return; }
  const l = V2.ecListe(cid), txt = V2.ecTexte(cid, l), st = v.querySelector('.cab-top.conv .cab-tt2 small'); if (st) V2.ecMettre(st, txt);
  const box = document.getElementById('cab-msgs'); if (!box) return; let z = document.getElementById('ec-b');
  if (!l.length) { if (z) z.remove(); return; }
  const cle = l.map(x => x.k + (x.voc ? 'v' : '')).join('|'); if (z && z.dataset.c === cle && z === box.lastElementChild) return;
  const bas = box.scrollHeight - box.scrollTop - box.clientHeight < 120, prive = (V2.CAB.conv[cid] || {}).type === 'prive'; if (z) z.remove();
  z = document.createElement('div'); z.id = 'ec-b'; z.dataset.c = cle; z.setAttribute('role', 'status'); z.setAttribute('aria-label', txt);
  z.innerHTML = (prive ? '' : `<span class="ec-av">${l.slice(0, 3).map(x => `<span>${V2.pfAv ? V2.pfAv(x.id, 34, x.n) : ''}</span>`).join('')}</span>`) + `<span class="ec-bu">${prive ? '' : `<b>${e(l.length > 2 ? l.length + ' chasseurs' : l.map(x => x.n).join(' et '))}</b>`}${l.every(x => x.voc) ? '<span class="ec-vo"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v5"/></svg><i></i><i></i><i></i><i></i><i></i></span>' : '<span class="ec-pts"><i></i><i></i><i></i></span>'}</span>`;
  box.appendChild(z); if (bas) box.scrollTop = box.scrollHeight; };
V2.ecMettre = (el, t) => { if (t) { if (el.dataset.ec === undefined) el.dataset.ec = el.textContent; if (el.textContent !== t) el.textContent = t; el.classList.add('ec-on'); } else if (el.dataset.ec !== undefined) { el.textContent = el.dataset.ec; delete el.dataset.ec; el.classList.remove('ec-on'); } };
// ----- envoi : au plus un signal toutes les 2,5 secondes, retiré dès qu'on s'arrête, qu'on efface tout, qu'on envoie ou qu'on quitte -----
V2.ecSignal = voc => { const E = V2.EC, me = V2.cabMoi(), cid = V2.CAB.vue; if (!me || !cid || cid === 'accueil' || document.hidden || (cid !== V2.CAB_EQ && !V2.CAB.conv[cid])) return;
  if (E.cid && E.cid !== cid) V2.cabTapeFin(); clearTimeout(E.fin); E.fin = setTimeout(V2.cabTapeFin, voc ? 4000 : 5000); const now = Date.now(); if (E.cid === cid && E.voc === !!voc && Math.abs(now - E.t) < 2500) return;
  const r = fbRef.child(V2.cabP2(cid, 'ecrit') + '/' + me.k); if (E.cid !== cid) { try { r.onDisconnect().remove(); } catch (e) {} } E.cid = cid; E.voc = !!voc; E.t = now; r.set(now + (voc ? .5 : 0)).catch(() => {}); };
V2.cabTape = () => { const t = document.getElementById('cab-txt'); if (t && !t.value.trim()) return V2.cabTapeFin(); V2.ecSignal(false); };
V2.cabTapeFin = () => { const E = V2.EC, me = V2.cabMoi(), cid = E.cid; clearTimeout(E.fin); E.cid = ''; E.t = 0; if (!me || !cid) return; const r = fbRef.child(V2.cabP2(cid, 'ecrit') + '/' + me.k); r.remove().catch(() => {}); try { r.onDisconnect().cancel(); } catch (e) {} };
setInterval(() => { try { const V = V2._voc, E = V2.EC; if (V && V.rec && !V.fini) V2.ecSignal(true); else if (E.voc && E.cid) V2.cabTapeFin(); if (E.cid && (tab !== 'chat' || V2.CAB.vue !== E.cid)) V2.cabTapeFin(); if (tab === 'chat') V2.cabEcritMaj(); } catch (e) {} }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) V2.cabTapeFin(); });
(() => { const f0 = logoutHunter; logoutHunter = function () { try { V2.cabTapeFin(); } catch (e) {} return f0.apply(this, arguments); }; })();
