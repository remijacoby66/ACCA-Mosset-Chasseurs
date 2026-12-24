// ===== v454 : assistant IA (serveur v303, Cloudflare Workers AI) =====
V2.iaAppel = async (mode, texte, contexte) => { const m = V2.mes(); if (!m || !m.s) return { error: 'Connecte-toi avec ton adresse mail et ton code pour utiliser Flair IA.' }; if (!navigator.onLine) return { error: 'Pas de réseau : Flair IA a besoin d’internet.' };
  const r = await V2.wcall('/ia', { s: m.s, mode, texte: String(texte || '').slice(0, 2500), contexte: String(contexte || '').slice(0, 14000) });
  if (r && r.error === 'clé refusée') return { error: 'Flair IA arrive bientôt (mise à jour du serveur en attente).' }; return r || { error: 'serveur injoignable' }; };
V2.iaSd = () => V2.lgSd ? V2.lgSd() : {};
V2.iaHn = id => { const h = (s.hunters || []).find(x => String(x.id) === String(id)); return h ? hn(h) : ''; };
V2.iaCtxBattue = () => { const sd = V2.iaSd(), z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || '')), L0 = [];
  L0.push('Équipe : ' + (s.name || '') + ' · ' + (s.commune || '')); L0.push('Date : ' + D + ' · séance ' + (typeof sessLabel === 'function' ? sessLabel(SESS) : SESS)); if (z) L0.push('Zone : ' + z.nom);
  if (sd.chefBattue) L0.push('Chef de battue : ' + sd.chefBattue); if (sd.heureDebutTraque || sd.heureFinTraque) L0.push('Traque : ' + (sd.heureDebutTraque || '?') + ' à ' + (sd.heureFinTraque || '?'));
  const as = Object.entries(sd.as || {}).filter(([, h]) => h); if (as.length) L0.push('Postes : ' + as.map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)), t = p && p.ligneId && V2.lgTrouve(p.ligneId); return (p ? p.numero : pid) + (t ? ' (' + t.l.nom + ')' : '') + ' = ' + V2.iaHn(hid); }).join(' ; '));
  const cl = Object.entries(sd.chefsLigne || {}).map(([lid, hid]) => { const t = V2.lgTrouve(lid); return t ? t.l.nom + ' : ' + V2.iaHn(hid) : ''; }).filter(Boolean); if (cl.length) L0.push('Chefs de ligne : ' + cl.join(' ; '));
  const tr = (sd.trackers || []).map(t => V2.iaHn(t.hunterId) || t.nom || 'traqueur'); if (tr.length) L0.push('Traqueurs : ' + tr.join(', '));
  const nb = (s.hunters || []).filter(h => { try { return isHunterPresentForDate(h, D, SESS); } catch (e) { return false; } }).length; if (nb) L0.push('Participants pointés : ' + nb);
  const k = (s.kills || []).filter(x => x && x.date === D && (x.session || '1') === SESS); L0.push('Prélèvements : ' + (k.length ? k.map(x => [x.sp + (x.code ? ' (' + x.code + ')' : ''), x.tireur, x.poste, x.w ? x.w + ' kg' : '', x.br ? 'bague ' + x.br : ''].filter(Boolean).join(', ')).join(' ; ') : 'aucun'));
  const inc = (sd.incidents || []).map(i => i && (i.txt || i.texte || i.note || i.type)).filter(Boolean); if (inc.length) L0.push('Incidents / observations : ' + inc.join(' ; '));
  return L0.join('\n'); };
V2.iaCtxQuestion = () => { const me = getCurrentHunter(), sd = V2.iaSd(), L0 = [];
  L0.push('Équipe : ' + (s.name || '') + ' · ' + (s.commune || '') + ' · saison ' + (s.seasonLabel || '')); if (me) L0.push('Le chasseur qui pose la question : ' + hn(me) + (isChiefAuthenticated() ? ' (chef de battue)' : ''));
  L0.push('Consignes du jour : ' + (sd.consignes || s.defaultConsigneText || '—'));
  try { L0.push('Règles de sécurité de l’équipe : ' + (V2.REGLES || []).join(' ')); } catch (e) {}
  if (s.avisAcca) L0.push('Avis de l’ACCA : ' + String(s.avisAcca).slice(0, 1200));
  L0.push('Espèces du carnet : ' + (typeof ANI !== 'undefined' ? ANI.map(a => a[0] + (a[1] ? ' (bague ' + a[1] + ')' : '')).join(', ') : ''));
  if (me) { const mk = (s.kills || []).filter(k => k && String(k.hunterId) === String(me.id) && (!s.season || k.date >= s.season)), c = {}; mk.forEach(k => { c[k.sp] = (c[k.sp] || 0) + 1; }); L0.push('Ses prélèvements en battue cette saison : ' + (mk.length ? Object.entries(c).map(([a, n]) => n + ' ' + a).join(', ') : 'aucun')); }
  const tous = (s.kills || []).filter(k => k && (!s.season || k.date >= s.season)), ct = {}; tous.forEach(k => { ct[k.sp] = (ct[k.sp] || 0) + 1; }); L0.push('Tableau de l’équipe cette saison : ' + (Object.entries(ct).map(([a, n]) => n + ' ' + a).join(', ') || 'aucun'));
  L0.push('Battue du jour :\n' + V2.iaCtxBattue()); return L0.join('\n'); };
// feuille de l'assistant
V2.iaFeuille = (titre, corps) => { V2.iaFerme(); const m = document.createElement('div'); m.id = 'ia-feuille'; m.className = 'lg-modal'; m.innerHTML = `<div class="lg-sheet ia-sheet"><div class="ia-tt"><b>✨ ${titre}</b><button type="button" aria-label="Fermer" onclick="V2.iaFerme()">✕</button></div>${corps}<div class="ia-note">Flair IA est gratuit : il peut se tromper, vérifie avant d’utiliser.</div></div>`; m.onclick = e => { if (e.target === m) V2.iaFerme(); }; document.body.appendChild(m); return m; };
V2.iaFerme = () => { const m = document.getElementById('ia-feuille'); if (m) m.remove(); };
V2.iaAttente = (el, txt) => { if (el) el.innerHTML = `<div class="ia-wait"><i></i><i></i><i></i> ${txt || 'Flair IA réfléchit…'}</div>`; };
V2.iaTexteHtml = t => V2.esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
V2.iaExemples = () => isChiefAuthenticated() ? ['Prépare la battue de samedi matin sur …', 'Jean au 7 un sanglier de 60 kg, Paul au 3 une biche bague …', 'Fais le compte rendu de la battue', 'Quelles sont les consignes du jour ?'] : ['Quelles sont les consignes du jour ?', 'Combien de sangliers j’ai pris cette saison ?', 'Qui est chef de ma ligne ?', 'Corrige mon message : …'];
V2.iaOuvrir = () => { V2.iaFeuille('Flair IA', `<div class="ia-aide">Parle (micro), écris, ou joins une photo d’un document avec le trombone : une question, un message à corriger${isChiefAuthenticated() ? ', la battue à préparer, les prélèvements, le compte rendu' : ''}.</div>
  <textarea id="ia-q" class="in" rows="3" placeholder="Ta demande…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaAutoGo()">Envoyer</button>
  <div class="ia-ex">${V2.iaExemples().map(x => `<button type="button" onclick="const t=document.getElementById('ia-q');t.value=this.textContent.replace(/ …$/,' ');t.focus()">${E(x)}</button>`).join('')}</div><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaAutoGo = async () => { const q = ((document.getElementById('ia-q') || {}).value || '').trim(), o = document.getElementById('ia-rep'); if (!q) return; V2.iaAttente(o);
  const chef = isChiefAuthenticated(), ctx = [V2.iaCtxQuestion(), chef ? V2.iaCtxBattuePrep() : '', chef ? V2.iaCtxPrelev() : ''].filter(Boolean).join('\n');
  const m = V2.mes(); if (!m || !m.s) { o.innerHTML = `<div class="ia-err">Connecte-toi avec ton adresse mail et ton code pour utiliser Flair IA.</div>`; return; }
  if (!navigator.onLine) { o.innerHTML = `<div class="ia-err">Pas de réseau : Flair IA a besoin d’internet.</div>`; return; }
  let r = await V2.wcall('/ia', { s: m.s, mode: 'auto', chef, texte: q.slice(0, 2500), contexte: ctx.slice(0, 14000) }); if (r && r.error === 'clé refusée') r = { error: 'Flair IA arrive bientôt (mise à jour du serveur en attente).' }; r = r || { error: 'serveur injoignable' };
  if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; }
  const a = r.action || 'question';
  if (a === '_sortie') return; // déjà envoyé vers Mon Carnet d'Or
  if (a === 'prelev' && chef) return V2.iaPrelevRes(r, o);
  if (a === 'battue' && chef) return V2.iaBattueRes(r, o);
  if (a === 'resume' && chef) return V2.iaResumeRes(r, o);
  if (a === 'redige') { V2._iaTxt = r.texte; V2._iaCible = ''; o.innerHTML = `<div class="ia-txt">${V2.iaTexteHtml(r.texte)}</div><div class="ia-row"><button type="button" onclick="V2.iaCopier()">📋 Copier</button></div>`; return; }
  o.innerHTML = `<div class="ia-moi">${V2.esc(q)}</div><div class="ia-txt">${V2.iaTexteHtml(r.texte)}</div>`; const t = document.getElementById('ia-q'); if (t) { t.value = ''; t.placeholder = 'Autre chose ?'; } };
// 1) question
V2.iaQuestion = q => { V2.iaFeuille('Poser une question', `<textarea id="ia-q" class="in" rows="3" placeholder="Ex. : combien de sangliers ai-je pris cette saison ? Quelles sont les consignes de sécurité du jour ?">${V2.esc(q || '')}</textarea><button type="button" class="lg-big ia-go" onclick="V2.iaQuestionGo()">Demander</button><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaQuestionGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o); const r = await V2.iaAppel('question', q, V2.iaCtxQuestion());
  if (o) o.innerHTML = r.ok ? `<div class="ia-txt">${V2.iaTexteHtml(r.texte)}</div>` : `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; };
// 2) rédiger
V2.iaRedige = (txt, cible) => { V2._iaCible = cible || ''; V2.iaFeuille('Aider à rédiger', `<textarea id="ia-q" class="in" rows="4" placeholder="Écris ton message comme il vient, Flair IA le remet au propre.">${V2.esc(txt || '')}</textarea><button type="button" class="lg-big ia-go" onclick="V2.iaRedigeGo()">Améliorer</button><div id="ia-rep" class="ia-rep"></div>`); };
V2.iaRedigeGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o); const r = await V2.iaAppel('redige', q, '');
  if (!o) return; if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; } V2._iaTxt = r.texte;
  o.innerHTML = `<div class="ia-txt">${V2.iaTexteHtml(r.texte)}</div><div class="ia-row">${V2._iaCible ? `<button type="button" class="lg-big" onclick="V2.iaVersCabane()">Mettre dans mon message</button>` : ''}<button type="button" onclick="V2.iaCopier()">📋 Copier</button></div>`; };
V2.iaCopier = async () => { try { await navigator.clipboard.writeText(V2._iaTxt || ''); V2.toast && V2.toast('✓ Copié'); } catch (e) { try { navigator.share && navigator.share({ text: V2._iaTxt || '' }); } catch (er) {} } };
V2.iaVersCabane = () => { const t = document.getElementById(V2._iaCible || 'cab-txt'); if (t) { t.value = V2._iaTxt || ''; t.dispatchEvent(new Event('input', { bubbles: true })); } V2.iaFerme(); setTimeout(() => t && t.focus(), 80); };
// 3) compte rendu (chef)
V2.iaResume = async () => { if (!isChiefAuthenticated()) return; const m = V2.iaFeuille('Compte rendu de la battue', `<div id="ia-rep" class="ia-rep"></div>`), o = m.querySelector('#ia-rep'); V2.iaAttente(o, 'Rédaction du compte rendu…');
  const r = await V2.iaAppel('resume', '', V2.iaCtxBattue()); V2.iaResumeRes(r, o); };
V2.iaResumeRes = (r, o) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; } V2._iaTxt = String(r.texte).replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '');
  o.innerHTML = `<textarea id="ia-cr" class="in" rows="10">${V2.esc(V2._iaTxt)}</textarea><div class="ia-row"><button type="button" class="lg-big" onclick="V2._iaTxt=document.getElementById('ia-cr').value;V2.iaVersEquipe()">Envoyer dans La Cabane</button><button type="button" onclick="V2._iaTxt=document.getElementById('ia-cr').value;V2.iaCopier()">📋 Copier</button></div>`; };
V2.iaVersEquipe = () => { const t = V2._iaTxt || ''; V2.iaFerme(); try { go('chat'); } catch (e) {} setTimeout(() => { try { if (V2.CAB && V2.cabOuvrir && V2.CAB_EQ) V2.cabOuvrir(V2.CAB_EQ); } catch (e) {} setTimeout(() => { const x = document.getElementById('cab-txt'); if (x) { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); x.focus(); } else { V2._iaTxt = t; V2.iaCopier(); } }, 500); }, 400); };
// 4) plusieurs prélèvements dictés (chef)
V2.iaNorm = x => (typeof stripAccents === 'function' ? stripAccents(String(x || '')) : String(x || '').toLowerCase()).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
V2.iaTrouveH = nom => { const n = V2.iaNorm(nom); if (!n) return null; const hs = (s.hunters || []).filter(Boolean); const sc = h => { const a = V2.iaNorm(h.prenom), b = V2.iaNorm(h.nom), f = V2.iaNorm(hn(h)); if (f === n || (a + ' ' + b) === n || (b + ' ' + a) === n) return 3; if (n.split(' ').every(w => (a + ' ' + b).split(' ').includes(w))) return 2; const w = n.split(' '); if ((a.length > 1 && w.includes(a)) || (b.length > 1 && w.includes(b))) return 1; return 0; }; // mots entiers seulement
  const best = hs.map(h => [sc(h), h]).filter(x => x[0]).sort((x, y) => y[0] - x[0]); return best.length && (best.length === 1 || best[0][0] > best[1][0]) ? best[0][1] : (best.length ? best[0][1] : null); };
V2.iaTrouveP = num => { const n = String(num || '').match(/\d+/); if (!n) return null; return (s.postes || []).find(p => V2.lgNum(p.numero) === Number(n[0])) || null; };
V2.iaPosteDe = hid => { const sd = V2.iaSd(); const pid = Object.keys(sd.as || {}).find(k => String(sd.as[k]) === String(hid)); return pid ? (s.postes || []).find(p => String(p.id) === String(pid)) : null; };
V2.iaSp = e => { let n = V2.iaNorm(e); if (typeof ANI === 'undefined') return e || 'Sanglier'; if (/\b(laie|marcassin|solitaire|ragot|verrat|cochon|sanglier)/.test(n)) n = 'sanglier';
  const a = ANI.find(x => V2.iaNorm(x[0]) === n) || ANI.find(x => n && n.length > 3 && (V2.iaNorm(x[0]).includes(n) || n.includes(V2.iaNorm(x[0])))); return a ? a[0] : ''; }; // espèce inconnue : le chef choisit
V2.iaPrelev = () => { if (!isChiefAuthenticated()) return; V2.iaFeuille('Dicter plusieurs prélèvements', `<div class="ia-aide">Dicte ou écris tout d’un coup (touche le micro du clavier). Ex. : « Jean Martin au poste 7 un sanglier de 62 kilos, Paul au 3 un chevreuil bague 1245, et Marc une laie de 48 kilos. »</div><textarea id="ia-q" class="in" rows="4" placeholder="Les prélèvements de la battue…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaPrelevGo()">Analyser</button><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaPrelevGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o, 'Lecture des prélèvements…');
  const ctx = 'Espèces possibles : ' + (typeof ANI !== 'undefined' ? ANI.map(a => a[0]).join(', ') : 'Sanglier') + '\nChasseurs de l’équipe : ' + (s.hunters || []).filter(Boolean).map(h => hn(h)).join(', ') + '\nPostes du jour : ' + Object.entries(V2.iaSd().as || {}).filter(([, h]) => h).map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)); return (p ? p.numero : '') + ' = ' + V2.iaHn(hid); }).join(' ; ');
  const r = await V2.iaAppel('prelev', q, ctx); V2.iaPrelevRes(r, o); };
