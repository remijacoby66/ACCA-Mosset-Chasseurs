/* 09-nouveautes.js : le nouveau code va ici, à la fin (il passe après tous les autres fichiers, donc il peut envelopper n'importe quelle fonction). */

/* v481 : la place vide à gauche de la météo, en haut de l'accueil, reçoit Présent / Absent (chasseur) ou « Déclarer un prélèvement » en plus petit (chef) */
V2.heroRemonter = () => { try { const acc = document.getElementById('v-accueil'); if (!acc) return; const bj = acc.querySelector('.cdo-hero .hrow .bj'); if (!bj || bj.querySelector('.ac-seg,.ac-tir2')) return;
  const seg = acc.querySelector('.ac-chips .ac-seg'); if (seg) { bj.appendChild(seg); bj.classList.add('he-seg'); return; }
  const tir = acc.querySelector('.ac-wrap > .ac-actions > .ac-tir2'); if (tir && V2.estChef() && tir.parentNode.children.length === 1) { const w = tir.closest('.ac-wrap'); bj.appendChild(tir); bj.classList.add('he-tir'); if (w && !w.querySelector('button')) w.remove(); } } catch (e) {} };
(() => { let mo = null; const arm = () => { const acc = document.getElementById('v-accueil'); if (!acc || acc._heMo) return; acc._heMo = 1; mo = new MutationObserver(() => V2.heroRemonter()); mo.observe(acc, { childList: true, subtree: true }); V2.heroRemonter(); }; arm(); setInterval(arm, 3000); })();


/* ===== v483 : mot de passe personnel, EN PLUS du code PIN (serveur v311) ===== */
V2.mdpCarte = () => `<div id="mdp-carte" class="sheet mdp-c"><div class="pf-pt"><b>Mot de passe personnel</b><span id="mdp-etat" class="mdp-et">…</span></div>
  <p class="mdp-p">En plus de ton code PIN, tu peux te connecter avec un vrai mot de passe : 8 caractères au moins, avec des lettres et des chiffres. Ton code PIN continue de marcher.</p>
  <div class="mdp-l"><input id="mdp-1" class="in" type="password" maxlength="64" autocomplete="new-password" placeholder="Nouveau mot de passe"><button type="button" class="mdp-oeil" onclick="const i=document.getElementById('mdp-1'),j=document.getElementById('mdp-2');const t=i.type==='password'?'text':'password';i.type=t;j.type=t;this.textContent=t==='text'?'Cacher':'Voir'">Voir</button></div>
  <input id="mdp-2" class="in" type="password" maxlength="64" autocomplete="new-password" placeholder="Le même, encore une fois">
  <div class="mdp-b"><button type="button" class="btn py-2 px-4" onclick="V2.mdpEnregistrer()">Enregistrer</button><button type="button" id="mdp-sup" class="pa-lien" style="color:#b91c1c;display:none" onclick="V2.mdpSupprimer()">Supprimer mon mot de passe</button></div><div id="mdp-msg" class="pa-msg"></div></div>`;
V2.mdpEtat = async () => { const m = V2.mes(), z = document.getElementById('mdp-etat'); if (!z) return; if (!m || !m.s) { z.textContent = ''; return; } let r = null; try { r = await V2.wcall('/mot-de-passe-etat', { s: m.s }); } catch (e) {}
  const y = document.getElementById('mdp-etat'); if (!y) return; y.textContent = r && r.ok ? (r.actif ? '✓ Activé' : 'Pas encore créé') : ''; y.className = 'mdp-et' + (r && r.actif ? ' on' : ''); const sp = document.getElementById('mdp-sup'); if (sp) sp.style.display = r && r.actif ? '' : 'none'; };
V2.mdpEnregistrer = async () => { const a = (document.getElementById('mdp-1') || {}).value || '', b = (document.getElementById('mdp-2') || {}).value || '', msg = document.getElementById('mdp-msg'), m = V2.mes();
  if (a.length < 8 || !/[A-Za-zÀ-ÿ]/.test(a) || !/\d/.test(a)) { msg.textContent = '8 caractères au moins, avec des lettres et des chiffres.'; return; } if (a !== b) { msg.textContent = 'Les deux mots de passe ne sont pas pareils.'; return; }
  if (!m || !m.s) { msg.textContent = 'Reconnecte-toi d’abord (avec ton code PIN), puis recommence.'; return; } msg.textContent = 'Enregistrement…'; let r = null; try { r = await V2.wcall('/mot-de-passe', { s: m.s, mdp: a }); } catch (e) {}
  if (r && r.ok) { msg.style.color = '#15803d'; msg.textContent = '✓ Mot de passe enregistré' + (r.equipes > 1 ? ' pour tes ' + r.equipes + ' équipes' : '') + '. Tu peux maintenant te connecter avec, ou avec ton code PIN.'; ['mdp-1', 'mdp-2'].forEach(i => { const x = document.getElementById(i); if (x) x.value = ''; }); V2.vibre && V2.vibre(); V2.toast && V2.toast('✓ Mot de passe enregistré'); V2.mdpEtat(); }
  else msg.textContent = (r && r.error) || 'Pas de réseau : réessaie.'; };
V2.mdpSupprimer = async () => { if (!confirm('Supprimer ton mot de passe personnel ? Tu te connecteras seulement avec ton code PIN.')) return; const m = V2.mes(), msg = document.getElementById('mdp-msg'); let r = null; try { r = await V2.wcall('/mot-de-passe', { s: m && m.s, mdp: '' }); } catch (e) {} msg.textContent = r && r.ok ? '✓ Mot de passe supprimé.' : (r && r.error) || 'Pas de réseau : réessaie.'; V2.mdpEtat(); };
/* Mon Carnet d'Or : sa clé est aussi protégée par le nouveau mot de passe, pour l'ouvrir si on se connecte avec */
(() => { const w0 = V2.wcall; V2.wcall = async (p, o) => { const r = await w0(p, o); try { if (p === '/mot-de-passe' && o && o.mdp && r && r.ok) { const m = V2.mes(); if (m && m.uid && V2.csCle) { V2.CS.codes[m.uid] = String(o.mdp); setTimeout(() => V2.csCle(m.uid, true), 800); } } } catch (e) {} return r; }; })();
/* Mon compte : la carte du mot de passe sous la carte « Mon profil » */
(() => { const c0 = V2.pfCarte; V2.pfCarte = () => { const h = c0(); if (!h) return h; setTimeout(V2.mdpEtat, 30); return h + V2.mdpCarte(); }; })();
/* connexion : bouton « ABC » pour taper un mot de passe avec des lettres ; un mot de passe avec des lettres est toujours vérifié par le serveur */
V2.loginAbc = () => { const i = document.getElementById('login-pin'), b = document.getElementById('login-abc'); if (!i) return; const abc = i.hasAttribute('data-pad');
  if (abc) { i.removeAttribute('data-pad'); i.removeAttribute('readonly'); i.removeAttribute('pattern'); i.setAttribute('inputmode', 'text'); i.style.letterSpacing = 'normal'; setTimeout(() => i.focus(), 30); } else { i.setAttribute('data-pad', '1'); i.setAttribute('readonly', ''); i.setAttribute('inputmode', 'numeric'); i.style.letterSpacing = ''; }
  const k = document.querySelector('#login-screen .pin-key') || document.querySelector('.pin-key'), g = k && k.parentNode; if (g) g.style.display = abc ? 'none' : ''; if (b) b.textContent = abc ? '123' : 'ABC'; };
