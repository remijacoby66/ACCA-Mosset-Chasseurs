// ===================== v401 : profil — photo et surnom, visibles par toute l'équipe =====================
// Données : <équipe>/profils/<clé> = { sn, v, n } (léger, lu par tous) ; <équipe>/profilsPhotos/<clé> = petite photo (environ 8 Ko).
// Chaque téléphone garde les photos en mémoire et ne retélécharge une photo que si elle a changé (v).
V2.PF = V2.PF || {};
V2.pfCle = id => V2.cleFb(String(id || ''));
V2._pfRam = V2._pfRam || {};
V2.pfMem = k => { if (V2._pfRam[k]) return V2._pfRam[k]; try { const o = JSON.parse(localStorage.getItem('acca_pf_' + ROOT_NAME + '_' + k) || 'null'); if (o) V2._pfRam[k] = o; return o; } catch (e) { return null; } };
// v402 : la photo est d'abord gardée en mémoire vive ; si la mémoire du téléphone est pleine, elle s'affiche quand même
V2.pfGarde = (k, o) => { if (o) V2._pfRam[k] = o; else delete V2._pfRam[k]; try { if (o) localStorage.setItem('acca_pf_' + ROOT_NAME + '_' + k, JSON.stringify(o)); else localStorage.removeItem('acca_pf_' + ROOT_NAME + '_' + k); } catch (e) {} };
V2.pfPhoto = id => { const k = V2.pfCle(id), p = V2.PF[k], m = V2.pfMem(k); if (!p || !p.v) return ''; return m && m.v === p.v ? m.d : ''; };
V2.pfSurnom = id => { const p = V2.PF[V2.pfCle(id)]; return p && p.sn ? String(p.sn) : ''; };
V2.pfImg = id => { const d = V2.pfPhoto(id); return d ? `<img src="${d}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">` : ''; };
V2.pfIni = n => String(n || '?').trim().split(/\s+/).map(x => x[0] || '').join('').slice(0, 2).toUpperCase();
V2.pfAv = (id, taille, nom) => { const t = taille || 32, im = V2.pfImg(id); return `<span class="pf-av" style="width:${t}px;height:${t}px;font-size:${Math.round(t * .38)}px">${im || V2.esc(V2.pfIni(nom || (((s.hunters || []).find(h => h && String(h.id) === String(id)) || {}).prenom || '') + ' ' + ((((s.hunters || []).find(h => h && String(h.id) === String(id)) || {}).nom) || '')))}</span>`; };
V2.pfSnHtml = id => { const x = V2.pfSurnom(id); return x ? `<span class="pf-sn">« ${V2.esc(x)} »</span>` : ''; };
V2._pfAtt = {};
V2.pfCharger = async k => { if (V2._pfAtt[k]) return; V2._pfAtt[k] = 1; try { const p = V2.PF[k]; const d = (await fbRef.child('profilsPhotos').child(k).once('value')).val(); if (typeof d === 'string' && /^data:image\/(jpeg|webp|png);base64,/.test(d) && d.length < 60000) { V2.pfGarde(k, { v: p.v, d }); V2.pfRedessine(); } } catch (e) {} V2._pfAtt[k] = 0; };
V2.pfRedessine = () => { clearTimeout(V2._pfR); V2._pfR = setTimeout(() => { try { renderAll(); } catch (e) {} try { if (document.getElementById('v2-ap') && V2.ap && V2.ap.view === 'bagues') V2.apDraw(); } catch (e) {} }, 250); };
V2.pfEcoute = () => {
  if (V2._pfOn || typeof fbRef === 'undefined' || !fbRef) return; V2._pfOn = 1;
  fbRef.child('profils').on('value', x => {
    const v = x.val() || {}; let chg = JSON.stringify(v) !== JSON.stringify(V2.PF); V2.PF = v;
    Object.entries(v).forEach(([k, p]) => { if (!p) return; const m = V2.pfMem(k); if (p.v && (!m || m.v !== p.v)) V2.pfCharger(k); if (!p.v && m) V2.pfGarde(k, null); });
    if (chg) V2.pfRedessine();
  }, () => { V2._pfOn = 0; });
};
setTimeout(V2.pfEcoute, 2000); setInterval(V2.pfEcoute, 30000);
// réduit la photo choisie à 160 × 160 (recadrée au centre), environ 8 Ko
V2.pfReduire = async f => {
  const T = 160, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
  const dessine = (src, w, h) => { const m = Math.min(w, h); g.fillStyle = '#E9E2D0'; g.fillRect(0, 0, T, T); g.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, T, T); };
  let fait = false;
  if (window.createImageBitmap) { try { const b = await createImageBitmap(f); dessine(b, b.width, b.height); try { b.close(); } catch (e) {} fait = true; } catch (e) {} }
  if (!fait) { const url = URL.createObjectURL(f); try { const im = await new Promise((ok, ko) => { const x = new Image(); x.onload = () => ok(x); x.onerror = ko; x.src = url; }); dessine(im, im.naturalWidth || im.width, im.naturalHeight || im.height); } finally { URL.revokeObjectURL(url); } }
  const d = c.toDataURL('image/jpeg', .8); if (!/^data:image\/jpeg;base64,/.test(d) || d.length < 500) throw new Error('vide'); return d;
};
V2.pfChoisir = () => {
  // v402 : le champ est posé dans la page (sinon l'iPhone ne rend pas la photo choisie)
  let i = document.getElementById('pf-fichier'); if (i) i.remove();
  i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.id = 'pf-fichier';
  i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const f = i.files && i.files[0]; if (!f) return; V2.toast && V2.toast('Photo en cours…');
    let d = ''; try { d = await V2.pfReduire(f); } catch (e) { i.remove(); return alert('Cette photo n’a pas pu être lue (format non pris en charge). Essaie une autre photo, ou une capture d’écran de la photo.'); }
    i.remove(); await V2.pfEnregistrer({ photo: d }); });
  i.click();
};
V2.pfEnregistrer = async ({ photo, sn, sansPhoto, st } = {}) => {
  const me = V2.moi(); if (!me) return; const k = V2.pfCle(me.id), p = { ...(V2.PF[k] || {}) }; p.n = hn(me);
  if (typeof sn === 'string') p.sn = sn.trim().slice(0, 24);
  if (typeof st === 'string') { const t = st.trim().slice(0, 40); if (t) p.st = t; else delete p.st; }
  try {
    if (photo) { const v = Date.now(); await fbRef.child('profilsPhotos').child(k).set(photo); p.v = v; V2.pfGarde(k, { v, d: photo }); }
    if (sansPhoto) { await fbRef.child('profilsPhotos').child(k).remove(); p.v = 0; V2.pfGarde(k, null); }
    if (!p.sn && !p.v && !p.st && !p.c && !p.f && !p.av && !(p.r && p.r.length)) await fbRef.child('profils').child(k).remove(); else await fbRef.child('profils').child(k).set(p);
    V2.PF[k] = p; V2.pfRedessine(); V2.toast && V2.toast('✓ Profil enregistré');
  } catch (e) { const m = String((e && (e.code || e.message)) || ''); alert(/permission|denied/i.test(m) ? 'La base de l’équipe refuse l’enregistrement de la photo (droits). Préviens le chef.' : 'Enregistrement impossible pour l’instant (réseau ?). Réessaie avec du réseau.'); try { V2.logErr && V2.logErr('profil: ' + m); } catch (x) {} }
};
V2.pfSurnomEdit = () => { const me = V2.moi(); if (!me) return; const x = prompt('Ton surnom (vu par l’équipe, laisse vide pour l’enlever) :', V2.pfSurnom(me.id)); if (x === null) return; V2.pfEnregistrer({ sn: x }); };
V2.pfCarte = () => {
  const me = V2.moi(); if (!me) return ''; const e = V2.esc, ph = V2.pfPhoto(me.id), sn = V2.pfSurnom(me.id);
  return `<div class="sheet pf-carte" style="display:flex;align-items:center;gap:14px">
    <button type="button" onclick="V2.pfChoisir()" aria-label="${ph ? 'Changer ma photo' : 'Ajouter une photo'}" style="position:relative;border:0;background:none;padding:0;flex-shrink:0">${V2.pfAv(me.id, 76, hn(me))}<span style="position:absolute;right:-2px;bottom:-2px;width:28px;height:28px;border-radius:99px;background:#153b2e;color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #F6F2E8"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg></span></button>
    <div style="flex:1;min-width:0"><div class="font-display font-extrabold text-[17px] text-[#13251e]">Mon profil</div>
      <div style="font-size:13px;color:#13251e;font-weight:700;margin-top:2px">${e(hn(me))}${sn ? ` <span style="font-weight:600;color:#4B5B54">« ${e(sn)} »</span>` : ''}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.pfChoisir()">${ph ? 'Changer la photo' : 'Ajouter une photo'}</button><button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="V2.pfSurnomEdit()">${sn ? 'Changer le surnom' : 'Mettre un surnom'}</button>${ph ? '<button type="button" class="btn btn-soft text-xs py-2 px-3" style="min-height:40px" onclick="if(confirm(\'Enlever ta photo ?\'))V2.pfEnregistrer({sansPhoto:true})">Enlever la photo</button>' : ''}</div>
      <div style="font-size:11px;color:#4B5B54;margin-top:6px">Photo et surnom visibles par l’équipe.</div></div></div>`;
};
// la carte « Mon profil » en haut de Mon compte
(() => { const r0 = rPut; rPut = function (el, html) { try { if (el && el.id === 'v-compte' && typeof html === 'string' && V2.moi() && html.indexOf('logoutHunter()') >= 0) html = V2.pfCarte() + html; } catch (e) {} return r0.call(this, el, html); }; })();
// l'accueil : photo et surnom à côté du bonjour
(() => { const h0 = V2.hero; if (!h0) return; V2.hero = me => { let h = h0(me); try { if (me) { const sn = V2.pfSurnom(me.id), ph = V2.pfPhoto(me.id); if (ph) h = h.replace('<div class="tx">', `<button type="button" class="pf-hero" onclick="go('compte')" aria-label="Mon profil">${V2.pfAv(me.id, 42)}</button><div class="tx">`); } } catch (e) {} return h; }; })();
// Carnet commun : les membres avec leur photo
(() => { const f0 = V2.famHtml; if (!f0) return; V2.famHtml = () => { let h = f0(); try { const F = V2.FAM; if (!F || F.absent) return h; Object.entries(F.membres || {}).forEach(([k, m]) => { if (!m || !V2.pfPhoto(k)) return; h = h.split(`<span style="flex:1;font-size:14px;font-weight:700;color:#13251e">${V2.esc(m.n)}`).join(`<span style="flex:1;font-size:14px;font-weight:700;color:#13251e;display:flex;align-items:center;gap:8px">${V2.pfAv(k, 30)}${V2.esc(m.n)}`); }); } catch (e) {} return h; }; })();
// droits RGPD : le profil part avec le compte, et il est dans « Mes données »
(() => { const m0 = V2.membreEffacer; if (!m0) return; V2.membreEffacer = (hid, sil) => { const r = m0(hid, sil); if (r) { const k = V2.pfCle(hid); try { fbRef.child('profils').child(k).remove(); fbRef.child('profilsPhotos').child(k).remove(); V2.pfGarde(k, null); } catch (e) {} } return r; }; })();