V2.iaCtxPrelev = () => 'Espèces possibles : ' + (typeof ANI !== 'undefined' ? ANI.map(a => a[0]).join(', ') : 'Sanglier') + '\nChasseurs de l’équipe : ' + (s.hunters || []).filter(Boolean).map(h => hn(h)).join(', ') + '\nPostes du jour : ' + Object.entries(V2.iaSd().as || {}).filter(([, h]) => h).map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)); return (p ? p.numero : '') + ' = ' + V2.iaHn(hid); }).join(' ; ');
V2.iaPrelevRes = (r, o) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; }
  let l = []; try { const m = String(r.texte).match(/\{[\s\S]*\}/); l = (JSON.parse(m ? m[0] : r.texte).prelevements || []).filter(x => x && typeof x === 'object').slice(0, 30); } catch (e) {}
  if (!l.length) { o.innerHTML = `<div class="ia-err">Je n’ai pas compris de prélèvement. Reformule en citant pour chacun : le tireur, l’animal, et si possible le poste et le poids.</div>`; return; }
  V2._iaPr = l.map(x => { const h = V2.iaTrouveH(x.tireur), p = V2.iaTrouveP(x.poste) || (h ? V2.iaPosteDe(h.id) : null); return { sp: V2.iaSp(x.espece), esp: String(x.espece || ''), hid: h ? String(h.id) : '', pid: p ? String(p.id) : '', w: String(x.poids || '').replace(',', '.').replace(/[^\d.]/g, ''), br: String(x.bague || '').trim(), lu: x.tireur || '' }; });
  V2.iaPrelevListe(); };
V2.iaPrelevListe = () => { const o = document.getElementById('ia-rep'); if (!o) return; const sd = V2.iaSd(), zp = (s.postes || []).filter(p => p && (!sd.zoneId || posteZones(p).map(String).includes(String(sd.zoneId)) || Object.keys(sd.as || {}).includes(String(p.id)))), H = (s.hunters || []).filter(Boolean);
  o.innerHTML = `<div class="ia-pr">${V2._iaPr.map((x, i) => `<div class="ia-pri"><div class="ia-prh"><b>${i + 1}</b><select onchange="V2._iaPr[${i}].sp=this.value"${x.sp ? '' : ' class="ia-manque"'}>${x.sp ? '' : `<option value="" selected>— Espèce à choisir${x.esp ? ' (« ' + E(x.esp) + ' »)' : ''} —</option>`}${(typeof ANI !== 'undefined' ? ANI : [['Sanglier', '']]).map(a => `<option ${a[0] === x.sp ? 'selected' : ''}>${E(a[0])}</option>`).join('')}</select><button type="button" aria-label="Retirer" onclick="V2._iaPr.splice(${i},1);V2.iaPrelevListe()">✕</button></div>
      <label>Tireur${x.lu && !x.hid ? ` <em>« ${E(x.lu)} » non trouvé</em>` : ''}<select onchange="V2._iaPr[${i}].hid=this.value;const p=V2.iaPosteDe(this.value);if(p){V2._iaPr[${i}].pid=String(p.id);V2.iaPrelevListe();}"><option value="">— Choisir —</option>${H.map(h => `<option value="${E(h.id)}" ${String(h.id) === x.hid ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}</select></label>
      <div class="ia-prg"><label>Poste<select onchange="V2._iaPr[${i}].pid=this.value"><option value="">—</option>${zp.map(p => `<option value="${E(p.id)}" ${String(p.id) === x.pid ? 'selected' : ''}>${E(posteCourt(p.numero))}</option>`).join('')}</select></label><label>Poids (kg)<input inputmode="decimal" value="${E(x.w)}" oninput="V2._iaPr[${i}].w=this.value"></label><label>Bague<input value="${E(x.br)}" oninput="V2._iaPr[${i}].br=this.value" autocapitalize="characters"></label></div></div>`).join('')}</div>
    ${V2._iaPr.length ? `<button type="button" class="lg-big" onclick="V2.iaPrelevOk()">✓ Enregistrer ${V2._iaPr.length} prélèvement${V2._iaPr.length > 1 ? 's' : ''}</button>` : ''}`; };
V2.iaPrelevOk = () => { if (!isChiefAuthenticated()) return; const l = V2._iaPr || []; if (l.some(x => !x.sp)) { alert('Choisis l’espèce de chaque prélèvement.'); return; } const sans = l.filter(x => !x.hid).length; if (sans && !confirm(sans + ' prélèvement(s) sans tireur. Enregistrer quand même ?')) return;
  const me = getCurrentHunter(), heure = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); if (!Array.isArray(s.kills)) s.kills = []; try { reviveDeletedDay(D, SESS); } catch (e) {}
  let src = 'A'; try { const g = gSources(); if (g && g[0]) src = g[0].id; } catch (e) {}
  l.forEach((x, i) => { const h = (s.hunters || []).find(y => String(y.id) === String(x.hid)), p = (s.postes || []).find(y => String(y.id) === String(x.pid)), a = typeof ANI !== 'undefined' ? ANI.find(z => z[0] === x.sp) : null, boar = x.sp === 'Sanglier';
    s.kills.push({ id: killId(), date: D, session: SESS, src: boar ? '' : src, sp: x.sp, code: a ? a[1] || '' : '', posteId: x.pid || '', hunterId: x.hid || '', poste: p ? `${p.numero} ${p.nom || ''}`.trim() : '', tireur: h ? hn(h) : '', w: x.w || '', br: boar ? '' : (x.br || ''), photo: '', declaredByRole: 'chief', declaredById: me ? String(me.id) : '', validated: true, validatedAt: heure, validatedBy: (typeof loggedHunterName !== 'undefined' && loggedHunterName) || 'Chef de battue', viaIA: true });
    if (boar && D >= (s.season || '1900-01-01') && D <= (s.seasonEnd || '2999-12-31')) s.boarSeasonTotal = (Number(s.boarSeasonTotal) || 0) + 1; });
  try { chiefEnsureSessionObj(); } catch (e) {} try { pushSharedChiefSliceNow(['battues', 'kills', 'boarSeasonTotal']); } catch (e) {} try { saveState({ immediate: true }); } catch (e) {} try { renderAll(); } catch (e) {} try { ChiefConsole.render(); } catch (e) {}
  V2.iaFerme(); V2.toast && V2.toast('✓ ' + l.length + ' prélèvement' + (l.length > 1 ? 's' : '') + ' enregistré' + (l.length > 1 ? 's' : '')); };
// accès : carte « Assistant » sous Mon Carnet d'Or, et bouton ✨ dans La Cabane
(() => { const h0 = V2.apHome; V2.apHome = (...a) => h0(...a) + `<button type="button" onclick="V2.iaOuvrir()" class="ia-home"><span class="ia-ico">✨</span><span><b>Flair IA</b><small>Parle-lui directement : une question, un message${'${CHEF}'}</small></span><span aria-hidden="true">›</span></button>`.replace('${CHEF}', isChiefAuthenticated() ? ', la battue, les prélèvements' : ''); })();
false && setInterval(() => { try { const t = document.getElementById('cab-txt'); if (!t || document.getElementById('cab-ia')) return; /* v462 : ✨ rangé dans le menu + */ const b = document.createElement('button'); b.type = 'button'; b.id = 'cab-ia'; b.className = 'cab-ia'; b.setAttribute('aria-label', 'Aide à la rédaction'); b.textContent = '✨'; b.onclick = () => V2.iaRedige(t.value, 'cab-txt'); t.parentNode.insertBefore(b, t); } catch (e) {} }, 900);

// ===== v455 : préparer toute la battue à la voix (chef) =====
V2.iaHeure = t => { const m = String(t || '').match(/(\d{1,2})\s*[h:]\s*(\d{0,2})/i); if (!m) return ''; const h = +m[1], mi = +(m[2] || 0); return h < 24 && mi < 60 ? String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0') : ''; };
V2.iaZone = n => { const x = V2.iaNorm(n); if (!x) return null; const zs = (typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || [])); return zs.find(z => V2.iaNorm(z.nom) === x) || zs.find(z => V2.iaNorm(z.nom).includes(x) || x.includes(V2.iaNorm(z.nom))) || null; };
V2.iaLigne = n => { const x = V2.iaNorm(n); if (!x) return null; const ls = (s.zones || []).flatMap(V2.lgDe); return ls.find(l => V2.iaNorm(l.nom) === x) || ls.find(l => V2.iaNorm(l.nom).includes(x) || x.includes(V2.iaNorm(l.nom))) || null; };
V2.iaBattue = () => { if (!isChiefAuthenticated()) return; V2.iaFeuille('Préparer la battue à la voix', `<div class="ia-aide">Dis tout d’un coup (micro du clavier). Ex. : « Battue samedi matin sur La Coume, chef Rémi, secrétaire Paul. Présents Jean, Marc et Luc. Jean au poste 7, Marc au 3, Luc et Pierre aux chiens. Chef de la ligne du Col : Jean. Début 8 h 30, fin 12 h. »</div><textarea id="ia-q" class="in" rows="5" placeholder="La battue…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaBattueGo()">Analyser</button><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaBattueGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o, 'Préparation du carnet…');
  const j = new Date(), jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const ctx = 'Date du jour : ' + jours[j.getDay()] + ' ' + toIsoLocal(j) + '\nZones : ' + (typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || [])).map(z => z.nom).join(', ') + '\nLignes de postes : ' + ((s.zones || []).flatMap(z => V2.lgDe(z).map(l => l.nom + ' (' + z.nom + ')')).join(', ') || 'aucune') + '\nChasseurs : ' + (s.hunters || []).filter(h => h && !h.isGuest).map(h => hn(h)).join(', ') + '\nPostes : ' + V2.lgTri((s.postes || []).filter(Boolean)).map(p => posteCourt(p.numero)).join(', ');
  const r = await V2.iaAppel('battue', q, ctx); V2.iaBattueRes(r, o); };
V2.iaCtxBattuePrep = () => { const j = new Date(), jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']; return 'Date du jour : ' + jours[j.getDay()] + ' ' + toIsoLocal(j) + '\nZones : ' + (typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || [])).map(z => z.nom).join(', ') + '\nLignes de postes : ' + ((s.zones || []).flatMap(z => V2.lgDe(z).map(l => l.nom + ' (' + z.nom + ')')).join(', ') || 'aucune') + '\nChasseurs : ' + (s.hunters || []).filter(h => h && !h.isGuest).map(h => hn(h)).join(', ') + '\nPostes : ' + V2.lgTri((s.postes || []).filter(Boolean)).map(p => posteCourt(p.numero)).join(', '); };
V2.iaBattueRes = (r, o) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; }
  let x = null; try { const m = String(r.texte).match(/\{[\s\S]*\}/); x = JSON.parse(m ? m[0] : r.texte); } catch (e) {}
  if (!x || typeof x !== 'object') { o.innerHTML = `<div class="ia-err">Je n’ai pas compris. Reformule en citant la zone, les présents et qui est à quel poste.</div>`; return; }
  const H = n => { const h = V2.iaTrouveH(n); return h ? String(h.id) : ''; }, arr = v => Array.isArray(v) ? v : (v ? [v] : []);
  const B = { date: /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) ? x.date : D, sess: /apr/i.test(String(x.seance || '')) ? '2' : /mat/i.test(String(x.seance || '')) ? '1' : SESS,
    zid: (V2.iaZone(x.zone) || {}).id || '', zoneLue: x.zone || '', chef: H(x.chef), chefLu: x.chef || '', secr: H(x.secretaire), secrLu: x.secretaire || '', debut: V2.iaHeure(x.debut), fin: V2.iaHeure(x.fin), cloture: V2.iaHeure(x.cloture), consignes: String(x.consignes || '').slice(0, 500),
    postes: arr(x.postes).map(y => ({ hid: H(y && y.tireur), lu: (y && y.tireur) || '', pid: ((V2.iaTrouveP(y && y.poste)) || {}).id || '' })).filter(y => y.hid || y.pid),
    trac: arr(x.traqueurs).map(n => ({ hid: H(n), lu: n })), cl: arr(x.chefsLigne).map(y => ({ lid: ((V2.iaLigne(y && y.ligne)) || {}).id || '', hid: H(y && y.tireur), lu: (y && y.ligne) || '' })).filter(y => y.lid || y.hid),
    pres: [], abs: arr(x.absents).map(H).filter(Boolean), nonTrouves: [] };
  const P = new Set(arr(x.presents).map(H).filter(Boolean)); B.postes.forEach(y => y.hid && P.add(y.hid)); B.trac.forEach(y => y.hid && P.add(y.hid)); B.cl.forEach(y => y.hid && P.add(y.hid)); if (B.chef) P.add(B.chef); B.pres = [...P].filter(h => !B.abs.includes(h));
  B.nonTrouves = [...new Set([...arr(x.presents), ...B.postes.filter(y => !y.hid && y.lu).map(y => y.lu), ...B.trac.filter(y => !y.hid).map(y => y.lu)].filter(n => n && !H(n)))];
  V2._iaB = B; V2.iaBattueListe(); };
