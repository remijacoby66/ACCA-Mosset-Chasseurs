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
        try { go(startTab); } catch (e) { setTimeout(() => { try { go(startTab); } catch (e2) { try { V2.jrNote('Démarrage : ' + String(e2 && e2.message || e2), 'demarrage'); } catch (e3) {} } }, 0); } /* v475 : un affichage trop tôt ne doit jamais arrêter le chargement de l'appli */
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
  const merge = (base, local, remote) => {
    if (same(base, local)) return remote;
    if (same(base, remote)) return local;
    if (obj(local) && obj(remote) && !Array.isArray(local) && !Array.isArray(remote)) {
      const o = {};
      const tl = Number(local._presenceUpdatedAt) || 0, tr = Number(remote._presenceUpdatedAt) || 0;
      const hasTs = ('_presenceUpdatedAt' in local) || ('_presenceUpdatedAt' in remote);
      for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
        let m;
        if (hasTs && PRES.includes(k) && tl !== tr && !same(local[k], remote[k])) m = tl > tr ? local[k] : remote[k];
        else m = merge(obj(base) ? base[k] : undefined, local[k], remote[k]);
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
  fbRef.on('value', snap => {
    const val = syKeys(snap.val(), syDec), remote = syPick(val);
    try { syDocsDepuis(val && val.hunters); } catch (e) {}
    try { boarMigre(val); } catch (e) {}
    // v254 : si le serveur n'a rien changé d'utile (simple horodatage, abonnement push…), on ne redessine pas l'écran
    try { const sg = JSON.stringify(remote); if (syReady && sg === window._sySig) { window._syRecv = Date.now(); return; } window._sySig = sg; } catch (e) {}
    SYN.recu = SYN.etiq(snap.child ? snap.child(SY_NB) : null);
    // premier lancement : le serveur fait foi ; s'il est vide, on l'alimente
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
// ===================== v212 : fiabilité + sécurité + appel + bilan =====================
var V2 = {};
V2.esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
V2.hhmm = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
V2.DEF = 'Tir fichant 30° - gilet fluo - arme déchargée hors poste';
V2.sess = () => { // séance du jour (créée si besoin, sans toucher à l'autre demi-journée)
  if (!s.battues || typeof s.battues !== 'object') s.battues = {};
  if (!s.battues[D]) s.battues[D] = { activeSession: SESS, sessions: {} };
  const r = s.battues[D];
  if (!r.sessions || typeof r.sessions !== 'object') r.sessions = {};
  if (!r.sessions[SESS]) r.sessions[SESS] = { zoneId: '', secteur: '', consignes: s.defaultConsigneText || V2.DEF, as: {}, trackers: [], incidents: [], consignesAck: {}, consignesSent: {} };
  const o = r.sessions[SESS];
  if (!o.consignesAck || typeof o.consignesAck !== 'object') o.consignesAck = {};
  return o;
};
V2.flush = () => { s.updatedAt = Date.now(); persistLocalStateNow(); return syncNow(); };

// ---------- 1. FIABILITÉ ----------
// stockage du téléphone
V2.storage = () => { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } } catch (e) {} return n; };
V2.storageBanner = () => {
  let b = document.getElementById('v2-store'); const pct = V2.storage() / 5e6 * 100;
  if (pct < 80) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'v2-store'; b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:78px;z-index:2900;background:#fff7ed;border:2px solid #b85d19;border-radius:14px;padding:10px 12px;font:700 12px "Plus Jakarta Sans",sans-serif;color:#7c3a0b;box-shadow:0 6px 20px rgba(0,0,0,.25)'; document.body.appendChild(b); }
  b.innerHTML = '⚠️ Mémoire du téléphone pleine à ' + Math.round(pct) + ' %. Risque de ne plus pouvoir enregistrer.';
};
setInterval(V2.storageBanner, 30000); setTimeout(V2.storageBanner, 4000);
V2.shrink = (src, max, q) => new Promise(res => {
  const im = new Image();
  im.onload = () => { const r = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const o = c.toDataURL('image/jpeg', q); res(o.length < src.length ? o : src); };
  im.onerror = () => res(src); im.src = src;
});
// double tap sur « enregistrer un prélèvement »
(() => {
  const orig = submitKillForm;
  submitKillForm = function (e, prefix) {
    try {
      const sig = [D, SESS, document.getElementById(prefix + 'sp')?.value, document.getElementById(prefix + 'h')?.value, document.getElementById(prefix + 'p')?.value, document.getElementById(prefix + 'w')?.value].join('|');
      const now = Date.now();
      if (V2.lastSig === sig && now - V2.lastKillTs < 30000) {
        if (e && e.preventDefault) e.preventDefault();
        if (!confirm('Le même prélèvement vient d’être enregistré il y a ' + Math.round((now - V2.lastKillTs) / 1000) + ' s. L’ajouter une 2e fois ?')) return;
      }
      V2.lastSig = sig; V2.lastKillTs = now;
    } catch (x) {}
    return orig.apply(this, arguments);
  };
})();
// import « fusionner » : n'efface jamais rien
function importFusion(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const p = JSON.parse(String(ev.target.result || '')); if (backupFromOtherCommune(p)) { inp.value = ''; return; } const c = { k: 0, h: 0, z: 0, po: 0, b: 0 };
      const addById = (key, cnt) => { if (!Array.isArray(p[key])) return; if (!Array.isArray(s[key])) s[key] = []; const have = new Set(s[key].map(x => String(x && x.id))); p[key].forEach(x => { if (x && x.id != null && !have.has(String(x.id))) { s[key].push(x); c[cnt]++; } }); };
      const delK = s.deletedKillIds || {};
      if (Array.isArray(p.kills)) { if (!Array.isArray(s.kills)) s.kills = []; const have = new Set(s.kills.map(x => String(x && x.id))); p.kills.forEach(x => { if (x && x.id && !have.has(String(x.id)) && !delK[x.id]) { s.kills.push(x); c.k++; } }); }
      addById('hunters', 'h'); addById('zones', 'z'); addById('postes', 'po');
      if (p.battues && typeof p.battues === 'object') {
        if (!s.battues) s.battues = {};
        Object.keys(p.battues).forEach(d => {
          const src = p.battues[d]; if (!src || !src.sessions) return;
          if (!s.battues[d]) s.battues[d] = { activeSession: src.activeSession || '1', sessions: {} };
          const dst = s.battues[d]; if (!dst.sessions) dst.sessions = {};
          Object.keys(src.sessions).forEach(sn => {
            const a = src.sessions[sn]; if (!a) return;
            if (!dst.sessions[sn]) { dst.sessions[sn] = JSON.parse(JSON.stringify(a)); c.b++; if (s.deletedBattueSessions) delete s.deletedBattueSessions[d + '_' + sn]; return; }
            const b = dst.sessions[sn];
            ['as', 'consignesAck', 'inPlace'].forEach(k => { if (a[k] && typeof a[k] === 'object') { b[k] = b[k] || {}; Object.keys(a[k]).forEach(x => { if (!(x in b[k])) b[k][x] = a[k][x]; }); } });
            ['trackers', 'incidents'].forEach(k => { if (Array.isArray(a[k])) { b[k] = b[k] || []; const key = t => JSON.stringify([t && (t.id || t.hunterId), t && t.hunterId, t && (t.type || t.lat)]); const have = new Set(b[k].map(key)); a[k].forEach(t => { if (!have.has(key(t))) b[k].push(t); }); } });
            ['zoneId', 'secteur', 'chef', 'hdeb', 'hfin'].forEach(k => { if (!b[k] && a[k]) b[k] = a[k]; });
          });
        });
      }
      const boars = (s.kills || []).filter(k => k && /sanglier/i.test(k.sp || '')).length;
      s.boarSeasonTotal = Math.max(Number(s.boarSeasonTotal) || 0, Number(p.boarSeasonTotal) || 0, boars);
      V2.flush(); renderLoginSelect(); syncMapLayers(); renderAll();
      alert('Fusion terminée — rien n’a été supprimé.\n+' + c.k + ' prélèvement(s), +' + c.h + ' chasseur(s), +' + c.z + ' zone(s), +' + c.po + ' poste(s), +' + c.b + ' battue(s) ajoutée(s).');
    } catch (err) { alert('Impossible de lire ce fichier .json.'); }
    inp.value = '';
  };
  r.readAsText(f);
}


// ---------- Mémoire & photos ----------
V2.IMG = /^data:image/;
// supprime les images d'un objet (récursif) ; scope 'kills' = seulement les photos de tirs, 'permis' = le reste (permis, profils…)
V2.deepStrip = function (o, onlyKeys, garderDocs) {
  let n = 0;
  const walk = (x, key) => {
    if (Array.isArray(x)) { x.forEach((v, i) => { if (typeof v === 'string' && V2.IMG.test(v)) { x[i] = null; n++; } else walk(v, key); }); return; }
    if (!x || typeof x !== 'object') return;
    Object.keys(x).forEach(k => {
      if (/logo|icon|emblem|embleme|^(assuranceDoc|validationDoc)$/i.test(k)) return;
      if (garderDocs && /^(permisPhoto|permitPhoto|photoPermis|permitPhotoData)$/.test(k)) return; // v381 : photos de documents, gardées sur le téléphone
      if (garderDocs && k === 'photo' && key === 'permis') return;
      const v = x[k];
      if (typeof v === 'string' && V2.IMG.test(v)) { delete x[k]; n++; } else walk(v, k);
    });
  };
  walk(o, ''); return n;
};
V2.memHtml = () => {
  const pct = Math.min(100, Math.round(V2.storage() / 5e4)), col = pct >= 80 ? '#dc2626' : pct >= 60 ? '#f59e0b' : '#16a34a';
  return `<div class="text-xs font-bold text-[#13251e]">Mémoire de ce téléphone : ${pct} % utilisée</div>
    <div style="height:10px;background:#e5e7eb;border-radius:99px;overflow:hidden"><div style="height:100%;width:${pct}%;background:${col}"></div></div>`;
};
// supprime TOUT : état local, copies locales (sauvegardes, file d'attente), et tous les noeuds Firebase
V2.stripAll = function (opts) {
  opts = opts || {};
  let n = 0;
  if (!opts.permisOnly) n += V2.deepStrip(s.kills);
  if (!opts.killsOnly) n += V2.deepStrip(s.hunters, null, opts.garderDocs);
  if (!opts.killsOnly && !opts.permisOnly) Object.keys(s).forEach(k => { if (k !== 'kills' && k !== 'hunters' && !/logo|icon|emblem|assuranceDoc|validationDoc/i.test(k)) n += V2.deepStrip(s[k]); });
  return n;
};

V2.purgeLocalCopies = function (garderDocs) {
  let n = 0;
  try {
    const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    keys.forEach(k => {
      if (!/^acca/i.test(k)) return;
      if (k === RECOVERY_SNAPSHOTS_KEY) { localStorage.removeItem(k); return; }
      const raw = localStorage.getItem(k) || ''; if (raw.indexOf('data:image') < 0) return;
      try { const o = JSON.parse(raw); n += V2.deepStrip(o, null, garderDocs); localStorage.setItem(k, JSON.stringify(o)); } catch (e) {}
    });
  } catch (e) {}
  return n;
};
V2.purgeFirebase = function () {
  return new Promise(res => {
    try {
      Promise.resolve(fbRef.transaction(cur => { if (!cur) return cur; const c = JSON.parse(JSON.stringify(cur)); const n = V2.deepStrip(c); return n ? c : cur; }, undefined, false)).then(() => res(true), () => res(false));
    } catch (e) { res(false); }
  });
};
// mode « sans photo » : toute photo ajoutée est retirée avant l'envoi
(() => { const o = syncNow; syncNow = function () { try { if (s.noPhotos) V2.stripAll({ garderDocs: true }); } catch (e) {} return o.apply(this, arguments); }; })();

// v240 : suppression unique et définitive de toutes les photos existantes (les pièces jointes assurance / timbre sont conservées)
V2.autoPurgeOnce = function () {
  try {
    if (localStorage.getItem('acca_ph_purged_v240')) return;
    if (typeof syReady !== 'undefined' && !syReady) return setTimeout(V2.autoPurgeOnce, 4000);
    let n = V2.stripAll({ garderDocs: true });
    if (s.seasonArchives) n += V2.deepStrip(s.seasonArchives);
    n += V2.purgeLocalCopies(true);
    localStorage.setItem('acca_ph_purged_v240', String(Date.now()));
    if (n) { s.updatedAt = Date.now(); persistLocalStateNow(); try { syncNow(); } catch (e) {} }
  } catch (e) {}
};
setTimeout(V2.autoPurgeOnce, 12000);


