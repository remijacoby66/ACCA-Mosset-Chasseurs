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
setTimeout(() => { try { const x = JSON.parse(sessionStorage.getItem('acca_cs_tmp') || 'null'); sessionStorage.removeItem('acca_cs_tmp'); if (!x || Date.now() - x.t > 120000) return; const m = V2.mes(); if (!m || m.uid !== x.u || (V2.csDkGet && V2.csDkGet(x.u))) return; V2.CS.codes[x.u] = x.c; V2.csCle(x.u); } catch (e) {} }, 3500);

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