V2.iaBattueListe = () => { const o = document.getElementById('ia-rep'), B = V2._iaB; if (!o || !B) return; const HS = (s.hunters || []).filter(Boolean), hsel = (v, f) => `<select onchange="${f}"><option value="">—</option>${HS.map(h => `<option value="${E(h.id)}" ${String(h.id) === String(v) ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}</select>`;
  const zs = typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || []), ps = V2.lgTri((s.postes || []).filter(p => p && (!B.zid || posteZones(p).map(String).includes(String(B.zid)) || p.ligneId)));
  o.innerHTML = `<div class="ia-bt">
    <div class="ia-prg"><label>Date<input type="date" value="${E(B.date)}" onchange="V2._iaB.date=this.value"></label><label>Séance<select onchange="V2._iaB.sess=this.value"><option value="1" ${B.sess === '1' ? 'selected' : ''}>Matin</option><option value="2" ${B.sess === '2' ? 'selected' : ''}>Après-midi</option></select></label><label>Zone${B.zoneLue && !B.zid ? ` <em>« ${E(B.zoneLue)} » ?</em>` : ''}<select onchange="V2._iaB.zid=this.value;V2.iaBattueListe()"><option value="">—</option>${zs.map(z => `<option value="${E(z.id)}" ${String(z.id) === String(B.zid) ? 'selected' : ''}>${E(z.nom)}</option>`).join('')}</select></label></div>
    <div class="ia-prg2"><label>Chef de battue${B.chefLu && !B.chef ? ` <em>« ${E(B.chefLu)} » ?</em>` : ''}${hsel(B.chef, 'V2._iaB.chef=this.value')}</label><label>Secrétaire${B.secrLu && !B.secr ? ` <em>« ${E(B.secrLu)} » ?</em>` : ''}${hsel(B.secr, 'V2._iaB.secr=this.value')}</label></div>
    <div class="ia-prg"><label>Début<input type="time" value="${E(B.debut)}" onchange="V2._iaB.debut=this.value"></label><label>Fin<input type="time" value="${E(B.fin)}" onchange="V2._iaB.fin=this.value"></label><label>Clôture<input type="time" value="${E(B.cloture)}" onchange="V2._iaB.cloture=this.value"></label></div>
    <div class="ia-sec">Présents (${B.pres.length})</div><div class="ia-chips">${B.pres.map((h, i) => `<span>${E(V2.iaHn(h))}<button type="button" aria-label="Retirer" onclick="V2._iaB.pres.splice(${i},1);V2.iaBattueListe()">✕</button></span>`).join('') || '<em>aucun</em>'}</div>
    ${B.nonTrouves.length ? `<div class="ia-warn">Non trouvés dans l’équipe : ${B.nonTrouves.map(n => '« ' + E(n) + ' »').join(', ')}. Ajoute-les à la main dans le carnet.</div>` : ''}
    <div class="ia-sec">Postes (${B.postes.length})</div>${B.postes.map((y, i) => `<div class="ia-prg2"><label>Poste<select onchange="V2._iaB.postes[${i}].pid=this.value"><option value="">—</option>${ps.map(p => `<option value="${E(p.id)}" ${String(p.id) === String(y.pid) ? 'selected' : ''}>${E(posteCourt(p.numero))}</option>`).join('')}</select></label><label>Chasseur${y.lu && !y.hid ? ` <em>« ${E(y.lu)} » ?</em>` : ''}${hsel(y.hid, `V2._iaB.postes[${i}].hid=this.value`)}</label></div>`).join('') || '<em class="ia-vide">aucun poste dicté</em>'}
    ${B.trac.length ? `<div class="ia-sec">Traqueurs (${B.trac.length})</div><div class="ia-chips">${B.trac.map(y => `<span>${E(y.hid ? V2.iaHn(y.hid) : '« ' + y.lu + ' » ?')}</span>`).join('')}</div>` : ''}
    ${B.cl.length ? `<div class="ia-sec">Chefs de ligne</div><div class="ia-chips">${B.cl.map(y => { const t = y.lid && V2.lgTrouve(y.lid); return `<span>${E(t ? t.l.nom : '« ' + y.lu + ' » ?')} : ${E(y.hid ? V2.iaHn(y.hid) : '?')}</span>`; }).join('')}</div>` : ''}
    ${B.consignes ? `<label class="ia-lab">Consignes<textarea class="in" rows="2" oninput="V2._iaB.consignes=this.value">${E(B.consignes)}</textarea></label>` : ''}
    <button type="button" class="lg-big" onclick="V2.iaBattueOk()">✓ Remplir le carnet de battue</button><div class="ia-note">Le carnet est rempli en brouillon : tu vérifies, puis « Enregistrer &amp; publier ».</div></div>`; };
V2.iaBattueOk = () => { const B = V2._iaB; if (!B || !isChiefAuthenticated()) return; const CC = ChiefConsole;
  try { if (B.date && B.date !== D) D = B.date; if (B.sess !== SESS) SESS = B.sess; } catch (e) {}
  const obj = chiefEnsureSessionObj(); if (B.zid) { try { CC.setZone(B.zid); } catch (e) {} }
  const f = (k, v) => { if (v) { try { CC.draftCarnetField(k, v); } catch (e) { obj[k] = v; } } };
  f('chefBattue', B.chef ? V2.iaHn(B.chef) : ''); f('secretaireBattue', B.secr ? V2.iaHn(B.secr) : ''); f('heureDebutTraque', B.debut); f('heureFinTraque', B.fin); f('heureCloture', B.cloture); f('consignes', B.consignes);
  B.pres.forEach(hid => { const h = (s.hunters || []).find(x => String(x.id) === String(hid)); if (h && !isHunterPresentForDate(h, D, SESS)) { try { CC.togglePresence(hid); } catch (e) {} } });
  B.postes.forEach(y => { if (y.pid && y.hid) { try { CC.assignPost(y.pid, y.hid); } catch (e) {} } });
  const o2 = chiefEnsureSessionObj(); if (!Array.isArray(o2.trackers)) o2.trackers = []; const z = (s.zones || []).find(x => String(x.id) === String(o2.zoneId || '')); let c = [42.675, 2.31]; try { if (z && z.pts && z.pts.length > 2) c = getPolygonCenter(z.pts); } catch (e) {}
  B.trac.filter(y => y.hid && !o2.trackers.some(t => String(t.hunterId) === String(y.hid))).forEach((y, i) => o2.trackers.push({ id: 'tr_' + Date.now() + '_' + i, hunterId: String(y.hid), zoneId: String(o2.zoneId || ''), label: 'Traqueur principal', lat: +(+c[0] + i * 0.00025).toFixed(6), lng: +(+c[1] + i * 0.00025).toFixed(6), radius: 150 }));
  if (B.trac.length) o2._trackersUpdatedAt = Date.now();
  B.cl.forEach(y => { if (y.lid && y.hid) V2.lgChefSet(y.lid, y.hid); });
  try { persistLocalStateNow(); } catch (e) {} try { saveState({ immediate: true }); } catch (e) {}
  V2.iaFerme(); try { go('chef'); CC.setTab('carnet'); } catch (e) {} try { renderAll(); } catch (e) {} V2.toast && V2.toast('✓ Carnet rempli : vérifie puis « Enregistrer & publier »'); };
// accès : menu de l'assistant et haut du carnet de battue
// (v456 : plus de catégories, une seule zone de texte)

// ===== v457 : parler directement à l'assistant (touche micro) =====
V2.iaMicStop = () => { clearTimeout(V2._iaMicT); V2._iaVoulu = true; try { V2._iaRec && V2._iaRec.stop(); } catch (e) {} };
/* v463 : on laisse le temps de commencer à parler (8 s), puis 1,8 s de silence après la dernière parole ; si le téléphone coupe tout seul, on relance l'écoute (jusqu'à 60 s) */
V2.iaMic = (cible, fin) => { const R = window.SpeechRecognition || window.webkitSpeechRecognition, x = document.getElementById(cible || 'ia-q'), b = document.getElementById('ia-mic');
  if (!R) { if (x) x.focus(); const r = document.getElementById('ia-rep'); if (r) r.innerHTML = '<div class="ia-warn">Sur ce téléphone, touche la case puis le micro du clavier pour dicter.</div>'; return; }
  if (V2._iaRec) { V2.iaMicStop(); return; }
  const base = x ? x.value.trim() : '', lbl = t => { if (b) { const sp = b.querySelector('span'); if (sp) sp.textContent = t; } };
  const t0 = Date.now(); let deja = '', parle = false, dernier = 0, erreur = false; V2._iaVoulu = false;
  const attente = ms => { clearTimeout(V2._iaMicT); V2._iaMicT = setTimeout(V2.iaMicStop, ms); };
  const ecrire = txt => { if (x) x.value = [base, deja, txt].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(); };
  const lancer = () => { const rec = new R(); V2._iaRec = rec; rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
    let morceau = '';
    rec.onresult = ev => { let t = ''; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; morceau = t.trim(); ecrire(morceau); if (morceau) { parle = true; dernier = Date.now(); attente(1800); } };
    rec.onerror = ev => { const e = String(ev && ev.error || ''), r = document.getElementById('ia-rep');
      if (/not-allowed|service-not-allowed|audio-capture/.test(e)) { erreur = true; if (r) r.innerHTML = '<div class="ia-warn">Le micro n’est pas autorisé pour l’appli : utilise le micro du clavier dans la case.</div>'; }
      else if (/network/.test(e)) { erreur = true; if (r) r.innerHTML = '<div class="ia-warn">Pas de réseau pour la reconnaissance vocale.</div>'; } };
    rec.onend = () => { if (morceau) deja = [deja, morceau].filter(Boolean).join(' ');
      const encore = !V2._iaVoulu && !erreur && Date.now() - t0 < 60000 && (!parle || Date.now() - dernier < 1800);
      if (encore) { try { lancer(); return; } catch (e) {} }
      clearTimeout(V2._iaMicT); V2._iaRec = null; if (b) b.classList.remove('on'); lbl('Toucher pour parler');
      if (x && x.value.trim() && x.value.trim() !== base && typeof fin === 'function') fin(); };
    rec.start(); };
  if (b) b.classList.add('on'); lbl('J’écoute… parle, puis touche pour finir'); attente(8000);
  try { lancer(); } catch (e) { V2._iaRec = null; if (b) b.classList.remove('on'); if (x) x.focus(); } };
V2.iaMicBtn = fin => `<button type="button" id="ia-mic" class="vx-mic ia-mic" onclick="V2.iaMic('ia-q',${fin})" aria-label="Parler à Flair IA">${V2.vxIco || '🎤'}<span>Toucher pour parler</span></button>`;
// la feuille principale : gros bouton micro, envoi automatique à la fin de la phrase
(() => { const o0 = V2.iaOuvrir; V2.iaOuvrir = (ecoute) => { o0(); const t = document.getElementById('ia-q'); if (t) { t.insertAdjacentHTML('beforebegin', V2.iaMicBtn('V2.iaAutoGo')); t.rows = 2; t.placeholder = 'Ou écris ta demande…'; }
  if (ecoute) setTimeout(() => V2.iaMic('ia-q', V2.iaAutoGo), 250); }; })();
// mêmes micros dans « Préparer la battue » et « Dicter plusieurs prélèvements »
(() => { const b0 = V2.iaBattue, p0 = V2.iaPrelev; const add = go => { const t = document.getElementById('ia-q'); if (t && !document.getElementById('ia-mic')) t.insertAdjacentHTML('beforebegin', V2.iaMicBtn(go)); };
  V2.iaBattue = () => { b0(); add('V2.iaBattueGo'); }; V2.iaPrelev = () => { p0(); add('V2.iaPrelevGo'); }; })();
V2.iaFerme = (f0 => () => { V2.iaMicStop(); f0(); })(V2.iaFerme);
// raccourci micro sur la carte « Assistant » de l'accueil
(() => { const h0 = V2.apHome; V2.apHome = (...a) => h0(...a).replace('<span aria-hidden="true">›</span></button>', '<span class="ia-hmic" role="button" aria-label="Parler à Flair IA" onclick="event.stopPropagation();V2.iaOuvrir(true)">' + (V2.vxIco || '🎤') + '</span></button>'); })();

// ===== v458 : créer les chasseurs à partir d'une photo du listing (carnet manuscrit, tableau…) =====
V2.ilReduit = f => new Promise((ok, ko) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const M = 1800, k = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.82)); }; im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('photo illisible')); }; im.src = u; });
V2.iaListing = () => { if (!isChiefAuthenticated()) return; V2.iaFeuille('Créer les chasseurs depuis une photo', `<div class="ia-aide">Prends en photo le listing de l’équipe (carnet, tableau, feuille), <b>bien à plat, une page par photo</b>, avec de la lumière. Flair IA relève les noms, mails, téléphones, adresses et numéros de permis. Tu vérifies tout avant de créer.</div>
  <button type="button" class="lg-big" onclick="V2.ilChoisir(true)">📷 Prendre la photo</button><button type="button" onclick="V2.ilChoisir(false)">🖼 Choisir des photos</button><div id="ia-rep" class="ia-rep"></div>`); V2._il = []; };
V2.ilChoisir = cam => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.setAttribute('capture', 'environment'); else i.multiple = true; i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { const fs = [...(i.files || [])].slice(0, 6); i.remove(); if (fs.length) V2.ilLire(fs); }; i.click(); };
V2.ilLire = async fs => { const o = document.getElementById('ia-rep'); if (!o) return; const m = V2.mes(); if (!m || !m.s) { o.innerHTML = '<div class="ia-err">Connecte-toi avec ton adresse mail et ton code pour utiliser Flair IA.</div>'; return; }
  let n = 0; for (const f of fs) { n++; V2.iaAttente(o, 'Lecture de la photo ' + n + (fs.length > 1 ? ' / ' + fs.length : '') + '… (jusqu’à une minute)');
    let img; try { img = await V2.ilReduit(f); } catch (e) { continue; }
    let r = await V2.wcall('/ia-image', { s: m.s, image: img, contexte: (s.name || '') + ' · ' + (s.commune || '') }); if (r && r.error === 'clé refusée') r = { error: 'Flair IA arrive bientôt (mise à jour du serveur en attente).' };
    if (!r || !r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc((r && r.error) || 'serveur injoignable')}</div>`; if (!V2._il.length) return; else break; }
    try { const t = String(r.texte).match(/\{[\s\S]*\}/); const l = (JSON.parse(t ? t[0] : r.texte).chasseurs || []).filter(x => x && (x.nom || x.prenom)); V2._il = V2._il.concat(l.map(V2.ilNet)); } catch (e) {} }
  if (!V2._il.length) { o.innerHTML = '<div class="ia-err">Je n’ai trouvé aucun nom sur la photo. Reprends-la bien à plat, avec de la lumière, une page à la fois.</div>'; return; }
  V2.ilListe(); };
V2.ilNet = x => { const t = v => String(v == null ? '' : v).trim().slice(0, 120), mail = t(x.email).toLowerCase().replace(/\s+/g, ''), tel = t(x.telephone).replace(/[^\d+ ]/g, '').trim();
  const nom = t(x.nom).toUpperCase(), prenom = t(x.prenom).replace(/\b\w/g, c => c.toUpperCase());
  const deja = (s.hunters || []).find(h => h && ((mail && String(h.email || '').toLowerCase() === mail) || (V2.iaNorm(h.nom) === V2.iaNorm(nom) && V2.iaNorm(h.prenom) === V2.iaNorm(prenom))));
  return { prenom, nom, email: /@/.test(mail) ? mail : '', telephone: tel, adresse: t(x.adresse), permis: t(x.permis), assurance: t(x.assurance), role: t(x.role), doute: !!x.doute || (mail && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(mail)), deja: deja ? hn(deja) : '', on: !deja }; };
V2.ilListe = () => { const o = document.getElementById('ia-rep'); if (!o) return; const L0 = V2._il, nb = L0.filter(x => x.on).length;
  const ch = (i, k, ph, t) => `<input ${t ? `type="${t}" ` : ''}value="${E(L0[i][k])}" placeholder="${ph}" oninput="V2._il[${i}].${k}=this.value">`;
  o.innerHTML = `<div class="ia-sec">${L0.length} personne${L0.length > 1 ? 's' : ''} trouvée${L0.length > 1 ? 's' : ''} · vérifie et corrige</div><div class="il-l">${L0.map((x, i) => `<div class="il-c${x.on ? '' : ' off'}${x.doute ? ' doute' : ''}"><label class="il-h"><input type="checkbox" ${x.on ? 'checked' : ''} onchange="V2._il[${i}].on=this.checked;V2.ilListe()"><b>${E((x.prenom + ' ' + x.nom).trim() || '?')}</b>${x.deja ? `<em>déjà dans l’équipe (${E(x.deja)})</em>` : x.doute ? '<em>à vérifier</em>' : ''}</label>
    ${x.on ? `<div class="il-g">${ch(i, 'prenom', 'Prénom')}${ch(i, 'nom', 'NOM')}${ch(i, 'email', 'Adresse mail', 'email')}${ch(i, 'telephone', 'Téléphone', 'tel')}${ch(i, 'adresse', 'Adresse')}${ch(i, 'permis', 'N° de permis')}</div>` : ''}</div>`).join('')}</div>
    <button type="button" onclick="V2.ilChoisir(true)">📷 Ajouter une autre page</button>${nb ? `<button type="button" class="lg-big" onclick="V2.ilCreer()">✓ Créer ${nb} chasseur${nb > 1 ? 's' : ''}</button>` : ''}`; };
V2.ilCreer = async () => { if (!isChiefAuthenticated()) return; const l = (V2._il || []).filter(x => x.on && (x.nom || x.prenom)); if (!l.length) return; if (!Array.isArray(s.hunters)) s.hunters = [];
  const pris = new Set((s.hunters || []).map(h => String(h.identifiant || h.login || '').toLowerCase())), crees = [];
  l.forEach((x, i) => { const prenom = x.prenom.trim(), nom = x.nom.trim().toUpperCase(); let base = `${stripAccents(prenom)}.${stripAccents(nom)}`.toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '') || ('chasseur' + i), log = base, k = 2; while (pris.has(log)) log = base + (k++); pris.add(log);
    const pin = String(Math.floor(1000 + Math.random() * 9000)), h = { id: 'h_' + (Date.now() + i), prenom, nom, identifiant: log, pin, role: 'Traqueur et posté', /* v521 : jamais chef d'après une photo */ commune: s.commune || communeDefaut(), telephone: x.telephone.trim(), email: x.email.trim().toLowerCase(), adresse: x.adresse.trim(), permis: x.permis.trim(), permisDate: '', assurance: x.assurance.trim(), validationSaison: '', renouv: '', present: false, presentByDate: {}, viaPhoto: true };
    s.hunters.push(h); crees.push(h); });
  try { s.updatedAt = Date.now(); persistLocalStateNow(); } catch (e) {} try { syncNow(); } catch (e) {} try { saveState({ immediate: true }); } catch (e) {} try { renderLoginSelect(); renderAll(); ChiefConsole.render(); } catch (e) {}
  const o = document.getElementById('ia-rep'); if (o) o.innerHTML = `<div class="ia-txt">✓ ${crees.length} chasseur${crees.length > 1 ? 's' : ''} créé${crees.length > 1 ? 's' : ''}. Recherche de ceux qui utilisent déjà Carnet d’Or…</div>`;
  // ceux déjà inscrits ailleurs gardent leur code habituel
  const a = V2.hcAuth && V2.hcAuth(), gardent = new Set();
  if (a) for (const h of crees) { if (!/@/.test(h.email) && String(h.telephone).replace(/\D/g, '').length < 9) continue; try { const x = await V2.wcall('/deja-connu', { ...a, email: h.email, tel: h.telephone, prenom: h.prenom, nom: h.nom }); if (x && x.ok && x.connu) { gardent.add(String(h.id)); setTimeout(async () => { try { await V2.wcall('/lier-code', { ...a, id: String(h.id) }); } catch (e) {} }, 3000); } } catch (e) {} }
  V2._ilCodes = crees.map(h => `${h.prenom} ${h.nom} : ` + (gardent.has(String(h.id)) ? 'garde son code habituel (déjà inscrit)' : `identifiant ${h.identifiant} · code ${h.pin}`)).join('\n');
  if (o) o.innerHTML = `<div class="ia-txt">✓ <b>${crees.length} chasseur${crees.length > 1 ? 's' : ''} créé${crees.length > 1 ? 's' : ''}</b>${gardent.size ? ` · ${gardent.size} déjà dans Carnet d’Or (ils gardent leur code)` : ''}. Voici les codes à donner :</div><pre class="il-codes">${V2.esc(V2._ilCodes)}</pre><div class="ia-row"><button type="button" class="lg-big" onclick="V2._iaTxt=V2._ilCodes;V2.iaCopier()">📋 Copier les codes</button><button type="button" onclick="V2.iaFerme()">Terminé</button></div>`;
  V2.toast && V2.toast('✓ ' + crees.length + ' chasseurs créés'); };
