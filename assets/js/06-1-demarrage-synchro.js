// Carnet d’Or — partie 6/8 (06-synchro-carte). Découpé de index.html sans changement de code.


        $('dt').onchange = e => {
            if (e.target.value) {
                D = e.target.value;
                syncSessionForDate(D);
                renderAll();
            }
        };
        try {
            if (!_forceLoginFromLink && !(loggedHunterId || loggedHunterLogin || loggedHunterName)) {
                const remCheck = JSON.parse(localStorage.getItem('acca_mosset_remembered_id_v1') || 'null');
                if (remCheck && remCheck.autoEnter !== false && (remCheck.login || remCheck.fullName || remCheck.hunterId)) {
                    forceWelcomeGate = false;
                }
            }
        } catch (e) {}
        applyVisualPreferences();
        syncSessionForDate(D);
        renderLoginSelect();
        updateLoginVisibility();
        initMap();
        if (!_forceLoginFromLink && !(loggedHunterId || loggedHunterLogin || loggedHunterName) && typeof fbRef !== 'undefined' && fbRef && typeof fbRef.child === 'function') {
            try {
                const did = getOrCreateDeviceId();
                if (did) {
                    fbRef.child('deviceSessions').child(String(did)).once('value').then(snap => {
                        const remSess = snap && typeof snap.val === 'function' ? snap.val() : null;
                        if (remSess && (remSess.hunterId || remSess.login || remSess.fullName)) {
                            loggedHunterId = remSess.hunterId ? String(remSess.hunterId) : '';
                            loggedHunterLogin = remSess.login ? String(remSess.login) : '';
                            loggedHunterName = remSess.fullName ? String(remSess.fullName) : '';
                            if (remSess.roleMode === 'chief' || remSess.roleMode === 'hunter') {
                                activeRoleMode = remSess.roleMode;
                            }
                            forceWelcomeGate = false;
                            try {
                                const pStr = JSON.stringify({ ...remSess, deviceId: did, remembered: true });
                                localStorage.setItem(SESSION_HUNTER_KEY, pStr);
                                localStorage.setItem('acca_mosset_android_last_user_v1', pStr);
                                sessionStorage.setItem(SESSION_HUNTER_KEY, pStr);
                            } catch (e) {}
                            updateLoginVisibility();
                            renderAll();
                            if (activeRoleMode === 'chief' && isChiefAuthenticated()) {
                                go('accueil');
                            }
                        }
                    }).catch(() => {});
                }
            } catch (e) {}
        }
        if (typeof navigator !== 'undefined' && navigator.permissions && typeof navigator.permissions.query === 'function') {
            navigator.permissions.query({ name: 'geolocation' }).then(st => {
                if (st && st.state === 'granted' && typeof startContinuousGpsTracking === 'function') {
                    startContinuousGpsTracking(false);
                }
            }).catch(() => {});
        }
        populateCommuneSelects();
        try { if (sessionStorage.getItem('acca_reopen_tab') === 'signup') { sessionStorage.removeItem('acca_reopen_tab'); setAuthScreenTab('signup'); } else sessionStorage.removeItem('acca_reopen_tab'); } catch (e) {}
        const startTab = (hunterPrefs.defaultStartTab === 'territoire') ? 'territoire' : 'accueil'; // v296 : même choix pour le chef et le chasseur
        try { go(startTab); } catch (e) { setTimeout(() => { if (tab === 'chat') return; /* v541 : une notification a déjà ouvert le chat */ try { go(startTab); } catch (e2) { try { V2.jrNote('Démarrage : ' + String(e2 && e2.message || e2), 'demarrage'); } catch (e3) {} } }, 0); } /* v475 : un affichage trop tôt ne doit jamais arrêter le chargement de l'appli */
        if (typeof refreshAppCacheOnNewBuild === 'function') {
            refreshAppCacheOnNewBuild().then(reloading => {
                if (!reloading && typeof silentSyncAllFromServer === 'function') {
                    silentSyncAllFromServer('boot');
                }
            }).catch(() => {
                if (typeof silentSyncAllFromServer === 'function') silentSyncAllFromServer('boot');
            });
        } else if (typeof silentSyncAllFromServer === 'function') {
            silentSyncAllFromServer('boot');
        }
        if (hunterPrefs.autoFocusPost && startTab === 'territoire') {
            setTimeout(() => focusMyPost(), 350);
        }
        // Minuterie auto-bascule séance supprimée pour préserver la stabilité du carnet
    
