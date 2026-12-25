        // v325 : un seul écran de réglages pour tout le monde (le chef a ses rubriques en plus)
        function buildReglShared() {
            const me = getCurrentHunter();
            const curTheme = hunterPrefs.theme || s.uiTheme || 'forest';
            const curFont = hunterPrefs.fontSize || s.uiFontSize || 'normal';
            const curCompact = hunterPrefs.compactCards !== null ? Boolean(hunterPrefs.compactCards) : Boolean(s.uiCompactCards);
            const curMapLayer = hunterPrefs.mapLayer || s.defaultMapLayer || 'hyb';
            const curShowMosset = hunterPrefs.showMosset !== null ? Boolean(hunterPrefs.showMosset) : Boolean(s.showMosset);
            const curShowAllZones = hunterPrefs.showAllZones !== null ? Boolean(hunterPrefs.showAllZones) : Boolean(s.showAllZones);
            const curBio = me ? hasBiometricForHunter(me.id) : false;

            return `
                ${(typeof V2 !== 'undefined' && V2.teamCard) ? V2.teamCard() : ''}
                ${(typeof V2 !== 'undefined' && V2.offCard) ? V2.offCard() : ''}
                ${(typeof V2 !== 'undefined' && V2.aideCard) ? V2.aideCard() : ''}
                ${(typeof V2 !== 'undefined' && V2.rgpdCard) ? V2.rgpdCard() : ''}
                <div id="regl-sec-affichage" class="sheet space-y-2" style="border-top:4px solid #153b2e">
                    <button type="button" onclick="toggleHunterRegSection('affichage')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Préférences · Apparence</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🎨 Affichage &amp; Lisibilité terrain</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.affichage ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.affichage ? `
                        <div class="space-y-2.5 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <label>Thème de couleurs</label>
                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                ${['forest', 'autumn', 'slate', 'dark'].map(k => {
                                    const lblMap = { forest: '🌲 Carnet d’Or', autumn: '🍂 Automne', slate: '⛰ Ardoise', dark: '🌙 Nuit' };
                                    const cls = curTheme === k ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f9f6ef] text-[#13251e] border-[#d9d1c1]';
                                    return `<button type="button" data-theme-btn="${k}" onclick="setAppThemeFast('${k}')" class="py-2 px-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${cls}">${lblMap[k]}</button>`;
                                }).join('')}
                            </div>

                            <label>Taille du texte</label>
                            <div class="grid grid-cols-3 gap-1.5">
                                ${['small', 'normal', 'large'].map(k => {
                                    const lblMap = { small: 'Compacte', normal: 'Normale', large: 'Grande (+7%)' };
                                    const cls = curFont === k ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f9f6ef] text-[#13251e] border-[#d9d1c1]';
                                    return `<button type="button" onclick="saveHunterPrefs({fontSize:'${k}'})" class="py-2 px-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${cls}">${lblMap[k]}</button>`;
                                }).join('')}
                            </div>
                            ${typeof V2 !== 'undefined' && V2.pfFondHtml ? V2.pfFondHtml() : ''}
                            <div class="mt-2">${typeof V2 !== 'undefined' && V2.grosHtml ? V2.grosHtml() : ''}</div>${isChiefAuthenticated() && typeof V2 !== 'undefined' && V2.prelevCarteHtml ? '<div class="mt-2">' + V2.prelevCarteHtml() + '</div>' : ''}

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                <span>Cartes compactes (afficher plus d’infos à l’écran)</span>
                                <input type="checkbox" ${curCompact ? 'checked' : ''} onchange="saveHunterPrefs({compactCards:this.checked})" class="w-4 h-4 rounded">
                            </label>
                        </div>
                    ` : ''}
                </div>

                <div id="regl-sec-carte" class="sheet space-y-2" style="border-top:4px solid #b85d19">
                    <button type="button" onclick="toggleHunterRegSection('carte')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#b85d19]">Préférences · Cartographie &amp; GPS</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🗺 Réglages de la carte</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.carte ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.carte ? `
                        <div class="space-y-2.5 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <label>Fond de carte par défaut</label>
                            <div class="grid grid-cols-3 gap-1.5">
                                ${['hyb', 'sat', 'topo'].map(k => {
                                    const lblMap = { hyb: '🛰 Hybride', sat: '🌍 Satellite', topo: '🗻 Topo IGN/OSM' };
                                    const cls = curMapLayer === k ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f9f6ef] text-[#13251e] border-[#d9d1c1]';
                                    return `<button type="button" onclick="saveHunterPrefs({mapLayer:'${k}'});setBaseLayer('${k}')" class="py-2 px-2 rounded-xl text-xs font-extrabold border cursor-pointer ${cls}">${lblMap[k]}</button>`;
                                }).join('')}
                            </div>

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                <span>Afficher le contour officiel de ${E(getHeaderCommuneName())} (${E(ACTIVE_INSEE)})</span>
                                <input type="checkbox" ${curShowMosset ? 'checked' : ''} onchange="saveHunterPrefs({showMosset:this.checked})" class="w-4 h-4 rounded">
                            </label>

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-extrabold text-[#13251e]">
                                <span>Afficher toutes les <strong>Zones</strong> de chasse sur la carte</span>
                                <input type="checkbox" ${curShowAllZones ? 'checked' : ''} onchange="saveHunterPrefs({showAllZones:this.checked})" class="w-4 h-4 rounded">
                            </label>

                            <div class="sheet-alt space-y-2 mt-1">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-xs font-extrabold text-[#153b2e]">🖌 <strong>Couleurs personnalisées de la carte</strong></span>
                                    <button type="button" onclick="resetCustomMapColors()" class="text-[11px] font-extrabold text-[#9a470e] underline cursor-pointer">Réinitialiser</button>
                                </div>
                                <div class="grid grid-cols-2 gap-2 text-xs">
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer">
                                        <span class="font-bold text-[#13251e]">Contour <strong>MOSSET</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapMossetColor || s.mapMossetColor || '#dc2626')}" data-map-color="mapMossetColor" oninput="previewCustomMapColor('mapMossetColor', this.value)" onchange="setCustomMapColor('mapMossetColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer">
                                        <span class="font-bold text-[#13251e]"><strong>Postes libres</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapPostFreeColor || s.mapPostFreeColor || '#16a34a')}" data-map-color="mapPostFreeColor" oninput="previewCustomMapColor('mapPostFreeColor', this.value)" onchange="setCustomMapColor('mapPostFreeColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer">
                                        <span class="font-bold text-[#13251e]"><strong>Postes occupés</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapPostBusyColor || s.mapPostBusyColor || '#ea580c')}" data-map-color="mapPostBusyColor" oninput="previewCustomMapColor('mapPostBusyColor', this.value)" onchange="setCustomMapColor('mapPostBusyColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer">
                                        <span class="font-bold text-[#13251e]"><strong>Mon poste</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapMyPostColor || s.mapMyPostColor || '#0f766e')}" data-map-color="mapMyPostColor" oninput="previewCustomMapColor('mapMyPostColor', this.value)" onchange="setCustomMapColor('mapMyPostColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                    <label class="flex items-center justify-between gap-2 bg-white border border-[#d9d1c1] rounded-xl px-2.5 py-1.5 !m-0 !normal-case cursor-pointer col-span-2">
                                        <span class="font-bold text-[#13251e]"><strong>Traqueurs &amp; périmètres</strong></span>
                                        <input type="color" value="${E(hunterPrefs.mapTrackerColor || s.mapTrackerColor || '#2563eb')}" data-map-color="mapTrackerColor" oninput="previewCustomMapColor('mapTrackerColor', this.value)" onchange="setCustomMapColor('mapTrackerColor', this.value)" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent">
                                    </label>
                                </div>
                            </div>

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                <span>Centrer automatiquement sur mon poste à l’ouverture</span>
                                <input type="checkbox" ${hunterPrefs.autoFocusPost ? 'checked' : ''} onchange="saveHunterPrefs({autoFocusPost:this.checked})" class="w-4 h-4 rounded">
                            </label>
                        </div>
                    ` : ''}
                </div>

                <div id="regl-sec-notifs" class="sheet space-y-2" style="border-top:4px solid #235946">
                    <button type="button" onclick="toggleHunterRegSection('notifs')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Préférences · Démarrage &amp; Alertes</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🔔 Navigation &amp; notifications</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.notifs ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.notifs ? `
                        <div class="space-y-2.5 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <label>Écran affiché au démarrage</label>
                            <div class="grid grid-cols-2 gap-1.5">
                                ${['accueil', 'territoire'].map(k => {
                                    const lblMap = { accueil: '🏠 Accueil (Rubriques)', territoire: '🗺 Carte directe' };
                                    const isAct = (hunterPrefs.defaultStartTab || 'accueil') === k;
                                    const cls = isAct ? 'bg-[#153b2e] text-white border-[#153b2e]' : 'bg-[#f9f6ef] text-[#13251e] border-[#d9d1c1]';
                                    return `<button type="button" onclick="saveHunterPrefs({defaultStartTab:'${k}'})" class="py-2 px-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${cls}">${lblMap[k]}</button>`;
                                }).join('')}
                            </div>

                            <label class="flex items-center justify-between gap-2 pt-1 cursor-pointer !normal-case !tracking-normal text-xs font-bold text-[#13251e]">
                                <span>Alertes sonores &amp; vibrations aux messages du chef</span>
                                <input type="checkbox" ${hunterPrefs.soundNotif !== false ? 'checked' : ''} onchange="saveHunterPrefs({soundNotif:this.checked})" class="w-4 h-4 rounded">
                            </label>
                            ${(typeof V2 !== 'undefined' && V2.pushCard) ? V2.pushCard() : ''}

                        </div>
                    ` : ''}
                </div>



                <div id="regl-sec-session" class="sheet space-y-2" style="border-top:4px solid #153b2e">
                    <button type="button" onclick="toggleHunterRegSection('session')" class="w-full flex items-center justify-between gap-2 text-left cursor-pointer">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">Application</div>
                            <h2 class="font-display font-extrabold text-base text-[#13251e]">🔄 Mise à jour de l’appli</h2>
                        </div>
                        <span class="px-2.5 py-1 rounded-xl bg-[#f4f0e6] text-xs font-extrabold text-[#153b2e]">${hunterRegOpen.session ? '▲ Fermer' : ''}</span>
                    </button>
                    ${hunterRegOpen.session ? `
                        <div class="space-y-2 pt-1 border-t border-dashed border-[#d9d1c1]">
                            <div class="text-[11px] text-slate-500">Version : <b class="text-[#153b2e]">${typeof APP_VERSION_NOM !== 'undefined' ? E(APP_VERSION_NOM) + ' (' + E(APP_VERSION_DATE) + ')' : 'récente'}</b></div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <button type="button" onclick="triggerManualAppUpdate()" class="btn btn-accent w-full text-xs py-2.5">⬆️ Mettre à jour l’application</button>
                                ${(typeof V2 !== 'undefined' && V2.adminCard) ? V2.adminCard() : ''}${(typeof V2 !== 'undefined' && V2.syncCard) ? V2.syncCard() : ''}${(typeof V2 !== 'undefined' && V2.liveCard) ? V2.liveCard() : ''}${(typeof V2 !== 'undefined' && V2.lockCard) ? V2.lockCard() : ''}
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;
        }