// accès : bouton au-dessus du formulaire « Ajouter un chasseur » (onglet Équipe du chef) et dans l'assistant
setInterval(() => { try { const f = document.getElementById('c-hpre'); const fo = f && f.closest('form'); if (!fo || document.getElementById('il-btn') || !isChiefAuthenticated()) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'il-btn'; b.className = 'btn btn-soft w-full text-sm py-2.5 ia-btn'; b.style.marginBottom = '8px'; b.textContent = '📷 Créer les chasseurs depuis une photo du listing'; b.onclick = V2.iaListing; fo.parentNode.insertBefore(b, fo); } catch (e) {} }, 900);
(() => { const o0 = V2.iaOuvrir; V2.iaOuvrir = (...a) => { o0(...a); if (!isChiefAuthenticated()) return; const ex = document.querySelector('#ia-feuille .ia-ex'); if (ex) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '📷 Créer les chasseurs depuis une photo du listing'; b.onclick = V2.iaListing; ex.insertBefore(b, ex.firstChild); } }; })();

// ===== v459 : mon bilan de saison, le vent à mon poste, bilan pour l'assemblée générale, lire un document en photo =====
V2.iaCompte = l => { const c = {}; l.forEach(x => { if (x) c[x] = (c[x] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([a, n]) => n + ' ' + a).join(', ') || 'aucun'; };
V2.iaRendu = (o, r, titre) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; } V2._iaTxt = String(r.texte).replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '');
  o.innerHTML = (titre ? `<div class="ia-moi">${V2.esc(titre)}</div>` : '') + `<div class="ia-txt">${V2.iaTexteHtml(V2._iaTxt)}</div><div class="ia-row"><button type="button" onclick="V2.iaCopier()">📋 Copier</button><button type="button" onclick="try{navigator.share({text:V2._iaTxt})}catch(e){V2.iaCopier()}">↗ Partager</button></div>`; };
V2.iaSortie = q => { V2.iaFerme(); V2.iaOuvrir(); const t = document.getElementById('ia-q'); if (t) t.value = ''; const o = document.getElementById('ia-rep'); if (o) V2.iaAttente(o); return o; };
// 1) mon bilan de saison (chasseur)
V2.iaBilan = async (q, o) => { o = o || V2.iaSortie(); const me = getCurrentHunter(); if (!me) return; try { if (!V2.ap.ready) await V2.apLoad(); } catch (e) {}
  const cur = V2.apCur ? V2.apCur() : [], pr = cur.flatMap(x => x.prises || []), bat = (V2.apBattue ? V2.apBattue() : []).filter(k => k.date >= V2.apDebut()), sais = V2.apSeason(V2.apToday());
  const prec = (V2.ap.list || []).filter(x => V2.apSeason(x.date) === sais - 1).flatMap(x => x.prises || []), batPrec = (V2.apBattue ? V2.apBattue() : []).filter(k => V2.apSeason(k.date) === sais - 1);
  const gros = [...pr.map(a => ({ sp: a.sp, w: +a.poids || 0, d: '' })), ...bat.map(k => ({ sp: k.sp, w: +k.w || 0 }))].sort((a, b) => b.w - a.w)[0];
  const ctx = ['Chasseur : ' + hn(me), 'Saison ' + sais + '-' + (sais + 1), 'Sorties seul (approche, affût) : ' + cur.length, 'Prélèvements seul : ' + V2.iaCompte(pr.map(a => a.sp)), 'Prélèvements en battue : ' + V2.iaCompte(bat.map(k => k.sp)), 'Battues avec prélèvement : ' + new Set(bat.map(k => k.date)).size,
    gros && gros.w ? 'Plus gros animal : ' + gros.sp + ' de ' + gros.w + ' kg' : '', 'Saison précédente : seul ' + V2.iaCompte(prec.map(a => a.sp)) + ' · en battue ' + V2.iaCompte(batPrec.map(k => k.sp)),
    'Notes de sorties : ' + cur.filter(x => x.note).slice(0, 8).map(x => x.date + ' ' + (x.lieu ? '(' + x.lieu + ') ' : '') + x.note.slice(0, 140)).join(' | ')].filter(Boolean).join('\n');
  V2.iaRendu(o, await V2.iaAppel('bilan', q || 'Fais mon bilan de saison.', ctx), q); };
// 2) le vent à mon poste
V2.iaVent = async (q, o) => { o = o || V2.iaSortie(); const me = getCurrentHunter(); let p = null; try { p = me ? getMyTodayPost(me.id, getSessionData(D, SESS)) : null; } catch (e) {}
  let pos = p && isFinite(+p.lat) ? [+p.lat, +p.lng] : null, ou = p ? 'son poste du jour (' + p.numero + ')' : '';
  if (!pos) { try { const g = await new Promise((ok, ko) => navigator.geolocation.getCurrentPosition(ok, ko, { timeout: 7000, maximumAge: 60000 })); pos = [g.coords.latitude, g.coords.longitude]; ou = 'sa position actuelle'; } catch (e) {} }
  if (!pos && isFinite(+s.weatherLat)) { pos = [+s.weatherLat, +s.weatherLng]; ou = 'le point météo de l’équipe'; }
  if (!pos) { o.innerHTML = '<div class="ia-err">Je ne connais pas ta position : active la localisation ou attends d’être placé à un poste.</div>'; return; }
  let w = null; try { w = await V2.ventGet(pos[0], pos[1]); } catch (e) {} if (!w) { o.innerHTML = '<div class="ia-err">Impossible d’avoir le vent pour le moment (réseau ?).</div>'; return; }
  const sous = (w.d + 180) % 360, card = d => (V2.ventCard ? V2.ventCard(d) : Math.round(d) + '°');
  const voisins = (s.postes || []).filter(x => x && x !== p && isFinite(+x.lat)).map(x => { const dy = (+x.lat - pos[0]) * 111320, dx = (+x.lng - pos[1]) * 111320 * Math.cos(pos[0] * Math.PI / 180), dist = Math.hypot(dx, dy), b = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360; return { n: x.numero, dist, b }; }).filter(v => v.dist < 600).sort((a, b) => a.dist - b.dist).slice(0, 5);
  const ctx = ['Position : ' + ou + (p && p.ligneId && V2.lgTrouve(p.ligneId) ? ', ' + V2.lgTrouve(p.ligneId).l.nom : ''), 'Vent : vient du ' + card(w.d) + ' (' + Math.round(w.d) + '°), ' + Math.round(w.v) + ' km/h, rafales ' + Math.round(w.r || 0) + ' km/h', 'Son odeur part vers le ' + card(sous), 'Heure : ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), 'Relief : montagne (Pyrénées-Orientales)',
    voisins.length ? 'Postes voisins : ' + voisins.map(v => v.n + ' à ' + Math.round(v.dist) + ' m vers le ' + card(v.b)).join(' ; ') : ''].filter(Boolean).join('\n');
  V2.iaRendu(o, await V2.iaAppel('vent', q || 'Comment joue le vent à mon poste ?', ctx), q);
  if (V2.ventOuvrir) o.insertAdjacentHTML('beforeend', '<button type="button" class="lg-big" onclick="V2.iaFerme();V2.ventOuvrir()">🧭 Voir le vent sur la carte</button>'); };
// 3) bilan de fin de saison pour l'assemblée générale (chef)
V2.iaAG = async (q, o) => { if (!isChiefAuthenticated()) return V2.iaBilan(q, o); o = o || V2.iaSortie(); const d0 = s.season || (V2.apSeason(V2.apToday()) + '-08-15'), d1 = s.seasonEnd || '2999-12-31';
  const ses = []; Object.entries(s.battues || {}).forEach(([d, b]) => { if (d < d0 || d > d1) return; Object.entries((b && b.sessions) || {}).forEach(([sn, x]) => { if (x && (Object.values(x.as || {}).some(Boolean) || x.published || x.savedAt)) ses.push({ d, sn, x }); }); });
  const part = ses.map(({ d, sn }) => (s.hunters || []).filter(h => { try { return isHunterPresentForDate(h, d, sn); } catch (e) { return false; } }).length).filter(n => n > 0);
  const K = (s.kills || []).filter(k => k && k.date >= d0 && k.date <= d1), inc = ses.flatMap(({ d, x }) => (x.incidents || []).map(i => d + ' : ' + (i && (i.txt || i.texte || i.note || i.type) || ''))).filter(t => t.length > 14);
  const plan = (s.tags || []).filter(Boolean).map(t => { const att = gSources().map(src => [src.nom, gAttr(t, src.id)]).filter(x => x[1]), fait = K.filter(k => String(k.code || '') === String(t.c)).length, tot = att.reduce((a, x) => a + x[1], 0); return `${t.l || t.c} (${t.c}) : attribué ${tot}${att.length > 1 ? ' [' + att.map(x => x[0] + ' ' + x[1]).join(', ') + ']' : ''}, réalisé ${fait}, reste ${Math.max(0, tot - fait)}`; });
  const tir = {}; K.forEach(k => { if (k.tireur) tir[k.tireur] = (tir[k.tireur] || 0) + 1; }); const top = Object.entries(tir).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, c]) => n + ' (' + c + ')').join(', ');
  const ctx = ['Association : ' + (s.name || '') + ' · ' + (s.commune || ''), 'Saison : ' + (s.seasonLabel || (d0.slice(0, 4) + '-' + (+d0.slice(0, 4) + 1))) + ' (du ' + d0 + (d1 < '2999' ? ' au ' + d1 : '') + ')', 'Battues (séances) : ' + ses.length + ' · jours : ' + new Set(ses.map(x => x.d)).size, part.length ? 'Participation moyenne : ' + Math.round(part.reduce((a, b) => a + b, 0) / part.length) + ' chasseurs (max ' + Math.max(...part) + ')' : '', 'Chasseurs dans l’équipe : ' + (s.hunters || []).filter(h => h && !h.isGuest).length, 'Tableau de chasse : ' + V2.iaCompte(K.map(k => k.sp)) + ' (total ' + K.length + ')', plan.length ? 'Plan de chasse :\n- ' + plan.join('\n- ') : '', top ? 'Tireurs les plus heureux : ' + top : '', 'Incidents signalés : ' + (inc.length ? inc.slice(0, 10).join(' ; ') : 'aucun')].filter(Boolean).join('\n');
  V2.iaRendu(o, await V2.iaAppel('ag', q || 'Rédige le bilan de fin de saison pour l’assemblée générale.', ctx), q);
  o.insertAdjacentHTML('beforeend', '<button type="button" onclick="V2.iaImprimer()">🖨 Imprimer / PDF</button>'); };
V2.iaImprimer = () => { const w = window.open('', '_blank'); if (!w) return V2.iaCopier(); w.document.write(`<!doctype html><meta charset="utf-8"><title>Bilan de saison</title><style>body{font:15px/1.55 Georgia,serif;max-width:720px;margin:32px auto;padding:0 18px;color:#13251e}h1{font-size:20px}</style><h1>${V2.esc(s.name || '')} — bilan de saison</h1>${V2.iaTexteHtml(V2._iaTxt || '')}<script>setTimeout(()=>print(),300)<\/script>`); w.document.close(); };
// aiguillage : ces trois demandes ont besoin de données préparées dans le téléphone
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(), o = document.getElementById('ia-rep'); const n = V2.iaNorm(q);
  if (q && /\bvent\b|mon odeur/.test(n)) { if (t) t.value = ''; V2.iaAttente(o, 'Je regarde le vent…'); return V2.iaVent(q, o); }
  if (q && isChiefAuthenticated() && (/assemblee|\bag\b/.test(n) || (/bilan/.test(n) && /equipe|acca|association|fin de saison/.test(n)))) { if (t) t.value = ''; V2.iaAttente(o, 'Rédaction du bilan…'); return V2.iaAG(q, o); }
  if (q && /bilan|ma saison/.test(n)) { if (t) t.value = ''; V2.iaAttente(o, 'Je fais ton bilan…'); return V2.iaBilan(q, o); }
  return g0(); }; })();