// === SYNCHRO CORRIGÉE : seules les modifications locales sont envoyées ===
const SY = (() => {
  const obj = v => v && typeof v === 'object';
  const idOf = x => obj(x) ? (x.id || x.seasonLabel) : null;
  // listes avec identifiant -> dictionnaires ; les vides sont ignorés (comme Firebase)
  const pack = v => {
    if (Array.isArray(v)) {
      const l = v.filter(x => x != null);
      if (l.length && l.every(idOf)) return { __l: 1, ...Object.fromEntries(l.map(x => ['_' + idOf(x), pack(x)])) };
      // liste à trous = séances « 1 » et « 2 » renvoyées par Firebase : on garde leurs numéros
      if (l.length && l.length < v.length) return pack({ ...v });
      return l.length ? l.map(pack) : undefined;
    }
    if (!obj(v)) return v === null ? undefined : v;
    const o = {};
    for (const k in v) { const p = pack(v[k]); if (p !== undefined) o[k] = p; }
    return Object.keys(o).length ? o : undefined;
  };
  const unpack = v => {
    if (!obj(v)) return v;
    if (Array.isArray(v)) return v.map(unpack);
    if (v.__l) return Object.keys(v).filter(k => k !== '__l').map(k => unpack(v[k]));
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unpack(x)]));
  };
  const same = (a, b) => a === b || (obj(a) && obj(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])));
  // rejoue sur "remote" ce qui a changé entre "base" et "local"
  // v234 : si les deux téléphones ont changé la même chose, c'est le changement le plus RÉCENT qui gagne
  // (avant, c'était toujours celui du téléphone local : un « absent » resté en attente sur le téléphone du chef
  //  écrasait le « présent » envoyé plus tard par le chasseur)
  const PRES = ['present', 'presentByDate', 'presentBySession', 'absentByDate', '_presenceUpdatedAt'];
  // v563 : un téléphone qui n'a pas encore reçu la battue la crée vide (zone vide, consignes d'origine) dès que le chasseur se dit présent.
  // Ce vide n'est pas un choix : s'il n'était pas dans ce que le serveur nous avait donné, il n'efface jamais ce que le chef a publié.
  const ORIG = 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
  const vide = (k, v) => v === '' || (k === 'published' && v === false) || (k === 'consignes' && (v === ORIG || v === s.defaultConsigneText || (typeof V2 !== 'undefined' && v === V2.DEF)));
  const merge = (base, local, remote, k0) => {
    if (same(base, local)) return remote;
    if (base === undefined && remote !== undefined && vide(k0, local)) return remote;
    if (same(base, remote)) return local;
    if (obj(local) && obj(remote) && !Array.isArray(local) && !Array.isArray(remote)) {
      const o = {};
      const tl = Number(local._presenceUpdatedAt) || 0, tr = Number(remote._presenceUpdatedAt) || 0;
      const hasTs = ('_presenceUpdatedAt' in local) || ('_presenceUpdatedAt' in remote);
      for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
        let m;
        if (hasTs && PRES.includes(k) && tl !== tr && !same(local[k], remote[k])) m = tl > tr ? local[k] : remote[k];
        else m = merge(obj(base) ? base[k] : undefined, local[k], remote[k], k);
        if (m !== undefined) o[k] = m;
      }
      return o;
    }
    return local;
  };
  return { pack, unpack, merge, same };
})();
const SY_DB = new Promise(res => { try { const r = indexedDB.open('acca_sync_base', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } });
let syBase, syReady = false, syBusy = false, syAgain = false;
// Total des sangliers : un nombre ne se fusionne pas comme une liste. Si deux téléphones ajoutent un sanglier chacun, on additionne les deux
// changements au lieu de garder un seul des deux nombres. Pendant l'envoi, ce que le serveur annonce est mis de côté (il peut déjà contenir le nôtre).
const SY_NB = 'boarSeasonTotal', SYN = { vol: false, vu: undefined, calc: undefined, envoye: undefined };
// v506 : chaque envoi du total porte une étiquette unique (priorité Firebase, écrite avec le nombre en une seule fois, invisible pour les anciennes versions).
// Si le réseau coupe avant l'accusé de réception, on retrouve son étiquette sur le serveur : l'envoi est déjà compté, on ne le renvoie pas.
SYN.OPS = 'acca_syn_ops_' + ROOT_NAME; try { SYN.ops = JSON.parse(localStorage.getItem(SYN.OPS) || '{}') || {}; } catch (e) { SYN.ops = {}; }
SYN.garde = () => { try { localStorage.setItem(SYN.OPS, JSON.stringify(SYN.ops)); } catch (e) {} };
SYN.fini = () => { if (Object.keys(SYN.ops).length) { SYN.ops = {}; SYN.garde(); } };
SYN.etiq = snap => { if (!snap || typeof snap.getPriority !== 'function') return null; const p = snap.getPriority(); return typeof p === 'string' ? p.split(',') : []; };
/* part de nos changements déjà comptée par le serveur ; undefined = rien d'arrivé */
SYN.deja = l => { const m = (l || []).filter(x => x in SYN.ops); return m.length ? SYN.ops[m[m.length - 1]] : undefined; };
const syNb = (base, local, remote) => [base, local, remote].every(x => typeof x === 'number' && Number.isFinite(x)) ? Math.max(0, remote + local - base) : undefined;
// fusion complète avec le total ; rend aussi la nouvelle base
// v561 : un téléphone qui avait caché ces fiches par erreur (voir vraieFiche) les reprend dans la base à l'ouverture, au lieu de demander leur suppression
function fichesRemettre(l) {
  if (IS_MOSSET_ROOT || !l) return; const ici = new Set([...(s.hunters || []), ...(s.huntersMasques || [])].filter(Boolean).map(h => String(h.id))), d = s.deletedHunterIds || {}, c = s.deletedChiefAccounts || {};
  Object.values(l).forEach(h => { if (vraieFiche(h) && !ici.has(String(h.id)) && !d[h.id] && !c[stripAccents(h.id)]) { if (!Array.isArray(s.hunters)) s.hunters = []; s.hunters.push(JSON.parse(JSON.stringify(h))); } });
}
function syFusion(base, local, remote) {
  const m = SY.merge(base, local, remote) || {}, b = base || {}; let nb = remote[SY_NB], ref = b[SY_NB];
  if (SYN.vol) { SYN.vu = nb; SYN.vuE = SYN.recu; if (local[SY_NB] === undefined) delete m[SY_NB]; else m[SY_NB] = local[SY_NB]; const g = { ...remote }; if (ref === undefined) delete g[SY_NB]; else g[SY_NB] = ref; return { etat: m, base: g }; }
  if (SYN.recu) { const d = SYN.deja(SYN.recu); if (d !== undefined) { if (typeof ref === 'number') ref += d; SYN.fini(); } }
  else if (SYN.calc !== undefined && nb !== undefined) { if (nb === SYN.calc) ref = SYN.envoye; SYN.calc = undefined; } // envoi coupé par le réseau, mais bien arrivé : ne pas le compter deux fois
  const t = syNb(ref, local[SY_NB], nb); if (t !== undefined) m[SY_NB] = t;
  return { etat: m, base: remote };
}
// v510 : le compteur de sangliers ne s'additionne plus à chaque tir, il se RECALCULE : sangliers de la liste (saison en cours) + boarReport (ceux comptés avant ou à la main).
// Un sanglier de la liste est donc toujours compté, une seule fois, sur tous les téléphones. boarSeasonTotal reste écrit dans la base, pour les téléphones restés sur une ancienne version.
function boarListe(o) { let l = o && o.kills; if (l && !Array.isArray(l)) l = Object.values(l); const a = (o && o.season) || '1900-01-01', z = (o && o.seasonEnd) || '2999-12-31'; return (l || []).filter(k => k && typeof k === 'object' && stripAccents(k.sp || '').includes('sanglier') && k.date >= a && k.date <= z).length; }
function boarCalc() { if (typeof s.boarReport !== 'number') return false; s.boarSeasonTotal = Math.max(0, s.boarReport) + boarListe(s); return true; }
// première fois : boarReport est créé une seule fois pour l'équipe, à partir du total et de la liste lus ENSEMBLE dans la base (le total affiché ne change pas)
let _bmT = 0;
function boarMigre(val) {
  clearTimeout(_bmT); if (!val || typeof val !== 'object') return;
  if (typeof val.boarReport !== 'number') { if (typeof val.boarSeasonTotal !== 'number' && !boarListe(val)) return; const n = Math.max(0, (Number(val.boarSeasonTotal) || 0) - boarListe(val)); _bmT = setTimeout(() => { fbRef.child('boarReport').transaction(x => typeof x === 'number' ? undefined : n, undefined, false).catch(() => {}); }, 2500 + Math.random() * 1500); return; }
  _bmV = { total: val.boarSeasonTotal, juste: Math.max(0, val.boarReport) + boarListe(val) };
}
// ancien champ remis d'accord (téléphones pas encore à jour), par un chef, quand tout est calme ; v511 : on réessaie tant que ce n'est pas fait (avant, un seul essai, perdu si le téléphone envoyait autre chose au même moment)
let _bmV = null;
setInterval(() => { try { if (!_bmV || _bmV.total === _bmV.juste || !syReady || syBusy || navigator.onLine === false || document.hidden || typeof s.boarReport !== 'number' || !isChiefAuthenticated()) return; const t = Math.max(0, s.boarReport) + boarListe(s); if (t !== _bmV.juste) return; fbRef.child(SY_NB).transaction(x => x === t ? undefined : t, undefined, false).catch(() => {}); } catch (e) {} }, 5000 + Math.random() * 2000);
// v381 : les photos de documents (permis, assurance, timbre) restent sur le téléphone : jamais envoyées dans la base
const SY_DOCS = ['permitPhoto', 'permisPhoto', 'photoPermis', 'permitPhotoData', 'assuranceDoc', 'validationDoc', '_docsIci'];
const syHasDocs = h => Boolean(h && typeof h === 'object' && (SY_DOCS.some(f => f !== '_docsIci' && h[f]) || (h.permis && typeof h.permis === 'object' && h.permis.photo)));
const syNoDoc1 = h => { if (!h || typeof h !== 'object') return h; const o = { ...h }; SY_DOCS.forEach(f => delete o[f]); if (o.permis && typeof o.permis === 'object' && 'photo' in o.permis) { o.permis = { ...o.permis }; delete o.permis.photo; } return o; };
const syNoDocs = hs => { if (!hs || typeof hs !== 'object') return hs; if (Array.isArray(hs)) return hs.map(syNoDoc1); const o = {}; for (const k in hs) o[k] = k === '__l' ? hs[k] : syNoDoc1(hs[k]); return o; };
const syPick = o => { const r = {}; ALL_SHARED_FB_KEYS.forEach(k => { const p = SY.pack(o ? o[k] : undefined); if (p !== undefined) r[k] = p; }); if (r.hunters) r.hunters = syNoDocs(r.hunters); if (typeof r.boarReport === 'number' || typeof s.boarReport === 'number') delete r[SY_NB]; return r; };
const SY_BASE_KEY = IS_MOSSET_ROOT ? 'base' : 'base_' + ROOT_NAME; // v264 : une copie de synchro par commune
const syKeep = b => { if (b && b.hunters) b = { ...b, hunters: syNoDocs(b.hunters) }; syBase = b; SY_DB.then(d => { if (d) d.transaction('b', 'readwrite').objectStore('b').put(JSON.stringify(b), SY_BASE_KEY); }); };
function syKeepRefs(old, neu) {
  if (!old || !neu || typeof old !== 'object' || typeof neu !== 'object' || Array.isArray(old) !== Array.isArray(neu)) return neu;
  if (Array.isArray(neu)) {
    const byId = new Map(old.filter(x => x && (x.id || x.seasonLabel)).map(x => [x.id || x.seasonLabel, x]));
    const out = neu.map((x, i) => syKeepRefs(x && (x.id || x.seasonLabel) ? byId.get(x.id || x.seasonLabel) : old[i], x));
    old.length = 0; old.push(...out);
  } else {
    // v287 : une rubrique effacée ailleurs (ex. « absent » retiré par le chasseur) est aussi effacée ici, même si c'est un objet
    Object.keys(old).forEach(k => { if (!(k in neu)) delete old[k]; });
    Object.keys(neu).forEach(k => { old[k] = syKeepRefs(old[k], neu[k]); });
  }
  return old;
}
function syApply(state) {
  if (typeof state.boarReport === 'number') delete state[SY_NB];
  const keep = {};
  (s.hunters || []).forEach(h => { if (h && h._docsIci) { const d = { _docsIci: true }; SY_DOCS.forEach(f => { if (h[f] != null) d[f] = h[f]; }); if (h.permis && typeof h.permis === 'object' && h.permis.photo) d._pp = h.permis.photo; keep[String(h.id)] = d; } });
  ALL_SHARED_FB_KEYS.forEach(k => {
    if (state[k] !== undefined) s[k] = syKeepRefs(s[k], SY.unpack(state[k]));
    else if (Array.isArray(s[k])) s[k].length = 0;
  });
  try { boarCalc(); } catch (e) {}
  try { syDocsApres(keep); } catch (e) {}
}
// v381 : photos encore dans la base (envoyées par une ancienne version) : on les récupère sur le téléphone du chasseur concerné
function syDocsDepuis(raw) {
  if (!raw || typeof raw !== 'object') return;
  let moi = ''; try { const m = typeof getCurrentHunter === 'function' && getCurrentHunter(); moi = m ? String(m.id) : ''; } catch (e) {}
  const list = Array.isArray(raw) ? raw : Object.keys(raw).filter(k => k !== '__l').map(k => raw[k]);
  list.forEach(r => {
    if (!syHasDocs(r)) return;
    const h = (s.hunters || []).find(x => x && String(x.id) === String(r.id)); if (!h) return;
    const pp = r.permis && typeof r.permis === 'object' ? r.permis.photo : '';
    if (!h.docsJoints) h.docsJoints = { permis: Boolean(r.permisPhoto || r.permitPhoto || r.photoPermis || r.permitPhotoData || pp), assurance: Boolean(r.assuranceDoc), validation: Boolean(r.validationDoc) };
    if (moi && String(r.id) === moi) {
      if (!h._docsIci) { SY_DOCS.forEach(f => { if (r[f] != null && f !== '_docsIci') h[f] = r[f]; }); if (pp && h.permis && typeof h.permis === 'object') h.permis.photo = pp; h._docsIci = true; }
      window._docsAPurger = true;
    }
  });
}
// photos reçues de la base (anciennes versions) : le téléphone du chasseur concerné les garde, les autres les oublient
function syDocsApres(keep) {
  let moi = ''; try { const m = typeof getCurrentHunter === 'function' && getCurrentHunter(); moi = m ? String(m.id) : ''; } catch (e) {}
  let chef = false; try { chef = typeof isChiefAuthenticated === 'function' && isChiefAuthenticated(); } catch (e) {}
  if (!moi && !chef) { Object.keys(keep).forEach(id => { const h = (s.hunters || []).find(x => x && String(x.id) === id); const d = keep[id]; if (h && d) { Object.keys(d).forEach(f => { if (f !== '_pp' && h[f] == null) h[f] = d[f]; }); } }); return; } // personne de connecté : on attend
  (s.hunters || []).forEach(h => {
    if (!h || typeof h !== 'object') return;
    const id = String(h.id);
    if (syHasDocs(h)) {
      const pp = h.permis && typeof h.permis === 'object' ? h.permis.photo : '';
      if (!h.docsJoints) h.docsJoints = { permis: Boolean(h.permisPhoto || h.permitPhoto || h.photoPermis || h.permitPhotoData || pp), assurance: Boolean(h.assuranceDoc), validation: Boolean(h.validationDoc) };
      if (moi && id === moi && !keep[id]) { const d = { _docsIci: true }; SY_DOCS.forEach(f => { if (h[f] != null && f !== '_docsIci') d[f] = h[f]; }); if (pp) d._pp = pp; keep[id] = d; window._docsAPurger = true; }
    }
    SY_DOCS.forEach(f => delete h[f]);
    if (h.permis && typeof h.permis === 'object' && 'photo' in h.permis) delete h.permis.photo;
    const d = keep[id];
    if (d) { Object.keys(d).forEach(f => { if (f !== '_pp') h[f] = d[f]; }); if (d._pp && h.permis && typeof h.permis === 'object') h.permis.photo = d._pp; }
  });
  if (window._docsAPurger && moi) { window._docsAPurger = false; setTimeout(() => { try { V2.docsPurge(moi); } catch (e) {} }, 1500); }
}
// v541 : avant, l'appli écoutait TOUTE l'équipe d'un bloc, donc retéléchargeait à chaque ouverture les photos et vocaux du chat de toute l'année.
// Maintenant : une écoute par rubrique partagée ; dès que toutes sont arrivées, on les présente ensemble, comme une seule réponse du serveur.
// « updatedAt » en fait partie : il dit si l'équipe existe déjà sur le serveur, même quand toutes ses rubriques sont vides.
const SY_ECOUTE = [...ALL_SHARED_FB_KEYS, 'updatedAt'];
const syEnsemble = V => ({ val: () => { const o = {}; SY_ECOUTE.forEach(k => { const x = V[k] ? V[k].val() : null; if (x !== null && x !== undefined) o[k] = x; }); return Object.keys(o).length ? o : null; }, child: k => V[k] || null });
function syEcoute(cb) {
  const V = {}; let der = 0, att = 0;
  const dire = () => { att = 0; der = Date.now(); cb(syEnsemble(V)); };
  SY_ECOUTE.forEach(k => fbRef.child(k).on('value', sn => {
    V[k] = sn; if (att || !SY_ECOUTE.every(x => V[x])) return;
    if (k === 'updatedAt' && der) return; /* simple horodatage : rien à relire */
    if (Date.now() - der > 120) dire(); else att = setTimeout(dire, 60);
  }, () => {}));
}
const syLire = () => Promise.all(SY_ECOUTE.map(k => fbRef.child(k).once('value'))).then(l => syEnsemble(Object.fromEntries(l.map((x, i) => [SY_ECOUTE[i], x]))));
let syDirty = false;
window._lastTouch = 0;
['touchstart', 'touchmove', 'touchend', 'pointerdown', 'wheel'].forEach(ev => document.addEventListener(ev, () => { window._lastTouch = Date.now(); }, { capture: true, passive: true }));
document.addEventListener('scroll', () => { window._lastTouch = Date.now(); }, { capture: true, passive: true });
// v497 : plusieurs nouvelles du serveur au même moment = un seul dessin de plus à la fin, pas un par nouvelle
let _syDern = 0, _syAtt = 0;
function syRender() {
  if (Date.now() - _syDern < 150) { if (!_syAtt) _syAtt = setTimeout(() => { _syAtt = 0; _syDern = 0; syRender(); }, 160); return; }
  syRenderUn(); _syDern = Date.now();
}
function syRenderUn() {
  const a = document.activeElement;
  if (Date.now() - (window._lastTouch || 0) < 900) { syDirty = true; return; }
  syDirty = Boolean((a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || !$('modal').classList.contains('hidden') || chiefMapPickMode || mapToolListener || window._editingZoneContourId);
  if (syDirty) return;
  renderLoginSelect(); syncMapLayers(); renderAll();
  /* v497 : renderAll dessine déjà l'écran du chef quand il est ouvert */
}
setInterval(() => { if (syDirty) syRender(); }, 2000);
// Firebase refuse . # $ / [ ] dans les noms de clés : on les code à l'envoi, on les décode à la réception
function syKeys(v, fn) {
  if (Array.isArray(v)) return v.map(x => syKeys(x, fn));
  if (!v || typeof v !== 'object') return v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [fn(k), syKeys(x, fn)]));
}
const syEnc = k => k.replace(/[.#$\/\[\]~\x00-\x1f\x7f]/g, c => '~' + c.charCodeAt(0) + '~');
const syDec = k => k.replace(/~(\d+)~/g, (m, n) => String.fromCharCode(Number(n)));
function syStatus(t) { window._lastSyncStatus = `${t} (${new Date().toTimeString().slice(0, 5)})`; }
// v235 : répare les noms de clés abîmés (ex. « damien~126~126~… » : encodés plusieurs fois par une ancienne version)
function syHeal() {
  let n = 0;
  const dec = k => { let x = k, i = 0; while (/~\d+~/.test(x) && i++ < 40) x = syDec(x); return x.length > 200 ? x.slice(0, 200) : x; };
  const walk = o => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(walk); return; }
    Object.keys(o).forEach(k => {
      if (/~\d+~/.test(k)) { const nk = dec(k); if (nk !== k) { if (!(nk in o)) o[nk] = o[k]; delete o[k]; n++; } }
      walk(o[k]);
    });
  };
  ALL_SHARED_FB_KEYS.forEach(k => walk(s[k]));
  window._syHealed = true; return n;
}
function syncNow() {
  try { boarCalc(); } catch (e) {}
  try { if (window._syBad || !window._syHealed) { if (syHeal()) persistLocalStateNow(); } } catch (e) {}
  persistLocalStateNow();
  if (!syReady || navigator.onLine === false) { syStatus('Local, en attente réseau'); return Promise.resolve(false); }
  if (syBusy) { syAgain = true; return Promise.resolve(true); }
  const base = syBase, sent = syPick(s);
  /* v504 : on compare le contenu, pas l'ordre des mots : sans vrai changement, plus aucun envoi (avant : 3 ou 4 toutes les 15 s par téléphone) */
  const changed = ALL_SHARED_FB_KEYS.filter(k => !(k === SY_NB && typeof s.boarReport === 'number') && !SY.same(base ? base[k] : undefined, sent[k]));
  if (!changed.length) return Promise.resolve(true);
  syBusy = true;
  // v233 : une transaction PAR rubrique modifiée (et plus une seule sur toute la base). Avant, le moindre changement
  // d'un autre téléphone pendant le calcul faisait recommencer toute la base jusqu'à « maxretry ».
  window._syBad = null;
  SYN.vol = changed.includes(SY_NB); SYN.vu = SYN.vuE = undefined; if (SYN.vol) { SYN.calc = undefined; SYN.envoye = sent[SY_NB]; }
  const clamp = (v, path) => {
    if (!v || typeof v !== 'object') return v;
    for (const key of Object.keys(v)) {
      const p2 = path + '/' + key;
      if (new TextEncoder().encode(p2).length > 600) { if (!window._syBad) window._syBad = p2.slice(0, 140) + '… (' + p2.length + ')'; delete v[key]; }
      else clamp(v[key], p2);
    }
    return v;
  };
  const pause = ms => new Promise(r => setTimeout(r, ms));
  // v506 : envoi du total avec son étiquette ; la décision se prend sur la valeur ET l'étiquette lues ensemble, et Firebase refuse l'envoi si l'une des deux a changé entre-temps
  const envoiTotal = async () => {
    const R = fbRef.child(SY_NB), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    for (let i = 0; i < 12; i++) {
      const vu = await R.once('value'), l = SYN.etiq(vu), cur = vu.val(); if (!l) return null;
      const d = SYN.deja(l), b0 = base ? base[SY_NB] : undefined, total = syNb(typeof b0 === 'number' && d !== undefined ? b0 + d : b0, sent[SY_NB], cur), val = total !== undefined ? total : sent[SY_NB];
      if (val === undefined) return null;
      if (d !== undefined && val === cur) return { k: SY_NB, remote: cur };
      const op = id + i; SYN.ops[op] = typeof b0 === 'number' && typeof sent[SY_NB] === 'number' ? sent[SY_NB] - b0 : 0; SYN.garde();
      let n = 0; const res = await R.transaction(x => n++ || x !== cur ? undefined : { '.value': val, '.priority': l.slice(-7).concat(op).join(',') }, undefined, false);
      if (res.committed) return { k: SY_NB, remote: res.snapshot.val() };
      await pause(120 + Math.random() * 300);
    }
    throw new Error('maxretry');
  };
  const sendKey = async k => {
    if (k === SY_NB) { const r = await envoiTotal(); if (r) return r; }
    let last;
    for (let i = 0; i < 4; i++) {
      try {
        const res = await fbRef.child(k).transaction(cur => {
          const remoteK = SY.pack(syKeys(cur, syDec));
          const total = k === SY_NB ? syNb(base ? base[k] : undefined, sent[k], remoteK) : undefined;
          const next = total !== undefined ? (SYN.calc = total) : SY.merge(base ? base[k] : undefined, sent[k], remoteK);
          if (next === undefined) return null;
          const out = syKeys(SY.unpack(next), syEnc);
          return (out && typeof out === 'object') ? clamp(out, '/' + k) : out;
        }, undefined, false);
        return { k, remote: SY.pack(syKeys(res.snapshot.val(), syDec)) };
      } catch (e) { last = e; if (!/maxretry/.test(String(e && e.message || e))) break; await pause(300 + Math.random() * 900); }
    }
    throw last;
  };
  return Promise.allSettled(changed.map(sendKey)).then(rs => {
    const nb = { ...(base || {}) };
    let fail = null;
    const ko = [];
    rs.forEach((r, i) => { const k = changed[i]; if (r.status === 'fulfilled') { if (r.value.remote === undefined) delete nb[k]; else nb[k] = r.value.remote; } else { fail = r.reason; ko.push(k); } });
    const remote = nb;
    // v287 : si l'envoi d'une rubrique échoue (pas de réseau…), on garde ce qui est sur le téléphone au lieu de revenir à l'ancienne version
    const loc = syPick(s), vue = { ...remote }; ko.forEach(k => { if (loc[k] === undefined) delete vue[k]; else vue[k] = loc[k]; });
    const etat = SY.merge(sent, loc, vue) || {}, mettre = (o, v) => { if (v === undefined) delete o[SY_NB]; else o[SY_NB] = v; };
    if (!SYN.vol) { mettre(etat, loc[SY_NB]); mettre(remote, (syBase || {})[SY_NB]); }
    else {
      const parti = !ko.includes(SY_NB), vu = SYN.vu, deja = parti ? undefined : SYN.deja(SYN.vuE), b0 = (base || {})[SY_NB], arrive = parti || (!SYN.vuE && vu !== undefined && vu === SYN.calc), srv = vu !== undefined ? vu : parti ? remote[SY_NB] : undefined;
      if (srv !== undefined) { const t = syNb(arrive ? sent[SY_NB] : deja !== undefined && typeof b0 === 'number' ? b0 + deja : b0, loc[SY_NB], srv); mettre(etat, t !== undefined ? t : srv); mettre(remote, srv); SYN.calc = undefined; if (parti || deja !== undefined) SYN.fini(); }
      else { mettre(etat, loc[SY_NB]); if (parti) SYN.calc = undefined; }
      SYN.vol = false;
    }
    syApply(etat);
    syKeep(remote); persistLocalStateNow();
    if (fail) { syStatus('Échec d’envoi : ' + String(fail && fail.message || fail).slice(0, 80)); syRender(); return false; }
    try { fbRef.child('updatedAt').set(Date.now()); } catch (e) {}
    syStatus('Synchronisé'); syRender();
    return true;
  }).catch(e => { console.error('Synchro', e); syStatus('Échec d’envoi : ' + String(e && e.message || e).slice(0, 80)); return false; })
    .finally(() => { syBusy = false; SYN.vol = false; if (syAgain) { syAgain = false; syncNow(); } });
}
saveState = () => { s.updatedAt = Date.now(); return syncNow(); };
pushAllSharedStateToFirebase = pushHunterKillsSliceNow = () => { syncNow(); };
flushOfflineQueueNow = manual => syncNow().then(ok => { if (manual) alert(ok ? '✓ Synchronisé.' : 'Pas encore envoyé : données gardées sur le téléphone.'); return ok; });
[...ALL_SHARED_FB_KEYS].forEach(k => fbRef.child(k).off());
SY_DB.then(d => new Promise(res => { if (!d) return res(); const q = d.transaction('b').objectStore('b').get(SY_BASE_KEY); q.onsuccess = () => res(q.result); q.onerror = () => res(); })).then(saved => {
  if (saved && !window._noLocalState) syBase = JSON.parse(saved);
  syEcoute(snap => {
    const val = syKeys(snap.val(), syDec), remote = syPick(val);
    try { syDocsDepuis(val && val.hunters); } catch (e) {}
    try { boarMigre(val); } catch (e) {}
    // v254 : si le serveur n'a rien changé d'utile (simple horodatage, abonnement push…), on ne redessine pas l'écran
    try { const sg = JSON.stringify(remote); if (syReady && sg === window._sySig) { window._syRecv = Date.now(); return; } window._sySig = sg; } catch (e) {}
    SYN.recu = SYN.etiq(snap.child ? snap.child(SY_NB) : null);
    // premier lancement : le serveur fait foi ; s'il est vide, on l'alimente
    if (!syReady) fichesRemettre(val && val.hunters);
    const base = syBase || (val ? syPick(s) : {});
    const fu = syFusion(base, syPick(s), remote); syApply(fu.etat);
    syReady = true; window._syRecv = Date.now(); syKeep(fu.base); persistLocalStateNow();
    syRender();
    syncNow();
  });
});
setInterval(cdoBg(() => { if (syReady) syncNow(); }), 15000);

