/* ===== v492 : profil personnalisé — couleur du cadre, paysage de fond, rôles (sans médailles) ; fiche visible par l'équipe ===== */
V2.PF_COUL = [['#C9A24A', 'Or'], ['#153b2e', 'Vert forêt'], ['#c2410c', 'Orange'], ['#b91c1c', 'Rouge'], ['#1e5aa8', 'Bleu'], ['#7c3aed', 'Violet'], ['#7c4a1e', 'Brun'], ['#475569', 'Ardoise']];
V2.PF_FOND = [['vallee', 'Vallée'], ['jour', 'Montagne'], ['aube', 'Aube'], ['soir', 'Soir'], ['neige', 'Neige'], ['nuit', 'Nuit']];
V2.PF_ROLES = [['tir', 'Tireur'], ['trq', 'Traqueur'], ['chien', 'Conducteur de chien'], ['piq', 'Piqueur'], ['lig', 'Chef de ligne'], ['bat', 'Chef de battue']];
V2.pfInfo = id => (V2.PF && V2.PF[V2.pfCle(id)]) || {};
V2.pfMaj = async patch => { const me = V2.moi(); if (!me) return; const k = V2.pfCle(me.id), p = { ...(V2.PF[k] || {}), ...patch }; p.n = hn(me); Object.keys(p).forEach(x => { if (p[x] === '' || p[x] == null || (Array.isArray(p[x]) && !p[x].length)) delete p[x]; });
  V2.PF[k] = p; V2.pfFondAppliquer(); try { await fbRef.child('profils').child(k).set(p).catch(e => { if (!p.pv || !/denied/i.test(String(e && (e.code || e.message)))) throw e; delete p.pv; V2.toast && V2.toast('Le serveur n’a gardé que le modèle, sans les détails'); return fbRef.child('profils').child(k).set(p); }); V2.vibre && V2.vibre(); } catch (e) { alert('Enregistrement impossible pour l’instant (réseau ?). Réessaie avec du réseau.'); } V2.pfRedessine(); V2.pfPerso(true); };