// exemples proposés
V2.iaExemples = (e0 => () => isChiefAuthenticated() ? ['Prépare la battue de samedi matin sur …', 'Jean au 7 un sanglier de 60 kg, Paul au 3 une biche bague …', 'Bilan de fin de saison pour l’assemblée générale', 'Comment joue le vent à mon poste ?'] : ['Fais mon bilan de saison', 'Comment joue le vent à mon poste ?', 'Quelles sont les consignes du jour ?', 'Corrige mon message : …'])(V2.iaExemples);
// 4) lire un document en photo : liste de chasseurs, plan de chasse, feuille de battue, permis
V2.iaDoc = () => { V2.iaFerme(); V2.iaFeuille('Lire un document en photo', `<div class="ia-aide">Prends en photo ${isChiefAuthenticated() ? 'une liste de chasseurs, l’attribution du plan de chasse, une feuille de battue papier ou' : ''} un permis de chasser / sa validation. Flair IA reconnaît le document et prépare tout : tu vérifies avant d’enregistrer.</div><button type="button" class="lg-big" onclick="V2.docChoisir(true)">📷 Prendre la photo</button><button type="button" onclick="V2.docChoisir(false)">🖼 Choisir une photo</button><div id="ia-rep" class="ia-rep"></div>`); };
V2.docChoisir = cam => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.setAttribute('capture', 'environment'); i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { const f = (i.files || [])[0]; i.remove(); if (f) V2.docLire(f); }; i.click(); };
V2.docLire = async f => { const o = document.getElementById('ia-rep'), m = V2.mes(); if (!o) return; if (!m || !m.s) { o.innerHTML = '<div class="ia-err">Connecte-toi avec ton adresse mail et ton code pour utiliser Flair IA.</div>'; return; }
  V2.iaAttente(o, 'Lecture du document… (jusqu’à une minute)'); let img; try { img = await V2.ilReduit(f); } catch (e) { o.innerHTML = '<div class="ia-err">Photo illisible.</div>'; return; } V2._docImg = img;
  let r = await V2.wcall('/ia-image', { s: m.s, mode: 'doc', image: img, contexte: (s.name || '') + ' · ' + (s.commune || '') }); if (r && r.error === 'clé refusée') r = { error: 'Flair IA arrive bientôt (mise à jour du serveur en attente).' };
  if (!r || !r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc((r && r.error) || 'serveur injoignable')}</div>`; return; }
  let x = null; try { const t = String(r.texte).match(/\{[\s\S]*\}/); x = JSON.parse(t ? t[0] : r.texte); } catch (e) {}
  if (!x || !x.type) { o.innerHTML = '<div class="ia-err">Je n’ai pas réussi à lire ce document. Reprends la photo bien à plat, avec de la lumière.</div>'; return; }
  const chef = isChiefAuthenticated();
  if (x.type === 'permis') return V2.docPermis(x, o);
  if (x.type === 'listing' && chef) { V2._il = (x.chasseurs || []).filter(y => y && (y.nom || y.prenom)).map(V2.ilNet); return V2._il.length ? V2.ilListe() : (o.innerHTML = '<div class="ia-err">Aucun nom trouvé sur la photo.</div>'); }
  if (x.type === 'plan' && chef) return V2.docPlan(x, o);
  if (x.type === 'feuille' && chef) return V2.docFeuille(x, o);
  o.innerHTML = `<div class="ia-txt">${V2.esc(x.resume || (chef ? 'Je ne reconnais pas ce type de document.' : 'Ce document est réservé au chef de battue, ou je ne le reconnais pas.'))}</div>`; };
// plan de chasse → quotas
V2.docPlan = (x, o) => { const src = gSources(), sid = st => { const n = V2.iaNorm(st); const f = src.find(y => V2.iaNorm(y.nom) === n || n.includes(V2.iaNorm(y.nom))); return f ? f.id : (src[0] ? src[0].id : 'A'); };
  V2._dp = (x.especes || []).filter(e => e && (e.espece || e.code)).map(e => { const lab = String(e.espece || '').trim(), code = String(e.code || '').trim().toUpperCase(), t = (s.tags || []).find(y => y && ((code && String(y.c).toUpperCase() === code) || (lab && V2.iaNorm(y.l) === V2.iaNorm(lab)))); return { l: t ? t.l : lab, c: t ? t.c : (code || lab.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, '')), n: Math.max(0, parseInt(e.nombre, 10) || 0), src: sid(e.statut), connu: !!t, on: true }; });
  if (!V2._dp.length) { o.innerHTML = '<div class="ia-err">Aucune espèce trouvée sur ce plan de chasse.</div>'; return; } V2.docPlanListe(); };
V2.docPlanListe = () => { const o = document.getElementById('ia-rep'); if (!o) return; const src = gSources();
  o.innerHTML = `<div class="ia-sec">Plan de chasse${src.length ? '' : ' · <em>crée d’abord tes statuts (ACCA, ONF…) dans le plan de chasse</em>'}</div><div class="il-l">${V2._dp.map((d, i) => `<div class="il-c${d.on ? '' : ' off'}"><label class="il-h"><input type="checkbox" ${d.on ? 'checked' : ''} onchange="V2._dp[${i}].on=this.checked;V2.docPlanListe()"><b>${E(d.l || d.c)}</b>${d.connu ? '<em>mise à jour</em>' : '<em>nouvelle espèce</em>'}</label>${d.on ? `<div class="il-g" style="grid-template-columns:1fr 1fr 1fr"><input value="${E(d.c)}" placeholder="Code" oninput="V2._dp[${i}].c=this.value.toUpperCase()"><input inputmode="numeric" value="${E(d.n)}" placeholder="Nombre" oninput="V2._dp[${i}].n=this.value"><select onchange="V2._dp[${i}].src=this.value">${src.map(y => `<option value="${E(y.id)}" ${y.id === d.src ? 'selected' : ''}>${E(y.nom)}</option>`).join('')}</select></div>` : ''}</div>`).join('')}</div>${src.length ? '<button type="button" class="lg-big" onclick="V2.docPlanOk()">✓ Mettre à jour le plan de chasse</button>' : ''}`; };
V2.docPlanOk = () => { if (!isChiefAuthenticated()) return; if (!Array.isArray(s.tags)) s.tags = []; let n = 0;
  (V2._dp || []).filter(d => d.on && d.c).forEach(d => { let t = s.tags.find(y => y && String(y.c).toUpperCase() === String(d.c).toUpperCase()); if (!t) { t = { c: d.c, l: d.l || d.c, q: 0, o: 0 }; s.tags.push(t); } gSetAttr(t, d.src, d.n); n++; });
  try { snapshotCurrentCommuneToVault(false); } catch (e) {} try { saveState({ immediate: true }); } catch (e) {} try { pushSharedChiefSliceNow(['tags']); } catch (e) {} try { renderAll(); ChiefConsole.render(); } catch (e) {} V2.iaFerme(); V2.toast && V2.toast('✓ Plan de chasse : ' + n + ' espèce' + (n > 1 ? 's' : '') + ' mise' + (n > 1 ? 's' : '') + ' à jour'); };
// feuille de battue papier → carnet + prélèvements
V2.docFeuille = (x, o) => { const fake = { ok: true, texte: JSON.stringify({ date: x.date, seance: x.seance, zone: x.zone, chef: x.chef, secretaire: '', debut: '', fin: '', cloture: '', presents: x.presents || [], absents: [], postes: x.postes || [], traqueurs: x.traqueurs || [], chefsLigne: [], consignes: '' }) };
  V2.iaBattueRes(fake, o); const kp = (x.prelevements || []).filter(k => k && (k.tireur || k.espece));
  V2._iaPr = kp.map(y => { const h = V2.iaTrouveH(y.tireur), p = V2.iaTrouveP(y.poste); return { sp: V2.iaSp(y.espece), esp: String(y.espece || ''), hid: h ? String(h.id) : '', pid: p ? String(p.id) : '', w: String(y.poids || '').replace(',', '.').replace(/[^\d.]/g, ''), br: String(y.bague || '').trim(), lu: y.tireur || '' }; });
  const b = o.querySelector('.ia-bt > .lg-big'); if (!b) return;
  if (V2._iaPr.length) b.insertAdjacentHTML('beforebegin', `<div class="ia-sec">Prélèvements (${V2._iaPr.length})</div><div class="ia-chips">${V2._iaPr.map(k => `<span>${E(k.sp || '« ' + k.esp + ' » ?')} · ${E(k.hid ? V2.iaHn(k.hid) : '« ' + (k.lu || '?') + ' »')}${k.w ? ' · ' + E(k.w) + ' kg' : ''}</span>`).join('')}</div><div class="ia-note">Les prélèvements seront à vérifier juste après.</div>`);
  b.textContent = '✓ Remplir le carnet' + (V2._iaPr.length ? ' puis vérifier les prélèvements' : ''); b.onclick = () => { const pr = V2._iaPr; V2.iaBattueOk(); if (pr.length) setTimeout(() => { V2.iaPrelev(); V2._iaPr = pr; const r = document.getElementById('ia-rep'); if (r) V2.iaPrelevListe(); }, 700); }; };
// permis de chasser → fiche du chasseur
V2.docPermis = (x, o) => { const chef = isChiefAuthenticated(), me = getCurrentHunter(), H = (s.hunters || []).filter(Boolean), cible = V2.iaTrouveH(((x.prenom || '') + ' ' + (x.nom || '')).trim()) || me;
  V2._dpm = { hid: cible ? String(cible.id) : '', numero: String(x.numero || '').trim(), validation: String(x.validation || '').trim(), adresse: String(x.adresse || '').trim(), naissance: String(x.naissance || '').trim() };
  o.innerHTML = `<div class="ia-bt"><div class="ia-sec">Permis de chasser lu</div><label>Pour<select ${chef ? '' : 'disabled'} onchange="V2._dpm.hid=this.value">${(chef ? H : [me]).filter(Boolean).map(h => `<option value="${E(h.id)}" ${String(h.id) === V2._dpm.hid ? 'selected' : ''}>${E(hn(h))}</option>`).join('')}</select></label>
    <div class="ia-prg2"><label>N° de permis<input value="${E(V2._dpm.numero)}" oninput="V2._dpm.numero=this.value"></label><label>Validation<input value="${E(V2._dpm.validation)}" oninput="V2._dpm.validation=this.value"></label></div>
    <label>Adresse<input value="${E(V2._dpm.adresse)}" oninput="V2._dpm.adresse=this.value"></label>${x.prenom || x.nom ? `<div class="ia-note">Nom lu sur le permis : ${E((x.prenom || '') + ' ' + (x.nom || ''))}${x.naissance ? ' · né(e) le ' + E(x.naissance) : ''}</div>` : ''}
    <label class="il-h" style="font-size:13px"><input type="checkbox" id="dpm-ph" checked> Garder aussi la photo du permis (chiffrée, visible seulement sur ${chef ? 'les appareils du chasseur' : 'tes appareils'})</label>
    <button type="button" class="lg-big" onclick="V2.docPermisOk()">✓ Enregistrer dans la fiche</button></div>`; };
V2.docPermisOk = () => { const d = V2._dpm, idx = d ? (s.hunters || []).findIndex(x => x && String(x.id) === String(d.hid)) : -1; if (idx < 0) return; const h0 = s.hunters[idx], me = getCurrentHunter(), moi = me && String(me.id) === String(h0.id);
  if (!moi && !isChiefAuthenticated()) return; const h = { ...h0 }; // même chemin que l'enregistrement du permis dans « Mon compte »
  if (d.numero) { if (h.permis && typeof h.permis === 'object') h.permis = { ...h.permis, numero: d.numero.slice(0, 40) }; else h.permis = d.numero.slice(0, 40); }
  if (d.validation) h.validationSaison = d.validation.slice(0, 40); if (d.adresse) h.adresse = d.adresse.slice(0, 160);
  const ph = document.getElementById('dpm-ph'); if (ph && ph.checked && moi && V2._docImg) { if (h.permis && typeof h.permis === 'object') h.permis = { ...h.permis, photo: V2._docImg }; else h.permisPhoto = V2._docImg; h._docsIci = true; h.docsJoints = { ...(h.docsJoints || {}), permis: true }; }
  s.hunters[idx] = h; try { snapshotCurrentCommuneToVault(); } catch (e) {} try { saveState(); } catch (e) {} try { renderAll(); } catch (e) {}
  V2.iaFerme(); V2.toast && V2.toast('✓ Permis enregistré dans la fiche de ' + hn(h)); };
// accès : bouton dans l'assistant
// v459 : pièce jointe directement dans la zone de texte (📎), comme dans une messagerie : l'assistant reconnaît le document tout seul
V2.iaPjMaj = () => { const z = document.getElementById('ia-pj'); if (!z) return; const f = V2._iaPj; if (!f) { z.innerHTML = ''; return; }
  const u = URL.createObjectURL(f); z.innerHTML = `<span class="ia-pjc"><img src="${u}" alt=""><b>${E(f.name || 'photo')}</b><button type="button" aria-label="Retirer la pièce jointe" onclick="V2._iaPj=null;V2.iaPjMaj()">✕</button></span>`; };
V2.iaPjChoisir = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { const f = (i.files || [])[0]; i.remove(); if (!f) return; if (!/^image\//.test(f.type || 'image/')) { alert('Joins une photo (JPEG, PNG…). Pour un PDF, fais une capture d’écran de la page.'); return; } V2._iaPj = f; V2.iaPjMaj(); }; i.click(); };
(() => { const o0 = V2.iaOuvrir; V2.iaOuvrir = (...a) => { V2._iaPj = null; o0(...a); const ex = document.querySelector('#ia-feuille .ia-ex'); if (ex) [...ex.querySelectorAll('button')].filter(x => /photo du listing|Lire un document/.test(x.textContent)).forEach(x => x.remove());
  const t = document.getElementById('ia-q'); if (t && !document.getElementById('ia-pjb')) { const w = document.createElement('div'); w.className = 'ia-comp'; t.parentNode.insertBefore(w, t); w.appendChild(t); w.insertAdjacentHTML('beforeend', `<button type="button" id="ia-pjb" class="ia-pjb" aria-label="Joindre une photo ou un document" onclick="V2.iaPjChoisir()">📎</button>`); w.insertAdjacentHTML('afterend', '<div id="ia-pj"></div>'); t.placeholder = 'Écris ta demande…'; } }; })();
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { if (V2._iaPj) { const f = V2._iaPj; V2._iaPj = null; V2.iaPjMaj(); const t = document.getElementById('ia-q'); if (t) t.value = ''; return V2.docLire(f); } return g0(); }; })();

// ===== v460 : le chasseur regarde les zones (et leurs postes) sans rien modifier ; une fois la battue publiée, seule la zone du chef =====
V2.hzPub = sd => { const r = (V2.lgSd && V2.lgSd()) || {}; sd = sd || {}; return Boolean(sd.published || sd.savedAt || sd._carnetSavedAt || r.published || r.savedAt || r._carnetSavedAt); }; // la copie de session des chasseurs ne garde pas ces champs : on lit la battue brute
V2.hzZone = sd => { sd = sd || getSessionData(D, SESS) || {}; if (isChiefAuthenticated() || V2.hzPub(sd)) return sd.zoneId || ''; const z = V2._hzSel && (s.zones || []).find(x => String(x.id) === String(V2._hzSel)); return z ? z.id : (sd.zoneId || ''); };
V2.hzChoix = v => { V2._hzSel = v || ''; try { syncMapLayers(); } catch (e) {} const z = (s.zones || []).find(x => String(x.id) === String(v) || (!v && String(x.id) === String((getSessionData(D, SESS) || {}).zoneId || '')));
  try { if (z && z.pts && z.pts.length > 2) map.fitBounds(z.pts, { padding: [40, 40] }); } catch (e) {}
  /* v465 : la carte 3D suit aussi : la zone choisie et ses postes s'y dessinent, et la vue s'y centre */
  try { const E3 = V2.e3; if (E3 && E3.on && E3.m) { V2.e3draw(true); setTimeout(() => V2.e3draw(true), 400); if (z && z.pts && z.pts.length > 2) { const P = z.pts.map(q => Array.isArray(q) ? q : [q.lat, q.lng]), la = P.map(q => +q[0]), ln = P.map(q => +q[1]); E3.m.fitBounds([[Math.min(...ln), Math.min(...la)], [Math.max(...ln), Math.max(...la)]], { padding: 50, pitch: E3.m.getPitch(), duration: 900 }); } } } catch (e) {} };
setInterval(() => { try { if (typeof map === 'undefined' || !map || !map.getContainer) return; const cont = map.getContainer(); let b = document.getElementById('hz-bar'); const chef = isChiefAuthenticated(), me = getCurrentHunter();
  const zs = (typeof zonesChoix === 'function' ? zonesChoix() : (s.zones || [])).filter(z => z && Array.isArray(z.pts) && z.pts.length > 2);
  if (chef || !me || !zs.length) { if (b) b.remove(); return; }
  const sd = getSessionData(D, SESS) || {}, pub = V2.hzPub(sd), cur = V2.hzZone(sd), zc = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || ''));
  const h = pub ? `<span class="hz-lock">🔒 Zone de la battue : <b>${E(zc ? zc.nom : '—')}</b></span>` : `<label class="hz-sel"><span>Voir la zone</span><select onchange="V2.hzChoix(this.value)"><option value="">${E(zc ? zc.nom + ' (battue)' : '— choisir —')}</option>${zs.filter(z => !zc || String(z.id) !== String(zc.id)).map(z => `<option value="${E(z.id)}" ${String(z.id) === String(cur) && String(cur) !== String(sd.zoneId || '') ? 'selected' : ''}>${E(z.nom)}</option>`).join('')}</select></label>`;
  if (b && b.parentNode !== (cont.parentNode || cont)) { b.remove(); b = null; }
  if (!b) { b = document.createElement('div'); b.id = 'hz-bar'; (cont.parentNode || cont).appendChild(b); /* v465 : au-dessus de la carte 3D aussi */ ['click', 'dblclick', 'mousedown', 'touchstart', 'wheel', 'pointerdown'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation())); }
  if (b._h !== h && !(document.activeElement && b.contains(document.activeElement))) { b.innerHTML = h; b._h = h; }
  if (pub && V2._hzSel) { V2._hzSel = ''; try { syncMapLayers(); } catch (e) {} } } catch (e) {} }, 1000);

// ===== v460 : dicter une sortie dans Mon Carnet d'Or =====
V2.iaCtxSortie = () => { const j = new Date(), jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']; return 'Date du jour : ' + jours[j.getDay()] + ' ' + V2.apToday() + ', heure ' + String(j.getHours()).padStart(2, '0') + ':' + String(j.getMinutes()).padStart(2, '0') + '\nEspèces et sexes possibles : ' + Object.entries(V2.apCat || {}).map(([k, v]) => k + (v.length ? ' (' + v.join(', ') + ')' : '')).join(' ; '); };
V2.iaSortieRes = async (r, o) => { if (!r.ok) { o.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Erreur')}</div>`; return; }
  let x = null; try { const m = String(r.texte).match(/\{[\s\S]*\}/); x = JSON.parse(m ? m[0] : r.texte); } catch (e) {} if (!x) { o.innerHTML = '<div class="ia-err">Je n’ai pas compris. Raconte par exemple : « ce matin à l’affût au col, un brocard de 18 kilos à 80 mètres ».</div>'; return; }
  const sp = n => { const k = V2.iaNorm(n); return Object.keys(V2.apCat).find(a => V2.iaNorm(a) === k) || Object.keys(V2.apCat).find(a => Object.values(V2.apCat[a]).some(c => V2.iaNorm(c) === k)) || (k ? 'Autre' : ''); };
  const num = v => String(v == null ? '' : v).replace(',', '.').replace(/[^\d.]/g, '');
  const pr = (Array.isArray(x.prises) ? x.prises : []).filter(a => a && (a.espece || a.sexe)).slice(0, 10).map(a => { const e = sp(a.espece) || sp(a.sexe), cats = V2.apCat[e] || [], sx = cats.find(c => V2.iaNorm(c) === V2.iaNorm(a.sexe)) || (V2.apCats.find(c => V2.iaNorm(c) === V2.iaNorm(a.sexe)) || ''); return { ...V2.apAnimal(), sp: e || 'Autre', sexe: sx, poids: num(a.poids), dist: num(a.distance).split('.')[0] }; });
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) && x.date <= V2.apToday() ? x.date : V2.apToday(), h = /^\d{2}:\d{2}$/.test(String(x.heure || '')) ? x.heure : V2.apNew().heure, mode = /aff/i.test(String(x.mode || '')) ? 'Affût' : /autre/i.test(String(x.mode || '')) ? 'Autre chasse' : 'Approche';
  V2.iaFerme(); try { await V2.apOpen(); } catch (e) {} const A = V2.ap; A.draft = { ...V2.apNew(), date: d, heure: h, mode, lieu: String(x.lieu || '').slice(0, 80), note: String(x.note || '').slice(0, 600), prise: pr.length > 0, prises: pr.length ? pr : [V2.apAnimal()], act: 0 }; A.view = 'form'; V2.apDraw();
  V2.toast && V2.toast('✓ Sortie préparée : vérifie puis enregistre'); };
