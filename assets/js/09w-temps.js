/* ===== v554 : le paysage suit vraiment le temps qu'il fait (paysages/temps) =====
   1. Le même paysage, repeint pour le ciel couvert, la pluie, l'orage, la brume, la neige et la nuit. Une seule image est chargée : celle du temps présent.
   2. Par-dessus, des petites couches qui bougent : pluie sur trois profondeurs, ronds dans la rivière, flocons, brume, éclairs, étoiles, feuilles.
   Batterie : on n'anime que « transform » et « opacity ». Tout s'arrête quand un écran plein cache le paysage.
   Téléphones modestes (perf-lite) : l'image repeinte et une seule couche. « Réduire les animations » : tout est immobile. */
V2.TPS = {
  dir: 'paysages/temps/',
  /* v : paysage debout (900 × 1600) ; h : couché (2240 × 960). Positions en pixels de l'image. */
  v: { w: 900, h: 1600, x: .5, y: .4, eau: [[250, 1290], [340, 1335], [205, 1300], [410, 1395], [470, 1245], [570, 1185], [650, 1130], [455, 1430], [560, 1475], [710, 1500], [640, 1555], [810, 1535]], sol: [[210, 1200], [245, 1392], [310, 1425], [430, 1555], [60, 1440], [412, 1250], [540, 612], [600, 1430], [765, 1395], [350, 1160], [150, 1110], [690, 440]], ciel: [[60, 60], [118, 172], [300, 48], [345, 118], [402, 70], [455, 160], [520, 95], [250, 150], [570, 40], [30, 130], [492, 22], [640, 30]], eclair: [[340, 180, 215], [2, 180, 228]], soleil: [0, 150, 760] },
  h: { w: 2240, h: 960, x: .25, y: .55, eau: [[605, 760], [720, 806], [900, 842], [1060, 858], [1230, 864], [1450, 884], [1690, 898], [590, 728], [840, 672], [1900, 915], [760, 690], [1340, 905]], sol: [[1800, 815], [1600, 860], [335, 840], [355, 685], [1205, 895], [640, 905], [1000, 700], [1400, 760], [500, 780], [1960, 760], [880, 760], [1550, 740]], ciel: [[120, 40], [420, 70], [560, 30], [700, 70], [830, 40], [930, 110], [1060, 60], [1190, 120], [1320, 50], [1450, 70], [1560, 25], [240, 100]], eclair: [[880, 150, 178], [230, 160, 200]], soleil: [0, 60, 900] }
};
/** Le temps à montrer : orage, pluie, neige, brume, couvert, ou le moment de la journée. */
V2.tpsQuoi = () => { const c = V2.wcode(), ph = V2.phase(); return c >= 95 ? 'orage' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'pluie' : [71, 73, 75, 77, 85, 86].includes(c) ? 'neige' : c === 45 || c === 48 ? 'brume' : c === 3 && ph !== 'nuit' ? 'couvert' : ph; };
/** Force de la pluie : 0 bruine, 1 pluie, 2 forte pluie. */
V2.tpsForce = () => { const c = V2.wcode(); return c >= 51 && c <= 57 ? 0 : [65, 67, 82].includes(c) || c >= 95 ? 2 : 1; };
V2.tpsImg = (n, k) => `<i class="${k || ''}" style="background-image:url('${V2.TPS.dir + n}.webp')"></i>`;
V2.tpsCouches = (q, P, lite) => {
  const at = (L, cl, n, dur) => L.slice(0, n).map(([x, y], i) => `<i class="${cl}" style="left:${(x / P.w * 100).toFixed(2)}%;top:${(y / P.h * 100).toFixed(2)}%;animation-delay:-${(i * .618 % 1 * dur).toFixed(2)}s;animation-duration:${(dur * (.8 + .5 * (i * .37 % 1))).toFixed(2)}s"></i>`).join(''), I = V2.tpsImg, ici = !!P, eau = q === 'orage' || q === 'pluie';
  /* sc : posé sur le paysage ; dv : devant, sur tout l'écran */
  let sc = '', dv = '';
  if (eau) {
    if (!lite && ici) sc += I('brume-1', 'tp-b tp-b1') + at(P.eau, 'tp-rond', 12, 1.3) + at(P.sol, 'tp-gte', 10, .9);
    if (q === 'orage' && ici) sc += P.eclair.map(([x, w, h], i) => `<i class="tp-ec tp-ec${i + 1}" style="left:${x / P.w * 100}%;width:${w / P.w * 100}%;height:${h / P.h * 100}%;background-image:url('${V2.TPS.dir}eclair-${i + 1}.webp')"></i>`).join('') + '<i class="tp-fl tp-ec1"></i><i class="tp-fl tp-ec2"></i>';
    dv += `<div class="tp-pl"><i class="p1"></i>${lite ? '' : '<i class="p2"></i>' + (V2.tpsForce() ? '<i class="p3"></i>' : '')}</div>`;
  } else if (q === 'neige') {
    dv += `<div class="tp-ng"><div class="s1"><i class="n1"></i></div>${lite ? '' : '<div class="s2"><i class="n2"></i></div>' + [8, 23, 37, 52, 66, 79, 92].map((x, i) => `<b style="left:${x}%;--t:${8 + i * 5 % 9}px;animation-delay:-${(i * 2.7).toFixed(1)}s;animation-duration:${(7.5 + i * 1.3 % 4).toFixed(1)}s"></b>`).join('')}</div>`;
  } else if (q === 'brume') { sc += I('brume-2', 'tp-b tp-b2') + (lite ? '' : I('brume-1', 'tp-b tp-b3')) + (ici && P === V2.TPS.v ? I('v-brume-av', 'tp-av') : '');
  } else if (q === 'nuit') { if (ici) sc += at(P.ciel, 'tp-et', lite ? 5 : 12, 5) + at(P.eau, 'tp-re', lite ? 0 : 8, 6) + (lite ? '' : '<i class="tp-fi"></i>');
  } else if (q === 'couvert') sc += I('brume-1', 'tp-b tp-b1');
  else { if (ici) sc += `<i class="tp-so" style="left:${P.soleil[0] / P.w * 100}%;top:${P.soleil[1] / P.h * 100}%;width:${P.soleil[2] / P.w * 100}%"></i>` + at(P.eau, 'tp-re or', lite ? 0 : 10, 4.6); if (q === 'aube') sc += I('brume-1', 'tp-b tp-b1'); if (!lite) dv += [14, 41, 68, 88].map((x, i) => `<b class="tp-fe f${i % 2}" style="left:${x}%;animation-delay:-${i * 5.3}s;animation-duration:${17 + i * 3.1}s"><i></i></b>`).join(''); }
  return { sc, dv };
};
V2.tpsPose = () => { const fd = document.getElementById('cdo-fond'), t = fd && fd.querySelector(':scope>.tp'); if (!t) return; const P = V2.TPS[matchMedia('(orientation:portrait)').matches ? 'v' : 'h'], W = fd.clientWidth, H = fd.clientHeight, k = Math.max(W / P.w, H / P.h), sc = t.querySelector('.tp-sc');
  sc.style.cssText = `width:${Math.ceil(P.w * k)}px;height:${Math.ceil(P.h * k)}px;left:${Math.round((W - P.w * k) * P.x)}px;top:${Math.round((H - P.h * k) * P.y)}px`;
  /* la pluie penche avec le vent du moment */
  const v = Number(V2._hw && V2._hw.wind_speed_10m) || 12, a = Math.min(17, 4 + v / 4), r = Math.sin(a * Math.PI / 180); t.style.setProperty('--tp-a', a.toFixed(1) + 'deg'); t.style.setProperty('--tp-x', -Math.ceil(H * r / 2 + 4) + 'px'); t.style.setProperty('--tp-y', -Math.ceil(W * r / 2 + 4) + 'px'); };
