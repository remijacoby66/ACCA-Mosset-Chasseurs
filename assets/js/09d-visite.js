/* ===== v523 : visite guidée. Elle éclaire les vrais boutons de l'appli, un par un. Rien n'est déclenché : on montre seulement. =====
   Une étape : { t: titre, p: texte, aller: () => ouvre l'écran, sel: bouton à éclairer (ou fonction), sans: texte quand le bouton n'est pas là, notif, perso }
   Sous #modal (2600) : une alerte ou une fenêtre passe toujours devant. */
V2.VIS = null;
V2.visAccueil = () => go('accueil');
V2.visBt = (re, dans) => [...document.querySelectorAll((dans || 'body') + ' button')].find(b => b.offsetParent && re.test(b.textContent || '')) || null;
V2.visNav = re => V2.visBt(re, '#nav');
V2.onbSlides = role => {
  const me = V2.me(), pre = me && (me.prenom || hn(me)) ? ' ' + V2.esc(me.prenom || hn(me)) : '', A = V2.visAccueil, chef = role === 'chef';
  const inst = (V2.isApp && !V2.isApp()) ? [{ ic: '📱', t: 'Installe l’appli', p: V2.isIos && V2.isIos() ? 'Dans Safari, touche <b>Partager</b>, puis <b>« Sur l’écran d’accueil »</b>. Ensuite, ouvre toujours Carnet d’Or avec son icône.' : 'Touche <b>« Installer »</b> dans le bandeau du haut, ou menu ⋮ › <b>Installer l’application</b>. Ensuite, ouvre toujours Carnet d’Or avec son icône.' }] : [];
  const notif = { ic: '🔔', t: 'Active les notifications', notif: true, p: chef ? 'Tu es prévenu des présences, des tirs déclarés et des demandes d’inscription. Tu choisis lesquelles dans <b>Réglages › Mon téléphone › Navigation &amp; notifications</b>.' : 'Très important : c’est comme ça que tu reçois ton poste et les alertes de sécurité, comme STOP TIR.' };
  const hors = { ic: '🏔️', t: 'Pas de réseau là-haut ?', aller: A, sel: '#main-hdr [onclick="openTopAccount()"]', p: 'Présence, signature et tirs partent dès que le téléphone capte. Avant de monter, télécharge la carte en wifi : <b>touche ta photo en haut, puis Réglages › Mon téléphone › Carte hors réseau</b>.' };
  const carnetOr = { ic: '📖', t: 'Mon Carnet d’Or', aller: A, sel: () => V2.visNav(/Carnet d/) || document.querySelector('#v-accueil button[onclick*="V2.apOpen()"]'), p: 'Tes prises, tes photos, tes papiers et le livre de ta saison. Personne d’autre ne peut le lire. Avec ton adresse mail, tu le retrouves sur un autre téléphone.' };
  const chat = { ic: '💬', t: 'Le chat', aller: A, sel: () => V2.visNav(/Chat/), p: 'Écris à toute l’équipe, à un groupe ou à un seul chasseur. Tu peux envoyer une photo, un message au micro ou un sondage.' };
  const flair = { ic: '✨', t: 'Flair IA', aller: A, sel: '#v-accueil .ia-home', p: chef ? 'Pose une question, ou parle au micro : il répond et t’aide à écrire tes messages.' : 'Une question sur la chasse ou sur l’appli ? Écris-la, ou parle au micro.' };
  const fin = { ic: '🦌', perso: true, t: 'À toi de jouer', p: 'Tu peux revoir cette visite quand tu veux : <b>ta photo en haut › Réglages › Aide</b>.<br>Et si tu veux, choisis ton personnage.' };
  if (chef) return [
    { ic: '🦌', perso: true, t: 'Bienvenue' + pre, p: 'Je te montre ton espace chef de battue. Deux minutes, et tu peux passer quand tu veux.' }, ...inst, notif,
    { ic: '👥', t: '1. Ton équipe', aller: () => ChiefConsole.setTab('equipe'), sel: () => V2.visBt(/Ajouter un chasseur/) || V2.visNav(/Équipe/), p: 'Ajoute tes chasseurs ici. Les demandes d’inscription arrivent en haut de cette page : accepte-les.<br><b>Nommer un chef :</b> touche le nom du chasseur, puis change son rôle.' },
    { ic: '🗺', t: '2. Zones et postes', aller: A, sel: '#v-accueil [data-v="carte"]', p: 'Dans <b>Carte</b>, dessine tes zones de battue et place les postes. À faire une seule fois, avant la saison.' },
    { ic: '🏷️', t: '3. Plan de chasse', aller: A, sel: '#v-accueil .np-bagh, #v-accueil [data-v="plan"]', p: 'Entre tes bagues et tes attributions. L’appli compte toute seule ce qu’il reste.' },
    { ic: '📋', t: '4. Préparer la battue', aller: () => { V2.npCarnet(); }, sel: '.np-rubl>button', p: 'Dans le <b>Carnet</b>, touche une ligne pour la remplir. Une coche verte : c’est fait. Pointe aussi les présents et demande les signatures.' },
    { ic: '✅', t: '5. Publier', aller: () => { V2.npCarnet(); }, sel: () => V2.visBt(/Enregistrer/), p: 'Tant que tu n’as pas touché <b>Enregistrer et publier</b>, c’est un brouillon : personne ne le voit. Après, chacun voit son poste.' },
    { ic: '🏠', t: 'Le local', aller: A, sel: '#v-accueil .loc-tuile', p: 'La même battue, mais en 3D : qui est là, qui a signé, qui a quel poste. Tu peux tout préparer d’ici.' },
    { ic: '🎖', t: 'Pendant la battue', aller: A, sel: '#v-accueil .np-cmd', p: '<b>Commandement</b> envoie début et fin de traque, et montre qui a reçu. <b>STOP TIR</b> : reste appuyé une seconde, c’est parti.' },
    { ic: '📄', t: 'Historique et bilans', aller: A, sel: '#v-accueil [data-v="historique"]', p: 'Retrouve toutes les battues, et fais un bilan à imprimer ou en PDF : par jour, semaine, mois ou saison.' },
    chat, carnetOr, flair, hors, fin
  ];
  return [
    { ic: '🦌', perso: true, t: 'Bienvenue' + pre, p: 'Je te montre l’essentiel de Carnet d’Or. Deux minutes, et tu peux passer quand tu veux.' }, ...inst, notif,
    { ic: '✋', t: '1. Dis que tu es là', aller: A, sel: () => { return document.querySelector('#v-accueil .np-pas .np-gros') || document.querySelector('#v-accueil .np-pas h2') || document.querySelector('#v-accueil .np-cl button'); }, p: 'Touche <b>Je suis présent</b>, à la maison ou en arrivant. Le chef est prévenu et peut te donner un poste. Cette carte te dit toujours quoi faire ensuite.' },
    { ic: '✍️', t: '2. Signe les consignes', aller: A, sel: '#v-accueil .l1-s', p: 'Lis-les, puis signe. Il faut signer le matin <b>et</b> l’après-midi, et de nouveau si le chef les change.' },
    { ic: '🎯', t: '3. Regarde ton poste', aller: A, sel: () => { return document.querySelector('#v-accueil .np-trois') || document.querySelector('#v-accueil .mb-n') || document.querySelector('#v-accueil .np-proch'); }, p: 'Dès que le chef publie, <b>Ma battue</b> affiche ton poste, l’heure de traque et la carte. Une fois arrivé, touche <b>Je suis en place</b>.' },
    { ic: '🔴', t: '4. Au poste', aller: A, sel: '#v-accueil .bc-entree', p: '<b>Mode battue</b> : de gros boutons faciles à toucher dehors, avec ton poste, le vent, l’alerte <b>Promeneur en vue</b> et le <b>112</b> avec ta position. Il apparaît sur l’accueil quand la battue est prête.' },
    { ic: '🐗', t: '5. Tu as tiré ?', aller: A, sel: '#v-accueil .ac-tir2', p: 'Touche <b>Déclarer un tir</b>, choisis l’animal et valide. Le chef le reçoit tout de suite.' },
    { ic: '🗺', t: 'La carte', aller: A, sel: () => V2.visNav(/Carte/), p: 'La zone du jour, les postes et ta position, à plat ou en relief.' },
    { ic: '🏆', t: 'La saison', aller: A, sel: () => V2.visNav(/Saison/), p: 'Le podium, les prélèvements et toutes les battues. Touche un animal, un mois ou une zone pour trier.' },
    { ic: '🏠', t: 'Le local', aller: A, sel: '#v-accueil .loc-tuile', p: 'La cabane de l’équipe en 3D : tu vois qui est là et quel poste il a. Les jours sans chasse, les animaux s’y promènent.' },
    chat, carnetOr, flair, hors, fin
  ];
};
V2.visFin = () => { const v = V2.VIS; if (!v) return; V2.VIS = null; clearInterval(v.h); window.removeEventListener('resize', v.r); v.o.remove(); };
V2.onbShow = role => {
  V2.visFin(); const key = 'cdo_onb_v1_' + role, L = V2.onbSlides(role), o = document.createElement('div'); o.id = 'cdo-onb'; o.innerHTML = '<div class="vis-f"></div><div class="vis-c" role="dialog" aria-modal="true" aria-label="Visite guidée"></div>'; document.body.appendChild(o);
  const F = o.firstChild, C = o.lastChild, v = V2.VIS = { o, i: 0, L, n: 0 };
  const finir = () => { try { localStorage.setItem(key, String(Date.now())); } catch (e) {} V2.visFin(); try { go('accueil'); } catch (e) {} };
  const cible = () => { const x = L[v.i]; if (!x.sel) return null; let e = null; try { e = typeof x.sel === 'function' ? x.sel() : document.querySelector(x.sel); } catch (z) {} return e && e.offsetParent && e.getBoundingClientRect().width > 4 ? e : null; };
  /* le trou de lumière suit le bouton, même si l'écran se redessine */
  const placer = () => {
    if (V2.VIS !== v) return; const e = cible(), H = window.innerHeight, h = C.offsetHeight; if (!e) { F.className = 'vis-f nu'; F.style.cssText = ''; C.style.top = Math.max(12, (H - h) / 2) + 'px'; return; }
    const r = e.getBoundingClientRect(), m = 6, y0 = Math.max(4, r.top - m), y1 = Math.min(H - 4, r.bottom + m, y0 + H * .46); F.className = 'vis-f'; F.style.cssText = `left:${Math.max(3, r.left - m)}px;top:${y0}px;width:${Math.min(window.innerWidth - 6, r.width + 2 * m)}px;height:${Math.max(20, y1 - y0)}px`;
    const bas = y1 + 14, haut = y0 - 14 - h; C.style.top = (bas + h <= H - 10 ? bas : haut >= 10 ? haut : y0 > H / 2 ? 10 : H - h - 10) + 'px';
  };
  const dessiner = async () => {
    const n = ++v.n, x = L[v.i], der = v.i === L.length - 1; C.classList.remove('la'); let nb = '';
    if (x.notif) { let on = false; try { on = await V2.pushIsOn(); } catch (e) {} if (n !== v.n) return; nb = on ? '<div class="vis-ok">✓ C’est déjà fait sur ce téléphone</div>' : '<button type="button" data-onb="notif" class="vis-n">🔔 Activer les notifications</button>'; }
    if (x.aller) { try { x.aller(); } catch (e) {} await new Promise(k => setTimeout(k, 260)); if (n !== v.n || V2.VIS !== v) return; }
    const e = cible(); if (e && !e.closest('#nav')) { try { e.scrollIntoView({ block: 'center' }); } catch (z) {} }
    let fig = ''; if (x.perso) { try { const me = V2.me(); fig = me && V2.persoFig ? V2.persoFig(me.id) : ''; } catch (z) {} }
    if (der && V2.persoChoisir) nb = '<button type="button" data-onb="perso" class="vis-n vis-v">Choisir mon personnage</button>';
    C.innerHTML = `<div class="vis-h"><i style="width:${Math.round((v.i + 1) / L.length * 100)}%"></i></div><div class="vis-t">${fig ? `<img src="${fig}" alt="" onerror="this.remove()">` : `<span class="vis-ic" aria-hidden="true">${x.ic}</span>`}<div class="font-display">${x.t}</div>${der ? '' : '<button type="button" data-onb="skip">Passer</button>'}</div><div class="vis-p">${x.p}</div>${nb}<div class="vis-b"><span>${v.i + 1} sur ${L.length}</span>${v.i ? '<button type="button" data-onb="prev">Retour</button>' : ''}<button type="button" data-onb="next" class="ok">${der ? 'C’est parti' : 'Suivant'}</button></div>`;
    placer(); C.classList.add('la'); const b = C.querySelector('.ok'); try { b.focus({ preventScroll: true }); } catch (z) {} setTimeout(placer, 350);
  };
  o.addEventListener('click', async e => { e.stopPropagation(); const b = e.target.closest('[data-onb]'); if (!b) return; const a = b.dataset.onb;
    if (a === 'skip') return finir(); if (a === 'next') { if (v.i >= L.length - 1) return finir(); v.i++; return dessiner(); } if (a === 'prev') { if (v.i) v.i--; return dessiner(); }
    if (a === 'perso') { finir(); return V2.persoChoisir(); }
    if (a === 'notif') { b.disabled = true; b.textContent = 'Activation…'; try { await V2.pushEnable(); } catch (x) {} if (V2.VIS === v) dessiner(); } });
  for (const k of ['touchstart', 'touchmove', 'touchend', 'wheel']) o.addEventListener(k, e => { e.stopPropagation(); if (k !== 'touchstart' && k !== 'touchend' && !e.target.closest('.vis-c') && e.cancelable) e.preventDefault(); }, { passive: false });
  v.r = placer; window.addEventListener('resize', placer); v.h = setInterval(placer, 400); dessiner();
};
/* le bouton est visible tout de suite dans Réglages › Aide, sans rien déplier */
{ const f0 = V2.aideCard; V2.aideCard = () => { const chef = typeof isChiefAuthenticated === 'function' && isChiefAuthenticated();
  return `<div class="space-y-3"><div class="sheet vis-a"><div><b class="font-display">Visite guidée</b><span>Deux minutes pour voir où tout se trouve.</span></div><button type="button" onclick="V2.onbShow('${chef ? 'chef' : 'chasseur'}')" class="btn">Commencer</button></div>` + f0().replace(/<button type="button" onclick="V2\.onbShow[^>]*>[^<]*<\/button>/, '') + '</div>'; }; }
V2.AIDE = [
  ['Où sont les Réglages ?', 'Touche ta photo, en haut à droite, puis <b>Réglages</b>. À côté, il y a <b>Mon compte</b>.'],
  ['Je n’ai pas reçu mon poste ou la notification', 'Va dans <b>Réglages › Mon téléphone › Navigation &amp; notifications</b> et active-les. Même sans notification, ton poste s’affiche sur l’accueil dès que le chef publie la battue.'],
  ['Choisir mes notifications', 'Va dans <b>Réglages › Mon téléphone › Navigation &amp; notifications</b> : tu allumes ou tu éteins chaque sorte de nouvelle. Les alertes de sécurité et ton poste arrivent toujours. Pour les messages, le réglage est dans le <b>Chat</b>.'],
  ['Déclarer un tir', 'Sur l’accueil ou en Mode battue, touche <b>Déclarer un tir</b>, choisis l’animal et valide. Le chef le reçoit tout de suite, ou dès que le réseau revient.'],
  ['Pourquoi je dois signer encore ?', 'La signature du matin ne compte pas pour l’après-midi. Et si le chef change les consignes, il faut les relire et <b>signer de nouveau</b>.'],
  ['À quoi sert le Mode battue ?', 'C’est l’écran pour le poste : de gros boutons, le vent, ton poste, et l’alerte <b>Promeneur en vue</b> qui prévient toute l’équipe. Il apparaît sur l’accueil quand la battue est prête.'],
  ['Pas de réseau en montagne', 'Ta présence, ta signature et tes tirs partent dès que le téléphone capte. Pour voir la carte sans réseau, télécharge-la avant, en wifi : <b>Réglages › Mon téléphone › Carte hors réseau</b>.'],
  ['Mettre des photos sur mes prélèvements', 'Ouvre <b>Mon Carnet d’Or</b> et touche une prise, une sortie ou une journée de battue : tu peux y ajouter jusqu’à 6 photos, visibles par toi seul. Pour partager une photo avec toute l’équipe, va dans <b>Historique</b>, sous les commentaires de la journée.'],
  ['Qui voit Mon Carnet d’Or ?', 'Personne d’autre que toi. Ni le chef, ni les autres chasseurs, ni l’administrateur ne peuvent le lire.'],
  ['Comment devenir chef de battue ?', 'Dans <b>Créer un compte</b>, choisis « Chef de battue ». L’administrateur, ou un chef de l’équipe, valide ta demande. Tu as déjà un compte chasseur ? Un chef de ton équipe te donne le rôle : dans <b>Équipe</b>, il touche ton nom et change ton rôle.'],
  ['Changer mon personnage', 'Touche <b>Mon compte</b>, en haut de l’écran, puis <b>Personnaliser mon personnage</b> : visage, tenue, carabine…'],
  ['Le local est long à s’ouvrir', 'La première fois, il se télécharge : ouvre-le en wifi. Les fois suivantes, c’est plus rapide.'],
  ['J’ai oublié mon code PIN', 'Sur l’écran de connexion, touche <b>Mot de passe oublié ?</b>. Sinon, demande à ton chef de battue de te donner un nouveau code.'],
  ['L’appli n’a pas la dernière version', 'Ferme complètement l’appli puis rouvre-la, deux fois de suite. La version se lit dans <b>Réglages › Mon téléphone › Mise à jour de l’appli</b>.'],
  ['Installer l’appli sur l’écran d’accueil', 'iPhone : dans Safari, <b>Partager › Sur l’écran d’accueil</b>. Android : <b>Installer</b> dans le bandeau, ou menu ⋮ › Installer l’application.']
];
