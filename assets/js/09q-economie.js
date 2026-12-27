// ===================== v548 : moins de données Firebase (place et téléchargements) =====================
// 1. Photos, vocaux, vidéos et PDF du chat, photos de battue : une fois lus, ils restent dans CE téléphone (avant : retéléchargés à chaque ouverture de l'appli).
//    Un média ne change jamais, son numéro non plus. 90 Mo et 120 jours au plus ; effacés à la déconnexion, et quand le message est supprimé.
V2.MED = { C: 'acca-medias-v1', MAX: 90e6, JOURS: 120, VID: 90, m: new Map() };
V2.medCle = p => './__med/' + encodeURIComponent(ROOT_NAME + '/' + p);
V2.medPoser = async (p, v) => { try { if (typeof caches === 'undefined' || v == null) return; const t = JSON.stringify(v); if (t.length > 9e6) return; const cle = V2.medCle(p), c = await caches.open(V2.MED.C); await c.put(cle, new Response(t, { headers: { 'content-type': 'application/json', 'x-t': String(Date.now()), 'x-n': String(t.length) } })); } catch (e) {} };
V2.medOter = async p => { try { if (typeof caches === 'undefined') return; await (await caches.open(V2.MED.C)).delete(V2.medCle(p)); } catch (e) {} };
/* deux demandes du même média en même temps = une seule lecture */
V2.medLire = (p, ref) => { const M = V2.MED.m, cle = V2.medCle(p); if (M.has(cle)) return M.get(cle); const f = (async () => {
  try { if (typeof caches !== 'undefined') { const r = await (await caches.open(V2.MED.C)).match(cle); if (r) { const v = await r.json(); if (v != null) return v; } } } catch (e) {}
  const v = (await (ref || fbRef.child(p)).once('value')).val(); if (v != null) V2.medPoser(p, v); return v; })();
  M.set(cle, f); const fin = () => M.delete(cle); f.then(fin, fin); return f; };
V2.medVider = async () => { try { if (typeof caches !== 'undefined') await caches.delete(V2.MED.C); } catch (e) {} };
/* ménage dans le téléphone : trop vieux, trop de place, ou message supprimé depuis */
V2.medRanger = async () => { try { if (typeof caches === 'undefined') return; const c = await caches.open(V2.MED.C), l = []; const now = Date.now();
  for (const q of await c.keys()) { const r = await c.match(q); if (!r) continue; l.push({ q, t: Number(r.headers.get('x-t')) || 0, n: Number(r.headers.get('x-n')) || 0, p: decodeURIComponent(q.url.split('/__med/')[1] || '') }); }
  const parti = p => { const m = /\/cabane\/(?:(ph|au|me)|(?:cph|cau|cme)\/([^/]+))\/(m\d{13}\w*)$/.exec(p); if (!m || !p.startsWith(ROOT_NAME + '/')) return false; const cid = m[1] ? V2.CAB_EQ : m[2], E = V2.CAB.ecoute[cid], ms = V2.CAB.msgs[cid]; if (!E || !E.recu || !ms || ms[m[3]]) return false; const deb = Object.keys(ms).sort()[0]; return !!deb && m[3] > deb; };
  let total = 0; for (const x of l.sort((a, b) => b.t - a.t)) { total += x.n; if (now - x.t > V2.MED.JOURS * 864e5 || total > V2.MED.MAX || parti(x.p)) { await c.delete(x.q); total -= x.n; } } } catch (e) {} };
