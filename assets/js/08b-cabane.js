// ===================== v406 : La Cabane — la messagerie de l'équipe =====================
// Discussions : « Toute l'équipe » (cabane/m, cabane/ph, cabane/re, comme en v405), groupes et messages privés
// (cabane/c/<id> = { type:'groupe'|'prive', nom, membres:{clé:true}, noms:{clé:nom}, cree:{a,n,t}, der:{n,txt,t} } ;
// messages cabane/cm/<id>/<msg>, photos cabane/cph/<id>/<msg>, réactions cabane/cre/<id>/<msg>/<clé>).
// Sondages : un message avec sond:{q, o:[…], fin} ; votes cabane/vo/<id>/<msg>/<clé> = n° de réponse.
// En ligne : cabane/enligne/<clé> = heure, tenue à jour quand l'appli est ouverte, effacée à la fermeture.
V2.CAB = { conv: {}, msgs: { equipe: {} }, re: {}, vo: {}, ph: {}, ecoute: {}, on: false, vue: 'accueil', rep: null, envoi: [], enligne: {} };
V2.CAB_REAC = ['👍', '❤️', '😂', '😮', '🔥', '🐗'];
V2.CAB_EQ = 'equipe';
V2.cabMoi = () => { const m = V2.moi(); return m ? { k: V2.cleFb(m.id), n: hn(m), id: m.id } : null; };
V2.cabP = (cid, q) => cid === V2.CAB_EQ ? ({ m: 'cabane/m', ph: 'cabane/ph', re: 'cabane/re', vo: 'cabane/vo/equipe' })[q] : ({ m: 'cabane/cm/', ph: 'cabane/cph/', re: 'cabane/cre/', vo: 'cabane/vo/' })[q] + cid;
V2.cabH = k => (s.hunters || []).find(h => h && V2.cleFb(h.id) === k);
// a l'appli = s'est déjà connecté au moins une fois (relevé de dernière connexion)
V2.cabAppli = h => !!(h && V2.seenTs && V2.seenTs(h.id));
V2.cabEnLigne = k => { const t = Number(V2.CAB.enligne[k]) || 0; return Date.now() - t < 150000; };
V2.cabVuTxt = k => { if (V2.cabEnLigne(k)) return 'en ligne'; const h = V2.cabH(k); const ts = h && V2.seenTs ? V2.seenTs(h.id) : 0; if (!ts) return 'n’a pas encore l’appli'; const m = Math.round((Date.now() - ts) / 60000); if (m < 60) return 'vu il y a ' + Math.max(1, m) + ' min'; const hh = Math.round(m / 60); if (hh < 24) return 'vu il y a ' + hh + ' h'; const j = Math.round(hh / 24); return j === 1 ? 'vu hier' : 'vu il y a ' + j + ' j'; };
V2.cabPresence = () => { try { const me = V2.cabMoi(); if (!me || typeof fbRef === 'undefined' || !fbRef) return; const r = fbRef.child('cabane/enligne/' + me.k); if (document.visibilityState === 'visible') { r.set(Date.now()).catch(() => {}); try { if (!V2._cabOd) { V2._cabOd = 1; r.onDisconnect().remove(); } } catch (e) {} } else r.remove().catch(() => {}); } catch (e) {} };
setInterval(V2.cabPresence, 60000); document.addEventListener('visibilitychange', V2.cabPresence);
// ----- non lus -----
V2.cabVuCle = cid => 'acca_cab_vu_' + ROOT_NAME + (cid === V2.CAB_EQ ? '' : '_' + cid);
V2.cabVu = cid => { try { return Number(localStorage.getItem(V2.cabVuCle(cid || V2.CAB_EQ))) || 0; } catch (e) { return 0; } };
V2.cabMarquer = cid => { cid = cid || V2.CAB_EQ; try { const l = Object.values(V2.CAB.msgs[cid] || {}).filter(Boolean); const t = l.length ? Math.max(...l.map(x => Number(x.t) || 0)) : Date.now(); localStorage.setItem(V2.cabVuCle(cid), String(Math.max(t, V2.cabVu(cid)))); } catch (e) {} V2.cabBadge(); };
V2.cabNonLusDe = cid => { const me = V2.cabMoi(), vu = V2.cabVu(cid); return Object.values(V2.CAB.msgs[cid] || {}).filter(x => x && Number(x.t) > vu && (!me || x.a !== me.k)).length; };
V2.cabNonLus = () => V2.cabConvs().reduce((n, [cid]) => n + (V2.cabMuet(cid) ? 0 : V2.cabNonLusDe(cid)), 0);
V2.cabBadge = () => { try { const n = V2.cabPref().badge === false ? 0 : V2.cabNonLus(); document.querySelectorAll('#nav button[onclick="go(\'chat\')"]').forEach(b => { let i = b.querySelector('.cab-bd'); if (!n) { if (i) i.remove(); return; } if (!i) { i = document.createElement('i'); i.className = 'cab-bd'; b.appendChild(i); } i.textContent = n > 9 ? '9+' : String(n); }); try { if (navigator.setAppBadge) { n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } } catch (e) {} } catch (e) {} };
// ----- écoute de la base -----
V2.cabEcoute = () => {
  if (V2.CAB.on || typeof fbRef === 'undefined' || !fbRef || !V2.moi()) return; V2.CAB.on = true; const me = V2.cabMoi();
  V2.cabEcouteConv(V2.CAB_EQ);
  fbRef.child('cabane/c').on('value', x => { const v = x.val() || {}; V2.CAB.conv = {}; Object.entries(v).forEach(([cid, c]) => { if (c && c.membres && c.membres[me.k]) { V2.CAB.conv[cid] = c; V2.cabEcouteConv(cid); } }); V2.cabMaj(); V2.cabBadge(); }, () => { V2.CAB.on = false; });
  fbRef.child('cabane/enligne').on('value', x => { V2.CAB.enligne = x.val() || {}; V2.cabMaj(); }, () => {});
  V2.cabPresence();
};
setTimeout(V2.cabEcoute, 2500); setInterval(() => { V2.cabEcoute(); V2.cabBadge(); }, 5000);
V2.cabMaj = () => { clearTimeout(V2._cabT); V2._cabT = setTimeout(() => { if (typeof tab !== 'undefined' && tab === 'chat') V2.cabRendu(); }, 120); };
// ----- discussions -----
V2.cabConvs = () => { const l = [[V2.CAB_EQ, { type: 'equipe' }]].concat(Object.entries(V2.CAB.conv)); return l.map(([cid, c]) => { const ms = Object.values(V2.CAB.msgs[cid] || {}).filter(Boolean); const der = ms.sort((a, b) => b.t - a.t)[0]; return [cid, c, der]; }).sort((a, b) => (a[0] === V2.CAB_EQ ? -1 : b[0] === V2.CAB_EQ ? 1 : ((b[2] && b[2].t) || (b[1].cree && b[1].cree.t) || 0) - ((a[2] && a[2].t) || (a[1].cree && a[1].cree.t) || 0))); };
V2.cabAutre = c => { const me = V2.cabMoi(); return Object.keys((c && c.membres) || {}).find(k => k !== (me && me.k)) || ''; };
V2.cabNom = cid => { if (cid === V2.CAB_EQ) return 'Toute l’équipe'; const c = V2.CAB.conv[cid] || V2.CAB._brouillon; if (!c) return 'Discussion'; if (c.type === 'prive') { const k = V2.cabAutre(c), h = V2.cabH(k); return h ? hn(h) : ((c.noms || {})[k] || 'Message privé'); } return c.nom || 'Groupe'; };
V2.cabMembres = cid => { if (cid === V2.CAB_EQ) return (s.hunters || []).filter(h => h && h.id).map(h => V2.cleFb(h.id)); const c = V2.CAB.conv[cid] || V2.CAB._brouillon; return Object.keys((c && c.membres) || {}); };
V2.cabAvConv = (cid, t) => { const e = V2.esc; if (cid === V2.CAB_EQ) return (typeof IS_MOSSET_ROOT !== 'undefined' && IS_MOSSET_ROOT) ? `<span class="cab-ca eq" style="width:${t}px;height:${t}px"><img src="images/blason-mosset.webp" alt=""></span>` : `<span class="cab-ca gr" style="width:${t}px;height:${t}px"><svg width="${Math.round(t * .5)}" height="${Math.round(t * .5)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg></span>`; const c = V2.CAB.conv[cid] || V2.CAB._brouillon || {}; if (c.type === 'prive') { const k = V2.cabAutre(c); return `<span class="cab-ca" style="width:${t}px;height:${t}px">${V2.pfAv ? V2.pfAv((V2.cabH(k) || {}).id || k, t, V2.cabNom(cid)) : ''}${V2.cabEnLigne(k) ? '<i class="cab-pt"></i>' : ''}</span>`; } return `<span class="cab-ca gr" style="width:${t}px;height:${t}px">${e(V2.pfIni ? V2.pfIni(c.nom || 'G') : 'G')}</span>`; };
V2.cabOuvrir = cid => { V2.CAB.vue = cid; V2.CAB.rep = null; V2.CAB.envoi = []; if (cid !== V2.CAB_EQ && V2.CAB.conv[cid]) V2.cabEcouteConv(cid); V2.cabRendu(true); };
V2.cabRetour = () => { V2.CAB.vue = 'accueil'; V2.CAB._brouillon = null; V2.cabRendu(); };
// ----- liens et vidéos -----
V2.cabUrls = t => (String(t || '').match(/https?:\/\/[^\s<>"']+/gi) || []).slice(0, 3);
V2.cabLien = u => {
  let m, e = V2.esc, dom = ''; try { dom = new URL(u).hostname.replace(/^www\.|^m\./, ''); } catch (x) { return ''; }
  const carte = (ico, t, sub) => `<a class="cab-lien" href="${e(u)}" target="_blank" rel="noopener noreferrer"><span class="cab-li">${ico}</span><span><b>${e(t)}</b><small>${e(sub)}</small></span></a>`;
  if ((m = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/))) return `<div class="cab-video" data-src="https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0"><img src="https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg" alt="" loading="lazy"><button type="button" onclick="event.stopPropagation();V2.cabLire(this)">▶ Lire la vidéo YouTube</button></div>`;
  if ((m = u.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/)) || (m = u.match(/tiktok\.com\/(?:embed\/v2|v)\/(\d+)/))) return `<div class="cab-video tt" data-src="https://www.tiktok.com/embed/v2/${m[1]}"><div class="cab-tt">TikTok</div><button type="button" onclick="event.stopPropagation();V2.cabLire(this)">▶ Lire la vidéo TikTok</button></div>`;
  if (/tiktok\.com/.test(dom)) return carte('♪', 'Vidéo TikTok', 'Ouvrir dans TikTok');
  if (/instagram\.com/.test(dom)) return carte('◎', 'Publication Instagram', 'Ouvrir dans Instagram');
  if (/facebook\.com|fb\.watch/.test(dom)) return carte('f', 'Publication Facebook', 'Ouvrir dans Facebook');
  return carte('↗', dom, 'Ouvrir le lien');
};
V2.cabLire = b => { const d = b.closest('.cab-video'); if (!d) return; const src = d.getAttribute('data-src'); d.innerHTML = `<iframe src="${V2.esc(src)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy" title="Vidéo"></iframe>`; d.classList.add('joue'); };
V2.cabTexte = t => V2.esc(t).replace(/https?:\/\/[^\s<>"']+/gi, u => `<a href="${u}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">${u.length > 42 ? u.slice(0, 40) + '…' : u}</a>`).replace(/\n/g, '<br>');
V2.cabQuand = t => { const d = new Date(t), n = new Date(), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); if (d.toDateString() === n.toDateString()) return h; const hier = new Date(n); hier.setDate(n.getDate() - 1); if (d.toDateString() === hier.toDateString()) return 'hier'; return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
V2.cabJour = t => { const d = new Date(t), n = new Date(); if (d.toDateString() === n.toDateString()) return 'Aujourd’hui'; const h = new Date(n); h.setDate(n.getDate() - 1); if (d.toDateString() === h.toDateString()) return 'Hier'; return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
// ----- photos -----
V2._cabPhOk = {}; V2._cabPhAtt = {};
V2.cabPhotos = (cid, id, x) => { if (!x || !x.nph) return ''; const l = V2.CAB.ph[id]; if (!l) { if (!V2.cabPref().phAuto && !V2._cabPhOk[id]) return `<button type="button" class="cab-phbt" onclick="event.stopPropagation();V2._cabPhOk['${V2.esc(id)}']=1;V2.cabChargerPh('${V2.esc(cid)}','${V2.esc(id)}')">📷 ${x.nph} photo${x.nph > 1 ? 's' : ''} · toucher pour afficher</button>`; V2.cabChargerPh(cid, id); return `<div class="cab-phs n${Math.min(4, x.nph)}">${Array.from({ length: Math.min(4, x.nph) }, () => '<span class="cab-ph att"></span>').join('')}</div>`; } return `<div class="cab-phs n${Math.min(4, l.length)}">${l.slice(0, 4).map((d, i) => `<button type="button" class="cab-ph" onclick="event.stopPropagation();V2.cabVoirPh('${V2.esc(id)}',${i})"><img src="${d}" alt="Photo" loading="lazy"></button>`).join('')}</div>`; };
V2.cabChargerPh = (cid, id) => { if (V2._cabPhAtt[id]) return; V2._cabPhAtt[id] = 1; fbRef.child(V2.cabP(cid, 'ph') + '/' + id).once('value').then(x => { const v = x.val(); V2.CAB.ph[id] = (Array.isArray(v) ? v : Object.values(v || {})).filter(d => typeof d === 'string' && /^data:image\//.test(d)); V2.cabMaj(); }).catch(() => { V2._cabPhAtt[id] = 0; }); };
V2.cabVoirPh = (id, i) => { const l = V2.CAB.ph[id] || []; if (!l[i]) return; const d = document.createElement('div'); d.className = 'cab-plein'; d.innerHTML = `<img src="${l[i]}" alt="Photo"><button type="button" aria-label="Fermer">✕</button>`; d.onclick = () => d.remove(); document.body.appendChild(d); };
V2.cabPhChoisir = () => { let i = document.getElementById('cab-fichier'); if (i) i.remove(); i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.id = 'cab-fichier'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const fs = [...(i.files || [])].slice(0, 4 - V2.CAB.envoi.length); i.remove(); for (const f of fs) { try { V2.CAB.envoi.push(await V2.cabReduire(f)); } catch (e) { alert('Une photo n’a pas pu être lue.'); } } V2.cabCompo(); }); i.click(); };
V2.cabReduire = async f => { let src, w, h; if (window.createImageBitmap) { try { src = await createImageBitmap(f); w = src.width; h = src.height; } catch (e) {} } if (!src) { const u = URL.createObjectURL(f); src = await new Promise((ok, ko) => { const x = new Image(); x.onload = () => ok(x); x.onerror = ko; x.src = u; }); w = src.naturalWidth; h = src.naturalHeight; } const k = Math.min(1, 900 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); let q = .72, d = c.toDataURL('image/jpeg', q); while (d.length > 140000 && q > .4) { q -= .1; d = c.toDataURL('image/jpeg', q); } return d; };
// ----- réactions, menu d'un message -----
V2.cabReacHtml = (cid, id) => { const r = (V2.CAB.re[cid] || {})[id] || {}, me = V2.cabMoi(), cpt = {}; Object.values(r).forEach(v => { if (v) cpt[v] = (cpt[v] || 0) + 1; }); const l = Object.entries(cpt); if (!l.length) return ''; return `<div class="cab-rs">${l.map(([e, n]) => `<button type="button" class="${me && r[me.k] === e ? 'moi' : ''}" onclick="V2.cabReagir('${V2.esc(cid)}','${V2.esc(id)}','${e}')">${e} ${n}</button>`).join('')}</div>`; };
V2.cabReagir = (cid, id, e) => { const me = V2.cabMoi(); if (!me) return; const cur = ((V2.CAB.re[cid] || {})[id] || {})[me.k]; const ref = fbRef.child(V2.cabP(cid, 're') + '/' + id + '/' + me.k); (cur === e ? ref.remove() : ref.set(e)).catch(() => {}); const m = document.getElementById('cab-menu'); if (m) m.remove(); };
V2.cabMenu = (cid, id) => {
  const x = (V2.CAB.msgs[cid] || {})[id], me = V2.cabMoi(); if (!x || !me) return; const moi = x.a === me.k, chef = V2.estChef && V2.estChef(), q = `'${V2.esc(cid)}','${V2.esc(id)}'`;
  let d = document.getElementById('cab-menu'); if (d) d.remove(); d = document.createElement('div'); d.id = 'cab-menu';
  d.innerHTML = `<div class="cab-mn" role="dialog" aria-label="Message"><div class="cab-mr">${V2.CAB_REAC.map(e => `<button type="button" onclick="V2.cabReagir(${q},'${e}')" aria-label="Réagir ${e}">${e}</button>`).join('')}</div>
    <button type="button" class="cab-mi" onclick="V2.cabRepondre(${q})">↩ Répondre</button>
    ${x.txt ? `<button type="button" class="cab-mi" onclick="V2.cabCopier(${q})">⧉ Copier le texte</button>` : ''}
    ${x.sond && moi && !x.sond.fin ? `<button type="button" class="cab-mi" onclick="V2.cabSondFin(${q})">🔒 Clore le sondage</button>` : ''}
    ${!moi && cid === V2.CAB_EQ ? `<button type="button" class="cab-mi" onclick="document.getElementById('cab-menu').remove();V2.cabPrive('${V2.esc(x.a)}')">✉ Écrire en privé à ${V2.esc(String(x.n || '').split(' ')[0])}</button>` : ''}
    ${moi || chef ? `<button type="button" class="cab-mi rouge" onclick="V2.cabSuppr(${q})">🗑 ${moi ? 'Supprimer mon message' : 'Supprimer (chef)'}</button>` : ''}
    <button type="button" class="cab-mi" onclick="document.getElementById('cab-menu').remove()">Fermer</button></div>`;
  d.onclick = ev => { if (ev.target === d) d.remove(); }; document.body.appendChild(d);
};
V2.cabCopier = (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id]; try { navigator.clipboard.writeText(x.txt || ''); V2.toast && V2.toast('Texte copié'); } catch (e) {} const m = document.getElementById('cab-menu'); if (m) m.remove(); };
V2.cabSuppr = (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id], me = V2.cabMoi(); if (!x || !me) return; if (!confirm(x.a === me.k ? 'Supprimer ton message pour tout le monde ?' : 'Supprimer ce message de ' + x.n + ' pour tout le monde ?')) return; ['m', 'ph', 're', 'vo'].forEach(p => fbRef.child(V2.cabP(cid, p) + '/' + id).remove().catch(() => {})); const m = document.getElementById('cab-menu'); if (m) m.remove(); };
V2.cabRepondre = (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id]; if (!x) return; V2.CAB.rep = { id, a: x.a, n: x.n, txt: (x.txt || (x.sond ? '📊 ' + x.sond.q : x.nph ? '📷 Photo' : x.vid ? '🎬 Vidéo' : x.doc ? '📄 ' + (x.doc.nom || 'Document') : '')).slice(0, 80) }; const m = document.getElementById('cab-menu'); if (m) m.remove(); V2.cabCompo(); setTimeout(() => { const t = document.getElementById('cab-txt'); if (t) t.focus(); }, 50); };
// ----- sondages -----
V2.cabSondHtml = (cid, id, x) => {
  const sd = x.sond, e = V2.esc, me = V2.cabMoi(), vo = ((V2.CAB.vo[cid] || {})[id]) || {}, mien = me ? vo[me.k] : undefined, tot = Object.keys(vo).length, ouvert = !!(V2._cabSondVoir || {})[id];
  const par = sd.o.map((_, i) => Object.entries(vo).filter(([, v]) => Number(v) === i).map(([k]) => k));
  return `<div class="cab-sd" onclick="event.stopPropagation()"><div class="cab-sdq">📊 ${e(sd.q)}</div>${sd.o.map((o, i) => { const n = par[i].length, pc = tot ? Math.round(n * 100 / tot) : 0; return `<button type="button" class="cab-so${Number(mien) === i ? ' moi' : ''}" ${sd.fin ? 'disabled' : ''} onclick="V2.cabVoter('${e(cid)}','${e(id)}',${i})"><span class="cab-sob" style="width:${pc}%"></span><span class="cab-sot">${Number(mien) === i ? '✓ ' : ''}${e(o)}</span><b>${n}</b></button>`; }).join('')}
    <div class="cab-sdp">${tot} réponse${tot > 1 ? 's' : ''}${sd.fin ? ' · sondage clos' : ''} · <button type="button" onclick="V2._cabSondVoir=V2._cabSondVoir||{};V2._cabSondVoir['${e(id)}']=${!ouvert};V2.cabRendu()">${ouvert ? 'masquer' : 'voir qui a répondu'}</button></div>
    ${ouvert ? `<div class="cab-sdq2">${sd.o.map((o, i) => `<div><b>${e(o)}</b> ${par[i].length ? par[i].map(k => e(((V2.cabH(k) && hn(V2.cabH(k))) || k))).join(', ') : '—'}</div>`).join('')}${(() => { const sans = V2.cabMembres(cid).filter(k => vo[k] === undefined && V2.cabAppli(V2.cabH(k))); return sans.length ? `<div><b>Pas encore répondu</b> ${sans.map(k => e(hn(V2.cabH(k)))).join(', ')}</div>` : ''; })()}</div>` : ''}</div>`;
};
V2.cabVoter = (cid, id, i) => { const me = V2.cabMoi(); if (!me) return; const ref = fbRef.child(V2.cabP(cid, 'vo') + '/' + id + '/' + me.k), cur = (((V2.CAB.vo[cid] || {})[id]) || {})[me.k]; (Number(cur) === i ? ref.remove() : ref.set(i)).catch(() => {}); };
V2.cabSondFin = (cid, id) => { fbRef.child(V2.cabP(cid, 'm') + '/' + id + '/sond/fin').set(true).catch(() => {}); const m = document.getElementById('cab-menu'); if (m) m.remove(); };
V2.cabSondCreer = () => {
  const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Nouveau sondage</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    <label for="sd-q" style="font-size:12px;font-weight:800;color:#4B5B54">Question</label><input id="sd-q" class="in text-base" maxlength="120" placeholder="Ex. Qui vient dimanche ?" style="margin-bottom:8px">
    <div style="display:flex;gap:6px;margin-bottom:8px"><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabSondModele()">Modèle « Je viens »</button><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabSondAjout()">+ Une réponse</button></div>
    <div id="sd-o"></div>
    <button type="button" class="btn w-full py-3 text-base" style="margin-top:10px" onclick="V2.cabSondEnvoyer()">Envoyer le sondage</button>`;
  V2.ocrFeuille(html); V2.cabSondModele();
};
V2.cabSondModele = () => { const z = document.getElementById('sd-o'); if (!z) return; const q = document.getElementById('sd-q'); if (q && !q.value) q.value = 'Qui vient à la prochaine chasse ?'; z.innerHTML = ''; ['Je viens', 'Peut-être', 'Je ne viens pas'].forEach(v => V2.cabSondAjout(v)); };
V2.cabSondAjout = v => { const z = document.getElementById('sd-o'); if (!z || z.children.length >= 6) return; const d = document.createElement('div'); d.className = 'cab-sdl'; d.innerHTML = `<input class="in text-base" maxlength="60" placeholder="Réponse ${z.children.length + 1}" value="${V2.esc(v || '')}"><button type="button" aria-label="Retirer cette réponse" onclick="this.parentElement.remove()">✕</button>`; z.appendChild(d); };
V2.cabSondEnvoyer = () => { const q = (document.getElementById('sd-q') || {}).value || '', o = [...document.querySelectorAll('#sd-o input')].map(i => i.value.trim()).filter(Boolean).slice(0, 6); if (!q.trim()) return alert('Écris la question.'); if (o.length < 2) return alert('Il faut au moins 2 réponses.'); const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabEnvoyer({ sond: { q: q.trim().slice(0, 120), o } }); };
// ----- groupes et privés -----
V2.cabChoixChasseurs = (deja, titre, bouton, fin) => {
  const me = V2.cabMoi(), e = V2.esc, l = (s.hunters || []).filter(h => h && h.id && V2.cleFb(h.id) !== me.k && !(deja || []).includes(V2.cleFb(h.id))).sort((a, b) => hn(a).localeCompare(hn(b)));
  const ok = l.filter(V2.cabAppli), sans = l.filter(h => !V2.cabAppli(h));
  V2._cabFin = fin;
  const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">${e(titre)}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    ${bouton === 'groupe' ? '<label for="cab-gnom" style="font-size:12px;font-weight:800;color:#4B5B54">Nom du groupe</label><input id="cab-gnom" class="in text-base" maxlength="40" placeholder="Ex. Les traqueurs, Famille Jacoby…" style="margin-bottom:8px">' : ''}
    <input class="in text-sm" placeholder="Chercher un chasseur" style="margin-bottom:6px" oninput="const q=this.value.toLowerCase();document.querySelectorAll('#ocr-f [data-cn]').forEach(x=>x.style.display=x.getAttribute('data-cn').includes(q)?'':'none')">
    ${ok.length ? ok.map(h => { const k = V2.cleFb(h.id); return `<label data-cn="${e(hn(h).toLowerCase())}" class="cab-ch">${bouton === 'prive' ? '' : `<input type="checkbox" value="${e(k)}">`}<span class="cab-ca" style="width:38px;height:38px">${V2.pfAv ? V2.pfAv(h.id, 38, hn(h)) : ''}${V2.cabEnLigne(k) ? '<i class="cab-pt"></i>' : ''}</span><span style="flex:1;min-width:0"><b>${e(hn(h))}</b><small>${e(V2.cabVuTxt(k))}</small></span>${bouton === 'prive' ? `<button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="document.getElementById('ocr-f').remove();V2.cabPrive('${e(k)}')">Écrire</button>` : ''}</label>`; }).join('') : '<div style="font-size:13px;color:#4B5B54;padding:8px 0">Personne d’autre n’a encore l’appli.</div>'}
    ${sans.length ? `<div class="cab-sec">N’ont pas encore l’appli (${sans.length})</div><div style="font-size:12.5px;color:#4B5B54;line-height:1.5">${sans.map(h => e(hn(h))).join(' · ')}</div><div style="font-size:11.5px;color:#4B5B54;margin-top:4px">Ils apparaîtront ici dès leur première connexion.</div>` : ''}
    ${bouton !== 'prive' && ok.length ? `<button type="button" class="btn w-full py-3 text-base" style="margin-top:10px" onclick="V2._cabFin([...document.querySelectorAll('#ocr-f input[type=checkbox]:checked')].map(x=>x.value))">${bouton === 'groupe' ? 'Créer le groupe' : 'Ajouter'}</button>` : ''}`;
  const d = V2.ocrFeuille(html); d.firstElementChild.style.maxHeight = '88dvh'; d.firstElementChild.style.overflowY = 'auto';
};
V2.cabNouveau = () => { const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Nouvelle discussion</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
  <button type="button" class="cab-opt" onclick="V2.cabChoixChasseurs([], 'Nouveau groupe', 'groupe', V2.cabGroupeCreer)"><span class="cab-ca gr" style="width:40px;height:40px">+</span><span><b>Nouveau groupe</b><small>Plusieurs chasseurs, un nom que vous choisissez</small></span></button>
  <button type="button" class="cab-opt" onclick="V2.cabChoixChasseurs([], 'Message privé', 'prive')"><span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">✉</span><span><b>Message privé</b><small>Écrire à un seul chasseur</small></span></button>`; V2.ocrFeuille(html); };
V2.cabGroupeCreer = async ks => {
  const me = V2.cabMoi(), nom = ((document.getElementById('cab-gnom') || {}).value || '').trim().slice(0, 40); if (!nom) return alert('Donne un nom au groupe.'); if (!ks.length) return alert('Coche au moins un chasseur.');
  const cid = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), membres = { [me.k]: true }, noms = { [me.k]: me.n };
  ks.forEach(k => { membres[k] = true; const h = V2.cabH(k); if (h) noms[k] = hn(h); });
  const c = { type: 'groupe', nom, membres, noms, cree: { a: me.k, n: me.n, t: Date.now() } };
  try { await fbRef.child('cabane/c/' + cid).set(c); } catch (e) { return alert('Création impossible pour l’instant (réseau ?).'); }
  const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.CAB.conv[cid] = c; V2.cabEcouteConv(cid); V2.cabOuvrir(cid);
};
V2.cabPriveId = (a, b) => 'p_' + [a, b].sort().join('__').replace(/[^\w]/g, '_').slice(0, 80);
V2.cabPrive = k => { const me = V2.cabMoi(); if (!me || !k || k === me.k) return; const cid = V2.cabPriveId(me.k, k); if (!V2.CAB.conv[cid]) { const h = V2.cabH(k); V2.CAB._brouillon = { type: 'prive', membres: { [me.k]: true, [k]: true }, noms: { [me.k]: me.n, [k]: h ? hn(h) : '' }, cree: { a: me.k, n: me.n, t: Date.now() } }; V2.CAB._brouillonId = cid; } try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); } catch (e) {} V2.cabOuvrir(cid); };
V2.cabInfos = cid => {
  const e = V2.esc, me = V2.cabMoi(), c = cid === V2.CAB_EQ ? null : (V2.CAB.conv[cid] || V2.CAB._brouillon), chef = V2.estChef && V2.estChef(), admin = c && c.type === 'groupe' && (chef || (c.cree && c.cree.a === me.k));
  const mb = V2.cabMembres(cid).filter(k => cid !== V2.CAB_EQ || true), avec = mb.filter(k => k === me.k || V2.cabAppli(V2.cabH(k))), sans = mb.filter(k => k !== me.k && !V2.cabAppli(V2.cabH(k)));
  const ligne = k => { const h = V2.cabH(k), n = h ? hn(h) : ((c && c.noms && c.noms[k]) || k); return `<div class="cab-ch"><span class="cab-ca" style="width:38px;height:38px">${V2.pfAv ? V2.pfAv(h ? h.id : k, 38, n) : ''}${V2.cabEnLigne(k) ? '<i class="cab-pt"></i>' : ''}</span><span style="flex:1;min-width:0"><b>${e(n)}${k === me.k ? ' (toi)' : ''}${c && c.cree && c.cree.a === k ? ' · créateur' : ''}</b><small class="${V2.cabEnLigne(k) ? 'vert' : ''}">${k === me.k ? 'en ligne' : e(V2.cabVuTxt(k))}</small></span>${admin && k !== me.k ? `<button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabRetirer('${e(cid)}','${e(k)}')">Retirer</button>` : (k !== me.k && cid !== V2.CAB_EQ && c && c.type === 'groupe') || (cid === V2.CAB_EQ && k !== me.k) ? `<button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="document.getElementById('ocr-f').remove();V2.cabPrive('${e(k)}')">✉</button>` : ''}</div>`; };
  const mu = V2.cabMuet(cid);
  const html = `<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">${V2.cabAvConv(cid, 48)}<div style="flex:1;min-width:0"><b class="font-display" style="font-size:19px;color:#13251e;display:block">${e(V2.cabNom(cid))}</b><small style="color:#4B5B54;font-weight:600">${cid === V2.CAB_EQ ? 'Tous les chasseurs de l’équipe' : c && c.type === 'prive' ? 'Message privé' : mb.length + ' membres'}</small></div><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    ${admin ? `<div style="display:flex;gap:6px;margin-bottom:6px"><input id="cab-ren" class="in text-sm" maxlength="40" value="${e(c.nom || '')}" style="flex:1"><button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabRenommer('${e(cid)}')">Renommer</button></div>` : ''}
    <button type="button" class="cab-opt sw${mu ? ' on' : ''}" role="switch" aria-checked="${mu}" onclick="V2.cabMuetSet('${e(cid)}',${!mu})"><span><b>Couper les notifications</b><small>Pour cette discussion seulement</small></span><span class="cab-sw"></span></button>
    <div class="cab-sec">${cid === V2.CAB_EQ ? 'Ont l’appli' : 'Membres'} (${avec.length})</div>${avec.map(ligne).join('')}
    ${c && c.type === 'groupe' ? `<button type="button" class="btn btn-soft w-full text-sm py-2.5" style="margin-top:4px" onclick="V2.cabChoixChasseurs(${e(JSON.stringify(mb))}, 'Ajouter au groupe', 'ajout', ks => V2.cabAjouter('${e(cid)}', ks))">+ Ajouter des chasseurs</button>` : ''}
    ${sans.length ? `<div class="cab-sec">N’ont pas encore l’appli (${sans.length})</div><div style="font-size:12.5px;color:#4B5B54;line-height:1.5">${sans.map(k => e(hn(V2.cabH(k)) || k)).join(' · ')}</div><div style="font-size:11.5px;color:#4B5B54;margin-top:4px">Ils verront les messages dès leur première connexion.</div>` : ''}
    ${c && c.type === 'groupe' ? `<button type="button" class="cab-mi rouge" style="width:100%;margin-top:12px" onclick="V2.cabQuitter('${e(cid)}')">Quitter le groupe</button>${admin ? `<button type="button" class="cab-mi rouge" style="width:100%;margin-top:6px" onclick="V2.cabSupprConv('${e(cid)}')">Supprimer le groupe pour tous</button>` : ''}` : ''}`;
  const d = V2.ocrFeuille(html); d.firstElementChild.style.maxHeight = '88dvh'; d.firstElementChild.style.overflowY = 'auto';
};
V2.cabRenommer = cid => { const v = ((document.getElementById('cab-ren') || {}).value || '').trim().slice(0, 40); if (!v) return; fbRef.child('cabane/c/' + cid + '/nom').set(v).then(() => { V2.toast && V2.toast('✓ Groupe renommé'); V2.cabInfos(cid); }).catch(() => alert('Impossible pour l’instant (réseau ?).')); };
V2.cabAjouter = (cid, ks) => { if (!ks.length) return; const u = {}; ks.forEach(k => { u['membres/' + k] = true; const h = V2.cabH(k); if (h) u['noms/' + k] = hn(h); }); Promise.all(Object.entries(u).map(([p, v]) => fbRef.child('cabane/c/' + cid + '/' + p).set(v))).then(() => { V2.toast && V2.toast('✓ Ajouté' + (ks.length > 1 ? 's' : '')); const f = document.getElementById('ocr-f'); if (f) f.remove(); }).catch(() => alert('Impossible pour l’instant (réseau ?).')); };
V2.cabRetirer = (cid, k) => { const h = V2.cabH(k); if (!confirm('Retirer ' + (h ? hn(h) : 'ce chasseur') + ' du groupe ?')) return; fbRef.child('cabane/c/' + cid + '/membres/' + k).remove().then(() => V2.cabInfos(cid)).catch(() => {}); };
V2.cabQuitter = cid => { const me = V2.cabMoi(); if (!confirm('Quitter ce groupe ? Tu ne verras plus ses messages.')) return; fbRef.child('cabane/c/' + cid + '/membres/' + me.k).remove().catch(() => {}); delete V2.CAB.conv[cid]; const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabRetour(); };
V2.cabSupprConv = cid => { if (!confirm('Supprimer ce groupe et tous ses messages pour tout le monde ?')) return; ['cabane/c/', 'cabane/cm/', 'cabane/cph/', 'cabane/cre/', 'cabane/vo/'].forEach(p => fbRef.child(p + cid).remove().catch(() => {})); delete V2.CAB.conv[cid]; const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabRetour(); };
// ----- composer et envoi -----
V2.cabCompo = () => { const z = document.getElementById('cab-joint'); if (!z) return; const e = V2.esc, r = V2.CAB.rep; z.innerHTML = (r ? `<div class="cab-repz"><span><b>Réponse à ${e(r.n)}</b>${e(r.txt)}</span><button type="button" onclick="V2.CAB.rep=null;V2.cabCompo()" aria-label="Annuler la réponse">✕</button></div>` : '') + (V2.CAB.envoi.length ? `<div class="cab-envph">${V2.CAB.envoi.map((d, i) => `<span><img src="${d}" alt=""><button type="button" onclick="V2.CAB.envoi.splice(${i},1);V2.cabCompo()" aria-label="Retirer la photo">✕</button></span>`).join('')}</div>` : ''); };
V2.cabPlus = () => { const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Joindre</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
  <button type="button" class="cab-opt" onclick="document.getElementById('ocr-f').remove();V2.cabPhChoisir()"><span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">📷</span><span><b>Photo, vidéo ou PDF</b><small>4 photos · vidéo de 45 s · PDF de 5 Mo</small></span></button>
  <button type="button" class="cab-opt" onclick="document.getElementById('ocr-f').remove();V2.iaRedige((document.getElementById('cab-txt')||{}).value||'','cab-txt')"><span class="cab-ca" style="width:40px;height:40px;background:#FFF3DC;color:#153b2e;font-weight:800">✨</span><span><b>Améliorer mon message</b><small>Flair IA corrige et rend plus clair ce que tu as écrit</small></span></button>
  <button type="button" class="cab-opt" onclick="V2.cabSondCreer()"><span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">📊</span><span><b>Sondage</b><small>Ex. « Qui vient dimanche ? »</small></span></button>`; V2.ocrFeuille(html); };
// ----- affichage -----
V2.cabBulle = (cid, [id, x], prec) => {
  const e = V2.esc, me = V2.cabMoi(), moi = me && x.a === me.k, suite = prec && prec[1].a === x.a && x.t - prec[1].t < 5 * 60000 && new Date(prec[1].t).toDateString() === new Date(x.t).toDateString() && !x.sond && !prec[1].sond;
  const liens = V2.cabUrls(x.txt).map(V2.cabLien).join(''), prive = (V2.CAB.conv[cid] || V2.CAB._brouillon || {}).type === 'prive';
  return `<div class="cab-l ${moi ? 'moi' : ''}${suite ? ' suite' : ''}">${moi || prive ? '' : `<span class="cab-av">${suite ? '' : (V2.pfAv ? V2.pfAv((V2.cabH(x.a) || {}).id || x.a, 34, x.n) : '')}</span>`}
    <div class="cab-b${x.sond ? ' sd' : ''}" onclick="V2.cabMenu('${e(cid)}','${e(id)}')" role="button" tabindex="0" aria-label="Message de ${e(x.n)}">${!moi && !suite && !prive ? `<b class="cab-n">${e(x.n)}</b>` : ''}
      ${x.rep ? `<div class="cab-rep"><b>${e(x.rep.n || '')}</b>${e(x.rep.txt || '')}</div>` : ''}${x.sond ? V2.cabSondHtml(cid, id, x) : ''}${V2.cabPhotos(cid, id, x)}${x.txt ? `<div class="cab-tx">${V2.cabTexte(x.txt)}</div>` : ''}${liens}
      <span class="cab-h">${new Date(x.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span></div>${V2.cabReacHtml(cid, id)}</div>`;
};
V2.CAB_GEAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
V2.cabAccueilHtml = () => {
  const e = V2.esc, me = V2.cabMoi();
  const lignes = V2.cabConvs().map(([cid, c, der]) => { const n = V2.cabNonLusDe(cid), mu = V2.cabMuet(cid), apercu = der ? ((der.a === me.k ? 'Toi : ' : (c.type === 'prive' ? '' : String(der.n || '').split(' ')[0] + ' : ')) + (der.sond ? '📊 ' + der.sond.q : der.txt || (der.au ? '🎙 Message vocal' : der.nph ? '📷 Photo' : der.vid ? '🎬 Vidéo' : der.doc ? '📄 ' + (der.doc.nom || 'Document') : ''))) : (cid === V2.CAB_EQ ? 'Le chat de toute l’équipe' : 'Pas encore de message');
    return `<button type="button" class="cab-cv${n && !mu ? ' nl' : ''}" onclick="V2.cabOuvrir('${e(cid)}')">${V2.cabAvConv(cid, 50)}<span class="cab-cvt"><span class="cab-cvl"><b>${e(V2.cabNom(cid))}</b><small>${der ? e(V2.cabQuand(der.t)) : ''}</small></span><span class="cab-cvl"><span class="cab-cva">${e(apercu)}</span>${mu ? '<i class="cab-mu" aria-label="Notifications coupées">🔕</i>' : ''}${n ? `<i class="cab-n2${mu ? ' gris' : ''}">${n > 99 ? '99+' : n}</i>` : ''}</span></span></button>`; }).join('');
  const enl = (s.hunters || []).filter(h => h && h.id && V2.cleFb(h.id) !== me.k && V2.cabEnLigne(V2.cleFb(h.id)));
  return `<div class="cab-top"><div style="flex:1;min-width:0"><b class="font-display">La Cabane</b><small>Le chat de l’équipe${V2.cabSourd() ? ' · 🔕 en sourdine' : ''}</small></div><button type="button" class="cab-reg" onclick="V2.cabNouveau()" aria-label="Nouvelle discussion"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="cab-reg" onclick="V2.cabReglages()" aria-label="Réglages du chat">${V2.CAB_GEAR}</button></div>
    ${enl.length ? `<div class="cab-enl"><span>En ligne</span>${enl.slice(0, 12).map(h => `<button type="button" onclick="V2.cabPrive('${e(V2.cleFb(h.id))}')" aria-label="Écrire à ${e(hn(h))}"><span class="cab-ca" style="width:44px;height:44px">${V2.pfAv ? V2.pfAv(h.id, 44, hn(h)) : ''}<i class="cab-pt"></i></span><small>${e(String(h.prenom || hn(h)).split(' ')[0])}</small></button>`).join('')}</div>` : ''}
    <div class="cab-liste">${lignes}</div>
    <button type="button" class="cab-fab" onclick="V2.cabNouveau()"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Nouveau groupe ou message privé</button>`;
};
V2.cabConvHtml = cid => {
  const e = V2.esc, l = Object.entries(V2.CAB.msgs[cid] || {}).filter(([, x]) => x && x.t).sort((a, b) => a[1].t - b[1].t).slice(-200), c = V2.CAB.conv[cid] || V2.CAB._brouillon || {};
  let h = '', jour = '';
  l.forEach((m, i) => { const j = new Date(m[1].t).toDateString(); if (j !== jour) { jour = j; h += `<div class="cab-jour"><span>${e(V2.cabJour(m[1].t))}</span></div>`; } h += V2.cabBulle(cid, m, i ? l[i - 1] : null); });
  const mb = V2.cabMembres(cid), enl = mb.filter(k => V2.cabEnLigne(k)).length;
  const sous = cid === V2.CAB_EQ ? (n => `${n} chasseur${n > 1 ? 's ont' : ' a'} l’appli`)(mb.filter(k => V2.cabAppli(V2.cabH(k))).length) + (enl ? ' · ' + enl + ' en ligne' : '') : c.type === 'prive' ? V2.cabVuTxt(V2.cabAutre(c)) : `${mb.length} membres${enl ? ' · ' + enl + ' en ligne' : ''}`;
  return `<div class="cab-top conv"><button type="button" class="cab-back" onclick="V2.cabRetour()" aria-label="Retour aux discussions">‹</button><button type="button" class="cab-tt2" onclick="V2.cabInfos('${e(cid)}')">${V2.cabAvConv(cid, 40)}<span style="min-width:0"><b>${e(V2.cabNom(cid))}</b><small class="${c.type === 'prive' && V2.cabEnLigne(V2.cabAutre(c)) ? 'vert' : ''}">${e(sous)}${V2.cabMuet(cid) ? ' · 🔕' : ''}</small></span></button><button type="button" class="cab-reg" onclick="V2.cabInfos('${e(cid)}')" aria-label="Infos de la discussion">i</button></div>
    <div id="cab-msgs" class="cab-msgs">${h || `<div class="cab-vide"><b>${cid === V2.CAB_EQ ? 'Bienvenue à la cabane' : 'Nouvelle discussion'}</b>${cid === V2.CAB_EQ ? 'Écris le premier message à l’équipe : une photo de la journée, une vidéo, un sondage…' : 'Écris le premier message.'}</div>`}</div>
    <div class="cab-compo"><div id="cab-joint"></div><div class="cab-row">
      <button type="button" class="cab-pj" onclick="V2.cabPlus()" aria-label="Joindre une photo ou un sondage"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
      <textarea id="cab-txt" class="cab-in" rows="1" maxlength="2000" placeholder="Écrire un message…" aria-label="Message (tu peux coller un lien TikTok ou YouTube)" oninput="this.style.height='auto';this.style.height=Math.min(120,this.scrollHeight)+'px'"></textarea>
      <button type="button" id="cab-go" class="cab-go" onclick="V2.cabEnvoyer()" aria-label="Envoyer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button></div></div>`;
};
V2.cabRendu = bas => {
  const v = document.getElementById('v-chat'); if (!v) return; V2.cabEcoute(); const me = V2.cabMoi();
  if (!me) { v.innerHTML = '<div class="p-3"><div class="sheet text-sm">Connecte-toi pour rejoindre le chat de l’équipe.</div></div>'; return; }
  const cid = V2.CAB.vue;
  if (cid !== 'accueil' && cid !== V2.CAB_EQ && !V2.CAB.conv[cid] && !(V2.CAB._brouillon && V2.CAB._brouillonId === cid)) V2.CAB.vue = 'accueil';
  if (V2.CAB.vue === 'accueil') { const sc = v.querySelector('.cab-liste'), y = sc ? sc.scrollTop : 0; v.innerHTML = `<div class="cab acc">${V2.cabAccueilHtml()}</div>`; const n = v.querySelector('.cab-liste'); if (n) n.scrollTop = y; V2.cabBadge(); return; }
  const box0 = document.getElementById('cab-msgs'), auBas = !box0 || bas || box0.scrollHeight - box0.scrollTop - box0.clientHeight < 120;
  const garde = document.getElementById('cab-txt'), val = garde ? garde.value : '', foc = garde && document.activeElement === garde;
  v.innerHTML = `<div class="cab">${V2.cabConvHtml(V2.CAB.vue)}</div>`;
  const t = document.getElementById('cab-txt'); if (t) { t.value = val; if (foc) t.focus(); }
  V2.cabCompo(); const box = document.getElementById('cab-msgs'); if (box && auBas) box.scrollTop = box.scrollHeight;
  if (typeof tab !== 'undefined' && tab === 'chat' && !document.hidden) V2.cabMarquer(V2.CAB.vue);
};
(() => { const r0 = renderAll; renderAll = function () { const x = r0.apply(this, arguments); try { if (typeof tab !== 'undefined' && tab === 'chat' && !document.querySelector('#v-chat .cab')) V2.cabRendu(true); V2.cabBadge(); } catch (e) {} return x; }; })();
document.addEventListener('visibilitychange', () => { if (!document.hidden && typeof tab !== 'undefined' && tab === 'chat' && V2.CAB.vue !== 'accueil') V2.cabMarquer(V2.CAB.vue); });
(() => { const g0 = go; go = function (t) { const r = g0.apply(this, arguments); try { if (t === 'chat') V2.cabRendu(true); V2.cabBadge(); } catch (e) {} return r; }; })();
(() => { try { const u0 = updateChefBottomNav; updateChefBottomNav = function () { const r = u0.apply(this, arguments); try { V2.cabBadge(); } catch (e) {} return r; }; } catch (e) {} })();
// ----- réglages (par téléphone) -----
V2.cabPref = () => { const d = { notif: 'tout', jusqu: 0, badge: true, phAuto: true, mu: {} }; try { return Object.assign(d, JSON.parse(localStorage.getItem('acca_cab_pref_' + ROOT_NAME) || '{}')); } catch (e) { return d; } };
V2.cabSourd = () => { const p = V2.cabPref(); return p.notif === 'non' || Number(p.jusqu) > Date.now(); };
V2.cabMuet = cid => !!(V2.cabPref().mu || {})[cid];
V2.cabMuetSet = (cid, v) => { const mu = Object.assign({}, V2.cabPref().mu || {}); if (v) mu[cid] = true; else delete mu[cid]; V2.cabPrefSet({ mu }, true); V2.cabInfos(cid); };
V2.cabPrefSet = (o, sansFeuille) => { const p = Object.assign(V2.cabPref(), o); try { localStorage.setItem('acca_cab_pref_' + ROOT_NAME, JSON.stringify(p)); } catch (e) {}
  // le serveur lit ce réglage pour ce téléphone (notifications appli fermée)
  try { const did = String(getOrCreateDeviceId()); fbRef.child('cabanePrefs/' + V2.cleFb(did)).set({ n: p.notif, j: Number(p.jusqu) || 0, mu: p.mu || {}, ev: p.ev || {}, t: Date.now() }).catch(() => {}); } catch (e) {}
  V2.cabBadge(); if (!sansFeuille) V2.cabReglages(true); if (typeof tab !== 'undefined' && tab === 'chat') V2.cabRendu(); };
V2.cabReglages = maj => {
  const p = V2.cabPref(), e = V2.esc, sourd = Number(p.jusqu) > Date.now();
  const opt = (k, t, sub) => `<button type="button" class="cab-opt${p.notif === k ? ' on' : ''}" onclick="V2.cabPrefSet({notif:'${k}'})"><span class="cab-rd"></span><span><b>${t}</b><small>${sub}</small></span></button>`;
  const inter = (k, v, t, sub) => `<button type="button" class="cab-opt sw${v ? ' on' : ''}" onclick="V2.cabPrefSet({${k}:${!v}})" role="switch" aria-checked="${v}"><span><b>${t}</b><small>${sub}</small></span><span class="cab-sw"></span></button>`;
  const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Réglages du chat</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    <div class="cab-sec">Notifications</div>
    ${opt('tout', 'Tous les messages', 'Chaque message de tes discussions')}
    ${opt('rep', 'Réponses et messages privés', 'Quand on te répond ou qu’on t’écrit en privé')}
    ${opt('non', 'Aucune', 'Le chat reste visible, sans notification')}
    <div class="cab-sec">Sourdine</div>
    ${sourd ? `<div class="cab-sourd">🔕 En sourdine jusqu’à ${e(new Date(p.jusqu).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' }))}<button type="button" class="btn btn-soft text-xs py-2 px-3" onclick="V2.cabPrefSet({jusqu:0})">Réactiver</button></div>` : `<div class="cab-durees">${[[1, '1 heure'], [8, '8 heures'], [24, '24 heures'], [24 * 7, '1 semaine']].map(([h, t]) => `<button type="button" onclick="V2.cabPrefSet({jusqu:Date.now()+${h}*3600e3})">${t}</button>`).join('')}</div>`}
    <div class="cab-sec">Affichage</div>
    ${inter('badge', p.badge !== false, 'Compteur de messages non lus', 'La pastille rouge sur l’onglet Chat et sur l’icône de l’appli')}
    ${inter('phAuto', p.phAuto !== false, 'Afficher les photos automatiquement', 'À couper pour économiser le réseau à la chasse')}
    <div class="cab-sec">Mon profil</div>
    <button type="button" class="cab-opt" onclick="document.getElementById('ocr-f').remove();go('compte')"><span>${V2.pfAv ? V2.pfAv(V2.moi() && V2.moi().id, 36) : ''}</span><span><b>Photo et surnom</b><small>Ce que l’équipe voit à côté de tes messages</small></span></button>
    <div style="font-size:11.5px;color:#4B5B54;margin-top:10px;line-height:1.4">Pour couper une seule discussion : ouvre-la, puis touche son nom. Les notifications du téléphone doivent être activées (Réglages › Notifications). Ces réglages ne concernent que ce téléphone.</div>`;
  if (maj && !document.getElementById('ocr-f')) return; const d = V2.ocrFeuille(html); const box = d.firstElementChild; box.style.maxHeight = '88dvh'; box.style.overflowY = 'auto';
};
// ----- ménage et droits -----
V2.cabMenage = () => { try { if (!V2.estChef || !V2.estChef()) return; const lim = Date.now() - 365 * 864e5; Object.entries(V2.CAB.msgs).forEach(([cid, ms]) => Object.entries(ms || {}).forEach(([id, x]) => { if (x && Number(x.t) < lim) ['m', 'ph', 're', 'vo'].forEach(p => fbRef.child(V2.cabP(cid, p) + '/' + id).remove().catch(() => {})); })); } catch (e) {} };
setTimeout(V2.cabMenage, 60000); setInterval(V2.cabMenage, 6 * 3600e3);
(() => { const m0 = V2.membreEffacer; if (!m0) return; V2.membreEffacer = (hid, sil) => { const r = m0(hid, sil); if (r) { const k = V2.cleFb(hid); try { Object.entries(V2.CAB.msgs).forEach(([cid, ms]) => Object.entries(ms || {}).forEach(([id, x]) => { if (x && x.a === k) ['m', 'ph', 're', 'vo'].forEach(p => fbRef.child(V2.cabP(cid, p) + '/' + id).remove().catch(() => {})); })); fbRef.child('cabane/c').once('value').then(x => Object.entries(x.val() || {}).forEach(([cid, c]) => { if (c && c.membres && c.membres[k]) { if (c.type === 'prive') ['cabane/c/', 'cabane/cm/', 'cabane/cph/', 'cabane/cre/', 'cabane/vo/'].forEach(p => fbRef.child(p + cid).remove().catch(() => {})); else fbRef.child('cabane/c/' + cid + '/membres/' + k).remove().catch(() => {}); } })).catch(() => {}); fbRef.child('cabane/enligne/' + k).remove().catch(() => {}); } catch (e) {} } return r; }; })();

// ===================== v408 : La Cabane — vocaux, mentions, épingles, « vu par », « écrit… », modifier, en attente, 100 derniers, « Je viens » relié à la battue, partage depuis d'autres applis =====================
V2.CAB.lim = V2.CAB.lim || {}; V2.CAB.pin = V2.CAB.pin || {}; V2.CAB.lu = V2.CAB.lu || {}; V2.CAB.ecrit = {}; V2.CAB.att = V2.CAB.att || {}; V2.CAB.men = {}; V2.CAB.au = {};
V2.cabP2 = (cid, q) => cid === V2.CAB_EQ ? 'cabane/' + q + '/equipe' : 'cabane/' + q + '/' + cid; // pin, lu, ecrit
V2.cabPAu = cid => cid === V2.CAB_EQ ? 'cabane/au' : 'cabane/cau/' + cid;
// ----- écoute : seulement les 100 derniers messages (les plus anciens si on remonte) -----
V2.cabEcouteConv = cid => {
  const E0 = V2.CAB.ecoute[cid]; if (E0 && E0.lim === (V2.CAB.lim[cid] || 100)) return;
  try { if (E0 && E0.q) E0.q.off(); } catch (e) {}
  const lim = V2.CAB.lim[cid] || 100, ref = fbRef.child(V2.cabP(cid, 'm')), q = ref.orderByKey ? ref.orderByKey().limitToLast(lim) : ref;
  V2.CAB.ecoute[cid] = { lim, q };
  q.on('value', x => { V2.CAB.msgs[cid] = x.val() || {}; V2.CAB.plein = V2.CAB.plein || {}; V2.CAB.plein[cid] = Object.keys(V2.CAB.msgs[cid]).length >= lim; V2.cabMaj(); V2.cabBadge(); }, () => { V2.CAB.ecoute[cid] = null; });
  if (!E0) {
    fbRef.child(V2.cabP(cid, 're')).on('value', x => { V2.CAB.re[cid] = x.val() || {}; V2.cabMaj(); }, () => {});
    fbRef.child(V2.cabP(cid, 'vo')).on('value', x => { V2.CAB.vo[cid] = x.val() || {}; V2.cabMaj(); }, () => {});
    fbRef.child(V2.cabP2(cid, 'pin')).on('value', x => { V2.CAB.pin[cid] = x.val() || null; V2.cabMaj(); }, () => {});
    fbRef.child(V2.cabP2(cid, 'lu')).on('value', x => { V2.CAB.lu[cid] = x.val() || {}; V2.cabMaj(); }, () => {});
  }
};
V2.cabPlusAnciens = cid => { V2.CAB.lim[cid] = (V2.CAB.lim[cid] || 100) + 100; V2.cabEcouteConv(cid); };
// ----- « en train d'écrire » : seulement pour la discussion ouverte -----
V2.cabEcritOn = cid => { try { if (V2._cabEcrRef) V2._cabEcrRef.off(); } catch (e) {} V2.CAB.ecrit = {}; if (!cid || cid === 'accueil') { V2._cabEcrRef = null; return; } V2._cabEcrRef = fbRef.child(V2.cabP2(cid, 'ecrit')); V2._cabEcrRef.on('value', x => { V2.CAB.ecrit = x.val() || {}; V2.cabEcritMaj(); }, () => {}); };
V2.cabEcritMaj = () => { const z = document.getElementById('cab-ecr'); if (!z) return; const me = V2.cabMoi(), now = Date.now(); const l = Object.entries(V2.CAB.ecrit || {}).filter(([k, t]) => k !== (me && me.k) && now - Number(t) < 7000).map(([k]) => { const h = V2.cabH(k); return h ? String(h.prenom || hn(h)).split(' ')[0] : ''; }).filter(Boolean); z.textContent = l.length ? (l.length > 2 ? l.length + ' personnes écrivent…' : l.join(' et ') + (l.length > 1 ? ' écrivent…' : ' écrit…')) : ''; z.classList.toggle('on', !!l.length); };
setInterval(() => { if (typeof tab !== 'undefined' && tab === 'chat') V2.cabEcritMaj(); }, 2000);
V2.cabTape = () => { const me = V2.cabMoi(), cid = V2.CAB.vue; if (!me || !cid || cid === 'accueil') return; const now = Date.now(); if (now - (V2._cabTapeT || 0) < 2500) return; V2._cabTapeT = now; fbRef.child(V2.cabP2(cid, 'ecrit') + '/' + me.k).set(now).catch(() => {}); };
V2.cabTapeFin = () => { const me = V2.cabMoi(), cid = V2.CAB.vue; V2._cabTapeT = 0; if (me && cid && cid !== 'accueil') fbRef.child(V2.cabP2(cid, 'ecrit') + '/' + me.k).remove().catch(() => {}); };
(() => { const o0 = V2.cabOuvrir; V2.cabOuvrir = cid => { V2.CAB.men = {}; V2.cabEcritOn(cid); return o0(cid); }; const r0 = V2.cabRetour; V2.cabRetour = () => { V2.cabTapeFin(); V2.cabEcritOn(null); return r0(); }; })();
// ----- « vu » : chacun note jusqu'où il a lu chaque discussion -----
(() => { const m0 = V2.cabMarquer; V2.cabMarquer = cid => { m0(cid); try { cid = cid || V2.CAB_EQ; const me = V2.cabMoi(); if (!me || V2.CAB.vue !== cid || document.hidden) return; const l = Object.values(V2.CAB.msgs[cid] || {}).filter(Boolean); if (!l.length) return; const t = Math.max(...l.map(x => Number(x.t) || 0)), cur = Number(((V2.CAB.lu[cid] || {})[me.k]) || 0); if (t > cur) { V2.CAB.lu[cid] = Object.assign({}, V2.CAB.lu[cid], { [me.k]: t }); fbRef.child(V2.cabP2(cid, 'lu') + '/' + me.k).set(t).catch(() => {}); } } catch (e) {} }; })();
V2.cabVuPar = (cid, x) => { const me = V2.cabMoi(), lu = V2.CAB.lu[cid] || {}; return Object.entries(lu).filter(([k, t]) => k !== x.a && k !== (me && me.k) && Number(t) >= Number(x.t)).map(([k]) => k); };
// ----- envoi : le message s'affiche tout de suite, avec une horloge tant qu'il n'est pas parti -----
V2.cabEnvoyer = async (extra) => {
  const me = V2.cabMoi(), cid = V2.CAB.vue, t = document.getElementById('cab-txt'); if (!me || !cid || cid === 'accueil') return;
  const txt = extra && !extra.txt ? '' : (extra && extra.txt) || ((t && t.value) || '').trim().slice(0, 2000), ph = extra ? [] : V2.CAB.envoi.slice(0, 4);
  if (!txt && !ph.length && !extra) return; const id = 'm' + Date.now() + Math.random().toString(36).slice(2, 6);
  const msg = { a: me.k, n: me.n, t: Date.now(), txt }; if (ph.length) msg.nph = ph.length; if (V2.CAB.rep && !extra) msg.rep = V2.CAB.rep;
  if (extra && extra.sond) msg.sond = extra.sond; if (extra && extra.au) msg.au = extra.au;
  const men = {}; Object.entries(V2.CAB.men || {}).forEach(([k, n]) => { if (txt.indexOf('@' + n) >= 0) men[k] = true; }); if (Object.keys(men).length) msg.men = men;
  const ecrits = [];
  if (cid !== V2.CAB_EQ && !V2.CAB.conv[cid] && V2.CAB._brouillon && V2.CAB._brouillonId === cid) { const c = V2.CAB._brouillon; V2.CAB.conv[cid] = c; V2.CAB._brouillon = null; ecrits.push(fbRef.child('cabane/c/' + cid).set(c)); V2.cabEcouteConv(cid); }
  if (ph.length) ecrits.push(fbRef.child(V2.cabP(cid, 'ph') + '/' + id).set(ph));
  if (extra && extra.audio) ecrits.push(fbRef.child(V2.cabPAu(cid) + '/' + id).set(extra.audio));
  ecrits.push(fbRef.child(V2.cabP(cid, 'm') + '/' + id).set(msg));
  V2.CAB.att[id] = 1; V2.CAB.ph[id] = ph; if (extra && extra.audio) V2.CAB.au[id] = extra.audio;
  if (t && !extra) { t.value = ''; t.style.height = ''; } if (!extra) { V2.CAB.envoi = []; V2.CAB.rep = null; V2.CAB.men = {}; }
  V2.CAB.msgs[cid] = V2.CAB.msgs[cid] || {}; V2.CAB.msgs[cid][id] = msg; V2.cabTapeFin(); V2.cabMarquer(cid); V2.cabRendu(true);
  Promise.all(ecrits).then(() => {
    delete V2.CAB.att[id]; V2.cabMaj();
    try { const m = V2.mes && V2.mes(); if (m && m.s && V2.WORKER_URL) fetch(V2.WORKER_URL + '/cabane', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ root: ROOT_NAME, s: m.s, id, c: cid }) }).catch(() => {}); } catch (e) {}
  }).catch(() => { V2.CAB.att[id] = 'err'; V2.cabMaj(); });
};
// ----- modifier un message -----
V2.cabModifier = (cid, id) => { const x = (V2.CAB.msgs[cid] || {})[id]; const m = document.getElementById('cab-menu'); if (m) m.remove(); if (!x) return; const e = V2.esc;
  V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Modifier le message</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div><textarea id="cab-mod" class="in text-base" rows="4" maxlength="2000">${e(x.txt || '')}</textarea><button type="button" class="btn w-full py-3 text-base" style="margin-top:10px" onclick="V2.cabModifierOk('${e(cid)}','${e(id)}')">Enregistrer</button>`);
  setTimeout(() => { const t = document.getElementById('cab-mod'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 80); };
V2.cabModifierOk = (cid, id) => { const v = ((document.getElementById('cab-mod') || {}).value || '').trim().slice(0, 2000); if (!v) return alert('Le message ne peut pas être vide. Pour l’enlever, utilise « Supprimer ».'); const p = V2.cabP(cid, 'm') + '/' + id; Promise.all([fbRef.child(p + '/txt').set(v), fbRef.child(p + '/mod').set(Date.now())]).catch(() => {}); const x = (V2.CAB.msgs[cid] || {})[id]; if (x) { x.txt = v; x.mod = Date.now(); } const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabRendu(); };
// ----- épingler -----
V2.cabPeutEpingler = cid => { const c = V2.CAB.conv[cid]; return cid === V2.CAB_EQ ? !!(V2.estChef && V2.estChef()) : !!c; };
V2.cabEpingler = (cid, id) => { const me = V2.cabMoi(), x = (V2.CAB.msgs[cid] || {})[id]; const m = document.getElementById('cab-menu'); if (m) m.remove(); if (!x || !me) return; fbRef.child(V2.cabP2(cid, 'pin')).set({ id, n: x.n, txt: (x.txt || (x.sond ? '📊 ' + x.sond.q : x.nph ? '📷 Photo' : x.au ? '🎙 Message vocal' : '')).slice(0, 120), par: me.n, t: Date.now() }).then(() => V2.toast && V2.toast('📌 Message épinglé')).catch(() => {}); };
V2.cabDesepingler = cid => { fbRef.child(V2.cabP2(cid, 'pin')).remove().catch(() => {}); const m = document.getElementById('cab-menu'); if (m) m.remove(); };
// ----- mentions avec @ -----
V2.cabMenSugg = () => {
  const t = document.getElementById('cab-txt'), z = document.getElementById('cab-men'); if (!t || !z) return; const av = t.value.slice(0, t.selectionStart || t.value.length), m = av.match(/(?:^|\s)@([^\s@]{0,20})$/);
  if (!m) { z.innerHTML = ''; z.classList.remove('on'); return; } const q = V2.vxNorm ? V2.vxNorm(m[1]) : m[1].toLowerCase(), me = V2.cabMoi(), e = V2.esc;
  const l = V2.cabMembres(V2.CAB.vue).filter(k => k !== me.k).map(k => V2.cabH(k)).filter(h => h && V2.cabAppli(h)).filter(h => (V2.vxNorm ? V2.vxNorm(hn(h)) : hn(h).toLowerCase()).split(/\s+/).some(w => w.startsWith(q))).slice(0, 6);
  if (!l.length) { z.innerHTML = ''; z.classList.remove('on'); return; }
  z.innerHTML = l.map(h => `<button type="button" onmousedown="event.preventDefault()" onclick="V2.cabMenChoisir('${e(V2.cleFb(h.id))}')">${V2.pfAv ? V2.pfAv(h.id, 28, hn(h)) : ''}<b>${e(hn(h))}</b></button>`).join(''); z.classList.add('on');
};
V2.cabMenChoisir = k => { const t = document.getElementById('cab-txt'), h = V2.cabH(k); if (!t || !h) return; const n = String(h.prenom || '').trim() ? (h.prenom + ' ' + (h.nom || '')).trim() : hn(h); const pos = t.selectionStart || t.value.length, av = t.value.slice(0, pos).replace(/@([^\s@]{0,20})$/, '@' + n + ' '); t.value = av + t.value.slice(pos); V2.CAB.men[k] = n; t.focus(); t.setSelectionRange(av.length, av.length); V2.cabMenSugg(); };
// ----- messages vocaux -----
V2.cabVocal = async () => {
  if (!navigator.mediaDevices || !window.MediaRecorder) return alert('Ce téléphone ne permet pas d’enregistrer un message vocal dans l’appli.');
  let flux; try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { return alert('Le micro n’est pas autorisé pour l’appli. Autorise-le dans les réglages du téléphone.'); }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(x => { try { return MediaRecorder.isTypeSupported(x); } catch (e) { return false; } }) || '';
  const rec = new MediaRecorder(flux, Object.assign({ audioBitsPerSecond: 24000 }, type ? { mimeType: type } : {})), morceaux = [], t0 = Date.now(); let annule = false;
  rec.ondataavailable = ev => { if (ev.data && ev.data.size) morceaux.push(ev.data); };
  rec.onstop = async () => { flux.getTracks().forEach(x => x.stop()); clearInterval(V2._vocT); const bar = document.getElementById('cab-voc'); if (bar) bar.remove(); if (annule) return; const dur = Math.round((Date.now() - t0) / 1000); if (dur < 1) return; const blob = new Blob(morceaux, { type: rec.mimeType || type || 'audio/webm' }); if (blob.size > 400000) return alert('Message trop long : 1 min 30 au maximum.'); const d = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); }); V2.cabEnvoyer({ au: { d: dur, ty: (blob.type || '').split(';')[0] }, audio: d }); };
  rec.start(1000); V2._vocRec = rec;
  const z = document.querySelector('.cab-compo'); if (!z) return; const b = document.createElement('div'); b.id = 'cab-voc'; b.className = 'cab-voc';
  b.innerHTML = `<button type="button" class="cab-voc-x" aria-label="Annuler l’enregistrement">✕</button><span class="cab-voc-r"></span><b id="cab-voc-t">0:00</b><span style="flex:1">Enregistrement…</span><button type="button" class="cab-voc-ok">Envoyer ➤</button>`;
  b.querySelector('.cab-voc-x').onclick = () => { annule = true; try { rec.stop(); } catch (e) {} };
  b.querySelector('.cab-voc-ok').onclick = () => { try { rec.stop(); } catch (e) {} };
  z.appendChild(b); V2._vocT = setInterval(() => { const s2 = Math.round((Date.now() - t0) / 1000), el = document.getElementById('cab-voc-t'); if (el) el.textContent = Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0'); if (s2 >= 90) { try { rec.stop(); } catch (e) {} } }, 500);
};
 // v416 : seul le rond ▶ lit le vocal ; un appui long sur le reste ouvre le menu
// ----- « Je viens » relié à la battue -----
V2.cabProchaineBattue = () => { const auj = new Date().toLocaleDateString('sv-SE'); const l = Object.keys(s.battues || {}).filter(d => d >= auj).sort(); if (l.length) return l[0]; const n = new Date(); n.setDate(n.getDate() + ((7 - n.getDay()) % 7 || 7)); return n.toLocaleDateString('sv-SE'); };
(() => { const c0 = V2.cabSondCreer; V2.cabSondCreer = () => { c0(); try { const z = document.getElementById('sd-o'); if (!z) return; z.insertAdjacentHTML('afterend', `<label class="cab-opt sw" id="sd-lie-l" style="margin-top:8px"><span style="flex:1"><b>Relier à la battue</b><small>« Je viens » marque présent, « Je ne viens pas » marque absent</small><input id="sd-date" type="date" class="in text-sm" style="margin-top:6px;max-width:190px" value="${V2.cabProchaineBattue()}" onclick="event.stopPropagation()"></span><input id="sd-lie" type="checkbox" checked style="width:24px;height:24px;accent-color:#153b2e"></label>`); } catch (e) {} }; })();
(() => { const e0 = V2.cabSondEnvoyer; V2.cabSondEnvoyer = () => { const lie = document.getElementById('sd-lie'), dt = document.getElementById('sd-date'), o = [...document.querySelectorAll('#sd-o input')].map(i => i.value.trim()).filter(Boolean); V2._sdLie = lie && lie.checked && dt && /^\d{4}-\d{2}-\d{2}$/.test(dt.value) && o[0] === 'Je viens' ? dt.value : ''; return e0(); }; })();
(() => { const e1 = V2.cabEnvoyer; V2.cabEnvoyer = extra => { if (extra && extra.sond && V2._sdLie) { extra.sond.date = V2._sdLie; V2._sdLie = ''; } return e1(extra); }; })();
(() => { const v0 = V2.cabVoter; V2.cabVoter = (cid, id, i) => { v0(cid, id, i); try { const x = (V2.CAB.msgs[cid] || {})[id]; if (!x || !x.sond || !x.sond.date || typeof declarePresenceFromHunterApp !== 'function') return; const cur = (((V2.CAB.vo[cid] || {})[id]) || {})[V2.cabMoi().k]; if (Number(cur) === i) return; const v = i === 0 ? true : i === x.sond.o.length - 1 && /ne viens pas/i.test(x.sond.o[i]) ? false : null; if (v === null) return; const d0 = D; D = x.sond.date; try { declarePresenceFromHunterApp(v); } finally { D = d0; } try { renderAll(); } catch (e) {} V2.toast && V2.toast(v ? '✓ Marqué présent pour la battue du ' + new Date(x.sond.date + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Marqué absent pour cette battue'); } catch (e) {} }; })();
// ----- partage depuis TikTok, YouTube… (Android) : le lien arrive dans le chat -----
V2.cabPartage = txt => { const e = V2.esc, l = V2.cabConvs(); V2._cabPartTxt = txt;
  V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">Envoyer dans le chat</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div><div class="cab-partx">${e(txt)}</div><div class="cab-sec">À qui ?</div>${l.map(([cid]) => `<button type="button" class="cab-cv" onclick="document.getElementById('ocr-f').remove();V2.cabOuvrir('${e(cid)}');setTimeout(()=>{const t=document.getElementById('cab-txt');if(t){t.value=V2._cabPartTxt;t.focus()}},150)">${V2.cabAvConv(cid, 42)}<span class="cab-cvt"><span class="cab-cvl"><b>${e(V2.cabNom(cid))}</b></span></span></button>`).join('')}`); };
(() => { try { const u = new URL(location.href); if (u.searchParams.get('partage')) { const txt = [u.searchParams.get('titre'), u.searchParams.get('texte'), u.searchParams.get('lien')].filter(Boolean).join(' ').trim(); ['partage', 'titre', 'texte', 'lien'].forEach(k => u.searchParams.delete(k)); history.replaceState(null, '', u.toString()); if (txt) { let n = 0; const go2 = () => { n++; if (!V2.moi()) return n < 40 && setTimeout(go2, 500); try { go('chat'); } catch (e) {} V2.cabPartage(txt); }; setTimeout(go2, 900); } } } catch (e) {} })();
// ----- affichage : bulles et écran de discussion enrichis -----
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => {
  let h = b0(cid, m, prec); const [id, x] = m, e = V2.esc, me = V2.cabMoi(), moi = me && x.a === me.k;
  if (x.au) h = h.replace(`<span class="cab-h">`, V2.cabAuHtml(cid, id, x) + `<span class="cab-h">`);
  if (x.men && x.txt) Object.keys(x.men).forEach(k => { const hh = V2.cabH(k); if (!hh) return; [((hh.prenom || '') + ' ' + (hh.nom || '')).trim(), hn(hh)].forEach(n => { if (n) h = h.split('@' + e(n)).join(`<b class="cab-at${me && k === me.k ? ' moi' : ''}">@${e(n)}</b>`); }); });
  const etat = V2.CAB.att[id] === 'err' ? ' <span class="cab-err">non envoyé</span>' : V2.CAB.att[id] ? ' <span class="cab-attente" aria-label="En attente de réseau">🕓</span>' : '';
  h = h.replace(/(<span class="cab-h">)([^<]*)(<\/span>)/, (a, p1, p2, p3) => p1 + (x.mod ? 'modifié · ' : '') + p2 + etat + p3);
  if (moi && !V2.CAB.att[id]) { const l = Object.values(V2.CAB.msgs[cid] || {}).filter(y => y && y.a === me.k).sort((a, b) => b.t - a.t)[0]; if (l && l.t === x.t) { const vus = V2.cabVuPar(cid, x), c = V2.CAB.conv[cid] || {}; if (vus.length) h += `<div class="cab-vu">${c.type === 'prive' ? 'Vu' : 'Vu par ' + (vus.length > 3 ? vus.length + ' personnes' : vus.map(k => e(String(((V2.cabH(k) || {}).prenom) || '').split(' ')[0] || '?')).join(', '))}</div>`; } }
  return h; }; })();
(() => { const c0 = V2.cabConvHtml; V2.cabConvHtml = cid => {
  let h = c0(cid); const e = V2.esc, p = V2.CAB.pin[cid];
  if (p && p.id) h = h.replace('<div id="cab-msgs"', `<button type="button" class="cab-pin" onclick="V2.cabAllerMsg('${e(cid)}','${e(p.id)}')"><span>📌</span><span style="flex:1;min-width:0"><b>Épinglé${p.par ? ' par ' + e(String(p.par).split(' ')[0]) : ''}</b><small>${e(p.n ? String(p.n).split(' ')[0] + ' : ' : '')}${e(p.txt || '')}</small></span></button><div id="cab-msgs"`);
  if (V2.CAB.plein && V2.CAB.plein[cid]) h = h.replace(/(<div id="cab-msgs" class="cab-msgs">)/, `$1<button type="button" class="cab-anc" onclick="V2.cabPlusAnciens('${e(cid)}')">Voir les messages plus anciens</button>`);
  h = h.replace('<div class="cab-compo"><div id="cab-joint"></div>', '<div class="cab-compo"><div id="cab-ecr" class="cab-ecr"></div><div id="cab-men" class="cab-men"></div><div id="cab-joint"></div>');
  h = h.replace(`oninput="this.style.height='auto';this.style.height=Math.min(120,this.scrollHeight)+'px'"`, `oninput="this.style.height='auto';this.style.height=Math.min(120,this.scrollHeight)+'px';V2.cabTape();V2.cabMenSugg()" onblur="setTimeout(()=>{const z=document.getElementById('cab-men');if(z){z.innerHTML='';z.classList.remove('on')}},200)"`);
  h = h.replace('<button type="button" id="cab-go"', `<button type="button" class="cab-pj cab-mic" onclick="V2.cabVocal()" aria-label="Enregistrer un message vocal"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="22"/></svg></button><button type="button" id="cab-go"`);
  if (!navigator.onLine) h = h.replace('<div id="cab-msgs"', '<div class="cab-horsl">Pas de réseau : tes messages partiront dès que le téléphone captera.</div><div id="cab-msgs"');
  return h; }; })();
(() => { const r0 = V2.cabRendu; V2.cabRendu = bas => { r0(bas); try { V2.cabEcritMaj(); } catch (e) {} }; })();
window.addEventListener('online', () => { if (typeof tab !== 'undefined' && tab === 'chat') V2.cabRendu(); }); window.addEventListener('offline', () => { if (typeof tab !== 'undefined' && tab === 'chat') V2.cabRendu(); });
// ----- menu d'un message : modifier, épingler, vu par -----
(() => { const m0 = V2.cabMenu; V2.cabMenu = (cid, id) => {
  m0(cid, id); try { const d = document.getElementById('cab-menu'); if (!d) return; const x = (V2.CAB.msgs[cid] || {})[id], me = V2.cabMoi(), e = V2.esc, q = `'${e(cid)}','${e(id)}'`, rep = d.querySelector('.cab-mi'); if (!x || !rep) return; let add = '';
    if (x.a === me.k && x.txt && !x.sond) add += `<button type="button" class="cab-mi" onclick="V2.cabModifier(${q})">✎ Modifier</button>`;
    if (V2.cabPeutEpingler(cid)) add += (V2.CAB.pin[cid] && V2.CAB.pin[cid].id === id) ? `<button type="button" class="cab-mi" onclick="V2.cabDesepingler('${e(cid)}')">📌 Désépingler</button>` : `<button type="button" class="cab-mi" onclick="V2.cabEpingler(${q})">📌 Épingler en haut</button>`;
    if (x.a === me.k) { const vus = V2.cabVuPar(cid, x); add += `<div class="cab-vup"><b>Vu par ${vus.length}</b> ${vus.length ? vus.map(k => e(hn(V2.cabH(k)) || k)).join(', ') : '— personne pour l’instant'}</div>`; }
    rep.insertAdjacentHTML('afterend', add);
  } catch (e) {} }; })();
// les vocaux partent avec le message supprimé, le groupe supprimé ou le ménage
(() => { const s0 = V2.cabSuppr; V2.cabSuppr = (cid, id) => { const avant = !!(V2.CAB.msgs[cid] || {})[id]; s0(cid, id); if (avant && !document.getElementById('cab-menu')) fbRef.child(V2.cabPAu(cid) + '/' + id).remove().catch(() => {}); }; const g0 = V2.cabSupprConv; V2.cabSupprConv = cid => { g0(cid); if (!V2.CAB.conv[cid]) ['cabane/cau/', 'cabane/pin/', 'cabane/lu/', 'cabane/ecrit/'].forEach(p => fbRef.child(p + cid).remove().catch(() => {})); }; })();

// v405 : bouton « Zones & postes » posé sur la carte (chef), puisque l'onglet du bas laisse la place au Chat
setInterval(() => { try { const mp = document.getElementById('map'); if (!mp) return; const host = mp.parentElement; let b = document.getElementById('zp-fab'); const chef = isChiefAuthenticated();
  if (!chef) { if (b) b.remove(); return; } if (b || !host) return;
  b = document.createElement('button'); b.id = 'zp-fab'; b.type = 'button'; b.className = 'zp-fab';
  b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.4 8.6 4.8L12 13 3.4 8.2z"/><path d="m3.4 12.2 8.6 4.8 8.6-4.8"/><path d="m3.4 16.2 8.6 4.8 8.6-4.8"/></svg><span>Zones &amp; postes</span>';
  b.onclick = () => { try { ChiefConsole.setTab('zones'); } catch (e) {} }; host.appendChild(b); } catch (e) {} }, 1500);

// v407 : toucher une notification du chat ouvre la bonne discussion
V2.cabAller = cid => { cid = String(cid || 'equipe').replace(/[^\w]/g, '') || 'equipe'; let n = 0; const essai = () => { n++; if (!V2.moi()) return n < 40 && setTimeout(essai, 500); try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); } catch (e) {} if (cid === V2.CAB_EQ || V2.CAB.conv[cid]) V2.cabOuvrir(cid); else if (n < 20) setTimeout(essai, 500); }; essai(); };
try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.type === 'chat') V2.cabAller(ev.data.cid); }); } catch (e) {}
(() => { try { const u = new URL(location.href), c = u.searchParams.get('chat'); if (c) { u.searchParams.delete('chat'); history.replaceState(null, '', u.toString()); setTimeout(() => V2.cabAller(c), 800); } } catch (e) {} })();

// v407 : historique des photos, liens et sondages (par discussion, ou de toutes mes discussions)
V2.cabMedias = (cid, onglet) => {
  const e = V2.esc, tous = cid === '*', convs = tous ? V2.cabConvs().map(x => x[0]) : [cid], og = onglet || 'photos';
  const items = []; convs.forEach(c => Object.entries(V2.CAB.msgs[c] || {}).forEach(([id, x]) => { if (x && x.t) items.push({ c, id, x }); })); items.sort((a, b) => b.x.t - a.x.t);
  const photos = items.filter(i => i.x.nph), liens = items.filter(i => V2.cabUrls(i.x.txt).length), sonds = items.filter(i => i.x.sond);
  const qui = i => e(String(i.x.n || '').split(' ')[0]) + ' · ' + e(V2.cabQuand(i.x.t)) + (tous ? ' · ' + e(V2.cabNom(i.c)) : '');
  let corps = '';
  if (og === 'photos') { photos.slice(0, 60).forEach(i => V2.cabChargerPh(i.c, i.id)); corps = photos.length ? `<div class="cab-mg">${photos.slice(0, 60).map(i => { const l = V2.CAB.ph[i.id]; return (l || Array.from({ length: i.x.nph }, () => '')).map((d, k) => `<button type="button" class="cab-mgi" onclick="V2.cabMediaVoir('${e(i.c)}','${e(i.id)}',${k})">${d ? `<img src="${d}" alt="" loading="lazy">` : '<span class="cab-ph att"></span>'}</button>`).join(''); }).join('')}</div>` : '<div class="cab-mv">Aucune photo pour l’instant.</div>'; }
  if (og === 'liens') corps = liens.length ? liens.slice(0, 100).map(i => V2.cabUrls(i.x.txt).map(u => { let d = u; try { d = new URL(u).hostname.replace(/^www\.|^m\./, ''); } catch (x) {} const v = /tiktok/.test(d) ? 'Vidéo TikTok' : /youtu/.test(d) ? 'Vidéo YouTube' : /instagram/.test(d) ? 'Instagram' : /facebook|fb\.watch/.test(d) ? 'Facebook' : d; return `<a class="cab-ml" href="${e(u)}" target="_blank" rel="noopener noreferrer"><span class="cab-li">↗</span><span><b>${e(v)}</b><small>${qui(i)}</small></span></a>`; }).join('')).join('') : '<div class="cab-mv">Aucun lien pour l’instant.</div>';
  if (og === 'sondages') corps = sonds.length ? sonds.slice(0, 60).map(i => { const vo = (V2.CAB.vo[i.c] || {})[i.id] || {}; return `<button type="button" class="cab-ml" onclick="document.getElementById('ocr-f').remove();V2.cabAllerMsg('${e(i.c)}','${e(i.id)}')"><span class="cab-li">📊</span><span><b>${e(i.x.sond.q)}</b><small>${Object.keys(vo).length} réponse${Object.keys(vo).length > 1 ? 's' : ''}${i.x.sond.fin ? ' · clos' : ''} · ${qui(i)}</small></span></button>`; }).join('') : '<div class="cab-mv">Aucun sondage pour l’instant.</div>';
  const tabs = [['photos', 'Photos', photos.reduce((n, i) => n + (i.x.nph || 0), 0)], ['liens', 'Liens', liens.length], ['sondages', 'Sondages', sonds.length]];
  const html = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b class="font-display" style="flex:1;font-size:19px;color:#13251e">${tous ? 'Tous les médias' : 'Médias · ' + e(V2.cabNom(cid))}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
    <div class="cab-mt">${tabs.map(([k, t, n]) => `<button type="button" class="${og === k ? 'on' : ''}" onclick="V2.cabMedias('${e(cid)}','${k}')">${t} <small>${n}</small></button>`).join('')}</div>${corps}`;
  const d = V2.ocrFeuille(html); d.firstElementChild.style.maxHeight = '88dvh'; d.firstElementChild.style.overflowY = 'auto'; V2._cabMedOuvert = [cid, og];
};
V2.cabMediaVoir = (c, id, k) => { const l = V2.CAB.ph[id] || []; if (!l[k]) return; const d = document.createElement('div'); d.className = 'cab-plein'; d.innerHTML = `<img src="${l[k]}" alt="Photo"><button type="button" aria-label="Fermer">✕</button><button type="button" class="cab-pva">Voir dans la discussion</button>`; d.onclick = ev => { d.remove(); if (ev.target.classList.contains('cab-pva')) { const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.cabAllerMsg(c, id); } }; document.body.appendChild(d); };
V2.cabAllerMsg = (c, id) => { try { if (typeof tab === 'undefined' || tab !== 'chat') go('chat'); } catch (e) {} V2.cabOuvrir(c); setTimeout(() => { const b = [...document.querySelectorAll('#cab-msgs .cab-b')].find(x => (x.getAttribute('onclick') || '').indexOf("'" + id + "'") >= 0); if (b) { b.scrollIntoView({ block: 'center' }); b.classList.add('cab-flash'); setTimeout(() => b.classList.remove('cab-flash'), 1600); } }, 200); };
// les photos arrivent après l'ouverture de la feuille : on la met à jour
(() => { const m0 = V2.cabMaj; V2.cabMaj = () => { m0(); clearTimeout(V2._cabMedT); V2._cabMedT = setTimeout(() => { const f = document.getElementById('ocr-f'); if (f && V2._cabMedOuvert && f.querySelector('.cab-mt')) { const y = f.firstElementChild.scrollTop; V2.cabMedias(V2._cabMedOuvert[0], V2._cabMedOuvert[1]); const g = document.getElementById('ocr-f'); if (g) g.firstElementChild.scrollTop = y; } }, 200); }; })();
// accès : fiche d'une discussion, et réglages du chat (tous les médias)
(() => { const i0 = V2.cabInfos; V2.cabInfos = cid => { i0(cid); try { const f = document.getElementById('ocr-f'), sec = f && f.querySelector('.cab-sec'); if (sec) { const b = document.createElement('button'); b.type = 'button'; b.className = 'cab-opt'; b.innerHTML = `<span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">🖼</span><span><b>Photos, liens et sondages</b><small>Tout ce qui a été partagé ici</small></span>`; b.onclick = () => V2.cabMedias(cid); sec.parentNode.insertBefore(b, sec); } } catch (e) {} }; })();
(() => { const r0 = V2.cabReglages; V2.cabReglages = maj => { r0(maj); try { const f = document.getElementById('ocr-f'), secs = f && [...f.querySelectorAll('.cab-sec')], last = secs && secs[secs.length - 1]; if (last && !f.querySelector('.cab-tousmed')) { last.insertAdjacentHTML('beforebegin', '<div class="cab-sec">Historique</div><button type="button" class="cab-opt cab-tousmed" onclick="V2.cabMedias(\'*\')"><span class="cab-ca" style="width:40px;height:40px;background:#E9E2D0;color:#153b2e;font-weight:800">🖼</span><span><b>Tous les médias</b><small>Photos, liens et sondages de toutes tes discussions</small></span></button>'); } } catch (e) {} }; })();

// v409 : le chat s'affiche en grand ; les onglets se rangent en bas et remontent en glissant la poignée
V2.cabPlein = on => {
  document.body.classList.toggle('chat-plein', !!on); document.body.classList.remove('nav-sortie');
  let p = document.getElementById('nav-poignee');
  if (on && !p) { p = document.createElement('button'); p.type = 'button'; p.id = 'nav-poignee'; p.setAttribute('aria-label', 'Afficher les onglets'); p.innerHTML = '<i></i><span>Onglets</span>';
    let y0 = null; p.addEventListener('touchstart', ev => { y0 = ev.touches[0].clientY; }, { passive: true });
    p.addEventListener('touchmove', ev => { if (y0 != null && y0 - ev.touches[0].clientY > 18) { y0 = null; V2.cabOnglets(true); } }, { passive: true });
    p.onclick = () => V2.cabOnglets(true); document.body.appendChild(p); }
  if (!on && p) p.remove();
};
V2.cabOnglets = v => { document.body.classList.toggle('nav-sortie', !!v); clearTimeout(V2._ongT); if (v) V2._ongT = setTimeout(() => document.body.classList.remove('nav-sortie'), 6000); };
document.addEventListener('pointerdown', ev => { if (document.body.classList.contains('nav-sortie') && !ev.target.closest('#nav') && !ev.target.closest('#nav-poignee')) V2.cabOnglets(false); }, true);
(() => { let y0 = null; const nav = () => document.getElementById('nav'); document.addEventListener('touchstart', ev => { const n = nav(); y0 = n && n.contains(ev.target) && document.body.classList.contains('nav-sortie') ? ev.touches[0].clientY : null; }, { passive: true }); document.addEventListener('touchmove', ev => { if (y0 != null && ev.touches[0].clientY - y0 > 24) { y0 = null; V2.cabOnglets(false); } }, { passive: true }); })();
(() => { const g0 = go; go = function (t) { const r = g0.apply(this, arguments); try { V2.cabPlein(t === 'chat'); } catch (e) {} return r; }; })();

// v409 : message vocal en restant appuyé sur le micro (relâcher = envoyer, glisser à gauche = annuler), sur la même ligne
(() => { const c0 = V2.cabConvHtml; V2.cabConvHtml = cid => c0(cid).replace('class="cab-pj cab-mic" onclick="V2.cabVocal()"', 'class="cab-pj cab-mic" onpointerdown="V2.cabVocDown(event)" oncontextmenu="return false" style="touch-action:none"').replace('aria-label="Enregistrer un message vocal"', 'aria-label="Rester appuyé pour enregistrer un message vocal"'); })();

// v409 : liste des discussions — glisser à gauche (ou rester appuyé) pour supprimer / quitter / mettre en sourdine
V2.cabCachees = () => { try { return JSON.parse(localStorage.getItem('acca_cab_cache_' + ROOT_NAME) || '{}'); } catch (e) { return {}; } };
V2.cabCacher = cid => { const c = V2.cabCachees(); c[cid] = Date.now(); try { localStorage.setItem('acca_cab_cache_' + ROOT_NAME, JSON.stringify(c)); } catch (e) {} V2.cabMarquer(cid); V2.cabRendu(); V2.toast && V2.toast('Discussion supprimée de ta liste'); };
(() => { const c0 = V2.cabConvs; V2.cabConvs = () => { const ca = V2.cabCachees(); return c0().filter(([cid, c, der]) => !ca[cid] || ((der && der.t) || 0) > ca[cid]); }; })();
V2.cabActions = cid => { const c = V2.CAB.conv[cid] || {}, me = V2.cabMoi(), chef = V2.estChef && V2.estChef(), admin = c.type === 'groupe' && (chef || (c.cree && c.cree.a === me.k)), mu = V2.cabMuet(cid), e = V2.esc, q = `'${e(cid)}'`;
  const l = [`<button type="button" class="cab-mi" onclick="document.getElementById('ocr-f').remove();V2.cabMuetSet(${q},${!mu});document.getElementById('ocr-f')&&document.getElementById('ocr-f').remove()">${mu ? '🔔 Réactiver les notifications' : '🔕 Sourdine pour cette discussion'}</button>`];
  if (cid !== V2.CAB_EQ && c.type === 'prive') l.push(`<button type="button" class="cab-mi rouge" onclick="document.getElementById('ocr-f').remove();V2.cabCacher(${q})">🗑 Supprimer la discussion</button>`);
  if (c.type === 'groupe') l.push(`<button type="button" class="cab-mi rouge" onclick="document.getElementById('ocr-f').remove();V2.cabQuitter(${q})">🚪 Quitter le groupe</button>`);
  if (admin) l.push(`<button type="button" class="cab-mi rouge" onclick="document.getElementById('ocr-f').remove();V2.cabSupprConv(${q})">🗑 Supprimer le groupe pour tous</button>`);
  const d = V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">${V2.cabAvConv(cid, 40)}<b class="font-display" style="flex:1;font-size:18px;color:#13251e">${e(V2.cabNom(cid))}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div><div style="display:flex;flex-direction:column;gap:6px">${l.join('')}</div>`); };
// actions cachées derrière chaque ligne
(() => { const a0 = V2.cabAccueilHtml; V2.cabAccueilHtml = () => a0().replace(/<button type="button" class="cab-cv([^"]*)" onclick="V2\.cabOuvrir\('([^']+)'\)">([\s\S]*?)<\/button>/g, (m, cl, cid) => {
  const c = V2.CAB.conv[cid] || {}, mu = V2.cabMuet(cid), e = V2.esc;
  const bt = [`<button type="button" class="cab-sa gris" onclick="V2.cabMuetSet('${e(cid)}',${!mu});document.getElementById('ocr-f')&&document.getElementById('ocr-f').remove()">${mu ? '🔔<small>Réactiver</small>' : '🔕<small>Sourdine</small>'}</button>`];
  if (c.type === 'prive') bt.push(`<button type="button" class="cab-sa rouge" onclick="V2.cabCacher('${e(cid)}')">🗑<small>Supprimer</small></button>`);
  if (c.type === 'groupe') bt.push(`<button type="button" class="cab-sa rouge" onclick="V2.cabQuitter('${e(cid)}')">🚪<small>Quitter</small></button>`);
  return `<div class="cab-sww" data-cid="${e(cid)}"><div class="cab-sact n${bt.length}">${bt.join('')}</div>${m.replace('class="cab-cv', 'class="cab-cv cab-swr')}</div>`; }); })();
