/* Style « film d'animation » pour la vue debout : arbres en volume, ombrage en aplats, contours, nuages peints */
V2.d3Toon = THREE => { if (V2.d3Toon.g) return V2.d3Toon.g; const t = new THREE.DataTexture(new Uint8Array([95, 95, 95, 255, 170, 170, 170, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; V2.d3Toon.g = t; return t; };

/* fabrique une forme d'arbre « unitaire » (hauteur 1, largeur 1) avec couleurs par sommet */
V2.d3Forme = (THREE, type, v, niv = 0) => { const simple = niv > 0;
  const parts = [], rnd = (() => { let s = 977 + v * 131 + type.length * 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const ajoute = (g, col, m) => { if (niv === 1 && ajoute.f === 2 && rnd() < 0.65) return; if (simple && ajoute.f === 1) { if (rnd() < (niv === 2 ? 0.68 : 0.55)) return; g.scale(niv === 2 ? 1.55 : 1.35, niv === 2 ? 1.55 : 1.35, niv === 2 ? 1.55 : 1.35); } g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m); const c = new THREE.Color(col); if (V2.d3Sat && /^(pin|sapin|vert|chenevert|genet|buisson)$/.test(type) && !/^#(5b3a26|8a5030|6a5446)$/.test(col)) c.lerp(new THREE.Color('#ffffff'), 0.55); const n = g.attributes.position.count, cc = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.92 + rnd() * 0.0; cc[i * 3] = c.r * k; cc[i * 3 + 1] = c.g * k; cc[i * 3 + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.userData.f = (g.attributes.position.count && ajoute.f) || 0; parts.push(g); };
  const M = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const bosse = g => { const q = g.attributes.position, sd = rnd() * 100; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), n = Math.sin(x * 5.1 + sd) * Math.sin(y * 4.3 + sd * 1.3) * Math.sin(z * 4.7 - sd) + 0.5 * Math.sin(x * 11.3 - y * 9.1 + z * 7.7 + sd), k = 1 + n * 0.28; q.setXYZ(i, x * k, y * k, z * k); } return g; }, boule = () => { ajoute.f = 1; return bosse(new THREE.IcosahedronGeometry(1, niv === 2 ? 0 : simple ? 1 : 2)); }, tronc = (r0, r1) => { ajoute.f = 0; return new THREE.CylinderGeometry(r1, r0, 1, niv === 2 ? 3 : simple ? 4 : 6, 1).translate(0, 0.5, 0); }, cone = () => { ajoute.f = 3; const g = new THREE.ConeGeometry(1, 1, niv === 2 ? 6 : simple ? 9 : 18, simple ? 1 : 5, true).translate(0, 0.5, 0), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y > 0.97) continue; const k = 0.78 + rnd() * 0.42, low = y < 0.03 ? 1 : 0; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); if (low) q.setY(i, y - rnd() * 0.08); } g.computeVertexNormals(); return g; }, brindilles = () => { ajoute.f = 2; return new THREE.IcosahedronGeometry(1, niv === 2 ? 0 : simple ? 1 : 2); };
  const brun = '#5b3a26', ecorcePin = '#8a5030';
  const branches = (col, n, y0, y1, long, avecFeuilles) => { if (niv === 2) { ajoute(brindilles(), avecFeuilles ? '#8a6a50' : '#7a6a62', M(0, y1 + long * 0.35, 0, long * 0.95, long * 0.6, long * 0.95)); return; } for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rnd() * 0.8, y = y0 + (y1 - y0) * rnd(), inc = 0.55 + rnd() * 0.45, L = long * (0.7 + rnd() * 0.5);
      ajoute(tronc(0.011, 0.006), col, M(0, y, 0, 1, L, 1, Math.sin(a) * inc, 0, -Math.cos(a) * inc));
      const ex = Math.cos(a) * Math.sin(inc) * L * 0.5, ez = Math.sin(a) * Math.sin(inc) * L * 0.5, ey = y + Math.cos(inc) * L;
      for (let k = 0; k < 2; k++) { const b = a + (k ? 0.6 : -0.6), i2 = inc + 0.25; ajoute(tronc(0.006, 0.003), col, M(ex * 0.8, y + Math.cos(inc) * L * 0.55, ez * 0.8, 1, L * 0.55, 1, Math.sin(b) * i2, 0, -Math.cos(b) * i2)); }
      if (!avecFeuilles) ajoute(brindilles(), col === '#6a5446' ? '#7a6a62' : '#8a6a50', M(ex * 1.0, ey - 0.02, ez * 1.0, 0.17 + rnd() * 0.06, 0.12 + rnd() * 0.04, 0.17 + rnd() * 0.06)); if (avecFeuilles) { ajoute(brindilles(), '#7d6a58', M(ex, ey - 0.02, ez, 0.15, 0.1, 0.15)); ajoute(boule(), ['#8e6e4e', '#a08060', '#7a5c40'][(rnd() * 3) | 0], M(ex * 1.05, ey, ez * 1.05, 0.08 + rnd() * 0.05, 0.05 + rnd() * 0.03, 0.08 + rnd() * 0.05)); } } };
  if (type === 'pin') { ajoute(tronc(0.05, 0.025), ecorcePin, M(0, 0, 0, 1, 0.92, 1)); const vert = ['#2e6a3c', '#3a7a44', '#2a5f37', '#346f40'];
    for (let i = 0; i < 16; i++) { const y = 0.36 + Math.pow(rnd(), 0.8) * 0.58, rr = 0.34 * (1 - (y - 0.36) / 0.7) + 0.07, a = rnd() * 6.28, d = rr * (0.35 + rnd() * 0.5);
      ajoute(boule(), vert[i % 4], M(Math.cos(a) * d, y, Math.sin(a) * d, 0.11 + rnd() * 0.08, 0.06 + rnd() * 0.04, 0.11 + rnd() * 0.08)); }
    for (let i = 0; i < (niv ? 0 : 6); i++) { const a = rnd() * 6.28, y = 0.4 + rnd() * 0.4; ajoute(tronc(0.008, 0.004), ecorcePin, M(0, y, 0, 1, 0.2, 1, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2)); } }
  else if (type === 'sapin') { ajoute(tronc(0.04, 0.02), brun, M(0, 0, 0, 1, 0.3, 1)); [[0.06, 0.26, 0.5], [0.2, 0.24, 0.44], [0.34, 0.22, 0.37], [0.47, 0.2, 0.3], [0.6, 0.2, 0.23], [0.72, 0.28, 0.15]].forEach(([y, h, rr], i) => ajoute(cone(), ['#25583c', '#1f4d35', '#2b6142'][i % 3], M(0, y, 0, rr * (0.92 + rnd() * 0.12), h, rr * (0.92 + rnd() * 0.12), 0, rnd() * 3, 0))); }
  else if (type === 'meleze_hiver') { ajoute(tronc(0.035, 0.015), brun, M(0, 0, 0, 1, 0.95, 1)); [[0.12, 0.5, 0.36], [0.45, 0.5, 0.24]].forEach(([y, h, rr]) => ajoute(cone(), '#d1923a', M(0, y, 0, rr, h, rr))); }
  else if (type === 'vert' || type === 'chenevert' || type === 'automne' || type === 'automne_chene') { ajoute(tronc(0.06, 0.035), brun, M(0, 0, 0, 1, 0.5, 1)); const vs = type === 'automne' ? ['#b9762f', '#c99a44', '#9c5a2a', '#7f7a3a'] : type === 'automne_chene' ? ['#9a6a36', '#a8823e', '#7d6a34', '#86562c'] : type === 'vert' ? ['#5c9443', '#6aa34c', '#4f853b'] : ['#4b6f38', '#587d40', '#425f32'];
    for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, y = 0.45 + rnd() * 0.47, ry = 1 - Math.abs(y - 0.68) / 0.3, d = (0.1 + rnd() * 0.24) * Math.max(0.4, ry); ajoute(boule(), vs[i % vs.length], M(Math.cos(a) * d, y, Math.sin(a) * d, 0.12 + rnd() * 0.07, 0.1 + rnd() * 0.05, 0.12 + rnd() * 0.07)); }
    for (let i = 0; i < (niv ? 0 : 5); i++) { const a = rnd() * 6.28; ajoute(tronc(0.012, 0.006), brun, M(0, 0.42 + rnd() * 0.12, 0, 1, 0.32, 1, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7)); } }
  else if (type === 'chene_hiver') { ajoute(tronc(0.045, 0.022), brun, M(0, 0, 0, 1, 0.55, 1)); branches(brun, 6, 0.38, 0.55, 0.42, '#b0652e'); }
  else if (type === 'genet' || type === 'buisson') { const vs = type === 'genet' ? ['#6e7d3a', '#7d8a42', '#5f6e33'] : ['#557a3d', '#4a6c36', '#62873f'];
    for (let i = 0; i < 11; i++) { const a = rnd() * 6.28, d = i ? 0.12 + rnd() * 0.22 : 0; ajoute(boule(), vs[i % 3], M(Math.cos(a) * d, 0.18 + rnd() * 0.4, Math.sin(a) * d, 0.14 + rnd() * 0.08, 0.16 + rnd() * 0.08, 0.14 + rnd() * 0.08)); } }
  else { ajoute(tronc(0.04, 0.02), '#6a5446', M(0, 0, 0, 1, 0.6, 1)); branches('#6a5446', 8, 0.32, 0.6, 0.45, null); }
  /* assemble */
  let n = 0; parts.forEach(g => { n += g.attributes.position.count; }); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), F = new Float32Array(n); let o = 0;
  parts.forEach(g => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); F.fill(g.userData.f, o, o + g.attributes.position.count); o += g.attributes.position.count; });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); out.setAttribute('feuille', new THREE.BufferAttribute(F, 1));
  /* normales lissées par position pour des boules douces */
  const key = i => Math.round(P[i * 3] * 1e4) + ',' + Math.round(P[i * 3 + 1] * 1e4) + ',' + Math.round(P[i * 3 + 2] * 1e4); return out; };