V2.tpsPeindre = () => { try {
  const fd = document.getElementById('cdo-fond'); if (!fd || !document.body.classList.contains('cdo-vallee')) return; fd.firstChild.className = 'fx';
  const q = V2.tpsQuoi(), ph = V2.phase(), S = matchMedia('(orientation:portrait)').matches ? 'v' : 'h', lite = document.body.classList.contains('perf-lite'), perso = Boolean(fd._pf), img = !perso && ['couvert', 'pluie', 'orage', 'brume', 'neige', 'nuit'].includes(q) ? S + '-' + q : '';
  const cle = [q, S, lite, perso, ph === 'nuit', ph, V2.tpsForce()].join(); fd.dataset.t = q; let t = fd.querySelector(':scope>.tp');
  if (t && t._cle === cle) { V2.tpsPose(); return; }
  const n = document.createElement('div'); n.className = 'tp tp-' + q + ' f' + V2.tpsForce() + (ph === 'nuit' ? ' tp-n' : ''); n._cle = cle; const P = perso ? null : V2.TPS[S], c = V2.tpsCouches(q, P, lite);
  n.innerHTML = `<div class="tp-sc">${img ? `<i class="tp-im"></i><i class="tp-nu ${ph}"></i>` : ''}<div class="tp-mv">${c.sc}</div></div>${c.dv}`;
  const montre = () => { if (n._mort) return; n.classList.add('on'); [...fd.querySelectorAll(':scope>.tp')].forEach(x => { if (x !== n) { x._mort = true; x.classList.remove('on'); setTimeout(() => x.remove(), 1300); } }); };
  [...fd.querySelectorAll(':scope>.tp')].forEach(x => { if (!x.classList.contains('on')) { x._mort = true; x.remove(); } });
  fd.insertBefore(n, fd.firstChild.nextSibling); V2.tpsPose();
  /* l'image d'abord, le mouvement ensuite ; sans réseau et sans copie, on garde l'ancien paysage teinté et seule la pluie bouge */
  if (img) { const u = V2.TPS.dir + img + '.webp', m = new Image(); m.onload = () => { n.querySelector('.tp-im').style.backgroundImage = `url("${u}")`; montre(); }; m.onerror = () => { n.querySelector('.tp-im').remove(); n.querySelector('.tp-nu').remove(); const av = n.querySelector('.tp-av'); if (av) av.remove(); montre(); n._cle = ''; }; m.src = u; } else requestAnimationFrame(montre);
} catch (e) {} };
{ const p0 = V2.paint; V2.paint = function () { const r = p0.apply(this, arguments); V2.tpsPeindre(); return r; }; const f0 = V2.pfFondAppliquer; V2.pfFondAppliquer = function () { const el = document.getElementById('cdo-fond'), a = el && el._pf, r = f0.apply(this, arguments); if (el && a !== el._pf && (a || el._pf)) V2.tpsPeindre(); return r; }; }
/* un écran plein (Mode battue, local 3D, alerte…) cache le paysage : tout s'arrête */
V2.tpsPause = () => { const fd = document.getElementById('cdo-fond'); if (!fd) return; let c = document.hidden; if (!c) { const W = innerWidth, H = innerHeight; c = [...document.body.children].some(e => { if (e === fd || e.id === 'cdo-splash') return false; const g = getComputedStyle(e); if (g.position !== 'fixed' || g.display === 'none' || g.visibility === 'hidden' || +g.opacity < 1) return false; const r = e.getBoundingClientRect(); return r.width >= W - 2 && r.height >= H - 2 && (/^rgb\(/.test(g.backgroundColor)); }); } fd.classList.toggle('tp-p', c); };
setInterval(() => V2.tpsPause(), 1500); document.addEventListener('visibilitychange', () => V2.tpsPause()); window.addEventListener('resize', () => setTimeout(V2.tpsPeindre, 150));
/* gardé dans le téléphone pour les jours sans réseau */
V2.tpsHors = () => ['pluie-1', 'pluie-2', 'neige-1', 'neige-2', 'brume-1', 'brume-2', 'eclair-1', 'eclair-2', 'rayons', 'eclat', 'rond', 'goutte', 'pluie-3', 'feuille-1', 'feuille-2', 'v-couvert', 'v-pluie', 'v-orage', 'v-brume', 'v-brume-av', 'v-neige', 'v-nuit'].map(x => V2.TPS.dir + x + '.webp');
V2.paint();
