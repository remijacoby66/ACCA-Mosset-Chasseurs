// ===================== v381 : données personnelles (RGPD), sauvegardes, journal des erreurs, accessibilité =====================
V2.estChef = () => { try { return typeof isChiefAuthenticated === 'function' && isChiefAuthenticated(); } catch (e) { return false; } };
V2.moi = () => { try { return typeof getCurrentHunter === 'function' ? getCurrentHunter() : null; } catch (e) { return null; } };
V2.jour = () => new Date().toISOString().slice(0, 10);
V2.fichier = (nom, obj) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, sansCodes, 2)], { type: 'application/json' })); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
V2.cleFb = x => String(x || '').replace(/[.#$\[\]\/]/g, '_');
V2.CONTACT = 'carnetdoradmin@gmail.com'; // contact affiché dans les mentions légales (à remplir)

// ---------- 1. Photos de documents : effacer celles qui sont encore dans la base ----------
// id = un chasseur, ou '*' = tous (bouton du chef)
V2.docsPurge = id => {
  if (!fbRef || typeof fbRef.child !== 'function') return Promise.resolve(0);
  let n = 0;
  return fbRef.child('hunters').transaction(cur => {
    n = 0; if (!cur || typeof cur !== 'object') return cur;
    const net = h => { if (!h || typeof h !== 'object' || (id !== '*' && String(h.id) !== String(id))) return; if (syHasDocs(h)) n++; SY_DOCS.forEach(f => delete h[f]); if (h.permis && typeof h.permis === 'object') delete h.permis.photo; };
    if (Array.isArray(cur)) cur.forEach(net); else Object.keys(cur).forEach(k => net(cur[k]));
    return cur;
  }, undefined, false).then(() => n).catch(() => 0);
};
V2.docsDansBase = () => { V2._docsN = null; try { fbRef.child('hunters').once('value').then(x => { const v = x.val() || {}; const l = Array.isArray(v) ? v : Object.values(v); V2._docsN = l.filter(h => syHasDocs(h)).length; if (window._donOpen) renderAll(); }, () => {}); } catch (e) {} };

// ---------- 2. Journal des erreurs (aucune donnée personnelle : version, écran, modèle de téléphone, message technique) ----------
V2.jr = { n: 0, vus: {} };
V2.jrQ = () => { try { return JSON.parse(localStorage.getItem('acca_journal_q') || '[]'); } catch (e) { return []; } };
V2.jrAppareil = () => { const u = navigator.userAgent || ''; let m = u.match(/iPhone OS (\d+)/) || u.match(/iPad.*OS (\d+)/); if (m) return 'iPhone iOS ' + m[1]; m = u.match(/Android (\d+)/); if (m) return 'Android ' + m[1]; return /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Autre'; };
V2.jrNote = (msg, src) => {
  try {
    msg = String(msg || '').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[mail]').replace(/\d{6,}/g, '#').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!msg || /ResizeObserver loop|^Script error\.?$/i.test(msg)) return;
    const k = msg.slice(0, 90); if (V2.jr.vus[k] || V2.jr.n >= 5) return; V2.jr.vus[k] = 1; V2.jr.n++;
    const e = { t: Date.now(), v: String(typeof APP_BUILD_VERSION !== 'undefined' ? APP_BUILD_VERSION : '').split('.').pop(), m: msg, f: String(src || '').replace(/^.*\//, '').replace(/\?[^:]*/, '').slice(0, 60), r: V2.estChef() ? 'chef' : (V2.moi() ? 'chasseur' : 'non connecté'), a: V2.jrAppareil(), e: String(typeof tab !== 'undefined' ? tab : '').slice(0, 20), h: navigator.onLine === false ? 'hors réseau' : '' };
    const q = V2.jrQ(); q.push(e); localStorage.setItem('acca_journal_q', JSON.stringify(q.slice(-20)));
    setTimeout(V2.jrFlush, 1500);
  } catch (x) {}
};
V2.jrFlush = () => {
  try {
    if (navigator.onLine === false || !fbRef || typeof fbRef.child !== 'function') return;
    const q = V2.jrQ(); if (!q.length) return;
    localStorage.setItem('acca_journal_q', '[]');
    q.forEach(e => fbRef.child('_journal').child(e.t + '_' + Math.random().toString(36).slice(2, 7)).set(e).catch(() => {}));
  } catch (x) {}
};
window.addEventListener('error', ev => { if (ev && ev.message) V2.jrNote(ev.message, (ev.filename || '') + ':' + (ev.lineno || '')); });
window.addEventListener('unhandledrejection', ev => { const r = ev && ev.reason; const m = r && (r.message || r.code || r); if (/PERMISSION_DENIED|permission_denied|NetworkError|Failed to fetch|Load failed|aborted/i.test(String(m))) return; V2.jrNote('Promesse : ' + m, r && r.stack ? String(r.stack).split('\n')[1] : ''); });
window.addEventListener('online', () => setTimeout(V2.jrFlush, 3000));
setTimeout(V2.jrFlush, 8000);
V2.jrLoad = () => { try { fbRef.child('_journal').once('value').then(x => { const v = x.val() || {}, lim = Date.now() - 30 * 864e5; const l = []; Object.keys(v).forEach(k => { const e = v[k]; if (!e || Number(e.t) < lim) { if (V2.estChef()) fbRef.child('_journal').child(k).remove().catch(() => {}); } else l.push({ k, ...e }); }); V2._jr = l.sort((a, b) => b.t - a.t); if (window._donOpen) renderAll(); }, () => { V2._jr = []; }); } catch (e) {} };
V2.jrVider = () => { if (!confirm('Vider le journal des erreurs ?')) return; try { fbRef.child('_journal').remove(); } catch (e) {} V2._jr = []; renderAll(); };

// ---------- 3. Sauvegardes automatiques (sur le téléphone du chef, chaque semaine, 8 gardées) ----------
V2.svDb = () => V2._svDb || (V2._svDb = new Promise(ok => { try { const r = indexedDB.open('acca_sauvegardes', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }));
V2.svListe = async () => { const d = await V2.svDb(); if (!d) return []; return new Promise(ok => { const out = [], st = d.transaction('s').objectStore('s'), q = st.openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return ok(out.sort((a, b) => b.at - a.at)); if (String(c.key).startsWith(ROOT_NAME + '|')) out.push({ key: c.key, at: c.value.at, why: c.value.why, n: c.value.n }); c.continue(); }; q.onerror = () => ok(out); }); };
V2.svFaire = async (why) => {
  const d = await V2.svDb(); if (!d) return false;
  const data = {}; ALL_SHARED_FB_KEYS.forEach(k => { if (s[k] !== undefined) data[k] = s[k]; });
  if (Array.isArray(data.hunters)) data.hunters = data.hunters.map(h => syNoDoc1(h));
  const n = { chasseurs: (s.hunters || []).length, battues: Object.keys(s.battues || {}).length, prelevements: (s.kills || []).length };
  const at = Date.now(), key = ROOT_NAME + '|' + new Date(at).toISOString().slice(0, 19) + (why ? '|' + why : '');
  await new Promise(ok => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put({ at, why: why || 'auto', n, v: APP_BUILD_VERSION, data: JSON.stringify(data) }, key); t.oncomplete = ok; t.onerror = ok; });
  const l = await V2.svListe(); if (l.length > 8) { const t = d.transaction('s', 'readwrite'); l.slice(8).forEach(x => t.objectStore('s').delete(x.key)); }
  try { localStorage.setItem('acca_sv_last_' + ROOT_NAME, String(at)); } catch (e) {}
  V2._svL = await V2.svListe(); return true;
};
V2.svAuto = () => { try { if (!V2.estChef() || !syReady) return; const last = Number(localStorage.getItem('acca_sv_last_' + ROOT_NAME) || 0); if (Date.now() - last > 7 * 864e5) V2.svFaire('auto'); } catch (e) {} };
setTimeout(V2.svAuto, 20000); setInterval(V2.svAuto, 6 * 3600e3);
V2.svGet = async key => { const d = await V2.svDb(); if (!d) return null; return new Promise(ok => { const q = d.transaction('s').objectStore('s').get(key); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); };
V2.svTelecharger = async key => { const x = await V2.svGet(key); if (!x) return; V2.fichier('sauvegarde-' + String(s.name || ROOT_NAME).replace(/[^\w-]+/g, '-') + '-' + new Date(x.at).toISOString().slice(0, 10) + '.json', { equipe: s.name || '', date: new Date(x.at).toISOString(), version: x.v, donnees: JSON.parse(x.data) }); };
V2.svRestaurer = async key => {
  const x = await V2.svGet(key); if (!x) return;
  if (!confirm('Remettre l’équipe comme le ' + new Date(x.at).toLocaleString('fr-FR') + ' ?\n\nTout ce qui a été fait depuis sera remplacé, sur tous les téléphones.\nUne copie de l’état actuel est faite avant, pour pouvoir revenir en arrière.')) return;
  await V2.svFaire('avant restauration');
  const data = JSON.parse(x.data);
  ALL_SHARED_FB_KEYS.forEach(k => { if (k in data) s[k] = data[k]; else if (Array.isArray(s[k])) s[k] = []; });
  saveState(); renderAll(); alert('✓ Équipe restaurée.');
};

// ---------- 4. Conservation : 3 saisons, ensuite on anonymise ----------
V2.saisonDe = iso => { const d = new Date(String(iso || '').slice(0, 10) + 'T12:00:00'); if (isNaN(d)) return null; return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; };
V2.limite = () => V2.saisonDe(V2.jour()) - 2; // saison en cours + les 2 précédentes
V2.vieux = iso => { const y = V2.saisonDe(iso); return y != null && y < V2.limite(); };
V2.consScan = () => {
  const r = { kills: [], sess: 0, pres: 0, arch: 0, membres: [] };
  (s.kills || []).forEach(k => { if (k && V2.vieux(k.date) && (k.photo || k.hunterId || (k.tireur && k.tireur !== 'Ancien membre' && !/import/i.test(k.tireur)))) r.kills.push(k); });
  Object.keys(s.battues || {}).forEach(d => { if (!V2.vieux(d)) return; const ss = (s.battues[d] || {}).sessions || {}; Object.values(ss).forEach(x => { if (x && ((x.as && Object.keys(x.as).length) || (x.trackers && x.trackers.length) || (x.consignesAck && Object.keys(x.consignesAck).length))) r.sess++; }); });
  (s.hunters || []).forEach(h => { if (!h) return; ['presentByDate', 'absentByDate', 'presentBySession'].forEach(f => { const o = h[f]; if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (V2.vieux(k.slice(0, 10))) r.pres++; }); }); });
  (s.seasonArchives || []).forEach(a => { if (a && V2.vieux(a.seasonStart) && (a.kills || []).some(k => k && (k.photo || k.hunterId || (k.tireur && k.tireur !== 'Ancien membre' && !/import/i.test(k.tireur))))) r.arch++; });
  // anciens membres : plus aucune présence ni prélèvement depuis 3 saisons (les chefs ne sont jamais proposés)
  const dern = {};
  const vu = (id, d) => { if (id && d && (!dern[id] || d > dern[id])) dern[id] = d; };
  (s.hunters || []).forEach(h => { if (!h) return; ['presentByDate', 'presentBySession'].forEach(f => { const o = h[f]; if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (o[k]) vu(String(h.id), k.slice(0, 10)); }); }); });
  const parNom = {}; (s.hunters || []).forEach(h => { if (h) parNom[hn(h)] = String(h.id); });
  (s.kills || []).forEach(k => { if (k) vu(String(k.hunterId || parNom[k.tireur] || ''), k.date); });
  (s.hunters || []).forEach(h => { if (!h || /chef/i.test(String(h.role || '')) || h.isChef) return; const d = dern[String(h.id)]; if (d && V2.vieux(d)) r.membres.push({ id: String(h.id), nom: hn(h), d }); });
  return r;
};
V2.anonKill = k => { if (!k) return; delete k.photo; k.hunterId = ''; if (k.tireur && !/import/i.test(k.tireur)) k.tireur = 'Ancien membre'; };
V2.consFaire = async () => {
  const r = V2.consScan(), tot = r.kills.length + r.sess + r.pres + r.arch;
  if (!tot && !r.membres.length) return alert('Rien à nettoyer : tout a moins de 3 saisons.');
  if (!confirm('Données de plus de 3 saisons :\n• ' + r.kills.length + ' prélèvement(s) : le nom du tireur et la photo sont retirés (espèce, date, poids et zone restent pour les bilans)\n• ' + r.sess + ' battue(s) : postes, traqueurs et émargements retirés\n• ' + r.pres + ' présence(s) effacée(s)\n• ' + r.arch + ' saison(s) archivée(s) anonymisée(s)' + (r.membres.length ? '\n• ' + r.membres.length + ' ancien(s) membre(s) supprimé(s) : ' + r.membres.map(m => m.nom).join(', ') : '') + '\n\nUne sauvegarde est faite avant. Continuer ?')) return;
  await V2.svFaire('avant nettoyage');
  r.kills.forEach(V2.anonKill);
  Object.keys(s.battues || {}).forEach(d => { if (!V2.vieux(d)) return; const ss = (s.battues[d] || {}).sessions || {}; Object.values(ss).forEach(x => { if (!x) return; x.as = {}; x.trackers = []; x.consignesAck = {}; }); });
  (s.hunters || []).forEach(h => { if (!h) return; ['presentByDate', 'absentByDate', 'presentBySession'].forEach(f => { const o = h[f]; if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (V2.vieux(k.slice(0, 10))) delete o[k]; }); }); });
  (s.seasonArchives || []).forEach(a => { if (!a || !V2.vieux(a.seasonStart)) return; (a.kills || []).forEach(V2.anonKill); Object.values(a.battues || {}).forEach(b => Object.values((b && b.sessions) || {}).forEach(x => { if (x) { x.as = {}; x.trackers = []; x.consignesAck = {}; } })); });
  r.membres.forEach(m => V2.membreEffacer(m.id, true));
  saveState(); renderAll(); alert('✓ Nettoyage fait.');
};
// supprime un membre : fiche, accès, et son nom retiré de l'historique
V2.membreEffacer = (hid, silencieux) => {
  hid = String(hid || ''); const h = (s.hunters || []).find(x => x && String(x.id) === hid); const nom = h ? hn(h) : '';
  if (!silencieux && !confirm('Supprimer le compte de ' + (nom || 'ce chasseur') + ' ?\n\nSa fiche est effacée et son nom est retiré des prélèvements et des battues. C’est définitif.')) return false;
  (s.kills || []).forEach(k => { if (k && (String(k.hunterId || '') === hid || (nom && k.tireur === nom))) V2.anonKill(k); });
  Object.values(s.battues || {}).forEach(b => Object.values((b && b.sessions) || {}).forEach(x => { if (!x) return; if (x.as) Object.keys(x.as).forEach(p => { if (String(x.as[p]) === hid) delete x.as[p]; }); if (Array.isArray(x.trackers)) x.trackers = x.trackers.filter(t => String(t && t.hunterId) !== hid); if (x.consignesAck) delete x.consignesAck[hid]; }));
  if (!s.deletedHunterIds || typeof s.deletedHunterIds !== 'object') s.deletedHunterIds = {};
  s.deletedHunterIds[hid] = true;
  s.hunters = (s.hunters || []).filter(x => x && String(x.id) !== hid);
  try { V2.pushDropHunter && V2.pushDropHunter(hid); } catch (e) {}
  try { fbRef.child('rgpdDemandes').child(V2.cleFb(hid)).remove(); } catch (e) {}
  try { firebase.database().ref('acca_live_v1/' + ROOT_NAME + '/' + V2.cleFb(hid)).remove(); } catch (e) {}
  if (!silencieux) { saveState(); renderLoginSelect(); renderAll(); }
  return true;
};
// positions en direct oubliées (téléphone éteint sans se déconnecter) : effacées après 12 h par le téléphone du chef
V2.liveMenage = () => { try { if (!V2.estChef()) return; const r = firebase.database().ref('acca_live_v1/' + ROOT_NAME); r.once('value').then(x => { const v = x.val() || {}, lim = Date.now() - 12 * 3600e3; Object.keys(v).forEach(k => { if (!v[k] || Number(v[k].t || 0) < lim) r.child(k).remove().catch(() => {}); }); }, () => {}); } catch (e) {} };
setTimeout(V2.liveMenage, 25000); setInterval(V2.liveMenage, 3 * 3600e3);