// ===== v247 : carte hors réseau (IGN) + position en direct (visible du chef seulement) =====
V2.TILE_CACHE = 'acca-tiles-v1';
V2.tileXY = (lat, lng, z) => { const n = Math.pow(2, z), r = lat * Math.PI / 180; return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; };
V2.areaBox = () => {
  const pts = [];
  try { (s.mossetPts || []).forEach(p => pts.push(p)); (s.zones || []).forEach(z => z && (z.pts || []).forEach(p => pts.push(p))); } catch (e) {}
  let ok = pts.filter(p => Array.isArray(p) && isFinite(+p[0]) && isFinite(+p[1]));
  if (ok.length < 3) ok = MOS;
  const la = ok.map(p => +p[0]), ln = ok.map(p => +p[1]), pad = 0.01;
  return { s: Math.min(...la) - pad, n: Math.max(...la) + pad, w: Math.min(...ln) - pad, e: Math.max(...ln) + pad };
};
V2.tileUrls = (zmin, zmax) => {
  const b = V2.areaBox(), out = [];
  for (let z = zmin; z <= zmax; z++) {
    const a = V2.tileXY(b.n, b.w, z), c = V2.tileXY(b.s, b.e, z);
    for (let x = a[0]; x <= c[0]; x++) for (let y = a[1]; y <= c[1]; y++) {
      [IGN_PLAN_URL, IGN_ORTHO_URL].forEach(t => out.push(t.replace('{z}', z).replace('{x}', x).replace('{y}', y)));
    }
  }
  for (let z = 8; z <= 14; z++) { const a = V2.tileXY(b.n, b.w, z), c = V2.tileXY(b.s, b.e, z); for (let x = a[0]; x <= c[0]; x++) for (let y = a[1]; y <= c[1]; y++) out.push('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + z + '/' + x + '/' + y + '.png'); }
  return out;
};
V2._off = null;
V2.offDownload = async () => {
  if (!('caches' in window)) return alert('Ce navigateur ne permet pas de garder la carte hors réseau.');
  if (V2._off && V2._off.run) return;
  let zmax = 16, urls = V2.tileUrls(12, zmax);
  while (urls.length > 4500 && zmax > 13) { zmax--; urls = V2.tileUrls(12, zmax); }
  if (!confirm('Télécharger la carte IGN (plan + photo) de la commune pour l’utiliser sans réseau ?\n\n' + urls.length + ' images, environ ' + Math.round(urls.length * 28 / 1024) + ' Mo. À faire en wifi.')) return;
  const cache = await caches.open(V2.TILE_CACHE);
  V2._off = { run: true, done: 0, err: 0, total: urls.length };
  V2.offPaint();
  let i = 0;
  const worker = async () => {
    while (i < urls.length && V2._off.run) {
      const u = urls[i++];
      try {
        if (!(await cache.match(u, { ignoreVary: true }))) {
          const r = await fetch(u, { mode: 'cors' });
          if (r.ok) await cache.put(u, r); else V2._off.err++;
        }
      } catch (e) { V2._off.err++; }
      V2._off.done++;
      if (V2._off.done % 25 === 0) V2.offPaint();
    }
  };
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  const st = V2._off; V2._off = null;
  if (st.err < st.total * 0.1) { try { localStorage.setItem('acca_offline_map_v1', JSON.stringify({ at: Date.now(), n: st.total - st.err, z: zmax })); } catch (e) {} V2.toast('✅ Carte hors réseau prête'); }
  else alert('Téléchargement incomplet (' + st.err + ' images en échec). Réessaie avec une meilleure connexion.');
  V2.offPaint();
};
V2.offClear = async () => { if (!confirm('Supprimer la carte hors réseau de ce téléphone ?')) return; try { await caches.delete(V2.TILE_CACHE); localStorage.removeItem('acca_offline_map_v1'); } catch (e) {} V2.offPaint(); };
V2.offHtml = () => {
  const o = V2._off, i = V2.offInfo();
  if (o && o.run) return `<div class="text-xs font-bold text-[#153b2e]">Téléchargement : ${Math.round(o.done * 100 / o.total)} % (${o.done}/${o.total})</div><div class="h-2 rounded bg-slate-200 overflow-hidden"><div style="width:${Math.round(o.done * 100 / o.total)}%" class="h-2 bg-[#2f7d57]"></div></div><button type="button" onclick="V2.offStop()" class="btn btn-soft w-full text-xs py-2">Arrêter</button>`;
  if (i) return `<div class="text-xs font-bold text-emerald-700">✅ Carte enregistrée le ${new Date(i.at).toLocaleDateString('fr-FR')} (${i.n} images)</div><div class="grid grid-cols-2 gap-2"><button type="button" onclick="V2.offDownload()" class="btn btn-soft text-xs py-2">Mettre à jour</button><button type="button" onclick="V2.offClear()" class="btn btn-soft text-xs py-2">Supprimer</button></div>`;
  return `<button type="button" onclick="V2.offDownload()" class="btn btn-accent w-full text-xs py-2.5">Télécharger la carte</button>`;
};
V2.offPaint = () => { const b = document.getElementById('v2-off-state'); if (b) b.innerHTML = V2.offHtml(); };
// bascule automatique du fond selon le réseau
window.addEventListener('offline', () => { try { const sel = document.getElementById('map-layer-sel'); if (sel && typeof setBaseLayer === 'function' && !/^ign/.test(sel.value)) { sel.value = 'ign'; setBaseLayer('ign'); V2.toast('Hors réseau : fond IGN'); } } catch (e) {} });
window.addEventListener('online', () => { try { const sel = document.getElementById('map-layer-sel'); if (sel && sel.value === 'ign' && typeof setBaseLayer === 'function') { const k = ['hyb', 'sat', 'topo'].includes(s.defaultMapLayer) ? s.defaultMapLayer : 'hyb'; sel.value = k; setBaseLayer(k); } } catch (e) {} });
try { if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}

// ----- position en direct : le chasseur choisit, seul le chef la voit -----
V2.liveKey = 'acca_live_share_v1';
V2.liveOn = () => { try { return localStorage.getItem(V2.liveKey) === '1'; } catch (e) { return false; } };
V2.liveRef = () => { const me = getCurrentHunter && getCurrentHunter(); if (!me) return null; return firebase.database().ref('acca_live_v1/' + ROOT_NAME + '/' + String(me.id).replace(/[.#$\[\]\/]/g, '_')); };
V2.liveSet = on => {
  try { localStorage.setItem(V2.liveKey, on ? '1' : '0'); } catch (e) {}
  if (on) { V2.liveStart(); } else { V2.liveStop(true); }
  const b = document.getElementById('v2-live-state'); if (b) b.innerHTML = V2.liveHtml();
};
V2.liveHtml = () => `<label class="flex items-center gap-2 text-xs font-extrabold"><input type="checkbox" ${V2.liveOn() ? 'checked' : ''} onchange="V2.liveSet(this.checked)"> Partager ma position avec le chef</label>${V2._liveErr ? `<div class="text-[11px] text-red-600">${V2.esc(V2._liveErr)}</div>` : ''}`;
V2.liveCard = () => `<div class="sheet space-y-2"><div class="text-sm font-extrabold text-[#13251e]">📍 Ma position pour le chef</div>
  <div class="text-xs text-slate-600 leading-snug">Désactivé par défaut. Si tu l’actives, le chef voit où tu es pendant que tu es marqué présent et que l’app est ouverte. Ta position est effacée quand tu fermes l’app ou que tu désactives.</div>
  <div id="v2-live-state">${V2.liveHtml()}</div></div>`;
V2._lw = null; V2._ll = null;
V2.liveStop = remove => {
  try { if (V2._lw != null) navigator.geolocation.clearWatch(V2._lw); } catch (e) {}
  V2._lw = null;
  if (remove) { try { const r = V2.liveRef(); r && r.remove(); } catch (e) {} }
};
V2.liveStart = () => {
  if (V2._lw != null || !V2.liveOn() || !navigator.geolocation) return;
  let me = null; try { me = getCurrentHunter(); } catch (e) {}
  if (!me) return;
  try { const r = V2.liveRef(); if (r && r.onDisconnect) r.onDisconnect().remove(); } catch (e) {}
  V2._lw = navigator.geolocation.watchPosition(p => {
    try {
      if (!V2.liveOn()) return;
      const sd = getSessionData(D, SESS);
      if (!isHunterPresentForDate(me, D, SESS)) return;
      const now = Date.now(), la = p.coords.latitude, ln = p.coords.longitude, l = V2._ll;
      const moved = l ? Math.hypot((la - l.la) * 111000, (ln - l.ln) * 82000) : 999;
      if (l && now - l.t < 20000) return;
      if (l && moved < 10 && now - l.t < 90000) return;
      V2._ll = { la, ln, t: now };
      const r = V2.liveRef(); if (!r) return;
      r.set({ n: hn(me), la: +la.toFixed(6), ln: +ln.toFixed(6), a: Math.round(p.coords.accuracy || 0), t: now }).then(() => { if (V2._liveErr) { V2._liveErr = ''; } }).catch(e => { V2._liveErr = 'Envoi impossible : ' + (e && e.message || e); });
    } catch (e) {}
  }, e => { V2._liveErr = 'Position non disponible (autorise la localisation).'; }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
};
// côté chef
V2._chiefLive = { on: false, ref: null, data: {}, markers: {}, timer: null };
V2.liveChiefBtn = () => { const n = Object.keys(V2._chiefLive.data).length; return `<button type="button" id="btn-live-chief" onclick="V2.liveChiefToggle()" class="btn !py-2 !px-3 !text-xs shadow-md whitespace-nowrap ${V2._chiefLive.on ? '' : 'btn-soft'}">👥 En direct${V2._chiefLive.on ? ' (' + n + ')' : ''}</button>`; };
V2.liveChiefToggle = () => {
  const L = V2._chiefLive;
  if (L.on) { L.on = false; try { L.ref && L.ref.off(); } catch (e) {} clearInterval(L.timer); Object.values(L.markers).forEach(m => { try { map.removeLayer(m); } catch (e) {} }); L.markers = {}; L.data = {}; }
  else {
    L.on = true;
    try {
      L.ref = firebase.database().ref('acca_live_v1/' + ROOT_NAME);
      L.ref.on('value', sn => { L.data = sn.val() || {}; V2.liveChiefDraw(true); }, err => { V2.toast('Lecture impossible : ' + (err && err.message || err)); });
    } catch (e) { V2.toast('Direct indisponible'); }
    L.timer = setInterval(() => V2.liveChiefDraw(false), 15000);
  }
  V2.liveChiefRefreshBtn();
};
V2.liveChiefRefreshBtn = () => { const sl = document.getElementById('map-top-left-slot'); const b = document.getElementById('btn-live-chief'); if (b) b.outerHTML = V2.liveChiefBtn(); };
V2.liveChiefDraw = fit => {
  const L = V2._chiefLive; if (!L.on || typeof map === 'undefined' || !map) return;
  const now = Date.now(), seen = {}, pts = [];
  Object.keys(L.data).forEach(k => {
    const d = L.data[k]; if (!d || !isFinite(+d.la) || !isFinite(+d.ln)) return;
    const age = now - (+d.t || 0); if (age > 15 * 60000) { return; }
    seen[k] = 1; pts.push([+d.la, +d.ln]);
    const col = age < 90000 ? '#16a34a' : age < 300000 ? '#f59e0b' : '#94a3b8';
    const ini = String(d.n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const html = `<div style="background:${col};color:#fff;border:2px solid #fff;border-radius:999px;width:30px;height:30px;display:flex;align-items:center;justify-content:center;font:800 11px sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.4)">${V2.esc(ini)}</div>`;
    const ic = L_icon(html);
    const txt = `<b>${V2.esc(d.n || '')}</b><br>il y a ${age < 60000 ? Math.round(age / 1000) + ' s' : Math.round(age / 60000) + ' min'}`;
    if (L.markers[k]) { L.markers[k].setLatLng([+d.la, +d.ln]); L.markers[k].setIcon(ic); L.markers[k].setPopupContent(txt); }
    else L.markers[k] = window.L.marker([+d.la, +d.ln], { icon: ic, zIndexOffset: 900 }).addTo(map).bindPopup(txt);
  });
  Object.keys(L.markers).forEach(k => { if (!seen[k]) { try { map.removeLayer(L.markers[k]); } catch (e) {} delete L.markers[k]; } });
  if (fit && pts.length && !L._fitted) { try { map.fitBounds(pts, { padding: [40, 40], maxZoom: 17 }); } catch (e) {} L._fitted = true; }
  const b = document.getElementById('btn-live-chief'); if (b) b.innerHTML = '👥 En direct (' + Object.keys(seen).length + ')';
};
function L_icon(html) { return window.L.divIcon({ html, className: '', iconSize: [30, 30], iconAnchor: [15, 15] }); }
setInterval(cdoBg(() => { try { if (V2.liveOn() && V2._lw == null) V2.liveStart(); } catch (e) {} }), 15000);
setTimeout(() => { try { V2.liveStart(); } catch (e) {} }, 4000);
// ===== v249 : vue 3D (relief + photo IGN + zones/postes) =====
V2.DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
V2.ML_VER = '4.7.1';
V2.loadML = () => new Promise((res, rej) => {
  if (window.maplibregl) return res();
  const base = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/' + V2.ML_VER + '/maplibre-gl.';
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'min.css'; document.head.appendChild(l);
  const sc = document.createElement('script'); sc.src = base + 'min.js'; sc.onload = () => res(); sc.onerror = () => rej(new Error('bibliothèque 3D indisponible (réseau ?)'));
  document.head.appendChild(sc);
});
V2.m3 = null;
V2.close3d = () => { try { V2.m3 && V2.m3.remove(); } catch (e) {} V2.m3 = null; const d = document.getElementById('v2-3d'); if (d) d.remove(); };
// ===== v249 : carte interactive en 3D (reprend ce que la carte plate affiche) =====
V2.e3 = { m: null, el: null, sig: '', markers: [], on: false, busy: false, fail: false, badge: null };
// v375 : sur un téléphone peu puissant (peu de mémoire ou processeur faible), la carte s'ouvre en 2D tant que le chasseur n'a pas choisi la 3D lui-même
V2.weak = () => { try { const n = navigator, ios = /iPhone|iPad|iPod/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1); if (ios) return false; const mem = Number(n.deviceMemory) || 0, cpu = Number(n.hardwareConcurrency) || 0; return (mem > 0 && mem <= 3) || (cpu > 0 && cpu <= 4) || Boolean(n.connection && n.connection.saveData); } catch (e) { return false; } };
V2.e3pref = () => { try { const v = localStorage.getItem('acca_map3d_v1'); if (v === '0') return false; if (v === '1') return true; return !V2.weak(); } catch (e) { return true; } };
V2.e3webgl = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } };
V2.e3visible = () => { const p = document.getElementById('ter-panel-map'), v = document.getElementById('v-territoire'); return !!(p && v && !v.classList.contains('hidden') && !p.classList.contains('hidden') && p.clientWidth > 50 && p.clientHeight > 50); };
V2.e3circle = (c, r) => { const out = [], k = 48, dLat = r / 111320, dLng = r / (111320 * Math.cos(c.lat * Math.PI / 180)); for (let i = 0; i <= k; i++) { const a = i / k * 2 * Math.PI; out.push([c.lng + dLng * Math.cos(a), c.lat + dLat * Math.sin(a)]); } return [out]; };
V2.e3collect = () => {
  const fills = [], lines = [], mk = [], pts = [];
  const ring = a => { const r = a.map(p => [p.lng, p.lat]); if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push(r[0]); return r; };
  map.eachLayer(l => {
    try {
      if (l instanceof L.Circle) { const o = l.options || {}, c = l.getLatLng(); const rg = V2.e3circle(c, l.getRadius()); fills.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', fo: o.fillOpacity == null ? 0.2 : o.fillOpacity }, geometry: { type: 'Polygon', coordinates: rg } }); lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: rg[0] } }); }
      else if (l instanceof L.CircleMarker) { const o = l.options || {}, c = l.getLatLng(); pts.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', c: o.color || '#fff', r: l.getRadius ? l.getRadius() : 6, fo: o.fillOpacity == null ? 0.2 : o.fillOpacity }, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } }); }
      else if (l instanceof L.Polygon) { const o = l.options || {}; let ll = l.getLatLngs(); if (ll.length && !Array.isArray(ll[0])) ll = [ll]; const rings = (Array.isArray(ll[0][0]) ? ll.reduce((a, b) => a.concat(b), []) : ll).filter(r => r.length >= 3).map(ring); if (!rings.length) return; fills.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', fo: o.fill === false ? 0 : (o.fillOpacity == null ? 0.2 : o.fillOpacity) }, geometry: { type: 'Polygon', coordinates: [rings[0]] } }); lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: rings[0] } }); }
      else if (l instanceof L.Polyline) { const o = l.options || {}; let ll = l.getLatLngs(); if (ll.length && Array.isArray(ll[0])) ll = ll[0]; if (ll.length < 2) return; lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: ll.map(p => [p.lng, p.lat]) } }); }
      else if (l instanceof L.Marker) { const ic = l._icon; if (!ic || !l.getLatLng || (typeof userGpsMarker !== 'undefined' && l === userGpsMarker)) return; const ll = l.getLatLng(); mk.push({ l, ll, drag: !!(l.dragging && l.dragging.enabled && l.dragging.enabled()), html: ic.innerHTML, w: (l.options.icon.options.iconSize || [0, 0])[0], h: (l.options.icon.options.iconSize || [0, 0])[1], an: l.options.icon.options.iconAnchor || null, img: ic.tagName === 'IMG' ? ic.src : '' }); }
    } catch (e) {}
  });
  return { fills, lines, mk, pts };
};
V2.e3dotCol = html => { const m = /<b[^>]*style="[^"]*background:\s*([^;"]+)/.exec(html || ''); return m ? m[1].trim() : ''; };
V2.e3draw = force => {
  const E3 = V2.e3; if (!E3.on || !E3.m || !E3.m.isStyleLoaded() || E3.drag) return;
  if (!force && E3.m.isMoving && E3.m.isMoving()) return;
  const c = V2.e3collect();
  const sig = JSON.stringify([c.fills, c.lines, c.pts]) + c.mk.map(x => x.ll.lat + ',' + x.ll.lng + (x.drag ? 'D' : '') + x.html).join('|');
  const bd = document.getElementById('map-ctx-badge'); const bh = bd ? bd.innerHTML : '';
  if (E3.badge) { if (E3.badge.innerHTML !== bh) E3.badge.innerHTML = bh; E3.badge.style.display = bh ? '' : 'none'; }
  if (!force && sig === E3.sig) return; E3.sig = sig;
  E3.m.getSource('o-fill').setData({ type: 'FeatureCollection', features: c.fills });
  E3.m.getSource('o-line').setData({ type: 'FeatureCollection', features: c.lines });
  E3.m.getSource('o-pt').setData({ type: 'FeatureCollection', features: c.pts });
  // v253 : de loin, les postes sont de simples points dessinés par la carte (fluide) ; les étiquettes détaillées n'apparaissent qu'en zoomant, et seulement dans l'écran
  c.mk.forEach(x => { x.dot = V2.e3dotCol(x.html); });
  E3.m.getSource('o-dot').setData({ type: 'FeatureCollection', features: c.mk.filter(x => x.dot).map(x => ({ type: 'Feature', properties: { c: x.dot }, geometry: { type: 'Point', coordinates: [x.ll.lng, x.ll.lat] } })) });
  E3.mk = c.mk; V2.e3dom(); V2.e3gps();
};
V2.e3dom = () => {
  const E3 = V2.e3; if (!E3.on || !E3.m || !E3.mk) return;
  const z = E3.m.getZoom(), bnd = E3.m.getBounds(), pad = 0.15;
  const w = bnd.getWest() - (bnd.getEast() - bnd.getWest()) * pad, e = bnd.getEast() + (bnd.getEast() - bnd.getWest()) * pad, so = bnd.getSouth() - (bnd.getNorth() - bnd.getSouth()) * pad, n = bnd.getNorth() + (bnd.getNorth() - bnd.getSouth()) * pad;
  const want = new Map();
  // v255 : les noms restent affichés (en plus petit) dès qu'il n'y a pas trop de repères à l'écran
  const nView = E3.mk.filter(x => x.ll.lng >= w && x.ll.lng <= e && x.ll.lat >= so && x.ll.lat <= n).length;
  const zMin = nView <= 40 ? 12 : (nView <= 90 ? 13.3 : 14.3);
  const sc = z < 13.5 ? 0.62 : z < 14.5 ? 0.78 : z < 15.5 ? 0.9 : 1;
  E3.mk.forEach(x => {
    const inView = x.ll.lng >= w && x.ll.lng <= e && x.ll.lat >= so && x.ll.lat <= n;
    if (!(x.drag || (inView && (!x.dot || z >= zMin)))) return;
    want.set(x.ll.lat + ',' + x.ll.lng + (x.drag ? 'D' : '') + '|' + x.html, x);
  });
  const have = E3.dom || (E3.dom = new Map());
  have.forEach((mm, k) => { if (!want.has(k)) { mm.remove(); have.delete(k); } });
  want.forEach((x, k) => {
    if (have.has(k)) { have.get(k)._x = x; return; }
    const el = document.createElement('div'); el.style.cssText = 'width:' + x.w + 'px;height:' + x.h + 'px;cursor:pointer';
    const inner = document.createElement('div'); inner.className = 'e3sc'; inner.style.cssText = 'transform-origin:0 0'; el.appendChild(inner);
    if (x.img) { const im = document.createElement('img'); im.src = x.img; inner.appendChild(im); } else inner.innerHTML = x.html;
    const off = x.an ? [x.w / 2 - x.an[0], x.h / 2 - x.an[1]] : [0, 0];
    const mm = new maplibregl.Marker({ element: el, offset: off, draggable: !!x.drag, opacityWhenCovered: '1' }).setLngLat([x.ll.lng, x.ll.lat]);
    mm._x = x;
    const L1 = () => mm._x.l;
    el.addEventListener('click', ev => { ev.stopPropagation(); try { L1().fire('click', { originalEvent: ev, latlng: L1().getLatLng(), target: L1() }); } catch (e) {} });
    el.addEventListener('contextmenu', ev => { ev.preventDefault(); try { L1().fire('contextmenu', { originalEvent: ev, latlng: L1().getLatLng(), target: L1() }); } catch (e) {} });
    ['mousedown', 'touchstart'].forEach(nm => el.addEventListener(nm, ev => { try { L1().fire(nm, { originalEvent: ev }); } catch (e) {} }, { passive: true }));
    ['mouseup', 'touchend', 'touchcancel'].forEach(nm => el.addEventListener(nm, ev => { try { L1().fire(nm === 'touchcancel' ? 'touchend' : nm, { originalEvent: ev }); } catch (e) {} }, { passive: true }));
    if (x.drag) {
      mm.on('dragstart', () => { E3.drag = true; });
      mm.on('drag', () => { const p = mm.getLngLat(); try { L1().setLatLng([p.lat, p.lng]); L1().fire('drag', { target: L1(), latlng: L1().getLatLng() }); } catch (e) {} });
      mm.on('dragend', () => { const p = mm.getLngLat(); try { L1().setLatLng([p.lat, p.lng]); } catch (e) {} E3.drag = false; try { L1().fire('dragend', { target: L1() }); } catch (e) {} setTimeout(() => V2.e3draw(true), 120); });
    }
    mm.addTo(E3.m); have.set(k, mm);
  });
  have.forEach(mm => { const i = mm.getElement().firstChild; if (i && i.style) i.style.transform = sc === 1 ? '' : 'scale(' + sc + ')'; });
  try { V2.e3declut(); } catch (e) {}
};
// v312 : carte lisible — quand des repères se chevauchent, les moins importants perdent d'abord leurs noms (icône seule), puis sont masqués ; on les retrouve en zoomant
V2.declut = (all, setZ) => {
  const rank = h => /gps-moi|zsp-lbl/.test(h) ? 0 : /mirador-occupe|chasseur-poste|pmx-fig/.test(h) ? 1 : /traqueur/.test(h) ? 2 : /pkx/.test(h) ? 3 : /local/.test(h) ? 4 : /pmx/.test(h) ? 5 : /lg-lbl/.test(h) ? 5.5 : 6;
  const box = (el, sel) => { let r = null; el.querySelectorAll(sel).forEach(n => { if (getComputedStyle(n).display === 'none') return; const b = n.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return; r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; }); return r; };
  const hit = (a, L) => L.some(b => a.l + 3 < b.r && a.r - 3 > b.l && a.t + 3 < b.b && a.b - 3 > b.t);
  all.forEach(o => { o.el.classList.remove('e3min', 'e3off'); o.rk = o.drag ? 0 : rank(o.html || ''); if (o.rk === 0) o.drag = true; }); // v329 : mon point GPS n'est jamais masqué
  all.sort((a, b) => a.rk - b.rk);
  const kept = [];
  all.forEach((o, i) => {
    if (setZ) o.el.style.zIndex = String(500 - i);
    let r = box(o.el, '*'); if (!r) return;
    if (o.drag || !hit(r, kept)) { kept.push(r); return; }
    o.el.classList.add('e3min'); r = box(o.el, 'img,.pkx-n');
    if (r && (!hit(r, kept) || o.rk <= 4)) { kept.push(r); return; } // chasseurs postés, traqueurs, prélèvements et local restent toujours visibles (icône seule au besoin)
    o.el.classList.add('e3off');
  });
};
V2.e3declut = () => { const E3 = V2.e3; if (!E3.on || !E3.dom) return; V2.declut([...E3.dom.values()].map(mm => ({ el: mm.getElement(), html: (mm._x && mm._x.html) || mm.getElement().innerHTML, drag: !!(mm._x && mm._x.drag) })), true); };
V2.declut2d = () => { const ct = document.getElementById('map'); if (!ct || !ct.offsetWidth) return; V2.declut([...ct.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon')].map(el => ({ el, html: el.innerHTML, drag: el.classList.contains('leaflet-marker-draggable') })), false); };

V2.e3style = () => ({ version: 8, sources: {
  ortho: { type: 'raster', tiles: [IGN_ORTHO_URL], tileSize: 256, maxzoom: 18, attribution: '© IGN' },
  plan: { type: 'raster', tiles: [IGN_PLAN_URL], tileSize: 256, maxzoom: 18, attribution: '© IGN' },
  dem: { type: 'raster-dem', tiles: [V2.DEM_URL], tileSize: 256, maxzoom: 14, encoding: 'terrarium', attribution: 'Relief : Mapzen/AWS' },
  'o-fill': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  'o-line': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  'o-pt': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  'o-dot': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }
}, layers: [
  { id: 'plan', type: 'raster', source: 'plan', layout: { visibility: 'none' } },
  { id: 'ortho', type: 'raster', source: 'ortho' },
  { id: 'o-f', type: 'fill', source: 'o-fill', paint: { 'fill-color': ['get', 'fc'], 'fill-opacity': ['get', 'fo'] } },
  { id: 'o-l', type: 'line', source: 'o-line', filter: ['==', ['get', 'd'], 0], paint: { 'line-color': ['get', 'c'], 'line-width': ['get', 'w'] } },
  { id: 'o-ld', type: 'line', source: 'o-line', filter: ['==', ['get', 'd'], 1], paint: { 'line-color': ['get', 'c'], 'line-width': ['get', 'w'], 'line-dasharray': [2, 2] } },
  { id: 'o-p', type: 'circle', source: 'o-pt', paint: { 'circle-radius': ['get', 'r'], 'circle-color': ['get', 'fc'], 'circle-stroke-color': ['get', 'c'], 'circle-stroke-width': 2, 'circle-pitch-alignment': 'map' } },
  { id: 'o-d', type: 'circle', source: 'o-dot', maxzoom: 14.3, paint: { 'circle-radius': 6, 'circle-color': ['get', 'c'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } }
], terrain: { source: 'dem', exaggeration: 1.4 } });
V2.e3on = async () => {
  const E3 = V2.e3; if (E3.on || E3.fail || !V2.e3visible() || !V2.e3webgl()) return;
  if (!E3.m) {
    try { await V2.loadML(); } catch (e) { E3.fail = true; return; }
    if (!V2.e3visible()) return;
    const host = document.getElementById('ter-panel-map'), mapEl = document.getElementById('map');
    const el = document.createElement('div'); el.id = 'map3d'; el.style.cssText = 'position:absolute;inset:0;z-index:5;display:none'; mapEl.after(el); E3.el = el;
    const bd = document.createElement('div'); bd.style.cssText = 'position:absolute;left:8px;bottom:24px;z-index:6;background:rgba(15,46,36,.92);color:#f3ead8;font:800 11px "Plus Jakarta Sans",sans-serif;padding:5px 9px;border-radius:10px;pointer-events:none;max-width:70%'; el.appendChild(bd); E3.badge = bd;
    const c = map.getCenter();
    try {
      E3.m = new maplibregl.Map({ container: el, style: V2.e3style(), center: [c.lng, c.lat], zoom: Math.max(1, map.getZoom() - 1), pitch: 60, bearing: 0, maxPitch: 80, attributionControl: { compact: true }, pixelRatio: Math.min(window.devicePixelRatio || 1, 2), fadeDuration: 0, maxTileCacheSize: 150, refreshExpiredTiles: false });
    } catch (e) { E3.fail = true; el.remove(); E3.m = null; return; }
    E3.m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    // les outils de tracé (poste, traqueur, zone) fonctionnent aussi en 3D : on transmet le toucher à la carte plate, qui garde toute la logique
    E3.m.on('click', ev => { try { if (!(activeMapToolMode || window._editingZoneContourId)) return; map.fire('click', { latlng: L.latLng(+ev.lngLat.lat.toFixed(6), +ev.lngLat.lng.toFixed(6)), originalEvent: ev.originalEvent }); setTimeout(() => V2.e3draw(true), 80); } catch (e) {} });
    E3.m.on('moveend', () => { try { V2.e3dom(); } catch (e) {} });
    E3.m.on('moveend', ev => { if (E3.busy || !E3.on || !ev.originalEvent) return; E3.busy = true; try { const ce = E3.m.getCenter(); map.setView([ce.lat, ce.lng], Math.round((E3.m.getZoom() + 1) * 10) / 10, { animate: false }); } catch (e) {} setTimeout(() => { E3.busy = false; }, 50); });
    map.on('moveend', () => { if (!E3.on || E3.busy || !E3.m) return; E3.busy = true; try { const ce = map.getCenter(); E3.m.jumpTo({ center: [ce.lng, ce.lat], zoom: Math.max(1, map.getZoom() - 1) }); } catch (e) {} setTimeout(() => { E3.busy = false; }, 50); });
    await new Promise(r => E3.m.once('load', r));
  }
  E3.on = true; E3.sig = '';
  document.getElementById('map').style.visibility = 'hidden'; E3.el.style.display = ''; try { map.removeLayer(curBase); } catch (e) {}
  E3.m.resize(); const ce = map.getCenter(); E3.busy = true; E3.m.jumpTo({ center: [ce.lng, ce.lat], zoom: Math.max(1, map.getZoom() - 1) }); setTimeout(() => { E3.busy = false; }, 80);
  V2.e3layer(); V2.e3draw(true); V2.e3btn();
};
// v345 : en 3D, mon chasseur GPS a son propre repère (il ne se perd plus)
V2.e3gps = () => { try {
  const E3 = V2.e3; if (!E3 || !E3.on || !E3.m || typeof maplibregl === 'undefined') return;
  const ll = (typeof userGpsLatLng !== 'undefined' && userGpsLatLng) ? userGpsLatLng : null;
  if (!ll) { if (E3.gpsMk) { E3.gpsMk.remove(); E3.gpsMk = null; } return; }
  if (!E3.gpsMk) { const el = document.createElement('div'); el.className = 'e3-gps'; el.addEventListener('click', ev => { ev.stopPropagation(); try { V2.gpsMenu(); } catch (x) {} }); el.innerHTML = `<img src="images/carte/moi.webp${typeof IMG_V !== 'undefined' ? IMG_V : ''}" alt="" draggable="false"><div class="e3-gps-halo"></div>`; E3.gpsMk = new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '1' }).setLngLat([ll[1], ll[0]]).addTo(E3.m); }
  else E3.gpsMk.setLngLat([ll[1], ll[0]]);
} catch (e) {} };
V2.e3off = () => {
  const E3 = V2.e3; if (!E3.on) return; E3.on = false; if (E3.gpsMk) { try { E3.gpsMk.remove(); } catch (e) {} E3.gpsMk = null; }
  document.getElementById('map').style.visibility = ''; if (E3.el) E3.el.style.display = 'none'; try { curBase.addTo(map); } catch (e) {}
  try { map.invalidateSize(); } catch (e) {} V2.e3btn();
};
V2.e3layer = () => { const E3 = V2.e3; if (!E3.m) return; const sel = document.getElementById('map-layer-sel'); const plan = sel && sel.value === 'ign'; try { E3.m.setLayoutProperty('ortho', 'visibility', plan ? 'none' : 'visible'); E3.m.setLayoutProperty('plan', 'visibility', plan ? 'visible' : 'none'); } catch (e) {} };
V2.e3btn = () => { const b = document.getElementById('btn-3d'), t = V2.e3.on ? '🗺 2D' : '🏔 3D'; if (b && b.dataset.lb !== t) { b.textContent = t; b.dataset.lb = t; } };
(() => { const o = syncMapLayers; syncMapLayers = function () { const r = o.apply(this, arguments); try { setTimeout(() => V2.e3draw(false), 40); } catch (e) {} return r; }; })();
V2.e3toggle = () => { try { localStorage.setItem('acca_map3d_v1', V2.e3.on ? '0' : '1'); } catch (e) {} if (V2.e3.on) V2.e3off(); else { V2.e3.fail = false; V2.e3on().then(() => { if (!V2.e3.on) V2.toast('3D indisponible (réseau ou téléphone)'); }); } };
setTimeout(() => { try { if (V2.e3pref() && V2.e3webgl() && navigator.onLine !== false) V2.loadML().catch(() => {}); } catch (e) {} }, 6000);
setInterval(() => {
  try {
    const E3 = V2.e3, want = V2.e3pref() && V2.e3visible();
    if (want && !E3.on) V2.e3on(); else if (!want && E3.on && !V2.e3pref()) { V2.e3off(); }
    else if (E3.on) { V2.e3draw(false); if (E3.m) E3.m.resize(); }
    V2.e3btn();
  } catch (e) {}
}, 2000);
// ===== v251 : aperçu de zone du chasseur en 3D =====
V2.pv = { lmap: null, m: null, el: null, btn: null, on: false, sig: '', markers: [], busy: false, fail: false };
V2.pvdraw = force => {
  const P = V2.pv; if (!P.on || !P.m || !P.m.isStyleLoaded() || !P.lmap) return;
  const fills = [], lines = [], mk = [];
  const ring = a => { const r = a.map(p => [p.lng, p.lat]); if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push(r[0]); return r; };
  P.lmap.eachLayer(l => {
    try {
      if (l instanceof L.Circle) { const o = l.options || {}; const rg = V2.e3circle(l.getLatLng(), l.getRadius()); fills.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', fo: o.fillOpacity == null ? 0.2 : o.fillOpacity }, geometry: { type: 'Polygon', coordinates: rg } }); lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: rg[0] } }); }
      else if (l instanceof L.CircleMarker) { return; }
      else if (l instanceof L.Polygon) { const o = l.options || {}; let ll = l.getLatLngs(); if (ll.length && !Array.isArray(ll[0])) ll = [ll]; const r0 = Array.isArray(ll[0][0]) ? ll[0][0] ? ll.reduce((a, b) => a.concat(b), [])[0] : null : ll[0]; if (!r0 || r0.length < 3) return; const rg = ring(r0); fills.push({ type: 'Feature', properties: { fc: o.fillColor || o.color || '#3388ff', fo: o.fill === false ? 0 : (o.fillOpacity == null ? 0.2 : o.fillOpacity) }, geometry: { type: 'Polygon', coordinates: [rg] } }); lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: rg } }); }
      else if (l instanceof L.Polyline) { const o = l.options || {}; let ll = l.getLatLngs(); if (ll.length && Array.isArray(ll[0])) ll = ll[0]; if (ll.length < 2) return; lines.push({ type: 'Feature', properties: { c: o.color || '#3388ff', w: o.weight || 3, d: o.dashArray ? 1 : 0 }, geometry: { type: 'LineString', coordinates: ll.map(p => [p.lng, p.lat]) } }); }
      else if (l instanceof L.Marker) { const ic = l._icon; if (!ic) return; const io = l.options.icon.options, ll = l.getLatLng(); mk.push({ ll, html: ic.innerHTML, w: (io.iconSize || [0, 0])[0], h: (io.iconSize || [0, 0])[1], an: io.iconAnchor || null }); }
    } catch (e) {}
  });
  const sig = JSON.stringify([fills, lines]) + mk.map(x => x.ll.lat + ',' + x.ll.lng + x.html).join('|');
  if (!force && sig === P.sig) return; P.sig = sig;
  P.m.getSource('o-fill').setData({ type: 'FeatureCollection', features: fills });
  P.m.getSource('o-line').setData({ type: 'FeatureCollection', features: lines });
  P.markers.forEach(x => x.remove()); P.markers = [];
  mk.forEach(x => {
    const el = document.createElement('div'); el.style.cssText = 'width:' + x.w + 'px;height:' + x.h + 'px'; const inn = document.createElement('div'); inn.style.cssText = 'transform-origin:0 0'; inn.innerHTML = x.html; el.appendChild(inn);
    P.markers.push(new maplibregl.Marker({ element: el, offset: x.an ? [x.w / 2 - x.an[0], x.h / 2 - x.an[1]] : [0, 0], opacityWhenCovered: '1' }).setLngLat([x.ll.lng, x.ll.lat]).addTo(P.m));
  });
  V2.pvscale();
};
V2.pvfit = () => { const P = V2.pv; try { const b = window._pvBounds; if (!P.on || !P.m || !b || !b.length) return; const la = b.map(x => x[0]), ln = b.map(x => x[1]); P.busy = true; P.m.fitBounds([[Math.min(...ln), Math.min(...la)], [Math.max(...ln), Math.max(...la)]], { padding: { top: 58, left: 26, right: 26, bottom: 18 }, maxZoom: 16, pitch: 55, duration: 0 }); setTimeout(() => { P.busy = false; V2.pvdom && 0; }, 120); } catch (e) {} };
V2.pvscale = () => { const P = V2.pv; if (!P.m) return; const z = P.m.getZoom(), sc = z < 13.5 ? 0.55 : z < 14.5 ? 0.68 : z < 15.5 ? 0.85 : 1; P.markers.forEach(mk => { const i = mk.getElement().firstChild; if (i && i.style) i.style.transform = sc === 1 ? '' : 'scale(' + sc + ')'; }); };
V2.pvbtn = () => { const P = V2.pv, t = P.on ? '🗺 2D' : '🏔 3D'; if (P.btn && P.btn.dataset.lb !== t) { P.btn.textContent = t; P.btn.dataset.lb = t; } }; /* v483 : on ne réécrit le bouton que s'il change (sinon l'appli retravaillait toutes les 2 s) */
V2.pvoff = () => { const P = V2.pv; P.on = false; if (P.el) P.el.style.display = 'none'; V2.pvbtn(); };
V2.pvdestroy = () => { const P = V2.pv; try { P.markers.forEach(x => x.remove()); P.m && P.m.remove(); } catch (e) {} try { P.el && P.el.remove(); P.btn && P.btn.remove(); } catch (e) {} Object.assign(P, { lmap: null, m: null, el: null, btn: null, on: false, sig: '', markers: [] }); };
V2.pvon = async () => {
  const P = V2.pv, host = document.getElementById('hunter-zone-preview'), lm = (typeof hunterPreviewMap !== 'undefined') ? hunterPreviewMap : null;
  if (!host || !lm || P.fail || !V2.e3webgl() || host.clientWidth < 50) return;
  if (P.lmap && P.lmap !== lm) V2.pvdestroy();
  if (!P.m) {
    try { await V2.loadML(); } catch (e) { P.fail = true; return; }
    if (!document.body.contains(host)) return;
    P.lmap = lm;
    const el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;z-index:1000;display:none'; host.appendChild(el); P.el = el;
    const c = lm.getCenter();
    try { P.m = new maplibregl.Map({ container: el, style: V2.e3style(), center: [c.lng, c.lat], zoom: Math.max(1, lm.getZoom() - 1), pitch: 55, bearing: 0, maxPitch: 80, attributionControl: false, pixelRatio: Math.min(window.devicePixelRatio || 1, 2), fadeDuration: 0, maxTileCacheSize: 80, refreshExpiredTiles: false }); }
    catch (e) { P.fail = true; el.remove(); P.m = null; return; }
    P.m.on('zoomend', () => V2.pvscale());
    lm.on('moveend', () => { if (!P.on || P.busy || !P.m) return; P.busy = true; try { const ce = lm.getCenter(); P.m.jumpTo({ center: [ce.lng, ce.lat], zoom: Math.max(1, lm.getZoom() - 1) }); } catch (e) {} setTimeout(() => { P.busy = false; }, 50); });
    P.m.on('moveend', ev => { if (P.busy || !P.on || !ev.originalEvent) return; P.busy = true; try { const ce = P.m.getCenter(); lm.setView([ce.lat, ce.lng], Math.round((P.m.getZoom() + 1) * 10) / 10, { animate: false }); } catch (e) {} setTimeout(() => { P.busy = false; }, 50); });
    await new Promise(r => P.m.once('load', r));
  }
  P.on = true; P.sig = ''; P.el.style.display = '';
  P.m.resize(); const ce = lm.getCenter(); P.busy = true; P.m.jumpTo({ center: [ce.lng, ce.lat], zoom: Math.max(1, lm.getZoom() - 1) }); setTimeout(() => { P.busy = false; }, 80);
  V2.pvdraw(true); V2.pvbtn(); V2.pvfit(); setTimeout(V2.pvscale, 200);
};
V2.pvtoggle = () => { const P = V2.pv; try { localStorage.setItem('acca_map3d_v1', P.on ? '0' : '1'); } catch (e) {} if (P.on) V2.pvoff(); else { P.fail = false; V2.pvon(); } };
setInterval(() => {
  try {
    const P = V2.pv, host = document.getElementById('hunter-zone-preview'), lm = (typeof hunterPreviewMap !== 'undefined') ? hunterPreviewMap : null;
    if (!host || !lm) return;
    if (P.lmap && P.lmap !== lm) V2.pvdestroy();
    // bouton 2D/3D dans le cadre (suit le cadre quand l'écran est redessiné)
    if (!host.querySelector('#pv3d-btn')) {
      const b = document.createElement('button'); b.id = 'pv3d-btn'; b.type = 'button'; b.style.cssText = 'position:absolute;top:8px;right:8px;z-index:1100;background:rgba(15,46,36,.92);color:#fff;border-radius:12px;padding:6px 11px;font:800 12px "Plus Jakarta Sans",sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.35)';
      b.onclick = ev => { ev.stopPropagation(); V2.pvtoggle(); }; host.appendChild(b); V2.pv.btn = b;
    } else V2.pv.btn = host.querySelector('#pv3d-btn');
    if (P.el && !host.contains(P.el)) { P.el = null; try { P.m && P.m.remove(); } catch (e) {} P.m = null; P.on = false; }
    const vis = host.clientWidth > 50 && host.clientHeight > 50;
    if (V2.e3pref() && !P.on && vis) V2.pvon();
    else if (!V2.e3pref() && P.on) V2.pvoff();
    else if (P.on && vis) { P.m.resize(); V2.pvdraw(false); }
    V2.pvbtn();
  } catch (e) {}
}, 1200);
// ---------- Connexion : si l'identifiant est « introuvable », on interroge le serveur puis on réessaie ----------
V2.fetchRemote = () => new Promise(res => {
  const done = ok => { clearTimeout(tm); res(ok); };
  const tm = setTimeout(() => res(false), 7000);
  try {
    const p = (typeof fbRef.once === 'function') ? fbRef.once('value').then(snap => snap.val()) : fbRef.transaction(c => undefined, undefined, false).then(r => r.snapshot.val());
    Promise.resolve(p).then(raw => {
      const val = syKeys(raw, syDec), remote = syPick(val);
      if (!val) return done(false);
      const base = syBase || syPick(s);
      const fu = syFusion(base, syPick(s), remote); syApply(fu.etat);
      syReady = true; syKeep(fu.base); persistLocalStateNow(); done(true);
    }).catch(() => done(false));
  } catch (e) { done(false); }
});
(() => {
  const orig = handleLogin; let busy = false;
  handleLogin = function (e) {
    orig.apply(this, arguments);
    const err = document.getElementById('login-err');
    if (busy || !err || !/introuvable/i.test(err.textContent || '')) return;
    busy = true; const self = this;
    err.textContent = '⏳ Identifiant non trouvé sur ce téléphone, recherche sur le serveur…';
    V2.fetchRemote().then(ok => {
      busy = false;
      orig.call(self, e);
      if (/introuvable/i.test(err.textContent || '')) {
        err.textContent = ok
          ? 'Identifiant introuvable, même sur le serveur. Vérifiez l’orthographe (ex. prenom.nom) ou demandez au chef de relire votre fiche.'
          : 'Identifiant introuvable et le serveur ne répond pas. Vérifiez votre connexion internet puis réessayez.';
      }
    });
  };
})();

// ---------- 2. SÉCURITÉ : émargement, « en place », alerte plein écran ----------
V2.me = () => { try { return getCurrentHunter(); } catch (e) { return null; } };
// Émargement : on affiche les consignes, le chasseur coche « lu » puis signe ; envoi immédiat au chef
signSafetyFromHunterApp = function () {
  const me = V2.me(); if (!me) return alert('Connectez-vous d’abord avec votre identifiant et votre code PIN.');
  const o = V2.sess();
  const txt = o.consignes || s.defaultConsigneText || V2.DEF;
  const done = o.consignesAck[me.id];
  document.getElementById('mc').innerHTML = `
    <div class="font-display font-extrabold text-lg text-[#153b2e]">✍ Émargement · ${V2.esc(fd(D))} · ${V2.esc(sessLabel(SESS))}</div>
    <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#b91c1c] mt-2">🛡 Règles de sécurité en battue</div>
    <div class="rounded-xl p-3 overflow-y-auto" style="background:#fff;border:2px solid #fca5a5;max-height:42vh">${V2.reglesHtml ? V2.reglesHtml(true) : ''}</div>
    <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#b91c1c]">⚠️ Consignes du jour du chef de battue</div>
    <div class="rounded-xl p-3 text-sm font-bold" style="background:#fef2f2;border:2px solid #dc2626;color:#7f1d1d;white-space:pre-wrap">${V2.esc(txt)}</div>
    ${done ? `<div class="text-xs font-bold text-emerald-700">✓ Déjà signé à ${V2.esc(done.at || '')}</div>` : ''}
    <label class="flex items-start gap-2 text-sm font-bold text-[#13251e] cursor-pointer"><input type="checkbox" id="v2-lu" class="mt-1 w-5 h-5" onchange="document.getElementById('v2-sign').disabled=!this.checked"> <span>J’ai lu et compris les consignes de sécurité, je m’engage à les respecter.</span></label>
    <div class="text-[11px] text-slate-500">${V2.esc(hn(me))} · ${V2.esc(V2.hhmm())}</div>
    <button id="v2-sign" disabled onclick="V2.doSign()" class="btn btn-accent w-full py-3" style="opacity:1">✍ Je signe</button>
    <button onclick="closeModal()" class="btn btn-soft w-full py-2 text-xs">Annuler</button>`;
  document.getElementById('modal').classList.remove('hidden');
};
V2.doSign = async function () {
  const me = V2.me(); if (!me) return; const o = V2.sess(); const now = Date.now();
  o.consignesAck[me.id] = { at: V2.hhmm(), by: hn(me), signed: true, ts: now, d: D, updatedAt: now, c: V2.consCle((getSessionData(D, SESS) || {}).consignes) };
  o._ackUpdatedAt = now;
  const i = (s.hunters || []).findIndex(h => String(h.id) === String(me.id));
  if (i > -1) { const h = s.hunters[i]; h.present = true; h.presentByDate = { ...(h.presentByDate || {}), [D]: true }; h.presentBySession = { ...(h.presentBySession || {}), [D + '_' + SESS]: true }; h._presenceUpdatedAt = now; if (h.absentByDate) delete h.absentByDate[D]; }
  closeModal(); renderAll();
  const ok = await V2.flush();
  V2.toast(ok ? '✓ Émargement envoyé au chef de battue' : '✓ Signé sur ce téléphone — sera envoyé dès le réseau');
};
V2.toast = t => { let d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:90px;background:#153b2e;color:#fff;padding:10px 16px;border-radius:14px;font:800 13px "Plus Jakarta Sans",sans-serif;z-index:3500;box-shadow:0 6px 20px rgba(0,0,0,.35);max-width:90vw;text-align:center'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); };
// « Je suis en place / je quitte mon poste »
V2.setPlace = async function (on) {
  const me = V2.me(); if (!me) return alert('Connectez-vous d’abord.');
  const o = V2.sess(); if (!o.inPlace || typeof o.inPlace !== 'object') o.inPlace = {};
  const now = Date.now();
  o.inPlace[me.id] = { on: !!on, at: V2.hhmm(), ts: now, by: hn(me) };
  renderAll(); const ok = await V2.flush();
  V2.toast(on ? (ok ? '📍 Le chef voit que vous êtes en place' : '📍 Enregistré, envoi dès le réseau') : '🚶 Poste quitté — le chef est prévenu');
};
V2.myPlace = function () {
  const me = V2.me(); if (!me) return null;
  const o = ((s.battues || {})[D] || {}).sessions; const ss = o && o[SESS];
  return (ss && ss.inPlace && ss.inPlace[me.id]) || null;
};
// Alerte plein écran (STOP TIR, traque en cours…) : s'affiche, vibre, sonne ; le chef voit qui l'a reçue
V2.seenKey = hid => 'acca_alert_seen_' + hid;
/* v508 : le son est préparé au premier toucher (l'iPhone refuse un son lancé sans toucher). v507 (en ligne) : ensuite il est mis en sommeil entre deux sons, pour la batterie ; et un son refusé n'est jamais mis en attente, sinon tous partiraient d'un coup au toucher suivant */
V2.sonPret = () => { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return Promise.resolve(false); if (!V2._alSon || V2._alSon.state === 'closed') { V2._alSon = new A(); V2._alOk = false; } const a = V2._alSon; const fin = () => { const ok = a.state === 'running'; if (ok) V2._alOk = true; return ok; }; return a.state === 'running' ? Promise.resolve(fin()) : a.resume().then(fin, () => false); } catch (e) { return Promise.resolve(false); } };
V2.sonDort = () => { clearTimeout(V2._alT); V2._alT = setTimeout(() => { try { if (V2._alSon && V2._alSon.state === 'running') V2._alSon.suspend().catch(() => {}); } catch (e) {} }, 4500); };
['pointerup', 'touchend', 'click'].forEach(n => document.addEventListener(n, () => { if (!V2._alOk) V2.sonPret().then(ok => { if (ok) V2.sonDort(); }); }, { capture: true, passive: true }));
V2.beep = () => { if (V2._alJoue) return; V2._alJoue = 1; const lib = setTimeout(() => { V2._alJoue = 0; }, 1500), dem = Date.now(); V2.sonPret().then(ok => { clearTimeout(lib); V2._alJoue = 0; if (!ok || Date.now() - dem > 1500) return; const a = V2._alSon; [0, .35, .7].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = .4; o.connect(g); g.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .22); }); V2.sonDort(); }).catch(() => { V2._alJoue = 0; }); };
V2.showAlert = al => {
  let ov = document.getElementById('v2-alert');
  if (!ov) { ov = document.createElement('div'); ov.id = 'v2-alert'; document.body.appendChild(ov); }
  ov.dataset.al = String(al.id); ov.dataset.t = Date.now();
  const col = al.level === 'stop' ? '#b91c1c' : al.level === 'fin' ? '#15803d' : '#c2410c';
  ov.style.cssText = 'position:fixed;inset:0;z-index:4000;background:' + col + ';color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;gap:18px;font-family:"Plus Jakarta Sans",sans-serif';
  ov.innerHTML = `<div style="font-size:64px">${al.level === 'fin' ? '✅' : '🚨'}</div><div style="font-size:34px;font-weight:900;line-height:1.1">${V2.esc(al.title || 'ALERTE')}</div><div style="font-size:18px;font-weight:700;white-space:pre-wrap">${V2.esc(al.message || '')}</div><div style="font-size:12px;opacity:.85">Envoyé à ${V2.esc(al.sentAt || '')} par le chef de battue</div><button onclick="V2.ackAlert('${V2.esc(al.id)}')" style="background:#fff;color:#111;font-weight:900;font-size:20px;border-radius:18px;padding:16px 34px">✓ J’ai reçu</button>`;
  try { navigator.vibrate && navigator.vibrate([400, 150, 400, 150, 600]); } catch (e) {} V2.beep();
};
V2.ackAlert = async function (id) {
  const me = V2.me(); const ov = document.getElementById('v2-alert'); if (ov) ov.remove();
  if (!me) return;
  V2.alVu(me.id, [id]);
  const a = (s.hunterAlerts || []).find(x => x && String(x.id) === String(id));
  if (a) { if (!a.acks || typeof a.acks !== 'object') a.acks = {}; a.acks[me.id] = { at: V2.hhmm(), by: hn(me) }; await V2.flush(); }
};
/* v508 : aucune alerte perdue. Avant, seule la toute dernière s'affichait : un STOP TIR suivi d'un message pendant une coupure de réseau n'était jamais vu,
   un STOP TIR attendait derrière une alerte pas encore touchée, et les autres chefs de battue ne recevaient rien.
   STOP TIR, traque et fin de traque se remplacent (seul le dernier compte) ; STOP TIR passe devant tout le reste ; les messages se suivent. */
V2.alVus = hid => { try { const l = JSON.parse(localStorage.getItem('acca_alert_vus_' + hid) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
V2.alVu = (hid, ids) => { try { localStorage.setItem('acca_alert_vus_' + hid, JSON.stringify([...new Set(V2.alVus(hid).concat(ids.map(String)))].slice(-60))); } catch (e) {} };
V2.alAVoir = (me, chef) => { const id = String(me.id), now = Date.now(), vus = new Set(V2.alVus(id)); let anc = ''; try { anc = localStorage.getItem(V2.seenKey(id)) || ''; } catch (e) {}
  const T = (s.hunterAlerts || []).filter(a => a && a.urgent && a.id && now - (a.ts || 0) <= 3 * 3600e3).sort((x, y) => (x.ts || 0) - (y.ts || 0)), depuis = Number((T.find(a => String(a.id) === anc) || {}).ts) || 0; /* vues avec une ancienne version */
  const etat = a => ['stop', 'traque', 'fin'].includes(a.level), der = T.filter(etat).pop();
  const l = T.filter(a => (a.ts || 0) > depuis && !vus.has(String(a.id)) && !(a.acks && a.acks[id]) && !(a.by && String(a.by) === id) && !(chef && !a.by) && (!etat(a) || a === der));
  return l.find(a => a.level === 'stop') || l[0] || null; };
V2.watchAlerts = () => {
  try {
    const me = V2.me(); if (!me) return; const al = V2.alAVoir(me, isChiefAuthenticated()), ov = document.getElementById('v2-alert');
    if (!al) return;
    if (ov && ov.dataset.al === String(al.id)) { if (al.level === 'stop' && Date.now() - Number(ov.dataset.t) < 120000) { V2.beep(); try { navigator.vibrate && navigator.vibrate([400, 150, 400]); } catch (e) {} } return; } /* STOP TIR sonne jusqu'à « J'ai reçu », 2 minutes au plus */
    V2.showAlert(al);
  } catch (e) {}
};
setInterval(cdoBg(() => V2.watchAlerts()), 3000);
V2.sendAlert = async function (level, sur) {
  const T = { stop: ['STOP TIR', 'Arrêtez tout tir immédiatement. Armes déchargées.'], traque: ['TRAQUE EN COURS', 'La traque commence. Restez à votre poste, tirs fichants uniquement.'], fin: ['FIN DE TRAQUE', 'La traque est terminée. Déchargez vos armes avant de quitter le poste.'] };
  let title, msg;
  if (level === 'libre') { msg = prompt('Message à envoyer en plein écran à tous les chasseurs :', ''); if (!msg) return; title = 'MESSAGE DU CHEF'; } else { [title, msg] = T[level]; if (!sur && !confirm('Envoyer « ' + title + ' » en plein écran à tous les chasseurs ?')) return; }
  const sd = getSessionData(D, SESS); const z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId));
  if (!Array.isArray(s.hunterAlerts)) s.hunterAlerts = [];
  const now = Date.now();
  s.hunterAlerts.unshift({ id: 'alert_' + now, ts: now, urgent: true, level, sess: String(SESS), by: String((V2.me() || {}).id || ''), title, date: D, dateFr: fd(D), zone: z ? z.nom : (sd.secteur || ''), message: msg, sentAt: V2.hhmm() });
  s.hunterAlerts = s.hunterAlerts.slice(0, 50);
  try { V2.push({ title: (level === 'stop' ? '🛑 ' : level === 'fin' ? '✅ ' : '🚨 ') + title, body: msg, tag: 'alerte', urgent: level === 'stop' || level === 'traque' || level === 'libre' }); } catch (e) {}
  const ok = await V2.flush(); V2.toast(ok ? '🚨 Alerte envoyée' : 'Alerte gardée sur ce téléphone — envoi dès le réseau'); V2.renderAppel();
};

// ---------- 3. CHEF : appel des présents + bilan ----------
V2.renderAppel = function () {
  const mc = document.getElementById('mc'); if (!mc || document.getElementById('modal').classList.contains('hidden') || mc.dataset.v2 !== 'appel') return;
  if (mc.querySelector('input:focus,textarea:focus,[data-np-stop].va')) return;
  const sd = getSessionData(D, SESS); const ss = ((s.battues || {})[D] || {}).sessions; const so = (ss && ss[SESS]) || {};
  const hs = (s.hunters || []).filter(h => h && !h.deleted);
  const rows = hs.map(h => { const pres = isHunterPresentForDate(h, D, SESS); const ack = so.consignesAck && so.consignesAck[h.id]; const ip = so.inPlace && so.inPlace[h.id]; return { h, pres, ack, on: ip && ip.on, at: ip && ip.at }; });
  const P = rows.filter(r => r.pres), nP = P.length, nA = P.filter(r => r.ack).length, nI = P.filter(r => r.on).length;
  const noAck = P.filter(r => !r.ack), noPl = P.filter(r => !r.on);
  const lastAl = (s.hunterAlerts || []).find(a => a && a.urgent); const nAck = lastAl && lastAl.acks ? Object.keys(lastAl.acks).length : 0;
  const ready = nP > 0 && nA === nP && nI === nP;
  // tirs du jour
  const ks = (s.kills || []).filter(k => k && k.date === D && String(k.session || '1') === String(SESS));
  const by = {}; ks.forEach(k => { by[k.sp] = (by[k.sp] || 0) + 1; });
  const lastK = ks.slice(-3).reverse();
  // postes
  const z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId));
  const posts = (s.postes || []).filter(pp => pp && z && doesPostBelongToZone(pp, z));
  const taken = posts.filter(pp => sd.as && sd.as[pp.id]);
  const free = posts.filter(pp => !(sd.as && sd.as[pp.id]));
  // météo
  const wj = Object.values(typeof _weatherCache !== 'undefined' ? _weatherCache : {}).find(j => j && j.current);
  const wc = wj ? wj.current : null;
  const card = (c, inner) => `<div style="border-radius:14px;padding:10px 12px;background:${c}">${inner}</div>`;
  const lab = t => `<div style="font:600 18px var(--cdo-titre,'EB Garamond'),Georgia,serif;color:#13251e;margin:6px 0 4px">${t}</div>`;
  const names = arr => arr.map(r => V2.esc(hn(r.h))).join(', ');
  const chip = (ok, t) => `<span style="padding:2px 7px;border-radius:99px;font-size:13px;font-weight:800;background:${ok ? '#dcfce7' : '#f1f5f9'};color:${ok ? '#166534' : '#94a3b8'}">${ok ? '✓' : '○'} ${t}</span>`;
  const line = r => `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:5px 0;border-bottom:1px solid #eee"><b style="flex:1;min-width:120px;font-size:13px">${V2.esc(hn(r.h))}</b>${chip(r.pres, 'Présent')}${chip(!!r.ack, 'Émargé')}${chip(!!r.on, 'En place')}</div>`;
  mc.innerHTML = `<div class="font-display font-extrabold text-lg text-[#153b2e]">🎖 Poste de commandement</div>
  <div style="font-size:13px;font-weight:700;color:#4b5b54;margin-top:-4px">${V2.esc(fd(D))} · ${V2.esc(sessLabel(SESS))}${z ? ' · ' + V2.esc(z.nom) : ''}</div>
  ${lab('Alertes plein écran')}
  <div class="np-cmdg">
    ${V2.npStopBtn()}
    ${V2.npGros('Traque en cours', 'V2.npLancer()', 'cu')}
    ${V2.npGros('Fin de traque', 'V2.npFin()')}
    ${V2.npGros('Message libre', "V2.sendAlert('libre')", 'clair')}</div>
  ${lastAl ? `<div style="font-size:13px;font-weight:700;color:#4b5b54">Dernière : ${V2.esc(lastAl.title || '')} à ${V2.esc(lastAl.sentAt || '')} · reçue par ${nAck} chasseur(s)</div>` : ''}
  ${lab('Avant de démarrer')}
  ${card(ready ? '#e4eddf' : '#f4eeda', `<div style="display:flex;gap:6px;text-align:center;margin-bottom:6px"><div style="flex:1"><b style="font-size:20px">${nP}</b><div style="font-size:13px;font-weight:700">présents</div></div><div style="flex:1"><b style="font-size:20px">${nA}/${nP}</b><div style="font-size:13px;font-weight:700">signés</div></div><div style="flex:1"><b style="font-size:20px">${nI}/${nP}</b><div style="font-size:13px;font-weight:700">en place</div></div></div>
    <div style="font-size:13px;font-weight:800;color:${ready ? '#166534' : '#9a470e'}">${ready ? '✅ Tout le monde est émargé et en place : la traque peut démarrer.' : nP === 0 ? 'Aucun chasseur présent pour l’instant.' : '⏳ ' + (noAck.length ? noAck.length + ' sans émargement' : '') + (noAck.length && noPl.length ? ' · ' : '') + (noPl.length ? noPl.length + ' pas encore en place' : '')}</div>
    ${!ready && nP ? `<details style="font-size:13px;margin-top:4px"><summary style="font-weight:800;cursor:pointer">Voir qui</summary>${noAck.length ? '<div><b>Sans émargement :</b> ' + names(noAck) + '</div>' : ''}${noPl.length ? '<div><b>Pas en place :</b> ' + names(noPl) + '</div>' : ''}</details>` : ''}`)}
  ${lab('Postes')}
  ${card('#f4eeda', posts.length ? `<div style="font-size:13px;font-weight:800">${taken.length}/${posts.length} postes pris${free.length ? ' · <span style="color:#9a470e">libres : ' + free.slice(0, 12).map(pp => V2.esc(String(pp.numero || pp.nom || '').replace(/^Poste\s*N°\s*/i, ''))).join(', ') + (free.length > 12 ? '…' : '') + '</span>' : ' ✅'}</div>` : '<div style="font-size:13px;color:#4b5b54">Aucun poste dans cette zone.</div>')}
  ${lab('Tirs du jour')}
  ${card('#f4eeda', `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="font-size:20px">${ks.length}</b><span style="font-size:13px;font-weight:700;flex:1">${Object.keys(by).map(sp => V2.esc(sp) + ' ' + by[sp]).join(' · ') || 'aucun tir'}</span><button onclick="closeModal();openKillModal('', '', false, false)" class="btn btn-accent py-1.5 px-3 text-xs">➕ Ajouter</button></div>${lastK.map(k => `<div style="font-size:13px;font-weight:700;color:#7c4a03;padding-top:3px">• ${V2.esc(k.tireur || '?')} · ${V2.esc(k.sp)}${k.w ? ' ' + V2.esc(k.w) + ' kg' : ''}${k.poste ? ' · ' + V2.esc(k.poste) : ''}</div>`).join('')}`)}
  ${wc ? lab('Météo') + card('#f4eeda', `<div style="font-size:13px;font-weight:800">🌡 ${Math.round(wc.temperature_2m)}° · 💨 ${Math.round(wc.wind_speed_10m)} km/h${wc.wind_gusts_10m != null ? ' (rafales ' + Math.round(wc.wind_gusts_10m) + ')' : ''}${wc.wind_direction_10m != null ? ' · ' + ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(wc.wind_direction_10m / 45) % 8] : ''}</div>`) : ''}
  <details style="font-size:13px"><summary style="font-weight:800;cursor:pointer;padding:8px 0">👥 Détail par chasseur (${nP} présents)</summary>${P.map(line).join('')}<div style="font-weight:800;padding-top:6px;color:#4b5b54">Non pointés (${rows.length - nP})</div>${rows.filter(r => !r.pres).map(line).join('')}</details>
  <button onclick="V2.shareBilan()" class="btn btn-accent w-full py-3 text-sm">📤 Partager le bilan de la battue</button>
  <button onclick="V2.pushBilan()" class="btn w-full py-3 text-sm">🔔 Envoyer le bilan aux chasseurs (notification)</button>
  <button onclick="V2.pushCustom()" class="btn btn-soft w-full py-3 text-sm">✉ Notification personnalisée…</button>
  <button onclick="closeModal()" class="btn btn-soft w-full py-2 text-xs">Fermer</button>`;
};
V2.openAppel = function () { const mc = document.getElementById('mc'); mc.dataset.v2 = 'appel'; document.getElementById('modal').classList.remove('hidden'); V2.renderAppel(); };
setInterval(() => { if (!document.getElementById('modal').classList.contains('hidden')) V2.renderAppel(); }, 3000);
V2.bilanText = function () {
  const sd = getSessionData(D, SESS); const z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId));
  const ss = (((s.battues || {})[D] || {}).sessions || {})[SESS] || {};
  const pres = (s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS));
  const ks = (s.kills || []).filter(k => k && k.date === D && String(k.session) === String(SESS));
  const by = {}; ks.forEach(k => { const e = by[k.sp] = by[k.sp] || { n: 0, kg: 0 }; e.n++; e.kg += parseFloat(k.w) || 0; });
  const lines = ['🦌 BILAN DE BATTUE · ' + (s.name || accaDefaut()), fd(D) + ' · ' + sessLabel(SESS), 'Secteur : ' + ((z && z.nom) || sd.secteur || '—') + (ss.chef ? ' · Chef : ' + ss.chef : ''),
    'Présents : ' + pres.length + ' · Émargés : ' + pres.filter(h => ss.consignesAck && ss.consignesAck[h.id]).length, '', 'PRÉLÈVEMENTS : ' + ks.length];
  Object.keys(by).forEach(sp => lines.push('• ' + sp + ' : ' + by[sp].n + (by[sp].kg ? ' (' + Math.round(by[sp].kg) + ' kg)' : '')));
  if (ks.length) { lines.push('', 'Détail :'); ks.forEach(k => lines.push('- ' + (k.tireur || '?') + ' · ' + k.sp + (k.w ? ' ' + k.w + ' kg' : '') + (k.poste ? ' · ' + k.poste : ''))); }
  const inc = (ss.incidents || []).filter(Boolean).length; lines.push('', 'Incidents : ' + (inc || 'aucun'));
  return lines.join('\n');
};
V2.shareBilan = async function () {
  const t = V2.bilanText();
  try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(t); V2.toast('Bilan copié : collez-le dans WhatsApp'); } catch (e) { prompt('Copiez le bilan :', t); }
};
// bouton « Commandement » du chef : dans l'en-tête (plus de bouton flottant qui masque le contenu)
setInterval(() => {
  const old = document.getElementById('v2-appel-btn'); if (old) old.remove();
  const b = document.getElementById('hdr-cmd'); if (!b) return;
  let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
  b.style.display = chief ? '' : 'none';
}, 1500);