/* place les arbres (et buissons) en volume, avec contour encre */
V2.d3Arbres = (THREE, sc, liste, typeDe, G, g0, hash, toon = true, sunDir = null) => {
  const grad = V2.d3Toon(THREE), mat = toon ? new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  mat.side = THREE.DoubleSide; mat.onBeforeCompile = sh => { sh.uniforms.uSun = { value: sunDir || new THREE.Vector3(0, 1, 0) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float feuille; varying float vF; varying vec3 vPW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = feuille; vec4 pw = modelMatrix * vec4(position, 1.0);\n#ifdef USE_INSTANCING\npw = modelMatrix * instanceMatrix * vec4(position, 1.0);\n#endif\nvPW = pw.xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying float vF; varying vec3 vPW; uniform vec3 uSun;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y), mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }`).replace('#include <color_fragment>', `#include <color_fragment>
if (vF > 0.5) { float d = length(vPW - cameraPosition); float fr = vF > 2.5 ? (d < 40.0 ? 9.0 : 4.0) : vF > 1.5 ? (d < 40.0 ? 18.0 : 7.0) : (d < 15.0 ? 11.0 : d < 40.0 ? 5.0 : (d < 120.0 ? 2.2 : 1.0));
  float n = n3(vPW * fr) * 0.6 + n3(vPW * fr * 2.7) * 0.4;
  float seuil = vF > 2.5 ? (d < 120.0 ? 0.24 : 0.12) : vF > 1.5 ? 0.7 : (d < 15.0 ? 0.42 : d < 120.0 ? 0.3 : 0.16);
  if (n < seuil) discard;
  diffuseColor.rgb *= 0.7 + 0.55 * smoothstep(seuil, 0.9, n);
  if (!gl_FrontFacing) diffuseColor.rgb *= 0.7; }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (vF > 0.5) { float cs = max(dot(normalize(vPW - cameraPosition), uSun), 0.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.4) * (pow(cs, 8.0) * 0.45 + 0.04); }`); };
  V2.d3Ambiance(THREE, mat, { feuille: true });
  const encre = new THREE.MeshBasicMaterial({ color: '#1c2a22', side: THREE.BackSide });
  encre.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.022;'); };
  const formes = {}, parT = {}; const lod = (V2.D3Q && V2.D3Q.lod) || 70; liste.forEach(a => { const k = typeDe(a) + '#' + Math.floor(hash(a.z, a.x) * 2) + '#' + (Math.hypot(a.x, a.z) > Math.max(150, lod * 2.2) ? 't' : Math.hypot(a.x, a.z) > lod ? 's' : 'p'); (parT[k] = parT[k] || []).push(a); });
  const Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), S = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Euler(), col = new THREE.Color(); let tri = 0;
  Object.entries(parT).forEach(([k, l]) => { const [ty, v, lo] = k.split('#'), geo = formes[k] || (formes[k] = V2.d3Forme(THREE, ty, +v, lo === 't' ? 2 : lo === 's' ? 1 : 0)); tri += geo.attributes.position.count / 3 * l.length;
    const im = new THREE.InstancedMesh(geo, mat, l.length), io = new THREE.InstancedMesh(geo, encre, l.length); im.castShadow = lo !== 't'; im.receiveShadow = lo === 'p';
    l.forEach((a, i) => { E.set(0, hash(a.x, a.z) * Math.PI * 2, 0); Q.setFromEuler(E); const larg = a.larg; T.set(a.x, G(a.x, a.z) - g0 - 0.15, a.z); S.set(larg, a.h, larg); M4.compose(T, Q, S); im.setMatrixAt(i, M4); io.setMatrixAt(i, M4);
      if (a.col) col.copy(a.col).multiplyScalar(0.9 + hash(a.z + 1, a.x) * 0.2); else col.setHSL(0, 0, 0.86 + hash(a.z + 1, a.x) * 0.24); im.setColorAt(i, col); });
    im.instanceMatrix.needsUpdate = io.instanceMatrix.needsUpdate = true; sc.add(im); if (toon) sc.add(io); });
  return tri; };

/* nuages peints */
V2.d3Nuages = (THREE, sc, sunDir, nb = 16) => { const tex = []; for (let v = 0; v < 4; v++) { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); let s = 31 + v * 97; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let p = 0; p < 2; p++) for (let i = 0; i < 16; i++) { const x = 70 + r() * 372, y = 150 - Math.sin((x - 60) / 392 * Math.PI) * (40 + r() * 50) + r() * 25, rr = 28 + r() * 46;
      const gr = g.createRadialGradient(x, y - rr * 0.35, rr * 0.1, x, y, rr); gr.addColorStop(0, p ? '#ffffff' : '#c9d6e6'); gr.addColorStop(0.75, p ? '#f6f9ff' : '#b9c8dc'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, p ? y - 6 : y + 6, rr, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'destination-in'; const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, '#000'); fade.addColorStop(0.88, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fade; g.fillRect(0, 0, 512, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; tex.push(t); }
  for (let i = 0; i < nb; i++) { const a = i / nb * Math.PI * 2 + Math.sin(i * 7.3) * 0.3, e = (5 + Math.abs(Math.sin(i * 3.1)) * 16) * Math.PI / 180, D = 16000, w = 3800 + Math.abs(Math.sin(i * 1.7)) * 4200;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[i % 4], fog: false, depthWrite: false, transparent: true, opacity: 0.95 })); s.position.set(Math.sin(a) * Math.cos(e) * D, Math.sin(e) * D, -Math.cos(a) * Math.cos(e) * D); s.scale.set(w, w / 2, 1); s.renderOrder = -1; sc.add(s); } };

/* tout ce qui reste en matière « réaliste » passe en aplats dessinés */
V2.d3EnAplats = (THREE, sc) => { const grad = V2.d3Toon(THREE); sc.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const m = o.material; if (!m || !m.isMeshStandardMaterial) return;
    const t = new THREE.MeshToonMaterial({ map: m.map, color: m.color, side: m.side, vertexColors: m.vertexColors, gradientMap: grad }); if (m.onBeforeCompile) t.onBeforeCompile = m.onBeforeCompile; o.material = t; }); };

/* remplit les forêts : là où le relevé laser voit de la végétation haute sans arbre déjà placé, on ajoute un arbre (densité réelle) */
V2.d3Densifier = (arbres, veg, nv, r) => { const cell = 2 * r / nv, occ = new Uint8Array(nv * nv), V = (x, y) => { const v = veg[y * nv + x]; return v > 0 && v < 70 ? v : 0; };
  const marque = (cx, cz, rad) => { const i0 = Math.floor((cx + r) / cell), j0 = Math.floor((cz + r) / cell), k = Math.ceil(rad / cell); for (let j = Math.max(0, j0 - k); j <= Math.min(nv - 1, j0 + k); j++) for (let i = Math.max(0, i0 - k); i <= Math.min(nv - 1, i0 + k); i++) if ((i - i0) ** 2 + (j - j0) ** 2 <= k * k) occ[j * nv + i] = 1; };
  arbres.forEach(a => marque(a.x, a.z, a.c * 0.75)); const ajout = [];
  let s = 12345; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let y = 2; y < nv - 2; y += 2) for (let x = 2; x < nv - 2; x += 2) { const xx = x + ((rnd() * 2) | 0), yy = y + ((rnd() * 2) | 0), v = V(xx, yy); if (v < 2.5 || occ[yy * nv + xx]) continue;
    const a = { x: (xx + 0.5) * cell - r, z: (yy + 0.5) * cell - r, h: v * (0.92 + rnd() * 0.1), c: Math.max(1.2, Math.min(4.5, 0.8 + v * 0.14)), rempli: true }; ajout.push(a); marque(a.x, a.z, a.c * 0.7); }
  return arbres.concat(ajout); };

/* herbe en vrais brins (touffes de 18 brins, pointes plus claires), couleur tirée du sol vu par satellite */
V2.d3Herbe = (THREE, sc, liste, G, g0, hash) => { const P = [], C = [], N = []; let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let b = 0; b < 18; b++) { const a = r() * 6.28, d = r() * 0.35, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.55 + r() * 0.45, w = 0.018 + r() * 0.016, pa = r() * 6.28, pen = 0.15 + r() * 0.35;
    const px = Math.cos(pa), pz = Math.sin(pa), tx = x + Math.cos(a) * pen, tz = z + Math.sin(a) * pen, mx = x + Math.cos(a) * pen * 0.35, mz = z + Math.sin(a) * pen * 0.35;
    const v = [[x - px * w, 0, z - pz * w], [x + px * w, 0, z + pz * w], [mx + px * w * 0.6, h * 0.55, mz + pz * w * 0.6], [mx - px * w * 0.6, h * 0.55, mz - pz * w * 0.6], [tx, h, tz]];
    [[0, 1, 2], [0, 2, 3], [3, 2, 4], [2, 1, 0], [3, 2, 0], [4, 2, 3]].forEach(t => t.forEach(k => { P.push(...v[k]); const f = v[k][1] / h; C.push(0.45 + f * 0.6, 0.45 + f * 0.6, 0.42 + f * 0.5); N.push(0, 1, 0); })); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.FrontSide, roughness: 1 }), im = new THREE.InstancedMesh(g, m, liste.length), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), S = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Euler(), col = new THREE.Color();
  im.receiveShadow = true; liste.forEach((h, i) => { E.set(0, hash(h.x, h.z) * 6.28, 0); Q.setFromEuler(E); T.set(h.x, G(h.x, h.z) - g0 - 0.03, h.z); S.set(0.45 + h.h, h.h * 0.85, 0.45 + h.h); M4.compose(T, Q, S); im.setMatrixAt(i, M4); col.copy(h.col || new THREE.Color('#b5a46a')); im.setColorAt(i, col); });
  sc.add(im); };

/* détail du sol de près : terre, cailloux, aiguilles et brindilles (texture en niveaux de gris, moyenne 0,5) */
V2.d3SolDetail = () => { const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let s = 99; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 2600; i++) { const x = r() * N, y = r() * N, rr = 4 + r() * 26, v = 110 + r() * 40; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  for (let i = 0; i < 900; i++) { const x = r() * N, y = r() * N, rx = 2 + Math.pow(r(), 2) * 12, ry = rx * (0.5 + r() * 0.4), a = r() * 3.14, v = 150 + r() * 70;
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(40,40,40,0.55)'; g.beginPath(); g.ellipse(1.5, 2, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${v},${v},${v - 6})`; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(-rx * 0.3, -ry * 0.3, rx * 0.45, ry * 0.35, 0, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 2500; i++) { const x = r() * N, y = r() * N, L = 6 + r() * 22, a = r() * 6.28, v = r() < 0.5 ? 70 + r() * 30 : 170 + r() * 50; g.strokeStyle = `rgba(${v},${v},${v},0.7)`; g.lineWidth = 1 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  /* raccord des bords : on recopie en miroir pour que la texture se répète sans couture visible */
  const c2 = document.createElement('canvas'); c2.width = c2.height = N; const g2 = c2.getContext('2d'); g2.drawImage(c, 0, 0); g2.globalAlpha = 0.5; g2.drawImage(c, N / 2, N / 2); g2.drawImage(c, -N / 2, -N / 2); g2.drawImage(c, N / 2, -N / 2); g2.drawImage(c, -N / 2, N / 2); return c2; };

/* voile de cinéma : léger assombrissement des bords et chaleur */
V2.d3Voile = cont => { const v = document.createElement('div'); v.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,14,6,.38) 100%);mix-blend-mode:multiply'; if (getComputedStyle(cont).position === 'static') cont.style.position = 'relative'; cont.appendChild(v); };

/* forêts lointaines (de 300 m à 2,5 km) : un arbre simple partout où la photo satellite montre de la forêt, à sa couleur */
V2.d3Loin = (THREE, sc, cvH, RH, GH, g0, r, mois, hash, Rmax0 = 2600) => {
  const N = cvH.width, px = cvH.getContext('2d').getImageData(0, 0, N, N).data, pm = N / (2 * RH), hiver = mois >= 12 || mois <= 3;
  const lst = { cone: [], boule: [] }; const Rmax = Rmax0;
  for (let rr = r * 0.97; rr < Rmax;) { const pas = 5 + rr * 0.012, nb = Math.floor(2 * Math.PI * rr / pas);
    for (let i = 0; i < nb; i++) { const a = (i + hash(rr, i) * 0.9) / nb * Math.PI * 2, d = rr + (hash(i, rr) - 0.5) * pas, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const u = Math.round((x + RH) * pm), v = Math.round((z + RH) * pm); if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const p = (v * N + u) * 4, R = px[p] / 255, G = px[p + 1] / 255, B = px[p + 2] / 255, L = 0.3 * R + 0.59 * G + 0.11 * B;
      const foret = L < 0.36 && G >= R * 0.92 && G > B * 0.95; if (!foret) continue;
      const conif = G > R * 1.12 && L < 0.25, h = (conif ? 11 : 9) * (0.75 + hash(x, z) * 0.6), c = new THREE.Color().setRGB(Math.min(1, R * 1.35), Math.min(1, G * 1.35), Math.min(1, B * 1.3), THREE.SRGBColorSpace);
      if (hiver && !conif) c.lerp(new THREE.Color('#4e463f'), 0.65);
      (conif ? lst.cone : lst.boule).push({ x, z, h, c, w: h * (conif ? 0.42 : 0.7) }); }
    rr += pas; }
  const mat = V2.d3Ambiance(THREE, new THREE.MeshStandardMaterial({ vertexColors: false, roughness: 1, flatShading: false }), { feuille: true }), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), S = new THREE.Vector3(), T = new THREE.Vector3(); let n = 0;
  [['cone', new THREE.ConeGeometry(1, 1, 7, 1).translate(0, 0.5, 0)], ['boule', new THREE.IcosahedronGeometry(1, 0).scale(1, 0.75, 1).translate(0, 0.9, 0)]].forEach(([k, g]) => { const l = lst[k]; if (!l.length) return;
    const im = new THREE.InstancedMesh(g, mat, l.length); l.forEach((t, i) => { T.set(t.x, GH(t.x, t.z) - g0 - 0.5, t.z); S.set(t.w, k === 'cone' ? t.h : t.w * 0.62, t.w); M4.compose(T, Q, S); im.setMatrixAt(i, M4); im.setColorAt(i, t.c); }); im.castShadow = false; im.receiveShadow = false; sc.add(im); n += l.length; });
  return n; };

/* ambiance : neige au-dessus d'une altitude, brume de vallée, injectées dans toutes les matières */
V2.d3Amb = { neige: 1e9, g0: 0, brumeH: -1e9, brumeC: null, brumeK: 0 };
V2.d3Ambiance = (THREE, mat, opts = {}) => { const prev = mat.onBeforeCompile, id = (V2.d3Ambiance.n = (V2.d3Ambiance.n || 0) + 1); mat.customProgramCacheKey = () => 'amb' + id + (prev ? prev.toString().length : 0); mat.onBeforeCompile = (sh, ren) => { if (prev) prev(sh, ren); const A = V2.d3Amb;
    sh.uniforms.uNeige = { value: A.neige - A.g0 }; sh.uniforms.uBrH = { value: A.brumeH }; sh.uniforms.uBrC = { value: A.brumeC || new THREE.Color('#ffffff') }; sh.uniforms.uBrK = { value: A.brumeK };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBW; varying vec3 vBN;').replace('#include <project_vertex>', `#include <project_vertex>
vec4 bw = vec4(transformed, 1.0); vec3 bn = objectNormal;
#ifdef USE_INSTANCING
bw = instanceMatrix * bw; bn = mat3(instanceMatrix) * bn;
#endif
vBW = (modelMatrix * bw).xyz; vBN = normalize(mat3(modelMatrix) * bn);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBW; varying vec3 vBN; uniform float uNeige; uniform float uBrH; uniform vec3 uBrC; uniform float uBrK;
float bh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.7); }
float bn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(bh(i), bh(i+vec2(1,0)), f.x), mix(bh(i+vec2(0,1)), bh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float alt = vBW.y - uNeige; float up = clamp(normalize(vBN).y, -1.0, 1.0); float nz = bn2(vBW.xz * 0.35) * 0.6 + bn2(vBW.xz * 2.1) * 0.4;
  float sn = smoothstep(-60.0, 40.0, alt + (nz - 0.5) * 90.0) * smoothstep(${opts.feuille ? '0.5, 0.85' : '0.35, 0.75'}, up)${opts.feuille ? ' * smoothstep(0.35, 0.6, nz)' : ''};
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.98) * (0.92 + nz * 0.1), sn * ${opts.feuille ? '0.8' : '0.97'}); }`)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
{ float dc = length(vBW - cameraPosition); float hb = clamp((uBrH - vBW.y) / 45.0, 0.0, 1.0) * smoothstep(60.0, 700.0, dc); float hl = clamp((uBrH + 25.0 - vBW.y) / 70.0, 0.0, 1.0) * smoothstep(250.0, 2500.0, dc) * 0.35;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uBrC, clamp(max(hb, hl) * uBrK, 0.0, 0.94)); }`); }; return mat; };

