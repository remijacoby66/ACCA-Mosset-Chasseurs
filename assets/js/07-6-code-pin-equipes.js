/* v290 : pavé numérique de l'appli pour les codes PIN (pas le clavier du téléphone) */
V2.pad = { el: null, inp: null };
V2.padOpen = inp => {
  if (V2.pad.inp === inp && V2.pad.el) return;
  V2.padClose();
  V2.pad.inp = inp; inp.classList.add('pad-on');
  const max = +inp.getAttribute('maxlength') || 8, isLogin = inp.id === 'login-pin';
  const lbl = inp.id === 'login-pin' ? 'Votre code PIN' : inp.id === 'reg-pass' ? 'Choisissez un code PIN' : 'Nouveau code PIN';
  const d = document.createElement('div'); d.id = 'cdo-pad'; d.setAttribute('role', 'dialog');
  const k = (v, h, c) => `<button type="button" data-k="${v}" class="${c || ''}">${h}</button>`;
  d.innerHTML = `<div class="pad-sheet"><div class="pad-top"><span class="pad-lbl">${lbl}</span><button type="button" data-k="x" class="pad-x" aria-label="Fermer">✕</button></div>
    <div class="pad-dots" aria-live="polite"></div>
    <div class="pad-grid">${[1,2,3,4,5,6,7,8,9].map(n => k(n, n)).join('')}
    ${isLogin ? k('abc', 'ABC', 'pad-s') : k('', '', 'pad-void')}${k(0, 0)}${k('b', '⌫', 'pad-s')}</div>
    <button type="button" data-k="ok" class="pad-ok">${isLogin ? 'Entrer' : 'Valider'}</button></div>`;
  const dots = () => { const n = inp.value.length; d.querySelector('.pad-dots').innerHTML = n ? Array.from({ length: n }, () => '<i class="on"></i>').join('') : '<span>4 à 8 chiffres</span>'; };
  d.addEventListener('pointerdown', e => e.preventDefault());
  d.addEventListener('click', e => {
    if (e.target === d) return V2.padClose();
    const b = e.target.closest('button[data-k]'); if (!b) return; const v = b.dataset.k;
    if (v === 'x') return V2.padClose();
    if (v === 'b') inp.value = inp.value.slice(0, -1);
    else if (v === 'ok') { V2.padClose(); if (isLogin) { const f = inp.closest('form'); if (f && f.requestSubmit) f.requestSubmit(); } return; }
    else if (v === 'abc') { V2.padClose(); inp.removeAttribute('readonly'); inp.setAttribute('inputmode', 'text'); inp.dataset.pad = '0'; inp.focus(); return; }
    else if (/^\d$/.test(v) && inp.value.length < max) inp.value += v;
    inp.dispatchEvent(new Event('input', { bubbles: true })); dots();
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
  });
  document.body.appendChild(d); dots(); V2.pad.el = d;
  requestAnimationFrame(() => d.classList.add('open'));
};
V2.padClose = () => { const { el, inp } = V2.pad; if (inp) inp.classList.remove('pad-on'); if (el) el.remove(); V2.pad = { el: null, inp: null }; };
document.addEventListener('click', e => { const i = e.target.closest && e.target.closest('input[data-pad="1"]'); if (i) { e.preventDefault(); i.blur(); V2.padOpen(i); } }, true);
document.addEventListener('focusin', e => { const i = e.target; if (i && i.matches && i.matches('input[data-pad="1"]')) { i.blur(); V2.padOpen(i); } });
document.addEventListener('keydown', e => { const i = V2.pad.inp; if (!i) return; const max = +i.getAttribute('maxlength') || 8;
  if (/^\d$/.test(e.key)) { if (i.value.length < max) i.value += e.key; } else if (e.key === 'Backspace') i.value = i.value.slice(0, -1);
  else if (e.key === 'Enter') { e.preventDefault(); V2.pad.el.querySelector('[data-k="ok"]').click(); return; } else if (e.key === 'Escape') return V2.padClose(); else return;
  e.preventDefault(); i.dispatchEvent(new Event('input', { bubbles: true })); const n = i.value.length; V2.pad.el.querySelector('.pad-dots').innerHTML = n ? Array.from({ length: n }, () => '<i class="on"></i>').join('') : '<span>4 à 8 chiffres</span>'; });