// gestes : glisser à gauche, rester appuyé
(() => {
  let row = null, x0 = 0, y0 = 0, dx = 0, sens = null, appui = null, ouvert = null;
  const largeur = r => (r.parentElement.querySelector('.cab-sact') || { offsetWidth: 160 }).offsetWidth || 160;
  const fermer = () => { if (ouvert) { ouvert.style.transform = ''; ouvert.classList.remove('ouv'); ouvert = null; } };
  document.addEventListener('touchstart', ev => { const r = ev.target.closest && ev.target.closest('.cab-swr'); if (!r) { if (ouvert && !ev.target.closest('.cab-sact')) fermer(); return; } if (ouvert && ouvert !== r) fermer(); row = r; x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; dx = 0; sens = null; r.style.transition = 'none';
    clearTimeout(appui); appui = setTimeout(() => { if (row && !sens) { const cid = row.parentElement.dataset.cid; row.style.transition = ''; row = null; if (navigator.vibrate) navigator.vibrate(25); V2._cabAppui = Date.now(); V2.cabActions(cid); } }, 550); }, { passive: true });
  document.addEventListener('touchmove', ev => { if (!row) return; const mx = ev.touches[0].clientX - x0, my = ev.touches[0].clientY - y0; if (!sens && (Math.abs(mx) > 8 || Math.abs(my) > 8)) { sens = Math.abs(mx) > Math.abs(my) ? 'h' : 'v'; clearTimeout(appui); } if (sens !== 'h') return; const base = row === ouvert ? -largeur(row) : 0; dx = Math.min(0, Math.max(-largeur(row) - 30, base + mx)); row.style.transform = `translateX(${dx}px)`; }, { passive: true });
  document.addEventListener('touchend', () => { clearTimeout(appui); if (!row) return; const r = row; row = null; r.style.transition = ''; if (sens !== 'h') { return; } const w = largeur(r); if (dx < -w * 0.45) { r.style.transform = `translateX(${-w}px)`; r.classList.add('ouv'); ouvert = r; V2._cabAppui = Date.now(); } else { r.style.transform = ''; r.classList.remove('ouv'); if (ouvert === r) ouvert = null; V2._cabAppui = Date.now(); } }, { passive: true });
  // un geste ne doit pas ouvrir la discussion
  document.addEventListener('click', ev => { const r = ev.target.closest && ev.target.closest('.cab-swr'); if (r && (Date.now() - (V2._cabAppui || 0) < 400 || r.classList.contains('ouv'))) { ev.stopPropagation(); ev.preventDefault(); if (r.classList.contains('ouv')) fermer(); } }, true);
  document.addEventListener('contextmenu', ev => { const r = ev.target.closest && ev.target.closest('.cab-swr'); if (r) { ev.preventDefault(); V2.cabActions(r.parentElement.dataset.cid); } });
})();