/* rochers et blocs : sur les pentes raides surtout, quelques-uns ailleurs */
V2.d3Rochers = (THREE, sc, G, g0, r, hash, couleurSat) => { const L = []; for (let i = 0; i < 4200 && L.length < 900; i++) { const a = hash(i, 9.1) * 6.28, d = 3 + Math.pow(hash(i, 3.3), 0.75) * 150, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const pente = Math.hypot(G(x + 2, z) - G(x - 2, z), G(x, z + 2) - G(x, z - 2)) / 4; const p = pente > 0.55 ? 0.5 : pente > 0.35 ? 0.12 : 0.025; if (hash(x, z) > p) continue;
    const s = (0.25 + Math.pow(hash(z, x), 3) * 1.6) * (pente > 0.55 ? 1.4 : 1); L.push({ x, z, s, c: couleurSat ? couleurSat(x, z, 0.5) : null }); }
  const g = new THREE.IcosahedronGeometry(1, 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), n = 1 + 0.22 * Math.sin(x * 4.1 + y * 2.3) * Math.sin(z * 3.7 - y * 1.9) + 0.1 * Math.sin(x * 9 + z * 8); q.setXYZ(i, x * n, Math.max(-0.35, y) * n * 0.62, z * n); } { const nr = g.attributes.normal; for (let i = 0; i < q.count; i++) { const v = new THREE.Vector3(q.getX(i), q.getY(i) * 1.6, q.getZ(i)).normalize(); nr.setXYZ(i, v.x, v.y, v.z); } }
  const m = V2.d3Ambiance(THREE, new THREE.MeshStandardMaterial({ roughness: 0.9 })), im = new THREE.InstancedMesh(g, m, L.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color();
  L.forEach((o, i) => { E.set(hash(o.x, 1) * 0.4, hash(o.z, 2) * 6.28, hash(3, o.x) * 0.4); Q.setFromEuler(E); M4.compose(new THREE.Vector3(o.x, G(o.x, o.z) - g0 - o.s * 0.15, o.z), Q, new THREE.Vector3(o.s * (0.8 + hash(o.x, o.z) * 0.6), o.s, o.s)); im.setMatrixAt(i, M4);
    col.set('#9a958c').lerp(o.c || col, 0.3).multiplyScalar(0.85 + hash(o.z, 7) * 0.3); im.setColorAt(i, col); }); im.castShadow = im.receiveShadow = true; sc.add(im); return L.length; };

/* ciel selon l'heure : bleu en journée, orangé et rose au lever et au coucher */
V2.d3Ciel = (THREE, el, sunDir) => { const bas = Math.max(0, Math.min(1, (12 - el) / 14)); return {
  haut: new THREE.Color('#2d6cc2').lerp(new THREE.Color('#3b4f86'), bas * 0.7),
  horizon: new THREE.Color('#c4d8ea').lerp(new THREE.Color('#f0c79a'), bas),
  soleil: new THREE.Color('#fff4d6').lerp(new THREE.Color('#ff8c3a'), bas),
  lumiere: new THREE.Color('#fff1d8').lerp(new THREE.Color('#ffb46a'), bas), bas }; };
