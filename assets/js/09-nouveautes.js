/* 09-nouveautes.js : le nouveau code va ici, à la fin (il passe après tous les autres fichiers, donc il peut envelopper n'importe quelle fonction). */

/* v481 : la place vide à gauche de la météo, en haut de l'accueil, reçoit Présent / Absent (chasseur) ou « Déclarer un prélèvement » en plus petit (chef) */
V2.heroRemonter = () => { try { const acc = document.getElementById('v-accueil'); if (!acc) return; const bj = acc.querySelector('.cdo-hero .hrow .bj'); if (!bj || bj.querySelector('.ac-seg,.ac-tir2')) return;
  const seg = acc.querySelector('.ac-chips .ac-seg'); if (seg) { bj.appendChild(seg); bj.classList.add('he-seg'); return; }
  const tir = acc.querySelector('.ac-wrap > .ac-actions > .ac-tir2'); if (tir && V2.estChef() && tir.parentNode.children.length === 1) { const w = tir.closest('.ac-wrap'); bj.appendChild(tir); bj.classList.add('he-tir'); if (w && !w.querySelector('button')) w.remove(); } } catch (e) {} };
(() => { let mo = null; const arm = () => { const acc = document.getElementById('v-accueil'); if (!acc || acc._heMo) return; acc._heMo = 1; mo = new MutationObserver(() => V2.heroRemonter()); mo.observe(acc, { childList: true, subtree: true }); V2.heroRemonter(); }; arm(); setInterval(arm, 3000); })();