// v410 : accueil du chat sans cadre « La Cabane » : deux petites icônes rondes en haut à droite (nouveau, réglages)
(() => { const a0 = V2.cabAccueilHtml; V2.cabAccueilHtml = () => { let h = a0(); const i = h.indexOf('<div class="cab-top">'), k = h.indexOf('aria-label="Réglages du chat">'); if (i < 0 || k < 0) return h; const j = h.indexOf('</button></div>', k) + '</button></div>'.length;
  const sourd = V2.cabSourd();
  const barre = `<div class="cab-tbar"><button type="button" class="cab-ic" onclick="V2.cabNouveau()" aria-label="Nouveau groupe ou message privé"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="cab-ic" onclick="V2.cabReglages()" aria-label="Réglages du chat${sourd ? ' (en sourdine)' : ''}">${V2.CAB_GEAR}${sourd ? '<i class="cab-ic-b">🔕</i>' : ''}</button></div>`;
  return h.slice(0, i) + barre + h.slice(j); }; })();

// v411 : gestes WhatsApp sur les messages — rester appuyé = réactions et menu ; glisser vers la droite = répondre
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => b0(cid, m, prec).replace(/onclick="V2\.cabMenu\('([^']+)','([^']+)'\)"/, 'data-mc="$1" data-mi="$2"'); })();
(() => {
  let b = null, x0 = 0, y0 = 0, dx = 0, sens = null, appui = null, dernierTouch = 0;
  const ico = () => { let r = b && b.parentElement.querySelector('.cab-rpi'); if (!r && b) { r = document.createElement('span'); r.className = 'cab-rpi'; r.textContent = '↩'; b.parentElement.insertBefore(r, b); } return r; };
  document.addEventListener('touchstart', ev => { dernierTouch = Date.now(); const t = ev.target.closest && ev.target.closest('#cab-msgs .cab-b[data-mi]'); if (!t || ev.target.closest('a,button,iframe,audio')) { b = null; return; } b = t; x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; dx = 0; sens = null; b.style.transition = 'none';
    clearTimeout(appui); appui = setTimeout(() => { if (b && !sens) { const c = b.dataset.mc, i = b.dataset.mi; b.classList.add('cab-press'); setTimeout(() => { document.querySelectorAll('.cab-press').forEach(x => x.classList.remove('cab-press')); }, 250); if (navigator.vibrate) navigator.vibrate(20); b = null; V2._cabLong = Date.now(); V2.cabMenu(c, i); } }, 450); }, { passive: true });
  document.addEventListener('touchmove', ev => { if (!b) return; const mx = ev.touches[0].clientX - x0, my = ev.touches[0].clientY - y0; if (!sens && (Math.abs(mx) > 8 || Math.abs(my) > 8)) { sens = Math.abs(mx) > Math.abs(my) && mx > 0 ? 'h' : 'v'; clearTimeout(appui); } if (sens !== 'h') return; dx = Math.max(0, Math.min(90, mx)); b.style.transform = `translateX(${dx}px)`; const r = ico(); if (r) { r.style.opacity = Math.min(1, dx / 60); r.style.transform = `scale(${0.6 + Math.min(1, dx / 60) * 0.4})`; } if (dx >= 60 && !b.dataset.vib) { b.dataset.vib = '1'; if (navigator.vibrate) navigator.vibrate(15); } }, { passive: true });
  const fin = () => { clearTimeout(appui); if (!b) return; const t = b; b = null; t.style.transition = 'transform .2s ease-out'; t.style.transform = ''; delete t.dataset.vib; const r = t.parentElement.querySelector('.cab-rpi'); if (r) { r.style.opacity = 0; setTimeout(() => r.remove(), 200); } if (sens === 'h' && dx >= 60) V2.cabRepondre(t.dataset.mc, t.dataset.mi); };
  document.addEventListener('touchend', fin, { passive: true }); document.addEventListener('touchcancel', fin, { passive: true });
  // à la souris (ordinateur) : un clic ouvre le menu comme avant ; au doigt, un simple toucher ne fait rien
  document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('#cab-msgs .cab-b[data-mi]'); if (!t || ev.target.closest('a,button,iframe,audio')) return; if (Date.now() - dernierTouch < 800) return; V2.cabMenu(t.dataset.mc, t.dataset.mi); });
  document.addEventListener('contextmenu', ev => { const t = ev.target.closest && ev.target.closest('#cab-msgs .cab-b[data-mi]'); if (t) { ev.preventDefault(); if (Date.now() - (V2._cabLong || 0) > 800) V2.cabMenu(t.dataset.mc, t.dataset.mi); } });
})();

