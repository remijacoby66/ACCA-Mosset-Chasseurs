/* ===== v552 : LE MENU DU BAS =====
   Chasseur : Saison, Carte, Accueil, Chat, Carnet d'Or (04-1, TABS). Chef : Carnet, Carte, Accueil, Chat, Équipe (05-1, updateChefBottomNav). Carte, Accueil et Chat sont à la même place pour tous.
   Les Réglages : toucher sa photo en haut, puis « Réglages ». Mon compte et Réglages sont deux pages côte à côte, avec les mêmes deux boutons en haut. */
V2.reglOuvrir = () => { if (isChiefAuthenticated()) ChiefConsole.setTab('regl'); else go('reglages'); };
V2.cptSeg = r => `<div class="cpt-seg"><button type="button" aria-pressed="${!r}" onclick="openTopAccount()">Mon compte</button><button type="button" aria-pressed="${!!r}" onclick="V2.reglOuvrir()">Réglages</button></div>`;
(() => { const r0 = rPut; rPut = function (el, html) { try { if (el && typeof html === 'string' && html) { if (el.id === 'v-reglages') html = V2.cptSeg(true) + html; } } catch (e) {} return r0.call(this, el, html); }; })();
{ const c0 = V2.pfCarte; V2.pfCarte = function () { const h = c0.apply(this, arguments); return h && V2.cptSeg(false) + h; }; } /* Mon compte : au-dessus de la carte de profil */
/* une seule fois par téléphone : une petite bulle montre où sont passés les Réglages (elle part dès qu'on la touche ou qu'on touche sa photo) */
V2.cptAide = () => { const vu = () => { try { return localStorage.getItem('acca_menu_552'); } catch (e) { return '1'; } }, ph = document.querySelector('#main-hdr [onclick="openTopAccount()"]'); let b = document.getElementById('cpt-aide');
  const libre = !vu() && ph && ph.offsetParent && V2.moi && V2.moi() && typeof tab !== 'undefined' && tab === 'accueil' && !V2.swOverlay() && !document.querySelector('#onb,#v2-alert,#bc,#loc') && !document.body.classList.contains('cdo-ouvert');
  if (!libre) { if (b) b.remove(); return; } if (b) return;
  b = document.createElement('button'); b.type = 'button'; b.id = 'cpt-aide'; b.innerHTML = '<b>Tes Réglages sont ici</b><span>Touche ta photo pour les ouvrir.</span><em>J’ai compris</em>'; const r = ph.getBoundingClientRect(); b.style.top = Math.round(r.bottom + 12) + 'px'; b.style.right = Math.max(8, Math.round(innerWidth - r.right - 46)) + 'px'; b.style.setProperty('--px', Math.round(innerWidth - r.left - r.width / 2 - Math.max(8, innerWidth - r.right - 46) - 9) + 'px'); b.onclick = V2.cptAideVu; document.body.appendChild(b); };
V2.cptAideVu = () => { try { localStorage.setItem('acca_menu_552', '1'); } catch (e) {} const b = document.getElementById('cpt-aide'); if (b) b.remove(); };
(() => { const c0 = openTopAccount; openTopAccount = function () { V2.cptAideVu(); return c0.apply(this, arguments); }; setInterval(() => { try { V2.cptAide(); } catch (e) {} }, 1500); })();
