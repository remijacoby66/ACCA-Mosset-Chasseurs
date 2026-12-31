// ===== v469 : vraie interface d'administration (seulement en mode admin : rien ne change pour les chasseurs ni pour les chefs) =====
/* 1) l'administrateur a aussi l'assistant, le micro et la lecture de documents (serveur v305) */
V2._iaAdm = 0;
(() => { const m0 = V2.mes; V2.mes = () => { const m = m0(); if (m && m.s) return m; if (V2.adminOn && V2._iaAdm > 0 && V2.adminSess && V2.adminSess()) return { uid: 'admin', s: V2.adminSess(), equipes: [] }; return m; }; })();
V2.admAvec = f => async function (...a) { if (!V2.adminOn) return f.apply(this, a); V2._iaAdm++; try { return await f.apply(this, a); } finally { setTimeout(() => { V2._iaAdm = Math.max(0, V2._iaAdm - 1); }, 0); } };
['iaAutoGo', 'iaAppel', 'docLire', 'iaPrelevGo', 'iaBattueGo', 'iaRedigeGo', 'iaQuestionGo', 'iaResume', 'iaBilan', 'iaVent', 'iaAG', 'iaSortie'].forEach(k => { if (typeof V2[k] === 'function') V2[k] = V2.admAvec(V2[k]); });
(() => { const m0 = V2.iaMic; V2.iaMic = function (cible, fin, opt) { if (!V2.adminOn) return m0(cible, fin, opt); V2._iaAdm++; setTimeout(() => { V2._iaAdm = Math.max(0, V2._iaAdm - 1); }, 70000); return m0(cible, fin, opt); }; })();

/* 2) tableau de bord : toutes les équipes, tous les chasseurs, les erreurs, l'assistant */
V2.ADM = { d: null, vue: 'ensemble', q: '', charge: false };
V2.admNom = i => ((typeof COMMUNES_66 !== 'undefined' ? COMMUNES_66 : []).find(c => c[0] === i) || [])[1] || i || '?';
V2.admQuand = t => { if (!t) return 'jamais'; const m = Math.round((Date.now() - t) / 60000); if (m < 2) return 'à l’instant'; if (m < 60) return 'il y a ' + m + ' min'; const h = Math.round(m / 60); if (h < 24) return 'il y a ' + h + ' h'; const j = Math.round(h / 24); return j < 31 ? 'il y a ' + j + ' j' : new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: '2-digit' }); };
V2.admCharger = async () => { const A = V2.ADM; if (A.charge) return; A.charge = true; V2.admDessin();
  const tout = { equipes: [], ia: null, total: 0, saison: '' }; let page = 0, pages = 1, err = '';
  while (page < pages && page < 12) { let x; try { x = await V2.adminCall('/admin/tableau', { s: V2.adminSess(), page }); } catch (e) { x = {}; }
    if (x.status === 403) { A.charge = false; V2.adminQuit(); return; }
    if (!x.ok) { err = x.error === 'clé refusée' ? 'Le tableau de bord a besoin du serveur v305 dans Cloudflare.' : 'Pas de réseau pour l’instant : réessaie.'; break; }
    pages = x.pages || 1; tout.total = x.total; tout.saison = x.saison; if (x.ia) tout.ia = x.ia; tout.equipes.push(...(x.equipes || [])); page++; A.d = { ...tout, at: Date.now(), partiel: page < pages }; V2.admDessin(); }
  A.charge = false; A.err = err; if (!A.d && !err) A.err = 'Aucune équipe.'; V2.admDessin(); };
V2.admOuvrir = () => { let o = document.getElementById('adm-tdb'); if (!o) { o = document.createElement('div'); o.id = 'adm-tdb'; o.className = 'adm-tdb'; document.body.appendChild(o); } try { closeModal(); } catch (e) {} V2.admDessin(); if (!V2.ADM.d || Date.now() - V2.ADM.d.at > 120000) V2.admCharger(); };
V2.admFermer = () => { const o = document.getElementById('adm-tdb'); if (o) o.remove(); };
V2.admVue = v => { V2.ADM.vue = v; V2.ADM.sup = ''; V2.admDessin(); if (v === 'equipes') V2.admCorbLire(); };
/* v582 : supprimer une équipe à distance ; elle part dans une corbeille gardée 30 jours (serveur v324) */
V2.admSupMsg = x => x.status === 401 || x.error === 'clé refusée' ? 'Il faut d’abord mettre à jour le serveur.' : x.error ? x.error.charAt(0).toUpperCase() + x.error.slice(1) + '.' : 'Pas de réseau pour l’instant : réessaie.';
V2.admCorb = async o => { let x; try { x = await V2.adminCall('/admin/corbeille', { s: V2.adminSess(), ...o }); } catch (e) { x = {}; } if (x.status === 403) V2.adminQuit(); return x; };
V2.admCorbLire = async () => { const x = await V2.admCorb({ action: 'liste' }); if (x.ok) { V2.ADM.corb = x.liste; V2.admDessin(); } };
V2.admMienne = root => { try { const f = sessionStorage.getItem('acca_admin_from'), e = sessionStorage.getItem('acca_admin_from_e') || 'e1'; const t = V2.rootTeam(root); return t.insee === f && (t.e || 'e1') === e; } catch (e) { return false; } };
V2.admSupHtml = (q, nom) => { const A = V2.ADM, e = V2.esc, n = (q.chasseurs || []).length; if (q.root === 'acca_mosset_chasseur_autonome_v1' || V2.admMienne(q.root)) return '';
  if (A.sup !== q.root) return `<button type="button" class="adm-lien adm-sup" onclick="V2.ADM.sup='${e(q.root)}';V2.ADM.supErr='';V2.admDessin()">Supprimer cette équipe</button>`;
  return `<div class="adm-supq"><b>Supprimer « ${e(nom)} » ?</b><div>${n} chasseur${n > 1 ? 's' : ''}, ${q.battues || 0} battue${q.battues > 1 ? 's' : ''} et ${q.prelev || 0} prélèvement${q.prelev > 1 ? 's' : ''}. L’équipe n’y aura plus accès. Tu peux la remettre pendant 30 jours, ensuite elle est effacée pour de bon.</div>${A.supErr ? `<div class="adm-rouge">${e(A.supErr)}</div>` : ''}<div class="adm-supb"><button type="button" onclick="V2.ADM.sup='';V2.admDessin()">Garder</button><button type="button" class="oui" ${A.supEnCours ? 'disabled' : ''} onclick="V2.admSup('${e(q.root)}')">${A.supEnCours ? 'Suppression…' : 'Supprimer'}</button></div></div>`; };