// v411 : pas de redessin du chat pendant un enregistrement vocal (sinon le bouton est remplacé) ; on redessine juste après
(() => { const r0 = V2.cabRendu; V2.cabRendu = bas => { if (V2._voc) { V2._cabRenduAp = true; return; } r0(bas); }; setInterval(() => { if (!V2._voc && V2._cabRenduAp) { V2._cabRenduAp = false; V2.cabRendu(); } }, 400); })();

// v411 : en-tête allégé — seulement notre nom, la cloche passe sur l'accueil à côté de la boussole et de la vue caméra
(() => {
  const maj = () => { const b = document.getElementById('notif-badge-count'); const n = b && !b.classList.contains('hidden') ? (b.textContent || '').trim() : '';
    document.querySelectorAll('.bs-cl-n').forEach(x => { x.textContent = n; x.hidden = !n; }); };
  const go = () => { const b = document.getElementById('notif-badge-count'); if (!b) return setTimeout(go, 500);
    new MutationObserver(maj).observe(b, { attributes: true, childList: true, characterData: true, subtree: true }); maj(); };
  go();
  // le titre : notre nom à la place du nom de la commune
  const nom = () => { const t = document.getElementById('ttl'), si = document.getElementById('sub-info'); if (!t) return;
    let me = null; try { me = getCurrentHunter(); } catch (e) {}
    const n = me ? hn(me) : ''; if (n && t.textContent !== n) t.textContent = n; if (si) si.classList.toggle('hdr-cache', !!n); };
  const go2 = () => { const t = document.getElementById('ttl'); if (!t) return setTimeout(go2, 500);
    new MutationObserver(nom).observe(t, { childList: true, characterData: true, subtree: true }); nom(); };
  go2(); setInterval(nom, 3000);
})();

