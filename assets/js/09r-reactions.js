/* ===== v548 : LE PERSONNAGE RÉAGIT =====
   Bras levé quand le chasseur se dit en place, content quand un prélèvement est noté. Ce sont des images fixes, déjà faites pour les 40 personnages
   (assets/local3d-33/gestes) ; un personnage personnalisé est dessiné une seule fois par son téléphone, puis gardé. Rien n'est envoyé, aucune donnée ne change. */
V2._pfg = {}; V2._pfgKo = 0;
V2.persoGeste = (id, g) => { const k = V2.persoCle(id); if (typeof k !== 'string') return k ? V2.LOC_DIR + 'gestes/' + String(k).padStart(2, '0') + '-' + g + '.webp' : ''; const i = V2._pfg[k]; if (i) return i[g] || ''; const me = V2.moi(); if (me && String(me.id) === String(id)) V2.gesteFaire(k); return ''; };
V2.gesteMoi = () => { try { const me = V2.moi(), k = me ? V2.persoCle(me.id) : 0; return typeof k === 'number' && k ? ['content', 'place'].map(g => V2.persoGeste(me.id, g)) : []; } catch (e) { return []; } };
V2.gesteFaire = k => { if (V2._pfg[k] || V2._pfgT || V2._pfgKo > 2) return; V2._pfgT = setTimeout(async () => { try {
  const N = ['content', 'place'], c = window.caches ? await caches.open(V2.PERSO_CACHE).catch(() => null) : null, G = c ? await Promise.all(N.map(g => c.match(V2.persoAdr(k, g)))) : []; let B = null;
  if (G[0] && G[1]) B = await Promise.all(G.map(r => r.blob()));
  else if (!V2._pfz && !V2._pfa.size && !document.hidden && !V2.LOC.on && !document.getElementById('perso-ch')) { V2._pfz = 1; try { const M = await import(new URL(V2.LOC_DIR + 'createur.js', document.baseURI).href), L = await M.gestes(k);
    if (L) { B = await Promise.all(L.map(u => fetch(u).then(r => r.blob()))); if (c) for (let i = 0; i < 2; i++) await c.put(V2.persoAdr(k, N[i]), new Response(B[i])).catch(() => {}); } } finally { V2._pfz = 0; } }
  if (B) { V2._pfg[k] = { content: URL.createObjectURL(B[0]) + '#content', place: URL.createObjectURL(B[1]) + '#place' }; if (document.querySelector('.np-fig')) renderAll(); }
  } catch (e) { V2._pfgKo++; console.warn('geste', e); } V2._pfgT = 0; }, 2500); };
setTimeout(() => { try { const me = V2.moi(); if (me) V2.persoGeste(me.id, 'place'); } catch (e) {} }, 25000);

/* Le personnage passe deux secondes à l'écran. Il ne bloque aucun bouton et reste sous les fenêtres et sous les alertes. */
V2.reagir = (id, g, titre) => { try {
  document.getElementById('reac')?.remove(); if (id == null || id === '' || document.getElementById('v2-alert')) return; const u = V2.persoGeste(id, g), v = u || V2.persoFig(id); if (!v) return;
  const o = document.createElement('div'); o.id = 'reac'; o.className = g; o.setAttribute('aria-hidden', 'true'); o.innerHTML = `<div><i></i><img src="${V2.esc(v)}" alt="" draggable="false"${u ? '' : ' class="deb"'}><b>${V2.esc(titre)}</b></div>`; document.body.appendChild(o); setTimeout(() => o.remove(), 2600);
} catch (e) {} };
(() => { const p0 = V2.setPlace; V2.setPlace = function (on) { const r = p0.apply(this, arguments); try { const me = V2.me(), pl = V2.myPlace(); if (on && me && pl && pl.on) { const p = getMyTodayPost(me.id, getSessionData(D, SESS)); V2.reagir(me.id, 'place', p ? 'En place, poste ' + V2.npNum(p) : 'En place'); } } catch (e) {} return r; }; })();
(() => { const f0 = submitKillForm; submitKillForm = function () { const n = (s.kills || []).length, r = f0.apply(this, arguments); try { const k = (s.kills || [])[n]; if (k && (s.kills || []).length === n + 1) { V2._reac = { id: String(k.hunterId), t: Date.now(), d: D, n: SESS }; V2.reagir(k.hunterId, 'content', (/^(Sanglier|Cerf|Daguet|Faon|Brocard|Chevrillard|Chevreuil|Daim|Mouflon|Isard|Renard)/.test(k.sp) ? k.sp + ' noté' : 'Prélèvement noté')); if (tab === 'accueil') renderAll(); } } catch (e) {} return r; }; })();

/* Accueil du chasseur : son personnage attend au poste avec lui, bras levé, ou content après un prélèvement */
(() => { const m0 = V2.npMoment; V2.npMoment = function (c) { const h = m0.apply(this, arguments); try { if (!c.me || !/data-np-etat="place"/.test(h)) return h; const R = V2._reac, ct = R && R.id === String(c.me.id) && R.d === D && R.n === SESS && Date.now() - R.t < 9e5, u = V2.persoGeste(c.me.id, ct ? 'content' : 'place') || V2.persoFig(c.me.id); if (!u) return h;
  return h.replace('class="np-c np-pas"', 'class="np-c np-pas np-avf"').replace('<h2>', `<div class="np-fig"><img src="${V2.esc(u)}" alt="" draggable="false"><div><h2>`).replace(/<\/section>$/, '</div></div></section>'); } catch (e) { return h; } }; })();
