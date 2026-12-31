// ===================== v403 : lecture du n° de bague par photo =====================
// La lecture se fait sur le téléphone (rien n'est envoyé). Fichiers dans assets/ocr (environ 7 Mo, téléchargés une seule fois,
// au premier usage), puis gardés pour marcher sans réseau.
V2.OCR_SEL = 'input.kf-br, #ek_br, input[data-an="bracelet"], #he-new-br';
V2.ocrUrl = f => new URL('assets/ocr/' + f, location.href).href;
V2.ocrPret = () => { try { return localStorage.getItem('acca_ocr_ok') === '1'; } catch (e) { return false; } };
V2.ocrScript = () => window.Tesseract ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = V2.ocrUrl('tesseract.min.js'); s.onload = ok; s.onerror = () => ko(new Error('script')); document.head.appendChild(s); });
V2.ocrWorker = async () => {
  if (V2._ocrW) return V2._ocrW;
  await V2.ocrScript();
  const w = await Tesseract.createWorker('eng', 1, { workerPath: V2.ocrUrl('worker.min.js'), corePath: new URL('assets/ocr/', location.href).href, langPath: new URL('assets/ocr', location.href).href, workerBlobURL: false, gzip: true });
  await w.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-/', tessedit_pageseg_mode: '6' });
  try { localStorage.setItem('acca_ocr_ok', '1'); } catch (e) {}
  return (V2._ocrW = w);
};
// photo → image nette en noir et blanc, plus grande, pour aider la lecture
V2.ocrPrepare = async f => {
  let src, w, h; if (window.createImageBitmap) { try { src = await createImageBitmap(f); w = src.width; h = src.height; } catch (e) {} }
  if (!src) { const u = URL.createObjectURL(f); src = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; }); w = src.naturalWidth; h = src.naturalHeight; }
  const k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.drawImage(src, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data; let mn = 255, mx = 0;
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; d[i] = y; if (y < mn) mn = y; if (y > mx) mx = y; }
  const r = Math.max(1, mx - mn); for (let i = 0; i < d.length; i += 4) { const y = (d[i] - mn) * 255 / r; d[i] = d[i + 1] = d[i + 2] = y; }
  g.putImageData(im, 0, 0); return c;
};
// numéros plausibles : au moins 3 chiffres, éventuellement avec des lettres (ex. SA 012345, 66-1042)
V2.ocrCandidats = t => {
  const l = String(t || '').toUpperCase().replace(/[|]/g, '1').split(/\n+/).map(x => x.trim()).filter(Boolean), out = [];
  l.forEach(x => { (x.match(/[A-Z]{0,4}[ -]?[0-9][0-9 -]{1,14}[0-9]/g) || []).forEach(m => { const v = m.replace(/\s+/g, ' ').trim(); if ((v.match(/\d/g) || []).length >= 3) { out.push(v); const g = v.split(/[ -]/).pop(); if (g && g !== v && /^\d{3,}$/.test(g)) out.push(g); } }); });
  out.slice().forEach(v => { const m2 = v.match(/^([A-Z]{2,4})(\d{2})(\d{3,})$/); if (m2) { out.push(m2[1] + m2[2] + ' ' + m2[3]); out.push(m2[3]); } });
  return [...new Set(out)].slice(0, 4);
};
V2.ocrFeuille = html => { let d = document.getElementById('ocr-f'); if (d) d.remove(); d = document.createElement('div'); d.id = 'ocr-f'; d.style.cssText = 'position:fixed;inset:0;z-index:12000;background:rgba(15,23,20,.55);display:flex;align-items:flex-end;justify-content:center'; d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Lecture de la bague" style="background:#F6F2E8;width:100%;max-width:560px;border-radius:22px 22px 0 0;padding:16px 14px calc(18px + env(safe-area-inset-bottom,0px))">${html}</div>`; d.addEventListener('click', ev => { if (ev.target === d) d.remove(); }); document.body.appendChild(d); return d; };
V2.ocrRemplir = (inp, v) => { if (!inp) return; inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); const f = document.getElementById('ocr-f'); if (f) f.remove(); V2.toast && V2.toast('✓ N° de bague rempli : ' + v); };
V2.ocrLire = inp => {
  if (!V2.ocrPret() && !navigator.onLine) return alert('La lecture de bague doit être téléchargée une première fois avec du réseau (environ 7 Mo). Ensuite elle marchera sans réseau.');
  let i = document.getElementById('ocr-fichier'); if (i) i.remove();
  i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.id = 'ocr-fichier'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
  i.addEventListener('change', async () => {
    const f = i.files && i.files[0]; i.remove(); if (!f) return;
    const e = V2.esc; V2.ocrFeuille(`<b class="font-display" style="font-size:18px;color:#13251e">Lecture de la bague…</b><div style="font-size:13px;color:#4B5B54;margin-top:6px">${V2.ocrPret() ? 'Quelques secondes.' : 'Première fois : téléchargement de la lecture (environ 7 Mo). Ensuite, plus besoin de réseau.'}</div><div style="height:6px;border-radius:99px;background:#E9E2D0;margin-top:12px;overflow:hidden"><div id="ocr-barre" style="height:100%;width:8%;background:#153b2e;transition:width .3s"></div></div>`);
    let txt = ''; try { const c = await V2.ocrPrepare(f); const b = document.getElementById('ocr-barre'); if (b) b.style.width = '35%'; const w = await V2.ocrWorker(); if (b) b.style.width = '70%'; const r = await w.recognize(c); txt = (r && r.data && r.data.text) || ''; } catch (x) { const d0 = document.getElementById('ocr-f'); if (d0) d0.remove(); return alert(navigator.onLine ? 'La lecture n’a pas pu démarrer sur ce téléphone. Tape le numéro à la main.' : 'Pas de réseau pour télécharger la lecture la première fois. Tape le numéro à la main.'); }
    const cs = V2.ocrCandidats(txt); window.__ocrInp = inp;
    V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">${cs.length ? 'Numéro lu' : 'Aucun numéro lu'}</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="document.getElementById('ocr-f').remove()">✕</button></div>
      <div style="font-size:12.5px;color:#4B5B54;margin-bottom:8px">${cs.length ? 'Vérifie toujours avec la bague. Touche le bon numéro, ou corrige-le.' : 'Reprends la photo plus près, bien à plat et avec de la lumière, ou tape le numéro.'}</div>
      ${cs.map(v => `<button type="button" class="btn w-full py-3 text-base" style="margin-bottom:6px;letter-spacing:.06em" onclick="V2.ocrRemplir(window.__ocrInp, this.dataset.v)" data-v="${e(v)}">${e(v)}</button>`).join('')}
      <div style="display:flex;gap:6px;margin-top:4px"><input id="ocr-edit" class="in text-base" style="flex:1;letter-spacing:.06em" value="${e(cs[0] || '')}" autocapitalize="characters" placeholder="Numéro"><button type="button" class="btn btn-soft text-sm px-4" onclick="V2.ocrRemplir(window.__ocrInp, document.getElementById('ocr-edit').value.trim())">OK</button></div>
      <button type="button" class="btn btn-soft w-full text-sm py-2.5" style="margin-top:8px" onclick="V2.ocrLire(window.__ocrInp)">Reprendre la photo</button>`);
  });
  i.click();
};
V2.OCR_ICO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h1M11 9v6M14 9v6M17 12h0"/></svg>';
V2.ocrBoutons = () => { try { document.querySelectorAll(V2.OCR_SEL).forEach(inp => { if (inp.dataset.ocr) return; inp.dataset.ocr = '1'; const b = document.createElement('button'); b.type = 'button'; b.className = 'ocr-btn'; b.setAttribute('aria-label', 'Lire le numéro de bague avec une photo'); b.innerHTML = V2.OCR_ICO; b.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); V2.ocrLire(inp); }; const w = document.createElement('span'); w.className = 'ocr-w'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp); w.appendChild(b); }); } catch (e) {} };
new MutationObserver(ms => { if (V2._ocrT) return; if (!ms.some(m => m.addedNodes && m.addedNodes.length)) return; V2._ocrT = requestAnimationFrame(() => { V2._ocrT = 0; V2.ocrBoutons(); }); }).observe(document.body, { childList: true, subtree: true });
setTimeout(V2.ocrBoutons, 1500);

// ===================== v403 : déclaration à la voix =====================
// « Sanglier mâle, 80 kilos, poste 12, bague 1042, à 40 mètres » → le formulaire se remplit ; on vérifie puis on enregistre.
// Android : reconnaissance du téléphone. iPhone : idem si Safari le permet, sinon le micro du clavier (dictée), qui marche aussi sans réseau.
V2.vxNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
V2.VX_NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
V2.vxChiffres = t => t.replace(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante)\b/g, m => String(V2.VX_NB[m]));
V2.vxAnalyse = (texte, especes) => {
  let t = ' ' + V2.vxChiffres(V2.vxNorm(texte)).replace(/(\d)\s*,\s*(\d)/g, '$1.$2') + ' ', r = { texte: String(texte || '') };
  const sps = (especes || []).slice().sort((a, b) => b.length - a.length);
  for (const sp of sps) { if (t.indexOf(' ' + V2.vxNorm(sp)) >= 0) { r.sp = sp; break; } }
  if (/\bmarcassin|bete rousse|jeune\b/.test(t)) r.sexe = 'jeune'; else if (/\b(femelle|laie|chevre|brebis|chevrette)\b/.test(t)) r.sexe = 'femelle'; else if (/\b(male|malle|brocard|bouc|belier|vieux|solitaire)\b/.test(t)) r.sexe = 'male';
  let m = t.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogrammes?)\b/); if (m) r.poids = m[1];
  m = t.match(/\bposte\s*(?:n\s*°|numero|n°)?\s*([a-z]?\d+[a-z]?|[a-z]+\d*)/); if (m) r.poste = m[1];
  m = t.match(/\b(?:bague|bracelet)\s*(?:n\s*°|numero|n°)?\s*((?:[a-z]{1,4}\s?)?\d[\d -]*)/); if (m) r.bague = m[1].trim().replace(/[\s-]+$/, '').replace(/\s+/g, '').toUpperCase();
  m = t.match(/(\d+)\s*(m|metre|metres)\b/); if (m) r.dist = m[1];
  if (!r.sp) { const alias = [[/\b(laie|marcassin|solitaire|ragot)\b/, 'Sanglier'], [/\b(brocard|chevrette|chevrillard)\b/, 'Chevreuil'], [/\b(cerf|daguet)\b/, 'Cerf']]; for (const [re, sp] of alias) if (re.test(t)) { const c = sps.find(x => V2.vxNorm(x) === V2.vxNorm(sp)) || (re.source.indexOf('brocard') >= 0 && sps.find(x => /brocard|chevrette|chevrillard/i.test(x))); if (c) { r.sp = c; break; } } }
  m = t.match(/\b(?:tireur|tire par|par)\s+([a-z-]{2,20})/); if (m) r.tireur = m[1];
  return r;
};
V2.vxResume = r => [r.sp, r.sexe === 'male' ? 'mâle' : r.sexe === 'femelle' ? 'femelle' : r.sexe === 'jeune' ? 'jeune' : '', r.poids ? r.poids + ' kg' : '', r.poste ? 'poste ' + r.poste : '', r.bague ? 'bague ' + r.bague : '', r.dist ? r.dist + ' m' : '', r.tireur ? 'tireur ' + r.tireur : ''].filter(Boolean).join(' · ');
V2.vxDispo = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition || (window.MediaRecorder && navigator.mediaDevices));
V2.vxIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="22"/></svg>';
// la feuille d'écoute : texte modifiable, puis « Remplir »
V2.vxOuvrir = (especes, appliquer) => {
  V2._vx = { especes, appliquer }; const ok = V2.vxDispo();
  const d = V2.ocrFeuille(`<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b class="font-display" style="flex:1;font-size:18px;color:#13251e">Dire le prélèvement</b><button type="button" class="btn btn-soft" style="min-width:44px;min-height:44px;border-radius:99px" aria-label="Fermer" onclick="V2.vxStop();document.getElementById('ocr-f').remove()">✕</button></div>
    <div style="font-size:12.5px;color:#4B5B54;margin-bottom:8px">Par exemple : « Sanglier mâle, 80 kilos, poste 12, bague 1042, à 40 mètres ».${ok ? '' : '<br><b>Touche la case, puis le micro du clavier pour dicter.</b>'}</div>
    ${ok ? `<button type="button" id="vx-mic" class="vx-mic" onclick="V2.vxEcoute()" aria-label="Parler">${V2.vxIco}<span>Toucher pour parler</span></button>` : ''}
    <textarea id="vx-txt" class="in text-base" rows="2" style="margin-top:8px" placeholder="Ce que tu as dit apparaît ici" oninput="V2.vxMaj()"></textarea>
    <div id="vx-res" style="font-size:13px;font-weight:700;color:#153b2e;min-height:20px;margin:8px 2px"></div>
    <button type="button" class="btn w-full py-3 text-base" onclick="V2.vxRemplir()">Remplir le formulaire</button>`);
  if (ok) setTimeout(V2.vxEcoute, 250); else setTimeout(() => { const x = document.getElementById('vx-txt'); if (x) x.focus(); }, 200);
  return d;
};
V2.vxMaj = () => { const x = document.getElementById('vx-txt'), r = document.getElementById('vx-res'); if (!x || !r) return; const a = V2.vxAnalyse(x.value, V2._vx && V2._vx.especes); const t = V2.vxResume(a); r.textContent = t ? 'Compris : ' + t : (x.value.trim() ? 'Je n’ai pas reconnu d’espèce, de poids ou de poste.' : ''); };
V2.vxStop = () => { try { V2._vxRec && V2._vxRec.abort(); } catch (e) {} V2._vxRec = null; const b = document.getElementById('vx-mic'); if (b) b.classList.remove('on'); };
V2.vxEcoute = () => {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return; V2.vxStop();
  const rec = new R(); V2._vxRec = rec; rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
  const b = document.getElementById('vx-mic'), x = document.getElementById('vx-txt'); if (b) { b.classList.add('on'); b.querySelector('span').textContent = 'J’écoute…'; }
  const base = x ? x.value.trim() : '';
  rec.onresult = ev => { let s = ''; for (let i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; if (x) { x.value = (base ? base + ' ' : '') + s; V2.vxMaj(); } };
  rec.onerror = ev => { const e = String(ev && ev.error || ''); if (b) { b.classList.remove('on'); b.querySelector('span').textContent = 'Toucher pour parler'; }
    if (/not-allowed|service-not-allowed/.test(e)) { const m = document.getElementById('vx-res'); if (m) m.textContent = 'Le micro n’est pas autorisé pour l’appli. Utilise le micro du clavier dans la case ci-dessus.'; if (x) x.focus(); }
    else if (/network/.test(e)) { const m = document.getElementById('vx-res'); if (m) m.textContent = 'Pas de réseau pour la reconnaissance : utilise le micro du clavier dans la case.'; if (x) x.focus(); } };
  rec.onend = () => { if (b) { b.classList.remove('on'); b.querySelector('span').textContent = 'Toucher pour parler'; } V2._vxRec = null; };
  try { rec.start(); } catch (e) { if (x) x.focus(); }
};
V2.vxRemplir = () => { const x = document.getElementById('vx-txt'); const a = V2.vxAnalyse(x ? x.value : '', V2._vx && V2._vx.especes); if (!V2.vxResume(a)) return alert('Je n’ai rien reconnu. Redis par exemple : « Sanglier mâle 80 kilos poste 12 ».'); V2.vxStop(); const f = document.getElementById('ocr-f'); if (f) f.remove(); try { V2._vx.appliquer(a); V2.toast && V2.toast('✓ Rempli : ' + V2.vxResume(a) + ' — vérifie puis enregistre'); } catch (e) {} };
// --- déclaration de tir (battue)
V2.vxBattue = prefix => {
  const sel = document.getElementById(prefix + 'sp'), tous = aniListe().map(x => x[0]); let sps = sel ? [...sel.options].map(o => o.value) : [];
  V2.vxOuvrir([...new Set(sps.concat(tous))].concat(['Chevreuil']), a => {
    let sp = a.sp; if (sp === 'Chevreuil') sp = a.sexe === 'femelle' ? 'Chevrette' : a.sexe === 'jeune' ? 'Chevrillard' : 'Brocard'; if (sp === 'Cerf' && a.sexe === 'femelle' && tous.includes('Biche')) sp = 'Biche'; if (sp === 'Cerf' && a.sexe === 'jeune' && tous.includes('Faon')) sp = 'Faon';
    /* v581 : l'animal dit n'est pas au plan de la zone. Le chef peut le noter ; le chasseur est prévenu (jamais « Sanglier » laissé par défaut sans rien dire) */
    if (sp && sel && !sps.includes(sp)) { if (isChiefAuthenticated() && V2.kfTout) { V2.kfTout(prefix); sps = [...sel.options].map(o => o.value); } else return alert(sp + ' : cet animal n’est pas au plan de chasse de cette zone. Préviens le chef, il peut le noter.'); }
    if (sp && sel && sps.includes(sp)) { sel.value = sp; try { kfSync(prefix); } catch (e) {} }
    const w = document.getElementById(prefix + 'w'); if (w && a.poids) w.value = a.poids;
    const br = document.getElementById(prefix + 'br'); if (br && a.bague) br.value = a.bague;
    const ps = document.getElementById(prefix + 'p'); if (ps && a.poste && !ps.disabled) { const o = [...ps.options].find(o => { const p = (s.postes || []).find(x => String(x.id) === o.value); return p && V2.vxNorm(String(p.numero || p.nom || '')).replace(/^poste\s*/, '') === a.poste; }); if (o) { ps.value = o.value; ps.dispatchEvent(new Event('change', { bubbles: true })); } }
    const hs = document.getElementById(prefix + 'h'); if (hs && a.tireur && !hs.disabled) { const o = [...hs.options].find(o => o.value && V2.vxNorm(o.textContent).split(/\s+/).includes(a.tireur)); if (o) { hs.value = o.value; hs.dispatchEvent(new Event('change', { bubbles: true })); } }
  });
};
// --- Carnet d'Or
V2.vxCarnet = () => {
  V2.vxOuvrir(V2.apSp.filter(x => x !== 'Autre'), a => {
    const A = V2.ap, x = A.draft; if (!x) return; x.prise = true; if (!x.prises || !x.prises.length) x.prises = [V2.apAnimal()]; const i = Math.min(x.act || 0, x.prises.length - 1), an = { ...x.prises[i] };
    if (a.sp) an.sp = a.sp; const cats = V2.apCat[an.sp] || [];
    if (a.sexe && cats.length) { const c = a.sexe === 'male' ? cats[0] : a.sexe === 'femelle' ? cats[1] : cats[2]; if (c) an.sexe = c; }
    if (a.poids) an.poids = a.poids; if (a.dist) an.dist = a.dist; if (a.bague) an.bracelet = a.bague;
    if (a.poste) x.note = ((x.note || '') + (x.note ? ' · ' : '') + 'Poste ' + a.poste).slice(0, 500);
    x.prises[i] = an; V2.apRedraw ? V2.apRedraw() : V2.apDraw();
  });
};
// boutons micro posés dans les formulaires
V2.vxBoutons = () => {
  try {
    document.querySelectorAll('form[onsubmit^="submitKillForm"]').forEach(f => { if (f.querySelector('.vx-btn')) return; const m = (f.getAttribute('onsubmit') || '').match(/submitKillForm\(event,'([^']*)'\)/); const p = m ? m[1] : ''; const b = document.createElement('button'); b.type = 'button'; b.className = 'vx-btn'; b.innerHTML = V2.vxIco + '<span>Dire le prélèvement</span>'; b.onclick = () => V2.vxBattue(p); f.insertBefore(b, f.firstChild); });
    const box = document.getElementById('ap-box'); if (box && V2.ap && V2.ap.view === 'form' && !box.querySelector('.vx-btn')) { const an = box.querySelector('[data-an="bracelet"]'); if (an) { const b = document.createElement('button'); b.type = 'button'; b.className = 'vx-btn'; b.innerHTML = V2.vxIco + '<span>Dire le prélèvement</span>'; b.onclick = V2.vxCarnet; const h = box.firstElementChild; if (h && h.nextSibling) box.insertBefore(b, h.nextSibling); else box.appendChild(b); } }
  } catch (e) {}
};
new MutationObserver(ms => { if (V2._vxT) return; if (!ms.some(m => m.addedNodes && m.addedNodes.length)) return; V2._vxT = requestAnimationFrame(() => { V2._vxT = 0; V2.vxBoutons(); }); }).observe(document.body, { childList: true, subtree: true });

// ===================== v403 : vue réalité augmentée au poste =====================
// La caméra montre le paysage ; par-dessus : horizon qui suit l'inclinaison, règle de cap, postes occupés (photo + nom),
// habitations, routes et local de chasse avec leur distance, bandes rouges des angles interdits (règle des 30°).
V2.bsIncl = e => { if (typeof e.beta === 'number') V2.bs.beta = V2.bs.beta == null ? e.beta : V2.bs.beta + (e.beta - V2.bs.beta) * .3; };
(() => {
  const o0 = V2.bsOpen, c0 = V2.bsClose;
  V2.bsOpen = async (mode) => { if (mode) V2.bs.mode = mode; const r = await o0(); try { window.addEventListener('deviceorientation', V2.bsIncl, true); } catch (e) {} if (mode === 'cam' && V2.bs.mode !== 'cam') V2.bsMode('cam'); return r; };
  V2.bsClose = () => { try { window.removeEventListener('deviceorientation', V2.bsIncl, true); } catch (e) {} return c0(); };
})();
V2.BS_ICO = {
  poste: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  maison: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  route: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3L5 21M16 3l3 18M12 4v3M12 11v3M12 18v2"/></svg>'
};
V2.bsDistTxt = d => d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m';
V2.bsAr = (cibles, cap) => {
  const ar = document.getElementById('bs-ar'); if (!ar) return; const W = ar.clientWidth || innerWidth, H = ar.clientHeight || innerHeight, esc = V2.esc;
  const FOV = W > H ? 66 : 50, VFOV = W > H ? 40 : 66; // champ de vue moyen d'un appareil photo de téléphone
  if (cap == null) { ar.innerHTML = '<div class="ar-msg">Tourne doucement le téléphone… la boussole cherche le nord.</div>'; return; }
  const beta = V2.bs.beta == null ? 90 : V2.bs.beta, hz = H / 2 + (beta - 90) / VFOV * H; // ligne d'horizon
  let h = '';
  // bandes rouges des angles interdits
  cibles.forEach(c => { const e = V2.geo.ecart(c.cap, cap); if (Math.abs(e) > FOV / 2 + V2.ANGLE) return; const x1 = W / 2 + (e - V2.ANGLE) / FOV * W, x2 = W / 2 + (e + V2.ANGLE) / FOV * W; h += `<div class="bs-band" style="left:${Math.max(0, x1)}px;width:${Math.max(0, Math.min(W, x2) - Math.max(0, x1))}px"></div>`; });
  // horizon
  if (hz > -20 && hz < H + 20) h += `<div class="ar-hz" style="top:${hz}px"></div>`;
  // règle de cap
  let reg = ''; for (let a = Math.ceil((cap - FOV / 2) / 5) * 5; a <= cap + FOV / 2; a += 5) { const x = W / 2 + V2.geo.ecart(a, cap) / FOV * W, aa = (a % 360 + 360) % 360, card = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' }[aa]; reg += `<span class="ar-tick${aa % 15 ? '' : ' g'}" style="left:${x}px">${card ? `<b${aa === 0 ? ' class="n"' : ''}>${card}</b>` : (aa % 15 ? '' : aa)}</span>`; }
  h += `<div class="ar-regle">${reg}<i class="ar-cap">${Math.round(cap)}°</i></div>`;
  // étiquettes, les plus proches devant ; empilées pour ne pas se chevaucher
  const vis = cibles.map(c => ({ ...c, e: V2.geo.ecart(c.cap, cap) })).filter(c => Math.abs(c.e) <= FOV / 2 + 3).sort((a, b) => b.d - a.d), pris = [];
  vis.forEach(c => {
    const x0 = W / 2 + c.e / FOV * W, x = Math.max(86, Math.min(W - 86, x0)); let y = hz - 46 - Math.max(0, 60 - c.d / 20); // plus c'est loin, plus c'est près de l'horizon
    while (pris.some(p => Math.abs(p[0] - x) < 120 && Math.abs(p[1] - y) < 40)) y -= 42; pris.push([x, y]);
    const dans = Math.abs(c.e) < V2.ANGLE, av = c.k === 'poste' && c.hid && V2.pfAv ? V2.pfAv(c.hid, 26, c.qui) : '';
    h += `<div class="ar-tag ${c.k}${dans ? ' dans' : ''}" style="left:${x}px;top:${y}px"><span class="ar-i">${av || V2.BS_ICO[c.k] || ''}</span><span class="ar-t"><b>${esc(c.k === 'poste' && c.qui ? c.qui : c.nom)}</b><small>${esc(c.k === 'poste' && c.qui ? c.nom + ' · ' : '')}${V2.bsDistTxt(c.d)}</small></span><i class="ar-pied" style="height:${Math.max(8, hz - y - 30)}px;margin-left:${Math.round(x0 - x)}px"></i></div>`;
  });
  // ce qui est hors du champ : petites flèches sur les côtés
  const g = cibles.filter(c => V2.geo.ecart(c.cap, cap) < -FOV / 2 - 3).length, d = cibles.filter(c => V2.geo.ecart(c.cap, cap) > FOV / 2 + 3).length;
  if (g) h += `<div class="ar-cote g">‹ ${g}</div>`; if (d) h += `<div class="ar-cote d">${d} ›</div>`;
  h += '<div class="bs-mire"></div>';
  if (V2.bs.acc && V2.bs.acc > 40) h += `<div class="ar-msg bas">GPS peu précis (± ${V2.bs.acc} m) : distances approximatives.</div>`;
  ar.innerHTML = h;
};
// accès direct à la vue caméra
V2.arOuvrir = () => V2.bsOpen('cam');
// petit bouton en relief « vue caméra », à côté de la boussole (accueil chasseur et chef)
(() => { const i0 = V2.bsIco; V2.bsIco = () => `<span class="bs-duo">${i0()}<button type="button" class="bs-ico ar-ico" onclick="V2.arOuvrir()" aria-label="Vue caméra au poste (réalité augmentée)" title="Vue caméra au poste"><span class="bs-ico-f"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#153b2e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V6a2 2 0 0 1 2-2h2M17 4h2a2 2 0 0 1 2 2v2M21 16v2a2 2 0 0 1-2 2h-2M7 20H5a2 2 0 0 1-2-2v-2"/><path d="M12 7l-3.5 6h7z" fill="#dc2626" stroke="#dc2626"/><circle cx="12" cy="16.5" r="1.2" fill="#153b2e"/></svg></span></button></span>`; })();


// v404 : « Dessiner la zone sur la carte » depuis la liste des zones : ouvre le tracé guidé, nom et couleur déjà remplis
V2.zoneDessiner = (nom, col) => {
  try { if (typeof subTabs !== 'undefined') subTabs.territoire = 'map'; go('territoire'); } catch (e) {}
  setTimeout(() => { try { activateMapTool('zone'); const n = document.getElementById('mt-z-nom'), c = document.getElementById('mt-z-col'); if (n) n.value = nom || ''; if (c && col) { if (![...c.options].some(o => o.value === col)) c.add(new Option('Couleur choisie', col)); c.value = col; } V2.zdBar && V2.zdBar(); } catch (e) {} }, 250);
};

// v405 : chez le chef, « Postes & Zones » s'ouvre depuis la Carte (l'onglet du bas laisse la place au Chat)
(() => { try { const s0 = setSubTab; setSubTab = function (section, sub) { try { if (section === 'territoire' && sub === 'posts' && isChiefAuthenticated() && typeof ChiefConsole !== 'undefined') { ChiefConsole.setTab('zones'); return; } } catch (e) {} return s0.apply(this, arguments); }; } catch (e) {} })();