(() => { const add = () => { const i = document.getElementById('login-pin'); if (!i || document.getElementById('login-abc')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'login-abc'; b.className = 'login-abc'; b.textContent = 'ABC'; b.setAttribute('aria-label', 'Taper un mot de passe avec des lettres'); b.onclick = V2.loginAbc; const w = document.createElement('div'); w.className = 'login-pinw'; i.parentNode.insertBefore(w, i); w.appendChild(i); w.appendChild(b); }; add(); setTimeout(add, 1500); })();
(() => { const prev = handleLogin; handleLogin = function (e) { const id = String(($('login-id') && $('login-id').value) || '').trim(), pin = String(($('login-pin') && $('login-pin').value) || '').trim();
  if (!id || !pin || /\d/.test(pin) && /^\d+$/.test(pin) || /@/.test(id) || stripAccents(id) === 'admin') return prev.apply(this, arguments);
  const d0 = V2.denied; V2.denied = true; try { return prev.apply(this, arguments); } finally { V2.denied = d0; } }; })();
/* v483 : après une connexion par le serveur, l'appli se recharge ; le code tapé est gardé 2 minutes (dans cet onglet seulement) pour ouvrir Mon Carnet d'Or, puis effacé */
(() => { const w0 = V2.wcall; V2.wcall = async (p, o) => { const r = await w0(p, o); try { if (p === '/login' && o && o.code && r && r.ok && r.uid) sessionStorage.setItem('acca_cs_tmp', JSON.stringify({ u: r.uid, c: String(o.code), t: Date.now() })); } catch (e) {} return r; }; })();
setTimeout(() => { try { const x = JSON.parse(sessionStorage.getItem('acca_cs_tmp') || 'null'); sessionStorage.removeItem('acca_cs_tmp'); if (!x || Date.now() - x.t > 120000) return; const m = V2.mes(); if (!m || m.uid !== x.u) return; V2.CS.codes[x.u] = x.c; V2.csCle(x.u, true); } catch (e) {} }, 3500);

/* ===== v484 : « Promeneur en vue » dans le Mode battue — notification urgente à toute l'équipe (serveur v312), point orange sur la carte 45 min, bandeau sur l'accueil ===== */
V2.APR = {}; V2._aprRef = '';
V2.aprRecents = () => Object.entries(V2.APR || {}).map(([k, x]) => ({ k, ...x })).filter(x => x && x.t && Date.now() - x.t < 45 * 60000).sort((a, b) => b.t - a.t);
V2.aprHeure = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
V2.aprTxt = x => (x.poste ? 'près du poste ' + x.poste : 'près de ' + String(x.n || '').split(' ')[0]) + ' (' + (x.n || 'un chasseur') + ') à ' + V2.aprHeure(x.t);
V2.aprEcoute = () => { try { if (typeof fbRef === 'undefined' || !(getCurrentHunter() || isChiefAuthenticated())) return; const k = fbRef.toString() + '|' + D; if (V2._aprRef === k) return; if (V2._aprQ) V2._aprQ.off(); V2._aprRef = k; V2._aprQ = fbRef.child('alertesProm').child(V2.apToday ? V2.apToday() : D); V2._aprQ.on('value', x => { V2.APR = x.val() || {}; V2.aprPeindre(); }, () => {}); } catch (e) {} };
setInterval(V2.aprEcoute, 6000); setTimeout(V2.aprEcoute, 3000); setInterval(() => { try { V2.aprPeindre(); } catch (e) {} }, 60000);
V2.aprPeindre = () => { const l = V2.aprRecents();
  /* carte : un point orange par signalement récent */
  try { if (typeof map !== 'undefined' && map && typeof L !== 'undefined') { if (!V2._aprL) V2._aprL = L.layerGroup().addTo(map); V2._aprL.clearLayers(); l.filter(x => Array.isArray(x.pos)).forEach(x => L.marker(x.pos, { icon: L.divIcon({ className: 'apr-mk', html: '<span>!</span>', iconSize: [30, 30], iconAnchor: [15, 15] }), zIndexOffset: 900 }).bindPopup('<b>Promeneur signalé</b><br>' + V2.esc(V2.aprTxt(x))).addTo(V2._aprL)); } } catch (e) {}
  /* accueil : bandeau tant qu'un signalement a moins de 45 min */
  const acc = document.getElementById('v-accueil'); let b = document.getElementById('apr-bandeau');
  if (!l.length) { if (b) b.remove(); } else if (acc) { if (!b) { b = document.createElement('div'); b.id = 'apr-bandeau'; acc.insertBefore(b, acc.firstChild); } const h = `<b>⚠ Promeneur signalé</b><span>${V2.esc(V2.aprTxt(l[0]))}${l.length > 1 ? ' · ' + (l.length - 1) + ' autre' + (l.length > 2 ? 's' : '') + ' signalement' + (l.length > 2 ? 's' : '') : ''}</span>`; if (b._h !== h) { b.innerHTML = h; b._h = h; } }
  if (V2._bcOn) V2.bcPromPeindre(); };
V2.bcPromPeindre = () => { const o = document.querySelector('#bc .bc-in'); if (!o) return; let z = document.getElementById('bc-prom'); if (!z) { z = document.createElement('div'); z.id = 'bc-prom'; const gr = o.querySelector('.bc-gr'); o.insertBefore(z, gr || null); }
  const l = V2.aprRecents(), h = `${l.length ? `<div class="bc-prom-al"><b>⚠ Promeneur signalé</b><span>${V2.esc(V2.aprTxt(l[0]))}</span></div>` : ''}<button type="button" class="bc-prom-b" onclick="V2.aprEnvoyer(this)">🚶<span>Promeneur en vue<small>Prévenir toute l’équipe</small></span></button>`;
  if (z._h !== h) { z.innerHTML = h; z._h = h; } };
(() => { const d0 = V2.bcDessin; V2.bcDessin = (...a) => { const r = d0(...a); try { const z = document.getElementById('bc-prom'); if (z && !z.closest('.bc-in')) z.remove(); V2.bcPromPeindre(); } catch (e) {} return r; }; })();
V2.aprEnvoyer = async btn => { if (!confirm('Prévenir toute l’équipe qu’un promeneur est près de toi ?')) return; V2.vibre && V2.vibre(); const m = V2.mes(); if (!m || !m.s) return alert('Reconnecte-toi d’abord pour pouvoir prévenir l’équipe.');
  if (btn) { btn.disabled = true; btn.querySelector('small').textContent = 'Envoi…'; }
  const pos = await new Promise(ok => { if (!navigator.geolocation) return ok(null); let fini = false; setTimeout(() => { if (!fini) { fini = true; ok(null); } }, 6000); navigator.geolocation.getCurrentPosition(p => { if (!fini) { fini = true; ok([p.coords.latitude, p.coords.longitude]); } }, () => { if (!fini) { fini = true; ok(null); } }, { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }); });
  let I = null; try { I = V2.bcInfos ? V2.bcInfos() : null; } catch (e) {} const p0 = pos || (I && I.p && Number.isFinite(+I.p.lat) ? [+I.p.lat, +I.p.lng] : null);
  let r = null; try { r = await V2.wcall('/alerte-promeneur', { s: m.s, root: ROOT_NAME, lat: p0 && p0[0], lng: p0 && p0[1], poste: I && I.p ? String(I.p.numero || '') : '' }); } catch (e) {}
  if (btn) { btn.disabled = false; btn.querySelector('small').textContent = 'Prévenir toute l’équipe'; }
  if (r && r.ok) { V2.toast && V2.toast('✓ L’équipe est prévenue'); V2.vibre && V2.vibre(); } else alert((r && r.error) ? 'Pas envoyé : ' + r.error + '.' : 'Pas de réseau : appelle le chef ou préviens à la radio.'); };

/* ===== v485 : réalité augmentée plus juste et plus fluide =====
   - cap corrigé : déclinaison magnétique (≈ +2° dans les Pyrénées-Orientales), écran en paysage sur iPhone, lissage adaptatif (calme quand on vise, réactif quand on tourne) ;
   - « Recaler » : on vise un repère connu (poste, local…) et on touche son étiquette → le téléphone corrige son erreur de boussole (gardée sur ce téléphone) ;
   - champ de vue calculé d'après l'image réelle de la caméra (recadrage compris) ;
   - hauteur réelle : chaque repère est placé selon son altitude et la distance (dénivelé affiché) ;
   - dessin à chaque image (60 images/s) sans tout reconstruire : les étiquettes glissent au lieu de sauter ;
   - viseur et écran teintés de rouge dans un angle interdit, vibration à l'entrée ; alerte si la boussole est mal calibrée. */
V2.AR = { decl: 2.0, off: (() => { try { return Number(localStorage.getItem('cdo_ar_off')) || 0; } catch (e) { return 0; } })(), acc: null, alts: (() => { try { return JSON.parse(localStorage.getItem('cdo_ar_alts') || '{}') || {}; } catch (e) { return {}; } })(), cal: false, els: {}, raf: 0, monAlt: null, monAltK: '' };
V2.arCleAlt = ll => (+ll[0]).toFixed(4) + ',' + (+ll[1]).toFixed(4);
V2.arAltitudes = async pts => { const A = V2.AR, manque = pts.filter(p => A.alts[V2.arCleAlt(p)] == null).slice(0, 80); if (!manque.length || A._altEnCours) return; A._altEnCours = true;
  try { const j = await (await fetch('https://api.open-meteo.com/v1/elevation?latitude=' + manque.map(p => (+p[0]).toFixed(5)).join(',') + '&longitude=' + manque.map(p => (+p[1]).toFixed(5)).join(','))).json(); if (j && Array.isArray(j.elevation)) { manque.forEach((p, i) => { const v = Number(j.elevation[i]); if (Number.isFinite(v)) A.alts[V2.arCleAlt(p)] = Math.round(v); }); const ks = Object.keys(A.alts); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => delete A.alts[k]); try { localStorage.setItem('cdo_ar_alts', JSON.stringify(A.alts)); } catch (e) {} } } catch (e) {} A._altEnCours = false; };
/* cibles enrichies : position et altitude */
(() => { const c0 = V2.bsCibles; V2.bsCibles = () => { const l = c0(), A = V2.AR; const ici = V2.bs.pos || (() => { const p = V2.bsPoste(); return p ? [+p.lat, +p.lng] : null; })(); if (!ici) return l;
  const pts = []; (s.postes || []).forEach(p => { if (p && Number.isFinite(+p.lat)) pts.push(p); });
  const trouve = c => { if (c.k === 'poste') { const n = c.nom.replace(/^Poste /, ''); const p = pts.find(x => String(x.numero || x.nom || '') === n); if (p) return { ll: [+p.lat, +p.lng], alt: Number.isFinite(+p.alt) && p.alt !== '' && p.alt != null ? +p.alt : null }; }
    if (/Local de chasse/.test(c.nom) && s.localChasse) return { ll: [+s.localChasse.lat, +s.localChasse.lng] }; const q = (s.pois || []).find(x => x && Math.abs(V2.geo.dist(ici, [+x.lat, +x.lng]) - c.d) < 1 && Math.abs(V2.geo.ecart(V2.geo.cap(ici, [+x.lat, +x.lng]), c.cap)) < .5); return q ? { ll: [+q.lat, +q.lng] } : null; };
  const aDemander = [ici]; l.forEach(c => { const t = trouve(c); if (!t) return; c.ll = t.ll; c.alt = t.alt != null ? t.alt : A.alts[V2.arCleAlt(t.ll)]; if (c.alt == null) aDemander.push(t.ll); c.id = c.k + '|' + V2.arCleAlt(t.ll); });
  const mine = V2.bsPoste(); A.monAlt = mine && Number.isFinite(+mine.alt) && mine.alt !== '' && mine.alt != null && (!V2.bs.pos || V2.geo.dist(V2.bs.pos, [+mine.lat, +mine.lng]) < 60) ? +mine.alt : A.alts[V2.arCleAlt(ici)];
  if (aDemander.length && navigator.onLine !== false) V2.arAltitudes(aDemander); return l; }; })();

/* cap : remplace l'écoute de la boussole par une version corrigée */
V2.arOnO = e => { let c = null, so = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) { c = e.webkitCompassHeading + so; if (typeof e.webkitCompassAccuracy === 'number') V2.AR.acc = e.webkitCompassAccuracy; }
  else if ((e.type === 'deviceorientationabsolute' || e.absolute === true) && typeof e.alpha === 'number') c = 360 - e.alpha + so;
  else return;
  c = ((c + V2.AR.decl + V2.AR.off) % 360 + 360) % 360; const B = V2.bs;
  if (B.cap == null) B.cap = c; else { const d = V2.geo.ecart(c, B.cap), k = Math.min(.55, .06 + Math.abs(d) / 45); B.cap = (B.cap + d * k + 360) % 360; } };
(() => { const o0 = V2.bsOpen; V2.bsOpen = async (...a) => { const r = await o0(...a); try { if (V2.bs.onO) { window.removeEventListener('deviceorientationabsolute', V2.bs.onO, true); window.removeEventListener('deviceorientation', V2.bs.onO, true); }
  V2.bs.onO = V2.arOnO; window.addEventListener('deviceorientationabsolute', V2.arOnO, true); window.addEventListener('deviceorientation', V2.arOnO, true); V2.arBoucle(); V2.arBoutons(); } catch (e) {} return r; }; })();

/* champ de vue réel : objectif principal ≈ 66° sur le grand côté, puis recadrage de l'image pour remplir l'écran */
V2.arFov = (W, H) => { const v = document.getElementById('bs-vid'), vw = v && v.videoWidth, vh = v && v.videoHeight, r = x => x * Math.PI / 180, dg = x => x * 180 / Math.PI;
  if (!vw || !vh) return W > H ? [66, 40] : [48, 66]; const L = 66, lg = Math.max(vw, vh), ct = Math.min(vw, vh), fS = 2 * dg(Math.atan(Math.tan(r(L / 2)) * ct / lg)), fx = vw >= vh ? L : fS, fy = vw >= vh ? fS : L;
  const sc = Math.max(W / vw, H / vh), px = W / (vw * sc), py = H / (vh * sc); return [2 * dg(Math.atan(Math.tan(r(fx / 2)) * px)), 2 * dg(Math.atan(Math.tan(r(fy / 2)) * py))]; };

