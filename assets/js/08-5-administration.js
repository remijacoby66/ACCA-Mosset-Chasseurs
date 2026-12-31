// ===== v265 : accès admin (identifiant « admin »). Le code est vérifié par le serveur, il n'est écrit nulle part ici. =====
V2.adminKey = 'acca_admin_sess'; V2.adminFlag = 'acca_admin_device';
V2.adminSess = () => { try { const x = sessionStorage.getItem(V2.adminKey) || ''; return Number(x.split('.')[0]) > Date.now() ? x : ''; } catch (e) { return ''; } };
V2.adminCall = async (p, o) => { const r = await fetch(V2.WORKER_URL + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); let j = {}; try { j = await r.json(); } catch (e) {} return { ...j, status: r.status }; };
V2.adminLogin = async (code, say) => {
  if (!code) return say('Saisissez votre code admin.');
  say('⏳ Vérification…');
  let x; try { x = await V2.adminCall('/login', { login: 'admin', code }); } catch (e) { return say('Pas de réseau pour l’instant : vérifie ta connexion et réessaie.'); }
  const fb = x.ok && x.token && V2.fbAuth ? await V2.fbAuth(x.token) || await V2.fbAuth(x.token) : true;
  if (x.status === 401 || x.status === 503) return say('Accès admin pas encore installé sur le serveur Cloudflare.');
  if (!x.ok || !x.admin || !x.s) return say(x.status === 429 ? 'Trop d’essais : attendez 15 minutes.' : 'Code admin incorrect.');
  try { sessionStorage.setItem(V2.adminKey, x.s); if (!sessionStorage.getItem('acca_admin_from')) { sessionStorage.setItem('acca_admin_from', ACTIVE_INSEE); sessionStorage.setItem('acca_admin_from_e', ACTIVE_TEAM || ''); } localStorage.setItem(V2.adminFlag, '1'); } catch (e) {}
  if (!fb) return say('Connexion trop faible : réessaie dans un instant.');
  if (V2.denied) return location.reload(); // la base de cette équipe était fermée : on repart avec le droit d'admin
  say(''); if ($('login-pin')) $('login-pin').value = ''; V2.adminStart(); V2.adminOpen();
};
V2.adminStart = () => {
  V2.adminOn = true; loggedHunterId = '__admin__'; loggedHunterLogin = ''; loggedHunterName = ''; activeRoleMode = 'chief'; forceWelcomeGate = false;
  updateLoginVisibility(); renderAll(); go('chef'); V2.adminPill();
};
V2.adminPill = () => {
  if (document.getElementById('admin-pill')) return;
  const b = document.createElement('button'); b.id = 'admin-pill'; b.type = 'button'; b.onclick = () => V2.adminOpen();
  b.style.cssText = 'position:fixed;right:10px;bottom:170px;z-index:2390;background:#13251e;color:#F6D58E;border:2px solid #D9C9A0;border-radius:99px;padding:9px 14px;font:800 12px "Plus Jakarta Sans",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)';
  b.textContent = '🛡️ Admin · ' + getHeaderCommuneName(); document.body.appendChild(b);
};
V2.adminGo = insee => { // ouvre une commune comme chef, sans y créer de compte
  if (!COMMUNES_66.some(c => c[0] === insee)) return;
  if (insee === ACTIVE_INSEE) { closeModal(); go('chef'); return; }
  try { persistLocalStateNow(); } catch (e) {}
  try { localStorage.setItem(ACTIVE_COMMUNE_KEY, insee); } catch (e) {} location.reload();
};
V2.adminQuit = async () => {
  try { const f = sessionStorage.getItem('acca_admin_from'), e = sessionStorage.getItem('acca_admin_from_e'); [V2.adminKey, 'acca_admin_from', 'acca_admin_from_e'].forEach(k => sessionStorage.removeItem(k));
    if (f) { localStorage.setItem(ACTIVE_COMMUNE_KEY, f); if (e !== null) { const m = JSON.parse(localStorage.getItem(ACTIVE_TEAM_KEY) || '{}') || {}; if (e) m[f] = e; else delete m[f]; localStorage.setItem(ACTIVE_TEAM_KEY, JSON.stringify(m)); } } } catch (e) {}
  try { if (firebase.auth) await Promise.race([firebase.auth().signOut(), new Promise(ok => setTimeout(ok, 1500))]); } catch (e) {} // 581 : le compte personnel reprend sa place au redémarrage
  location.reload();
};
// 581 : le téléphone a perdu le droit d'administrateur : on redemande le code, en disant pourquoi
V2.adminRecode = () => { V2.adminOn = false; V2.adminOpen(); const e = $('adm-err'); if (e) e.textContent = 'Retape ton code admin pour ouvrir cette équipe.'; };
// 581 : l'administrateur n'a pas de fiche de chasseur dans l'équipe : « Mon compte » le dit et ramène au bon endroit
V2.adminCompte = () => (V2.cptSeg ? V2.cptSeg(false) : '') + `<div class="sheet"><b class="text-sm">Tu es administrateur dans cette équipe</b><div class="text-xs mt-1">Tu peux tout voir et tout remplir comme son chef de battue, sauf le chat, qui reste entre eux.</div><button type="button" class="btn w-full py-2.5 mt-3" onclick="go('chef')">Ouvrir l’espace du chef</button><button type="button" class="btn w-full py-2.5 mt-2" onclick="V2.reglOuvrir()">Réglages de l’équipe</button><button type="button" class="btn btn-soft w-full text-xs py-2.5 mt-2" onclick="V2.adminOpen()">Voir toutes les équipes</button><button type="button" class="btn btn-soft w-full text-xs py-2.5 mt-2" onclick="V2.adminQuit()">Revenir à mon compte</button></div>`;
// v324 : V2.adminInsee défini plus haut (gère aussi les équipes supplémentaires)
V2.adminOpen = async () => {
  const head = '<div class="flex items-start justify-between gap-2"><h3 class="font-display font-extrabold text-lg text-[#13251e]">🛡️ Administration</h3><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>';
  if (!V2.adminOn) { // appareil déjà utilisé par l'admin : on redemande le code, sans fermer la session personnelle
    $('mc').innerHTML = head + '<input id="adm-code" type="password" class="in text-sm" placeholder="Code admin" autocomplete="off"><div id="adm-err" class="text-xs font-bold text-[#b91c1c]"></div><button type="button" class="btn w-full py-2.5" onclick="V2.adminLogin($(\'adm-code\').value.trim(), x => { if ($(\'adm-err\')) $(\'adm-err\').textContent = x; })">Entrer</button>';
    $('modal').classList.remove('hidden'); return;
  }
  $('mc').innerHTML = head + '<div id="adm-list" class="text-xs text-slate-600">Lecture des communes…</div>'; $('modal').classList.remove('hidden');
  let x; try { x = await V2.adminCall('/admin/communes', { s: V2.adminSess() }); for (let p = 1; p < 8 && x.ok && x.autres && x.autres.length; p++) { const y = await V2.adminCall('/admin/communes', { s: V2.adminSess(), page: p }); if (!y.ok || !y.communes.length || x.communes.some(c => c.root === y.communes[0].root)) break; x.communes = x.communes.concat(y.communes); x.autres = y.autres; } } catch (e) { x = x || {}; } /* v533 : toutes les équipes, par pages de 9 */
  const d = $('adm-list'); if (!d) return;
  if (x.status === 403) { V2.adminQuit(); return; }
  if (!x.ok) { d.textContent = 'Pas de réseau pour l’instant : vérifie ta connexion et réessaie.'; return; }
  const name = i => (COMMUNES_66.find(c => c[0] === i) || [])[1] || i, e = V2.esc;
  const rows = x.communes.map(c => ({ ...c, i: V2.adminInsee(c.root) })).filter(c => c.i).sort((a, b) => b.demandes - a.demandes || b.chasseurs - a.chasseurs);
  d.innerHTML = V2.adminChefsHtml(rows, name) + '<div class="space-y-2 overflow-y-auto" style="max-height:48vh">' + rows.map(c => `<div class="sheet-alt flex items-center gap-2"><div class="flex-1 min-w-0"><b class="text-sm text-[#13251e]">${e(name(c.i))}</b>${c.e && c.e !== 'e1' || c.equipe ? ' · ' + e(c.equipe || ('Équipe ' + String(c.e).slice(1))) : ''}${c.root === ROOT_NAME ? ' <b class="text-[#15803d]">· ouverte</b>' : ''}<div>${Number(c.chasseurs)} chasseur${c.chasseurs > 1 ? 's' : ''}${c.demandes ? ` · <b class="text-[#9a3412]">${Number(c.demandes)} demande${c.demandes > 1 ? 's' : ''} en attente</b>` : ''}</div><div class="text-[11px]">Chef : ${e((c.chefs || []).join(', ') || 'aucun')}</div>${c.at ? `<div class="text-[11px]">Dernière activité : ${new Date(c.at).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>` : ''}</div><button type="button" class="btn text-xs py-2 px-3" onclick="V2.adminGoRoot('${e(c.root)}')">Entrer</button></div>`).join('') + '</div>'
    + (x.autres && x.autres.length ? `<div class="mt-2">Autres communes ouvertes : ${e(x.autres.map(r => name(V2.adminInsee(r))).join(', '))}</div>` : '')
    + `<label class="mt-3">Ouvrir une autre commune</label><select class="in text-sm" onchange="if(this.value)V2.adminGo(this.value)"><option value="">Choisir…</option>${communesOptions()}</select>`
    + (V2.lockHtml ? V2.lockHtml() : '') + '<button type="button" class="btn btn-danger w-full text-xs py-2.5 mt-3" onclick="V2.adminQuit()">Quitter le mode admin</button>';
};
// entrée pour l'admin dans les Réglages, seulement sur un appareil où il s'est déjà identifié
V2.adminCard = () => { try { return localStorage.getItem(V2.adminFlag) ? '<div class="sheet"><button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="V2.adminOpen()">🛡️ Administration</button></div>' : ''; } catch (e) { return ''; } };
(() => {
  const prev = handleLogin;
  handleLogin = function (e) {
    if (stripAccents($('login-id').value).trim() !== 'admin') return prev.apply(this, arguments);
    if (e && e.preventDefault) e.preventDefault();
    $('login-err').textContent = ''; V2.adminOpen(); // fenêtre à part : le clavier du code PIN n'a que des chiffres
  };
  const out = logoutHunter; logoutHunter = function () { return V2.adminOn ? V2.adminQuit() : out.apply(this, arguments); };
})();
if (V2.adminSess()) setTimeout(() => { // v533 : une fois TOUTE l'appli chargée (avant, l'accueil était dessiné trop tôt et le reste ne se chargeait pas) ; retour après changement de commune : le serveur revérifie la session
  V2.adminStart();
  V2.adminCall('/admin/communes', { s: V2.adminSess() }).then(x => { if (x.status === 403) V2.adminQuit(); }, () => {});
}, 0);
document.addEventListener('visibilitychange', V2.seenPing);
V2.paint(); setTimeout(V2.heroMeteo, 1500); setInterval(() => { V2.heroMeteo(); V2.paint(); }, 5 * 60000); window.addEventListener('resize', () => setTimeout(V2.paint, 50)); document.addEventListener('visibilitychange', () => { if (!document.hidden) { V2.heroMeteo(); V2.paint(); } });
(() => { const t0 = V2.teamsOpen; if (t0) V2.teamsOpen = function () { return V2.adminOn ? V2.admOuvrir() : t0.apply(this, arguments); }; })();