V2.admSup = async root => { const A = V2.ADM; if (A.supEnCours) return; A.supEnCours = true; A.supErr = ''; V2.admDessin(); const x = await V2.admCorb({ action: 'supprimer', root }); A.supEnCours = false;
  if (!x.ok) { A.supErr = V2.admSupMsg(x); V2.admDessin(); return; }
  A.sup = ''; if (root === ROOT_NAME) { V2.adminQuit(); return; } /* l'équipe ouverte n'existe plus : retour à son compte */
  if (A.d) A.d.equipes = A.d.equipes.filter(q => q.root !== root); V2.admDessin(); V2.admCorbLire(); };
V2.admCorbHtml = () => { const A = V2.ADM, e = V2.esc, l = A.corb || []; return l.length ? `<div class="adm-bloc"><h4>Corbeille</h4>${A.corbErr ? `<div class="adm-rouge">${e(A.corbErr)}</div>` : ''}${l.map(x => { const j = Math.max(0, Math.ceil((x.fin - Date.now()) / 864e5)); return `<div class="adm-corb"><div><b>${e(V2.admNom(x.insee) + (x.nom ? ' · ' + x.nom : ''))}</b><small>${x.chasseurs} chasseur${x.chasseurs > 1 ? 's' : ''}${x.chefs && x.chefs.length ? ' · chef : ' + e(x.chefs.join(', ')) : ''} · effacée dans ${j} jour${j > 1 ? 's' : ''}</small></div><button type="button" class="adm-lien" ${A.remet ? 'disabled' : ''} onclick="V2.admRemettre('${e(x.id)}')">${A.remet === x.id ? 'Un instant…' : 'Remettre'}</button></div>`; }).join('')}</div>` : ''; };
V2.admRemettre = async id => { const A = V2.ADM; if (A.remet) return; A.remet = id; A.corbErr = ''; V2.admDessin(); const x = await V2.admCorb({ action: 'remettre', id }); A.remet = ''; if (!x.ok) A.corbErr = V2.admSupMsg(x); else A.corb = (A.corb || []).filter(q => q.id !== id); V2.admDessin(); if (x.ok) V2.admCharger(); };
V2.admDessin = () => { const o = document.getElementById('adm-tdb'); if (!o) return; const A = V2.ADM, d = A.d, e = V2.esc;
  const eqs = d ? d.equipes.filter(q => !q.erreur) : [], ch = eqs.flatMap(q => (q.chasseurs || []).map(h => ({ ...h, q })));
  const sem = Date.now() - 7 * 864e5, mois = Date.now() - 30 * 864e5;
  const nomEq = q => V2.admNom(q.insee) + (q.equipe ? ' · ' + q.equipe : (q.e && q.e !== 'e1' ? ' · Équipe ' + String(q.e).slice(1) : ''));
  const tuile = (n, t, s) => `<div class="adm-tu"><b>${n}</b><span>${t}</span>${s ? `<small>${s}</small>` : ''}</div>`;
  const ong = [['ensemble', 'Vue d’ensemble'], ['equipes', 'Équipes'], ['chasseurs', 'Chasseurs'], ['erreurs', 'Erreurs']].map(([k, n]) => `<button type="button" class="${A.vue === k ? 'on' : ''}" onclick="V2.admVue('${k}')">${n}</button>`).join('');
  let corps = '';
  if (!d) corps = `<div class="adm-vide">${A.err ? e(A.err) : 'Lecture de toutes les équipes…'}</div>`;
  else if (A.vue === 'ensemble') { const sp = {}; eqs.forEach(q => Object.entries(q.especes || {}).forEach(([a, n]) => { sp[a] = (sp[a] || 0) + n; }));
    const errs = eqs.reduce((n, q) => n + (q.journal || []).filter(j => j.t > sem).length, 0), av = eqs.reduce((n, q) => n + (q.aValider || 0), 0);
    corps = `<div class="adm-gr">${tuile(eqs.length, 'équipes')}${tuile(ch.length, 'chasseurs', (n => n + (n > 1 ? ' actifs' : ' actif') + ' cette semaine')(ch.filter(h => h.vu > sem).length))}${tuile(eqs.reduce((n, q) => n + (q.battues || 0), 0), 'battues', 'saison depuis le ' + (d.saison ? new Date(d.saison + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'))}${tuile(eqs.reduce((n, q) => n + (q.prelev || 0), 0), 'prélèvements', av ? av + ' à valider' : 'tous validés')}</div>
      ${d.ia ? `<div class="adm-bloc"><h4>Flair IA aujourd’hui (toutes équipes)</h4>${V2.admJauge(d.ia.demandes, d.ia.max, 'demandes')}${V2.admJauge(d.ia.dictees, d.ia.maxDictees, 'dictées')}</div>` : ''}
      <div class="adm-bloc"><h4>Tableau de chasse du département</h4><div class="adm-sp">${Object.entries(sp).sort((a, b) => b[1] - a[1]).map(([a, n]) => `<span><b>${n}</b> ${e(a)}</span>`).join('') || 'Aucun prélèvement cette saison.'}</div></div>
      <div class="adm-bloc"><h4>Santé de l’appli</h4><div>${errs ? `<b class="adm-rouge">${errs} erreur${errs > 1 ? 's' : ''}</b> signalée${errs > 1 ? 's' : ''} par les téléphones cette semaine · <button type="button" class="adm-lien" onclick="V2.admVue('erreurs')">voir</button>` : '✓ Aucune erreur signalée cette semaine.'}</div><div class="adm-pt">Chasseurs jamais connectés : <b>${ch.filter(h => !h.vu).length}</b> · inactifs depuis plus d’un mois : <b>${ch.filter(h => h.vu && h.vu < mois).length}</b></div></div>`; }
  else if (A.vue === 'equipes') corps = eqs.slice().sort((a, b) => b.dernier - a.dernier).map(q => { const n = (q.chasseurs || []).length, act = (q.chasseurs || []).filter(h => h.vu > sem).length, chefs = (q.chasseurs || []).filter(h => /chef/i.test(h.r)).map(h => h.n);
    return `<div class="adm-eq"><div class="adm-eq-h"><b>${e(nomEq(q))}</b>${q.root === (typeof ROOT_NAME !== 'undefined' ? ROOT_NAME : '') ? '<span class="adm-ouv">ouverte ici</span>' : ''}</div>
      <div class="adm-eq-l">${n} chasseur${n > 1 ? 's' : ''} · ${act} actif${act > 1 ? 's' : ''} cette semaine · dernière activité ${e(V2.admQuand(q.dernier))}</div>
      <div class="adm-eq-l">${q.battues || 0} battue${q.battues > 1 ? 's' : ''} cette saison${q.derniereBattue ? ' (dernière le ' + e(new Date(q.derniereBattue + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) + ')' : ''} · ${q.prelev || 0} prélèvement${q.prelev > 1 ? 's' : ''}${q.aValider ? ` · <b class="adm-or">${q.aValider} à valider</b>` : ''}</div>
      ${chefs.length ? `<div class="adm-eq-l">Chef${chefs.length > 1 ? 's' : ''} : ${e(chefs.slice(0, 4).join(', '))}</div>` : '<div class="adm-eq-l adm-or">Pas encore de chef</div>'}
      ${(q.journal || []).length ? `<div class="adm-eq-l adm-rouge">${q.journal.length} erreur${q.journal.length > 1 ? 's' : ''} récente${q.journal.length > 1 ? 's' : ''}</div>` : ''}
      <button type="button" class="adm-go" onclick="V2.admFermer();V2.adminGoRoot('${e(q.root)}')">Ouvrir comme chef ›</button>${V2.admSupHtml(q, nomEq(q))}</div>`; }).join('') + V2.admCorbHtml() || '<div class="adm-vide">Aucune équipe.</div>';
  else if (A.vue === 'chasseurs') { const qq = V2.iaNorm(A.q || ''), l = ch.filter(h => !qq || V2.iaNorm(h.n + ' ' + nomEq(h.q)).includes(qq)).sort((a, b) => b.vu - a.vu);
    corps = `<input type="search" class="in adm-rech" placeholder="Chercher un chasseur ou une commune…" value="${e(A.q || '')}" oninput="V2.ADM.q=this.value;clearTimeout(V2._admT);V2._admT=setTimeout(()=>{V2.admDessin();const i=document.querySelector('.adm-rech');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)">
      <div class="adm-pt">${l.length} chasseur${l.length > 1 ? 's' : ''}</div>` + l.slice(0, 300).map(h => `<div class="adm-ch"><span class="adm-pt-${h.vu > sem ? 'v' : h.vu > mois ? 'o' : 'g'}"></span><div class="adm-ch-t"><b>${e(h.n || '—')}</b>${/chef/i.test(h.r) ? ' <span class="adm-chef">chef</span>' : ''}<small>${e(nomEq(h.q))} · ${e(V2.admQuand(h.vu))}</small></div><button type="button" class="adm-lien" onclick="V2.admFermer();V2.adminGoRoot('${e(h.q.root)}')">Équipe ›</button></div>`).join(''); }
  else { const l = eqs.flatMap(q => (q.journal || []).map(j => ({ ...j, q }))).sort((a, b) => b.t - a.t);
    corps = l.length ? l.slice(0, 120).map(j => `<div class="adm-err"><div><b>${e(V2.admQuand(j.t))}</b> · ${e(nomEq(j.q))} · v${e(j.v)} · ${e(j.a)} · ${e(j.r)}${j.e ? ' · onglet ' + e(j.e) : ''}</div><code>${e(j.m)}</code></div>`).join('') : '<div class="adm-vide">✓ Aucune erreur signalée par les téléphones.</div>'; }
  o.innerHTML = `<div class="adm-tete"><b>🛡️ Administration</b><span>${d ? (d.partiel || A.charge ? 'Lecture… ' + d.equipes.length + '/' + d.total : 'Mis à jour ' + e(V2.admQuand(d.at))) : ''}</span><button type="button" onclick="V2.admCharger()" aria-label="Actualiser">↻</button><button type="button" onclick="V2.admFermer()" aria-label="Fermer">✕</button></div>
    <div class="adm-ong">${ong}</div><div class="adm-corps">${corps}</div>
    <div class="adm-pied"><button type="button" onclick="V2.admFermer();V2.adminOpen()">Demandes et communes</button><button type="button" onclick="V2.admFermer();V2.iaOuvrir()">✨ Assistant</button></div>`; };
