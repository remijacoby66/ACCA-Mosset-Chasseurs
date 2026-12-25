// Les vraies ombres du soleil : le décor est photographié une fois depuis le soleil, puis chaque point sait s'il est caché ou non.
import * as THREE from './vendor/three.module.min.js';

/** Vers le soleil : à droite et un peu derrière le local, comme le rayon qui entre par la fenêtre du bureau. */
export const SOLEIL = new THREE.Vector3(.66, .60, -.30).normalize();
const CIBLE = new THREE.Vector3(-1, 0, -4.5), L = 21, H = 14;

export class Soleil {
  /** u : { carte, vers } les deux réglages partagés par toutes les matières du décor */
  constructor(r, scene, couche, u, taille = 2048) {
    this.r = r; this.s = scene; this.u = u; this.vieux = true; const c = this.cam = new THREE.OrthographicCamera(-L, L, H, -H, 1, 90); c.position.copy(CIBLE).addScaledVector(SOLEIL, 45); c.lookAt(CIBLE); c.updateMatrixWorld(); c.layers.set(couche);
    const d = new THREE.DepthTexture(taille, Math.round(taille * H / L), THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.t = new THREE.WebGLRenderTarget(taille, d.image.height, { depthTexture: d, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); u.vers.value.multiplyMatrices(new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
  }
  perimer() { this.vieux = true; }
  /** Redessine les ombres seulement si le décor a changé. */
  maj() {
    if (!this.vieux) return; this.vieux = false; const caches = [], r = this.r, s = this.s, f = s.background; this.u.carte.value = null;
    s.traverse(o => { if (o.visible && o.isMesh && (o.userData.sansOmbre || o.material.transparent || o.material.isShaderMaterial)) { o.visible = false; caches.push(o); } });
    s.background = null; s.overrideMaterial = this.m; r.setRenderTarget(this.t); r.clear(); r.render(s, this.cam); r.setRenderTarget(null); s.overrideMaterial = null; s.background = f; for (const o of caches) o.visible = true; this.u.carte.value = this.t.depthTexture;
  }
  liberer() { this.u.carte.value = null; this.t.depthTexture.dispose(); this.t.dispose(); this.m.dispose(); }
}

/** Silhouette allongée posée au sol : l'ombre d'un chasseur. Pieds au point zéro, tête vers -z. */
export function ombrePersonne() {
  const c = document.createElement('canvas'); c.width = 96; c.height = 160; const g = c.getContext('2d'), n = document.createElement('canvas'); n.width = 96; n.height = 160; const q = n.getContext('2d'); q.fillStyle = '#1c0d05';
  const e = (x, y, a, b) => { q.beginPath(); q.ellipse(x, y, a, b, 0, 0, 7); q.fill(); }; e(48, 40, 21, 23); e(48, 84, 20, 28); e(30, 86, 7, 24); e(66, 86, 7, 24); e(39, 124, 8, 26); e(57, 124, 8, 26);
  // flou doux, plus fort vers la tête, sans dépendre des filtres du téléphone
  for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 40) * 7; g.globalAlpha = .055; g.drawImage(n, Math.cos(a) * r, Math.sin(a) * r); } g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const d = g.createLinearGradient(0, 14, 0, 150); d.addColorStop(0, 'rgba(0,0,0,.35)'); d.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = d; g.fillRect(0, 0, 96, 160);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const l = 1.62, G = new THREE.PlaneGeometry(.95, l).rotateX(-Math.PI / 2).translate(0, 0, -l / 2 + .12); return { t, G, cap: Math.atan2(SOLEIL.x, SOLEIL.z) };
}