// v228 : après le remplissage automatique (Face ID / trousseau), se connecter sans appuyer sur Entrée
(function () {
  let busy = false;
  const tryAuto = () => {
    try {
      if (busy) return;
      const idEl = $('login-id'), pinEl = $('login-pin');
      if (!idEl || !pinEl || !idEl.offsetParent) return;
      const id = idEl.value.trim(), pin = pinEl.value.trim();
      if (!id || pin.length < 4) return;
      const ok = getHunterCandidatesForId(id).some(h => String(getHunterPin(h) || '').trim() === pin || String(h.password || '').trim() === pin);
      if (!ok) return;
      busy = true;
      handleLogin({ preventDefault() {} });
      setTimeout(() => { busy = false; }, 2500);
    } catch (e) {}
  };
  ['login-id', 'login-pin'].forEach(i => { const el = document.getElementById(i); if (el) { el.addEventListener('input', () => setTimeout(tryAuto, 150)); el.addEventListener('change', () => setTimeout(tryAuto, 150)); } });
})();

// ===== v231 : « Mon bilan » par chasseur (ce qu'il a tiré, et où) =====
V2.monBilan = function (hid) { // v275 : bilan visuel (total, par espèce, mois par mois, historique)
  const h = (s.hunters || []).find(x => x && String(x.id) === String(hid)), nom = h ? hn(h) : '', e = V2.esc;
  const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const mine = k => k && (String(k.hunterId || '') === String(hid) || (!k.hunterId && nom && norm(k.tireur) === norm(nom)));
  const seen = new Set(), all = [];
  const add = (k, saison) => { if (!mine(k)) return; const key = k.id || (k.date + '|' + k.sp + '|' + k.w + '|' + k.session); if (seen.has(key)) return; seen.add(key); all.push({ k, saison }); };
  (s.kills || []).forEach(k => add(k, 'Saison en cours'));
  (s.seasonArchives || []).forEach(a => ((a && a.kills) || []).forEach(k => add(k, a.seasonLabel || 'Saison passée')));
  const lieu = k => { try { const sd = getSessionData(k.date, k.session || '1'); const z = (s.zones || []).find(x => String(x.id) === String(sd && sd.zoneId)); return (z && z.nom) || (sd && sd.secteur) || ''; } catch (x) { return ''; } };
  all.sort((a, b) => String(b.k.date).localeCompare(String(a.k.date)));
  const cur = all.filter(x => x.saison === 'Saison en cours'), old = all.filter(x => x.saison !== 'Saison en cours');
  // prélèvements personnels : seulement pour le chasseur connecté sur son propre téléphone
  const me = getCurrentHunter(), perso = (me && String(me.id) === String(hid) && V2.ap && V2.ap.ready && !V2.ap.err && V2.ap.key === V2.apKeyOf(hid)) ? V2.apCur().flatMap(x => x.prises.map(a => ({ sp: a.sp, date: x.date }))) : null;
  const P = perso || [], nb = cur.length, np = P.length, tot = nb + np, y = V2.apSeason(V2.apToday());
  const C1 = '#1f6b4f', C2 = '#D9A441';
  // anneau battue / perso
  const R = 44, L = 2 * Math.PI * R, f1 = tot ? nb / tot : 0;
  const ring = `<svg width="118" height="118" viewBox="0 0 118 118" aria-hidden="true"><circle cx="59" cy="59" r="${R}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="14"/>${tot ? `<circle cx="59" cy="59" r="${R}" fill="none" stroke="${C2}" stroke-width="14" stroke-dasharray="${L}" transform="rotate(-90 59 59)"/><circle cx="59" cy="59" r="${R}" fill="none" stroke="#7fd1a8" stroke-width="14" stroke-dasharray="${(f1 * L).toFixed(1)} ${L}" transform="rotate(-90 59 59)"/>` : ''}<text x="59" y="66" text-anchor="middle" font-size="30" font-weight="800" fill="#F6D58E" font-family="DM Sans,sans-serif">${tot}</text></svg>`;
  const hero = `<div style="background:linear-gradient(135deg,#153B2E,#235946);border-radius:22px;padding:16px;display:flex;align-items:center;gap:14px;color:#fff;margin-top:12px">${ring}<div style="flex:1;min-width:0"><div style="font-family:var(--cdo-titre,'EB Garamond'),Georgia,serif;font-size:21px;font-weight:600;line-height:1.15">Saison ${y}-${y + 1}</div><div style="font-size:13px;color:#BFD8CC;margin:2px 0 10px">${tot ? tot + ' prélèvement' + (tot > 1 ? 's' : '') + ' au total' : 'Pas encore de prélèvement'}</div>
    <div style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800"><span style="width:12px;height:12px;border-radius:4px;background:#7fd1a8;flex:none"></span>${nb} en battue</div>${perso ? `<div style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800;margin-top:5px"><span style="width:12px;height:12px;border-radius:4px;background:${C2};flex:none"></span>${np} à l’approche / affût</div>` : ''}</div></div>`;
  // par espèce, rangé par famille
  const G = V2.apGroupes(cur.map(x => x.k), P), max = Math.max(1, ...G.flatMap(g => g.rows.map(r => r[1] + r[2])));
  const bar = (b, p) => `<div style="display:flex;height:12px;border-radius:99px;overflow:hidden;background:#EDE7D8;flex:1">${b ? `<span style="width:${b / max * 100}%;background:${C1}"></span>` : ''}${p ? `<span style="width:${p / max * 100}%;background:${C2}"></span>` : ''}</div>`;
  const esp = G.length ? G.map(g => `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #E3DCC8;padding-bottom:4px;margin-bottom:6px"><span style="font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#7a6a45">${e(g.g)}</span><span style="font-size:13px;font-weight:800;color:#153b2e">${g.b + g.p}</span></div>
    ${g.rows.map(([f, b, p]) => `<div style="display:flex;align-items:center;gap:10px;padding:6px 0"><span style="font-size:22px;line-height:1;flex:none;width:34px;text-align:center">${V2.spIco(f)}</span><span style="width:84px;flex:none;font-size:14px;font-weight:800;color:#13251e">${e(f)}</span>${bar(b, p)}<span style="width:26px;text-align:right;font-size:16px;font-weight:800;color:#13251e">${b + p}</span></div>`).join('')}</div>`).join('') : '<div style="font-size:13.5px;color:#64748b;padding:8px 0">Rien pour le moment.</div>';
  // mois par mois (juin à février)
  const MO = ['Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc', 'Janv', 'Févr', 'Mars', 'Avr', 'Mai'], mb = new Array(12).fill(0), mp = new Array(12).fill(0), mi = d => { const m = Number(String(d).slice(5, 7)); return m >= 6 ? m - 6 : m + 6; };
  cur.forEach(x => { const i = mi(x.k.date); if (i >= 0 && i < 12) mb[i]++; }); P.forEach(x => { const i = mi(x.date); if (i >= 0 && i < 12) mp[i]++; });
  let last = 0; for (let i = 0; i < 12; i++) if (mb[i] + mp[i]) last = i; const nMo = Math.max(last + 1, Math.min(12, mi(V2.apToday()) + 1)), mm = Math.max(1, ...mb.map((v, i) => v + mp[i]));
  const mois = tot ? `<div style="display:flex;align-items:flex-end;gap:6px;height:120px;padding-top:18px">${MO.slice(0, nMo).map((n, i) => { const v = mb[i] + mp[i]; return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%"><span style="font-size:12px;font-weight:800;color:#13251e;margin-bottom:3px">${v || ''}</span><div style="width:100%;max-width:26px;border-radius:7px 7px 3px 3px;overflow:hidden;display:flex;flex-direction:column-reverse;height:${v ? Math.max(8, v / mm * 78) : 3}px;background:${v ? 'transparent' : '#E3DCC8'}">${mb[i] ? `<span style="flex:${mb[i]};background:${C1}"></span>` : ''}${mp[i] ? `<span style="flex:${mp[i]};background:${C2}"></span>` : ''}</div><span style="font-size:10.5px;font-weight:700;color:#6b7a72;margin-top:5px">${n}</span></div>`; }).join('')}</div>` : '';
  // historique
  const carte = ({ k, saison }) => `<div${V2.phFiche && me && String(me.id) === String(hid) ? ` role="button" tabindex="0" onclick="V2.phFiche('${e(String(k.id || ''))}')"` : ''} style="display:flex;gap:10px;align-items:center;background:#fff;border:1px solid #E9E2D0;border-radius:16px;padding:10px 12px;margin-top:8px"><span style="font-size:26px;line-height:1;width:40px;text-align:center;flex:none">${V2.spIco(k.sp) || '🎯'}</span><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14.5px;color:#13251e">${e(k.sp || '')}${k.code ? ' <span style="color:#64748b;font-weight:700">(' + e(k.code) + ')</span>' : ''}</b><span style="font-size:12px;font-weight:700;color:#153b2e;background:#EEF3EC;border-radius:99px;padding:2px 8px;white-space:nowrap">${e(fd(k.date))}</span></div><div style="font-size:12.5px;color:#4B5B54;margin-top:3px">${[k.session === '2' ? 'Après-midi' : 'Matin', lieu(k) ? '📍 ' + lieu(k) : '', k.w ? k.w + ' kg' : '', k.br ? 'bague n° ' + k.br : '', saison !== 'Saison en cours' ? saison : ''].filter(Boolean).map(e).join(' · ')}</div></div></div>`;
  const sec = (t, c) => `<div style="background:#FBF8F1;border:1px solid #EDE6D4;border-radius:20px;padding:14px;margin-top:12px"><div style="font-family:var(--cdo-titre,'EB Garamond'),Georgia,serif;font-size:18px;font-weight:600;color:#13251e">${t}</div>${c}</div>`;
  const leg = `<div style="display:flex;gap:14px;margin-top:8px;font-size:12px;font-weight:700;color:#4B5B54"><span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C1};margin-right:5px"></span>En battue</span>${perso ? `<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C2};margin-right:5px"></span>Approche / affût</span>` : ''}</div>`;
  const prev = document.getElementById('v2-monbilan'); if (prev) prev.remove();
  const d = document.createElement('div'); d.id = 'v2-monbilan';
  d.style.cssText = 'position:fixed;inset:0;z-index:3400;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center';
  d.innerHTML = `<div style="background:#F6F2E8;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 14px calc(28px + env(safe-area-inset-bottom,0px))"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-family:var(--cdo-titre,'EB Garamond'),Georgia,serif;font-size:23px;font-weight:600;color:#13251e">Mon bilan${nom ? ' <span style="font-size:15px;color:#6b7a72;font-family:DM Sans,sans-serif;font-weight:700">· ' + e(nom) + '</span>' : ''}</div><button type="button" id="v2-mb-x" aria-label="Fermer" style="border:0;background:#fff;border-radius:99px;width:38px;height:38px;font-size:18px">✕</button></div>
  ${hero}
  ${sec('Par espèce', leg + esp)}
  ${mois ? sec('Au fil de la saison', mois) : ''}
  ${sec('Mes prélèvements en battue', cur.length ? cur.map(carte).join('') : '<div style="font-size:13.5px;color:#64748b;padding:8px 0">Aucun prélèvement en battue cette saison.</div>')}
  ${old.length ? `<details style="margin-top:12px"><summary style="cursor:pointer;font-size:13.5px;font-weight:800;color:#153b2e;padding:10px 4px">Saisons passées (${old.length})</summary>${old.map(carte).join('')}</details>` : ''}
  ${perso ? '<div style="font-size:11.5px;color:#6b7a72;margin-top:12px">🔒 Tes prises à l’approche et à l’affût sont visibles par toi seul. Elles ne comptent pas dans le tableau de chasse.</div>' : ''}</div>`;
  d.addEventListener('click', ev => { if (ev.target === d || ev.target.id === 'v2-mb-x') d.remove(); });
  document.body.appendChild(d);
};
// ===== v235 : notification personnalisée (message libre, destinataires, modèles enregistrés) =====
V2.WORKER_URL = 'https://carnetdor.remi-jacoby66.workers.dev';
V2.pushTplKey = 'acca_push_tpl_v1';
V2.pushTplDefault = [
  { n: 'Rendez-vous', t: 'Rendez-vous', m: 'Rendez-vous à 7h30 au local de chasse.' },
  { n: 'Battue demain', t: 'Battue demain', m: 'Battue demain matin. Pensez à vous déclarer présent dans l’appli.' },
  { n: 'Battue annulée', t: 'Battue annulée', m: 'La battue est annulée. Nous vous tiendrons informés.' },
  { n: 'Tableau de chasse', t: 'Tableau de chasse', m: 'Merci à tous. Pensez à déclarer vos prélèvements dans l’appli.' }
];
V2.pushTpls = () => { try { const j = JSON.parse(localStorage.getItem(V2.pushTplKey) || 'null'); return Array.isArray(j) ? j : V2.pushTplDefault.slice(); } catch (e) { return V2.pushTplDefault.slice(); } };
V2.pushTplSet = l => { try { localStorage.setItem(V2.pushTplKey, JSON.stringify(l)); } catch (e) {} };
V2.pushCustom = function () {
  const old = document.getElementById('v2-pcust'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'v2-pcust';
  d.style.cssText = 'position:fixed;inset:0;z-index:3400;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center';
  const draw = () => {
    const tpls = V2.pushTpls();
    d.innerHTML = `<div style="background:#fff;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px 28px">
      <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px;color:#13251e">✉ Notification personnalisée</b><button type="button" id="v2-pc-x" style="border:0;background:#f1f5f9;border-radius:99px;width:36px;height:36px;font-size:18px">✕</button></div>
      <div style="margin-top:10px;font-size:12px;font-weight:800;color:#64748b;text-transform:uppercase">Modèles (touche pour remplir)</div>
      <div style="margin-top:4px">${tpls.map((x, i) => `<span style="display:inline-flex;align-items:center;margin:3px;background:#e8f3ee;border-radius:99px"><button type="button" data-tpl="${i}" style="border:0;background:none;padding:7px 4px 7px 12px;font-weight:800;font-size:13px;color:#153b2e">${V2.esc(x.n)}</button><button type="button" data-del="${i}" aria-label="Supprimer le modèle" style="border:0;background:none;padding:7px 10px 7px 4px;color:#64748b;font-size:13px">✕</button></span>`).join('') || '<span style="color:#64748b;font-size:13px">Aucun modèle</span>'}</div>
      <label style="display:block;margin-top:12px;font-size:12px;font-weight:800;color:#64748b">TITRE</label>
      <input id="v2-pc-t" class="in" maxlength="60" placeholder="Titre de la notification" style="width:100%">
      <label style="display:block;margin-top:10px;font-size:12px;font-weight:800;color:#64748b">MESSAGE</label>
      <textarea id="v2-pc-m" class="in" rows="4" maxlength="300" placeholder="Ton message…" style="width:100%"></textarea>
      <label style="display:block;margin-top:10px;font-size:12px;font-weight:800;color:#64748b">DESTINATAIRES</label>
      <select id="v2-pc-a" class="in" style="width:100%"><option value="all">Tous les chasseurs qui ont activé les notifications</option><option value="present">Seulement les présents de la séance</option><option value="posted">Seulement les postés et traqueurs de la séance</option></select>
      <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;font-weight:700"><input type="checkbox" id="v2-pc-u"> Urgent (reste affichée jusqu’à lecture)</label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button type="button" id="v2-pc-s" class="btn btn-soft" style="padding:12px;font-size:13px">💾 Enregistrer comme modèle</button><button type="button" id="v2-pc-go" class="btn btn-accent" style="padding:12px;font-size:14px">🔔 Envoyer</button></div></div>`;
  };
  draw();
  const val = () => ({ t: (document.getElementById('v2-pc-t').value || '').trim(), m: (document.getElementById('v2-pc-m').value || '').trim() });
  d.addEventListener('click', async e => {
    const tg = e.target;
    if (tg === d || tg.id === 'v2-pc-x') return d.remove();
    if (tg.dataset && tg.dataset.tpl !== undefined) { const x = V2.pushTpls()[Number(tg.dataset.tpl)]; if (x) { document.getElementById('v2-pc-t').value = x.t; document.getElementById('v2-pc-m').value = x.m; } return; }
    if (tg.dataset && tg.dataset.del !== undefined) { const l = V2.pushTpls(); l.splice(Number(tg.dataset.del), 1); V2.pushTplSet(l); const v = val(); const a = document.getElementById('v2-pc-a').value; draw(); document.getElementById('v2-pc-t').value = v.t; document.getElementById('v2-pc-m').value = v.m; document.getElementById('v2-pc-a').value = a; return; }
    if (tg.id === 'v2-pc-s') { const v = val(); if (!v.m) return alert('Écris d’abord un message.'); const l = V2.pushTpls(); l.push({ n: (v.t || v.m).slice(0, 22), t: v.t || V2.club(), m: v.m }); V2.pushTplSet(l); const a = document.getElementById('v2-pc-a').value; draw(); document.getElementById('v2-pc-t').value = v.t; document.getElementById('v2-pc-m').value = v.m; document.getElementById('v2-pc-a').value = a; V2.toast('Modèle enregistré'); return; }
    if (tg.id === 'v2-pc-go') {
      const v = val(); if (!v.m) return alert('Écris d’abord un message.');
      const audience = document.getElementById('v2-pc-a').value, urgent = document.getElementById('v2-pc-u').checked;
      const lab = { all: 'tous les chasseurs', present: 'les présents', posted: 'les postés et traqueurs' }[audience];
      if (!confirm('Envoyer « ' + (v.t || V2.club()) + ' » à ' + lab + ' ?')) return;
      tg.disabled = true;
      const r = await V2.push({ title: v.t || V2.club(), body: v.m, tag: 'perso-' + Date.now(), urgent, audience });
      tg.disabled = false;
      if (r.skipped) return alert('Serveur d’envoi non réglé (Réglages → Notifications).');
      if (r.err) return alert('Échec : ' + r.err);
      d.remove(); V2.toast('🔔 Envoyé à ' + r.sent + ' téléphone(s)' + (r.total === 0 ? ' (aucun chasseur n’a activé les notifications)' : ''));
    }
  });
  document.body.appendChild(d);
};
// ===== v231 : notifications sur téléphone verrouillé (Web Push) =====
V2.PUSH_PUB = 'BAD7dlBwUSNH1UIejfst-zvVw1cKr3b7cjkJfMwEPIcaYdfPso1cdczud9QxsFLYkh78h808M6iu-FrUxJuvmlg';
V2.pushCfgKey = 'acca_push_cfg_v1';
V2.pushCfg = () => { try { return JSON.parse(localStorage.getItem(V2.pushCfgKey) || '{}') || {}; } catch (e) { return {}; } };
V2.pushSupported = () => ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
V2.pushReg = async () => { const r = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; return r; };
V2.pushSave = async sub => {
  if (V2.adminOn) return; // le téléphone de l'admin n'est pas abonné aux communes qu'il visite
  try {
    const me = (typeof getCurrentHunter === 'function') ? getCurrentHunter() : null;
    let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
    if (!sub || !fbRef || typeof fbRef.child !== 'function') return;
    if (!me && !chief) return; // v283 : chasseur supprimé ou non identifié → pas d'inscription aux notifications
    await fbRef.child('pushSubs').child(String(getOrCreateDeviceId())).set({ sub: sub.toJSON ? sub.toJSON() : sub, hunterId: me ? String(me.id) : '', name: me ? hn(me) : '', role: chief ? 'chief' : 'hunter', at: Date.now() });
  } catch (e) {}
};
V2.pushEnable = async () => {
  if (!V2.pushSupported()) return alert(/iPhone|iPad/.test(navigator.userAgent) ? 'Sur iPhone, ajoute d’abord l’app à l’écran d’accueil (Partager → Sur l’écran d’accueil), puis ouvre-la depuis cette icône.' : 'Ce navigateur ne gère pas les notifications.');
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return alert('Notifications refusées. Pour les autoriser : Réglages du téléphone → Notifications → Carnet d’Or (ou le navigateur).');
    const reg = await V2.pushReg();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: V2.unb64(V2.PUSH_PUB) });
    await V2.pushSave(sub);
    V2.toast('🔔 Notifications activées sur ce téléphone');
  } catch (e) { alert('Activation impossible : ' + String(e && e.message || e).slice(0, 140)); }
  V2.pushPaint();
};
V2.pushDisable = async () => {
  try { const reg = await navigator.serviceWorker.getRegistration('sw.js') || await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {}
  try { await fbRef.child('pushSubs').child(String(getOrCreateDeviceId())).remove(); } catch (e) {}
  V2.pushPaint();
};
V2.pushIsOn = async () => { try { if (!V2.pushSupported() || Notification.permission !== 'granted') return false; const reg = await navigator.serviceWorker.getRegistration(); return Boolean(reg && await reg.pushManager.getSubscription()); } catch (e) { return false; } };
V2._pushHtml = '';
V2.pushHtmlFor = async () => {
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  if (!V2.pushSupported()) return '<div class="text-xs font-bold text-amber-700">' + (ios ? 'Sur iPhone : ajoute l’app à l’écran d’accueil, puis ouvre-la depuis l’icône pour activer les notifications.' : 'Notifications non disponibles sur ce navigateur.') + '</div>';
  if (Notification.permission === 'denied') return '<div class="text-xs font-bold text-red-700">Notifications bloquées : autorise-les dans les Réglages du téléphone (Notifications → Carnet d’Or).</div>';
  const on = await V2.pushIsOn();
  return on ? '<div class="text-xs font-extrabold text-emerald-700">✓ Activées sur ce téléphone</div><button type="button" onclick="V2.pushDisable()" class="btn btn-soft w-full text-xs py-2.5 mt-2">Désactiver</button>'
    : '<button type="button" onclick="V2.pushEnable()" class="btn btn-accent w-full text-xs py-2.5">Activer les notifications</button>';
};
// le contenu est mémorisé : une réaffichage de l'écran ne change plus la hauteur de la carte (plus de saut)
V2.pushPaint = async () => {
  const html = await V2.pushHtmlFor(); V2._pushHtml = html;
  const box = document.getElementById('v2-push-state'); if (box && box.innerHTML !== html) box.innerHTML = html;
};
V2.pushCard = () => {
  if (!V2._pushHtml) setTimeout(V2.pushPaint, 60); else setTimeout(V2.pushPaint, 800);
  let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
  const c = V2.pushCfg();
  const chefPart = chief ? `<details class="text-xs"><summary class="font-extrabold text-[#153b2e] cursor-pointer">Réglages d’envoi (chef)</summary>
      <div class="space-y-1.5 pt-2"><div class="text-[11px] text-slate-600">Adresse et clé facultatives : sans elles, l’envoi se fait avec votre compte chef.</div><input id="v2-push-url" class="in text-xs" placeholder="Adresse du serveur d’envoi (https://…workers.dev)" value="${V2.esc(c.url || '')}">
      <input id="v2-push-key" class="in text-xs" placeholder="Clé d’envoi" value="${V2.esc(c.key || '')}">
      <label class="flex items-center gap-2 text-xs font-bold"><input type="checkbox" id="v2-push-a-carnet" ${c.carnet === false ? '' : 'checked'}> Prévenir quand le carnet de battue est publié (présents et postés)</label>
      <label class="flex items-center gap-2 text-xs font-bold"><input type="checkbox" id="v2-push-a-kill" ${c.kill === false ? '' : 'checked'}> Prévenir les chasseurs présents ce jour-là à chaque prélèvement déclaré</label>
      <div class="grid grid-cols-2 gap-2"><button type="button" onclick="V2.pushSaveCfg()" class="btn btn-soft text-xs py-2">Enregistrer</button><button type="button" onclick="V2.pushTest()" class="btn text-xs py-2">Envoyer un test</button></div></div></details>` : '';
  return `<div class="sheet space-y-2"><div class="text-sm font-extrabold text-[#13251e]">🔔 Notifications (téléphone verrouillé)</div>
    <div class="text-xs text-slate-600 leading-snug">${chief ? 'Les chasseurs reçoivent les alertes STOP TIR, le carnet de battue et le bilan, même téléphone verrouillé.' : 'Reçois les alertes du chef et ton poste, même téléphone verrouillé.'}</div>
    <div id="v2-push-state" style="min-height:44px">${V2._pushHtml || ''}</div>${chefPart}</div>`;
};
V2.pushSaveCfg = () => {
  const url = (document.getElementById('v2-push-url') || {}).value || '', key = (document.getElementById('v2-push-key') || {}).value || '';
  const cfg = { url: url.trim(), key: key.trim(), carnet: Boolean((document.getElementById('v2-push-a-carnet') || { checked: true }).checked), kill: Boolean((document.getElementById('v2-push-a-kill') || { checked: true }).checked) };
  try { localStorage.setItem(V2.pushCfgKey, JSON.stringify(cfg)); } catch (e) {}
  V2.toast('Réglages d’envoi enregistrés');
};
V2.pushTest = async () => { V2.pushSaveCfg(); const r = await V2.push({ title: '🔔 Test ' + V2.club(), body: 'Si tu lis ceci téléphone verrouillé, les notifications fonctionnent.', tag: 'test' }); alert(r.skipped ? 'Renseigne l’adresse du serveur et la clé d’envoi.' : r.err ? 'Échec : ' + r.err : 'Envoyé à ' + r.sent + ' téléphone(s) sur ' + r.total + (r.failed ? ' · ' + r.failed + ' échec(s)' : '') + '.'); };
// envoi : o = { title, body (texte ou fonction(abonné) → texte), tag, urgent, audience: 'all' | 'present' }
V2.club = () => String(s.name || 'Carnet d’Or');
// v263 : un chef sans clé d'envoi (autres communes) envoie avec son propre compte ; le serveur vérifie son code dans la base de SA commune
V2.pushAuth = () => { try { if (!isChiefAuthenticated()) return null; if (V2.adminOn) return { root: ROOT_NAME, admin: V2.adminSess() }; const me = getCurrentHunter(); const secret = me && (String(me.pin || '').trim() || String(me.password || '').trim()); return me && secret && stripAccents(me.role || '').includes('chef') ? { root: ROOT_NAME, id: String(me.id), secret } : null; } catch (e) { return null; } };
V2.pushReady = () => { const c = V2.pushCfg(); return Boolean((c.url && c.key) || V2.pushAuth()); };
// v283 : un chasseur supprimé ne reçoit plus de notifications
V2.pushStale = x => { const hid = String((x && x.hunterId) || ''); const live = new Set((s.hunters || []).filter(Boolean).map(h => String(h.id))); const del = (s.deletedHunterIds && typeof s.deletedHunterIds === 'object') ? s.deletedHunterIds : {}; if (!hid) return x.role !== 'chief'; return Boolean(del[hid]) || (live.size > 0 && !live.has(hid)); };
// v284 : effaçable pour de bon (sans risque d'effacer un chasseur tout juste ajouté pas encore arrivé sur ce téléphone)
V2.pushGone = x => { if (!V2.pushStale(x)) return false; const hid = String((x && x.hunterId) || ''), del = (s.deletedHunterIds && typeof s.deletedHunterIds === 'object') ? s.deletedHunterIds : {}; return !hid || Boolean(del[hid]) || (Date.now() - (Number(x.at) || 0) > 864e5); };
V2.pushClean = list => { try { if (!(s.hunters || []).length || typeof isChiefAuthenticated !== 'function' || !isChiefAuthenticated()) return; list.filter(x => x && x.did && V2.pushGone(x)).forEach(x => fbRef.child('pushSubs').child(x.did).remove().catch(() => {})); } catch (e) {} };
V2.pushDropHunter = async hid => { try { hid = String(hid || ''); if (!hid || !fbRef || typeof fbRef.child !== 'function') return; const v = (await fbRef.child('pushSubs').once('value')).val() || {}; Object.entries(v).forEach(([did, x]) => { if (x && String(x.hunterId || '') === hid) fbRef.child('pushSubs').child(did).remove().catch(() => {}); }); } catch (e) {} };
V2.push = async o => {
  const c = V2.pushCfg(), keyed = Boolean(c.url && c.key), au = keyed ? null : V2.pushAuth(); if (!keyed && !au) return { skipped: true };
  let subs = [];
  try { const snap = await fbRef.child('pushSubs').once('value'); const v = snap.val() || {}; subs = Object.entries(v).map(([did, x]) => ({ did, ...(x || {}) })); } catch (e) { return { err: 'lecture des abonnés impossible' }; }
  const me = String(getOrCreateDeviceId());
  subs = subs.filter(x => x && x.sub && x.sub.endpoint && (o.self || x.did !== me)); // v360 : o.self = le téléphone qui publie reçoit aussi
  subs.filter(x => V2.pushGone(x)).forEach(x => fbRef.child('pushSubs').child(x.did).remove().catch(() => {}));
  subs = subs.filter(x => !V2.pushStale(x));
  if (o.audience === 'concerned') { const sd = getSessionData(D, SESS); const ids = new Set((s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS)).map(h => String(h.id)).concat(Object.values(sd.as || {}).filter(Boolean).map(String), (sd.trackers || []).map(x => String(x.hunterId)))); subs = subs.filter(x => x.role === 'chief' || ids.has(String(x.hunterId))); }
  if (o.audience === 'posted') { const sd = getSessionData(D, SESS); const ids = new Set(Object.values(sd.as || {}).filter(Boolean).map(String).concat((sd.trackers || []).map(x => String(x.hunterId)))); subs = subs.filter(x => x.role === 'chief' || ids.has(String(x.hunterId))); }
  // v399 : prélèvement → seulement les chasseurs présents ce jour-là (demi-journée du prélèvement), postés, traqueurs, signataires, le tireur et le chef
  if (o.audience === 'jour') { const dd = o.date || D, ss = String(o.sess || SESS), sd = getSessionData(dd, ss) || {}; const ids = new Set((s.hunters || []).filter(h => h && isHunterPresentForDate(h, dd, ss)).map(h => String(h.id)).concat(Object.values(sd.as || {}).filter(Boolean).map(String), (sd.trackers || []).map(x => String(x && x.hunterId)), (o.plus || []).filter(Boolean).map(String))); subs = subs.filter(x => x.role === 'chief' || ids.has(String(x.hunterId))); }
  if (o.audience === 'present') { const ids = new Set((s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS)).map(h => String(h.id))); subs = subs.filter(x => x.role === 'chief' || ids.has(String(x.hunterId))); }
  const groups = new Map();
  subs.forEach(x => { const body = typeof o.body === 'function' ? o.body(x) : o.body; if (!groups.has(body)) groups.set(body, []); groups.get(body).push(x); });
  let sent = 0, failed = 0; const gone = [];
  /* v531 : 30 téléphones au plus par demande (limite gratuite de Cloudflare : au-delà, les derniers ne recevaient rien) */
  const lots = []; for (const [body, l] of groups) for (let i = 0; i < l.length; i += 30) lots.push([body, l.slice(i, i + 30)]);
  for (const [body, list] of lots) {
    try {
      const payload = { title: o.title, body, tag: o.tag || 'acca', urgent: !!o.urgent };
      const r = keyed ? await fetch(c.url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-key': c.key }, body: JSON.stringify({ subs: list.map(x => x.sub), payload }) })
        : await fetch(V2.WORKER_URL + '/notify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...au, dids: list.map(x => x.did), payload }) });
      if (!keyed && !r.ok) return { err: r.status === 403 ? 'compte chef non reconnu' : r.status === 429 ? 'limite du jour atteinte' : 'serveur d’envoi indisponible', total: subs.length };
      if (r.status === 401) return { err: 'clé d’envoi refusée', total: subs.length };
      const j = await r.json(); sent += j.sent || 0; failed += j.failed || 0; (j.gone || []).forEach(g => gone.push(g));
    } catch (e) { failed += list.length; }
  }
  gone.forEach(ep => { const x = subs.find(y => y.sub.endpoint === ep); if (x) fbRef.child('pushSubs').child(x.did).remove().catch(() => {}); });
  return { sent, failed, total: subs.length };
};
// carnet enregistré → chaque chasseur reçoit « son » poste
V2.pushCarnet = obj => {
  try {
    const c = V2.pushCfg(); if (!V2.pushReady() || c.carnet === false) return;
    // v327 : le chef choisit à chaque publication s'il prévient les chasseurs
    if (!confirm('Carnet enregistré et publié ✓\n\nEnvoyer une notification aux chasseurs ?\n\nOK = prévenir les chasseurs\nAnnuler = publier sans notification (petite correction)')) { V2.toast('Publié sans notification'); return; }
    const z = (s.zones || []).find(x => String(x.id) === String(obj.zoneId));
    const as = obj.as || {}; const nb = Object.values(as).filter(Boolean).length;
    const posteDe = hid => { const pid = Object.keys(as).find(k => String(as[k]) === String(hid)); const p = pid && (s.postes || []).find(x => String(x.id) === String(pid)); return p ? String(p.numero || p.nom || '').trim() : ''; };
    const base = '📋 Carnet de battue enregistré · ' + sessLabel(SESS) + ' ' + fd(D) + (z ? ' · ' + z.nom : '') + ' · ' + nb + ' poste(s).';
    V2.push({ title: 'Carnet de battue · ' + sessLabel(SESS), tag: 'carnet-' + D + '-' + SESS, audience: 'concerned', self: true, body: x => { const p = x.role === 'hunter' ? posteDe(x.hunterId) : ''; return p ? base + ' Ton poste : ' + p + '.' : base; } })
      .then(r => { if (r && r.total) V2.toast('🔔 Carnet notifié à ' + r.sent + ' téléphone(s)'); });
  } catch (e) {}
};
V2.pushBilan = async () => {
  if (!V2.pushReady()) return alert('Renseigne d’abord le serveur d’envoi (Réglages → Notifications).');
  const ks = (s.kills || []).filter(k => k && k.date === D && String(k.session) === String(SESS));
  const by = {}; ks.forEach(k => { by[k.sp] = (by[k.sp] || 0) + 1; });
  const pres = (s.hunters || []).filter(h => h && isHunterPresentForDate(h, D, SESS)).length;
  const body = 'Bilan ' + sessLabel(SESS) + ' ' + fd(D) + ' : ' + (ks.length ? ks.length + ' prélèvement(s) (' + Object.keys(by).map(sp => by[sp] + ' ' + sp).join(', ') + ')' : 'aucun prélèvement') + ' · ' + pres + ' présent(s). Merci à tous !';
  const r = await V2.push({ title: '🦌 Bilan de la battue', body, tag: 'bilan-' + D + '-' + SESS });
  V2.toast(r.skipped ? 'Serveur d’envoi non réglé' : r.err ? 'Échec : ' + r.err : '🔔 Bilan envoyé à ' + r.sent + ' téléphone(s)');
};
// prélèvement déclaré (par un chasseur ou par le chef, même non validé) → le téléphone du chef, s'il est ouvert, prévient tout le monde
V2.killSeenKey = 'acca_push_kills_seen_v1';
V2.pushKill = k => {
  try {
    const c = V2.pushCfg(); if (!V2.pushReady() || c.kill === false || !k) return;
    const sd = getSessionData(k.date, k.session || '1'); const z = (s.zones || []).find(x => String(x.id) === String(sd && sd.zoneId));
    const body = [k.sp + (k.code ? ' (' + k.code + ')' : ''), k.w ? k.w + ' kg' : '', k.br ? 'bague n°' + k.br : '', k.tireur ? 'tireur : ' + k.tireur : '', k.poste || '', z ? z.nom : (sd && sd.secteur) || ''].filter(Boolean).join(' · ') + (k.validated ? '' : ' · à valider par le chef');
    V2.push({ title: '🎯 Prélèvement : ' + k.sp, body, tag: 'kill-' + k.id, audience: 'jour', date: k.date, sess: k.session || '1', plus: [k.hunterId] });
  } catch (e) {}
};
// si le serveur Cloudflare lit lui-même les prélèvements (cron actif), le téléphone du chef n'envoie plus rien : pas de doublon
V2._cron = { t: 0, ok: false };
V2.cronAlive = async () => {
  if (Date.now() - V2._cron.t < 60000) return V2._cron.ok;
  try { const snap = await fbRef.child('pushState').child('lastRun').once('value'); const v = Number(snap.val()) || 0; V2._cron = { t: Date.now(), ok: Date.now() - v < 4 * 60000 }; } catch (e) { V2._cron = { t: Date.now(), ok: false }; }
  return V2._cron.ok;
};
V2.pushScanKills = async () => {
  try {
    if (await V2.cronAlive()) { try { localStorage.removeItem(V2.killSeenKey); } catch (e) {} return; }
    let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
    if (!chief || !V2.pushReady() || !syReady) return;
    let seen; try { seen = JSON.parse(localStorage.getItem(V2.killSeenKey) || 'null'); } catch (e) {}
    const first = !Array.isArray(seen); seen = new Set(first ? [] : seen);
    let add = false;
    (s.kills || []).forEach(k => {
      if (!k || !k.id || seen.has(String(k.id))) return;
      seen.add(String(k.id)); add = true;
      const ts = Number(String(k.id).replace(/^k_?(hist_)?/, '').split('_')[0]) || 0;
      if (!first && !String(k.id).startsWith('k_hist_') && ts && Date.now() - ts < 15 * 60000) V2.pushKill(k);
    });
    if (add || first) localStorage.setItem(V2.killSeenKey, JSON.stringify([...seen].slice(-600)));
  } catch (e) {}
};
setInterval(cdoBg(() => V2.pushScanKills()), 4000);
// l'abonné met à jour son identité (changement de compte) et le service worker est enregistré au démarrage
V2.pushBoot = async () => { try { if (V2.pushSupported() && Notification.permission === 'granted') { const reg = await V2.pushReg(); const sub = await reg.pushManager.getSubscription(); if (sub) { const me = (typeof getCurrentHunter === 'function') ? getCurrentHunter() : null; const sig = String(sub.endpoint || '').slice(-40) + '|' + (me ? me.id : '') + '|' + (isChiefAuthenticated() ? 'c' : 'h'); let old = {}; try { old = JSON.parse(localStorage.getItem('acca_push_saved_v1') || '{}'); } catch (e) {} if (old.sig !== sig || Date.now() - (old.t || 0) > 7 * 864e5) { await V2.pushSave(sub); try { localStorage.setItem('acca_push_saved_v1', JSON.stringify({ sig, t: Date.now() })); } catch (e) {} } } } } catch (e) {} };
setTimeout(V2.pushBoot, 5000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(V2.pushBoot, 1500); });