V2.iaSortie = async (q, o) => { o = o || document.getElementById('ia-rep'); if (o) V2.iaAttente(o, 'Je remplis ta sortie…'); V2.iaSortieRes(await V2.iaAppel('sortie', q, V2.iaCtxSortie()), o); };
V2.iaSortieOuvrir = () => { V2.iaFeuille('Dicter une sortie', `<div class="ia-aide">Raconte ta sortie, par exemple : « Ce matin à l’affût au col de Jau, un brocard de 18 kilos à 80 mètres, vent du nord, beaucoup de traces. » La fiche du carnet se remplit : tu vérifies et tu enregistres.</div><textarea id="ia-q" class="in" rows="3" placeholder="Ta sortie…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaSortie((document.getElementById('ia-q')||{}).value||'')">Remplir la fiche</button><div id="ia-rep" class="ia-rep"></div>`);
  const t = document.getElementById('ia-q'); if (t) t.insertAdjacentHTML('beforebegin', V2.iaMicBtn("()=>V2.iaSortie(document.getElementById('ia-q').value)")); setTimeout(() => V2.iaMic('ia-q', () => V2.iaSortie(document.getElementById('ia-q').value)), 250); };
// depuis l'assistant : un récit de sortie va dans le carnet
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { if (V2._iaPj) return g0(); const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(), n = V2.iaNorm(q), o = document.getElementById('ia-rep');
  if (q && /(ce matin|ce soir|hier|cet apres midi|tout a l heure).*(affut|approche)|(affut|approche).*(tire|pris|vu|brocard|chevreuil|sanglier|isard|mouflon|cerf|biche)|dans mon carnet|note ma sortie/.test(n)) { if (t) t.value = ''; return V2.iaSortie(q, o); }
  return g0(); }; })();
(() => { const r0 = V2.iaAutoGo; V2.iaAutoGo = async () => r0(); })();
// le serveur peut aussi reconnaître un récit de sortie
(() => { const w0 = V2.wcall; V2.wcall = async (p, o) => { const r = await w0(p, o); try { if (p === '/ia' && o && o.mode === 'auto' && r && r.ok && r.action === 'sortie') { const el = document.getElementById('ia-rep'); setTimeout(() => V2.iaSortie(o.texte, el), 0); return { ...r, action: '_sortie', texte: '' }; } } catch (e) {} return r; }; })();
// bouton dans Mon Carnet d'Or
setInterval(() => { try { const b = document.getElementById('ap-box') || document.querySelector('#v2-ap .sheet'); if (!b || document.getElementById('ap-dicte') || (V2.ap && V2.ap.view === 'form')) return; const d = document.createElement('button'); d.type = 'button'; d.id = 'ap-dicte'; d.className = 'ap-dicte'; d.innerHTML = (V2.vxIco || '🎤') + '<span>Dicter une sortie</span>'; d.onclick = V2.iaSortieOuvrir; const cs = document.getElementById('cs-bar'), tt = (b.querySelector('.ap-ret') || {}).parentElement; if (tt) tt.insertAdjacentElement('afterend', d); else if (cs) cs.insertAdjacentElement('afterend', d); else b.insertBefore(d, b.firstChild); } catch (e) {} }, 900);
V2.iaExemples = (e0 => () => isChiefAuthenticated() ? e0() : ['Ce matin à l’affût, un brocard de 18 kg à 80 m', 'Fais mon bilan de saison', 'Comment joue le vent à mon poste ?', 'Quelles sont les consignes du jour ?'])(V2.iaExemples);

// ===== v461 : La Cabane — vidéos courtes (compressées dans le téléphone) et documents PDF =====
V2.cabPMe = cid => cid === V2.CAB_EQ ? 'cabane/me' : 'cabane/cme/' + cid; // fichiers lourds à part, chargés seulement quand on les ouvre
V2.CAB.me = V2.CAB.me || {};
V2.VID_MAX_S = 45, V2.VID_MAX_OCTETS = 5.5e6, V2.DOC_MAX_OCTETS = 5e6;
V2.cabLireUrl = f => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = ko; r.readAsDataURL(f); });
V2.cabTaille = n => n > 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(n / 1e3)) + ' Ko';
V2.cabDuree = s => { s = Math.round(+s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// compression : la vidéo est rejouée dans une image réduite (640 px) et réenregistrée à bas débit, son compris
V2.vidCompresse = (f, prog) => new Promise(async (ok, ko) => {
  const u = URL.createObjectURL(f), v = document.createElement('video'); v.src = u; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous';
  try { await new Promise((a, b) => { v.onloadedmetadata = a; v.onerror = () => b(new Error('vidéo illisible')); setTimeout(() => b(new Error('vidéo illisible')), 15000); }); } catch (e) { URL.revokeObjectURL(u); return ko(e); }
  const dur = Math.min(v.duration || 0, V2.VID_MAX_S), k = Math.min(1, 640 / Math.max(v.videoWidth || 640, v.videoHeight || 640)), W = Math.max(2, Math.round((v.videoWidth || 640) * k / 2) * 2), H = Math.max(2, Math.round((v.videoHeight || 360) * k / 2) * 2);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const poster = () => { const p = document.createElement('canvas'), kk = Math.min(1, 320 / Math.max(W, H)); p.width = Math.round(W * kk); p.height = Math.round(H * kk); p.getContext('2d').drawImage(v, 0, 0, p.width, p.height); return p.toDataURL('image/jpeg', 0.6); };
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'], mt = window.MediaRecorder ? types.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) : null;
  if (!mt || !c.captureStream) { // téléphone sans réenregistrement : on garde l'original s'il est assez léger
    if (f.size <= V2.VID_MAX_OCTETS && (v.duration || 0) <= V2.VID_MAX_S + 1) { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); await new Promise(a => { v.onseeked = a; setTimeout(a, 2000); }); const pst = poster(); const d = await V2.cabLireUrl(f); URL.revokeObjectURL(u); return ok({ data: d, poster: pst, d: v.duration || 0, w: W, h: H, o: f.size }); } catch (e) {} }
    URL.revokeObjectURL(u); return ko(new Error('Ce téléphone ne sait pas réduire les vidéos : choisis une vidéo plus courte (moins de ' + V2.VID_MAX_S + ' s).')); }
  const flux = c.captureStream(24); let actx = null;
  try { const AC = window.AudioContext || window.webkitAudioContext; actx = new AC(); const src = actx.createMediaElementSource(v), dst = actx.createMediaStreamDestination(); src.connect(dst); dst.stream.getAudioTracks().forEach(t => flux.addTrack(t)); } catch (e) { v.muted = true; }
  const rec = new MediaRecorder(flux, { mimeType: mt, videoBitsPerSecond: 650000, audioBitsPerSecond: 64000 }), parts = []; rec.ondataavailable = ev => { if (ev.data && ev.data.size) parts.push(ev.data); };
  let pst = '', fini = false, raf = 0; const dessine = () => { if (fini) return; try { g.drawImage(v, 0, 0, W, H); } catch (e) {} if (!pst && v.currentTime > 0.3) pst = poster(); if (prog) prog(Math.min(1, v.currentTime / (dur || 1))); if (v.currentTime >= dur - 0.05 || v.ended) return stop(); raf = requestAnimationFrame(dessine); };
  const stop = () => { if (fini) return; fini = true; cancelAnimationFrame(raf); try { v.pause(); } catch (e) {} try { rec.stop(); } catch (e) {} };
  rec.onstop = async () => { try { actx && actx.close(); } catch (e) {} URL.revokeObjectURL(u); const b = new Blob(parts, { type: mt.split(';')[0] }); if (!b.size) return ko(new Error('La vidéo n’a pas pu être préparée.')); if (b.size > V2.VID_MAX_OCTETS) return ko(new Error('Vidéo encore trop lourde après réduction : coupe-la plus court.'));
    try { ok({ data: await V2.cabLireUrl(b), poster: pst || poster(), d: dur, w: W, h: H, o: b.size }); } catch (e) { ko(e); } };
  v.onended = stop; rec.start(1000); try { if (actx && actx.state === 'suspended') await actx.resume(); await v.play(); } catch (e) { v.muted = true; try { await v.play(); } catch (er) { stop(); return ko(new Error('Lecture de la vidéo impossible.')); } }
  raf = requestAnimationFrame(dessine); setTimeout(stop, (dur + 3) * 1000); });
// envoi d'un message avec un fichier (vidéo ou PDF) : même chemin que les autres messages
V2.cabEnvoyerMedia = async (meta, data, cid) => { const me = V2.cabMoi(); cid = cid || V2.CAB.vue; if (!me || !cid || cid === 'accueil') return;
  const t = document.getElementById('cab-txt'), txt = ((t && t.value) || '').trim().slice(0, 2000), id = 'm' + Date.now() + Math.random().toString(36).slice(2, 6);
  const msg = { a: me.k, n: me.n, t: Date.now(), txt, ...meta }; if (V2.CAB.rep) msg.rep = V2.CAB.rep; const ecrits = [];
  if (cid !== V2.CAB_EQ && !V2.CAB.conv[cid] && V2.CAB._brouillon && V2.CAB._brouillonId === cid) { const c = V2.CAB._brouillon; V2.CAB.conv[cid] = c; V2.CAB._brouillon = null; ecrits.push(fbRef.child('cabane/c/' + cid).set(c)); try { V2.cabEcouteConv(cid); } catch (e) {} }
  ecrits.push(fbRef.child(V2.cabPMe(cid) + '/' + id).set(data)); ecrits.push(fbRef.child(V2.cabP(cid, 'm') + '/' + id).set(msg));
  V2.CAB.att[id] = 1; V2.CAB.me[id] = data; if (t) { t.value = ''; t.style.height = ''; } V2.CAB.rep = null;
  V2.CAB.msgs[cid] = V2.CAB.msgs[cid] || {}; V2.CAB.msgs[cid][id] = msg; try { V2.cabTapeFin(); V2.cabMarquer(cid); } catch (e) {} V2.cabRendu(true);
  Promise.all(ecrits).then(() => { delete V2.CAB.att[id]; V2.cabMaj(); try { const m = V2.mes && V2.mes(); if (m && m.s && V2.WORKER_URL) fetch(V2.WORKER_URL + '/cabane', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ root: ROOT_NAME, s: m.s, id, c: cid }) }).catch(() => {}); } catch (e) {} }).catch(() => { V2.CAB.att[id] = 'err'; V2.cabMaj(); }); };
V2.cabMediaEtat = h => { let d = document.getElementById('cab-med'); if (!h) { if (d) d.remove(); return; } if (!d) { d = document.createElement('div'); d.id = 'cab-med'; d.className = 'cab-med'; const z = document.getElementById('cab-joint') || (document.getElementById('cab-txt') || {}).parentNode; if (z && z.parentNode) z.parentNode.insertBefore(d, z); else document.body.appendChild(d); } d.innerHTML = h; };
V2.cabVideo = f => { const cid = V2.CAB.vue; V2._cabVidF = f; V2._cabVidCid = cid;
  V2.cabMediaEtat(`<span>🎬 <b>${V2.esc(f.name || 'Vidéo')}</b> · ${V2.cabTaille(f.size)}<small>Réduite à ${V2.VID_MAX_S} s maximum, en qualité « téléphone », pour rester léger.</small></span><span class="cab-med-b"><button type="button" class="ok" onclick="V2.cabVideoGo()">Préparer et envoyer</button><button type="button" onclick="V2.cabMediaEtat('')">Annuler</button></span>`); };
V2.cabVideoGo = async () => { const f = V2._cabVidF, cid = V2._cabVidCid; if (!f) return; V2._cabVidF = null; // le toucher sur « Préparer » autorise le son et la lecture
  V2.cabMediaEtat('<span>🎬 Préparation de la vidéo… <b id="cab-med-p">0 %</b><small>Garde l’appli ouverte pendant la préparation.</small></span>');
  try { const r = await V2.vidCompresse(f, p => { const b = document.getElementById('cab-med-p'); if (b) b.textContent = Math.round(p * 100) + ' %'; });
    V2.cabMediaEtat(''); V2.cabEnvoyerMedia({ vid: { d: Math.round(r.d * 10) / 10, w: r.w, h: r.h, o: r.o, p: r.poster } }, r.data, cid);
  } catch (e) { V2.cabMediaEtat(`<span class="err">⚠️ ${V2.esc(e && e.message || 'Vidéo impossible à préparer.')}</span><span class="cab-med-b"><button type="button" onclick="V2.cabMediaEtat('')">OK</button></span>`); } };
V2.cabDoc = async f => { const cid = V2.CAB.vue; if (f.size > V2.DOC_MAX_OCTETS) return alert('Document trop lourd (' + V2.cabTaille(f.size) + ') : 5 Mo maximum.');
  if (!/pdf$/i.test(f.type || '') && !/\.pdf$/i.test(f.name || '')) return alert('Seuls les documents PDF peuvent être envoyés.');
  let d; try { d = await V2.cabLireUrl(f); } catch (e) { return alert('Document illisible.'); } if (!/^data:application\/pdf;base64,/.test(d)) d = 'data:application/pdf;base64,' + d.split(',')[1];
  V2.cabEnvoyerMedia({ doc: { nom: String(f.name || 'document.pdf').slice(0, 80), o: f.size } }, d, cid); };