// v414 : la médaille « Poste de commandement » du chef descend sur l'accueil, à côté de la boussole et de la vue caméra
(() => { const i0 = V2.bsIco; V2.bsIco = () => { const h = i0(); let chief = false; try { chief = isChiefAuthenticated(); } catch (e) {}
  if (!chief) return h;
  const ic = (V2.EMI && V2.EMI['🎖']) ? `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#235946" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${V2.EMI['🎖']}</svg>` : '🎖';
  return h.replace('<span class="bs-duo">', `<span class="bs-duo"><button type="button" class="bs-ico bs-cmd" onclick="V2.openAppel()" aria-label="Poste de commandement" title="Poste de commandement"><span class="bs-ico-f">${ic}</span></button>`); }; })();

// v416 : l'en-tête suit le doigt — il glisse au-dessus du contenu au fil du défilement, puis se cale ouvert ou rangé
(() => { const SUR = ['v-accueil', 'v-compte', 'v-reglages', 'v-chef'], FLEX = ['v-saison', 'v-action'];
  let H = 0, off = 0, top0 = 0, fin = null, dir = 0; const last = new WeakMap();
  const hdr = () => document.getElementById('main-hdr');
  const pose = (o, anim) => { const h = hdr(); if (!h) return; off = Math.max(0, Math.min(H - top0, o));
    h.style.transition = anim ? '' : 'none'; h.style.transform = off ? `translate3d(0,${-off}px,0)` : '';
    FLEX.forEach(id => { const x = document.getElementById(id); if (!x) return; x.style.transition = anim ? 'transform .32s cubic-bezier(.22,.8,.24,1)' : 'none'; x.style.transform = off && !x.classList.contains('hidden') ? `translate3d(0,${-off}px,0)` : ''; });
    const op = H - top0 > 0 ? 1 - off / (H - top0) : 1; h.querySelectorAll(':scope>div').forEach(x => { x.style.transition = anim ? '' : 'none'; x.style.opacity = op < 1 ? String(Math.max(0, op * 1.6 - 0.6)) : ''; x.style.pointerEvents = op < .5 ? 'none' : ''; });
    document.body.classList.toggle('hdr-masque', off > 0 && off >= H - top0 - 1); document.body.classList.toggle('hdr-part', off > 4); };
  V2.hdrMontre = () => { document.body.classList.remove('hdr-flou'); pose(0, true); }; V2.hdrMode = () => majMode();
  const mes = () => { const h = hdr(); if (!h) return; const v = h.offsetHeight; if (!v) return; H = v;
    const wk = innerWidth + 'x' + innerHeight; if (V2._hdrSafeK !== wk) { V2._hdrSafeK = wk; const t = document.createElement('div'); t.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden'; document.body.appendChild(t); V2._hdrSafe = t.offsetHeight; t.remove(); } top0 = V2._hdrSafe || 0;
    /* v483 : la marge du haut (encoche) n'est remesurée que si l'écran change de taille, et les valeurs ne sont réécrites que si elles changent : l'appli ne retravaille plus toute seule toutes les 2 s */
    const hh = v + 'px', hd = Math.max(0, v - top0) + 'px', ds = document.documentElement.style; if (ds.getPropertyValue('--hdr-h') !== hh) ds.setProperty('--hdr-h', hh); if (ds.getPropertyValue('--hdr-d') !== hd) ds.setProperty('--hdr-d', hd); };
  const sur = () => document.body.classList.contains('hdr-sur');
  document.addEventListener('scroll', e => { const el = e.target; if (!el || !el.classList || !(el.classList.contains('hdr-sec') || (el.parentElement && el.parentElement.classList.contains('hdr-flex'))) || !sur()) return;
    const y = el.scrollTop, y0 = last.has(el) ? last.get(el) : y; last.set(el, y); document.body.classList.toggle('hdr-flou', y > 4);
    if (y <= 0) { pose(0, false); return; }
    if (el.scrollHeight - el.clientHeight < 160) return;
    if (y + el.clientHeight >= el.scrollHeight - 2 && y < y0) return; // rebond en bas de page
    const d = y - y0; if (d) dir = d > 0 ? 1 : -1; pose(off + d, false);
    clearTimeout(fin); fin = setTimeout(() => { if (off > 0 && off < H - top0) pose(dir > 0 && y > H ? H : 0, true); }, 140); }, { capture: true, passive: true });
  const majMode = () => { const ban = document.getElementById('collective-hero-banner'); const banOn = ban && !ban.classList.contains('hidden');
    let on = false; SUR.concat(FLEX).forEach(id => { const x = document.getElementById(id); if (x && !x.classList.contains('hidden')) on = true; });
    on = (on && !banOn) || document.body.classList.contains('cdo-ouvert'); if (on !== sur()) { document.body.classList.toggle('hdr-sur', on); } if (!on && off) pose(0, true); };
  const demarre = () => { const h = hdr(), m = document.querySelector('main'); if (!h || !m) return setTimeout(demarre, 400);
    SUR.forEach(id => { const x = document.getElementById(id); if (x) x.classList.add('hdr-sec'); }); FLEX.forEach(id => { const x = document.getElementById(id); if (x) x.classList.add('hdr-flex'); });
    try { new ResizeObserver(() => mes()).observe(h); } catch (e) {} mes(); setInterval(mes, 2000);
    const mo = new MutationObserver(majMode); m.querySelectorAll(':scope>section').forEach(x => mo.observe(x, { attributes: true, attributeFilter: ['class'] }));
    const ban = document.getElementById('collective-hero-banner'); if (ban) mo.observe(ban, { attributes: true, attributeFilter: ['class'] });
    majMode(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarre); else demarre();
  const g0 = window.go; if (typeof g0 === 'function') window.go = function () { V2.hdrMontre(); return g0.apply(this, arguments); };
  document.addEventListener('visibilitychange', () => V2.hdrMontre());
})();

// v417 : messages vocaux façon WhatsApp — appui = enregistre, glisser à gauche = annuler, glisser vers le haut = verrouiller,
// onde de la voix en direct, micro gardé prêt quelques minutes (iPhone : une seule autorisation tant que l'appli reste ouverte)
(() => {
  const MAXS = 120, GARDE = 3 * 60 * 1000;
  let relache = null;
  const micLibere = () => { clearTimeout(relache); const f = V2._micFlux; V2._micFlux = null; if (f) try { f.getTracks().forEach(t => t.stop()); } catch (e) {} };
  V2.micLibere = micLibere;
  const micPrend = async () => { const f = V2._micFlux; if (f && f.getAudioTracks().some(t => t.readyState === 'live')) return f;
    const n = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); V2._micFlux = n; return n; };
  const garde = () => { clearTimeout(relache); relache = setTimeout(micLibere, GARDE); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && !V2._voc) micLibere(); });
  (() => { const p0 = V2.cabPlein; if (typeof p0 === 'function') V2.cabPlein = on => { if (!on && !V2._voc) micLibere(); return p0(on); }; })();
  const vib = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  V2.cabVocDown = async ev => {
    if (ev.cancelable) ev.preventDefault();
    if (V2._voc) { if (V2._voc.verrou) return; if (V2._voc.fin) V2._voc.fin(false); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) return alert('Ce téléphone ne permet pas d’enregistrer un message vocal dans l’appli.');
    const btn = ev.target.closest && ev.target.closest('.cab-mic'), row = btn && btn.closest('.cab-row'); if (!row) return;
    const pt = ev.touches ? ev.touches[0] : ev; const V = V2._voc = { x0: pt.clientX, y0: pt.clientY, t0: Date.now(), fini: false, annule: false, verrou: false, pics: [], rec: null };
    row.classList.add('wa-on');
    row.insertAdjacentHTML('beforeend', `<div class="wa-rec"><span class="wa-pt"></span><b class="wa-t">0:00</b><canvas class="wa-onde" width="300" height="56"></canvas><span class="wa-gl">‹ Glisser pour annuler</span>
      <button type="button" class="wa-pb" aria-label="Supprimer l’enregistrement"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></button></div>
      <div class="wa-lock"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><i>⌃</i></div>
      <button type="button" class="wa-env" aria-label="Envoyer le message vocal"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button>`);
    const zone = row.querySelector('.wa-rec'), lock = row.querySelector('.wa-lock'), cv = row.querySelector('.wa-onde'), gl = row.querySelector('.wa-gl');
    const fin = annuler => { if (V.fini) return; V.fini = true; V.annule = annuler; nettoie(); clearInterval(V.tm); cancelAnimationFrame(V.raf);
      try { V.src && V.src.disconnect(); } catch (e) {}
      if (annuler) { zone.classList.add('wa-jete'); vib([20, 40, 20]); }
      setTimeout(() => { row.classList.remove('wa-on', 'wa-verrou'); row.querySelectorAll('.wa-rec,.wa-lock,.wa-env').forEach(x => x.remove()); }, annuler ? 380 : 0);
      if (V.rec && V.rec.state !== 'inactive') try { V.rec.stop(); } catch (e) {} else V2._voc = null;
      garde(); };
    V.fin = fin;
    const mv = e2 => { if (V.fini || V.verrou) return; const p = e2.touches ? e2.touches[0] : e2; const dx = Math.min(0, p.clientX - V.x0), dy = Math.min(0, p.clientY - V.y0);
      gl.style.transform = `translateX(${Math.max(-120, dx)}px)`; gl.style.opacity = String(1 + Math.max(-120, dx) / 160);
      lock.style.transform = `translateY(${Math.max(-60, dy)}px)`; lock.classList.toggle('wa-pret', dy < -50);
      if (dx < -120) fin(true);
      else if (dy < -70) { V.verrou = true; row.classList.add('wa-verrou'); lock.style.transform = ''; vib(15); } };
    const up = () => { if (V.fini || V.verrou) return; fin(false); };
    const cancel = () => { if (V.fini || V.verrou) return; fin(!V.rec); };
    const opts = { passive: true };
    window.addEventListener('pointermove', mv, opts); window.addEventListener('touchmove', mv, opts);
    window.addEventListener('pointerup', up); window.addEventListener('touchend', up); window.addEventListener('pointercancel', cancel); window.addEventListener('touchcancel', cancel);
    const nettoie = () => { window.removeEventListener('pointermove', mv, opts); window.removeEventListener('touchmove', mv, opts); window.removeEventListener('pointerup', up); window.removeEventListener('touchend', up); window.removeEventListener('pointercancel', cancel); window.removeEventListener('touchcancel', cancel); };
    V.nettoie = nettoie;
    row.querySelector('.wa-pb').onclick = e3 => { e3.stopPropagation(); fin(true); };
    row.querySelector('.wa-env').onclick = e3 => { e3.stopPropagation(); fin(false); };
    V.tm = setInterval(() => { const s2 = Math.floor((Date.now() - V.t0) / 1000); const t = row.querySelector('.wa-t'); if (t) t.textContent = mmss(s2); if (s2 >= MAXS) fin(false); }, 250);
    let flux; try { flux = await micPrend(); } catch (e) { fin(true); V2._voc = null; return alert('Le micro n’est pas autorisé pour l’appli. Autorise-le dans les réglages du téléphone, puis reste appuyé sur le micro pour parler.'); }
    if (V.fini) { V2._voc = null; if (!V.annule && Date.now() - V.t0 < 700) V2.toast && V2.toast('Reste appuyé sur le micro pour parler'); return; }
    vib(25); V.t0 = Date.now();
    // onde en direct
    try { const AC = window.AudioContext || window.webkitAudioContext; V2._ac = V2._ac || new AC(); if (V2._ac.state === 'suspended') V2._ac.resume();
      const an = V2._ac.createAnalyser(); an.fftSize = 512; V.src = V2._ac.createMediaStreamSource(flux); V.src.connect(an); const buf = new Uint8Array(an.fftSize);
      const g = cv.getContext('2d'), barres = []; let tPic = 0;
      const dessine = () => { an.getByteTimeDomainData(buf); let m = 0; for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128)); const v = Math.min(1, m / 70);
        const now = Date.now(); if (now - tPic > 90) { tPic = now; barres.push(v); if (barres.length > 50) barres.shift(); V.pics.push(v); }
        g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#235946'; const W = 6; for (let i = 0; i < barres.length; i++) { const h = Math.max(4, barres[i] * cv.height); const x = cv.width - (barres.length - i) * W; g.beginPath(); g.roundRect ? g.roundRect(x, (cv.height - h) / 2, 3.5, h, 2) : g.rect(x, (cv.height - h) / 2, 3.5, h); g.fill(); }
        V.raf = requestAnimationFrame(dessine); };
      dessine(); } catch (e) {}
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(x => { try { return MediaRecorder.isTypeSupported(x); } catch (e) { return false; } }) || '';
    const rec = V.rec = new MediaRecorder(flux, Object.assign({ audioBitsPerSecond: 24000 }, type ? { mimeType: type } : {})), morceaux = [];
    rec.ondataavailable = e3 => { if (e3.data && e3.data.size) morceaux.push(e3.data); };
    rec.onstop = async () => { V2._voc = null; if (V.annule) return; const dur = Math.round((Date.now() - V.t0) / 1000);
      if (dur < 1) { V2.toast && V2.toast('Reste appuyé sur le micro pour parler'); return; }
      const blob = new Blob(morceaux, { type: rec.mimeType || type || 'audio/webm' }); if (blob.size > 600000) return alert('Message trop long : 2 minutes au maximum.');
      const n = 36, p = V.pics, w = Array.from({ length: n }, (_, i) => { const a = Math.floor(i * p.length / n), b = Math.max(a + 1, Math.floor((i + 1) * p.length / n)); let m = 0; for (let j = a; j < b && j < p.length; j++) m = Math.max(m, p[j]); return Math.round(m * 9); }).join('');
      const d = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
      vib(15); V2.cabEnvoyer({ au: { d: dur, ty: (blob.type || '').split(';')[0], w }, audio: d }); };
    rec.start(500);
  };

  // lecture : onde du message, avancer du doigt, vitesse ×1 / ×1,5 / ×2
  const VIT = [1, 1.5, 2]; const vitesse = () => { try { return Number(localStorage.getItem('acca_cab_vit')) || 1; } catch (e) { return 1; } };
  V2.cabAuHtml = (cid, id, x) => { if (!x.au) return ''; const d = Number(x.au.d) || 0, e = V2.esc;
    const w = String(x.au.w || '').length >= 10 ? String(x.au.w) : Array.from({ length: 36 }, (_, i) => String(2 + Math.round(3 * Math.abs(Math.sin(i * 1.7 + d))))).join('');
    const barres = w.split('').map(c => `<i style="height:${Math.max(12, Number(c) * 11)}%"></i>`).join('');
    const v = vitesse();
    return `<div class="cab-au" data-auc="${e(cid)}" data-aui="${e(id)}"><button type="button" class="cab-au-p" aria-label="Écouter le message vocal" onclick="event.stopPropagation();V2.cabJouer('${e(cid)}','${e(id)}',this.parentElement)">▶</button><span class="cab-au-w wa-w">${barres}</span><span class="wa-info"><small class="wa-dur">${mmss(d)}</small><button type="button" class="wa-vit" onclick="event.stopPropagation();V2.cabVitesse()">×${String(v).replace('.', ',')}</button></span></div>`; };
  V2.cabVitesse = () => { const v = vitesse(), n = VIT[(VIT.indexOf(v) + 1) % VIT.length]; try { localStorage.setItem('acca_cab_vit', String(n)); } catch (e) {}
    document.querySelectorAll('.wa-vit').forEach(b => b.textContent = '×' + String(n).replace('.', ',')); if (V2._cabAudio) V2._cabAudio.playbackRate = n; };
  const peint = (el, r) => { const bs = el.querySelectorAll('.wa-w i'), k = Math.round(r * bs.length); bs.forEach((b, i) => b.classList.toggle('lu', i < k)); };
  V2.cabJouer = async (cid, id, el, depart) => {
    try { if (V2._cabAudio) { const memeId = V2._cabAudioId === id; if (!V2._cabAudio.paused) { V2._cabAudio.pause(); if (memeId && depart == null) return; } else if (memeId && depart == null && V2._cabAudio.currentTime > 0 && !V2._cabAudio.ended) { V2._cabAudio.play(); return; } } } catch (e) {}
    const p = el.querySelector('.cab-au-p'); let d = V2.CAB.au[id];
    if (!d) { p.textContent = '…'; try { d = (await fbRef.child(V2.cabPAu(cid) + '/' + id).once('value')).val(); } catch (e) {} if (typeof d !== 'string') { p.textContent = '▶'; return alert('Message vocal introuvable (pas de réseau ?).'); } V2.CAB.au[id] = d; }
    const a = new Audio(d); V2._cabAudio = a; V2._cabAudioId = id; a.playbackRate = vitesse(); p.textContent = '❚❚';
    const dur = () => (a.duration && isFinite(a.duration)) ? a.duration : (Number(el.querySelector('.wa-dur') && 0) || 0);
    const total = () => dur() || (Number((V2.CAB.m && 0)) || 0);
    a.ontimeupdate = () => { const t = dur(); const live = document.querySelector(`.cab-au[data-aui="${CSS.escape(id)}"]`) || el; if (t) peint(live, a.currentTime / t); const s = live.querySelector('.wa-dur'); if (s) s.textContent = mmss(Math.floor(a.currentTime)); };
    a.onpause = () => { const live = document.querySelector(`.cab-au[data-aui="${CSS.escape(id)}"]`) || el; const q = live.querySelector('.cab-au-p'); if (q) q.textContent = '▶'; };
    a.onplay = () => { const live = document.querySelector(`.cab-au[data-aui="${CSS.escape(id)}"]`) || el; const q = live.querySelector('.cab-au-p'); if (q) q.textContent = '❚❚'; };
    a.onended = () => { const live = document.querySelector(`.cab-au[data-aui="${CSS.escape(id)}"]`) || el; peint(live, 0); const q = live.querySelector('.cab-au-p'); if (q) q.textContent = '▶'; };
    if (depart != null) { const go = () => { try { a.currentTime = depart * dur(); } catch (e) {} }; if (dur()) go(); else a.addEventListener('loadedmetadata', go, { once: true }); }
    a.play().catch(() => { p.textContent = '▶'; alert('Ce téléphone ne sait pas lire ce message vocal.'); }); void total;
  };
  // toucher l'onde = aller à cet endroit du message (le reste de la bulle garde l'appui long pour le menu)
  document.addEventListener('click', ev => { const w = ev.target.closest && ev.target.closest('#cab-msgs .wa-w'); if (!w) return; ev.stopPropagation(); ev.preventDefault();
    const el = w.closest('.cab-au'), r = w.getBoundingClientRect(), x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    if (V2._cabAudio && V2._cabAudioId === el.dataset.aui && V2._cabAudio.duration && isFinite(V2._cabAudio.duration)) { V2._cabAudio.currentTime = x * V2._cabAudio.duration; peint(el, x); if (V2._cabAudio.paused) V2._cabAudio.play(); }
    else V2.cabJouer(el.dataset.auc, el.dataset.aui, el, x); }, true);
  // micro : plus de loupe ni de sélection quand on reste appuyé (iPhone)
  document.addEventListener('touchstart', ev => { const m = ev.target.closest && ev.target.closest('.cab-mic'); if (m && ev.cancelable) { ev.preventDefault(); if (!V2._voc) V2.cabVocDown(ev); } }, { passive: false, capture: true });
})();
(() => { const c0 = V2.cabConvHtml; V2.cabConvHtml = cid => c0(cid).replace('onpointerdown="V2.cabVocDown(event)"', 'onpointerdown="if(event.pointerType!==\'touch\')V2.cabVocDown(event)"'); })();