// ===== v228 : verrouillage Face ID / Touch ID (par téléphone, à activer dans « Compte ») =====
V2.lockKey = 'acca_faceid_lock_v1';
V2.lockId = () => { try { return localStorage.getItem(V2.lockKey) || ''; } catch (e) { return ''; } };
V2.lockSupported = () => Boolean(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
V2.b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
V2.unb64 = x => Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
V2.lockEnable = async () => {
  if (!V2.lockSupported()) return alert('Ce téléphone ou ce navigateur ne permet pas Face ID ici (il faut ouvrir l’app depuis le lien https, de préférence via le raccourci).');
  try {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'Carnet d’Or', id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'acca-mosset', displayName: 'Carnet d’Or' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000, attestation: 'none' } });
    localStorage.setItem(V2.lockKey, V2.b64(cred.rawId));
    V2.toast && V2.toast('Face ID activé sur ce téléphone');
    renderAll();
  } catch (e) { alert('Face ID non activé : ' + (e && e.name === 'NotAllowedError' ? 'refusé ou annulé.' : String(e && e.message || e).slice(0, 120))); }
};
V2.lockDisable = () => { try { localStorage.removeItem(V2.lockKey); } catch (e) {} V2.lockHide(); renderAll(); };
V2.lockCard = () => {
  const on = Boolean(V2.lockId());
  return `<div class="sheet space-y-2"><div class="text-sm font-extrabold text-[#13251e]">🔒 Verrouillage Face ID</div>
    <div class="text-xs text-slate-600 leading-snug">À chaque ouverture de l’app sur ce téléphone, Face ID (ou Touch ID / code du téléphone) est demandé. Réglage propre à ce téléphone.</div>
    ${on ? `<div class="text-xs font-extrabold text-emerald-700">✓ Activé sur ce téléphone</div><button type="button" onclick="V2.lockDisable()" class="btn btn-soft w-full text-xs py-2.5">Désactiver</button>`
         : `<button type="button" onclick="V2.lockEnable()" class="btn w-full text-xs py-2.5">Activer Face ID</button>`}</div>`;
};
V2.lockHide = () => { const e = document.getElementById('v2-lock'); if (e) e.remove(); };
V2.lockUnlock = async () => {
  const id = V2.lockId(); if (!id) return V2.lockHide();
  const msg = document.getElementById('v2-lock-msg');
  try {
    await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: V2.unb64(id), transports: ['internal'] }], userVerification: 'required', timeout: 60000, rpId: location.hostname } });
    V2.lockHide(); V2._lockAt = Date.now();
  } catch (e) { if (msg) msg.textContent = 'Non reconnu. Réessayez.'; }
};
V2.lockShow = () => {
  if (!V2.lockId() || document.getElementById('v2-lock')) return;
  const d = document.createElement('div'); d.id = 'v2-lock';
  d.style.cssText = 'position:fixed;inset:0;z-index:99990;background:#153B2E;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;font-family:"Plus Jakarta Sans",system-ui,sans-serif';
  d.innerHTML = '<div style="font-size:44px">🔒</div><div style="font-size:22px;font-weight:800">Carnet d’Or · ' + V2.esc(V2.club()) + '</div><div style="font-size:15px;opacity:.85">Verrouillé</div>'
    + '<button type="button" onclick="V2.lockUnlock()" style="min-height:58px;padding:0 28px;border-radius:16px;border:0;background:#C2410C;color:#fff;font-weight:800;font-size:17px">Déverrouiller avec Face ID</button>'
    + '<div id="v2-lock-msg" style="font-size:14px;color:#fecaca;min-height:20px"></div>'
    + '<button type="button" onclick="if(confirm(\'Se déconnecter et désactiver Face ID sur ce téléphone ?\')){V2.lockDisable();logoutHunter();}" style="background:none;border:0;color:#BFD8CC;text-decoration:underline;font-size:13px">Face ID indisponible ? Se déconnecter</button>';
  document.body.appendChild(d);
  setTimeout(() => V2.lockUnlock(), 250);
};
V2._hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') V2._hiddenAt = Date.now();
  else if (V2.lockId() && V2._hiddenAt && Date.now() - V2._hiddenAt > 15000) V2.lockShow();
});
if (V2.lockId()) V2.lockShow();