(() => { const a0 = V2.pfAv; V2.pfAv = (id, t, nom) => { const h = a0(id, t, nom), c = V2.pfInfo(id).c; if (!c || !/^#[0-9a-fA-F]{6}$/.test(c)) return h; const w = (t || 32) >= 50 ? 3 : 2; return h.replace(/class="pf-av([^"]*)" style="/, (m, x) => `class="pf-av${x} pf-cadre" style="box-shadow:0 0 0 ${w}px ${c},0 0 0 ${w + 1.5}px rgba(255,255,255,.9)!important;`); }; })();
V2.pfRolesHtml = id => { const r = V2.pfInfo(id).r; if (!Array.isArray(r) || !r.length) return ''; return `<span class="pf-roles">${r.filter(k => k !== 'bat' || V2.chEst((s.hunters || []).find(h => h && String(h.id) === String(id)))).map(k => (V2.PF_ROLES.find(x => x[0] === k) || [])[1]).filter(Boolean).map(t => `<span>${V2.esc(t)}</span>`).join('')}</span>`; };
/* le paysage choisi devient le fond de l'appli sur le téléphone du chasseur */
V2.pfFondAppliquer = () => { try { const el = document.getElementById('cdo-fond'); if (!el) return; const me = V2.moi(), f = me ? V2.pfInfo(me.id).f : ''; const ok = f && f !== 'vallee' && V2.PF_FOND.some(x => x[0] === f);
  const v = ok ? `linear-gradient(var(--cdo-teinte,transparent),var(--cdo-teinte,transparent)),url("paysages/${f}.webp")` : ''; if (el._pf !== v) { el._pf = v; el.style.backgroundImage = v; if (v) { el.style.backgroundSize = 'cover'; el.style.backgroundPosition = '50% 40%'; } } } catch (e) {} };
setInterval(V2.pfFondAppliquer, 2500);
/* la fiche d'un chasseur, vue par l'équipe */
V2.pfFiche = id => { const h = (s.hunters || []).find(x => x && String(x.id) === String(id)); if (!h) return; const e = V2.esc, p = V2.pfInfo(id), fond = V2.PF_FOND.some(x => x[0] === p.f) ? p.f : 'vallee', st = p.st ? String(p.st) : '';
  const f = document.createElement('div'); f.className = 'lg-modal'; f.id = 'pf-fiche'; f.style.zIndex = 3700;
  f.innerHTML = `<div class="lg-sheet pf-fs"><div class="pf-fh" style="background-image:linear-gradient(180deg,rgba(0,0,0,.05),rgba(6,20,15,.55)),url('paysages/${fond}.webp')"><button type="button" class="pcp-x" onclick="this.closest('.lg-modal').remove()" aria-label="Fermer">✕</button><div class="pf-fav">${V2.pfAv(id, 84, hn(h))}</div></div>
    <div class="pf-fn"><b>${e(hn(h))}</b>${V2.pfSurnom(id) ? `<span>« ${e(V2.pfSurnom(id))} »</span>` : ''}${st ? `<small>${e(st)}</small>` : ''}<em>${e(h.role || 'Chasseur')}</em></div>
    ${V2.pfRolesHtml(id) ? `<div class="pf-fsec"><h4>Rôles</h4>${V2.pfRolesHtml(id)}</div>` : ''}
    ${h.telephone && String(h.id) !== String((V2.moi() || {}).id) ? `<a class="lg-big pf-tel" href="tel:${e(String(h.telephone).replace(/[^\d+]/g, ''))}">Appeler</a>` : ''}</div>`;
  f.onclick = ev => { if (ev.target === f) f.remove(); }; document.body.appendChild(f); };
/* dans Mon compte : personnaliser son profil */
V2.pfPerso = rafraichir => { const z = document.getElementById('pf-perso'); if (!z) return; const me = V2.moi(); if (!me) return; const p = V2.pfInfo(me.id), e = V2.esc, r = Array.isArray(p.r) ? p.r : [];
  const ouv = rafraichir ? Array.from(z.querySelectorAll('details[open]')).map(d => d.dataset.k) : [];
  const sec = (k, t, sub, html) => `<details class="pf-ps" data-k="${k}"${ouv.includes(k) ? ' open' : ''}><summary><span><b>${t}</b><small>${sub}</small></span><i>›</i></summary><div>${html}</div></details>`;
  z.innerHTML = `<div class="pf-pt" style="justify-content:flex-end"><button type="button" class="btn btn-soft text-xs py-1.5 px-3" onclick="V2.pfFiche('${e(String(me.id))}')">Voir ma fiche</button></div>
    ${sec('coul', 'Couleur du cadre', 'Autour de ta photo, partout dans l’appli', `<div class="pf-cols">${V2.PF_COUL.map(c => `<button type="button" class="${p.c === c[0] ? 'on' : ''}" style="background:${c[0]}" aria-label="${c[1]}" onclick="V2.pfMaj({c:'${c[0]}'})"></button>`).join('')}<button type="button" class="pf-sans${!p.c ? ' on' : ''}" onclick="V2.pfMaj({c:''})">Aucune</button></div>`)}`; };
V2.pfRole = k => { const me = V2.moi(); if (!me || (k === 'bat' && !V2.chEst(me))) return; let r = (V2.pfInfo(me.id).r || []).slice(); if (r.includes(k)) r = r.filter(x => x !== k); else { if (r.length >= 4) return alert('4 rôles au plus. Enlève d’abord un rôle.'); r.push(k); } V2.pfMaj({ r }); };
/* Mon compte : « Personnaliser mon profil » et « Mot de passe personnel » deviennent deux rubriques repliées, comme les autres, sous « Connexion & Profil » */
V2._crOuv = V2._crOuv || {};
V2.crRub = (k, lbl, titre, coul, corps) => `<div id="cr-${k}" class="sheet space-y-2 cr-rub" style="border-top:4px solid ${coul}"><button type="button" onclick="V2.crBascule('${k}')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">${lbl}</div><div class="font-display font-extrabold text-sm text-[#13251e]">${titre}</div></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e] shrink-0 cr-fer">${V2._crOuv[k] ? '▲ Fermer' : ''}</span></button><div class="cr-c pt-2 border-t border-dashed border-[#d9d1c1]"${V2._crOuv[k] ? '' : ' hidden'}>${corps}</div></div>`;
V2.crBascule = k => { V2._crOuv[k] = !V2._crOuv[k]; const r = document.getElementById('cr-' + k); if (!r) return; const c = r.querySelector('.cr-c'), f = r.querySelector('.cr-fer'); if (c) c.hidden = !V2._crOuv[k]; if (f) f.textContent = V2._crOuv[k] ? '▲ Fermer' : ''; if (k === 'mdp' && V2._crOuv[k]) V2.mdpEtat(); };
(() => { const c0 = V2.pfCarte; V2.pfCarte = () => { let h = c0(); if (!h) return h; const k = h.indexOf('<div id="mdp-carte"'); let mdp = ''; if (k > 0) { mdp = h.slice(k); h = h.slice(0, k); }
  mdp = mdp.replace('class="sheet mdp-c"', 'class="mdp-c"').replace('<b>Mot de passe personnel</b>', '<b style="font-size:13.5px">État</b>');
  setTimeout(() => { V2.pfPerso(); V2.crPlacer(); }, 30);
  return h + V2.crRub('mdp', 'Mot de passe', '🔑 Mot de passe personnel', '#153b2e', mdp) + V2.crRub('perso', 'Apparence', '🎨 Personnaliser mon profil', '#9a470e', '<div id="pf-perso" class="pf-perso"></div>'); }; })();
/* les deux rubriques se rangent juste après « Connexion & Profil » */
V2.crPlacer = () => { try { const id = document.getElementById('compte-sec-identifiant'), a = document.getElementById('cr-mdp'), fx = document.getElementById('compte-sec-securite'), b = document.getElementById('cr-perso'); if (!id || !a || !b) return; if (id.nextElementSibling !== a) id.after(a); const c = fx || a; if (fx && a.nextElementSibling !== fx) a.after(fx); if (c.nextElementSibling !== b) c.after(b); } catch (e) {} };
(() => { const arm = () => { const v = document.getElementById('v-compte'); if (!v || v._crMo) return; v._crMo = 1; new MutationObserver(() => V2.crPlacer()).observe(v, { childList: true, subtree: true }); }; arm(); setInterval(arm, 3000); })();

/* v493 : le paysage de fond se choisit dans Réglages › Affichage & Lisibilité (il ne change que ce téléphone) */
V2.pfFondHtml = () => { const me = V2.moi(); if (!me) return ''; const f = V2.pfInfo(me.id).f || 'vallee';
  return `<label>Paysage de fond</label><div class="pf-fonds">${V2.PF_FOND.map(x => `<button type="button" class="${f === x[0] ? 'on' : ''}" style="background-image:url('paysages/${x[0]}.webp')" onclick="V2.pfMaj({f:'${x[0] === 'vallee' ? '' : x[0]}'}).then(()=>{try{renderAll()}catch(e){}})"><span>${x[1]}</span></button>`).join('')}</div>`; };

/* ===== v501 : check-up du 22/12/2026 ===== */
/* 1. Nouveau jour : l'appli restée ouverte la nuit passe d'elle-même à la date du jour (avant, elle restait sur la veille). */
V2._jour = toIsoLocal(new Date()); V2._cache0 = 0; V2._absent = 0;
V2.jourSuit = () => { try {
  const j = toIsoLocal(new Date()); if (j === V2._jour) { if (!window._manualSessionOverride && D === j && SESS === '1' && getTimeBasedSession(new Date()) === '2') { SESS = '2'; syncMapLayers(); renderAll(); } return; }
  const a = document.activeElement, m = document.getElementById('modal'); if ((a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || (m && !m.classList.contains('hidden'))) return; /* on finit sa saisie d'abord */
  const veille = V2._jour; V2._jour = j; if (D !== veille && !(D < j && V2._absent > 1800000)) { window._manualSessionOverride = false; if (D === j) SESS = getTimeBasedSession(new Date()); renderAll(); return; } /* date choisie exprès : on n'y touche pas */
  window._manualSessionOverride = false; D = j; SESS = getTimeBasedSession(new Date()); try { syncSessionForDate(D); } catch (e) {}
  const i = document.getElementById('dt'); if (i) i.value = j;
  syncMapLayers(); renderAll(); try { if (V2.LOC && V2.LOC.on) V2.locMaj(true); } catch (e) {}
  if (V2.toast && (loggedHunterId || isChiefAuthenticated())) V2.toast('Nouveau jour : ' + new Date(j + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
} catch (e) { console.warn('jour', e); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) { V2._cache0 = Date.now(); return; } V2._absent = V2._cache0 ? Date.now() - V2._cache0 : 0; V2.jourSuit(); });
window.addEventListener('focus', () => V2.jourSuit()); window.addEventListener('pageshow', () => V2.jourSuit()); setInterval(() => V2.jourSuit(), 20000);
/* 2. Postes, traqueurs, présences changés par le chef : partis en 1 à 2 secondes au lieu de 15. */
V2.syncVite = () => { clearTimeout(V2._sv); V2._sv = setTimeout(() => { try { syncNow(); } catch (e) {} }, 1200); };
['assignPost', 'delPost', 'setZone', 'addZoneTrackerFromPresent', 'removeTrackerFromSession', 'togglePresence', 'setAllPresence', 'toggleAck', 'draftCarnetField'].forEach(n => { const f = ChiefConsole[n]; if (typeof f === 'function') ChiefConsole[n] = (...a) => { const r = f(...a); V2.syncVite(); return r; }; });
/* 3. Hors réseau : personnages de l'équipe et local 3D rangés à l'avance sur le téléphone ; anciennes versions du local effacées. */
V2.LOC_FICHIERS = ['atelier', 'createur', 'local-chasse', 'm-chunk-JMCEC435', 'm-chunk-KWC376FS', 'm-chunk-ZILUYR3B', 'm-degonfler-FA6JSNY6', 'm-sauvages-HMU45AYQ'].map(x => x + '.js').concat(['betes.bin', 'bois.webp', 'carte.webp', 'chiens.bin', 'gazon.webp', 'gibier.bin', 'gravure.webp', 'local.bin', 'objets.json', 'objets.webp', 'poil.webp', 'pres.webp', 'soies.webp', 'sol.webp', 'tissus.webp'].map(x => 'decor/' + x), ['apercu.webp']); /* v531 : liste écrite par outils/local3d/integrer.py */
V2.IMG_HORS = () => ['assets/polices/garamond.woff2', 'assets/polices/garamond-italique.woff2', 'images/or/cuir.webp', 'images/or/sanglier.webp', 'images/or/cerf.webp', 'images/or/biche.webp', 'images/or/chevreuil.webp', 'images/or/isard.webp', 'images/or/mouflon.webp', 'images/carte/chasseur-poste.webp', 'images/carte/local.webp', 'images/carte/mirador.webp', 'images/carte/mirador-occupe.webp', 'images/carte/moi.webp', 'images/carte/poste-chasseur.webp', 'images/carte/poteau.webp', 'images/carte/traqueur.webp', 'images/carte/prelev/biche.webp', 'images/carte/prelev/cerf.webp', 'images/carte/prelev/chevreuil.webp', 'images/carte/prelev/daguet.webp', 'images/carte/prelev/isard.webp', 'images/carte/prelev/mouflon.webp', 'images/carte/prelev/sanglier.webp', 'images/icones/acces.webp', 'images/icones/bagues.webp', 'images/icones/battue.webp', 'images/icones/boussole.webp', 'images/icones/carnet.webp', 'images/icones/cerf.webp', 'images/icones/chiens.webp', 'images/icones/consignes.webp', 'images/icones/equipe.webp', 'images/icones/essentiel.webp', 'images/icones/historique.webp', 'images/icones/jumelles.webp', 'images/icones/local.webp', 'images/icones/meteo.webp', 'images/icones/mirador.webp', 'images/icones/mirador-occupe.webp', 'images/icones/plan.webp', 'images/icones/poste-chasseur.webp', 'images/icones/reglages.webp', 'images/icones/sanglier.webp', 'images/icones/tableau.webp', 'images/icones/traqueur.webp', 'images/icones/zones.webp'].map(x => x + IMG_V).concat(['images/icones/cerf.webp', 'images/icones/sanglier.webp', 'images/animaux/biche.webp', 'images/animaux/cerf.webp', 'images/animaux/chevreuil.webp', 'images/animaux/daguet.webp', 'images/animaux/daim.webp', 'images/animaux/isard.webp', 'images/animaux/mouflon.webp', 'images/animaux/sanglier.webp', 'images/blason-mosset.webp', 'assets/logo-carnet.jpg', 'assets/icone-192.png', 'paysages/vallee-v.webp']); /* images utiles sans réseau (environ 0,8 Mo) */
/* v509 : quand le dossier du local change de nom, les IMAGES et le décor identiques sont repris de l'ancien dossier au lieu d'être téléchargés à nouveau.
   JAMAIS les fichiers .js : repris tels quels, ils gardent l'adresse de l'ancien dossier et cherchent leurs voisins là-bas ; le local ne s'ouvrait plus après une mise à jour (panne de la V 1.40, le 23/12/2026).
   LOC_MEMES : pour chaque ancien dossier, les fichiers restés identiques (outils/tests/local3d/memes.py). Avant toute mise en ligne : outils/tests/t_maj.py */
V2.LOC_MEMES = { 'assets/local3d-20/': ['decor/betes.bin', 'decor/bois.webp', 'decor/carte.webp', 'decor/chiens.bin', 'decor/gazon.webp', 'decor/gibier.bin', 'decor/gravure.webp', 'decor/local.bin', 'decor/objets.webp', 'decor/poil.webp', 'decor/pres.webp', 'decor/soies.webp', 'decor/sol.webp', 'decor/tissus.webp'] };
V2.locReprendre = () => V2._lrp || (V2._lrp = (async () => { try { if (!window.caches) return; const c = await caches.open('acca-shell-v1'), abs = x => new URL(x, document.baseURI).href, B = abs(V2.LOC_DIR);
  for (const d of Object.keys(V2.LOC_MEMES)) for (const f of V2.LOC_MEMES[d]) { if (!/^[\w/-]+\.(webp|bin)$/.test(f) || await c.match(B + f)) continue; const r = await c.match(abs(d + f)), ty = r && r.ok ? r.headers.get('content-type') || '' : 'text/html'; if (/html/.test(ty)) continue; await c.put(B + f, new Response(await r.blob(), { status: 200, headers: { 'content-type': ty || 'application/octet-stream' } })); } } catch (e) {} })());
setTimeout(() => V2.locReprendre(), 1200);
V2.persoRanger = async () => { try {
  if (V2._rg || !window.caches || navigator.onLine === false || document.hidden || !(getCurrentHunter() || isChiefAuthenticated())) return; V2._rg = 1;
  const c = await caches.open('acca-shell-v1'), abs = x => new URL(x, document.baseURI).href;
  for (const k of await caches.keys()) if (k.startsWith('acca-persos-') && k !== V2.PERSO_CACHE) await caches.delete(k);
  await V2.locReprendre();
  for (const k of await c.keys()) if (/\/assets\/local3d-/.test(k.url) && !k.url.startsWith(abs(V2.LOC_DIR))) await c.delete(k);
  const N = [...new Set(Object.values(V2.persoTous()))], n = navigator.connection || {}, L = N.flatMap(x => [V2.persoUrl(x, 'portraits'), V2.persoUrl(x, 'figurines')]).concat(V2.IMG_HORS()).concat(n.saveData || /2g/.test(n.effectiveType || '') ? [] : V2.LOC_FICHIERS.map(x => V2.LOC_DIR + x));
  if (V2._pfOn && V2.PF && Object.keys(V2.PF).length && window.caches) { const G = new Set((s.hunters || []).map(h => V2.persoCle(h && h.id)).filter(k => typeof k === 'string').flatMap(k => [V2.persoAdr(k, 'portraits'), V2.persoAdr(k, 'figurines')])), pc = await caches.open(V2.PERSO_CACHE); for (const k of await pc.keys()) if (!G.has(k.url)) await pc.delete(k); } /* images de personnages que plus personne ne porte */
  for (const u of L) { const a = abs(u); if (await c.match(a)) continue; const r = await fetch(a).catch(() => null); if (!r) break; if (r.ok && !(await c.match(a))) await c.put(a, r); }
} catch (e) {} V2._rg = 0; };
setTimeout(() => V2.persoRanger(), 15000); setInterval(() => V2.persoRanger(), 600000);

/* ===== v505 : prélèvements du jour jamais notifiés (numéro en « k…_xxxx » des V 1.36 et 1.37, ignoré par le serveur) : le téléphone d'un chef prévient, une seule fois pour toute l'équipe, en une notification par demi-journée ===== */
V2.rattrapeTirs = async () => { try {
  if (V2._rt || !syReady || navigator.onLine === false || !isChiefAuthenticated() || !V2.pushReady() || V2.pushCfg().kill === false || (V2._rtKo || 0) >= 3 || !(await V2.cronAlive())) return;
  const j = toIsoLocal(new Date()), l = (s.kills || []).filter(k => k && !k.deleted && k.date === j && /^k\d{13}_[a-z0-9]+$/.test(String(k.id))); if (!l.length) return;
  l.sort((a, b) => String(a.id) < String(b.id) ? -1 : 1); if (l.every(k => V2._rtVu && V2._rtVu.has(k.id))) return;
  V2._rt = 1; const ver = fbRef.child('pushState').child('rattrapageVerrou'), v1 = await ver.transaction(v => v && Date.now() - v < 60000 ? undefined : Date.now()); if (!v1 || !v1.committed) { V2._rt = 0; return; }
  const ref = id => fbRef.child('pushState').child('rattrapage').child(String(id)), pris = [];
  for (const k of l) { if ((V2._rtVu = V2._rtVu || new Set()).has(k.id)) continue; const r = await ref(k.id).transaction(v => v ? undefined : Date.now()); if (r && r.committed) pris.push(k); V2._rtVu.add(k.id); }
  for (const ss of ['1', '2']) { const g = pris.filter(k => String(k.session || '1') === ss); if (!g.length) continue;
    const sd = getSessionData(j, ss) || {}, z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || '')), un = k => [k.sp + (k.code ? ' (' + k.code + ')' : ''), k.w ? k.w + ' kg' : '', k.tireur || '', k.poste ? 'poste ' + k.poste : ''].filter(Boolean).join(', ');
    const r = await V2.push({ title: g.length > 1 ? '🎯 ' + g.length + ' prélèvements ' + (ss === '2' ? 'cet après-midi' : 'ce matin') : '🎯 Prélèvement : ' + g[0].sp, body: g.map(un).join(' · ') + (z ? ' · ' + z.nom : ''), tag: 'kills-' + j + '-' + ss + '-' + g[0].id.slice(-4), audience: 'jour', date: j, sess: ss, self: true, plus: g.map(k => k.hunterId) });
    if (!r || r.err || r.skipped) { V2._rtKo = (V2._rtKo || 0) + 1; for (const k of g) { V2._rtVu.delete(k.id); try { await ref(k.id).remove(); } catch (e) {} } }
    else V2.toast('🔔 ' + g.length + ' prélèvement' + (g.length > 1 ? 's' : '') + ' du jour : ' + r.sent + ' téléphone(s) prévenu(s)'); }
  await ver.remove();
} catch (e) {} V2._rt = 0; };
setTimeout(() => V2.rattrapeTirs(), 20000); setInterval(() => V2.rattrapeTirs(), 30000);

/* ===== v508 : check-up du 23/12/2026 ===== */
/* 1. Une battue du matin qui dépasse midi reste ouverte. Avant, à 12 h, tout le monde passait à l'après-midi : le Mode battue affichait « Pas encore attribué » et un tir partait dans l'après-midi, sans poste.
   On reste au matin tant que sa traque n'est pas finie (sans heure de fin notée : jusqu'à 15 h) et que l'après-midi n'est pas préparé. Un choix à la main reste prioritaire. */
V2.matinDure = () => { try { const j = toIsoLocal(new Date()), b = s.battues && s.battues[j], S = (b && b.sessions) || {}, m = S['1'], a = S['2'], sup = s.deletedBattueSessions || {}; if (!m || (s.deletedBattues && s.deletedBattues[j]) || sup[j + '_1']) return false;
  if (!(m.published || m.savedAt) || m.heureCloture || V2.traqueFinie(m)) return false;
  if (a && !sup[j + '_2'] && (a.published || a.zoneId || Object.values(a.as || {}).some(Boolean) || (a.trackers || []).length)) { const deb = parseTimeToMinutes(String(a.heureDebutTraque || '').trim()), n = new Date(); return deb !== null && deb >= 720 && n.getHours() * 60 + n.getMinutes() < deb - 45; } /* après-midi déjà préparé : on y passe 45 min avant sa traque */
  return Boolean(String(m.heureFinTraque || '').trim()) || new Date().getHours() < 15; } catch (e) { return false; } };
(() => { const f0 = getTimeBasedSession; getTimeBasedSession = (d = new Date()) => { const r = f0(d); return r === '2' && toIsoLocal(d) === toIsoLocal(new Date()) && V2.matinDure() ? '1' : r; }; })();
V2.matinSuit = () => { try { if (window._manualSessionOverride || D !== toIsoLocal(new Date()) || SESS !== '2' || getTimeBasedSession() !== '1') return; const m = document.getElementById('modal'); if (m && !m.classList.contains('hidden')) return; SESS = '1'; syncMapLayers(); renderAll(); if (V2.LOC && V2.LOC.on) V2.locMaj(true); } catch (e) {} };
setInterval(() => V2.matinSuit(), 2000);
/* 2. Bague déjà notée cette saison : on demande avant d'enregistrer (même espèce de bague, même plan ACCA ou ONF). */
V2.bagueDeja = (br, code, src) => { const n = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(CEM|CEF|CEJ|CEI|CHI|ISA|ISI|MOI|DAI)/, '').replace(/^0+(?=\d)/, ''), v = n(br); return !v ? null : (s.kills || []).find(k => k && n(k.br) === v && String(k.code || '') === String(code || '') && String(k.src || 'A') === String(src || 'A') && k.date >= (s.season || '1900-01-01') && k.date <= (s.seasonEnd || '2999-12-31')) || null; };
(() => { const f0 = submitKillForm; submitKillForm = function (e, p) { try { const S = document.getElementById(p + 'sp'), b = document.getElementById(p + 'br'), q = document.getElementById(p + 'src'); if (S && S.value !== 'Sanglier' && b && b.value.trim() && !(e.target && e.target.dataset && e.target.dataset.envoye)) { const k = V2.bagueDeja(b.value, S.selectedOptions && S.selectedOptions[0] && S.selectedOptions[0].dataset.code, q ? q.value : 'A');
  if (k && !confirm('La bague ' + b.value.trim() + ' est déjà notée : ' + k.sp + ' du ' + fd(k.date) + (k.tireur ? ', ' + k.tireur : '') + '.\n\nEnregistrer quand même ?')) { e.preventDefault(); return; } } } catch (x) {} return f0.apply(this, arguments); }; })();

/* ===== v515 : une image de personnage qui se charge mal (réseau faible, dossier d'une autre version) est redemandée 3 fois, puis au retour du réseau ; en attendant, une silhouette, jamais un « ? » ===== */
V2.PERSO_VIDE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="#b9c2ae"><circle cx="32" cy="25" r="12"/><path d="M10 64c0-16 10-23 22-23s22 7 22 23z"/></g></svg>');
V2._imKo = new Map();
V2.persoRate = im => { const u = im.getAttribute('src') || ''; if (u === V2.PERSO_VIDE) return; const vide = () => { im.src = V2.PERSO_VIDE; };
  if (u.startsWith('blob:')) { const k = Object.keys(V2._pfb).find(x => V2._pfb[x].portraits === u || V2._pfb[x].figurines === u); if (!k) return; const d = V2._pfb[k].figurines === u ? 'figurines' : 'portraits', n = parseInt(k, 10); im.src = V2.persoUrl(n, d); V2._pfk = V2._pfk || {}; if ((V2._pfk[k] = (V2._pfk[k] || 0) + 1) < 3) { delete V2._pfb[k]; V2.persoFab(k); } return; }
  if (u.startsWith('data:') && im.closest('#perso-ch')) return vide();
  if (!/\/local3d-\d+\/(portraits|figurines|apercu)/.test(u)) return;
  const e = +im.dataset.essai || 0; im.dataset.essai = e + 1; vide(); V2._imKo.set(im, u); if (e < 3) setTimeout(() => V2.persoRedemande(im), [800, 2500, 6000][e]); };
V2.persoRedemande = im => { const u = V2._imKo.get(im); V2._imKo.delete(im); if (u && im.isConnected && im.getAttribute('src') === V2.PERSO_VIDE) im.src = u; };
document.addEventListener('error', ev => { const im = ev.target; if (im && im.tagName === 'IMG') try { V2.persoRate(im); } catch (e) {} }, true);
window.addEventListener('online', () => [...V2._imKo.keys()].forEach(im => { im.dataset.essai = 0; setTimeout(() => V2.persoRedemande(im), 500); }));