V2.admJauge = (n, max, t) => { const p = Math.min(100, Math.round(100 * (n || 0) / (max || 1))); return `<div class="adm-ja"><div><b>${n || 0}</b> / ${max} ${t}</div><i><em style="width:${p}%;background:${p > 85 ? '#b91c1c' : p > 60 ? '#c2410c' : '#15803d'}"></em></i></div>`; };
/* le bouton « Tableau de bord » dans la fenêtre d'administration, et la pastille Admin ouvre directement le tableau de bord */
(() => { const o0 = V2.adminOpen; V2.adminOpen = async function () { const r = await o0.apply(this, arguments); try { const l = document.getElementById('adm-list'); if (V2.adminOn && l && !document.getElementById('adm-tdb-btn')) l.insertAdjacentHTML('beforebegin', '<button type="button" id="adm-tdb-btn" class="btn w-full py-3 mb-2" onclick="V2.admOuvrir()">📊 Tableau de bord</button>'); } catch (e) {} return r; }; })();
(() => { const p0 = V2.adminPill; V2.adminPill = () => { p0(); const b = document.getElementById('admin-pill'); if (b) b.onclick = () => V2.admOuvrir(); }; })();

// ===== v470 : administration — versions installées, annonce aux chefs, aide aux comptes (serveur v306) =====
/* chaque téléphone connecté dit une fois par jour sa version (rien de personnel : numéro de version, type de téléphone) */
V2.pingVersion = async () => { try { if (V2.adminOn || !navigator.onLine) return; const m = V2.mes(); if (!m || !m.s || !loggedHunterId) return; const j = new Date().toISOString().slice(0, 10), k = 'cdo_ping';
  if (localStorage.getItem(k) === j + '|' + APP_BUILD_VERSION) return; const r = await V2.wcall('/ping', { s: m.s, v: String(APP_BUILD_VERSION).split('.').pop(), root: ROOT_NAME, hid: String(loggedHunterId), a: V2.jrAppareil() });
  if (r && r.ok) localStorage.setItem(k, j + '|' + APP_BUILD_VERSION); } catch (e) {} };