// le bouton photo de La Cabane accepte aussi les vidéos et les PDF
V2.cabPhChoisir = (p0 => () => { let i = document.getElementById('cab-fichier'); if (i) i.remove(); i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,video/*,application/pdf,.pdf'; i.multiple = true; i.id = 'cab-fichier'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const fs = [...(i.files || [])]; i.remove(); const vid = fs.find(f => /^video\//.test(f.type || '')), doc = fs.find(f => /pdf/i.test(f.type || '') || /\.pdf$/i.test(f.name || '')), img = fs.filter(f => /^image\//.test(f.type || '')).slice(0, 4 - V2.CAB.envoi.length);
    for (const f of img) { try { V2.CAB.envoi.push(await V2.cabReduire(f)); } catch (e) { alert('Une photo n’a pas pu être lue.'); } } if (img.length) V2.cabCompo();
    if (doc) V2.cabDoc(doc); if (vid) V2.cabVideo(vid); }); i.click(); })(V2.cabPhChoisir);
// affichage dans les bulles
V2.cabMedHtml = (cid, id, x) => { const e = V2.esc;
  if (x.vid) { const r = x.vid.w && x.vid.h ? x.vid.w / x.vid.h : 16 / 9; return `<button type="button" class="cab-vid" style="aspect-ratio:${r.toFixed(3)}" onclick="event.stopPropagation();V2.cabMedOuvrir('${e(cid)}','${e(id)}')" aria-label="Lire la vidéo">${x.vid.p && /^data:image\/jpeg;base64,/.test(x.vid.p) ? `<img src="${x.vid.p}" alt="">` : ''}<i>▶</i><b>${V2.cabDuree(x.vid.d)}</b></button>`; }
  if (x.doc) return `<button type="button" class="cab-doc" onclick="event.stopPropagation();V2.cabMedOuvrir('${e(cid)}','${e(id)}')" aria-label="Ouvrir le document"><i>PDF</i><span><b>${e(x.doc.nom || 'document.pdf')}</b><small>${V2.cabTaille(+x.doc.o || 0)} · toucher pour ouvrir</small></span></button>`;
  return ''; };
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => { let h = b0(cid, m, prec); const [id, x] = m; if (x && (x.vid || x.doc)) h = h.replace(`<span class="cab-h">`, V2.cabMedHtml(cid, id, x) + `<span class="cab-h">`); return h; }; })();
V2.cabUrlBlob = d => { const [t, b] = d.split(','), mt = (t.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream', bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([u], { type: mt })); };
V2.cabMedOuvrir = async (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id]; if (!x) return; let d = V2.CAB.me[id];
  const ov = document.createElement('div'); ov.className = 'cab-plein cab-medv'; ov.innerHTML = '<div class="cab-med-att">Chargement…</div><button type="button" class="cab-med-x" aria-label="Fermer">✕</button>'; document.body.appendChild(ov); let url = '';
  const fermer = () => { try { const vv = ov.querySelector('video'); vv && vv.pause(); } catch (e) {} ov.remove(); if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); }; ov.querySelector('.cab-med-x').onclick = fermer;
  if (!d) { try { d = (await fbRef.child(V2.cabPMe(cid) + '/' + id).once('value')).val(); } catch (e) {} if (typeof d !== 'string') { ov.querySelector('.cab-med-att').textContent = 'Fichier introuvable (pas de réseau ?).'; return; } V2.CAB.me[id] = d; }
  url = V2.cabUrlBlob(d);
  if (x.vid) { ov.querySelector('.cab-med-att').outerHTML = `<video src="${url}" controls autoplay playsinline></video>`; return; }
  const nom = (x.doc && x.doc.nom) || 'document.pdf';
  ov.querySelector('.cab-med-att').outerHTML = `<div class="cab-docv"><i>PDF</i><b>${V2.esc(nom)}</b><button type="button" class="ok" id="cab-doc-o">Ouvrir le document</button><button type="button" id="cab-doc-s">Enregistrer / partager</button></div>`;
  ov.querySelector('#cab-doc-o').onclick = () => { const w = window.open(url, '_blank'); if (!w) location.href = url; };
  ov.querySelector('#cab-doc-s').onclick = async () => { try { const b = await (await fetch(url)).blob(), f = new File([b], nom, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], title: nom }); } catch (e) {} const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); }; };
// supprimer le message supprime aussi son fichier
(() => { const s0 = V2.cabSuppr; V2.cabSuppr = (cid, id) => { const avant = !!(V2.CAB.msgs[cid] || {})[id]; s0(cid, id); if (avant && !document.getElementById('cab-menu')) { const x = (V2.CAB.msgs[cid] || {})[id]; if (!x) fbRef.child(V2.cabPMe(cid) + '/' + id).remove().catch(() => {}); } };
  const g0 = V2.cabSupprConv; V2.cabSupprConv = cid => { g0(cid); if (!V2.CAB.conv[cid]) fbRef.child('cabane/cme/' + cid).remove().catch(() => {}); }; })();

// ===== v464 : le chef valide les prélèvements déclarés par les chasseurs =====
V2.killValiderIds = ids => { if (!isChiefAuthenticated() || !Array.isArray(s.kills)) return 0;
  const at = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), by = loggedHunterName || 'Chef de battue'; let n = 0;
  s.kills.forEach((k, i) => { if (k && !k.validated && ids.includes(String(k.id))) { s.kills[i] = { ...k, validated: true, validatedAt: at, validatedBy: by }; n++; } });
  if (n) { if (typeof pushSharedChiefSliceNow === 'function') pushSharedChiefSliceNow(['kills', 'boarSeasonTotal']); saveState({ immediate: true }); renderAll(); try { ChiefConsole.render(); } catch (e) {} }
  return n; };
V2.killValider = id => { if (V2.killValiderIds([String(id)])) V2.toast('✓ Prélèvement validé'); };
V2.killValiderTous = () => { const ids = (s.kills || []).filter(k => k && k.date == D && (k.session || '1') == SESS && !k.validated).map(k => String(k.id));
  const n = V2.killValiderIds(ids); V2.toast(n ? '✓ ' + n + ' prélèvement' + (n > 1 ? 's validés' : ' validé') : 'Tout est déjà validé'); };
// bandeau du chef : « N prélèvements à valider » (séance du jour), comme les demandes d'inscription
V2.kvPaint = () => { let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
  const l = chief ? (s.kills || []).filter(k => k && k.date == D && (k.session || '1') == SESS && !k.validated) : [], sig = l.map(k => k.id).join();
  let b = document.getElementById('kv-banner'), surCarnet = false; try { surCarnet = !document.getElementById('cv-prelev') ? false : document.getElementById('cv-prelev').offsetParent !== null; } catch (e) {}
  if (!l.length || V2._kvHide === sig || surCarnet) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'kv-banner'; b.className = 'kv-banner'; document.body.appendChild(b); }
  b.style.bottom = document.getElementById('pend-banner') ? '160px' : '104px';
  const k = l[0], h = `<span style="flex:1">🎯 ${l.length === 1 ? V2.esc(k.sp || 'Prélèvement') + (k.tireur ? ' de ' + V2.esc(k.tireur) : '') + ' à valider' : l.length + ' prélèvements à valider'}</span><button type="button" data-kv-see class="kv-b1">Voir</button><button type="button" data-kv-hide aria-label="Fermer" class="kv-b2">✕</button>`;
  if (b.__h !== h) { b.innerHTML = h; b.__h = h; } };
document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('[data-kv-see],[data-kv-hide]'); if (!t) return;
  if (t.hasAttribute('data-kv-hide')) { V2._kvHide = (s.kills || []).filter(k => k && k.date == D && (k.session || '1') == SESS && !k.validated).map(k => k.id).join(); V2.kvPaint(); return; }
  const bb = document.getElementById('kv-banner'); if (bb) bb.remove(); go('chef'); ChiefConsole.setTab('carnet');
  setTimeout(() => { const d = document.getElementById('cv-prelev'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 350); });
setInterval(() => { try { V2.kvPaint(); } catch (e) {} }, 3000);

// ===== v465 : l'assistant résume toute la dernière journée (matin + après-midi), discussion suivie, meilleur micro =====
V2.iaSeancePub = o => Boolean(o && (o.published || o.savedAt || o._carnetSavedAt || o.heureDebutTraque || o.heureFinTraque || o.heureCloture));
V2.iaSeanceUtile = (d, sn) => { const o = ((((s.battues || {})[d] || {}).sessions) || {})[sn], k = (s.kills || []).some(x => x && x.date === d && (x.session || '1') === sn);
  if (k) return true; if (!o) return false; if (!isChiefAuthenticated() && !V2.iaSeancePub(o)) return false; return Boolean(o.zoneId || Object.values(o.as || {}).some(Boolean) || (o.trackers || []).length || V2.iaSeancePub(o)); };
V2.iaCtxSeance = (d, sn) => { const sd = ((((s.battues || {})[d] || {}).sessions) || {})[sn] || {}, z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || '')), L0 = [];
  L0.push((sn == '2' ? 'Séance de l’après-midi' : 'Séance du matin') + (V2.iaSeancePub(sd) ? '' : ' (pas encore publiée)')); if (z) L0.push('Zone : ' + z.nom);
  if (sd.chefBattue) L0.push('Chef de battue : ' + sd.chefBattue); if (sd.heureDebutTraque || sd.heureFinTraque) L0.push('Traque : ' + (sd.heureDebutTraque || '?') + ' à ' + (sd.heureFinTraque || '?'));
  const as = Object.entries(sd.as || {}).filter(([, h]) => h); if (as.length) L0.push('Postes : ' + as.map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)), t = p && p.ligneId && V2.lgTrouve(p.ligneId); return (p ? p.numero : pid) + (t ? ' (' + t.l.nom + ')' : '') + ' = ' + V2.iaHn(hid); }).join(' ; '));
  const cl = Object.entries(sd.chefsLigne || {}).map(([lid, hid]) => { const t = V2.lgTrouve(lid); return t ? t.l.nom + ' : ' + V2.iaHn(hid) : ''; }).filter(Boolean); if (cl.length) L0.push('Chefs de ligne : ' + cl.join(' ; '));
  const tr = (sd.trackers || []).map(t => V2.iaHn(t.hunterId) || t.nom || 'traqueur'); if (tr.length) L0.push('Traqueurs : ' + tr.join(', '));
  const nb = (s.hunters || []).filter(h => { try { return isHunterPresentForDate(h, d, sn); } catch (e) { return false; } }).length; if (nb) L0.push('Participants pointés : ' + nb);
  const k = (s.kills || []).filter(x => x && x.date === d && (x.session || '1') === sn); L0.push('Prélèvements : ' + (k.length ? k.map(x => [x.sp + (x.code ? ' (' + x.code + ')' : ''), x.tireur, x.poste ? 'poste ' + x.poste : '', x.w ? x.w + ' kg' : '', x.br ? 'bague ' + x.br : '', x.validated ? '' : 'à valider'].filter(Boolean).join(', ')).join(' ; ') : 'aucun'));
  const inc = (sd.incidents || []).map(i => i && (i.txt || i.texte || i.note || i.type)).filter(Boolean); if (inc.length) L0.push('Incidents / observations : ' + inc.join(' ; '));
  return L0.join('\n'); };
// la dernière journée de chasse (aujourd'hui si elle a commencé), avec toutes ses séances
V2.iaDerniereJournee = () => { const ds = new Set(Object.keys(s.battues || {})); (s.kills || []).forEach(k => k && k.date && ds.add(k.date));
  return [...ds].filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= D && ['1', '2'].some(sn => V2.iaSeanceUtile(d, sn))).sort().pop() || ''; };
V2.iaCtxJournee = () => { const d = V2.iaDerniereJournee(); if (!d) return 'Dernière journée de chasse : aucune battue enregistrée pour le moment.';
  const ses = ['1', '2'].filter(sn => V2.iaSeanceUtile(d, sn)), K = (s.kills || []).filter(x => x && x.date === d), j = new Date(d + 'T12:00:00');
  const jour = j.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return 'Dernière journée de chasse : ' + jour + (d === D ? ' (aujourd’hui)' : '') + ' · ' + ses.length + ' séance' + (ses.length > 1 ? 's' : '') + ' (' + ses.map(sn => sessLabel(sn).toLowerCase()).join(' et ') + ')\n'
    + ses.map(sn => V2.iaCtxSeance(d, sn)).join('\n\n') + '\nTotal de la journée : ' + (K.length ? V2.iaCompte(K.map(k => k.sp)) : 'aucun prélèvement'); };
(() => { const q0 = V2.iaCtxQuestion; V2.iaCtxQuestion = () => { const t = q0(), i = t.indexOf('Battue du jour :'); return (i >= 0 ? t.slice(0, i) : t + '\n') + V2.iaCtxJournee(); }; })();
V2.iaResume = async () => { const m = V2.iaFeuille('Compte rendu de la journée', `<div id="ia-rep" class="ia-rep"></div>`), o = m.querySelector('#ia-rep'); V2.iaAttente(o, 'Rédaction du compte rendu…');
  const r = await V2.iaAppel('resume', 'Fais le compte rendu de la dernière journée de chasse.', 'Équipe : ' + (s.name || '') + ' · ' + (s.commune || '') + '\n' + V2.iaCtxJournee());
  if (isChiefAuthenticated()) V2.iaResumeRes(r, o); else V2.iaRendu(o, r); };
(() => { const e0 = V2.iaExemples; V2.iaExemples = () => { const l = e0(); return isChiefAuthenticated() ? l.map(x => /compte rendu/.test(x) ? 'Fais le compte rendu de la dernière journée' : x) : ['Résume la dernière journée de chasse'].concat(l.slice(0, 3)); }; })();

// --- discussion suivie : l'assistant garde les derniers échanges ---
V2._iaHisto = []; V2._iaFil = ''; V2._iaFilT = 0;
V2.iaNouvelle = () => { V2._iaHisto = []; V2._iaFil = ''; const f = document.getElementById('ia-fil'); if (f) f.innerHTML = ''; const o = document.getElementById('ia-rep'); if (o) o.innerHTML = ''; V2.iaFilMaj(); const t = document.getElementById('ia-q'); if (t) { t.value = ''; t.focus(); } };
V2.iaFilMaj = () => { const m = document.getElementById('ia-feuille'); if (!m) return; const on = V2._iaHisto.length > 0 || !!V2._iaFil;
  m.classList.toggle('ia-conv', on); const b = document.getElementById('ia-new'); if (b) b.hidden = !on; };
V2.iaArchiver = () => { const o = document.getElementById('ia-rep'), f = document.getElementById('ia-fil'); if (!o || !f || !o.innerHTML.trim() || o.querySelector('.ia-wait')) return;
  const c = o.cloneNode(true); c.querySelectorAll('.ia-row,button,.ia-wait').forEach(x => x.remove()); c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  c.querySelectorAll('textarea').forEach(x => { const d = document.createElement('div'); d.className = 'ia-txt'; d.innerHTML = V2.iaTexteHtml(x.value); x.replaceWith(d); });
  if (c.innerHTML.trim()) { f.insertAdjacentHTML('beforeend', '<div class="ia-tour">' + c.innerHTML + '</div>'); V2._iaFil = f.innerHTML; V2._iaFilT = Date.now(); } o.innerHTML = ''; V2.iaFilMaj(); };
// la feuille : la conversation au-dessus, la zone pour écrire et le micro en bas
(() => { const o0 = V2.iaOuvrir; V2.iaOuvrir = (...a) => { o0(...a); const m = document.getElementById('ia-feuille'), o = document.getElementById('ia-rep'); if (!m || !o) return;
  if (Date.now() - V2._iaFilT > 30 * 60000) { V2._iaHisto = []; V2._iaFil = ''; }
  const aide = m.querySelector('.ia-aide'), fil = document.createElement('div'); fil.id = 'ia-fil'; fil.className = 'ia-fil'; fil.innerHTML = V2._iaFil;
  if (aide) { aide.after(fil); fil.after(o); }
  const tt = m.querySelector('.ia-tt'); if (tt && !document.getElementById('ia-new')) tt.lastElementChild.insertAdjacentHTML('beforebegin', '<button type="button" id="ia-new" class="ia-new" onclick="V2.iaNouvelle()" hidden>＋ Nouvelle</button>');
  V2.iaFilMaj(); if (V2._iaFil) setTimeout(() => { const s0 = m.querySelector('.ia-sheet'); if (s0) s0.scrollTop = s0.scrollHeight; }, 60); }; })();
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(); if (!q && !V2._iaPj) return g0();
  V2.iaArchiver(); const o = document.getElementById('ia-rep'); const r = await g0();
  if (o && q && o.innerHTML.trim() && !o.querySelector('.ia-moi')) o.insertAdjacentHTML('afterbegin', `<div class="ia-moi">${V2.esc(q)}</div>`);
  V2.iaFilMaj(); setTimeout(() => { if (o && o.innerHTML.trim()) o.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); if (t) t.placeholder = 'Écris la suite…'; return r; }; })();
// on envoie les derniers échanges au serveur, et on retient la réponse
(() => { const w0 = V2.wcall; V2.wcall = async (p, o) => { const suivi = p === '/ia' && o && ['auto', 'question', 'resume', 'bilan', 'vent', 'ag'].includes(o.mode);
  if (suivi && V2._iaHisto.length && document.getElementById('ia-feuille')) o = { ...o, histo: V2._iaHisto.slice(-4) };
  const r = await w0(p, o);
  try { if (suivi && r && r.ok && r.texte && !['prelev', 'battue', 'sortie', '_sortie'].includes(r.action || o.mode)) { V2._iaHisto.push({ q: String(o.texte || '').slice(0, 600), r: String(r.texte).slice(0, 900) }); V2._iaHisto = V2._iaHisto.slice(-6); V2._iaFilT = Date.now(); } } catch (e) {}
  return r; }; })();

// --- micro : enregistrement puis reconnaissance par le serveur (Whisper), sinon micro du téléphone ---
V2.iaMicTel = V2.iaMic; V2.iaMicStopTel = V2.iaMicStop; V2._voixOk = true;
V2.iaVocab = () => { const n = (s.hunters || []).filter(Boolean).map(h => hn(h)).slice(0, 40).join(', '), z = (s.zones || []).map(x => x && x.nom).filter(Boolean).slice(0, 20).join(', ');
  return ('Chasse en battue, ACCA de ' + (s.commune || 'Mosset') + '. Sanglier, laie, marcassin, chevreuil, brocard, cerf, biche, mouflon, isard, renard. Battue, traque, traqueur, poste, chef de ligne, bague, prélèvement, kilos. ' + (n ? 'Chasseurs : ' + n + '. ' : '') + (z ? 'Zones : ' + z + '.' : '')).slice(0, 700); };
V2.iaMicStop = () => { if (!V2._voix && V2._micDemarre) { V2._micVeutStop = true; return; } const v = V2._voix; if (v) { clearTimeout(v.t); v.fini = true; try { v.rec.state !== 'inactive' && v.rec.stop(); } catch (e) {} return; } V2.iaMicStopTel(); };
V2.iaMic = async (cible, fin, opt) => { opt = opt || {}; const x = document.getElementById(cible || 'ia-q'), b = document.getElementById(opt.btn || 'ia-mic'), rep = document.getElementById(opt.rep || 'ia-rep');
  if (V2._voix) { V2.iaMicStop(); return; } if (V2._iaRec) { V2.iaMicStopTel(); return; }
  const m = V2.mes(); if (!V2._voixOk || !window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !navigator.onLine || !m || !m.s) return V2.iaMicTel(cible, fin);
  const lbl = t => { if (b) { const sp = b.querySelector('span'); if (sp) sp.textContent = t; const h = b.parentNode && b.parentNode.querySelector('.mic2-hint'); if (h) h.textContent = t === 'Toucher pour parler' ? V2.MIC_AIDE : t; } };
  V2._micDemarre = true; V2._micVeutStop = false; let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { V2._micDemarre = false; return V2.iaMicTel(cible, fin); }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '';
  let rec; try { rec = new MediaRecorder(st, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined); } catch (e) { st.getTracks().forEach(t => t.stop()); return V2.iaMicTel(cible, fin); }
  const v = V2._voix = { rec, st, morceaux: [], t: 0, fini: false, parle: false, dernier: 0, t0: Date.now(), base: x ? x.value.trim() : '', pr: null };
  rec.ondataavailable = e => { if (e.data && e.data.size) v.morceaux.push(e.data); };
  // détection du silence : on coupe 1,8 s après la dernière parole, ou au bout de 8 s si personne ne parle, 45 s au plus
  let ac, an, buf; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaStreamSource(st); an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an); buf = new Uint8Array(an.fftSize); try { ac.resume && ac.resume(); } catch (e) {} } catch (e) { ac = null; } /* v468 : sur iPhone, le mesureur de son peut rester en pause : on ne s'y fie plus pour bloquer l'envoi */
  let fond = 0, n0 = 0;
  const veille = () => { if (v.fini) return; const now = Date.now();
    if (an) { an.getByteTimeDomainData(buf); let sm = 0; for (let i = 0; i < buf.length; i++) { const d = (buf[i] - 128) / 128; sm += d * d; } const rms = Math.sqrt(sm / buf.length);
      if (rms > 0.001) v.niv = (v.niv || 0) + 1;
      if (now - v.t0 < 500) { fond = Math.max(fond, rms); n0++; } else { const seuil = Math.max(0.02, fond * 2.2); if (rms > seuil) { v.parle = true; v.dernier = now; } }
      if (b) b.style.setProperty('--niv', Math.min(1, rms * 8).toFixed(2)); }
    if (opt.manuel ? now - v.t0 > 60000 : ((v.parle && now - v.dernier > 1800) || (!v.parle && now - v.t0 > 8000) || now - v.t0 > 45000)) { V2.iaMicStop(); return; }
    v.t = setTimeout(veille, 90); };
  if (!ac) v.t = setTimeout(() => V2.iaMicStop(), 15000);
  rec.onstop = async () => { clearTimeout(v.t); try { v.pr && v.pr.abort(); } catch (e) {} v.pr = null; if (x) x.classList.remove('mic-apercu'); st.getTracks().forEach(t => t.stop()); try { ac && ac.close(); } catch (e) {} if (b) { b.classList.remove('on'); b.style.removeProperty('--niv'); }
    const blob = new Blob(v.morceaux, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] });
    const apercu = x ? x.value.slice(v.base.length).trim() : '', mesure = ac && ac.state === 'running' && v.niv > 0;
    if (!opt.manuel && mesure && !v.parle && !apercu) { V2._voix = null; lbl('Toucher pour parler'); if (rep) rep.innerHTML = '<div class="ia-warn">Je n’ai rien entendu. Touche le micro et parle un peu plus près.</div>'; return; }
    if (blob.size < 1500 && !apercu) { V2._voix = null; lbl('Toucher pour parler'); if (rep) rep.innerHTML = '<div class="ia-warn">Trop court : parle un peu plus longtemps.</div>'; return; }
    lbl('Je transcris…'); if (b) b.classList.add('wait');
    const wav = await V2.enWav(blob).catch(() => null), envoi = wav || blob; /* v468 : converti en WAV 16 kHz, lu partout (l'iPhone enregistre en MP4) */
    const audio = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result || '')); fr.onerror = () => ok(''); fr.readAsDataURL(envoi); });
    let r = null; try { r = await V2.wcall('/ia-voix', { s: m.s, audio, vocab: V2.iaVocab() }); } catch (e) {}
    V2._voix = null; if (b) b.classList.remove('wait'); lbl('Toucher pour parler');
    try { if (!r || !r.ok) V2.jrNote('Dictée : ' + ((r && r.error) || 'pas de réponse') + (r && r.detail ? ' · ' + r.detail : '') + ' · ' + blob.type + ' ' + blob.size); else if (!String(r.texte || '').trim()) V2.jrNote('Dictée vide · ' + blob.type + ' ' + blob.size + (apercu ? ' · aperçu ok' : '')); } catch (e) {}
    if ((!r || !r.ok || !String(r.texte || '').trim()) && apercu) r = { ok: true, texte: apercu }; /* v468 : le serveur n'a rien compris : on garde ce que le téléphone a écrit */
    if (!r || !r.ok) { if (!r || r.error === 'clé refusée' || /route|introuvable|activé/.test(String(r.error || ''))) { V2._voixOk = false; if (rep) rep.innerHTML = '<div class="ia-warn">Je passe au micro du téléphone.</div>'; return V2.iaMicTel(cible, fin); }
      if (rep) rep.innerHTML = `<div class="ia-err">${V2.esc(r.error || 'Je n’ai pas compris.')}</div>`; return; }
    const txt = String(r.texte || '').trim(); if (!txt) { if (rep) rep.innerHTML = '<div class="ia-warn">Je n’ai rien compris. Réessaie en parlant un peu plus fort.</div>'; return; }
    if (x) { x.value = [v.base, txt].filter(Boolean).join(' '); x.dispatchEvent(new Event('input', { bubbles: true })); } if (typeof fin === 'function') fin(); };
  if (b) b.classList.add('on'); lbl(opt.manuel ? (opt.tenu ? 'J’écoute… relâche pour envoyer' : 'J’écoute… touche pour envoyer') : 'J’écoute… touche pour finir'); V2._micDemarre = false; V2.micApercu(v, x); try { rec.start(250); } catch (e) { V2._voix = null; st.getTracks().forEach(t => t.stop()); return V2.iaMicTel(cible, fin); } if (ac) veille(); if (V2._micVeutStop) { V2._micVeutStop = false; V2.iaMicStop(); } };