(() => { const st = document.createElement('style'); st.textContent = `
#cdo-pad{position:fixed;inset:0;z-index:99999;background:rgba(10,20,16,.28);display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .18s}
#cdo-pad.open{opacity:1}
#cdo-pad .pad-sheet{width:100%;max-width:420px;background:rgba(250,247,240,.97);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-radius:22px 22px 0 0;padding:14px 18px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px rgba(0,0,0,.18);transform:translateY(30px);transition:transform .2s}
#cdo-pad.open .pad-sheet{transform:none}
#cdo-pad .pad-top{display:flex;align-items:center;justify-content:space-between}
#cdo-pad .pad-lbl{font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:19px;color:#13251e;font-weight:600}
#cdo-pad .pad-x{width:34px;height:34px;border-radius:50%;color:#5b6b63;font-size:15px}
#cdo-pad .pad-dots{height:34px;display:flex;align-items:center;justify-content:center;gap:12px;margin:6px 0 10px}
#cdo-pad .pad-dots i{width:12px;height:12px;border-radius:50%;background:#13251e}
#cdo-pad .pad-dots span{font-size:12px;color:#8a958f;letter-spacing:.04em}
#cdo-pad .pad-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#cdo-pad .pad-grid button{height:56px;border-radius:16px;background:#fff;border:1px solid rgba(19,37,30,.08);font-size:24px;font-weight:600;color:#13251e;box-shadow:0 1px 2px rgba(0,0,0,.05);-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#cdo-pad .pad-grid button:active{background:#efe7d6;transform:scale(.97)}
#cdo-pad .pad-grid .pad-s{background:transparent;border-color:transparent;box-shadow:none;font-size:15px;color:#5b6b63;font-weight:700}
#cdo-pad .pad-grid .pad-void{visibility:hidden}
#cdo-pad .pad-ok{margin-top:12px;width:100%;height:50px;border-radius:16px;background:#b85d19;color:#fff;font-weight:800;font-size:16px;letter-spacing:.02em}
input[data-pad="1"]{caret-color:transparent;cursor:pointer}
input.pad-on{outline:2px solid #b85d19;outline-offset:1px}`; document.head.appendChild(st); })();
/* v291 : plusieurs équipes par commune ; une connexion (adresse mail + code PIN) pour toutes ses équipes */
V2.MES_KEY = 'acca_mes_equipes_v1'; V2.EQC_KEY = 'acca_equipes_cache_v1';
V2.curE = ACTIVE_TEAM || 'e1';
V2.rootTeam = root => { if (root === 'acca_mosset_chasseur_autonome_v1') return { insee: MOSSET_INSEE, e: 'e1' }; const m = /^acca_c((?:66|11)\d{3})(?:_(e\d{1,2}))?_v1$/.exec(String(root || '')) || []; return { insee: m[1] || '', e: m[2] || 'e1' }; };
V2.okRoot = r => /^(acca_mosset_chasseur_autonome_v1|acca_c(?:66|11)\d{3}(_e\d{1,2})?_v1)$/.test(String(r || ''));
V2.wcall = async (p, o) => { const r = await fetch(V2.WORKER_URL + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); let j = {}; try { j = await r.json(); } catch (e) {} if (!j || typeof j !== 'object') j = {}; j.status = r.status; return j; };
V2.mes = () => { try { const m = JSON.parse(localStorage.getItem(V2.MES_KEY) || 'null'); return m && Array.isArray(m.equipes) ? m : null; } catch (e) { return null; } };
V2.mesSave = (r, merge) => {
  const old = V2.mes(), same = old && r.uid && old.uid === r.uid, base = (merge && same) ? old.equipes : [], byRoot = new Map(base.map(x => [x.root, x]));
  (r.equipes || []).filter(x => x && V2.okRoot(x.root)).forEach(x => byRoot.set(x.root, x));
  const m = { uid: r.uid || '', s: r.s || (same ? old.s : '') || '', equipes: [...byRoot.values()], at: Date.now() };
  try { localStorage.setItem(V2.MES_KEY, JSON.stringify(m)); } catch (e) {} V2.teamChip(); return m;
};
V2.eqCache = () => { try { return JSON.parse(localStorage.getItem(V2.EQC_KEY) || '{}') || {}; } catch (e) { return {}; } };
V2.communeName = insee => { const c = COMMUNES_66.find(x => x[0] === insee); return c ? c[1] : insee; };
V2.teamName = (insee = ACTIVE_INSEE, e = V2.curE) => { const x = (V2.eqCache()[insee] || []).find(q => q.e === e); if (x && x.nom) return x.nom; const m = V2.mes(), y = m && m.equipes.find(q => q.insee === insee && q.e === e); return (y && y.nom) || ''; };
V2.teamsFetch = async insee => {
  const j = await V2.wcall('/equipes', { insee }); if (!j.ok || !Array.isArray(j.equipes)) throw new Error('equipes');
  const c = V2.eqCache(); c[insee] = j.equipes.filter(x => x && /^e\d{1,2}$/.test(x.e)).map(x => ({ e: x.e, nom: String(x.nom || '').slice(0, 40) })); try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (e) {} return c[insee];
};
V2.teamSelPaint = () => {
  const l = (V2.eqCache()[ACTIVE_INSEE] || []).slice(); if (!l.some(x => x.e === 'e1')) l.unshift({ e: 'e1', nom: '' }); if (!l.some(x => x.e === V2.curE)) l.push({ e: V2.curE, nom: '' });
  l.sort((a, b) => Number(a.e.slice(1)) - Number(b.e.slice(1)));
  const opt = l.map(x => `<option value="${x.e}"${x.e === V2.curE ? ' selected' : ''}>${V2.esc(x.nom || (x.e === 'e1' ? 'Équipe principale' : 'Équipe ' + x.e.slice(1)))}</option>`).join('');
  const ls = $('login-team-sel'), lw = $('login-team-wrap'), rs = $('reg-team-sel');
  if (ls) { ls.innerHTML = opt; if (lw) lw.classList.remove('hidden'); } // v292 : toujours visible, avec l'équipe de la dernière connexion déjà choisie
  if (rs) { const keep = rs.value === '__new__'; rs.innerHTML = opt + '<option value="__new__">＋ Créer une nouvelle équipe…</option>'; if (keep) rs.value = '__new__'; }
};
V2.teamPick = (v, tab) => {
  const nw = $('reg-team-new-wrap');
  if (v === '__new__') { if (nw) nw.classList.remove('hidden'); V2.regRole('chef', true); setTimeout(() => { const i = $('reg-team-new'); if (i) i.focus(); }, 30); return; }
  if (nw) nw.classList.add('hidden'); if (V2.regRolePeint) V2.regRolePeint();
  if (v && v !== V2.curE) V2.teamSwitchTo(ACTIVE_INSEE, v, tab);
};
V2.teamSwitchTo = (insee, e, tab) => {
  try { persistLocalStateNow(); } catch (x) {}
  try { const m = JSON.parse(localStorage.getItem(ACTIVE_TEAM_KEY) || '{}') || {}; if (e && e !== 'e1') m[insee] = e; else delete m[insee]; localStorage.setItem(ACTIVE_TEAM_KEY, JSON.stringify(m)); localStorage.setItem(ACTIVE_COMMUNE_KEY, insee); if (tab) sessionStorage.setItem('acca_reopen_tab', tab); } catch (x) {}
  location.reload();
};
// entrer dans une équipe : la session est écrite pour la base de cette équipe, puis l'appli recharge sur cette base
V2.teamEnter = eq => {
  if (!eq || !V2.okRoot(eq.root)) return;
  const tm = V2.rootTeam(eq.root), cc = COMMUNES_66.find(c => c[0] === tm.insee), label = cc ? _communeLabel(cc) : '';
  const sess = { root: eq.root, deviceId: getOrCreateDeviceId(), hunterId: String(eq.id), login: '', fullName: stripAccents(((eq.prenom || '') + ' ' + (eq.nomFam || '')).trim()), roleMode: eq.chef ? 'chief' : 'hunter', commune: label, remembered: true, updatedAt: Date.now() };
  if (eq.root === ROOT_NAME && String(loggedHunterId) === String(eq.id) && !forceWelcomeGate) { V2.teamsClose(); return; }
  const p = JSON.stringify(sess), write = () => {
    try { localStorage.setItem(SESSION_HUNTER_KEY, p); localStorage.setItem('acca_mosset_android_last_user_v1', p); sessionStorage.setItem(SESSION_HUNTER_KEY, p); } catch (x) {}
    try { const b = String(window.name || '').replace(/ACCA_MOSSET_SESS:\{.*?\}(\||$)/g, ''); window.name = (b ? b + '|' : '') + 'ACCA_MOSSET_SESS:' + p; document.cookie = 'acca_mosset_sess=' + encodeURIComponent(p) + '; max-age=2592000; path=/; SameSite=Lax'; } catch (x) {}
  };
  try { persistLocalStateNow(); } catch (x) {}
  V2._switching = true; write(); // rien ne doit réécrire l'ancienne session avant le rechargement
  window.addEventListener('pagehide', write); window.addEventListener('beforeunload', write);
  V2.teamSwitchTo(tm.insee, tm.e, '');
};
(() => { const prev = persistHunterSession; persistHunterSession = function () { if (V2._switching) return; return prev.apply(this, arguments); }; })();
V2.teamsClose = () => { const d = document.getElementById('cdo-teams'); if (d) d.remove(); };
V2.teamsOpen = choose => {
  V2.teamsClose(); const m = V2.mes(), l = (m && m.equipes) || [], logged = Boolean(loggedHunterId) && !forceWelcomeGate;
  const d = document.createElement('div'); d.id = 'cdo-teams';
  d.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(10,20,16,.35);display:flex;align-items:flex-end;justify-content:center';
  const row = (x, i) => { const cur = logged && x.root === ROOT_NAME; return `<button type="button" data-i="${i}" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;border-radius:16px;margin-bottom:8px;background:${cur ? '#153b2e' : '#fff'};color:${cur ? '#fff' : '#13251e'};border:1px solid ${cur ? '#153b2e' : 'rgba(19,37,30,.1)'}">
      <span style="flex:1;min-width:0"><span style="display:block;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:19px;font-weight:600;line-height:1.15">${V2.esc(V2.communeName(x.insee))}</span><span style="display:block;font-size:12.5px;font-weight:700;opacity:.8;margin-top:2px">${V2.esc(x.nom || (x.e === 'e1' ? 'Équipe principale' : 'Équipe ' + String(x.e).slice(1)))}</span></span>
      <span style="font-size:11px;font-weight:800;padding:3px 9px;border-radius:99px;background:${x.chef ? '#b85d19' : (cur ? 'rgba(255,255,255,.18)' : '#eef2ef')};color:${x.chef ? '#fff' : (cur ? '#fff' : '#355447')}">${x.chef ? 'Chef de battue' : 'Chasseur'}</span>${cur ? '<span style="font-size:11px;font-weight:800;color:#F6D58E">actuelle</span>' : ''}</button>`; };
  d.innerHTML = `<div style="width:100%;max-width:460px;max-height:86dvh;overflow:auto;background:rgba(250,247,240,.98);border-radius:22px 22px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px rgba(0,0,0,.2)">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px"><div style="font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:24px;font-weight:600;color:#13251e">Mes équipes</div><button type="button" data-x="1" aria-label="Fermer" style="width:36px;height:36px;border-radius:50%;color:#5b6b63">✕</button></div>
    <div style="font-size:12.5px;color:#5b6b63;margin-bottom:12px">${choose ? 'Choisissez où vous chassez aujourd’hui.' : 'Touchez une équipe pour y aller. Le code n’est pas redemandé.'}</div>
    ${l.length ? l.map(row).join('') : '<div style="font-size:13px;color:#5b6b63;padding:8px 0 14px">Connectez-vous une fois avec votre <b>numéro de téléphone</b> et votre code PIN : toutes vos équipes apparaîtront ici.</div>'}
    <div id="teams-msg" style="font-size:12px;font-weight:700;color:#b85d19;min-height:16px;margin:4px 0"></div>
    ${m && m.s ? '<button type="button" data-r="1" style="width:100%;height:44px;border-radius:14px;background:#fff;border:1px solid rgba(19,37,30,.12);font-weight:800;font-size:13.5px;color:#153b2e;margin-bottom:8px">↻ Actualiser mes équipes</button>' : ''}
    <div style="font-size:11.5px;color:#6b7a73;line-height:1.45">Pour rejoindre une autre équipe : créez un compte dans cette équipe avec le <b>même numéro de téléphone</b> et le <b>même code PIN</b>. Dès que son chef vous accepte, elle s’ajoute ici.</div></div>`;
  d.addEventListener('click', ev => {
    if (ev.target === d || ev.target.closest('[data-x]')) return V2.teamsClose();
    const b = ev.target.closest('[data-i]'); if (b) return V2.teamEnter(l[Number(b.dataset.i)]);
    if (ev.target.closest('[data-r]')) V2.teamsRefresh(true);
  });
  document.body.appendChild(d);
};
V2.teamsRefresh = async show => {
  const m = V2.mes(), say = x => { const e = document.getElementById('teams-msg'); if (e) e.textContent = x; };
  if (!m || !m.s) return; if (show) say('⏳ Mise à jour…');
  let x; try { x = await V2.wcall('/mes-equipes', { s: m.s }); } catch (e) { return show && say('Pas de réseau : réessayez plus tard.'); }
  if (!x.ok) { if (x.status === 403) { V2.mesSave({ uid: m.uid, s: '', equipes: m.equipes }); } return show && say(x.status === 403 ? 'Session expirée : reconnectez-vous avec votre adresse mail.' : 'Serveur indisponible.'); }
  V2.mesSave({ uid: x.uid, s: m.s, equipes: x.equipes });
  try { const u = V2.fbUser && V2.fbUser(); if (x.token && V2.fbAuth && !(V2.adminSess && V2.adminSess()) /* 581 : en administration, le compte personnel ne prend plus la place de l'admin */ && (!u || u.uid !== x.uid)) await V2.fbAuth(x.token); } catch (e) {}
  try { localStorage.setItem('acca_mes_equipes_maj', String(Date.now())); } catch (e) {}
  if (show) V2.teamsOpen();
};