setTimeout(V2.pingVersion, 15000); setInterval(V2.pingVersion, 3 * 3600000);
/* tableau de bord : on lit aussi les versions */
(() => { const c0 = V2.admCharger; V2.admCharger = async () => { await c0(); try { const x = await V2.adminCall('/admin/versions', { s: V2.adminSess() }); if (x && x.ok && V2.ADM.d) { V2.ADM.d.versions = x.versions; V2.admDessin(); } } catch (e) {} }; })();
V2.admVersionDe = h => { const l = ((V2.ADM.d || {}).versions || []).filter(x => x.root === h.q.root && String(x.hid) === String(h.id)).sort((a, b) => b.t - a.t); return l[0] || null; };
V2.admVersionsHtml = () => { const d = V2.ADM.d; if (!d || !d.versions) return ''; const cur = String(APP_BUILD_VERSION).split('.').pop(), mois = Date.now() - 30 * 864e5, l = d.versions.filter(x => x.t > mois), c = {};
  l.forEach(x => { c[x.v] = (c[x.v] || 0) + 1; }); const a = l.filter(x => x.v === cur).length;
  return `<div class="adm-bloc"><h4>Versions installées (téléphones vus ce mois-ci)</h4>${l.length ? `<div>${a === l.length ? '✓ Tous les téléphones ont la dernière version.' : `<b>${a}</b> sur ${l.length} ont la dernière version (n° ${V2.e2(cur)}).`}</div><div class="adm-sp" style="margin-top:6px">${Object.entries(c).sort((x, y) => Number(y[0]) - Number(x[0])).map(([v, n]) => `<span${v === cur ? ' style="background:#dcfce7"' : ''}><b>${n}</b> en n° ${V2.e2(v)}</span>`).join('')}</div>` : '<div>Aucun téléphone n’a encore donné sa version (il faut la V 1.3 et le serveur v306).</div>'}</div>`; };
V2.e2 = x => V2.esc(String(x == null ? '' : x));
/* annonce + actions sur les comptes */
V2.admAnnonce = async () => { const t = (document.getElementById('adm-an-t') || {}).value || '', x = ((document.getElementById('adm-an-x') || {}).value || '').trim(), tous = ((document.getElementById('adm-an-c') || {}).value === 'tous'), o = document.getElementById('adm-an-r');
  if (!x) { if (o) o.textContent = 'Écris le message.'; return; } if (!confirm('Envoyer cette annonce en notification à ' + (tous ? 'TOUS les chasseurs' : 'tous les chefs de battue') + ' de toutes les équipes ?')) return;
  let page = 0, pages = 1, n = 0, ko = 0; if (o) o.textContent = 'Envoi…';
  while (page < pages && page < 20) { let r; try { r = await V2.adminCall('/admin/annonce', { s: V2.adminSess(), titre: t.trim(), texte: x, cible: tous ? 'tous' : 'chefs', page }); } catch (e) { r = {}; }
    if (!r.ok) { if (o) o.textContent = r.error === 'clé refusée' ? 'Il faut le serveur v306 dans Cloudflare.' : (r.error || 'Envoi impossible.'); return; } pages = r.pages || 1; n += r.envoyes || 0; ko += r.rates || 0; page++; }
  if (o) o.textContent = '✓ Annonce envoyée à ' + n + ' téléphone' + (n > 1 ? 's' : '') + (ko ? ' (' + ko + ' injoignable' + (ko > 1 ? 's' : '') + ')' : '') + '. Seuls ceux qui ont activé les notifications la reçoivent.'; };
V2.admCompte = async (root, id, action, b) => { const nom = b && b.dataset.nom || 'ce chasseur'; if (action === 'code' && !confirm('Envoyer un nouveau code à ' + nom + ' par mail ? Son ancien code ne marchera plus.')) return;
  if (b) b.disabled = true; let r; try { r = await V2.adminCall('/admin/compte', { s: V2.adminSess(), root, id, action }); } catch (e) { r = {}; } if (b) b.disabled = false;
  alert(r.ok ? r.message : (r.error === 'clé refusée' ? 'Il faut le serveur v306 dans Cloudflare.' : (r.error || 'Action impossible.'))); };
/* le dessin : onglet « Outils », versions dans la vue d'ensemble, version et boutons par chasseur */
(() => { const d0 = V2.admDessin; V2.admDessin = () => { d0(); const o = document.getElementById('adm-tdb'); if (!o) return; const A = V2.ADM, ong = o.querySelector('.adm-ong'), corps = o.querySelector('.adm-corps');
  if (ong && !ong.querySelector('[data-v="outils"]')) ong.insertAdjacentHTML('beforeend', `<button type="button" data-v="outils" class="${A.vue === 'outils' ? 'on' : ''}" onclick="V2.admVue('outils')">Outils</button>`);
  if (!corps || !A.d) return;
  if (A.vue === 'ensemble') { const s0 = corps.querySelector('.adm-bloc'); const h = V2.admVersionsHtml(); if (h) (s0 ? s0.insertAdjacentHTML('beforebegin', h) : corps.insertAdjacentHTML('beforeend', h)); }
  if (A.vue === 'chasseurs') { const eqs = A.d.equipes.filter(q => !q.erreur), ch = eqs.flatMap(q => (q.chasseurs || []).map(h => ({ ...h, q }))), qq = V2.iaNorm(A.q || '');
    const nomEq = q => V2.admNom(q.insee) + (q.equipe ? ' · ' + q.equipe : ''), l = ch.filter(h => !qq || V2.iaNorm(h.n + ' ' + nomEq(h.q)).includes(qq)).sort((a, b) => b.vu - a.vu);
    [...corps.querySelectorAll('.adm-ch')].forEach((el, i) => { const h = l[i]; if (!h) return; const v = V2.admVersionDe(h), cur = String(APP_BUILD_VERSION).split('.').pop();
      const sm = el.querySelector('.adm-ch-t small'); if (sm && v) sm.insertAdjacentHTML('beforeend', ` · <span class="${v.v === cur ? '' : 'adm-or'}">n° ${V2.e2(v.v)}${v.a ? ' · ' + V2.e2(v.a) : ''}</span>`);
      el.classList.add('adm-ch2'); el.insertAdjacentHTML('beforeend', `<div class="adm-ch-act"><button type="button" class="adm-lien" data-nom="${V2.e2(h.n)}" onclick="V2.admCompte('${V2.e2(h.q.root)}','${V2.e2(h.id)}','debloquer',this)">Débloquer</button><button type="button" class="adm-lien" data-nom="${V2.e2(h.n)}" onclick="V2.admCompte('${V2.e2(h.q.root)}','${V2.e2(h.id)}','code',this)">Nouveau code</button></div>`); }); }
  if (A.vue === 'outils') corps.innerHTML = `<div class="adm-bloc"><h4>Annonce</h4><div class="adm-pt" style="margin-bottom:6px">Une notification sur les téléphones de toutes les équipes (ceux qui ont activé les notifications).</div>
      <select id="adm-an-c" class="in"><option value="chefs">À tous les chefs de battue</option><option value="tous">À tous les chasseurs</option></select>
      <input id="adm-an-t" class="in" style="margin-top:6px" maxlength="60" placeholder="Titre (ex. Mise à jour de l’appli)">
      <textarea id="adm-an-x" class="in" style="margin-top:6px" rows="4" maxlength="400" placeholder="Ton message…"></textarea>
      <button type="button" class="adm-go" onclick="V2.admAnnonce()">Envoyer l’annonce</button><div id="adm-an-r" class="adm-pt"></div></div>
    <div class="adm-bloc"><h4>Aide aux comptes</h4><div>Dans l’onglet <b>Chasseurs</b>, chaque chasseur a deux boutons :</div><div class="adm-pt">• <b>Débloquer</b> : après trop d’essais de code, il peut réessayer tout de suite.<br>• <b>Nouveau code</b> : un nouveau code part sur son adresse mail enregistrée.</div></div>`;
}; })();
/* v470 : les derniers émojis de l'interface deviennent aussi des icônes au trait (Lucide, licence ISC) */
Object.assign(V2.EMI, {
  '❓': '<circle cx="12" cy="12" r="10" /> <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /> <path d="M12 17h.01" />',
  '⬇': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /> <polyline points="7 10 12 15 17 10" /> <line x1="12" x2="12" y1="15" y2="3" />',
  '🆕': '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" /> <line x1="12" x2="12" y1="8" y2="16" /> <line x1="8" x2="16" y1="12" y2="12" />',
  '🌬': '<path d="M12.8 19.6A2 2 0 1 0 14 16H2" /> <path d="M17.5 8a2.5 2.5 0 1 1 2 4H2" /> <path d="M9.8 4.4A2 2 0 1 1 11 8H2" />',
  '🔕': '<path d="M10.268 21a2 2 0 0 0 3.464 0" /> <path d="M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742" /> <path d="m2 2 20 20" /> <path d="M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05" />',
  '🟢': '<circle cx="12" cy="12" r="10" /> <circle cx="12" cy="12" r="4" fill="currentColor" />'
});
V2._emRe = new RegExp('(' + Object.keys(V2.EMI).concat(Object.keys(V2.EMI_ANI)).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'g');
V2.emDecor(document.body);