V2.iaFerme = (f0 => () => { try { V2.iaArchiver(); } catch (e) {} f0(); })(V2.iaFerme);
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(), n = V2.iaNorm(q), o = document.getElementById('ia-rep');
  if (q && !V2._iaPj && /resume|recap|compte rendu|bilan de (la|cette) (journee|battue)/.test(n) && /battue|journee|chasse|ce matin|cet apres midi|hier|samedi|dimanche|mercredi/.test(n) && !/saison|assemblee|\bag\b/.test(n)) {
    if (t) t.value = ''; V2.iaAttente(o, 'Je résume la dernière journée…');
    const r = await V2.iaAppel('resume', q, 'Équipe : ' + (s.name || '') + ' · ' + (s.commune || '') + '\n' + V2.iaCtxJournee());
    if (isChiefAuthenticated()) V2.iaResumeRes(r, o); else V2.iaRendu(o, r); return; }
  return g0(); }; })();
(() => { const g0 = V2.iaAutoGo; V2.iaAutoGo = async () => { const t = document.getElementById('ia-q'), q = ((t || {}).value || '').trim(); if (!q && !V2._iaPj) return g0();
  V2.iaArchiver(); const o = document.getElementById('ia-rep'), r = await g0(); if (o && q && o.innerHTML.trim() && !o.querySelector('.ia-moi')) o.insertAdjacentHTML('afterbegin', `<div class="ia-moi">${V2.esc(q)}</div>`); V2.iaFilMaj(); return r; }; })();

// ===== v466 : le bandeau météo de l'accueil affiche exactement la même météo que la rubrique Météo =====
/* même point, même altitude, mêmes modèles (Météo-France + ICON + ECMWF fusionnés), même relevé partagé */
V2.meteoDerniere = () => { let best = null; try { Object.values(_weatherCache || {}).forEach(j => { if (j && j.current && j.__fetchedAt && (!best || j.__fetchedAt > best.__fetchedAt)) best = j; }); } catch (e) {} return best; };
V2.meteoCharger = async () => {
  const legacy = Number(s.weatherLat) === 42.7 && Number(s.weatherLng) === 2.3;
  const wLat = !legacy && Number.isFinite(Number(s.weatherLat)) ? Number(s.weatherLat) : 42.6692, wLng = !legacy && Number.isFinite(Number(s.weatherLng)) ? Number(s.weatherLng) : 2.3489, wElev = Number.isFinite(Number(s.weatherElevation)) ? Number(s.weatherElevation) : 750;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${wLat}&longitude=${wLng}&elevation=${wElev}&current=temperature_2m,apparent_temperature,relative_humidity_2m,pressure_msl,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max,precipitation_sum,precipitation_probability_max&timezone=Europe%2FParis&past_days=14&forecast_days=7`;
  const M = [['meteofrance_seamless', 'Météo-France'], ['icon_seamless', 'ICON'], ['ecmwf_ifs025', 'ECMWF']];
  const st = await Promise.allSettled(M.map(async ([m]) => { const r = await fetch(url + '&models=' + m); if (!r.ok) throw 0; const j = await r.json(); if (!j || !j.current) throw 0; return j; }));
  const ok = st.map((x, i) => x.status === 'fulfilled' ? { j: x.value, name: M[i][1] } : null).filter(Boolean); if (!ok.length) return null;
  const json = mixWeatherModels(ok); json.__fetchedAt = Date.now(); json.__coords = [wLat, wLng]; _weatherCache[D] = json; return json; };
V2.heroMeteo = async () => { const now = Date.now(), d = V2.meteoDerniere();
  if (d && now - d.__fetchedAt < 10 * 60000) { V2.paint(); return; } if (now - V2._hwTry < 60000) return; V2._hwTry = now;
  try { const j = await V2.meteoCharger(); if (j) { try { localStorage.setItem('cdo_meteo', JSON.stringify({ c: j.current.weather_code, t: now })); } catch (e) {} V2.paint(); } } catch (e) {} };
V2.heroW = () => { const d = V2.meteoDerniere(), c = d && d.current; if (!c || c.temperature_2m == null) return '<b>Météo' + V2.heroPill() + '</b>Voir les prévisions';
  const t = Math.round(c.temperature_2m * 10) / 10; /* même arrondi que la rubrique Météo */
  return `<b>${t} °C${V2.heroPill()}</b>${V2.esc(describeWeatherCode(c.weather_code).replace(/^\S+\s/, ''))} · ${c.wind_speed_10m != null ? Math.round(c.wind_speed_10m) : '--'} km/h ${V2.esc(windDegToDir(c.wind_direction_10m))}`; };
/* quand la rubrique Météo reçoit un nouveau relevé, le bandeau se met à jour aussi */
setInterval(() => { try { const d = V2.meteoDerniere(), b = document.querySelector('[data-hero-w]'); if (!b) return; const h = V2.heroW(); if (b._h !== h) { b.innerHTML = h; b._h = h; } if (!d || Date.now() - d.__fetchedAt > 10 * 60000) V2.heroMeteo(); } catch (e) {} }, 3000);
// v466 : plus de « Bonjour Prénom » dans le haut de l'accueil (le nom est déjà dans l'en-tête) : à sa place, le rond avec la photo de profil ou les initiales ; le reste ne bouge pas
(() => { const h0 = V2.hero; V2.hero = me => { const x = h0(me); if (!me) return x; return x.replace(/<div class="bj">[\s\S]*?<\/div>/, '<div class="bj"></div>'); }; })(); /* v469 : la photo de profil reste seulement dans l'en-tête (une seule fois) */

// ===== v467 : bouton micro rond — toucher = on parle puis on retouche pour envoyer ; rester appuyé = on parle, on relâche, ça part ; le texte s'écrit pendant qu'on parle =====
V2.MIC_AIDE = 'Touche pour parler · ou maintiens et relâche pour envoyer';
V2.estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent || '') || (/Macintosh/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1);
V2.micApercu = (v, x) => { const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R || !x || V2.estIOS()) return; /* v468 : sur iPhone, la dictée du téléphone en même temps coupe l'enregistrement */ let rejoue = 0;
  const go = () => { if (v.fini || V2._voix !== v) return; let pr; try { pr = new R(); } catch (e) { return; } v.pr = pr; pr.lang = 'fr-FR'; pr.interimResults = true; pr.continuous = true; let deja = x.value.slice(v.base.length).trim();
    pr.onresult = ev => { let t = ''; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; if (v.fini) return; x.value = [v.base, deja, t.trim()].filter(Boolean).join(' '); x.classList.add('mic-apercu'); x.scrollTop = x.scrollHeight; };
    pr.onerror = () => {}; pr.onend = () => { if (!v.fini && V2._voix === v && rejoue++ < 8) setTimeout(go, 150); };
    try { pr.start(); } catch (e) {} };
  setTimeout(go, 120); };
V2.micBtn = (id, cible, fin) => `<div class="mic2-wrap"><button type="button" id="${id}" class="mic2 ${id === 'ia-mic' ? 'ia-mic' : ''}" data-mic-cible="${cible}" data-mic-fin="${V2.esc(fin || '')}" aria-label="Parler : touche pour commencer, ou maintiens et relâche pour envoyer"><b class="mic2-ico">${V2.vxIco}</b><i class="mic2-ond"></i></button><div class="mic2-hint">${V2.MIC_AIDE}</div></div>`;
V2.iaMicBtn = fin => V2.micBtn('ia-mic', 'ia-q', fin);
V2.micFin = b => { const e = b && b.dataset.micFin; if (!e) return null; try { const f = new Function('return (' + e + ')')(); return typeof f === 'function' ? f : null; } catch (er) { return null; } };
V2.micDemarrer = (id, tenu) => { const b = document.getElementById(id); if (!b) return; V2.iaMic(b.dataset.micCible, V2.micFin(b), { btn: id, manuel: true, tenu, rep: id === 'vx-mic' ? 'vx-res' : 'ia-rep' }); };
V2.micOccupe = () => !!(V2._voix || V2._iaRec || V2._micDemarre);
document.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('.mic2'); if (!b || ev.button > 0) return; ev.preventDefault();
  if (b.classList.contains('wait')) return;
  if (V2.micOccupe()) { V2._micAppui = null; V2.iaMicStop(); return; } /* 2e toucher : on envoie */
  V2._micAppui = { id: b.id, t: Date.now() }; try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} V2.micDemarrer(b.id, false); }, { passive: false });
const micLache = ev => { const a = V2._micAppui; if (!a) return; V2._micAppui = null;
  if (Date.now() - a.t >= 450) { V2.iaMicStop(); return; } /* maintenu puis relâché : on envoie */
  const b = document.getElementById(a.id), h = b && b.parentNode.querySelector('.mic2-hint'); if (h && V2.micOccupe()) h.textContent = 'J’écoute… touche pour envoyer'; };
document.addEventListener('pointerup', micLache); document.addEventListener('pointercancel', micLache);
document.addEventListener('contextmenu', ev => { if (ev.target.closest && ev.target.closest('.mic2')) ev.preventDefault(); });
/* pendant un appui long, l'indication change */
setInterval(() => { const a = V2._micAppui; if (!a || Date.now() - a.t < 450) return; const b = document.getElementById(a.id), h = b && b.parentNode.querySelector('.mic2-hint'); if (h && h.textContent !== 'J’écoute… relâche pour envoyer') h.textContent = 'J’écoute… relâche pour envoyer'; }, 150);
/* ouverture avec écoute directe (raccourci de l'accueil, dicter une sortie) : mode « toucher » */
(() => { const m0 = V2.iaMic; V2.iaMic = (cible, fin, opt) => m0(cible, fin, opt || { manuel: true }); })();
/* « Dire le prélèvement » : même bouton, même reconnaissance par le serveur */
(() => { const o0 = V2.vxOuvrir; V2.vxOuvrir = (...a) => { const d = o0(...a); const old = document.getElementById('vx-mic'); if (old) { old.insertAdjacentHTML('beforebegin', V2.micBtn('vx-mic', 'vx-txt', 'V2.vxMaj')); old.remove(); } return d; }; })();
V2.vxEcoute = () => { if (!V2.micOccupe()) V2.micDemarrer('vx-mic', false); };
V2.vxStop = () => { V2.iaMicStop(); };

// v468 : l'enregistrement est converti en WAV mono 16 kHz avant l'envoi (format que la reconnaissance lit sans faute, iPhone compris)
V2.enWav = async blob => { const AC = window.AudioContext || window.webkitAudioContext, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!AC || !OC) return null;
  const ab = await blob.arrayBuffer(), ac = new AC(); let buf; try { buf = await new Promise((ok, ko) => { const p = ac.decodeAudioData(ab, ok, ko); if (p && p.then) p.then(ok, ko); }); } finally { try { ac.close(); } catch (e) {} }
  if (!buf || !buf.duration) return null; const sr = 16000, n = Math.max(1, Math.ceil(buf.duration * sr)), oc = new OC(1, n, sr), src = oc.createBufferSource(); src.buffer = buf; src.connect(oc.destination); src.start(0);
  const out = await new Promise((ok, ko) => { oc.oncomplete = e => ok(e.renderedBuffer); const p = oc.startRendering(); if (p && p.then) p.then(ok, ko); });
  const d = out.getChannelData(0), b = new ArrayBuffer(44 + d.length * 2), w = new DataView(b), t = (o, x) => { for (let i = 0; i < x.length; i++) w.setUint8(o + i, x.charCodeAt(i)); };
  t(0, 'RIFF'); w.setUint32(4, 36 + d.length * 2, true); t(8, 'WAVE'); t(12, 'fmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, sr, true); w.setUint32(28, sr * 2, true); w.setUint16(32, 2, true); w.setUint16(34, 16, true); t(36, 'data'); w.setUint32(40, d.length * 2, true);
  let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); const g = pk > 0.001 && pk < 0.5 ? 0.9 / pk : 1; /* on remonte le volume si on a parlé loin du téléphone */
  for (let i = 0; i < d.length; i++) { const x = Math.max(-1, Math.min(1, d[i] * g)); w.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7FFF, true); }
  return new Blob([b], { type: 'audio/wav' }); };