/* l'ancien dessin (toutes les 70 ms, tout reconstruit) est remplacé par une boucle à chaque image */
V2.bsAr = () => {};
V2.arBoucle = () => { cancelAnimationFrame(V2.AR.raf); const f = () => { if (!V2.bs.on) return; try { if (V2.bs.mode === 'cam') V2.arImage(); } catch (e) {} V2.AR.raf = requestAnimationFrame(f); }; V2.AR.raf = requestAnimationFrame(f); };
V2.arScene = ar => { if (ar.querySelector('.ar2')) return ar.querySelector('.ar2'); ar.innerHTML = `<div class="ar2"><div class="ar2-bands"></div><div class="ar2-hz"></div><div class="ar2-tags"></div><div class="ar2-regle"><div class="ar2-rin"></div><i class="ar2-cap"></i></div><div class="ar2-mire"><i></i></div><div class="ar2-cote g"></div><div class="ar2-cote d"></div><div class="ar2-msg"></div></div>`; V2.AR.els = {}; V2.AR.regleW = 0; return ar.querySelector('.ar2'); };
V2.arImage = () => { const ar = document.getElementById('bs-ar'); if (!ar) return; const sc = V2.arScene(ar), W = ar.clientWidth || innerWidth, H = ar.clientHeight || innerHeight, A = V2.AR, cap = V2.bs.cap, esc = V2.esc;
  const msg = sc.querySelector('.ar2-msg'), [FOV, VFOV] = V2.arFov(W, H), ppd = W / FOV;
  if (cap == null) { msg.textContent = 'Tourne doucement le téléphone… la boussole cherche le nord.'; msg.className = 'ar2-msg on'; sc.classList.remove('danger'); return; }
  const now = performance.now(); if (!A._cib || now - A._cibT > 500) { A._cib = V2.bsCibles(); A._cibT = now; } const cibles = A._cib;
  const beta = V2.bs.beta == null ? 90 : V2.bs.beta, hz = H / 2 + (beta - 90) * (H / VFOV);
  /* horizon */ const hzEl = sc.querySelector('.ar2-hz'); hzEl.style.transform = `translateY(${hz.toFixed(1)}px)`; hzEl.style.opacity = hz > -20 && hz < H + 20 ? 1 : 0;
  /* règle de cap : construite une fois sur 2 tours, puis glissée */
  const rin = sc.querySelector('.ar2-rin'); if (A.regleW !== ppd) { A.regleW = ppd; let t = ''; for (let a = -180; a <= 540; a += 5) { const aa = (a % 360 + 360) % 360, card = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' }[aa]; t += `<span class="ar2-t${aa % 15 ? '' : ' g'}" style="left:${((a + 180) * ppd).toFixed(1)}px">${card ? `<b${aa === 0 ? ' class="n"' : ''}>${card}</b>` : (aa % 15 ? '' : aa)}</span>`; } rin.innerHTML = t; }
  rin.style.transform = `translateX(${(W / 2 - (cap + 180) * ppd).toFixed(1)}px)`; sc.querySelector('.ar2-cap').textContent = Math.round(cap) + '°';
  /* bandes rouges des angles interdits */
  const bd = sc.querySelector('.ar2-bands'); let bh = ''; cibles.forEach(c => { const e = V2.geo.ecart(c.cap, cap); if (Math.abs(e) > FOV / 2 + V2.ANGLE) return; const x1 = W / 2 + (e - V2.ANGLE) * ppd, x2 = W / 2 + (e + V2.ANGLE) * ppd; bh += `<div class="bs-band" style="left:${Math.max(0, x1).toFixed(0)}px;width:${Math.max(0, Math.min(W, x2) - Math.max(0, x1)).toFixed(0)}px"></div>`; }); if (bd._h !== bh) { bd.innerHTML = bh; bd._h = bh; }
  /* étiquettes : créées une fois, puis déplacées */
  const tg = sc.querySelector('.ar2-tags'), vus = new Set(), pris = [];
  cibles.map(c => ({ ...c, e: V2.geo.ecart(c.cap, cap) })).filter(c => Math.abs(c.e) <= FOV / 2 + 4).sort((a, b) => a.d - b.d).forEach(c => { const id = c.id || (c.k + '|' + c.nom); vus.add(id); let el = A.els[id];
    const dz = A.monAlt != null && c.alt != null ? c.alt - A.monAlt : null, sol = dz != null ? hz - Math.atan2(dz, c.d) * 180 / Math.PI * (H / VFOV) : hz + Math.min(40, 4000 / Math.max(60, c.d));
    const x0 = W / 2 + c.e * ppd, x = Math.max(90, Math.min(W - 90, x0)); let y = sol - 58; while (pris.some(p => Math.abs(p[0] - x) < 150 && Math.abs(p[1] - y) < 44)) y -= 46; pris.push([x, y]);
    const dans = Math.abs(c.e) < V2.ANGLE, txt = `${esc(c.k === 'poste' && c.qui ? c.nom + ' · ' : '')}${V2.bsDistTxt(c.d)}${dz != null && Math.abs(dz) >= 5 ? ' · ' + (dz > 0 ? '↑' : '↓') + Math.abs(Math.round(dz)) + ' m' : ''}`;
    if (!el) { el = document.createElement('div'); el.className = 'ar2-tag ' + c.k; el.dataset.id = id; el.innerHTML = `<span class="ar-i">${c.k === 'poste' && c.hid && V2.pfAv ? V2.pfAv(c.hid, 26, c.qui) : (V2.BS_ICO[c.k] || '')}</span><span class="ar-t"><b>${esc(c.k === 'poste' && c.qui ? c.qui : c.nom)}</b><small></small></span><i class="ar2-pied"></i><i class="ar2-sol"></i>`; el.onclick = () => V2.arCaler(c.cap, c.nom); tg.appendChild(el); A.els[id] = el; }
    const sm = el.querySelector('small'); if (sm._t !== txt) { sm.innerHTML = txt; sm._t = txt; } el.classList.toggle('dans', dans); el.style.transform = `translate(${(x - 0).toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`; el.style.zIndex = String(2000 - Math.round(c.d / 10));
    const pied = el.querySelector('.ar2-pied'); pied.style.height = Math.max(6, sol - y - 34).toFixed(0) + 'px'; pied.style.marginLeft = (x0 - x).toFixed(0) + 'px'; const so = el.querySelector('.ar2-sol'); so.style.top = Math.max(6, sol - y - 34) + 34 + 'px'; so.style.marginLeft = (x0 - x).toFixed(0) + 'px'; });
  Object.keys(A.els).forEach(id => { if (!vus.has(id)) { A.els[id].remove(); delete A.els[id]; } });
  /* hors champ */ const g = cibles.filter(c => V2.geo.ecart(c.cap, cap) < -FOV / 2 - 4).length, dr = cibles.filter(c => V2.geo.ecart(c.cap, cap) > FOV / 2 + 4).length, cg = sc.querySelector('.ar2-cote.g'), cd = sc.querySelector('.ar2-cote.d'); cg.textContent = g ? '‹ ' + g : ''; cd.textContent = dr ? dr + ' ›' : ''; cg.style.display = g ? '' : 'none'; cd.style.display = dr ? '' : 'none';
  /* danger : tout l'écran se teinte */ const dg = V2.bsDanger(cap, cibles); sc.classList.toggle('danger', !!dg); if (dg && !A._vib) { try { navigator.vibrate && navigator.vibrate([90, 60, 90]); } catch (e) {} A._vib = true; } if (!dg) A._vib = false;
  /* messages */ let m = ''; if (A.cal) m = 'RECALAGE : vise un repère que tu vois (poste, local…) avec le trait jaune, puis touche son étiquette.'; else if (A.acc != null && (A.acc < 0 || A.acc > 25)) m = 'Boussole imprécise : fais des « 8 » avec le téléphone, ou touche « Recaler ».'; else if (V2.bs.acc && V2.bs.acc > 40) m = 'GPS peu précis (± ' + V2.bs.acc + ' m) : distances approximatives.';
  if (msg.textContent !== m) msg.textContent = m; msg.className = 'ar2-msg' + (m ? ' on' : '') + (A.cal ? ' cal' : ''); sc.classList.toggle('cal', A.cal); };

/* recalage de la boussole sur un repère connu */
V2.arCaler = (capVrai, nom) => { const A = V2.AR; if (!A.cal || V2.bs.cap == null) return; const d = V2.geo.ecart(capVrai, V2.bs.cap); A.off = ((A.off + d + 540) % 360) - 180; V2.bs.cap = capVrai; try { localStorage.setItem('cdo_ar_off', String(A.off.toFixed(1))); } catch (e) {} A.cal = false; V2.arBoutons(); V2.toast && V2.toast('✓ Boussole recalée sur ' + nom + ' (' + (d > 0 ? '+' : '') + Math.round(d) + '°)'); try { navigator.vibrate && navigator.vibrate(40); } catch (e) {} };
V2.arBoutons = () => { const b = document.querySelector('#bs .bs-modes'); if (!b) return; let z = document.getElementById('ar-cal'); if (!z) { z = document.createElement('div'); z.id = 'ar-cal'; z.className = 'ar-calz'; b.parentNode.insertBefore(z, b.nextSibling); }
  const A = V2.AR; z.innerHTML = `<button type="button" class="${A.cal ? 'on' : ''}" onclick="V2.AR.cal=!V2.AR.cal;V2.arBoutons()">${A.cal ? 'Annuler le recalage' : '◎ Recaler la boussole'}</button>${Math.abs(A.off) >= 1 ? `<button type="button" onclick="V2.AR.off=0;try{localStorage.removeItem('cdo_ar_off')}catch(e){};V2.bs.cap=null;V2.arBoutons()">Correction ${A.off > 0 ? '+' : ''}${Math.round(A.off)}° · effacer</button>` : ''}`; z.style.display = V2.bs.mode === 'cam' ? '' : 'none'; };
(() => { const m0 = V2.bsMode; V2.bsMode = async (...a) => { const r = await m0(...a); try { V2.arBoutons(); V2.AR.els = {}; const ar = document.getElementById('bs-ar'); if (ar && V2.bs.mode !== 'cam') ar.innerHTML = ''; } catch (e) {} return r; }; })();

/* ===== v486 (1) : lecture des bagues par la vision du serveur (bien plus fiable), avec la lecture du téléphone en secours hors réseau ===== */
V2.ocrPhoto = f => new Promise((ok, ko) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const m = 1400, k = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .85)); }; im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('image')); }; im.src = u; });
V2.ocrResultat = (cs, note) => { const e = V2.esc; V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">${cs.length ? 'Numéro lu' : 'Aucun numéro lu'}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
  <div style="font-size:12.5px;color:#4B5B54;margin-bottom:8px">${cs.length ? 'Vérifie toujours avec la bague. Touche le bon numéro, ou corrige-le.' : 'Reprends la photo plus près, bien à plat et avec de la lumière, ou tape le numéro.'}${note ? '<br><b>' + e(note) + '</b>' : ''}</div>
  ${cs.map(v => `<button type="button" class="btn w-full py-3 text-base" style="margin-bottom:6px;letter-spacing:.06em" onclick="V2.ocrRemplir(window.__ocrInp, this.dataset.v)" data-v="${e(v)}">${e(v)}</button>`).join('')}
  <div style="display:flex;gap:6px;margin-top:4px"><input id="ocr-edit" class="in text-base" style="flex:1;letter-spacing:.06em" value="${e(cs[0] || '')}" autocapitalize="characters" placeholder="Numéro"><button type="button" class="btn btn-soft text-sm px-4" onclick="V2.ocrRemplir(window.__ocrInp, document.getElementById('ocr-edit').value.trim())">OK</button></div>
  <button type="button" class="btn btn-soft w-full text-sm py-2.5" style="margin-top:8px" onclick="V2.ocrLire(window.__ocrInp)">Reprendre la photo</button>`); };
(() => { const l0 = V2.ocrLire; V2.ocrLire = inp => { const m = V2.mes(); if (!navigator.onLine || !m || !m.s) return l0(inp);
  let i = document.getElementById('ocr-fichier'); if (i) i.remove(); i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.id = 'ocr-fichier'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const f = i.files && i.files[0]; i.remove(); if (!f) return; window.__ocrInp = inp;
    V2.ocrFeuille(`<b class="font-display" style="font-size:18px;color:#13251e">Lecture de la bague…</b><div style="font-size:13px;color:#4B5B54;margin-top:6px">Quelques secondes.</div><div style="height:6px;border-radius:99px;background:#E9E2D0;margin-top:12px;overflow:hidden"><div class="ocr-anim" style="height:100%;width:40%;background:#153b2e;border-radius:99px"></div></div>`);
    let r = null; try { const img = await V2.ocrPhoto(f); r = await V2.wcall('/ia-image', { s: m.s, mode: 'bague', image: img }); } catch (e) {}
    let cs = [], doute = false; try { const t = String((r && r.texte) || ''), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); cs = (Array.isArray(j.numeros) ? j.numeros : []).map(x => String(x || '').toUpperCase().replace(/\s+/g, ' ').trim()).filter(x => x && /\d/.test(x)); doute = !!j.doute; } catch (e) {}
    if (!cs.length && !(r && r.ok)) { /* serveur indisponible : la lecture du téléphone prend le relais */ try { const c = await V2.ocrPrepare(f), w = await V2.ocrWorker(), rr = await w.recognize(c); cs = V2.ocrCandidats((rr && rr.data && rr.data.text) || ''); } catch (e) {} }
    cs = [...new Set(cs.flatMap(v => { const g = v.split(/[ -]/).pop(); return g && g !== v && /^\d{3,}$/.test(g) ? [v, g] : [v]; }))].slice(0, 4);
    V2.ocrResultat(cs, doute ? 'Photo un peu floue : vérifie bien chaque chiffre.' : ''); });
  i.click(); }; })();

/* ===== v486 (2) : déclaration à la voix comprise par l'assistant (« une laie d'environ 60 kilos au poste du ruisseau »), règles simples en secours ===== */
(() => { const r0 = V2.vxRemplir; V2.vxRemplir = async () => { const x = document.getElementById('vx-txt'), txt = (x && x.value || '').trim(), m = V2.mes(); if (!txt || !navigator.onLine || !m || !m.s || !V2._vx) return r0();
  const b = document.querySelector('#ocr-f .vx-rem, #ocr-f button.lg-big, #ocr-f .btn'); const res = document.getElementById('vx-res'); if (res) res.textContent = 'Je comprends ta phrase…';
  const especes = (V2._vx.especes || []).filter(Boolean), postes = (s.postes || []).filter(p => p && (p.numero || p.nom)).map(p => String(p.numero || p.nom) + (p.nom && p.numero ? ' (' + p.nom + ')' : '')).slice(0, 80), qui = (s.hunters || []).filter(h => h && h.id).map(h => hn(h)).slice(0, 80);
  let r = null; try { r = await V2.wcall('/ia', { s: m.s, mode: 'extraire', texte: txt.slice(0, 600), contexte: 'Espèces possibles : ' + especes.join(', ') + '\nPostes : ' + postes.join(', ') + '\nChasseurs : ' + qui.join(', ') }); } catch (e) {}
  let j = null; try { const t = String((r && r.texte) || ''); j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e) {}
  const a0 = V2.vxAnalyse; if (j && typeof j === 'object') { V2.vxAnalyse = (texte, sps) => { const a = a0(texte, sps), n = V2.vxNorm;
      if (j.espece && (sps || []).some(v => n(v) === n(j.espece))) a.sp = (sps || []).find(v => n(v) === n(j.espece)); else if (j.espece && /chevreuil|cerf/i.test(j.espece)) a.sp = /chevreuil/i.test(j.espece) ? 'Chevreuil' : 'Cerf';
      if (/^(male|femelle|jeune)$/.test(j.sexe || '')) a.sexe = j.sexe; if (Number(j.poids) > 0) a.poids = String(Math.round(Number(j.poids) * 10) / 10); if (Number(j.distance) > 0) a.dist = String(Math.round(Number(j.distance)));
      if (j.poste) a.poste = n(String(j.poste)).replace(/^poste\s*/, '').replace(/\s*\(.*$/, ''); if (j.bague) a.bague = String(j.bague).replace(/\s+/g, '').toUpperCase();
      if (j.tireur) { const h = (s.hunters || []).find(z => z && n(hn(z)) === n(j.tireur)); const toks = n(h ? hn(h) : j.tireur).split(/\s+/).filter(t => t.length > 1); if (toks.length) a.tireur = toks[toks.length - 1]; }
      return a; }; }
  try { return r0(); } finally { V2.vxAnalyse = a0; } }; })();

/* ===== v486 (3) : ce que l'assistant doit savoir sur l'ACCA (règlement, consignes, arrêtés…), écrit ou lu en photo par le chef ===== */
V2.iaSavoirTxt = () => String(s.iaSavoir || '').slice(0, 6000);
(() => { const q0 = V2.iaCtxQuestion; V2.iaCtxQuestion = (...a) => { const t = q0(...a), sv = V2.iaSavoirTxt(), cons = String(s.defaultConsigneText || '').trim().slice(0, 1500);
  return (sv ? 'Documents et règles de l’ACCA (écrits par le chef, ils font foi pour cette équipe) :\n' + sv + '\n\n' : '') + (cons && !sv.includes(cons.slice(0, 40)) ? 'Consigne de sécurité par défaut de l’équipe :\n' + cons + '\n\n' : '') + t; }; })();
V2.iaSavoirCarte = () => { if (!isChiefAuthenticated()) return ''; const n = String(s.iaSavoir || '').length;
  return `<div class="sheet ias-c" id="ias-c"><div class="ias-h"><b>Ce que Flair IA doit savoir</b><small>${n ? Math.round(n / 100) / 10 + ' k caractères' : 'vide'}</small></div>
  <p>Colle ou dicte ici le règlement intérieur, les consignes, l’arrêté préfectoral, les dates d’ouverture, le plan de chasse… Flair IA s’appuiera dessus pour répondre aux chasseurs (« a-t-on le droit de tirer le chevreuil en battue ? »).</p>
  <textarea id="ias-t" class="in" rows="7" maxlength="6000" placeholder="Ex. Article 4 : le tir du chevreuil en battue est interdit…">${V2.esc(String(s.iaSavoir || ''))}</textarea>
  <div class="ias-b"><button type="button" class="btn py-2 px-4" onclick="V2.iaSavoirEnr()">Enregistrer</button><button type="button" class="btn btn-soft py-2 px-3" onclick="V2.iaSavoirPhoto()">📷 Lire un document en photo</button></div><div id="ias-m" class="pa-msg"></div></div>`; };
V2.iaSavoirEnr = () => { const t = ((document.getElementById('ias-t') || {}).value || '').slice(0, 6000); s.iaSavoir = t; V2._iasBr = null; { const sm = document.querySelector('#ias-c .ias-h small'); if (sm) sm.textContent = t.length ? Math.round(t.length / 100) / 10 + ' k caractères' : 'vide'; } try { saveState({ immediate: true }); pushSharedChiefSliceNow(['iaSavoir']); } catch (e) {} const m = document.getElementById('ias-m'); if (m) { m.style.color = '#15803d'; m.textContent = '✓ Enregistré : Flair IA en tiendra compte pour toute l’équipe.'; } V2.vibre && V2.vibre(); };
V2.iaSavoirPhoto = () => { const mm = V2.mes(), msg = document.getElementById('ias-m'); if (!mm || !mm.s || !navigator.onLine) { if (msg) msg.textContent = 'Il faut du réseau et être connecté avec ton adresse mail.'; return; }
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none'; document.body.appendChild(i);
  i.onchange = async () => { const f = i.files && i.files[0]; i.remove(); if (!f) return; if (msg) { msg.style.color = ''; msg.textContent = 'Lecture du document… (environ 20 secondes)'; } let r = null; try { const img = await V2.ocrPhoto(f); r = await V2.wcall('/ia-image', { s: mm.s, mode: 'texte', image: img }); } catch (e) {}
    const t = document.getElementById('ias-t'); if (r && r.ok && r.texte && t) { t.value = (t.value.trim() ? t.value.trim() + '\n\n' : '') + String(r.texte).trim(); t.value = t.value.slice(0, 6000); V2._iasBr = t.value; if (msg) { msg.style.color = '#15803d'; msg.textContent = '✓ Texte ajouté. Relis-le, corrige si besoin, puis touche « Enregistrer ».'; } } else if (msg) msg.textContent = (r && r.error) || 'Lecture impossible : reprends la photo bien à plat, avec de la lumière.'; }; i.click(); };
/* la carte se place dans les Réglages du chef, sous « Association & Saison » */
V2.iaSavoirPlacer = () => { try { const el = document.getElementById('v-chef'); if (!el || el.querySelector('#ias-c') || !isChiefAuthenticated() || typeof ChiefConsole === 'undefined' || !ChiefConsole.getTab || ChiefConsole.getTab() !== 'regl') return;
  const d = [...el.querySelectorAll('details')].find(x => /Association & Saison/.test((x.querySelector('summary') || {}).textContent || '')); if (!d) return; d.insertAdjacentHTML('beforebegin', V2.iaSavoirCarte()); try { const g = d.closest('.rg-grp'), c = d.parentElement, sm = g && g.querySelector('small'); if (sm && c) sm.textContent = [...c.children].map(x => x.id === 'ias-c' ? 'Ce que Flair IA doit savoir' : V2.rgTitre(x).split(' · ')[0].replace(/ ACCA.*$/, '')).join(' · '); } catch (e) {}
  const t = document.getElementById('ias-t'); if (t) { if (V2._iasBr != null && V2._iasBr !== String(s.iaSavoir || '')) t.value = V2._iasBr; t.addEventListener('input', () => { V2._iasBr = t.value; }); } } catch (e) {} };
(() => { const arm = () => { const el = document.getElementById('v-chef'); if (!el || el._iasMo) return; el._iasMo = 1; new MutationObserver(() => V2.iaSavoirPlacer()).observe(el, { childList: true, subtree: true }); V2.iaSavoirPlacer(); }; arm(); setInterval(arm, 3000); })();

/* ===== v486 (4) : carte 3D plus précise — relief IGN (RGE ALTI, ~10 m) au lieu de l'ancien relief mondial (~30 m), ombrage du relief IGN, noms des lieux-dits, ciel ===== */
V2.DEM_IGN_Z = 13; V2.DEM_IGN_MIN = 11;
V2.demIgn = async (z, x, y, signal) => { const n = 2 ** z, R = 6378137, sz = 2 * Math.PI * R / n, mnx = -Math.PI * R + x * sz, mxy = Math.PI * R - y * sz, cle = 'https://cdo.dem/' + z + '/' + x + '/' + y + '.png';
  let cache = null; try { cache = await caches.open('cdo-dem-v1'); const hit = await cache.match(cle); if (hit) return await hit.arrayBuffer(); } catch (e) {}
  const u = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=&CRS=EPSG:3857&BBOX=' + [mnx, mxy - sz, mnx + sz, mxy].join(',') + '&WIDTH=256&HEIGHT=256&FORMAT=image/x-bil;bits=32';
  const r = await fetch(u, { signal }); if (!r.ok) throw new Error('ign ' + r.status); const b = await r.arrayBuffer(); if (b.byteLength !== 256 * 256 * 4) throw new Error('taille'); const f = new Float32Array(b);
  let vide = 0; for (let i = 0; i < f.length; i += 37) if (!(f[i] > -500 && f[i] < 9000)) vide++; if (vide > f.length / 37 * .05) throw new Error('hors France');
  const c = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(256, 256) : Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d'), im = g.createImageData(256, 256), d = im.data;
  for (let i = 0, p = 0; i < f.length; i++, p += 4) { let h = f[i]; if (!(h > -500 && h < 9000)) h = 0; const v = h + 32768; d[p] = Math.floor(v / 256); d[p + 1] = Math.floor(v) % 256; d[p + 2] = Math.floor((v - Math.floor(v)) * 256); d[p + 3] = 255; }
  g.putImageData(im, 0, 0); const blob = c.convertToBlob ? await c.convertToBlob({ type: 'image/png' }) : await new Promise(ok => c.toBlob(ok, 'image/png')); const out = await blob.arrayBuffer();
  try { if (cache) await cache.put(cle, new Response(out.slice(0), { headers: { 'content-type': 'image/png' } })); } catch (e) {} return out; };
V2.demProto = () => { if (V2._demProto || typeof maplibregl === 'undefined' || !maplibregl.addProtocol) return; V2._demProto = true;
  maplibregl.addProtocol('cdodem', async (params, ac) => { const m = String(params.url).match(/(\d+)\/(\d+)\/(\d+)/); const z = +m[1], x = +m[2], y = +m[3], sig = ac && ac.signal;
    if (z >= V2.DEM_IGN_MIN && navigator.onLine !== false) { try { return { data: await V2.demIgn(z, x, y, sig) }; } catch (e) { if (sig && sig.aborted) throw e; } }
    const r = await fetch(V2.DEM_URL.replace('{z}', z).replace('{x}', x).replace('{y}', y), { signal: sig }); if (!r.ok) throw new Error('relief ' + r.status); return { data: await r.arrayBuffer() }; }); };
(() => { const st0 = V2.e3style; V2.e3style = (...a) => { const st = st0(...a); try { V2.demProto(); if (V2._demProto) { st.sources.dem = { type: 'raster-dem', tiles: ['cdodem://{z}/{x}/{y}'], tileSize: 256, maxzoom: V2.DEM_IGN_Z, encoding: 'terrarium', attribution: 'Relief : © IGN (RGE ALTI)' }; st.terrain = { source: 'dem', exaggeration: 1.3 }; }
  const w = (L, S, F) => 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=' + L + '&STYLE=' + S + '&TILEMATRIXSET=PM&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}&FORMAT=' + F;
  st.sources.ombre = { type: 'raster', tiles: [w('IGNF_ELEVATION.ELEVATIONGRIDCOVERAGE.SHADOW', 'normal', 'image/png')], tileSize: 256, minzoom: 6, maxzoom: 17, attribution: '© IGN' };
  st.sources.noms = { type: 'raster', tiles: [w('GEOGRAPHICALNAMES.NAMES', 'normal', 'image/png')], tileSize: 256, minzoom: 6, maxzoom: 18, attribution: '© IGN' };
  const k = st.layers.findIndex(l => l.id === 'ortho'); st.layers.splice(k + 1, 0, { id: 'ombre', type: 'raster', source: 'ombre', paint: { 'raster-opacity': 0.32 } }, { id: 'noms', type: 'raster', source: 'noms', minzoom: 11, paint: { 'raster-opacity': 0.95 } });
  st.sky = { 'sky-color': '#7fb2e5', 'horizon-color': '#dfe9f2', 'fog-color': '#dfe9f2', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.85 };
  } catch (e) {} return st; }; })();

/* ===== v487 : carte 3D plus lisible — relief plus marqué (ombrage calculé sur le relief IGN), noms des lieux-dits IGN toujours droits et lisibles, bords des zones soulignés ===== */
V2.E3_EXAG = 1.6;
(() => { const d0 = V2.demIgn, enCours = {}; V2.demIgn = (z, x, y, sig) => { const k = z + '/' + x + '/' + y; if (enCours[k]) return enCours[k].then(b => b.slice(0)); const p = d0(z, x, y); enCours[k] = p; p.then(() => { delete enCours[k]; }, () => { delete enCours[k]; }); return p.then(b => b.slice(0)); }; })();
(() => { const st0 = V2.e3style; V2.e3style = (...a) => { const st = st0(...a); try {
  st.layers = st.layers.filter(l => l.id !== 'ombre' && l.id !== 'noms'); delete st.sources.ombre; delete st.sources.noms;
  if (st.terrain) st.terrain.exaggeration = V2.E3_EXAG;
  if (st.sources.dem) { st.sources.demh = Object.assign({}, st.sources.dem, { minzoom: 11 }); /* pas d'ombrage sur les tuiles lointaines grossières (rayures) */ const k = st.layers.findIndex(l => l.id === 'ortho');
    st.layers.splice(k + 1, 0, { id: 'relief', type: 'hillshade', source: 'demh', paint: { 'hillshade-exaggeration': 0.5, 'hillshade-illumination-direction': 315, 'hillshade-shadow-color': '#0f1d16', 'hillshade-highlight-color': 'rgba(255,246,225,0.55)', 'hillshade-accent-color': '#1c3326' } }); }
  const o = st.layers.find(l => l.id === 'ortho'); if (o) o.paint = Object.assign({}, o.paint, { 'raster-contrast': 0.12, 'raster-saturation': 0.08 });
  const kl = st.layers.findIndex(l => l.id === 'o-l'); if (kl >= 0) st.layers.splice(kl, 0, { id: 'o-lc', type: 'line', source: 'o-line', layout: { 'line-join': 'round' }, paint: { 'line-color': 'rgba(10,20,15,0.55)', 'line-width': ['+', ['get', 'w'], 3] } });
  } catch (e) {} return st; }; })();

/* noms des lieux-dits, sommets, cols, hameaux (BD TOPO de l'IGN), par cases de 0,05°, gardés 30 jours dans le téléphone */
V2.nomsCase = (i, j) => { V2._nc = V2._nc || {}; const k = i + '_' + j; if (V2._nc[k]) return V2._nc[k];
  return V2._nc[k] = (async () => { const cle = 'https://cdo.noms/v1/' + k + '.json'; let cache = null;
    try { cache = await caches.open('cdo-noms-v1'); const h = await cache.match(cle); if (h) { const j0 = await h.json(); if (Date.now() - (j0.t || 0) < 30 * 864e5) return j0.l; } } catch (e) {}
    const bb = [j * .05, i * .05, (j + 1) * .05, (i + 1) * .05].map(v => v.toFixed(2)).join(',') + ',urn:ogc:def:crs:OGC:1.3:CRS84';
    const un = async L => { const r = await fetch('https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:' + L + '&OUTPUTFORMAT=application/json&COUNT=500&SRSNAME=EPSG:4326&BBOX=' + bb); if (!r.ok) throw new Error('wfs'); return ((await r.json()).features || []); };
    const [ld, oro, hab] = await Promise.all(['lieu_dit_non_habite', 'detail_orographique', 'zone_d_habitation'].map(un));
    const pt = g => { if (!g) return null; if (g.type === 'Point') return g.coordinates; const ring = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : null; if (!ring || !ring.length) return null; let x = 0, y = 0; ring.forEach(c => { x += c[0]; y += c[1]; }); return [x / ring.length, y / ring.length]; };
    const l = []; const add = (f, t) => { const p = f.properties || {}, n = String(p.toponyme || '').trim(), c = pt(f.geometry); if (!n || !c) return; l.push({ n, t, i: Number(p.importance) || 6, c: [Math.round(c[0] * 1e5) / 1e5, Math.round(c[1] * 1e5) / 1e5] }); };
    oro.forEach(f => { const na = (f.properties || {}).nature || ''; add(f, /Sommet|Pic/.test(na) ? 'som' : /Col/.test(na) ? 'col' : 'rel'); });
    hab.forEach(f => add(f, 'hab')); ld.forEach(f => add(f, 'ld'));
    try { if (cache) await cache.put(cle, new Response(JSON.stringify({ t: Date.now(), l }), { headers: { 'content-type': 'application/json' } })); } catch (e) {}
    return l; })().catch(e => { delete V2._nc[k]; return []; }); };
V2.nomsVoir = m => { try { if (!m || !m.getContainer || typeof maplibregl === 'undefined') return; const N = m._cdoNoms || (m._cdoNoms = { mk: new Map(), t: 0, sig: '' });
  const z = m.getZoom(), plan = (() => { try { return m.getLayoutProperty('plan', 'visibility') === 'visible'; } catch (e) { return false; } })();
  const cacher = () => N.mk.forEach(o => { if (o.vu) { o.el.style.display = 'none'; o.vu = false; } });
  if (z < 10.5 || plan || m.getContainer().offsetWidth < 50) return cacher();
  const b = m.getBounds(), ce = m.getCenter(), rd = Math.min(0.15, 0.07 * Math.pow(2, 13 - z)), sud = Math.max(b.getSouth(), ce.lat - rd), nord = Math.min(b.getNorth(), ce.lat + rd), ouest = Math.max(b.getWest(), ce.lng - rd * 1.35), est = Math.min(b.getEast(), ce.lng + rd * 1.35); /* en vue penchée l'écran va jusqu'à l'horizon : on se limite aux alentours */
  const i0 = Math.floor(sud / .05), i1 = Math.floor(nord / .05), j0 = Math.floor(ouest / .05), j1 = Math.floor(est / .05);
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > 30) return cacher();
  const cs = []; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cs.push(V2.nomsCase(i, j));
  Promise.all(cs).then(ls => { const W = m.getContainer().offsetWidth, H = m.getContainer().offsetHeight, haut = H * (m.getPitch() > 45 ? 0.2 : 0.04);
    const lim = z < 11.5 ? 3 : z < 12.3 ? 4 : z < 13 ? 5 : z < 13.8 ? 6 : 9, ordre = { som: 0, col: 1, hab: 2, ld: 3, rel: 4 };
    const tous = [].concat(...ls).filter(o => o.i <= lim || (o.t === 'som' && o.i <= lim + 1)).sort((a, b) => (a.i - b.i) || (ordre[a.t] - ordre[b.t]));
    const pris = [], garde = new Set(); let n = 0;
    for (const o of tous) { if (n >= 70) break; const p = m.project(o.c); if (p.y < haut || p.y > H - 20) continue;
      const w = o.n.length * (o.t === 'ld' || o.t === 'rel' ? 6.4 : 7.2) + (o.t === 'som' ? 16 : 10), h = o.t === 'som' ? 30 : 18, r = [p.x - w / 2, p.y - h, p.x + w / 2, p.y + 4]; if (r[0] < 4 || r[2] > W - 4) continue;
      if (pris.some(q => r[0] < q[2] + 6 && r[2] + 6 > q[0] && r[1] < q[3] + 3 && r[3] + 3 > q[1])) continue; pris.push(r); n++;
      const id = o.t + o.c.join(','); garde.add(id); let e = N.mk.get(id);
      if (!e) { const el = document.createElement('div'); el.className = 'e3n e3n-' + o.t; el.innerHTML = '<b>' + V2.esc(o.n) + '</b>' + (o.t === 'som' ? '<small></small>' : ''); e = { el, o, vu: false, mk: new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '1' }) /* MapLibre les croyait cachés par la montagne tant que le relief du nouveau zoom n'était pas chargé : ils disparaissaient dès qu'on bougeait */.setLngLat(o.c).addTo(m) }; N.mk.set(id, e); }
      if (o.t === 'som' && !e.alt) { try { const t = m.terrain; const a = t && t.getElevationForLngLatZoom ? t.getElevationForLngLatZoom(maplibregl.LngLat.convert(o.c), Math.min(13, Math.floor(z))) / ((t.exaggeration || (m.getTerrain() || {}).exaggeration) || 1) : 0; if (a > 50) { e.alt = Math.round(a / 5) * 5; e.el.querySelector('small').textContent = e.alt.toLocaleString('fr-FR') + ' m'; } } catch (x) {} }
      if (!e.vu) { e.el.style.display = ''; e.vu = true; } }
    N.mk.forEach((e, id) => { if (!garde.has(id) && e.vu) { e.el.style.display = 'none'; e.vu = false; } });
    if (N.mk.size > 400) N.mk.forEach((e, id) => { if (!e.vu && N.mk.size > 300) { e.mk.remove(); N.mk.delete(id); } }); }); } catch (e) {} };
V2.nomsBrancher = m => { if (!m || m._cdoNomsOn) return; m._cdoNomsOn = 1; let t = 0, prochain = 0;
  const go = () => { t = 0; prochain = Date.now() + 220; V2.nomsVoir(m); };
  m.on('move', () => { if (!t) t = setTimeout(go, Math.max(0, prochain - Date.now())); });
  m.on('moveend', () => { clearTimeout(t); t = 0; V2.nomsVoir(m); }); m.on('idle', () => V2.nomsVoir(m)); V2.nomsVoir(m); };
(() => { const l0 = V2.e3layer; V2.e3layer = (...a) => { const r = l0(...a); try { V2.nomsVoir(V2.e3.m); } catch (e) {} return r; }; })();
setInterval(() => { try { [V2.e3 && V2.e3.m, V2.pv && V2.pv.m].forEach(m => { if (m && m.loaded && m.isStyleLoaded && m.isStyleLoaded()) V2.nomsBrancher(m); }); } catch (e) {} }, 1500);

/* ===== v489 : accueil plus court en haut — Mon Carnet d'Or et l'Assistant côte à côte, pour que « Ma journée » arrive plus vite (même style) ===== */
V2.accDuo = () => { try { const acc = document.getElementById('v-accueil'); if (!acc || acc.querySelector('.ac-duo')) return;
  const ia = acc.querySelector('button.ia-home'); if (!ia) return; const box = ia.parentElement;
  const cdo = [...box.children].find(e => e.tagName === 'BUTTON' && e !== ia && /Mon Carnet d.Or/.test(e.textContent || '')); if (!cdo) return;
  const d = document.createElement('div'); d.className = 'ac-duo'; box.insertBefore(d, cdo); d.appendChild(cdo); d.appendChild(ia); cdo.classList.add('ac-duo-cdo'); } catch (e) {} };
(() => { const arm = () => { const acc = document.getElementById('v-accueil'); if (!acc || acc._duoMo) return; acc._duoMo = 1; new MutationObserver(() => V2.accDuo()).observe(acc, { childList: true, subtree: true }); V2.accDuo(); }; arm(); setInterval(arm, 3000); })();

/* ===== v490 : l'assistant s'appelle « Flair IA » (il se présente sous ce nom) ===== */
(() => { const q0 = V2.iaCtxQuestion; V2.iaCtxQuestion = (...a) => 'Tu t’appelles « Flair IA », l’assistant de l’appli Carnet d’Or des chasseurs. Si on te demande ton nom, réponds Flair IA.\n\n' + q0(...a); })();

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
V2.bagueDeja = (br, code, src) => { const n = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(CEM|CEF|CEJ|CEI|CHI)/, '').replace(/^0+(?=\d)/, ''), v = n(br); return !v ? null : (s.kills || []).find(k => k && n(k.br) === v && String(k.code || '') === String(code || '') && String(k.src || 'A') === String(src || 'A') && k.date >= (s.season || '1900-01-01') && k.date <= (s.seasonEnd || '2999-12-31')) || null; };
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

/* ===== v517 : base fermée — les codes ne sont plus dans les fiches. La connexion par identifiant passe par le serveur, et le chef (ou chacun pour soi) lit les codes rangés à part, en mémoire seulement ===== */
V2._codes = {}; V2._codesT = 0;
V2.codesQui = () => { try { return ROOT_NAME + '|' + (V2.adminOn ? 'admin' : (isChiefAuthenticated() ? 'chef' : 'moi') + String(loggedHunterId || '')); } catch (e) { return ''; } };
V2.codesLire = async force => { try {
  if (!V2.fbUser() || navigator.onLine === false || (!V2.adminOn && !loggedHunterId)) return; const qui = V2.codesQui(); if (!force && V2._codesQui === qui && Date.now() - V2._codesT < 60000) return; V2._codesT = Date.now();
  const lire = p => db.ref('codes/' + ROOT_NAME + p).once('value').then(x => x.val(), () => undefined); let c;
  if (V2.adminOn || isChiefAuthenticated()) c = await lire(''); if (c === undefined && loggedHunterId) { const k = V2.encKey(loggedHunterId), v = await lire('/' + k); c = v === undefined ? undefined : { [k]: v }; }
  if (c === undefined || V2.codesQui() !== qui) return; const n = {}; Object.keys(c || {}).forEach(k => { const v = c[k]; if (v && (v.pin || v.password)) n[k] = String(v.pin || v.password); }); const change = JSON.stringify(n) !== JSON.stringify(V2._codes); V2._codes = n; V2._codesQui = qui;
  if (change) { const a = document.activeElement; if (!a || !/INPUT|TEXTAREA|SELECT/.test(a.tagName)) { try { renderAll(); } catch (e) {} } } } catch (e) {} };
V2.codesAbsents = () => V2._codesQui !== V2.codesQui();
(() => { const g0 = getHunterPin; getHunterPin = h => g0(h) || (h && h.id && !V2.codesAbsents() ? V2._codes[V2.encKey(h.id)] || '' : ''); })();
(() => { const out = logoutHunter; logoutHunter = function () { V2._codes = {}; V2._codesQui = ''; return out.apply(this, arguments); }; })();
setTimeout(V2.codesLire, 2500); setInterval(V2.codesLire, 5000);
(() => { const prev = handleLogin; handleLogin = function (e) {
  const id = String(($('login-id') && $('login-id').value) || '').trim(), pin = String(($('login-pin') && $('login-pin').value) || '').trim(), err = $('login-err');
  if (stripAccents(id) === 'admin') return prev.apply(this, arguments);
  if (!id || !pin) { if (e && e.preventDefault) e.preventDefault(); if (err) err.textContent = id ? 'Tape ton code PIN.' : 'Tape ton identifiant ou ton adresse mail.'; return; }
  if (/@/.test(id) || V2.denied || getHunterCandidatesForId(id).some(h => h.pin || h.password)) return prev.apply(this, arguments);
  const d0 = V2.denied; V2.denied = true; try { return prev.apply(this, arguments); } finally { V2.denied = d0; } }; })();

/* ===== v518 : « Chef de battue » ou « Chasseur » — l'espace ouvert est toujours celui du bouton allumé, et le téléphone retient le dernier choix ===== */
V2.roleVu = () => { const b = document.getElementById('role-btn-chief'); return b ? (b.classList.contains('active') ? 'chief' : 'hunter') : activeRoleMode; };
(() => { const prev = handleLogin; handleLogin = function () { if (forceWelcomeGate || !loggedHunterId) { activeRoleMode = V2.roleVu(); V2._choixRole = activeRoleMode; V2._tape = { login: String(($('login-id') && $('login-id').value) || '').trim(), pin: String(($('login-pin') && $('login-pin').value) || '').trim() }; } return prev.apply(this, arguments); }; })();
(() => { const prev = V2.teamEnter; V2.teamEnter = eq => { if (!eq) return prev(eq); const choix = forceWelcomeGate ? V2._choixRole : ''; if (choix === 'hunter' && eq.chef) eq = { ...eq, chef: false };
  if (choix) try { const k = 'acca_mosset_remembered_id_v1', old = JSON.parse(localStorage.getItem(k) || 'null') || {}, T = V2._tape || {}, meme = String(old.hunterId || '') === String(eq.id); localStorage.setItem(k, JSON.stringify({ ...old, hunterId: String(eq.id), login: T.login || (meme ? old.login : '') || '', fullName: ((eq.prenom || '') + ' ' + (eq.nomFam || '')).trim(), pin: T.pin || (meme ? old.pin : '') || '', roleMode: eq.chef ? 'chief' : 'hunter', autoEnter: true })); } catch (e) {}
  return prev(eq); }; })();
/* après une déconnexion, le bouton allumé et l'espace choisi restent d'accord (le dernier utilisé) */
(() => { const out = logoutHunter; logoutHunter = function () { const r = activeRoleMode, adm = V2.adminOn, v = out.apply(this, arguments); if (!adm) try { const i = $('login-id'), id = i ? i.value : ''; setLoginRole(r === 'chief' ? 'chief' : 'hunter'); if (i && id) i.value = id; } catch (e) {} return v; }; })();

/* ===== v519 : bilans à imprimer ou à partager en PDF (jour, semaine, mois, saison), avec le plan de chasse séparé par statut (ACCA, ONF, privé…). Fabriqués dans le téléphone, même hors réseau ===== */
V2.BIL = { p: 'semaine', d: '', src: '', sg: true, noms: true, an: '' };
V2.bilIso = d => toIsoLocal(d);
V2.bilJ = iso => new Date(iso + 'T12:00:00');
V2.bilSaisons = () => { const l = [{ id: '', nom: String(s.seasonLabel || 'en cours'), a: s.season || '1900-01-01', z: s.seasonEnd || '2999-12-31' }]; (s.seasonArchives || []).forEach(a => { if (a && a.seasonStart && Array.isArray(a.kills) && a.seasonLabel !== l[0].nom) l.push({ id: String(a.id || a.seasonLabel), nom: String(a.seasonLabel || ''), a: a.seasonStart, z: a.seasonEnd || '2999-12-31', arch: a }); }); return l; };
/* du … au …, et le titre lisible */
V2.bilBornes = () => { const B = V2.BIL, S = V2.bilSaisons(), sa = S.find(x => x.id === B.an) || S[0], d = V2.bilJ(B.d || D), f = (x, o) => x.toLocaleDateString('fr-FR', o), long = { day: 'numeric', month: 'long', year: 'numeric' }; let a, z, titre;
  if (B.p === 'jour') { a = z = V2.bilIso(d); titre = f(d, { weekday: 'long', ...long }); titre = titre.charAt(0).toUpperCase() + titre.slice(1); }
  else if (B.p === 'semaine') { const l = new Date(d); l.setDate(l.getDate() - (l.getDay() + 6) % 7); const m = new Date(l); m.setDate(m.getDate() + 6); a = V2.bilIso(l); z = V2.bilIso(m); titre = 'Semaine du ' + f(l, l.getFullYear() === m.getFullYear() ? (l.getMonth() === m.getMonth() ? { day: 'numeric' } : { day: 'numeric', month: 'long' }) : long) + ' au ' + f(m, long); }
  else if (B.p === 'mois') { const l = new Date(d.getFullYear(), d.getMonth(), 1, 12), m = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12); a = V2.bilIso(l); z = V2.bilIso(m); titre = f(l, { month: 'long', year: 'numeric' }); titre = titre.charAt(0).toUpperCase() + titre.slice(1); }
  else { a = sa.a; z = sa.z; titre = 'Saison ' + sa.nom; }
  return { a, z, titre, sa }; };
V2.bilEsp = (t, code) => { const x = (t && (t.l || t.n)) || ''; const n = { CEM: 'Cerf', CEF: 'Biche', CEJ: 'Daguet, faon', CEI: 'Cerf indifférencié', CHI: 'Chevreuil', MOI: 'Mouflon', ISI: 'Isard', DAI: 'Daim' }[String(code || '').toUpperCase()]; return String(x || n || code || 'Autre'); };
/* tous les chiffres du bilan ; « aujourd'hui » limite le cumul de saison à la fin de la période choisie */
V2.bilCalc = () => { const B = V2.BIL, P = V2.bilBornes(), arch = B.p === 'saison' ? P.sa.arch : (V2.bilSaisons().find(x => x.arch && P.a >= x.a && P.a <= x.z) || {}).arch, sa = arch ? { a: arch.seasonStart, z: arch.seasonEnd || '2999-12-31', nom: arch.seasonLabel } : { a: s.season || '1900-01-01', z: s.seasonEnd || '2999-12-31', nom: s.seasonLabel || '' };
  const vus = new Set(), tous = (arch ? arch.kills : s.kills || []).filter(k => k && k.date && !vus.has(String(k.id)) && vus.add(String(k.id))), tri = (x, y) => (x.date + (x.session || '1')).localeCompare(y.date + (y.session || '1')) || String(x.id).localeCompare(String(y.id)), sgl = k => stripAccents(k.sp || '').toLowerCase().includes('sanglier');
  const per = tous.filter(k => k.date >= P.a && k.date <= P.z).sort(tri), cum = tous.filter(k => k.date >= sa.a && k.date <= sa.z && k.date <= P.z), tags = (arch ? arch.tags : s.tags || []).filter(t => t && t.c);
  const srcs = gSources().filter(x => !B.src || x.id === B.src).map(x => { const use = l => l.filter(k => !sgl(k) && gKillSrc(k) === x.id), kp = use(per), kc = use(cum), l = [];
    tags.forEach(t => { const att = gAttr(t, x.id), n = q => q.filter(k => String(k.code || '') === String(t.c)).length, p = n(kp), c = n(kc); if (att || p || c) l.push({ nom: V2.bilEsp(t, t.c), code: t.c, att, p, c }); });
    const codes = new Set(tags.map(t => String(t.c))), hors = q => q.filter(k => !codes.has(String(k.code || ''))), au = new Map(); hors(kc).forEach(k => { const n = String(k.sp || 'Autre'); if (!au.has(n)) au.set(n, { nom: n, code: '', att: null, p: 0, c: 0 }); au.get(n).c++; }); hors(kp).forEach(k => { const o = au.get(String(k.sp || 'Autre')); if (o) o.p++; }); au.forEach(o => l.push(o));
    return { ...x, l, att: l.reduce((n, o) => n + (o.att || 0), 0), p: kp.length, c: kc.length }; }).filter(x => x.l.length || B.src);
  const avecSg = B.sg, sg = per.filter(sgl), nS = cum.filter(sgl).length, hs = arch ? Math.max(0, (Number(arch.boarTotal) || 0) - nS) : Math.max(0, Number(s.boarReport) || 0), sgS = nS + hs; /* hs : comptés à la main, sans date */
  const det = per.filter(k => sgl(k) ? avecSg : !B.src || gKillSrc(k) === B.src);
  let bat = []; if (!arch) { try { bat = getSeasonBattuesList().filter(b => b.date >= P.a && b.date <= P.z).map(b => ({ date: b.date, ses: b.session, zone: b.zoneLabel, n: b.participants.length, k: b.kills.length })); } catch (e) {} }
  else Object.keys(arch.battues || {}).filter(d => d >= P.a && d <= P.z).forEach(d => { const S = (arch.battues[d] && arch.battues[d].sessions) || {}; ['1', '2'].forEach(n => { const o = S[n]; if (!o) return; const k = per.filter(x => x.date === d && String(x.session || '1') === n).length, ids = new Set([...Object.values(o.as || {}).filter(Boolean).map(String), ...(o.trackers || []).map(t => String((t && t.hunterId) || '')).filter(Boolean)]); if (!ids.size && !k && !o.zoneId) return; const z = (s.zones || []).find(x => String(x.id) === String(o.zoneId)); bat.push({ date: d, ses: n, zone: z ? z.nom : o.secteur || 'Zone non précisée', n: ids.size, k }); }); });
  bat.sort((x, y) => (x.date + x.ses).localeCompare(y.date + y.ses)); return { P, sa, srcs, sg, sgS, hs, det, bat, sgl, avecSg, plan: srcs.reduce((n, x) => n + x.p, 0), jours: new Set(bat.map(b => b.date)).size }; };
V2.bilPages = () => { const C = V2.bilCalc(), B = V2.BIL, W = 1240, H = 1754, M = 76, Z = 1.35, pages = []; let g, y; const V = '#153b2e', O = '#9a470e';
  const F = (z, w) => { g.font = w + ' ' + z + 'px "Plus Jakarta Sans","DM Sans",system-ui,sans-serif'; };
  const T = (t, x, yy, o = {}) => { F(o.s || 25, o.w || 500); g.fillStyle = o.c || '#13251e'; g.textAlign = o.a || 'left'; let v = String(t == null ? '' : t); if (o.m && g.measureText(v).width > o.m) { while (v.length > 1 && g.measureText(v + '…').width > o.m) v = v.slice(0, -1); v = v.trimEnd() + '…'; } g.fillText(v, x, yy); return g.measureText(v).width; };
  const box = (x, yy, w, h, r, c) => { g.fillStyle = c; g.beginPath(); if (g.roundRect && r) g.roundRect(x, yy, w, h, Math.min(r, w / 2, h / 2)); else g.rect(x, yy, w, h); g.fill(); };
  const page = () => { const c = document.createElement('canvas'); c.width = Math.round(W * Z); c.height = Math.round(H * Z); g = c.getContext('2d'); g.scale(Z, Z); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); pages.push(c); y = 100; if (pages.length > 1) { T(C.P.titre, M, 62, { s: 21, w: 700, c: '#64748b' }); box(M, 76, W - 2 * M, 2, 0, '#E3DCC8'); y = 124; } }, need = h => { if (y + h > H - 120) { page(); return true; } return false; };
  const titre = (t, c, sous, h) => { need((h || 150)); y += 30; box(M, y - 26, 10, 34, 5, c || V); const w = T(t, M + 26, y, { s: 31, w: 800, c: c || V }); if (sous) T(sous, M + 26 + w + 16, y, { s: 22, w: 600, c: '#64748b', m: W - 2 * M - w - 50 }); y += 26; };
  const eq = String(s.name || accaDefaut()).trim(), un = B.src ? gSrcName(B.src) : '';
  page(); box(0, 0, W, 232, 0, V); box(0, 232, W, 8, 0, '#D9C9A0'); let tx = M; const logo = document.querySelector('img[alt="Logo Carnet d’Or"]'); try { if (logo && logo.complete && logo.naturalWidth) { g.save(); g.beginPath(); g.arc(M + 74, 116, 74, 0, 7); g.clip(); g.drawImage(logo, M, 42, 148, 148); g.restore(); tx = M + 182; } } catch (e) {}
  T(eq, tx, 92, { s: 44, w: 800, c: '#F6D58E', m: W - tx - M }); T('Bilan de chasse' + (un ? ' · ' + un : ''), tx, 138, { s: 28, w: 700, c: '#fff', m: W - tx - M }); T(C.P.titre + (B.p === 'saison' ? '' : ' · Saison ' + (C.sa.nom || '')), tx, 182, { s: 25, w: 600, c: '#BFD8CC', m: W - tx - M }); y = 284;
  const plus = B.p === 'saison' && C.avecSg ? C.hs : 0, cases = [[C.det.length + plus, C.det.length + plus > 1 ? 'Prélèvements' : 'Prélèvement'], [C.plan, 'Plan de chasse']]; if (C.avecSg) cases.push([C.sg.length + plus, C.sg.length + plus > 1 ? 'Sangliers' : 'Sanglier']); if (!B.src) cases.push([C.bat.length, C.bat.length > 1 ? 'Battues' : 'Battue']);
  cases.forEach(([n, l], i) => { const w = (W - 2 * M - 20 * (cases.length - 1)) / cases.length, x = M + i * (w + 20); box(x, y, w, 132, 20, i ? '#F6F2E8' : '#FBF3DF'); T(n, x + w / 2, y + 76, { s: 56, w: 800, a: 'center', c: V }); T(l, x + w / 2, y + 112, { s: 22, w: 700, a: 'center', c: '#4B5B54' }); }); y += 160;
  /* plan de chasse : un tableau par statut */
  const col = [W - M - 560, W - M - 400, W - M - 225, W - M - 60], tete = (c, bg) => { box(M, y, W - 2 * M, 48, 12, bg); [['Espèce', M + 18, 'left'], ['Attribué', col[0], 'center'], [B.p === 'saison' ? '' : 'Période', col[1], 'center'], ['Saison', col[2], 'center'], ['Reste', col[3], 'center']].forEach(([t, x, a]) => T(t, x, y + 32, { s: 21, w: 800, c, a })); y += 48; };
  const ligne = (a, c, fort) => { if (need(52)) tete(c.ct, c.ch); if (fort) box(M, y + 4, W - 2 * M, 46, 10, '#F6F2E8'); const w = fort ? 800 : 600; T(a[0], M + 18, y + 36, { s: 25, w: fort ? 800 : 700, m: 420 }); if (a[5]) T(a[5], M + 18 + Math.min(420, g.measureText(a[0]).width) + 12, y + 36, { s: 20, w: 600, c: '#64748b' }); a.slice(1, 5).forEach((v, i) => T(v == null ? '–' : v, col[i], y + 36, { s: 25, w: i === 1 && v ? 800 : w, a: 'center', c: i === 1 ? (v ? O : '#9aa59f') : i === 3 && v < 0 ? '#b91c1c' : v == null ? '#9aa59f' : '#13251e' })); y += 52; if (!fort) box(M, y - 1, W - 2 * M, 1.5, 0, '#EFE9DA'); };
  const pal = id => { const p = gSrcPal(id); return { fg: p.fg, ch: p.ch, ct: p.ct }; };
  /* sangliers : toujours là, à part des plans de chasse */
  if (C.avecSg) { const c = { fg: '#7c4a1e', ch: '#F3E4D0', ct: '#6b3f18' }, kg = C.sg.map(k => Number(String(k.w || '').replace(',', '.'))).filter(n => n > 0 && n < 400), sai = B.p === 'saison'; titre('Sangliers', c.fg, 'hors plan de chasse', 190); y += 4; box(M, y, W - 2 * M, 48, 12, c.ch); [['Espèce', M + 18, 'left'], [sai ? '' : 'Période', col[1], 'center'], ['Saison', col[2], 'center'], ['Poids moyen', col[3] - 26, 'center']].forEach(([t, x, a]) => T(t, x, y + 32, { s: 21, w: 800, c: c.ct, a })); y += 48;
    T('Sanglier', M + 18, y + 36, { s: 25, w: 700 }); if (!sai) T(C.sg.length, col[1], y + 36, { s: 25, w: 800, a: 'center', c: C.sg.length ? O : '#9aa59f' }); T(C.sgS, col[2], y + 36, { s: 25, w: 800, a: 'center' }); T(kg.length ? Math.round(kg.reduce((a, b) => a + b, 0) / kg.length) + ' kg' : '–', col[3] - 26, y + 36, { s: 24, w: 600, a: 'center', c: kg.length ? '#13251e' : '#9aa59f' }); y += 52; if (C.hs) { T('Dont ' + C.hs + ' noté' + (C.hs > 1 ? 's' : '') + ' à la main sur la saison, sans date ni détail', M + 18, y + 22, { s: 19, w: 600, c: '#64748b' }); y += 44; } y += 10; }
  if (C.srcs.length) { C.srcs.forEach(x => { const c = pal(x.id); titre('Plan de chasse ' + x.nom, c.fg, x.sous || '', 240); y += 4; if (!x.l.length) { T('Aucune bague attribuée ni prélèvement.', M + 26, y + 32, { s: 23, c: '#64748b' }); y += 52; return; } tete(c.ct, c.ch); x.l.forEach((o, i) => { if (i === x.l.length - 1 && need(200)) tete(c.ct, c.ch); /* le total reste avec la dernière ligne */ ligne([o.nom, o.att, B.p === 'saison' ? '' : o.p, o.c, o.att == null ? null : o.att - o.c, o.code && o.nom !== o.code ? o.code : ''], c); }); ligne(['Total ' + x.nom, x.att, B.p === 'saison' ? '' : x.p, x.c, x.att - x.l.reduce((n, o) => n + (o.att == null ? 0 : o.c), 0)], c, true);
      if (x.att) { need(44); const f = Math.min(1, x.c / x.att); box(M, y + 14, W - 2 * M - 110, 14, 7, '#EDE9DD'); if (f > 0) box(M, y + 14, Math.max(14, (W - 2 * M - 110) * f), 14, 7, c.fg); T(Math.round(x.c / x.att * 100) + ' %', W - M, y + 30, { s: 23, w: 800, a: 'right', c: c.fg }); y += 44; } y += 14; }); }
  else if (!B.src) { titre('Plan de chasse'); T('Aucune bague attribuée pour l’instant.', M + 26, y + 32, { s: 23, c: '#64748b' }); y += 60; }
  /* détail des prélèvements */
  const dj = iso => V2.bilJ(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' });
  [['Détail du plan de chasse', C.det.filter(k => !C.sgl(k)), V], ['Détail des sangliers', C.det.filter(C.sgl), '#7c4a1e']].forEach(([nomL, L, cL]) => { if (!L.length) return; const cx = B.noms ? [M + 18, M + 196, M + 470, M + 620, M + 770, M + 860] : [M + 18, M + 196, M + 530, M + 720, M + 920]; const th = () => { box(M, y, W - 2 * M, 46, 12, '#EFE8D6'); (B.noms ? ['Date', 'Espèce', 'Plan', 'Bague', 'Poids', 'Tireur'] : ['Date', 'Espèce', 'Plan', 'Bague', 'Poids']).forEach((t, i) => T(t, cx[i], y + 31, { s: 21, w: 800, c: V })); y += 46; };
    titre(nomL, cL, L.length + (L.length > 1 ? ' animaux' : ' animal'), 190); y += 4; th(); let att = 0; L.forEach((k, i) => { if (need(50)) th(); if (i % 2) box(M, y, W - 2 * M, 50, 0, '#FAF7F0'); const b = C.sgl(k), sr = b ? null : gKillSrc(k), p = sr ? pal(sr) : null, h = (s.hunters || []).find(x => String(x.id) === String(k.hunterId)); if (!k.validated) att++;
      T(dj(k.date), cx[0], y + 34, { s: 22, w: 700, m: cx[1] - cx[0] - 10 }); T(String(k.sp || 'Autre') + (k.validated ? '' : ' *'), cx[1], y + 34, { s: 24, w: 800, m: cx[2] - cx[1] - 14 }); if (sr) { F(20, 800); const n = gSrcName(sr) || 'Plan', w = Math.min(cx[3] - cx[2] - 14, g.measureText(n).width + 24); box(cx[2] - 4, y + 9, w, 33, 16, p.ch); T(n, cx[2] + 8, y + 33, { s: 20, w: 800, c: p.ct, m: w - 22 }); } else T('–', cx[2] + 8, y + 34, { s: 22, c: '#9aa59f' });
      T(k.br || '–', cx[3], y + 34, { s: 22, w: 700, m: cx[4] - cx[3] - 12, c: k.br ? '#13251e' : '#9aa59f' }); T(k.w ? k.w + ' kg' : '–', cx[4], y + 34, { s: 22, w: 600, m: 86, c: k.w ? '#13251e' : '#9aa59f' }); if (B.noms) T(k.tireur || (h ? hn(h) : '') || '–', cx[5], y + 34, { s: 22, w: 600, m: W - M - cx[5] - 10 }); y += 50; });
    if (att) { need(36); T('* déclaré par le chasseur, pas encore validé par le chef de battue', M + 18, y + 26, { s: 19, w: 600, c: '#64748b' }); y += 54; } else y += 16; });
  if (C.bat.length && !B.src) { const cx = [M + 18, M + 196, M + 400, W - M - 250, W - M - 80], th = () => { box(M, y, W - 2 * M, 46, 12, '#EFE8D6'); ['Date', 'Séance', 'Zone'].forEach((t, i) => T(t, cx[i], y + 31, { s: 21, w: 800, c: V })); T('Chasseurs', cx[3], y + 31, { s: 21, w: 800, a: 'center', c: V }); T('Prises', cx[4], y + 31, { s: 21, w: 800, a: 'center', c: V }); y += 46; };
    titre('Battues', V, C.jours + (C.jours > 1 ? ' jours de chasse' : ' jour de chasse'), 190); y += 4; th(); C.bat.forEach((b, i) => { if (need(48)) th(); if (i % 2) box(M, y, W - 2 * M, 48, 0, '#FAF7F0'); T(dj(b.date), cx[0], y + 33, { s: 22, w: 700, m: 170 }); T(b.ses === '2' ? 'Après-midi' : 'Matin', cx[1], y + 33, { s: 22, w: 600 }); T(b.zone, cx[2], y + 33, { s: 23, w: 700, m: cx[3] - cx[2] - 90 }); T(b.n || '–', cx[3], y + 33, { s: 23, w: 700, a: 'center' }); T(b.k, cx[4], y + 33, { s: 23, w: 800, a: 'center', c: b.k ? O : '#9aa59f' }); y += 48; }); }
  if (!C.det.length && !C.bat.length) { need(70); y += 20; T('Aucune battue ni prélèvement noté sur cette période.', M + 26, y + 26, { s: 25, w: 700, c: '#4B5B54' }); y += 50; }
  need(200); y += 56; T('Fait à ' + String(s.commune || communeDefaut() || '').split(' (')[0] + ', le ' + new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }), M, y, { s: 23, w: 600 }); T('Le chef de battue', W - M - 330, y, { s: 23, w: 700 }); g.strokeStyle = '#D9C9A0'; g.lineWidth = 2; g.strokeRect(W - M - 330, y + 14, 330, 96); y += 120;
  pages.forEach((c, i) => { g = c.getContext('2d'); T('Carnet d’Or · Ne remplace pas les déclarations obligatoires.', M, H - 48, { s: 19, c: '#64748b' }); T((i + 1) + ' / ' + pages.length, W - M, H - 48, { s: 19, w: 700, a: 'right', c: '#64748b' }); }); return pages; };
V2.bilNom = () => { const B = V2.BIL, P = V2.bilBornes(); return stripAccents(['bilan', B.src ? gSrcName(B.src) : '', B.p === 'jour' ? P.a : P.titre].filter(Boolean).join('-')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '.pdf'; };
V2.bilPolice = async () => { try { await Promise.race([Promise.all(['500', '600', '700', '800'].map(w => document.fonts.load(w + ' 24px "Plus Jakarta Sans"'))), new Promise(o => setTimeout(o, 1500))]); } catch (e) {} };
V2.bilPdf = async b => { try { if (b) { b.disabled = true; b.textContent = '⏳ Préparation…'; } await V2.bilPolice(); const f = V2.apPdfFile(V2.bilPages(), V2.bilNom()); await V2.apShare(f); } catch (e) { V2.toast('Le PDF n’a pas pu être créé : réessaie'); } finally { V2.bilDessine(); } };
/* impression : seules les pages du bilan sortent de l'imprimante */
V2.bilImprime = async () => { await V2.bilPolice(); const o = document.getElementById('bil-print'); if (o) o.remove(); const d = document.createElement('div'); d.id = 'bil-print'; const im = V2.bilPages().map(c => { const i = new Image(); i.src = c.toDataURL('image/jpeg', .92); d.appendChild(i); return i; }); document.body.appendChild(d); document.documentElement.classList.add('bil-p'); await Promise.all(im.map(i => i.decode ? i.decode().catch(() => {}) : 0)); const fin = () => { d.remove(); document.documentElement.classList.remove('bil-p'); window.removeEventListener('afterprint', fin); }; window.addEventListener('afterprint', fin); setTimeout(fin, 120000); try { window.print(); } catch (e) { fin(); V2.toast('Imprime depuis le PDF : « PDF », puis « Imprimer »'); } };
V2.bilVa = n => { const B = V2.BIL; if (B.p === 'saison') { const l = V2.bilSaisons(), i = l.findIndex(x => x.id === B.an), j = Math.max(0, Math.min(l.length - 1, (i < 0 ? 0 : i) - n)); B.an = l[j].id; } else { const d = V2.bilJ(B.d || D); if (B.p === 'mois') { d.setDate(1); d.setMonth(d.getMonth() + n); } else d.setDate(d.getDate() + n * (B.p === 'semaine' ? 7 : 1)); B.d = V2.bilIso(d); } V2.bilDessine(); };
V2.bilMet = (k, v) => { V2.BIL[k] = v; V2.bilDessine(); };
V2.bilOuvrir = p => { const B = V2.BIL; if (p) B.p = p; B.d = D; if (B.src && !gSrc(B.src)) { B.src = ''; B.sg = true; } const mc = $('mc'); if (!mc) return; mc.className = 'bg-white w-full max-w-md overflow-y-auto p-4 space-y-3 rounded-3xl shadow-2xl'; mc.style.maxHeight = '90dvh'; mc.innerHTML = '<div id="bil" class="space-y-3"></div>'; $('modal').classList.remove('hidden'); let pret = false; try { pret = ['500', '600', '700', '800'].every(w => document.fonts.check(w + ' 24px "Plus Jakarta Sans"')); } catch (e) {} $('bil').innerHTML = '<div class="text-xs text-slate-600 py-6 text-center">Préparation du bilan…</div>'; requestAnimationFrame(() => setTimeout(() => { V2.bilDessine(); if (!pret) V2.bilPolice().then(V2.bilDessine); }, 0)); /* v533 : la fenêtre s'ouvre tout de suite, et le bilan n'est dessiné qu'une fois */ };
V2.bilDessine = () => { const el = document.getElementById('bil'); if (!el) return; const B = V2.BIL, e = V2.esc, P = V2.bilBornes(), L = gSources(), der = B.p === 'saison' ? V2.bilSaisons().findIndex(x => x.id === B.an) <= 0 : P.z >= V2.bilIso(new Date()), prem = B.p === 'saison' && V2.bilSaisons().findIndex(x => x.id === B.an) >= V2.bilSaisons().length - 1;
  const seg = (k, v, t) => `<button type="button" class="bil-b${B[k] === v ? ' on' : ''}" aria-pressed="${B[k] === v}" onclick="V2.bilMet('${k}','${e(v)}')">${e(t)}</button>`;
  el.innerHTML = `<div class="flex items-start justify-between gap-2"><div><h3 class="font-display font-extrabold text-lg text-[#13251e]">Bilan à imprimer</h3><div class="text-xs font-bold text-[#235946]">Prélèvements et plan de chasse, en PDF</div></div><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="closeModal()">Fermer</button></div>
    <div class="bil-s">${seg('p', 'jour', 'Jour')}${seg('p', 'semaine', 'Semaine')}${seg('p', 'mois', 'Mois')}${seg('p', 'saison', 'Saison')}</div>
    <div class="bil-n"><button type="button" aria-label="Période précédente" onclick="V2.bilVa(-1)" ${prem ? 'disabled' : ''}>‹</button><b>${e(P.titre)}</b><button type="button" aria-label="Période suivante" onclick="V2.bilVa(1)" ${der ? 'disabled' : ''}>›</button></div>
    ${L.length > 1 ? `<div><div class="text-xs font-extrabold text-[#13251e] mb-1">Plan de chasse</div><div class="bil-s w">${seg('src', '', 'Tous')}${L.map(x => seg('src', x.id, x.nom)).join('')}</div></div>` : ''}
    <div class="bil-o"><label><input type="checkbox" ${B.sg ? 'checked' : ''} onchange="V2.bilMet('sg',this.checked)"> Sangliers</label><label><input type="checkbox" ${B.noms ? 'checked' : ''} onchange="V2.bilMet('noms',this.checked)"> Nom des tireurs</label></div>
    <div id="bil-ap" class="bil-ap"></div>
    <div class="bil-f"><button type="button" class="btn btn-accent py-3 text-sm" onclick="V2.bilPdf(this)">📄 PDF</button><button type="button" class="btn py-3 text-sm" onclick="V2.bilImprime()">🖨 Imprimer</button></div>
    <div class="text-[11px] text-slate-600 leading-snug">« PDF » ouvre le partage du téléphone : enregistre-le, envoie-le par mail ou par message.</div>
    <button type="button" class="w-full text-xs font-extrabold text-[#153b2e] underline py-2" onclick="openCarnetPrintExportModal()">Fiche détaillée d’une battue (postes, émargements)</button>`;
  try { const pg = V2.bilPages(), ap = document.getElementById('bil-ap'); pg[0].setAttribute('role', 'img'); pg[0].setAttribute('aria-label', 'Aperçu du bilan'); ap.appendChild(pg[0]); if (pg.length > 1) ap.insertAdjacentHTML('beforeend', '<span>' + pg.length + ' pages</span>'); } catch (x) { const ap = document.getElementById('bil-ap'); if (ap) ap.textContent = 'Aperçu indisponible.'; } };
/* dans les Réglages du chef, groupe « Mon équipe & saison » */
V2.RG[0][3] = /^(Mon équipe|Ce que Flair IA|Bilans à imprimer|Association & Saison|Consigne de sécurité)/;
V2.bilCarte = () => { try { if (ChiefConsole.getTab() !== 'regl') return; const el = document.getElementById('v-chef'); if (!el || el.querySelector('#bil-c')) return; const d = [...el.querySelectorAll('details')].find(x => /Association & Saison/.test((x.querySelector('summary') || {}).textContent || '')); if (!d) return; d.insertAdjacentHTML('beforebegin', '<div class="sheet space-y-2" id="bil-c"><div class="font-display font-extrabold text-sm text-[#13251e]">Bilans à imprimer (PDF)</div><div class="text-xs text-slate-600 leading-snug">Prélèvements et plan de chasse par jour, semaine, mois ou saison, pour toute l’équipe ou un seul plan de chasse.</div><button type="button" class="btn btn-accent w-full text-sm py-2.5" onclick="V2.bilOuvrir()">📄 Faire un bilan</button></div>'); } catch (e) {} };
(() => { const arm = () => { const el = document.getElementById('v-chef'); if (!el || el._bilMo) return; el._bilMo = 1; new MutationObserver(V2.bilCarte).observe(el, { childList: true, subtree: true }); V2.bilCarte(); }; arm(); setInterval(arm, 3000); })();

/* ===== v519 : la base refuse ce téléphone et personne n'y est connecté : la copie de l'équipe (noms, téléphones, tirs) gardée du temps où la base était ouverte est effacée. Mon Carnet d'Or, les réglages et l'identifiant mémorisé restent */
V2.oubli = async () => { if (loggedHunterId || V2.adminOn || V2.mes() || !((s.hunters || []).length || (s.kills || []).length)) return false;
  try { if (sessionStorage.getItem('acca_oubli_fait') === '1') return false; if (JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]').length) return false; } catch (e) {}
  const vider = (nom, st) => new Promise(ok => { try { const r = indexedDB.open(nom, 1); r.onupgradeneeded = () => { try { r.result.createObjectStore(st); } catch (e) {} }; r.onsuccess = () => { try { const t = r.result.transaction(st, 'readwrite'); t.objectStore(st).clear(); t.oncomplete = () => { r.result.close(); ok(); }; t.onerror = t.onabort = () => ok(); } catch (e) { ok(); } }; r.onerror = r.onblocked = () => ok(); setTimeout(ok, 3000); } catch (e) { ok(); } });
  await vider('acca_sync_base', 'b'); await vider('acca_sauvegardes', 's'); try { localStorage.setItem('acca_oubli_v1', '1'); sessionStorage.setItem('acca_oubli_fait', '1'); } catch (e) { return false; } location.reload(); return true; };