setTimeout(V2.medRanger, 45000); setInterval(() => { if (!document.hidden) V2.medRanger(); }, 15 * 60000);
(() => { const f0 = logoutHunter; logoutHunter = function () { V2.medVider(); return f0.apply(this, arguments); }; })();
(() => { const o0 = V2.oubli; if (o0) V2.oubli = async (...a) => { if (!loggedHunterId && !V2.adminOn && !V2.mes()) await V2.medVider(); return o0(...a); }; })(); /* avant : l'appli se recharge juste après */
(() => { const s0 = V2.cabSuppr; V2.cabSuppr = (cid, id) => { const avant = !!(V2.CAB.msgs[cid] || {})[id]; const r = s0(cid, id), oter = () => { if (!avant || (V2.CAB.msgs[cid] || {})[id]) return; [V2.cabP(cid, 'ph'), V2.cabPAu(cid), V2.cabPMe(cid)].forEach(p => V2.medOter(p + '/' + id)); }; oter(); setTimeout(oter, 2500); return r; }; })();
/* vidéos et vocaux : le serveur les efface au bout de 3 mois, le message reste */
V2.medVieux = id => { const t = Number(String(id).slice(1, 14)); return t > 0 && Date.now() - t > V2.MED.VID * 864e5; };
// 2. Copie en ligne du Carnet d'Or et photos de battue : 1600 points, environ 300 Ko (avant : jusqu'à 1 Mo). L'originale reste entière dans le téléphone.
V2.PH_LIGNE = 420000; V2.PH_CUT = 1798444800000; /* 28/12/2026 9 h : les copies envoyées avant sont allégées une par une */
V2.phEnLigne = async img => { if (!img || img.length <= V2.PH_LIGNE) return img; const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = img; }); let u = img;
  for (const [m, q] of [[1600, .78], [1600, .7], [1600, .62], [1440, .6], [1280, .58]]) { const k = Math.min(1, m / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); const v = c.toDataURL('image/jpeg', q); if (v.length < u.length) u = v; if (u.length <= V2.PH_LIGNE) break; } return u; };
V2.phAllegeK = k => 'acca_ph_lg_' + k;
V2.phAllege = async () => { const P = V2.PH, x = V2.csCtx(); if (V2._phAl || P.busy || !x || !navigator.onLine || !P.key || x.key !== P.key || (navigator.connection && navigator.connection.saveData)) return 0; const raw = V2.csDkGet(x.uid); if (!raw) return 0; V2._phAl = true; P.busy = true; /* v549 : une suppression pendant l'allègement attend son tour (sinon la photo effacée revenait) */ const k = P.key; let n = 0;
  try { let vus = []; try { vus = JSON.parse(localStorage.getItem(V2.phAllegeK(k)) || '[]'); } catch (e) {} const deja = new Set(vus), dels = new Set(V2.phDels(k)), l = (await V2.apRead(k + '|phi')).filter(o => o && !deja.has(o.id) && !dels.has(o.id)); if (!l.length) return 0;
    const e = await V2.wcall('/perso-etat', { s: x.s }); if (!e.ok) return 0; const I = e.i || {}, dk = await V2.csAes(raw);
    for (const o of l) { if (n >= 8 || P.key !== k || !navigator.onLine) break; const T = I['p:' + o.id]; if (!(T > 0)) continue; /* pas encore en ligne : partira légère */
      if (T < V2.PH_CUT) { const a = await V2.apRead(k + '|ph|' + o.id), img = a[0] && a[0].img; let v = ''; try { if (img && img.length > V2.PH_LIGNE * 1.2) v = await V2.phEnLigne(img); } catch (er) {}
        if (v && v.length < img.length) { if (V2.phDels(k).includes(o.id) || P.key !== k) continue; const e2 = await V2.wcall('/perso-etat', { s: x.s }); if (!e2.ok) break; if (!((e2.i || {})['p:' + o.id] > 0)) continue; /* effacée entre-temps, ici ou sur un autre téléphone */ const r = await V2.wcall('/perso-ecrire', { s: x.s, r: { ['p:' + o.id]: { d: await V2.csChiffre(dk, JSON.stringify({ ...o, img: v })), t: Math.max(Date.now(), V2.PH_CUT) } } }); if (!r.ok) break; n++; } }
      deja.add(o.id); localStorage.setItem(V2.phAllegeK(k), JSON.stringify([...deja])); } } catch (e) {} finally { V2._phAl = false; P.busy = false; if (P.encore) { P.encore = false; V2.phBientot(); } } return n; };
setTimeout(V2.phAllege, 70000); setInterval(() => { if (!document.hidden) V2.phAllege(); }, 10 * 60000);
