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
  L0.push('Espèces du carnet : ' + (typeof ANI !== 'undefined' ? aniListe().map(a => a[0] + (a[1] ? ' (bague ' + a[1] + ')' : '')).join(', ') : ''));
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
  const a = aniListe().find(x => V2.iaNorm(x[0]) === n) || aniListe().find(x => n && n.length > 3 && (V2.iaNorm(x[0]).includes(n) || n.includes(V2.iaNorm(x[0])))); return a ? a[0] : ''; }; // espèce inconnue : le chef choisit
V2.iaPrelev = () => { if (!isChiefAuthenticated()) return; V2.iaFeuille('Dicter plusieurs prélèvements', `<div class="ia-aide">Dicte ou écris tout d’un coup (touche le micro du clavier). Ex. : « Jean Martin au poste 7 un sanglier de 62 kilos, Paul au 3 un chevreuil bague 1245, et Marc une laie de 48 kilos. »</div><textarea id="ia-q" class="in" rows="4" placeholder="Les prélèvements de la battue…"></textarea><button type="button" class="lg-big ia-go" onclick="V2.iaPrelevGo()">Analyser</button><div id="ia-rep" class="ia-rep"></div>`); setTimeout(() => { const t = document.getElementById('ia-q'); t && t.focus(); }, 100); };
V2.iaPrelevGo = async () => { const q = (document.getElementById('ia-q') || {}).value || '', o = document.getElementById('ia-rep'); if (!q.trim()) return; V2.iaAttente(o, 'Lecture des prélèvements…');
  const ctx = 'Espèces possibles : ' + (typeof ANI !== 'undefined' ? aniListe().map(a => a[0]).join(', ') : 'Sanglier') + '\nChasseurs de l’équipe : ' + (s.hunters || []).filter(Boolean).map(h => hn(h)).join(', ') + '\nPostes du jour : ' + Object.entries(V2.iaSd().as || {}).filter(([, h]) => h).map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)); return (p ? p.numero : '') + ' = ' + V2.iaHn(hid); }).join(' ; ');
  const r = await V2.iaAppel('prelev', q, ctx); V2.iaPrelevRes(r, o); };
V2.iaCtxPrelev = () => 'Espèces possibles : ' + (typeof ANI !== 'undefined' ? aniListe().map(a => a[0]).join(', ') : 'Sanglier') + '\nChasseurs de l’équipe : ' + (s.hunters || []).filter(Boolean).map(h => hn(h)).join(', ') + '\nPostes du jour : ' + Object.entries(V2.iaSd().as || {}).filter(([, h]) => h).map(([pid, hid]) => { const p = (s.postes || []).find(x => String(x.id) === String(pid)); return (p ? p.numero : '') + ' = ' + V2.iaHn(hid); }).join(' ; ');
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
  l.forEach((x, i) => { const h = (s.hunters || []).find(y => String(y.id) === String(x.hid)), p = (s.postes || []).find(y => String(y.id) === String(x.pid)), a = typeof ANI !== 'undefined' ? aniListe().find(z => z[0] === x.sp) : null, boar = x.sp === 'Sanglier';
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