// v417 : l'appli colle aux quatre bords de l'écran dès l'ouverture (iPhone donne parfois une hauteur trop courte au lancement)
(() => { const marque = () => { document.body && document.body.classList.toggle('ios-app', navigator.standalone === true); }; marque(); document.addEventListener('DOMContentLoaded', marque); })();
// v420 : dans l'accueil du chat, les onglets restent en bas ; ils se rangent seulement dans une conversation
(() => { const maj = () => document.body.classList.toggle('chat-conv', !!(V2.CAB && V2.CAB.vue && V2.CAB.vue !== 'accueil'));
  const r0 = V2.cabRendu; V2.cabRendu = function () { const r = r0.apply(this, arguments); maj(); return r; };
  const o0 = V2.cabOuvrir; V2.cabOuvrir = function () { const r = o0.apply(this, arguments); maj(); return r; };
  const b0 = V2.cabRetour; V2.cabRetour = function () { const r = b0.apply(this, arguments); maj(); document.body.classList.remove('nav-sortie'); return r; };
  maj(); })();

// v421 : place prise par la barre d'onglets (mesurée), pour que le contenu passe derrière sans espace vide
(() => { const mes = () => { const n = document.getElementById('nav'); if (!n) return; const r = n.getBoundingClientRect(); if (!r.height || getComputedStyle(n).display === 'none') return; document.documentElement.style.setProperty('--nav-esp', Math.round(window.innerHeight - r.top) + 'px'); };
  const go = () => { const n = document.getElementById('nav'); if (!n) return setTimeout(go, 400); try { new ResizeObserver(mes).observe(n); } catch (e) {} mes(); window.addEventListener('resize', mes); setInterval(mes, 2000); };
  go(); })();