// ===== v259 : dernière connexion de chaque chasseur (affichée dans l'équipe, côté chef) =====
// Rangée à part (lastSeen/<id>), hors des rubriques synchronisées : n'entre jamais en conflit avec le carnet.
V2._seen = {}; V2._seenDev = {}; V2._seenAt = 0; V2._seenId = '';
V2.seenPing = () => {
  try {
    if (document.visibilityState !== 'visible' || window._fbConn !== true || !syReady) return;
    const me = getCurrentHunter(); if (!me || me.id == null) return;
    const id = String(me.id), now = Date.now();
    if (V2._seenId === id && now - V2._seenAt < 5 * 60000) return; // une écriture toutes les 5 min au plus
    V2._seenId = id; V2._seenAt = now;
    fbRef.child('lastSeen').child(syEnc(id)).set(firebase.database.ServerValue.TIMESTAMP).catch(() => { V2._seenAt = now - 4 * 60000; });
  } catch (e) {}
};
V2.seenTs = id => Math.max(Number(V2._seen[syEnc(String(id))]) || 0, V2._seenDev[String(id)] || 0);
V2.seenText = id => {
  const ts = V2.seenTs(id); if (!ts) return 'aucune connue';
  const z = { timeZone: 'Europe/Paris' }, day = x => new Date(x).toLocaleDateString('fr-CA', z), now = Date.now();
  if (now - ts < 6 * 60000) return 'à l’instant';
  const hm = new Date(ts).toLocaleTimeString('fr-FR', { ...z, hour: '2-digit', minute: '2-digit' });
  const n = Math.round((Date.parse(day(now)) - Date.parse(day(ts))) / 864e5);
  if (n <= 0) return 'aujourd’hui à ' + hm;
  if (n === 1) return 'hier à ' + hm;
  return 'le ' + new Date(ts).toLocaleDateString('fr-FR', { ...z, day: '2-digit', month: '2-digit', year: 'numeric' }) + ' à ' + hm + ' (il y a ' + n + ' j)';
};
V2.seenHtml = id => `<div class="text-[11px] text-slate-600 mt-0.5">📱 Dernière connexion : <b data-seen="${V2.esc(id)}">${V2.esc(V2.seenText(id))}</b></div>`;
V2.seenPaint = () => document.querySelectorAll('[data-seen]').forEach(e => { const x = V2.seenText(e.dataset.seen); if (e.textContent !== x) e.textContent = x; });
try {
  fbRef.child('lastSeen').on('value', sn => { V2._seen = sn.val() || {}; V2.seenPaint(); }, () => {});
  // connexions d'avant la v259 : reprises des sessions déjà enregistrées par téléphone
  fbRef.child('deviceSessions').on('value', sn => {
    const m = {}; Object.values(sn.val() || {}).forEach(x => { if (x && x.hunterId) m[x.hunterId] = Math.max(m[x.hunterId] || 0, Math.min(Number(x.updatedAt) || 0, Date.now())); });
    V2._seenDev = m; V2.seenPaint();
  }, () => {});
} catch (e) {}
// ===== v260 : qui a activé les notifications (onglet Équipe du chef) =====
V2._subs = null; // null = pas encore lu
V2.notifOn = id => (V2._subs || []).some(x => String(x.hunterId || '') === String(id));
V2.notifText = id => V2._subs === null ? '…' : V2.notifOn(id) ? 'activées ✓' : 'non activées';
V2.notifCol = id => V2._subs === null ? '#64748b' : V2.notifOn(id) ? '#15803d' : '#b45309';
V2.notifHtml = id => `<div class="text-[11px] text-slate-600 mt-0.5">🔔 Notifications : <b data-notif="${V2.esc(id)}" style="color:${V2.notifCol(id)}">${V2.notifText(id)}</b></div>`;
V2.notifTotal = () => {
  if (V2._subs === null) return 'Notifications : lecture en cours…';
  const ids = new Set((s.hunters || []).filter(Boolean).map(h => String(h.id)));
  const on = [...ids].filter(V2.notifOn).length, other = V2._subs.filter(x => x.role !== 'chief' && !ids.has(String(x.hunterId || ''))).length;
  return 'Notifications activées : ' + on + ' chasseur' + (on > 1 ? 's' : '') + ' sur ' + ids.size + (other ? ' (+ ' + other + ' téléphone' + (other > 1 ? 's' : '') + ' non rattaché' + (other > 1 ? 's' : '') + ' à un chasseur)' : '');
};
V2.notifTotalHtml = () => `<div class="text-xs font-bold text-[#153b2e]">🔔 <span data-notif-total>${V2.notifTotal()}</span></div>`;
V2.notifPaint = () => {
  document.querySelectorAll('[data-notif]').forEach(e => { const x = V2.notifText(e.dataset.notif); if (e.textContent !== x) e.textContent = x; e.style.color = V2.notifCol(e.dataset.notif); });
  document.querySelectorAll('[data-notif-total]').forEach(e => { const x = V2.notifTotal(); if (e.textContent !== x) e.textContent = x; });
};
try { fbRef.child('pushSubs').on('value', sn => { const all = Object.entries(sn.val() || {}).map(([did, x]) => ({ did, ...(x || {}) })).filter(x => x.sub); V2._subs = all; V2.notifPaint(); V2.pushClean(all); }, () => {}); } catch (e) {}
// ===== v261 : inscription validée par le chef de battue =====
// La demande est rangée à part (pendingSignups/<id>) : tant qu'elle n'est pas acceptée, la personne n'existe pas dans l'équipe et ne peut pas entrer.
V2._pend = {}; V2._pendHide = '';
V2.pendKey = 'acca_pending_signup_v1_' + ROOT_NAME; // une demande par commune : s'inscrire dans deux communes ne mélange rien
V2.pendMine = () => { try { const x = JSON.parse(localStorage.getItem(V2.pendKey) || 'null'); return x && x.root === ROOT_NAME ? x : null; } catch (e) { return null; } };
V2.pendNorm = x => stripAccents(x).replace(/[^a-z]/g, '');
V2.pendMatch = r => { // déjà une fiche créée par le chef pour cette personne ? (même nom et prénom)
  const n = V2.pendNorm(r.nom), p = V2.pendNorm(r.prenom);
  const m = (s.hunters || []).filter(h => h && V2.pendNorm(h.nom) === n && V2.pendNorm(h.prenom) === p);
  return m.length === 1 ? m[0] : null;
};
V2.signupDirect = handleUserSignup; // création immédiate : seulement pour le premier chef d'une commune encore vide
handleUserSignup = async function (e) {
  e.preventDefault();
  const v = i => (($(i) && $(i).value) || '').trim(), err = $('reg-err'), say = x => { if (err) err.textContent = x; };
  const role = v('reg-role') === 'Chef de battue' ? 'Chef de battue' : 'Chasseur'; /* v533 : on peut demander à être chef ; l'administrateur ou un chef de l'équipe décide, la demande seule ne donne aucun droit */
  const q = { prenom: v('reg-pre').slice(0, 60), nom: v('reg-nom').toUpperCase().slice(0, 60), email: v('reg-email').toLowerCase().slice(0, 120), password: v('reg-pass').slice(0, 64), telephone: v('reg-tel').slice(0, 25), role };
  if (!q.prenom || !q.nom || !q.email || !/^\d{4,8}$/.test(q.password)) return say('Renseignez prénom, nom, adresse mail et un code PIN de 4 à 8 chiffres.');
  const btn = e.target && e.target.querySelector && e.target.querySelector('button[type="submit"]'); if (btn && btn.disabled) return; if (btn) btn.disabled = true;
  try {
    say('⏳ Envoi de la demande…');
    if (navigator.onLine === false || (!V2.denied && !(await V2.fetchRemote().then(ok => ok || (window._fbConn === true && syReady))))) return say('Pas de connexion au serveur : réessayez avec du réseau.');
    const team = (s.hunters || []).filter(Boolean);
    const nouvelle = !V2.denied && !team.length; // v423 : équipe encore vide → c'est l'administrateur qui valide (v533 : base fermée, la liste est illisible ici, le serveur vérifie lui-même)
    if (team.some(h => h.email && stripAccents(h.email) === stripAccents(q.email))) return say('Un compte existe déjà avec cette adresse mail. Allez dans « Se connecter », ou « Mot de passe oublié ».' + (role === 'Chef de battue' ? ' Pour devenir chef de battue, demandez à un chef de l’équipe ou à l’administrateur.' : ''));
    if (Object.values(V2._pend).some(x => x && stripAccents(x.email) === stripAccents(q.email))) return say('Une demande est déjà en attente avec cette adresse mail.');
    const id = 'u_' + Date.now() + Math.random().toString(36).slice(2, 6);
    await Promise.race([fbRef.child('pendingSignups').child(id).set({ ...q, id, commune: s.commune || '', at: Date.now(), ...(nouvelle ? { nouvelle: true } : {}) }), new Promise((_, no) => setTimeout(() => no(new Error('t')), 9000))]);
    try { localStorage.setItem(V2.pendKey, JSON.stringify({ id, root: ROOT_NAME, email: q.email, at: Date.now(), nouvelle, chef: role === 'Chef de battue' })); } catch (x) {} V2._etat = '';
    // le serveur d'envoi prévient le chef, même écran verrouillé (sans effet tant que /signup n'y est pas installé)
    try { fetch(V2.WORKER_URL + '/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ root: ROOT_NAME, id }) }).catch(() => {}); } catch (x) {}
    say(''); if (e.target && e.target.reset) ['reg-pre', 'reg-nom', 'reg-email', 'reg-pass', 'reg-tel'].forEach(i => { if ($(i)) $(i).value = ''; });
    setAuthScreenTab('login'); if (typeof setLoginRole === 'function') setLoginRole(role === 'Chef de battue' ? 'chief' : 'hunter'); if ($('login-id')) $('login-id').value = q.email;
    V2.signupPaint();
  } catch (x) { say('La demande n’est pas partie. Réessayez dans un instant.'); }
  finally { if (btn) btn.disabled = false; }
};
// téléphone du demandeur : où en est ma demande ?
V2.pendTxt = me => me && me.chef ? '⏳ Votre demande de chef de battue est envoyée. L’administrateur ou un chef de l’équipe doit la valider avant votre première connexion.' : '⏳ Votre demande est envoyée. Le chef de battue doit la valider avant votre première connexion.';
V2.signupPaint = () => {
  const b = $('signup-state'); if (!b) return; const me = V2.pendMine();
  const show = (txt, bg, col) => { if (b.textContent !== txt) b.textContent = txt; b.style.background = bg; b.style.color = col; b.classList.remove('hidden'); };
  if (!me || !V2._pendRead) return b.classList.add('hidden');
  if (getCurrentHunter()) { try { localStorage.removeItem(V2.pendKey); } catch (e) {} return b.classList.add('hidden'); }
  if (V2._pend[me.id]) return show(me.nouvelle ? '⏳ Votre demande est envoyée. L’administrateur de Carnet d’Or doit valider la création de votre équipe avant votre première connexion.' : V2.pendTxt(me), '#fef3c7', '#7c2d12');
  if ((s.hunters || []).some(h => h && h.email && stripAccents(h.email) === stripAccents(me.email))) return show('✅ Votre demande est acceptée. Connectez-vous avec votre adresse mail et votre mot de passe.', '#dcfce7', '#14532d');
  if (syReady) show('Votre demande n’a pas été acceptée. Contactez le chef de battue.', '#fee2e2', '#7f1d1d');
};