// ---------- 5. Droits des chasseurs : télécharger / demander la suppression ----------
V2.mesDonnees = () => {
  const me = V2.moi(); if (!me) return alert('Connectez-vous d’abord.');
  const id = String(me.id), nom = hn(me), prof = {};
  Object.keys(me).forEach(k => { if (!/^(pin|password|pass|code|pinHash|_docsIci)$/i.test(k) && !/Photo|Doc$/.test(k)) prof[k] = me[k]; });
  try { const pf = V2.PF && V2.PF[V2.cleFb(id)]; if (pf) { prof.surnom = pf.sn || ''; prof.photoDeProfil = V2.pfPhoto ? V2.pfPhoto(id) : ''; } } catch (e) {} // v401
  const kills = (s.kills || []).filter(k => k && (String(k.hunterId || '') === id || k.tireur === nom)).map(k => { const o = { ...k }; delete o.photo; return o; });
  const battues = [];
  Object.keys(s.battues || {}).sort().forEach(d => Object.entries((s.battues[d] || {}).sessions || {}).forEach(([sn, x]) => { if (!x) return; const poste = Object.keys(x.as || {}).find(p => String(x.as[p]) === id); const trq = (x.trackers || []).some(t => String(t && t.hunterId) === id); const em = x.consignesAck && x.consignesAck[id]; if (poste || trq || em) battues.push({ date: d, demiJournee: sn, poste: poste || '', traqueur: trq, emargement: em || null }); }));
  V2.fichier('mes-donnees-' + nom.replace(/[^\wÀ-ÿ-]+/g, '-') + '-' + V2.jour() + '.json', { equipe: s.name || '', commune: s.commune || '', exporteLe: new Date().toISOString(), profil: prof, battues, prelevements: kills, aSavoir: 'Les photos de vos documents et Mon Carnet d’Or ne sont pas inclus : ils sont chiffrés et ne s’ouvrent que sur vos appareils. Votre code PIN n’est pas inclus.' });
};
V2.demSuppr = () => {
  const me = V2.moi(); if (!me) return;
  if (!confirm('Demander la suppression de votre compte ?\n\nLe chef reçoit la demande et supprime votre fiche. Votre nom sera retiré des prélèvements et des battues.\nLes photos de vos documents sont effacées de ce téléphone tout de suite.')) return;
  try { fbRef.child('rgpdDemandes').child(V2.cleFb(me.id)).set({ id: String(me.id), nom: hn(me), at: Date.now() }); } catch (e) {}
  try { V2.liveSet && V2.liveSet(false); } catch (e) {}
  const h = (s.hunters || []).find(x => x && String(x.id) === String(me.id)); if (h) { SY_DOCS.forEach(f => delete h[f]); if (h.permis && typeof h.permis === 'object') delete h.permis.photo; persistLocalStateNow(); }
  try { V2.docsPurge(me.id); } catch (e) {}
  V2._dem = { ...(V2._dem || {}), [V2.cleFb(me.id)]: { id: String(me.id), nom: hn(me), at: Date.now() } };
  alert('✓ Demande envoyée au chef.'); renderAll();
};
V2._dem = {};
setTimeout(() => { try { fbRef.child('rgpdDemandes').on('value', x => { V2._dem = x.val() || {}; }, () => {}); } catch (e) {} }, 3000);

