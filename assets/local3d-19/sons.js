// Les bruits du local, fabriqués sur place (aucun fichier à télécharger) : feu, pluie, vent, oiseaux, grillons. Muets tant qu'on ne les demande pas.
const CLE = 'local-son';
const HP = '<path d="M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5z" fill="currentColor"/>', TRAIT = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;

export class Sons {
  /** couche : où poser le bouton (facultatif) */
  constructor(couche, bouton) {
    this.oui = false; this.pops = 0; this.chant = 4; let v = null; try { v = localStorage.getItem(CLE); } catch { /* navigation privée */ }
    if (bouton) { const b = this.b = document.createElement('button'); b.type = 'button'; b.className = 'lc-son'; b.onclick = e => { e.stopPropagation(); this.regler(!this.oui); }; couche.append(b); this._bouton(); }
    // choix gardé d'une fois sur l'autre ; le téléphone n'autorise le son qu'après un toucher
    if (v === '1') { this.reveil = e => { removeEventListener('pointerup', this.reveil); if (!this.oui && !this.b?.contains(e.target)) this.regler(true); this.reveil = null; }; addEventListener('pointerup', this.reveil); }
  }
  _bouton() { const b = this.b; if (!b) return; b.setAttribute('aria-pressed', this.oui); b.setAttribute('aria-label', this.oui ? 'Couper les sons du local' : 'Mettre les sons du local'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${HP}${this.oui ? TRAIT('M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4') : TRAIT('M15.5 9.5l5 5M20.5 9.5l-5 5')}</svg>`; }
  regler(oui) {
    this.oui = !!oui; try { localStorage.setItem(CLE, oui ? '1' : '0'); } catch { /* tant pis */ } this._bouton(); if (!oui) { if (this.c) { this.sortie.gain.setTargetAtTime(0, this.c.currentTime, .08); clearTimeout(this.fin); this.fin = setTimeout(() => { if (!this.oui) this.c?.suspend(); }, 500); } return; }
    if (!this.c) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { this._monter(new C()); } catch { this.c = null; return; } } this.c.resume?.(); this.sortie.gain.setTargetAtTime(.9, this.c.currentTime, .3);
  }
  _monter(c) {
    this.c = c; const s = this.sortie = c.createGain(); s.gain.value = 0; s.connect(c.destination); const n = c.sampleRate * 3, b = this.bruit = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const fond = (type, f, q, vol) => { const o = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); o.buffer = b; o.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; o.connect(k).connect(g).connect(s); o.start(0, Math.random() * 2); return { g, k, vol }; };
    this.f = { feu: fond('lowpass', 480, .5, .30), pluie: fond('bandpass', 2600, .35, .20), vent: fond('bandpass', 420, 1.6, .24) };
  }
  /** Petit bruit bref : 'lampe', 'signe' ou 'chien' */
  jouer(n) {
    if (!this.oui || !this.c || this.c.state !== 'running') return; const t = this.c.currentTime;
    if (n === 'lampe') { this._note(1318, t, .5, .16); this._note(1976, t + .05, .6, .10); } else if (n === 'arme') { this._souffle(t, .05, 700, .35); this._souffle(t + .05, .04, 2100, .12); } else if (n === 'chien') for (const k of [0, .19]) { this._note(520, t + k, .11, .22, 210, 'triangle'); this._souffle(t + k, .07, 900, .30); } else if (n === 'grogne') for (let i = 0; i < 4; i++) { const k = i * .13 + Math.random() * .04; this._note(92 + Math.random() * 30, t + k, .11, .20, 62, 'sawtooth'); this._souffle(t + k, .09, 420, .30); } else if (n === 'petit') for (const k of [0, .16, .30]) this._note(620 + Math.random() * 160, t + k, .10, .07, 380, 'triangle'); else if (n === 'hulule') { this._note(520, t, .55, .13, 440); for (let i = 0; i < 9; i++) this._note(470, t + 1.3 + i * .085, .10, .05 + i * .008, 440); } else if (n === 'chante') { let k = 0; for (let i = 0; i < 9; i++) { this._note(3000 + Math.random() * 2400, t + k, .08, .05, 2600 + Math.random() * 2400); k += .07 + Math.random() * .09; } } else if (n === 'aile') for (let i = 0; i < 5; i++) this._souffle(t + i * .06, .045, 700 + i * 60, .16); else if (n === 'fuite') for (let i = 0; i < 12; i++) this._souffle(t + i * .075, .05, 260 + Math.random() * 200, .42); else if (n === 'jeton') { this._note(880, t, .09, .20, 620, 'triangle'); this._note(1320, t + .42, .35, .12); this._souffle(t, .05, 1500, .30); } else if (n === 'sac') for (let i = 0; i < 15; i++) { this._souffle(t + i * .1 + Math.random() * .05, .05, 1100 + Math.random() * 1200, .34); this._note(500 + Math.random() * 380, t + i * .1, .05, .07, 340, 'triangle'); } else if (n === 'bravo') for (let i = 0; i < 26; i++) this._souffle(t + i * .075 + Math.random() * .05, .05, 1300 + Math.random() * 1400, .22); else if (n === 'signe') for (let i = 0; i < 5; i++) this._souffle(t + i * .085, .07, 3400 + Math.random() * 1500, .16);
  }
  _note(f, t, d, v, vers, type = 'sine') { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g).connect(this.sortie); o.start(t); o.stop(t + d + .02); }
  _souffle(t, d, f, v) { const c = this.c, o = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); o.buffer = this.bruit; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = 1.2; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(k).connect(g).connect(this.sortie); o.start(t, Math.random() * 2, d + .02); }
  /** a : {pluie, neige, lampes} de l'ambiance ; feu : force du poêle */
  animer(dt, a, feu) {
    if (!this.oui || !this.c || this.c.state !== 'running') return; const t = this.c.currentTime; if ((this.maj = (this.maj || 0) - dt) < 0) { this.maj = .4; const v = { feu: .55 + .45 * feu, pluie: a.pluie, vent: .25 * a.pluie + .55 * a.neige + .10 }; for (const k in v) this.f[k].g.gain.setTargetAtTime(v[k] * this.f[k].vol, t, .5); this.f.vent.k.frequency.setTargetAtTime(280 + 140 * Math.sin(t * .4), t, .6); }
    if ((this.pops -= dt) < 0) { this.pops = .05 + Math.random() ** 2 * (1.3 - .7 * feu); this._souffle(t, .012 + Math.random() * .03, 900 + Math.random() * 2600, .16 + Math.random() * .42); }
    if ((this.chant -= dt) < 0) { const calme = a.pluie < .3 && a.neige < .3; if (calme && a.lampes < .6) { this.chant = 3 + Math.random() * 7; const f = 2300 + Math.random() * 1300, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) this._note(f * (1 + Math.random() * .12), t + i * .13, .09, .05, f * (.8 + Math.random() * .5)); } else if (calme) { this.chant = 1.1 + Math.random(); for (let i = 0; i < 3; i++) this._note(4300, t + i * .06, .045, .025); } else this.chant = 3; }
  }
  pause(p) { if (!this.c) return; if (p) this.c.suspend(); else if (this.oui) this.c.resume(); }
  fermer() { if (this.reveil) removeEventListener('pointerup', this.reveil); clearTimeout(this.fin); this.c?.close(); this.c = null; this.oui = false; }
}
