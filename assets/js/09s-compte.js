/* 09s-compte.js — essai : « Mon compte » allégé. Mêmes données, mêmes boutons, mêmes fonctions ; seule la présentation change. */
/* L'en-tête d'une rubrique : icône, titre, puis ce qu'elle contient (ou ce qui manque, en orange). */
V2.cptTete = (clic, ico, titre, sous, manque, ouvert, fer) => `<button type="button" class="cpt-t" onclick="${clic}" aria-expanded="${ouvert ? 'true' : 'false'}"><i class="cpt-i">${ico}</i><span class="cpt-n"><b>${titre}</b>${manque ? `<small class="mq">${V2.esc(manque)}</small>` : sous ? `<small>${V2.esc(sous)}</small>` : ''}</span><span class="cpt-f${fer ? ' cr-fer' : ''}">${ouvert ? '▲ Fermer' : ''}</span></button>`;
/* ce qui n'est pas encore rempli dans « Adresse, assurance, timbre et coordonnées » */
V2.cptManque = me => { const l = [['adresse', 'adresse'], ['assurance', 'assurance'], ['validationSaison', 'timbre'], ['telephone', 'téléphone'], ['contactUrgence', 'contact d’urgence']].filter(x => !String(me[x[0]] || '').trim()).map(x => x[1]); return l.length ? 'À renseigner : ' + l.join(', ') : ''; };
/* identifiant, code PIN et adresse mail */
V2.cptAcces = (me, login, pin) => { const e = V2.esc, v = window._pinVu; return `<section class="cpt-a"><h2>Mes accès</h2>
  <div><span>Identifiant</span><b>${e(login || '—')}</b></div>
  <div><span>Code PIN</span><b>${pin ? `<span id="pin-moi">${v ? e(pin) : '••••'}</span> <button type="button" class="pin-oeil" onclick="window._pinVu=!window._pinVu;renderAll();clearTimeout(window._pinT);if(window._pinVu)window._pinT=setTimeout(()=>{window._pinVu=false;renderAll()},15000)">${v ? 'Cacher' : 'Voir'}</button>` : 'Non défini'}</b></div>
  <div><span>Adresse mail</span><b>${e(me.email || '—').replace('@', '<wbr>@')}</b></div></section>`; };
/* le haut de la page : le personnage en pied, le nom une seule fois, et les boutons du profil */
V2.cptHaut = () => { const me = V2.moi(); if (!me) return ''; const e = V2.esc, ph = V2.pfPhoto(me.id), sn = V2.pfSurnom(me.id), fig = V2.persoFig(me.id), ici = isHunterPresentForDate(me, D, SESS), nb = getHunterBattuesHistory(me.id).length, np = getHunterSeasonKills(me).length;
  return `<section class="cpt-h"><div class="cpt-hh"><button type="button" class="cpt-fig" onclick="V2.persoChoisir()" aria-label="Changer de personnage">${fig ? `<img src="${e(fig)}" alt="" draggable="false">` : V2.pfAv(me.id, 92, hn(me))}</button>
    <div class="cpt-q"><h1>${e(me.prenom || '')} <span>${e((me.nom || '').toUpperCase())}</span></h1>${sn ? `<p class="sn">« ${e(sn)} »</p>` : ''}<p>${e(me.role || 'Chasseur')} · ${ici ? 'Présent' : 'Absent'} (${fd(D)})</p>
    <div class="cpt-nb"><div><b>${nb}</b>Battue${nb > 1 ? 's' : ''}</div><div><b>${np}</b>Prélèvement${np > 1 ? 's' : ''}</div></div></div></div>
    <button type="button" class="cpt-p" onclick="V2.persoChoisir()">Personnaliser mon personnage</button>
    <div class="cpt-s"><button type="button" onclick="V2.pfChoisir()">${ph ? 'Changer la photo' : 'Ajouter une photo'}</button><button type="button" onclick="V2.pfSurnomEdit()">${sn ? 'Changer le surnom' : 'Mettre un surnom'}</button>${ph ? '<button type="button" onclick="if(confirm(\'Enlever ta photo ?\'))V2.pfEnregistrer({sansPhoto:true})">Enlever la photo</button>' : ''}</div>
    <p class="cpt-x">Ton personnage te représente partout dans l’appli. Ta photo se voit seulement dans ta fiche.</p></section>`; };
(() => { const c0 = V2.pfCarte; V2.pfCarte = () => { const h = c0(), k = h ? h.indexOf('<div id="cr-mdp"') : -1; return k < 0 ? h : V2.cptHaut() + h.slice(k); }; })();
/* « Mot de passe personnel » et « Personnaliser mon profil » : mêmes lignes que les autres rubriques */
V2.crRub = (k, lbl, titre, coul, corps) => { const o = V2._crOuv[k], i = titre.indexOf(' '); return `<div id="cr-${k}" class="cpt-r">${V2.cptTete(`V2.crBascule('${k}')`, titre.slice(0, i), titre.slice(i + 1), k === 'mdp' ? 'En plus du code PIN' : 'Couleur du cadre, ma fiche', '', o, true)}<div class="cr-c"${o ? '' : ' hidden'}>${corps}</div></div>`; };
(() => { const b0 = V2.crBascule; V2.crBascule = k => { b0(k); const t = document.querySelector('#cr-' + k + ' .cpt-t'); if (t) t.setAttribute('aria-expanded', V2._crOuv[k] ? 'true' : 'false'); }; })();