// v422 : Mon Carnet d'Or s'ouvre en page, sous l'en-tête de l'appli (qui se range au défilement), avec « ‹ Retour »
(() => { const o0 = V2.apOpen, c0 = V2.apClose;
  V2.apOpen = async function () { document.body.classList.add('cdo-ouvert'); V2.hdrMontre && V2.hdrMontre(); const r = await o0.apply(this, arguments); V2.hdrMode && V2.hdrMode(); return r; };
  V2.apClose = function () { const r = c0.apply(this, arguments); document.body.classList.remove('cdo-ouvert'); V2.hdrMontre && V2.hdrMontre(); V2.hdrMode && V2.hdrMode(); return r; };
  const g0 = window.go; if (typeof g0 === 'function') window.go = function () { if (document.getElementById('v2-ap')) V2.apClose(); return g0.apply(this, arguments); };
})();

// v423 : notifications sans démarche — au premier toucher, la question du téléphone ; déjà autorisé → abonnement tout seul
(() => {
  const loggue = () => { try { return Boolean(getCurrentHunter() || isChiefAuthenticated()); } catch (e) { return false; } };
  const abonne = async () => { try { if (!V2.pushSupported() || Notification.permission !== 'granted' || !loggue() || V2.adminOn) return;
      const reg = await V2.pushReg(); let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: V2.unb64(V2.PUSH_PUB) });
      await V2.pushSave(sub); try { V2.notifBandeau && V2.notifBandeau(); } catch (e) {} } catch (e) {} };
  V2.pushAuto = abonne;
  let demande = false;
  const auToucher = () => { if (demande) return; if (!V2.pushSupported() || Notification.permission !== 'default') return; demande = true;
    try { const p = Notification.requestPermission(); if (p && p.then) p.then(r => { if (r === 'granted') setTimeout(abonne, 300); try { V2.notifBandeau && V2.notifBandeau(); } catch (e) {} }); } catch (e) {} };
  document.addEventListener('click', auToucher, true); document.addEventListener('touchend', auToucher, true);
  setTimeout(abonne, 6000); setInterval(abonne, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(abonne, 2000); });
  // rappel sur l'accueil quand elles ne sont pas actives
  V2.notifBandeau = async () => { const acc = document.getElementById('v-accueil'); if (!acc || !loggue() || V2.adminOn) return; let b = document.getElementById('notif-bandeau');
    const sup = V2.pushSupported(), perm = sup ? Notification.permission : 'non', on = sup && perm === 'granted' && await (V2.pushIsOn ? V2.pushIsOn() : Promise.resolve(true));
    if (on || (!sup && !(V2.isIos && V2.isIos()))) { if (b) b.remove(); return; }
    const txt = !sup ? '🔔 Pour recevoir les notifications sur iPhone : Partager → « Sur l’écran d’accueil », puis ouvre l’appli depuis son icône.'
      : perm === 'denied' ? '🔕 Notifications bloquées sur ce téléphone. Réglages du téléphone → Notifications → Carnet d’Or → Autoriser.'
      : '🔔 Les notifications ne sont pas encore actives sur ce téléphone.';
    const btn = sup && perm !== 'denied' ? '<button type="button" onclick="event.stopPropagation();V2.pushEnable().then(()=>V2.notifBandeau())">Activer</button>' : '';
    if (!b) { b = document.createElement('div'); b.id = 'notif-bandeau'; acc.insertBefore(b, acc.firstChild); }
    const h = `<span>${txt}</span>${btn}`; if (b.innerHTML !== h) b.innerHTML = h; };
  setTimeout(() => V2.notifBandeau(), 4000); setInterval(() => V2.notifBandeau(), 20000);
  (() => { const r0 = window.renderAll; if (typeof r0 === 'function') window.renderAll = function () { const r = r0.apply(this, arguments); setTimeout(() => { if (!document.getElementById('notif-bandeau')) V2.notifBandeau(); }, 50); return r; }; })();
})();
// v423 : l'administrateur reçoit sur son téléphone les demandes de création d'équipe
(() => { const s0 = V2.adminStart; V2.adminStart = function () { const r = s0.apply(this, arguments); setTimeout(V2.adminAbonne, 800); return r; }; })();
V2.adminAbonne = async () => { try { if (!V2.adminOn || !V2.pushSupported()) return; if (Notification.permission === 'default') await Notification.requestPermission(); if (Notification.permission !== 'granted') return;
  const reg = await V2.pushReg(); let sub = await reg.pushManager.getSubscription(); if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: V2.unb64(V2.PUSH_PUB) });
  await V2.adminCall('/admin/abonner', { s: V2.adminSess(), did: String(getOrCreateDeviceId()), sub: sub.toJSON ? sub.toJSON() : sub }); } catch (e) {} };

