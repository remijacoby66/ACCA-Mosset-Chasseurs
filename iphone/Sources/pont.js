/* Carnet d'Or iPhone : remplace le GPS du navigateur par celui de l'application, qui continue écran verrouillé. */
(() => {
  const envoie = m => window.webkit.messageHandlers.carnet.postMessage(m);
  const suivis = new Map(), uniques = new Map();
  let n = 1, dernier = null;
  const dit = (f, x) => { if (typeof f === 'function') try { f(x); } catch (e) { console.error(e); } };
  const erreur = (code, message) => ({ code, message, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
  const finUnique = id => { const u = uniques.get(id); if (!u) return null; clearTimeout(u.t); uniques.delete(id); regle(); return u; };
  const regle = () => envoie({ type: 'gps', actif: suivis.size > 0, unique: uniques.size > 0 });
  const geo = {
    watchPosition(ok, ko) { const id = n++; suivis.set(id, { ok, ko }); if (dernier && Date.now() - dernier.timestamp < 10000) setTimeout(() => suivis.has(id) && dit(ok, dernier), 0); regle(); return id; },
    clearWatch(id) { if (suivis.delete(id)) regle(); },
    getCurrentPosition(ok, ko, o = {}) {
      if (dernier && Date.now() - dernier.timestamp <= (o.maximumAge || 0)) { setTimeout(() => dit(ok, dernier), 0); return; }
      const id = n++, u = { ok, ko, t: 0 }; uniques.set(id, u);
      if (isFinite(o.timeout)) u.t = setTimeout(() => { const x = finUnique(id); if (x) dit(x.ko, erreur(3, 'Position trop longue à obtenir')); }, o.timeout);
      regle();
    }
  };
  Object.defineProperty(navigator, 'geolocation', { configurable: true, get: () => geo });
  Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true });
  window.print = () => envoie({ type: 'imprimer' });
  window.__carnetGps = {
    position(p) {
      dernier = { timestamp: p.t, coords: { latitude: p.la, longitude: p.ln, accuracy: p.a, altitude: p.z, altitudeAccuracy: p.za, heading: p.c, speed: p.v } };
      [...uniques.keys()].forEach(id => { const u = finUnique(id); if (u) dit(u.ok, dernier); });
      [...suivis.values()].forEach(s => dit(s.ok, dernier));
    },
    erreur(code, message) {
      [...uniques.keys()].forEach(id => { const u = finUnique(id); if (u) dit(u.ko, erreur(code, message)); });
      [...suivis.values()].forEach(s => dit(s.ko, erreur(code, message)));
    }
  };
  regle(); // page rechargée : aucun suivi en cours
})();