// ===== v471 : une équipe peut chasser sur plusieurs communes (serveur v307) =====
V2.terrSup = () => [...new Set((Array.isArray(s.communesSup) ? s.communesSup : []).map(String).filter(i => i !== ACTIVE_INSEE && COMMUNES_66.some(c => c[0] === i)))].slice(0, 8);
V2.terrNoms = () => [V2.communeName(ACTIVE_INSEE)].concat(V2.terrSup().map(V2.communeName));
/* contours des autres communes sur la carte (2D, repris en 3D), et la carte peut aller sur tout le territoire */
V2._terrLG = null; V2._terrGeo = {};
V2.terrGeo = async insee => { if (V2._terrGeo[insee]) return V2._terrGeo[insee];
  try { const c = JSON.parse(localStorage.getItem('cdo_contour_' + insee) || 'null'); if (c && c.length) return (V2._terrGeo[insee] = c); } catch (e) {}
  const cc = COMMUNES_66.find(c => c[0] === insee); if (!cc) return null; const f = await resolveCommuneBoundaryGeoJson(_communeLabel(cc)).catch(() => null), rings = extractLatLngRings(f && f.geometry);
  if (rings && rings.length) { V2._terrGeo[insee] = rings; try { localStorage.setItem('cdo_contour_' + insee, JSON.stringify(rings)); } catch (e) {} } return V2._terrGeo[insee] || null; };
V2.terrDessin = async fit => { try { if (typeof map === 'undefined' || !map) return; const l = V2.terrSup(); if (!V2._terrLG) V2._terrLG = L.layerGroup().addTo(map); V2._terrLG.clearLayers();
  if (!l.length) { V2._terrSig = ''; return; } const sig = l.join(','); let bnds = null;
  for (const i of l) { const r = await V2.terrGeo(i); if (!r) continue; const p = L.polygon(r, { color: '#dc2626', weight: 3, opacity: 0.85, dashArray: '8 6', fillColor: '#dc2626', fillOpacity: 0.04, interactive: false }).addTo(V2._terrLG); bnds = bnds ? bnds.extend(p.getBounds()) : L.latLngBounds(p.getBounds().getSouthWest(), p.getBounds().getNorthEast()); }
  if (!bnds) return; try { const m = (typeof officialMossetLayer !== 'undefined' && officialMossetLayer) ? officialMossetLayer.getBounds() : (Array.isArray(s.mossetPts) && s.mossetPts.length > 2 ? L.latLngBounds(s.mossetPts) : null); if (m && m.isValid()) bnds.extend(m); } catch (e) {}
  map.setMaxBounds(bnds.pad(0.1)); if (fit || V2._terrSig !== sig) { map.invalidateSize(); map.fitBounds(bnds, { padding: [20, 20] }); } V2._terrSig = sig; try { V2.e3 && V2.e3.on && V2.e3draw(true); } catch (e) {} } catch (e) {} };
(() => { const l0 = loadOfficialMossetBoundary; loadOfficialMossetBoundary = async function (zoomToFit) { const r = await l0.apply(this, arguments); await V2.terrDessin(!!zoomToFit); return r; }; })();
setInterval(() => { const sig = V2.terrSup().join(','); if (sig !== (V2._terrSig || '') && typeof map !== 'undefined' && map) V2.terrDessin(false); }, 4000);
/* météo : la zone de la battue du jour, quand l'équipe a plusieurs communes */
V2.meteoZone = d => { try { if (!V2.terrSup().length) return null; const sd = getSessionData(d || D, SESS) || {}, z = (s.zones || []).find(x => x && String(x.id) === String(sd.zoneId || '')); if (!z || !Array.isArray(z.pts) || z.pts.length < 3) return null;
  const P = z.pts.map(q => Array.isArray(q) ? q : [q.lat, q.lng]), la = P.reduce((a, q) => a + Number(q[0]), 0) / P.length, ln = P.reduce((a, q) => a + Number(q[1]), 0) / P.length; return Number.isFinite(la) && Number.isFinite(ln) ? { id: String(z.id), nom: z.nom, lat: +la.toFixed(4), lng: +ln.toFixed(4) } : null; } catch (e) { return null; } };
(() => { const c0 = V2.meteoCharger; V2.meteoCharger = async () => { const zp = V2.meteoZone(D); if (!zp) return c0(); const o = [s.weatherLat, s.weatherLng, s.weatherElevation]; s.weatherLat = zp.lat; s.weatherLng = zp.lng; delete s.weatherElevation; try { return await c0(); } finally { s.weatherLat = o[0]; s.weatherLng = o[1]; if (o[2] != null) s.weatherElevation = o[2]; } }; })();
/* « Mon équipe » : les communes du territoire (le chef les ajoute ou les retire) */
V2.terrMaj = async l => { if (!isChiefAuthenticated() && !V2.adminOn) return; s.communesSup = [...new Set(l)].filter(i => i !== ACTIVE_INSEE).slice(0, 8);
  saveState({ immediate: true }); try { pushSharedChiefSliceNow(['communesSup']); } catch (e) {} renderAll(); V2.terrDessin(true);
  const m = V2.mes(); try { await V2.wcall('/equipe-communes', V2.adminOn ? { admin: V2.adminSess(), root: ROOT_NAME, communes: s.communesSup } : { s: m && m.s, root: ROOT_NAME, communes: s.communesSup }); } catch (e) {} };
