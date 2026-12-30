// ===================== v541 : le chat s'ouvre tout de suite (notification, onglet Chat) =====================
// 1. Les 40 derniers messages de chaque discussion restent dans le téléphone : affichés aussitôt, puis remplacés par ceux du serveur.
//    Effacés à la déconnexion ; jamais relus par un autre compte (la clé porte le nom du chasseur).
V2.cabMemCle = () => { const m = V2.cabMoi(); return m ? 'acca_cab_mem_' + ROOT_NAME + '|' + m.k : ''; };
V2.cabAttend = cid => { const E = V2.CAB.ecoute[cid]; return !(E && E.recu) && navigator.onLine !== false && !!(cid === V2.CAB_EQ || V2.CAB.conv[cid]); };
V2.cabMemLire = () => { if (V2._cabMemLu) return; const cle = V2.cabMemCle(); if (!cle) return; V2._cabMemLu = cle;
  try { const o = JSON.parse(localStorage.getItem(cle) || 'null'); if (!o || !o.m) return; const C = V2.CAB;
    if (!Object.keys(C.conv).length) C.conv = o.c || {}; ['msgs', 're', 'vo', 'pin', 'lu'].forEach((k, i) => { const src = o['mrvpl'[i]] || {}; Object.keys(src).forEach(cid => { if (!(C.ecoute[cid] && C.ecoute[cid].recu) && !Object.keys(C[k][cid] || {}).length) C[k][cid] = src[cid]; }); });
    if (o.f && C.eqFerme === undefined) C.eqFerme = o.f; } catch (e) {} };
V2._cabMemS = '';
V2.cabMemGarder = () => { const cle = V2.cabMemCle(); if (!cle || cle !== V2._cabMemLu || !V2.CAB.on) return; const C = V2.CAB, E = C.ecoute[V2.CAB_EQ]; if (!E || !E.recu) return;
  let nb = 40, txt = ''; for (; nb >= 5; nb = Math.floor(nb / 2)) { const o = { c: C.conv, m: {}, r: {}, v: {}, p: {}, l: {}, f: C.eqFerme || undefined };
    [V2.CAB_EQ, ...Object.keys(C.conv)].forEach(cid => { const ids = Object.keys(C.msgs[cid] || {}).filter(i => C.msgs[cid][i] && !C.att[i]).sort((a, b) => C.msgs[cid][a].t - C.msgs[cid][b].t).slice(-nb), pr = src => { const r = {}; ids.forEach(i => { if (src && src[i]) r[i] = src[i]; }); return r; };
      o.m[cid] = pr(C.msgs[cid]); o.r[cid] = pr(C.re[cid]); o.v[cid] = pr(C.vo[cid]); if (C.pin[cid]) o.p[cid] = C.pin[cid]; if (C.lu[cid]) o.l[cid] = C.lu[cid]; });
    txt = JSON.stringify(o); if (txt.length < 90000) break; }
  if (txt === V2._cabMemS || txt.length >= 90000) return; V2._cabMemS = txt; try { localStorage.setItem(cle, txt); } catch (e) {} };
V2.cabMemOublier = () => { try { Object.keys(localStorage).filter(k => k.startsWith('acca_cab_mem_')).forEach(k => localStorage.removeItem(k)); } catch (e) {} V2._cabMemLu = 'non'; };
(() => { const m0 = V2.cabMaj; V2.cabMaj = function () { clearTimeout(V2._cabMemT); V2._cabMemT = setTimeout(V2.cabMemGarder, 1500); return m0.apply(this, arguments); }; })();
document.addEventListener('visibilitychange', () => { if (document.hidden) V2.cabMemGarder(); });
(() => { const f0 = logoutHunter; logoutHunter = function () { V2.cabMemOublier(); return f0.apply(this, arguments); }; })();
(() => { const e0 = V2.cabEcoute; V2.cabEcoute = function () { V2.cabMemLire(); return e0.apply(this, arguments); }; })();
// 2. Le chat est écouté dès que le chasseur est reconnu (avant : au bout de 2,5 secondes)
(() => { let n = 0; const go1 = () => { V2.cabEcoute(); if (!V2.CAB.on && n++ < 40) setTimeout(go1, 250); }; go1(); })();
// 3. Endroit à ouvrir, laissé par la notification (si l'iPhone avait fermé l'appli entre-temps, le message direct se perdait)
V2.CIBLE = './__cible'; V2.cibleFaite = () => { try { caches.open('acca-cible').then(c => c.delete(V2.CIBLE)).catch(() => {}); } catch (e) {} };
V2.cibleVoir = async () => { try { if (typeof caches === 'undefined') return; const c = await caches.open('acca-cible'), r = await c.match(V2.CIBLE); if (!r) return; await c.delete(V2.CIBLE); const o = await r.json(); if (!o || Date.now() - o.t > 60000) return; if (o.chat) V2.cabAller(o.chat); else if (o.jour) V2.nvJour(o.jour); } catch (e) {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(V2.cibleVoir, 250); });
(() => { try { const u = new URL(location.href), c = u.searchParams.get('chat'), j = /[?&]jour=/.test(location.search); if (c) { u.searchParams.delete('chat'); history.replaceState(null, '', u.toString()); V2.cibleFaite(); setTimeout(() => V2.cabAller(c), 0); /* une fois tous les fichiers lus */ } else if (!j) V2.cibleVoir(); } catch (e) {} })();
// 4. L'écran de démarrage s'en va dès que l'appli est dessinée (avant : quand toutes les images étaient arrivées)
requestAnimationFrame(() => setTimeout(() => { try { window.__hideSplash && window.__hideSplash(); } catch (e) {} }, 30));
// 5. Retour dans l'appli après une pause : la liaison est souvent coupée sans que le téléphone le sache. On la teste ; sans réponse, on la refait tout de suite.
V2._cache0 = 0;
V2.reveil = async () => { if (V2._reveil || navigator.onLine === false || typeof firebase === 'undefined') return; V2._reveil = 1;
  try { const ok = await Promise.race([fbRef.child('_sonde').once('value').then(() => 1, () => 1), new Promise(r => setTimeout(() => r(0), 1800))]);
    if (!ok && !document.hidden && navigator.onLine !== false && !syBusy) { const f = firebase.database(); if (f.goOffline && f.goOnline) { f.goOffline(); f.goOnline(); V2._cabOd = 0; V2.cabPresence(); } } } catch (e) {} V2._reveil = 0; };
document.addEventListener('visibilitychange', () => { if (document.hidden) { V2._cache0 = Date.now(); return; } if (V2._cache0 && Date.now() - V2._cache0 > 15000) V2.reveil(); });
// 6. Photos du chat : demandées seulement quand on arrive dessus (avant : celles des 100 derniers messages, d'un coup)
V2.cabPhGuet = box => { if (V2._phGuet) V2._phGuet.disconnect(); if (!box) return; const l = [...box.querySelectorAll('[data-phi]')]; if (!l.length) return; const dem = x => V2.cabChargerPh(x.getAttribute('data-phc'), x.getAttribute('data-phi'));
  if (!window.IntersectionObserver) return l.slice(-6).forEach(dem);
  V2._phGuet = new IntersectionObserver(es => es.forEach(q => { if (q.isIntersecting) { V2._phGuet.unobserve(q.target); dem(q.target); } }), { root: box, rootMargin: '500px 0px' }); l.forEach(x => V2._phGuet.observe(x)); };
