// ===================== v576 : le bilan à imprimer, aussi chez le chasseur (demande de Rémi du 30/12/2026) =====================
/* même bilan que le chef, en lecture seule, sans le cadre de signature ; pas pour les invités */
V2.bilChasseur = () => { try { return Boolean(V2.moi()) && !V2.estChef() && !V2.invMoi(); } catch (e) { return false; } };
(() => { const f0 = V2.saiHtml; V2.saiHtml = (...a) => { const h = f0(...a); if (!V2.bilChasseur()) return h;
  return `<button type="button" class="btn btn-soft w-full py-3 mb-3 text-sm bil-ch" onclick="V2.bilOuvrir('mois')">🖨 Bilan à imprimer ou en PDF</button>` + h; }; })();