V2.terrAjout = v => { if (!v) return; V2.terrMaj(V2.terrSup().concat([v])); V2.toast && V2.toast('✓ ' + V2.communeName(v) + ' ajoutée au territoire'); };
V2.terrRetire = v => { if (!confirm('Retirer ' + V2.communeName(v) + ' du territoire de l’équipe ?')) return; V2.terrMaj(V2.terrSup().filter(x => x !== v)); };
V2.terrHtml = () => { const l = V2.terrSup(), chef = isChiefAuthenticated() || V2.adminOn;
  if (!chef && !l.length) return '';
  return `<div class="terr-b"><div class="terr-t">Communes où chasse l’équipe</div><div class="terr-l"><span class="terr-c terr-p">${V2.esc(V2.communeName(ACTIVE_INSEE))}</span>${l.map(i => `<span class="terr-c">${V2.esc(V2.communeName(i))}${chef ? `<button type="button" aria-label="Retirer ${V2.esc(V2.communeName(i))}" onclick="V2.terrRetire('${i}')">✕</button>` : ''}</span>`).join('')}</div>
    ${chef ? `<select class="in text-xs" onchange="V2.terrAjout(this.value);this.value=''"><option value="">＋ Ajouter une commune…</option>${communesOptions('', c => c[0] !== ACTIVE_INSEE && !l.includes(c[0]))}</select><div class="terr-a">Les contours s’affichent sur la carte, l’équipe apparaît aussi dans ces communes pour les nouveaux chasseurs, et la météo suit la zone de la battue.</div>` : ''}</div>`; };
(() => { const t0 = V2.teamCard; V2.teamCard = () => { const h = t0(); if (!h) return h; const b = '<button type="button" onclick="V2.teamsOpen()"'; return h.includes(b) ? h.replace(b, V2.terrHtml() + b) : h; }; })();
/* inscription : les équipes d'autres communes qui chassent aussi ici */
(() => { const f0 = V2.teamsFetch; V2.teamsFetch = async insee => { const j = await V2.wcall('/equipes', { insee }); if (!j.ok || !Array.isArray(j.equipes)) return f0(insee);
  const c = V2.eqCache(); c[insee] = j.equipes.filter(x => x && /^e\d{1,2}$/.test(x.e)).map(x => ({ e: x.e, nom: String(x.nom || '').slice(0, 40), insee: x.aussi && /^(?:66|11)\d{3}$/.test(String(x.insee)) ? String(x.insee) : undefined })); try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (e) {} return c[insee]; }; })();
(() => { const p0 = V2.teamSelPaint; V2.teamSelPaint = () => { const all = V2.eqCache()[ACTIVE_INSEE] || [], ailleurs = all.filter(x => x.insee && x.insee !== ACTIVE_INSEE);
  if (ailleurs.length) { const c = V2.eqCache(); c[ACTIVE_INSEE] = all.filter(x => !x.insee || x.insee === ACTIVE_INSEE); try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (e) {} p0(); c[ACTIVE_INSEE] = all; try { localStorage.setItem(V2.EQC_KEY, JSON.stringify(c)); } catch (e) {} } else p0();
  const opt = ailleurs.map(x => `<option value="${x.insee}:${x.e}">${V2.esc((x.nom || 'Équipe') + ' · ' + V2.communeName(x.insee) + ' (chasse aussi ici)')}</option>`).join(''); if (!opt) return;
  ['login-team-sel', 'reg-team-sel'].forEach(id => { const el = $(id); if (!el) return; const nw = el.querySelector('option[value="__new__"]'); const g = document.createElement('optgroup'); g.label = 'Équipes voisines qui chassent ici'; g.innerHTML = opt; if (nw) el.insertBefore(g, nw); else el.appendChild(g); }); }; })();
(() => { const k0 = V2.teamPick; V2.teamPick = (v, tab) => { const m = /^((?:66|11)\d{3}):(e\d{1,2})$/.exec(String(v || '')); if (m) return V2.teamSwitchTo(m[1], m[2], tab); return k0(v, tab); }; })();
/* admin : les communes de chaque équipe */
(() => { const n0 = V2.admNom; V2.admNom = i => n0(i); const d0 = V2.admDessin; V2.admDessin = () => { d0(); const A = V2.ADM; if (!A.d || A.vue !== 'equipes') return; const eqs = A.d.equipes.filter(q => !q.erreur).slice().sort((a, b) => b.dernier - a.dernier);
  [...document.querySelectorAll('#adm-tdb .adm-eq')].forEach((el, i) => { const q = eqs[i]; if (q && q.aussi && q.aussi.length) { const h = el.querySelector('.adm-eq-h b'); if (h) h.insertAdjacentHTML('afterend', `<span class="adm-eq-l" style="margin:0 0 0 4px">+ ${V2.esc(q.aussi.map(V2.admNom).join(', '))}</span>`); } }); }; })();

// ===== v472 : altitude de chaque poste (relevée toute seule par le téléphone du chef, relief à ~90 m) =====
V2.altTxt = p => { const a = p && p.alt != null ? Number(p.alt) : NaN; return Number.isFinite(a) ? ' · ' + Math.round(a).toLocaleString('fr-FR') + ' m' : ''; };
V2.altCle = p => Number(p.lat).toFixed(5) + ',' + Number(p.lng).toFixed(5);
V2._altPause = 0;
V2.altRemplir = async () => { try {
  if (!isChiefAuthenticated() || !navigator.onLine || Date.now() < V2._altPause || V2._altEnCours) return;
  const l = (s.postes || []).filter(p => p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && (p.alt == null || p._altK !== V2.altCle(p))).slice(0, 80); if (!l.length) return;
  V2._altEnCours = true; const r = await fetch('https://api.open-meteo.com/v1/elevation?latitude=' + l.map(p => Number(p.lat).toFixed(5)).join(',') + '&longitude=' + l.map(p => Number(p.lng).toFixed(5)).join(','));
  if (!r.ok) throw 0; const e = (await r.json()).elevation || []; let n = 0;
  l.forEach((p, i) => { const a = Math.round(Number(e[i])); if (Number.isFinite(a)) { p.alt = a; p._altK = V2.altCle(p); n++; } });
  if (n) { saveState({ immediate: true }); try { pushSharedChiefSliceNow(['postes']); } catch (x) {} try { renderAll(); } catch (x) {} }
} catch (e) { V2._altPause = Date.now() + 60000; } finally { V2._altEnCours = false; } };
setTimeout(V2.altRemplir, 6000); setInterval(V2.altRemplir, 8000);