// v424 : les noms de zones s'affichent en entier (hauteur ajustée)
setInterval(() => { document.querySelectorAll('#c-zone-list .zn-nom').forEach(t => { if (!t.dataset.h || t.dataset.h !== t.value) { t.dataset.h = t.value; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }); }, 700);

// ===== v425 : bulles façon WhatsApp — coches d'envoi et de lecture, « Vu à … », couleur au choix ; profil dans les réglages du chat =====
V2.CAB_COUL = [['sauge', 'Sauge', '#DCEFE3'], ['vert', 'Vert', '#D9FDD3'], ['foret', 'Forêt', '#C5E0CF'], ['or', 'Doré', '#F6E7C1'], ['ciel', 'Ciel', '#D6ECFB'], ['rose', 'Rose', '#F9DDE5'], ['sable', 'Sable', '#ECE6DA']];
V2.cabCoul = () => { try { return localStorage.getItem('acca_cab_coul') || 'sauge'; } catch (e) { return 'sauge'; } };
V2.cabCoulSet = k => { try { localStorage.setItem('acca_cab_coul', k); } catch (e) {} V2.cabCoulApplique(); const f = document.getElementById('ocr-f'); if (f) f.querySelectorAll('.cab-coul button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); };
V2.cabCoulApplique = () => { const c = (V2.CAB_COUL.find(x => x[0] === V2.cabCoul()) || V2.CAB_COUL[0])[2]; document.documentElement.style.setProperty('--cab-moi', c); };
V2.cabCoulApplique();
V2.pfStatut = id => { const p = V2.PF[V2.pfCle(id)]; return p && p.st ? String(p.st) : ''; };
V2.pfStatutEdit = () => { const me = V2.moi(); if (!me) return; const x = prompt('Ton statut, vu dans le chat (ex. « Au poste 12 », « Dispo samedi ») — laisse vide pour l’enlever :', V2.pfStatut(me.id)); if (x === null) return; V2.pfEnregistrer({ st: x }); setTimeout(() => { if (document.getElementById('ocr-f')) V2.cabReglages(true); }, 600); };
const TIK = n => n === 1 ? '<svg class="cab-tik" width="15" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 6l3 3L11 2"/></svg>' : '<svg class="cab-tik" width="18" height="11" viewBox="0 0 19 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 6l3 3L11 2"/><path d="M7.5 8.6 8 9 14.5 2"/></svg>';
V2.cabDestinataires = cid => { const c = V2.CAB.conv[cid] || {}, me = V2.cabMoi(); if (c.type === 'prive') return 1; if (cid === V2.CAB_EQ) return 1; return Math.max(1, Object.keys(c.membres || {}).filter(k => k !== (me && me.k)).length); };
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => {
  let h = b0(cid, m, prec); const [id, x] = m, me = V2.cabMoi(), moi = me && x.a === me.k; if (!moi) return h;
  if (V2.CAB.att[id]) return h; // 🕓 en attente de réseau : déjà affiché
  const vus = V2.cabVuPar(cid, x), tous = vus.length >= V2.cabDestinataires(cid);
  const tik = vus.length ? `<span class="cab-tks${tous ? ' lu' : ''}" aria-label="${tous ? 'Lu' : 'Vu par certains'}">${TIK(2)}</span>` : `<span class="cab-tks" aria-label="Envoyé">${TIK(1)}</span>`;
  h = h.replace(/(<span class="cab-h">[^<]*)(<\/span>)/, (a, p1, p2) => p1 + tik + p2);
  // sous le dernier message : « Vu à 18:32 » (privé) ou « Vu par … »
  const c = V2.CAB.conv[cid] || {}; if (c.type === 'prive' && vus.length) { const t = Number((V2.CAB.lu[cid] || {})[vus[0]]) || 0; h = h.replace(/<div class="cab-vu">[^<]*<\/div>/, `<div class="cab-vu">Vu ${new Date(t).toDateString() === new Date().toDateString() ? 'à ' + new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'le ' + new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</div>`); }
  return h; }; })();
// statut sous le nom dans les messages privés
(() => { const v0 = V2.cabVuTxt; V2.cabVuTxt = k => { const st = V2.pfStatut(k), h = V2.cabH(k), st2 = st || (h ? V2.pfStatut(h.id) : ''); const r = v0(k); return st2 ? st2 + ' · ' + r : r; }; })();
// réglages du chat : Mon profil + couleur de mes bulles
(() => { const r0 = V2.cabReglages; V2.cabReglages = maj => { r0(maj); try { const f = document.getElementById('ocr-f'); if (!f || f.querySelector('.cab-prof')) return; const me = V2.moi(); if (!me) return; const e = V2.esc;
  const sec = f.querySelector('.cab-sec'); if (!sec) return;
  const sn = V2.pfSurnom(me.id), st = V2.pfStatut(me.id), cou = V2.cabCoul();
  sec.insertAdjacentHTML('beforebegin', `<div class="cab-sec">Mon profil</div>
    <div class="cab-prof"><button type="button" class="cab-prof-ph" onclick="V2.pfChoisir()" aria-label="Changer ma photo">${V2.pfAv(me.id, 64, hn(me))}<i>📷</i></button>
      <div class="cab-prof-t"><b>${e(hn(me))}</b>
        <button type="button" onclick="V2.pfSurnomEdit();setTimeout(()=>V2.cabReglages(true),600)">${sn ? '« ' + e(sn) + ' » · modifier' : '+ Ajouter un surnom'}</button>
        <button type="button" onclick="V2.pfStatutEdit()">${st ? '💬 ' + e(st) + ' · modifier' : '+ Ajouter un statut'}</button></div></div>
    <div class="cab-sec">Couleur de mes bulles</div>
    <div class="cab-coul">${V2.CAB_COUL.map(([k, n, c]) => `<button type="button" data-k="${k}" class="${k === cou ? 'on' : ''}" onclick="V2.cabCoulSet('${k}')" aria-label="${n}"><i style="background:${c}"></i><small>${n}</small></button>`).join('')}</div>`);
} catch (e) {} }; })();
(() => { const r0 = V2.pfRedessine; V2.pfRedessine = function () { const r = r0.apply(this, arguments); try { if (document.body.classList.contains('chat-plein') && !V2._voc) V2.cabRendu(); } catch (e) {} return r; }; })();

// v426 : dans les groupes, chaque chasseur a son nom d'une couleur à lui (toujours la même)
V2.CAB_NCOL = ['#b45309', '#0f766e', '#7c3aed', '#be123c', '#1d4ed8', '#15803d', '#a16207', '#c2410c', '#0e7490', '#9d174d', '#4d7c0f', '#6d28d9'];
V2.cabNomCoul = k => { let h = 0; for (const c of String(k || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return V2.CAB_NCOL[h % V2.CAB_NCOL.length]; };
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => { const h = b0(cid, m, prec), x = m[1]; return h.replace('<b class="cab-n">', `<b class="cab-n" style="color:${V2.cabNomCoul(x.a)}">`); }; })();
// v426 : après un changement de photo, de surnom ou de statut, les réglages du chat ouverts se mettent à jour
(() => { const e0 = V2.pfEnregistrer; V2.pfEnregistrer = async function () { const r = await e0.apply(this, arguments); try { const f = document.getElementById('ocr-f'); if (f && f.querySelector('.cab-prof')) V2.cabReglages(true); } catch (e) {} return r; }; })();
// v430 : ronds façon WhatsApp — initiales sur une couleur propre à chacun (ou la photo), aussi dans les messages privés
(() => { const a0 = V2.pfAv; V2.pfAv = (id, taille, nom) => { const h = a0(id, taille, nom); if (/<img /.test(h)) return h; const c = V2.cabNomCoul ? V2.cabNomCoul(V2.pfCle(id)) : '#235946'; return h.replace('<span class="pf-av" style="', `<span class="pf-av pf-ini" style="background:linear-gradient(${c}24,${c}24),#fffdf8;color:${c};`); }; })();
(() => { const b0 = V2.cabBulle; V2.cabBulle = (cid, m, prec) => { const h = b0(cid, m, prec), x = m[1], me = V2.cabMoi(), moi = me && x.a === me.k, c = V2.CAB.conv[cid] || V2.CAB._brouillon || {};
  if (moi || c.type !== 'prive' || /class="cab-av"/.test(h)) return h;
  const suite = /class="cab-l [^"]*suite/.test(h.slice(0, 80));
  return h.replace(/^(\s*<div class="cab-l[^"]*">)/, `$1<span class="cab-av">${suite ? '' : V2.pfAv((V2.cabH(x.a) || {}).id || x.a, 34, x.n)}</span>`); }; })();