// ---------- 6. Confidentialité et mentions légales ----------
V2.confidentialite = () => {
  const eq = V2.esc(s.name || 'l’ACCA'), com = V2.esc(String(s.commune || '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim()), ct = V2.CONTACT ? ` (contact : ${V2.esc(V2.CONTACT)})` : '';
  const T = (t, x) => `<div class="sheet-alt space-y-1"><div class="font-extrabold text-[#13251e] text-sm">${t}</div><div class="text-xs text-slate-700 leading-relaxed">${x}</div></div>`;
  $('mc').innerHTML = `<div class="flex items-start justify-between gap-2"><h3 class="font-display font-extrabold text-lg text-[#13251e]">Confidentialité et mentions légales</h3><button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button></div>
  ${T('Qui est responsable de vos données ?', `L’association de chasse de l’équipe (${eq}${com ? ', ' + com : ''}), représentée par son président, est responsable des données de ses membres. L’application Carnet d’Or est éditée par Rémi Jacoby, chasseur bénévole${ct}.`)}
  ${T('À quoi servent-elles ?', 'Organiser les battues : liste des membres, présences, postes, émargement des consignes de sécurité, prélèvements et plan de chasse, alertes et notifications. Ces traitements sont nécessaires à la vie de l’association et à la sécurité des battues. Aucune publicité, aucune revente, aucun suivi commercial.')}
  ${T('Quelles données ?', 'Identité, téléphone, e-mail, adresse, contact d’urgence, numéro et date du permis, assurance, validation annuelle ; présences, postes, émargements ; prélèvements (espèce, poids, lieu, tireur).<br>• <b>Photos de documents</b> (permis, assurance, timbre) : uniquement sur votre téléphone, jamais envoyées.<br>• <b>Mon Carnet d’Or</b> : lisible par vous seul ; chiffré avant d’être copié en ligne, si vous êtes connecté avec votre adresse mail.<br>• <b>Position en direct</b> : seulement si vous l’activez, visible par le chef de battue, effacée dès l’arrêt (au plus tard 12 h après). Aucun historique de vos déplacements.<br>• <b>Commentaires des battues</b> : visibles par l’équipe ; chacun peut effacer les siens, le chef peut modérer.<br>• <b>Photos des battues</b> (Historique) : visibles par l’équipe ; chacun peut retirer les siennes, le chef peut modérer, elles sont effacées après 3 saisons.<br>• <b>Portrait dessiné depuis une photo</b> (facultatif) : la photo du visage est envoyée au serveur de l’appli et à l’assistant (chez Cloudflare), seulement pour faire le dessin. Ni l’appli ni son serveur ne gardent la photo. Le dessin, lui, est enregistré et l’équipe le voit. Pour l’effacer : Mon personnage, puis « Retirer mon portrait ». Les personnages créés avant la V 1.96 gardent leurs réglages (forme, couleurs, tenue) jusqu’au choix d’un autre.<br>• <b>Photo de profil et surnom</b> (facultatifs) : visibles par l’équipe ; vous pouvez les changer ou les enlever à tout moment dans Mon compte.<br>• <b>La Cabane (chat de l’équipe)</b> : messages écrits et vocaux, photos, sondages. les messages de « Toute l’équipe » sont visibles par l’équipe ; ceux d’un groupe ou d’un message privé ne s’affichent qu’à leurs membres (ils ne sont pas chiffrés et restent dans la base de l’équipe). L’équipe voit aussi si vous êtes en ligne, quand vous avez été vu, quand vous écrivez et jusqu’où vous avez lu une discussion. Chacun peut supprimer ses messages, le chef peut modérer ; effacés au bout d’un an ou avec le compte. Les vidéos TikTok ou YouTube ne se chargent que si vous touchez « Lire ».<br>• <b>Dictée, photo de bague</b> : seulement quand vous les utilisez. La photo ou l’enregistrement part vers le serveur de l’appli (Cloudflare), le temps d’être lu par une intelligence artificielle ; l’appli ne le garde pas dans la base de l’équipe. Si le serveur ne répond pas, la bague est lue par le téléphone et la dictée peut passer par Google ou Apple, selon leurs règles.<br>• <b>Journal des erreurs</b> : version, modèle de téléphone et message technique, sans nom, gardé 30 jours.')}
  ${T('Combien de temps ?', 'Tant que vous êtes membre. Au-delà de 3 saisons, les noms sont retirés des prélèvements et des battues (seuls les chiffres restent pour les bilans), et les membres partis sont supprimés. Dans le chat : vidéos et messages vocaux effacés au bout de 3 mois, messages et photos au bout d’un an.')}
  ${T('Qui y a accès ?', 'Les membres de votre équipe (le chef voit les fiches complètes, les chasseurs voient les noms et les postes). L’administrateur de l’application peut ouvrir une équipe pour l’aider. Votre cotisation, si votre chef la note, est visible seulement par vous, le chef de battue et l’administrateur. Hébergement des données : Google Firebase (serveurs en Belgique, Union européenne) ; application servie par GitHub Pages ; notifications par Cloudflare. Cartes : IGN. Météo : Open-Meteo (position de la commune ou du point choisi par le chef, pas la vôtre). Mon Carnet d’Or et les photos de documents : copie chiffrée dans votre téléphone avant l’envoi, lisible seulement sur vos appareils avec votre code.')}
  ${T('Vos droits', 'Vous pouvez consulter, corriger (Mon compte), télécharger vos données et demander la suppression de votre compte (Réglages › Mes données). Vous pouvez aussi vous opposer à un traitement ou en demander la limitation auprès du président de l’association. En cas de désaccord, vous pouvez saisir la CNIL (cnil.fr).')}
  ${T('Mentions légales', 'Éditeur : Rémi Jacoby, à titre bénévole et non commercial. Contact : <a href="mailto:' + V2.CONTACT + '" class="underline font-bold">' + V2.CONTACT + '</a>. Hébergeur du site : GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Hébergeur des données : Google Ireland Ltd, Gordon House, Barrow Street, Dublin 4, Irlande. Fonds de carte © IGN. L’application aide à l’organisation ; elle ne remplace pas le carnet de battue officiel ni les consignes de la fédération.')}`;
  $('modal').classList.remove('hidden');
};

// ---------- 7. Rubriques des Réglages ----------
V2.rgpdCard = () => {
  const me = V2.moi(), chef = V2.estChef(), op = Boolean(window._rgpdOpen), dem = me && V2._dem && V2._dem[V2.cleFb(me.id)];
  return `<div class="sheet space-y-2" style="border-top:4px solid #235946"><button type="button" onclick="window._rgpdOpen=!window._rgpdOpen;renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer" aria-expanded="${op}"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Vie privée</div><div class="font-display font-extrabold text-base text-[#13251e]">🛡️ Mes données</div></div><span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${op ? '▲ Fermer' : ''}</span></button>
  ${op ? `<div class="space-y-2 pt-2 border-t border-dashed border-[#d9d1c1]">
    <button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="V2.confidentialite()">📄 Confidentialité et mentions légales</button>
    ${me ? `<button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="V2.mesDonnees()">⬇️ Télécharger mes données</button>` : ''}
    ${me && !chef ? (dem ? `<div class="sheet-alt text-xs text-[#9a470e] font-extrabold">⏳ Demande de suppression envoyée le ${new Date(dem.at).toLocaleDateString('fr-FR')}. Le chef va la traiter.</div>` : `<button type="button" class="btn btn-danger w-full text-xs py-2.5" onclick="V2.demSuppr()">Demander la suppression de mon compte</button>`) : ''}
    ${chef ? `<div class="text-[11px] text-slate-500">Chef de battue : pour supprimer votre propre compte, contactez l’administrateur.</div>` : ''}
  </div>` : ''}</div>`;
};
V2.donneesCard = () => {
  if (!V2.estChef()) return '';
  const op = Boolean(window._donOpen), dem = Object.values(V2._dem || {}).filter(d => d && (s.hunters || []).some(h => h && String(h.id) === String(d.id)));
  let r = { kills: [], sess: 0, pres: 0, arch: 0, membres: [] }; try { r = V2.consScan(); } catch (e) {}
  const aNet = r.kills.length + r.sess + r.pres + r.arch + r.membres.length, jr = V2._jr, sv = V2._svL || [];
  const badge = dem.length ? `<span class="px-2 py-0.5 rounded-full bg-[#b91c1c] text-white text-[10px] font-extrabold">${dem.length} demande${dem.length > 1 ? 's' : ''}</span>` : '';
  const fr = t => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  const h3 = t => `<div class="font-extrabold text-[#13251e] text-sm pt-1">${t}</div>`;
  return `<div class="sheet space-y-2" style="border-top:4px solid #153b2e"><button type="button" onclick="window._donOpen=!window._donOpen;if(window._donOpen){V2.jrLoad();V2.docsDansBase();V2.svListe().then(l=>{V2._svL=l;renderAll()})}renderAll()" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer" aria-expanded="${op}"><div><div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Chef de battue</div><div class="font-display font-extrabold text-base text-[#13251e]">🗄️ Données de l’équipe</div></div><span class="flex items-center gap-1.5">${badge}<span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${op ? '▲ Fermer' : ''}</span></span></button>
  ${op ? `<div class="space-y-2 pt-2 border-t border-dashed border-[#d9d1c1] text-xs">
    ${dem.length ? `${h3('Demandes de suppression')}${dem.map(d => `<div class="sheet-alt flex items-center justify-between gap-2"><span><b>${V2.esc(d.nom)}</b><br><span class="text-slate-500">le ${new Date(d.at).toLocaleDateString('fr-FR')}</span></span><button type="button" class="btn btn-danger text-xs py-2 px-3" onclick="V2.membreEffacer('${V2.esc(d.id)}')">Supprimer le compte</button></div>`).join('')}` : ''}
    ${h3('💾 Sauvegardes automatiques')}
    <div class="text-slate-600 leading-snug">Une copie de toute l’équipe est faite chaque semaine sur ce téléphone (les 8 dernières sont gardées).</div>
    ${sv.length ? sv.map(x => `<div class="sheet-alt flex items-center justify-between gap-2"><span><b>${fr(x.at)}</b>${x.why && x.why !== 'auto' ? ` · ${V2.esc(x.why)}` : ''}<br><span class="text-slate-500">${x.n ? `${x.n.chasseurs} chasseur${x.n.chasseurs > 1 ? 's' : ''} · ${x.n.battues} battue${x.n.battues > 1 ? 's' : ''} · ${x.n.prelevements} prélèvement${x.n.prelevements > 1 ? 's' : ''}` : ''}</span></span><span class="flex gap-1 shrink-0"><button type="button" class="btn btn-soft text-xs py-2 px-2.5" onclick="V2.svTelecharger('${V2.esc(x.key)}')" aria-label="Télécharger la sauvegarde du ${fr(x.at)}">⬇️</button><button type="button" class="btn btn-soft text-xs py-2 px-2.5" onclick="V2.svRestaurer('${V2.esc(x.key)}')">Restaurer</button></span></div>`).join('') : `<div class="text-slate-500">Aucune sauvegarde sur ce téléphone pour l’instant.</div>`}
    <button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="V2.svFaire('manuelle').then(()=>{alert('✓ Sauvegarde faite.');renderAll()})">Sauvegarder maintenant</button>
    ${h3('🧹 Conservation : 3 saisons')}
    <div class="text-slate-600 leading-snug">Au-delà de 3 saisons (avant le 1er juillet ${V2.limite()}), les noms sont retirés des prélèvements et des battues ; les chiffres restent pour les bilans. Les membres sans présence ni prélèvement depuis 3 saisons sont supprimés.</div>
    ${aNet ? `<div class="sheet-alt">${r.kills.length} prélèvement(s), ${r.sess} battue(s), ${r.pres} présence(s)${r.arch ? `, ${r.arch} saison(s) archivée(s)` : ''}${r.membres.length ? `, ${r.membres.length} ancien(s) membre(s)` : ''} à traiter.</div><button type="button" class="btn btn-accent w-full text-xs py-2.5" onclick="V2.consFaire()">Nettoyer les données anciennes</button>` : `<div class="sheet-alt text-[#15803d] font-extrabold">✓ Rien de plus de 3 saisons.</div>`}
    ${h3('📱 Photos de documents')}
    <div class="text-slate-600 leading-snug">Elles restent sur le téléphone de chaque chasseur. ${V2._docsN == null ? '' : V2._docsN ? `<b>${V2._docsN} fiche(s)</b> ont encore des photos dans la base (envoyées par une ancienne version) : elles partent toutes seules quand le chasseur ouvre la nouvelle version.` : '✓ Plus aucune photo dans la base.'}</div>
    ${V2._docsN ? `<button type="button" class="btn btn-soft w-full text-xs py-2.5" onclick="if(confirm('Effacer maintenant toutes les photos de documents encore dans la base ?\\n\\nLes chasseurs qui n’ont pas encore ouvert la nouvelle version devront reprendre leurs photos.'))V2.docsPurge('*').then(n=>{alert('✓ '+n+' fiche(s) nettoyée(s).');V2.docsDansBase()})">Effacer les photos restées dans la base</button>` : ''}
    ${h3('🐞 Journal des erreurs')}
    <div class="text-slate-600 leading-snug">Les plantages des téléphones de l’équipe arrivent ici (sans nom), gardés 30 jours.</div>
    ${jr == null ? `<div class="text-slate-500">Chargement…</div>` : jr.length ? `<div class="space-y-1 max-h-64 overflow-y-auto">${jr.slice(0, 40).map(e => `<div class="sheet-alt"><b>${fr(e.t)}</b> · v${V2.esc(e.v)} · ${V2.esc(e.a)} · ${V2.esc(e.r)}${e.e ? ' · ' + V2.esc(e.e) : ''}${e.h ? ' · ' + V2.esc(e.h) : ''}<div class="text-slate-700 break-words">${V2.esc(e.m)}</div>${e.f ? `<div class="text-slate-400">${V2.esc(e.f)}</div>` : ''}</div>`).join('')}</div><button type="button" class="btn btn-soft w-full text-xs py-2" onclick="V2.jrVider()">Vider le journal</button>` : `<div class="sheet-alt text-[#15803d] font-extrabold">✓ Aucune erreur ces 30 derniers jours.</div>`}
  </div>` : ''}</div>`;
};

// ---------- 8. Position en direct : accord et indicateur permanent ----------
(() => {
  const set0 = V2.liveSet;
  V2.liveSet = on => {
    if (on && !localStorage.getItem('acca_live_accord')) {
      if (!confirm('Partager ma position en direct ?\n\n• Visible par le chef de battue pendant que l’application est ouverte.\n• Effacée dès que vous arrêtez ou fermez l’application (au plus tard 12 h après).\n• Aucun historique de vos déplacements n’est gardé.\n\nVous pouvez arrêter à tout moment.')) { const b = document.getElementById('v2-live-state'); if (b) b.innerHTML = V2.liveHtml(); return; }
      try { localStorage.setItem('acca_live_accord', String(Date.now())); } catch (e) {}
    }
    return set0(on);
  };
  const pill = () => {
    let el = document.getElementById('live-pill'); const on = V2.liveOn() && V2._lw != null && tab === 'territoire' && !(V2.LOC && V2.LOC.on); /* v504 : seulement sur la carte (demande de Rémi) ; réglage toujours dans Réglages */
    if (!on) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'live-pill'; el.type = 'button'; el.setAttribute('aria-label', 'Position partagée en direct. Toucher pour arrêter.'); el.onclick = () => { if (confirm('Arrêter le partage de ma position ?')) V2.liveSet(false); setTimeout(pill, 50); }; el.innerHTML = '<span class="lp-dot"></span>Position partagée'; document.body.appendChild(el); }
  };
  V2.livePill = pill;
  setInterval(pill, 3000); setTimeout(pill, 4000); document.addEventListener('click', () => { if (V2.liveOn()) setTimeout(pill, 80); });
})();

// ---------- 9. Accessibilité : un nom lisible pour chaque bouton-symbole, champs et images ----------
V2.A11Y = { '✕': 'Fermer', '×': 'Fermer', '✖': 'Fermer', '+': 'Ajouter', '＋': 'Ajouter', '−': 'Retirer', '-': 'Retirer', '–': 'Retirer', '▲': 'Replier', '▼': 'Déplier', '▾': 'Déplier', '▴': 'Replier', '↶': 'Annuler', '↺': 'Recommencer', '⋮': 'Plus d’options', '⋯': 'Plus d’options', '←': 'Retour', '‹': 'Précédent', '→': 'Suivant', '›': 'Suivant', '✎': 'Modifier', '✏️': 'Modifier', '🗑': 'Supprimer', '🗑️': 'Supprimer', '⬇️': 'Télécharger', '📍': 'Ma position', '⛶': 'Plein écran', '🔍': 'Rechercher', '⚙️': 'Réglages', '✓': 'Valider', '📷': 'Photo', '🖨️': 'Imprimer' };
V2.a11y = root => {
  try {
    (root || document).querySelectorAll('button:not([aria-label]),[role="button"]:not([aria-label]),a:not([aria-label])').forEach(b => {
      const t = (b.textContent || '').replace(/\s+/g, ' ').trim();
      if (/[A-Za-zÀ-ÿ0-9]{2,}/.test(t)) return;
      const ico = b.querySelector('[data-em]'), em = ico ? ico.getAttribute('data-em') : '';
      const nom = b.getAttribute('title') || V2.A11Y[t] || V2.A11Y[em] || '';
      if (nom) b.setAttribute('aria-label', nom);
    });
    (root || document).querySelectorAll('input:not([type=hidden]):not([aria-label]),select:not([aria-label]),textarea:not([aria-label])').forEach(i => {
      if (i.closest('label') || (i.id && document.querySelector('label[for="' + CSS.escape(i.id) + '"]'))) return;
      const prev = i.previousElementSibling, lab = prev && prev.tagName === 'LABEL' ? prev.textContent.trim() : '';
      const n = lab || i.getAttribute('placeholder') || i.getAttribute('title') || i.name || ''; if (n) i.setAttribute('aria-label', n.slice(0, 80));
    });
    (root || document).querySelectorAll('img:not([alt])').forEach(i => i.setAttribute('alt', ''));
  } catch (e) {}
};
V2._a11yT = 0;
V2._a11yQ = new Set();
new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) V2._a11yQ.add(n); else if (n.parentElement) V2._a11yQ.add(n.parentElement); })); if (V2._a11yT || !V2._a11yQ.size) return; V2._a11yT = setTimeout(() => { V2._a11yT = 0; const q = [...V2._a11yQ]; V2._a11yQ.clear(); if (q.length > 40) return V2.a11y(); q.forEach(n => { if (n.isConnected) { V2.a11y(n); if (n.matches && n.matches('button,a,input,select,textarea,img,[role="button"]') && n.parentElement) V2.a11y(n.parentElement); } }); }, 200); }).observe(document.body, { childList: true, subtree: true });
setTimeout(() => V2.a11y(), 1500);
(() => { const m = document.getElementById('modal'); if (m) { m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); } })();
// photos de documents des autres déjà enregistrées sur ce téléphone (anciennes versions) : on les oublie ; les miennes sont gardées
V2.docsMenage = () => {
  try {
    if (typeof syHasDocs !== 'function') return;
    const me = V2.moi(), moi = me ? String(me.id) : ''; let ch = false, mark = false;
    if (!moi && !V2.estChef()) return; // personne de connecté : on ne touche à rien
    if (moi && V2._docsVerif !== moi && fbRef && typeof fbRef.child === 'function') { // une fois par connexion : mes photos encore dans la base ?
      V2._docsVerif = moi;
      fbRef.child('hunters').once('value').then(x => { try { syDocsDepuis(syKeys(x.val(), syDec)); if (window._docsAPurger) { window._docsAPurger = false; persistLocalStateNow(); V2.docsPurge(moi); } } catch (e) {} }, () => {});
    }
    (s.hunters || []).forEach(h => {
      if (!h || h._docsIci || !syHasDocs(h)) return;
      const pp = h.permis && typeof h.permis === 'object' ? h.permis.photo : '';
      if (!h.docsJoints) { h.docsJoints = { permis: Boolean(h.permisPhoto || h.permitPhoto || h.photoPermis || h.permitPhotoData || pp), assurance: Boolean(h.assuranceDoc), validation: Boolean(h.validationDoc) }; mark = true; }
      if (moi && String(h.id) === moi) { h._docsIci = true; setTimeout(() => V2.docsPurge(moi), 1500); }
      else { SY_DOCS.forEach(f => delete h[f]); if (pp) delete h.permis.photo; }
      ch = true;
    });
    if (ch) { persistLocalStateNow(); try { if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false); } catch (e) {} if (mark && syReady) syncNow(); }
  } catch (e) {}
};
setTimeout(V2.docsMenage, 3000); setInterval(V2.docsMenage, 10000);