// ===== v473 : écran « Battue en cours » (espace chasseur) — gros boutons, l'essentiel du poste ; « Revenir à l'appli » ramène à l'écran normal =====
V2.vibre = () => { try { if (navigator.vibrate) { navigator.vibrate(12); return; } let l = document.getElementById('cdo-haptic'); if (!l) { l = document.createElement('label'); l.id = 'cdo-haptic'; l.style.cssText = 'position:fixed;left:-99px;top:-99px;opacity:0;pointer-events:none'; l.innerHTML = '<input type="checkbox" switch>'; document.body.appendChild(l); } l.click(); } catch (e) {} }; /* iPhone (iOS 18) : petit retour au toucher par l'interrupteur système */
/* v556 : qui appeler ? Le chef nommé dans la battue ; s'il n'a pas de numéro, un autre chef, avec son nom à lui */
V2.chefAppel = sd => { const cle = x => stripAccents(String(x || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').sort().join(' '), n = cle(sd && sd.chefBattue), moi = String((getCurrentHunter() || {}).id || ''), tel = h => String((h && h.telephone) || '').replace(/[^\d+]/g, ''), L = (s.hunters || []).filter(h => h && !h.deleted && String(h.id) !== moi && tel(h));
  const h = (n && L.find(x => cle(hn(x)) === n)) || L.find(x => /chef/.test(stripAccents(x.role || '').toLowerCase()) && !/ligne/i.test(x.role || '')); return h ? { tel: tel(h), nom: hn(h) } : null; };
V2.bcInfos = () => { const me = getCurrentHunter(); if (!me) return null; const sd = getSessionData(D, SESS) || {}, p = typeof getMyTodayPost === 'function' ? getMyTodayPost(me.id, sd) : null, z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || ''));
  const trq = (sd.trackers || []).some(t => String(t.hunterId) === String(me.id)), ack = typeof getSafetyAckState === 'function' ? getSafetyAckState(D, SESS, me.id) : null, place = V2.myPlace ? V2.myPlace() : null;
  const t = p && p.ligneId && V2.lgTrouve ? V2.lgTrouve(p.ligneId) : null, cl = t && V2.lgChefDe ? V2.lgChefDe(t.l.id) : null;
  const al = (s.hunterAlerts || []).filter(a => a && a.date === D && a.ts && Date.now() - a.ts < 6 * 3600e3).sort((a, b) => b.ts - a.ts)[0] || null;
  const chef = V2.chefAppel(sd);
  const w = V2.meteoDerniere ? V2.meteoDerniere() : null;
  return { me, sd, p, z, trq, ack, place, ligne: t ? t.l.nom : '', chefLigne: cl ? hn(cl) : '', al, chefTel: chef ? chef.tel : '', chefNom: chef ? chef.nom : '', w: w && w.current };
};
V2.bcOuvrir = () => { V2.vibre(); let o = document.getElementById('bc'); if (!o) { o = document.createElement('div'); o.id = 'bc'; document.body.appendChild(o); } V2._bcOn = true; V2.bcDessin(); requestAnimationFrame(() => o.classList.add('on')); };
V2.bcFermer = () => { V2._bcOn = false; V2._bcVu = D + SESS; const o = document.getElementById('bc'); if (o) { o.classList.remove('on'); setTimeout(() => o.remove(), 260); } };
V2.bcDessin = () => { const o = document.getElementById('bc'); if (!o) return; const I = V2.bcInfos(); if (!I) { V2.bcFermer(); return; } const e = V2.esc, w = I.w;
  const al = I.al;
  const fl = w && w.wind_direction_10m != null ? `<i class="bc-fl"><svg viewBox="0 0 24 24" style="transform:rotate(${Number(w.wind_direction_10m) % 360}deg)" aria-hidden="true"><path d="M12 22 4 12.5h4.700V2.5h6.600v10H20z" fill="currentColor"/></svg></i>` : '';
  const h = `<div class="bc-in">
    <div class="bc-top"><span class="bc-live">● Battue en cours</span><span class="bc-ses">${e(sessLabel(SESS))}${I.z ? ' · ' + e(I.z.nom) : ''}</span></div>
    ${al ? `<div class="bc-al ${al.level === 'stop' ? 'stop' : al.level === 'fin' ? 'fin' : ''}"><b>${e(al.title || 'Message du chef')}</b><span>${e(al.sentAt || '')}</span></div>` : ''}
    ${V2.bcReb ? V2.bcReb() : ''}
    <div class="bc-poste${I.p ? ' num' : ''}">${I.p ? `<div class="bc-k">Ton poste</div><div class="bc-num${String(I.p.numero).length > 3 ? ' bc-num-t' : ''}">${e(I.p.numero)}</div><div class="bc-det">${[I.p.nom ? e(I.p.nom) : '', V2.altTxt(I.p).replace(/^ · /, '') ? '⛰ ' + e(V2.altTxt(I.p).replace(/^ · /, '')) : '', I.ligne ? e(I.ligne) + (I.chefLigne ? ' · chef de ligne : ' + e(I.chefLigne) : '') : ''].filter(Boolean).join('<br>')}</div>` : I.trq ? `<div class="bc-k">Aujourd’hui</div><div class="bc-num bc-num-t">Traqueur</div>` : `<div class="bc-k">Ton poste</div><div class="bc-num bc-num-t">Pas encore attribué</div>`}
      ${I.p ? `<button type="button" class="bc-place ${I.place && I.place.on ? 'on' : ''}" onclick="V2.vibre();V2.setPlace(${I.place && I.place.on ? 'false' : 'true'}).then(()=>V2.bcDessin())">${I.place && I.place.on ? '✓ En place depuis ' + e(V2.npH(I.place.at || '')) : '📍 Je suis en place'}</button>` : ''}</div>
    <div class="bc-vent">${w ? `${fl}<div><b>${Math.round(w.wind_speed_10m)} <u>km/h</u></b><span>vent de ${e(windDegToDir(w.wind_direction_10m))}</span>${w.wind_gusts_10m != null ? '<span>rafales ' + Math.round(w.wind_gusts_10m) + ' km/h</span>' : ''}</div><small>Ton odeur part dans le sens de la flèche</small>` : '<div><small>Vent : ouvre la météo une fois avec du réseau</small></div>'}</div>
    <div class="bc-gr">
      <button type="button" class="bc-b bc-tir" onclick="V2.vibre();openHunterKillDeclaration()">🎯<span>Déclarer un tir</span></button>
      <button type="button" class="bc-b" onclick="V2.vibre();V2.bcFermer();[...document.querySelectorAll('#nav .nvb')].find(b=>b.title==='Carte')?.click()">🗺<span>Carte</span></button>
      <button type="button" class="bc-b ${I.ack ? '' : 'bc-warn'}" onclick="V2.vibre();signSafetyFromHunterApp()">📋<span>${I.ack ? 'Consignes ✓' : 'Signer les consignes'}</span></button>
      ${I.chefTel ? `<a class="bc-b bc-tel" href="tel:${e(I.chefTel)}" onclick="V2.vibre()">📞<span>Appeler le chef${I.chefNom ? '<small>' + e(I.chefNom) + '</small>' : ''}</span></a>` : ''}
      <button type="button" class="bc-b${I.chefTel ? ' bc-l2' : ''}" onclick="V2.vibre();V2.iaOuvrir(true)">✨<span>Parler à Flair IA</span></button>
      <button type="button" class="bc-b bc-l2 bc-112" onclick="V2.np112()"><b>112</b><span>Urgence<small>Appeler, avec ta position</small></span></button>
    </div>
    ${V2.npLigneB ? V2.npLigneB() : ''}
    <button type="button" class="bc-ret" onclick="V2.vibre();V2.bcFermer()">← Revenir à l’application</button></div>`;
  if (o._h !== h) { o.innerHTML = h; o._h = h; } };
