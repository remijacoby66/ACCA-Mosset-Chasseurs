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
  const rec = new MediaRecorder(flux, { mimeType: mt, videoBitsPerSecond: 520000, audioBitsPerSecond: 48000 }), parts = []; rec.ondataavailable = ev => { if (ev.data && ev.data.size) parts.push(ev.data); };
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
  V2.CAB.att[id] = 1; V2.CAB.me[id] = data; V2.medPoser(V2.cabPMe(cid) + '/' + id, data); if (t) { t.value = ''; t.style.height = ''; } V2.CAB.rep = null;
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
  if (!d) { try { d = await V2.medLire(V2.cabPMe(cid) + '/' + id); } catch (e) {} if (typeof d !== 'string') { ov.querySelector('.cab-med-att').textContent = V2.medVieux(id) && x.vid ? 'Les vidéos sont effacées au bout de 3 mois, pour ne pas remplir la mémoire de l’équipe.' : 'Fichier introuvable (pas de réseau ?).'; return; } V2.CAB.me[id] = d; }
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
  setTimeout(() => { V2.npRub('cv-prelev'); }, 350); });
setInterval(() => { try { V2.kvPaint(); } catch (e) {} }, 3000);