// Les rubriques restent ouvertes ou fermées comme tu les as laissées, même après un réaffichage
(() => {
  const state = new Map();
  const key = d => { const m = d.querySelector(':scope > summary'); return m ? m.textContent.replace(/[0-9]+/g, '').replace(/\s+/g, ' ').trim() : ''; };
  document.addEventListener('click', e => {
    const m = e.target.closest && e.target.closest('summary');
    if (m && m.parentElement.tagName === 'DETAILS') state.set(key(m.parentElement), !m.parentElement.open);
  }, true);
  new MutationObserver(() => document.querySelectorAll('details').forEach(d => {
    const v = state.get(key(d));
    if (v !== undefined && d.open !== v) d.open = v;
  })).observe(document.body, { childList: true, subtree: true });
})();

function recupererPrelevements() {
  const known = new Set((s.kills || []).map(k => String(k.id))), found = new Map(), del = s.deletedKillIds || {};
  const scan = v => {
    if (typeof v === 'string') { if (v[0] === '{' || v[0] === '[') { try { scan(JSON.parse(v)); } catch (e) {} } return; }
    if (!v || typeof v !== 'object') return;
    if (v.id && v.sp && v.date && ('session' in v) && !known.has(String(v.id)) && !del[v.id]) found.set(String(v.id), v);
    Object.values(v).forEach(scan);
  };
  Object.keys(localStorage).forEach(k => scan(localStorage.getItem(k)));
  if (!found.size) return alert('Aucun prélèvement manquant trouvé sur ce téléphone. Essayez sur les autres téléphones.');
  const list = [...found.values()];
  if (!confirm(list.length + ' prélèvement(s) trouvé(s) :\n' + list.map(k => k.date + ' · ' + k.sp + ' · ' + (k.tireur || '')).join('\n') + '\n\nLes remettre dans l’historique ?')) return;
  if (!Array.isArray(s.kills)) s.kills = [];
  s.kills.push(...list); saveState(); renderAll(); ChiefConsole.render();
}