setInterval(() => { try { if (V2._bcOn && document.getElementById('bc')) V2.bcDessin(); } catch (e) {} }, 5000);
/* sur l'accueil du chasseur, pendant une battue : le gros bouton pour passer en mode battue */
V2.bcBouton = () => { try { if (isChiefAuthenticated() || !getCurrentHunter() || !V2.chasseEnCours()) return ''; return `<button type="button" class="bc-entree" onclick="V2.bcOuvrir()"><span class="bc-pt"></span><b>Mode battue</b></button>`; } catch (e) { return ''; } };
setInterval(() => { try { const acc = document.getElementById('v-accueil'); if (!acc || acc.classList.contains('hidden')) return; const h = V2.bcBouton(), cur = document.getElementById('bc-entree-w'); const l1 = acc.querySelector('.ac-l1'); if (l1) l1.classList.toggle('mb', Boolean(h)); if (!h) { if (cur) cur.remove(); return; }
  if (!cur) { if (!l1) return; const d = document.createElement('div'); d.id = 'bc-entree-w'; d.innerHTML = h; l1.insertBefore(d, l1.firstChild); } } catch (e) {} }, 1500);

// ===== v473 : écrans vides plus parlants (une icône, le texte, et le bouton pour commencer quand c'est utile) =====
V2.VIDE_RE = /^(Aucun|Aucune|Pas encore de |Rien (ici|pour))/;
V2.videIco = t => { const n = V2.iaNorm(t); return /prelev|tir|sanglier|tableau/.test(n) ? 'images/animaux/sanglier.webp' : /poste/.test(n) ? 'images/icones/essentiel.webp' : /zone|carte/.test(n) ? 'images/icones/zones.webp' : /chasseur|membre|invite|participant|compte|equipe/.test(n) ? 'images/icones/equipe.webp' : /bague|plan/.test(n) ? 'images/icones/plan.webp' : /battue|seance|sortie/.test(n) ? 'images/icones/historique.webp' : /message|commentaire|photo|lien/.test(n) ? 'images/icones/carnet.webp' : 'images/icones/essentiel.webp'; };
V2.videAction = t => { const n = V2.iaNorm(t), chef = isChiefAuthenticated();
  if (/prelevement (aujourd hui|declare)/.test(n) && !chef && V2.chasseEnCours && V2.chasseEnCours()) return ['Déclarer un tir', 'openHunterKillDeclaration()'];
  if (chef && /prelevement (enregistre pour le moment|pour cette seance)|aucun pour cette seance/.test(n)) return ['Ajouter un prélèvement', 'openKillModal()'];
  return null; };
V2.videDecor = root => { try { if (!root) return; const l = []; root.querySelectorAll('div,p,li,td,span').forEach(el => { if (el.dataset.vide || el.closest('.vide2,.regles-secu,.ri-l,ul.list-disc,select,button,.adm-tdb,#ia-feuille,#bc,.leaflet-container,#v2-alert')) return; if (el.children.length > 2) return;
    const t = (el.textContent || '').trim(); if (t.length < 8 || t.length > 150 || !V2.VIDE_RE.test(t)) return; if (el.offsetWidth < 220) return; if ([...el.querySelectorAll('*')].some(c => V2.VIDE_RE.test((c.textContent || '').trim()))) return; l.push([el, t]); });
  l.forEach(([el, t]) => { el.dataset.vide = '1'; const a = V2.videAction(t); el.classList.add('vide2'); el.innerHTML = `<img src="${V2.videIco(t)}" alt="" class="vide2-ic"><span class="vide2-t">${el.innerHTML}</span>${a ? `<button type="button" class="vide2-b" onclick="${a[1]}">${V2.esc(a[0])}</button>` : ''}`; }); } catch (e) {} };
V2._videT = 0; new MutationObserver(() => { if (V2._videT) return; V2._videT = requestAnimationFrame(() => { V2._videT = 0; const m = document.querySelector('main>section:not(.hidden)'); V2.videDecor(m); V2.videDecor(document.getElementById('modal')); V2.videDecor(document.getElementById('v2-ap')); }); }).observe(document.body, { childList: true, subtree: true });

// ===== v473 : transitions plus douces et petit retour au toucher sur les actions importantes =====
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.btn:not(.btn-soft),.lg-big,.ac-tir2,.ac-chip,.adm-go,.vide2-b,[data-vibre]'); if (b && !b.disabled) V2.vibre(); }, true);
(() => { const s0 = selectHomeRubrique; selectHomeRubrique = function () { const r = s0.apply(this, arguments); try { const c = document.getElementById('home-rubrique-content') || document.querySelector('#v-accueil .home-rubrique-body'); if (c) { c.classList.remove('tab-in'); void c.offsetWidth; c.classList.add('tab-in'); } } catch (e) {} return r; }; })();
(() => { const t0 = ChiefConsole.setTab; ChiefConsole.setTab = function () { const r = t0.apply(this, arguments); try { const c = document.getElementById('v-chef'); if (c) { c.classList.remove('tab-in'); void c.offsetWidth; c.classList.add('tab-in'); } } catch (e) {} return r; }; })();

