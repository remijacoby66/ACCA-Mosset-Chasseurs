// Carnet d’Or — partie 1/8 (01-base). Découpé de index.html sans changement de code.
// v462 : économie de batterie — les minuteries répétées ne tournent pas quand l'appli est cachée (écran éteint, autre appli).
// Elles reprennent d'elles-mêmes au retour ; les notifications, la base en direct et le GPS ne passent pas par elles.
(() => { const si = window.setInterval.bind(window); window.setInterval = function (fn, ms, ...a) { if (typeof fn !== 'function') return si(fn, ms, ...a); return si(function () { if (document.hidden && !window._toujoursActif) return; return fn.apply(this, a); }, ms); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { try { window.dispatchEvent(new Event('acca-retour')); } catch (e) {} } }); })();

        const firebaseConfig = {
            apiKey: "AIzaSyBEI7Iy5cLlb3A7j4TalMH9QkDMf89JbPM",
            authDomain: "acca-mosset.firebaseapp.com",
            databaseURL: "https://acca-mosset-default-rtdb.europe-west1.firebasedatabase.app",
            projectId: "acca-mosset",
            storageBucket: "acca-mosset.firebasestorage.app",
            messagingSenderId: "770999440642",
            appId: "1:770999440642:web:180a579994d341b14d1e1b",
            measurementId: "G-231WR0K18S"
        };

        try { firebase.initializeApp(firebaseConfig); } catch (e) {}
        const db = firebase.database();
        // v242 : toutes les communes des Pyrénées-Orientales (code INSEE, nom, code postal)
        const COMMUNES_66 = [["66002","Alénya","66200"],["66003","Amélie-les-Bains-Palalda","66110"],["66005","Angoustrine-Villeneuve-des-Escaldes","66760"],["66006","Ansignan","66220"],["66007","Arboussols","66320"],["66008","Argelès-sur-Mer","66700"],["66009","Arles-sur-Tech","66150"],["66010","Ayguatébia-Talau","66360"],["66011","Bages","66670"],["66012","Baho","66540"],["66013","Baillestavy","66320"],["66014","Baixas","66390"],["66015","Banyuls-dels-Aspres","66300"],["66016","Banyuls-sur-Mer","66650"],["66020","Bolquère","66210"],["66021","Bompas","66430"],["66022","Boule-d'Amont","66130"],["66023","Bouleternère","66130"],["66025","Bourg-Madame","66760"],["66026","Brouilla","66620"],["66019","Bélesta","66720"],["66028","Cabestany","66330"],["66029","Caixas","66300"],["66030","Calce","66600"],["66032","Calmeilles","66400"],["66035","Campoussy","66730"],["66034","Campôme","66500"],["66033","Camélas","66300"],["66036","Canaveilles","66360"],["66037","Canet-en-Roussillon","66140"],["66038","Canohès","66680"],["66039","Caramany","66720"],["66040","Casefabre","66130"],["66041","Cases-de-Pène","66600"],["66042","Cassagnes","66720"],["66043","Casteil","66820"],["66044","Castelnou","66300"],["66045","Catllar","66500"],["66047","Caudiès-de-Conflent","66360"],["66046","Caudiès-de-Fenouillèdes","66220"],["66048","Cerbère","66290"],["66050","Claira","66530"],["66051","Clara-Villerach","66500"],["66052","Codalet","66500"],["66053","Collioure","66190"],["66054","Conat","66500"],["66055","Corbère","66130"],["66056","Corbère-les-Cabanes","66130"],["66057","Corneilla-de-Conflent","66820"],["66059","Corneilla-del-Vercol","66200"],["66058","Corneilla-la-Rivière","66550"],["66060","Corsavy","66150"],["66061","Coustouges","66260"],["66049","Céret","66400"],["66062","Dorres","66760"],["66065","Elne","66200"],["66066","Enveitg","66760"],["66067","Err","66800"],["66068","Escaro","66360"],["66070","Espira-de-Conflent","66320"],["66069","Espira-de-l'Agly","66600"],["66071","Estagel","66310"],["66072","Estavar","66800"],["66073","Estoher","66320"],["66074","Eus","66500"],["66075","Eyne","66800"],["66076","Feilluns","66730"],["66077","Fenouillet","66220"],["66078","Fillols","66820"],["66079","Finestret","66320"],["66124","Font-Romeu-Odeillo-Via","66120"],["66080","Fontpédrouse","66360"],["66081","Fontrabiouse","66210"],["66082","Formiguères","66210"],["66083","Fosse","66220"],["66084","Fourques","66300"],["66085","Fuilla","66820"],["66086","Glorianes","66320"],["66088","Ille-sur-Têt","66130"],["66089","Joch","66320"],["66090","Jujols","66360"],["66001","L'Albère","66480"],["66018","La Bastide","66110"],["66027","La Cabanasse","66210"],["66098","La Llagonne","66210"],["66091","Lamanère","66230"],["66092","Lansac","66720"],["66093","Laroque-des-Albères","66740"],["66094","Latour-Bas-Elne","66200"],["66095","Latour-de-Carol","66760"],["66096","Latour-de-France","66720"],["66017","Le Barcarès","66420"],["66024","Le Boulou","66160"],["66137","Le Perthus","66480"],["66195","Le Soler","66270"],["66206","Le Tech","66230"],["66234","Le Vivier","66730"],["66004","Les Angles","66210"],["66063","Les Cluses","66480"],["66097","Lesquerde","66220"],["66099","Llauro","66300"],["66100","Llo","66800"],["66101","Llupia","66300"],["66104","Los Masos","66500"],["66102","Mantet","66360"],["66103","Marquixanes","66320"],["66105","Matemale","66210"],["66106","Maureillas-las-Illas","66480"],["66107","Maury","66460"],["66108","Millas","66170"],["66109","Molitg-les-Bains","66500"],["66117","Mont-Louis","66210"],["66111","Montalba-le-Château","66130"],["66112","Montauriol","66300"],["66113","Montbolo","66110"],["66114","Montescot","66200"],["66115","Montesquieu-des-Albères","66740"],["66116","Montferrer","66150"],["66118","Montner","66720"],["66119","Mosset","66500"],["66120","Nahuja","66340"],["66122","Nohèdes","66500"],["66123","Nyer","66360"],["66121","Néfiach","66170"],["66125","Olette","66360"],["66126","Oms","66400"],["66127","Opoul-Périllos","66600"],["66128","Oreilla","66360"],["66129","Ortaffa","66560"],["66130","Osséja","66340"],["66132","Palau-de-Cerdagne","66340"],["66133","Palau-del-Vidre","66690"],["66134","Passa","66300"],["66136","Perpignan","66000"],["66138","Peyrestortes","66600"],["66141","Pia","66380"],["66142","Planès","66210"],["66143","Planèzes","66720"],["66144","Pollestres","66450"],["66145","Ponteilla","66300"],["66148","Port-Vendres","66660"],["66146","Porta","66760"],["66147","Porté-Puymorens","66760"],["66149","Prades","66500"],["66150","Prats-de-Mollo-la-Preste","66230"],["66151","Prats-de-Sournia","66730"],["66152","Prugnanes","66220"],["66153","Prunet-et-Belpuig","66130"],["66154","Puyvalador","66210"],["66155","Py","66360"],["66139","Pézilla-de-Conflent","66730"],["66140","Pézilla-la-Rivière","66370"],["66156","Rabouillet","66730"],["66157","Railleu","66360"],["66158","Rasiguères","66720"],["66160","Reynès","66400"],["66161","Ria-Sirach","66500"],["66162","Rigarda","66320"],["66164","Rivesaltes","66600"],["66165","Rodès","66320"],["66159","Réal","66210"],["66166","Sahorre","66360"],["66167","Saillagouse","66800"],["66168","Saint-André","66690"],["66169","Saint-Arnac","66220"],["66171","Saint-Cyprien","66750"],["66172","Saint-Estève","66240"],["66173","Saint-Féliu-d'Amont","66170"],["66174","Saint-Féliu-d'Avall","66170"],["66175","Saint-Génis-des-Fontaines","66740"],["66176","Saint-Hippolyte","66510"],["66177","Saint-Jean-Lasseille","66300"],["66178","Saint-Jean-Pla-de-Corts","66490"],["66179","Saint-Laurent-de-Cerdans","66260"],["66180","Saint-Laurent-de-la-Salanque","66250"],["66183","Saint-Marsal","66110"],["66184","Saint-Martin-de-Fenouillet","66220"],["66185","Saint-Michel-de-Llotes","66130"],["66186","Saint-Nazaire","66570"],["66187","Saint-Paul-de-Fenouillet","66220"],["66188","Saint-Pierre-dels-Forcats","66210"],["66170","Sainte-Colombe-de-la-Commanderie","66300"],["66181","Sainte-Léocadie","66800"],["66182","Sainte-Marie-la-Mer","66470"],["66189","Saleilles","66280"],["66190","Salses-le-Château","66600"],["66191","Sansa","66360"],["66192","Sauto","66210"],["66193","Serdinya","66360"],["66194","Serralongue","66230"],["66196","Sorède","66690"],["66197","Souanyas","66360"],["66198","Sournia","66730"],["66199","Taillet","66400"],["66201","Tarerach","66320"],["66202","Targasonne","66120"],["66203","Taulis","66110"],["66204","Taurinya","66500"],["66205","Tautavel","66720"],["66207","Terrats","66300"],["66210","Thuir","66300"],["66209","Thuès-Entre-Valls","66360"],["66208","Théza","66200"],["66211","Tordères","66300"],["66212","Torreilles","66440"],["66213","Toulouges","66350"],["66214","Tresserre","66300"],["66216","Trilla","66220"],["66217","Trouillas","66300"],["66215","Trévillach","66130"],["66218","Ur","66760"],["66219","Urbanya","66500"],["66220","Valcebollère","66340"],["66221","Valmanya","66320"],["66222","Vernet-les-Bains","66820"],["66223","Villefranche-de-Conflent","66500"],["66224","Villelongue-de-la-Salanque","66410"],["66225","Villelongue-dels-Monts","66740"],["66226","Villemolaque","66300"],["66227","Villeneuve-de-la-Raho","66180"],["66228","Villeneuve-la-Rivière","66610"],["66231","Vingrau","66600"],["66230","Vinça","66320"],["66232","Vira","66220"],["66233","Vivès","66490"],["66064","Égat","66120"]];
        // v247 : fonds de carte IGN (Géoplateforme, libres de droits) : seuls fonds qu'on peut garder hors réseau
        const IGN_WMTS = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
        const IGN_PLAN_URL = IGN_WMTS + '&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&FORMAT=image%2Fpng';
        const IGN_ORTHO_URL = IGN_WMTS + '&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg';
        const ACTIVE_COMMUNE_KEY = 'acca_active_commune_v1';
        const MOSSET_INSEE = '66119';
        /* v532 : l'Aude (11), 433 communes. La liste garde son ancien nom (COMMUNES_66) car elle sert partout ; le département = les 2 premiers chiffres du code INSEE. */
        COMMUNES_66.push(...[["11001","Aigues-Vives","11800"],["11002","Airoux","11320"],["11003","Ajac","11300"],["11004","Alaigne","11240"],["11005","Alairac","11290"],["11006","Albas","11360"],["11007","Albières","11330"],["11008","Alet-les-Bains","11580"],["11009","Alzonne","11170"],["11010","Antugnac","11190"],["11011","Aragon","11600"],["11012","Argeliers","11120"],["11013","Argens-Minervois","11200"],["11014","Armissan","11110"],["11015","Arques","11190"],["11016","Arquettes-en-Val","11220"],["11017","Artigues","11140"],["11018","Arzens","11290"],["11019","Aunat","11140"],["11020","Auriac","11330"],["11021","Axat","11140"],["11022","Azille","11700"],["11023","Badens","11800"],["11024","Bages","11100"],["11025","Bagnoles","11600"],["11026","Baraigne","11410"],["11027","Barbaira","11800"],["11028","Belcaire","11340"],["11029","Belcastel-et-Buc","11580"],["11030","Belflou","11410"],["11031","Belfort-sur-Rebenty","11140"],["11032","Bellegarde-du-Razès","11240"],["11033","Belpech","11420"],["11034","Belvèze-du-Razès","11240"],["11035","Belvianes-et-Cavirac","11500"],["11036","Belvis","11340"],["11037","Berriac","11000"],["11038","Bessède-de-Sault","11140"],["11040","Bizanet","11200"],["11041","Bize-Minervois","11120"],["11042","Blomac","11700"],["11043","Bouilhonnac","11800"],["11044","Bouisse","11330"],["11045","Bouriège","11300"],["11046","Bourigeole","11300"],["11048","Boutenac","11200"],["11049","Bram","11150"],["11051","Brézilhac","11270"],["11052","Brousses-et-Villaret","11390"],["11053","Brugairolles","11300"],["11055","Bugarach","11190"],["11056","Cabrespine","11160"],["11057","Cahuzac","11420"],["11058","Cailhau","11240"],["11059","Cailhavel","11240"],["11060","Cailla","11140"],["11061","Cambieure","11240"],["11062","Campagna-de-Sault","11140"],["11063","Campagne-sur-Aude","11260"],["11064","Camplong-d'Aude","11200"],["11065","Camps-sur-l'Agly","11190"],["11066","Camurac","11340"],["11067","Canet","11200"],["11068","Capendu","11700"],["11069","Carcassonne","11000"],["11070","Carlipa","11170"],["11071","Cascastel-des-Corbières","11360"],["11073","Cassaignes","11190"],["11075","Castans","11160"],["11077","Castelnau-d'Aude","11700"],["11076","Castelnaudary","11400"],["11078","Castelreng","11300"],["11079","Caudebronde","11390"],["11081","Caunes-Minervois","11160"],["11082","Caunette-sur-Lauquet","11250"],["11083","Caunettes-en-Val","11220"],["11084","Caux-et-Sauzens","11170"],["11085","Cavanac","11570"],["11086","Caves","11510"],["11087","Cazalrenoux","11270"],["11088","Cazilhac","11570"],["11089","Cenne-Monestiés","11170"],["11090","Cépie","11300"],["11091","Chalabre","11230"],["11092","Citou","11160"],["11094","Clermont-sur-Lauquet","11250"],["11095","Comigne","11700"],["11096","Comus","11340"],["11098","Conilhac-Corbières","11200"],["11099","Conques-sur-Orbiel","11600"],["11100","Corbières","11230"],["11101","Coudons","11500"],["11102","Couffoulens","11250"],["11103","Couiza","11190"],["11104","Counozouls","11140"],["11105","Cournanel","11300"],["11106","Coursan","11110"],["11107","Courtauly","11230"],["11109","Coustaussa","11190"],["11110","Coustouge","11220"],["11111","Cruscades","11200"],["11112","Cubières-sur-Cinoble","11190"],["11113","Cucugnan","11350"],["11114","Cumiès","11410"],["11115","Cuxac-Cabardès","11390"],["11116","Cuxac-d'Aude","11590"],["11117","Davejean","11330"],["11118","Dernacueillette","11330"],["11121","Donazac","11240"],["11122","Douzens","11700"],["11123","Duilhac-sous-Peyrepertuse","11350"],["11124","Durban-Corbières","11360"],["11125","Embres-et-Castelmaure","11360"],["11126","Escales","11200"],["11127","Escouloubre","11140"],["11128","Escueillens-et-Saint-Just-de-Bélengard","11240"],["11129","Espéraza","11260"],["11130","Espezel","11340"],["11132","Fabrezan","11200"],["11133","Fajac-en-Val","11220"],["11134","Fajac-la-Relenque","11410"],["11136","Fanjeaux","11270"],["11137","Félines-Termenès","11330"],["11138","Fendeille","11400"],["11139","Fenouillet-du-Razès","11240"],["11140","Ferrals-les-Corbières","11200"],["11141","Ferran","11240"],["11142","Festes-et-Saint-André","11300"],["11143","Feuilla","11510"],["11144","Fitou","11510"],["11145","Fleury","11560"],["11146","Floure","11800"],["11147","Fontanès-de-Sault","11140"],["11148","Fontcouverte","11700"],["11149","Fonters-du-Razès","11400"],["11150","Fontiers-Cabardès","11390"],["11151","Fontiès-d'Aude","11800"],["11152","Fontjoncouse","11360"],["11154","Fournes-Cabardès","11600"],["11155","Fourtou","11190"],["11156","Fraisse-Cabardès","11600"],["11157","Fraissé-des-Corbières","11360"],["11158","Gaja-et-Villedieu","11300"],["11159","Gaja-la-Selve","11270"],["11160","Galinagues","11140"],["11161","Gardie","11250"],["11162","Generville","11270"],["11163","Gincla","11140"],["11164","Ginestas","11120"],["11165","Ginoles","11500"],["11166","Gourvieille","11410"],["11167","Gramazie","11240"],["11168","Granès","11500"],["11169","Greffeil","11250"],["11170","Gruissan","11430"],["11172","Homps","11200"],["11173","Hounoux","11240"],["11175","Issel","11400"],["11176","Jonquières","11220"],["11177","Joucou","11140"],["11039","La Bezole","11300"],["11072","La Cassaigne","11270"],["11108","La Courtète","11240"],["11119","La Digne-d'Amont","11300"],["11120","La Digne-d'Aval","11300"],["11135","La Fajolle","11140"],["11153","La Force","11270"],["11208","La Louvière-Lauragais","11410"],["11188","La Palme","11480"],["11292","La Pomarède","11400"],["11190","La Redorte","11700"],["11376","La Serpent","11190"],["11391","La Tourette-Cabardès","11380"],["11178","Labastide-d'Anjou","11320"],["11179","Labastide-en-Val","11220"],["11180","Labastide-Esparbairenque","11380"],["11181","Labécède-Lauragais","11400"],["11182","Lacombe","11310"],["11183","Ladern-sur-Lauquet","11250"],["11184","Lafage","11420"],["11185","Lagrasse","11220"],["11186","Lairière","11330"],["11187","Lanet","11330"],["11189","Laprade","11390"],["11191","Laroque-de-Fa","11330"],["11192","Lasbordes","11400"],["11193","Lasserre-de-Prouille","11270"],["11194","Lastours","11600"],["11195","Laurabuc","11400"],["11196","Laurac","11270"],["11197","Lauraguel","11300"],["11198","Laure-Minervois","11800"],["11199","Lavalette","11290"],["11047","Le Bousquet","11140"],["11093","Le Clat","11140"],["11054","Les Brunels","11400"],["11074","Les Cassés","11320"],["11174","Les Ilhes","11380"],["11221","Les Martys","11390"],["11200","Lespinassière","11160"],["11201","Leuc","11250"],["11202","Leucate","11370"],["11203","Lézignan-Corbières","11200"],["11204","Lignairolles","11240"],["11205","Limousis","11600"],["11206","Limoux","11300"],["11207","Loupia","11300"],["11209","Luc-sur-Aude","11190"],["11210","Luc-sur-Orbieu","11200"],["11211","Magrie","11300"],["11212","Mailhac","11120"],["11213","Maisons","11330"],["11214","Malras","11300"],["11215","Malves-en-Minervois","11600"],["11216","Malviès","11300"],["11217","Marcorignan","11120"],["11218","Marquein","11410"],["11219","Marsa","11140"],["11220","Marseillette","11800"],["11222","Mas-Cabardès","11380"],["11223","Mas-des-Cours","11570"],["11225","Mas-Saintes-Puelles","11400"],["11224","Massac","11330"],["11226","Mayreville","11420"],["11227","Mayronnes","11220"],["11228","Mazerolles-du-Razès","11240"],["11229","Mazuby","11140"],["11230","Mérial","11140"],["11231","Mézerville","11410"],["11232","Miraval-Cabardès","11380"],["11233","Mirepeisset","11120"],["11234","Mireval-Lauragais","11400"],["11235","Missègre","11580"],["11236","Molandier","11420"],["11238","Molleville","11410"],["11239","Montauriol","11410"],["11240","Montazels","11190"],["11241","Montbrun-des-Corbières","11700"],["11242","Montclar","11250"],["11243","Montferrand","11320"],["11244","Montfort-sur-Boulzane","11140"],["11245","Montgaillard","11330"],["11246","Montgradail","11240"],["11247","Monthaut","11240"],["11248","Montirat","11800"],["11249","Montjardin","11230"],["11250","Montjoi","11330"],["11252","Montmaur","11320"],["11253","Montolieu","11170"],["11254","Montréal","11290"],["11255","Montredon-des-Corbières","11100"],["11256","Montséret","11200"],["11257","Monze","11800"],["11258","Moussan","11120"],["11259","Moussoulens","11170"],["11260","Mouthoumet","11330"],["11261","Moux","11700"],["11262","Narbonne","11100"],["11263","Nébias","11500"],["11264","Névian","11200"],["11265","Niort-de-Sault","11140"],["11267","Ornaisons","11200"],["11268","Orsans","11270"],["11269","Ouveillan","11590"],["11270","Padern","11350"],["11271","Palairac","11330"],["11272","Palaja","11570"],["11273","Paraza","11200"],["11274","Pauligne","11300"],["11275","Payra-sur-l'Hers","11410"],["11276","Paziols","11350"],["11278","Pech-Luna","11420"],["11277","Pécharic-et-le-Py","11420"],["11279","Pennautier","11610"],["11280","Pépieux","11700"],["11281","Pexiora","11150"],["11282","Peyrefitte-du-Razès","11230"],["11283","Peyrefitte-sur-l'Hers","11420"],["11284","Peyrens","11400"],["11285","Peyriac-de-Mer","11440"],["11286","Peyriac-Minervois","11160"],["11287","Peyrolles","11190"],["11288","Pezens","11170"],["11289","Pieusse","11300"],["11290","Plaigne","11420"],["11291","Plavilla","11270"],["11293","Pomas","11250"],["11294","Pomy","11300"],["11266","Port-la-Nouvelle","11210"],["11295","Portel-des-Corbières","11490"],["11296","Pouzols-Minervois","11120"],["11297","Pradelles-Cabardès","11380"],["11299","Preixan","11250"],["11300","Puginier","11400"],["11301","Puichéric","11700"],["11302","Puilaurens","11140"],["11303","Puivert","11230"],["11304","Quillan","11500"],["11305","Quintillan","11360"],["11306","Quirbajou","11500"],["11307","Raissac-d'Aude","11200"],["11308","Raissac-sur-Lampy","11170"],["11309","Rennes-le-Château","11190"],["11310","Rennes-les-Bains","11190"],["11311","Ribaute","11220"],["11312","Ribouisse","11270"],["11313","Ricaud","11400"],["11314","Rieux-en-Val","11220"],["11315","Rieux-Minervois","11160"],["11316","Rivel","11230"],["11317","Rodome","11140"],["11318","Roquecourbe-Minervois","11700"],["11319","Roquefère","11380"],["11320","Roquefeuil","11340"],["11321","Roquefort-de-Sault","11140"],["11322","Roquefort-des-Corbières","11540"],["11323","Roquetaillade-et-Conilhac","11190"],["11324","Roubia","11200"],["11325","Rouffiac-d'Aude","11250"],["11326","Rouffiac-des-Corbières","11350"],["11327","Roullens","11290"],["11328","Routier","11240"],["11330","Rustiques","11800"],["11331","Saint-Amans","11270"],["11332","Saint-André-de-Roquelongue","11200"],["11333","Saint-Benoît","11230"],["11337","Saint-Couat-d'Aude","11700"],["11338","Saint-Couat-du-Razès","11300"],["11339","Saint-Denis","11310"],["11341","Saint-Ferriol","11500"],["11342","Saint-Frichoux","11800"],["11343","Saint-Gaudéric","11270"],["11344","Saint-Hilaire","11250"],["11345","Saint-Jean-de-Barrou","11360"],["11346","Saint-Jean-de-Paracol","11260"],["11347","Saint-Julia-de-Bec","11500"],["11348","Saint-Julien-de-Briola","11270"],["11350","Saint-Just-et-le-Bézu","11500"],["11351","Saint-Laurent-de-la-Cabrerisse","11220"],["11352","Saint-Louis-et-Parahou","11500"],["11353","Saint-Marcel-sur-Aude","11120"],["11355","Saint-Martin-de-Villereglan","11300"],["11354","Saint-Martin-des-Puits","11220"],["11356","Saint-Martin-Lalande","11400"],["11357","Saint-Martin-le-Vieil","11170"],["11358","Saint-Martin-Lys","11500"],["11359","Saint-Michel-de-Lanès","11410"],["11360","Saint-Nazaire-d'Aude","11120"],["11361","Saint-Papoul","11400"],["11362","Saint-Paulet","11320"],["11363","Saint-Pierre-des-Champs","11220"],["11364","Saint-Polycarpe","11300"],["11365","Saint-Sernin","11420"],["11334","Sainte-Camelle","11410"],["11335","Sainte-Colombe-sur-Guette","11140"],["11336","Sainte-Colombe-sur-l'Hers","11230"],["11340","Sainte-Eulalie","11170"],["11366","Sainte-Valière","11120"],["11367","Saissac","11310"],["11368","Sallèles-Cabardès","11600"],["11369","Sallèles-d'Aude","11590"],["11370","Salles-d'Aude","11110"],["11371","Salles-sur-l'Hers","11410"],["11372","Salsigne","11600"],["11373","Salvezines","11140"],["11374","Salza","11330"],["11375","Seignalens","11240"],["11377","Serres","11190"],["11378","Serviès-en-Val","11220"],["11379","Sigean","11130"],["11380","Sonnac-sur-l'Hers","11230"],["11381","Sougraigne","11190"],["11382","Souilhanels","11400"],["11383","Souilhe","11400"],["11384","Soulatgé","11330"],["11385","Soupex","11320"],["11386","Talairan","11220"],["11387","Taurize","11220"],["11388","Termes","11330"],["11389","Terroles","11580"],["11390","Thézan-des-Corbières","11200"],["11392","Tournissan","11220"],["11393","Tourouzelle","11200"],["11394","Tourreilles","11300"],["11395","Trassanel","11160"],["11396","Trausse","11160"],["11397","Trèbes","11800"],["11398","Treilles","11510"],["11399","Tréville","11400"],["11400","Tréziers","11230"],["11401","Tuchan","11350"],["11080","Val de Lambronne","11230"],["11251","Val-de-Dagne","11220"],["11131","Val-du-Faby","11260"],["11402","Valmigère","11580"],["11404","Ventenac-Cabardès","11610"],["11405","Ventenac-en-Minervois","11120"],["11406","Véraza","11580"],["11407","Verdun-en-Lauragais","11400"],["11408","Verzeille","11250"],["11409","Vignevieille","11330"],["11410","Villalier","11600"],["11411","Villanière","11600"],["11414","Villar-en-Val","11220"],["11415","Villar-Saint-Anselme","11250"],["11412","Villardebelle","11580"],["11413","Villardonnel","11600"],["11416","Villarzel-Cabardès","11600"],["11417","Villarzel-du-Razès","11300"],["11418","Villasavary","11150"],["11419","Villautou","11420"],["11420","Villebazy","11250"],["11421","Villedaigne","11200"],["11422","Villedubert","11800"],["11423","Villefloure","11570"],["11424","Villefort","11230"],["11425","Villegailhenc","11600"],["11426","Villegly","11600"],["11427","Villelongue-d'Aude","11300"],["11428","Villemagne","11310"],["11429","Villemoustaussou","11620"],["11430","Villeneuve-la-Comptal","11400"],["11431","Villeneuve-les-Corbières","11360"],["11432","Villeneuve-lès-Montréal","11290"],["11433","Villeneuve-Minervois","11160"],["11434","Villepinte","11150"],["11435","Villerouge-Termenès","11330"],["11436","Villesèque-des-Corbières","11360"],["11437","Villesèquelande","11170"],["11438","Villesiscle","11150"],["11439","Villespy","11170"],["11440","Villetritouls","11220"],["11441","Vinassan","11110"]]);
        const DEPS = {
            66: { n: 'Pyrénées-Orientales', lab: 'Pyrénées-Orientales (66)', de: 'des Pyrénées-Orientales', c: [42.6, 2.5], relief: 'montagne (Pyrénées-Orientales)' },
            11: { n: 'Aude', lab: 'Aude (11)', de: 'de l’Aude', c: [43.1, 2.4], relief: 'Aude (Corbières, Montagne Noire, plaine ou Pyrénées audoises)' }
        };
        const depDe = insee => { const d = String(insee || '').slice(0, 2); return DEPS[d] ? d : '66'; };
        const _communeLabel = c => c[1] + ' (' + c[2] + ')';
        const findCommuneByLabel = lab => { const k = String(lab || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); return COMMUNES_66.find(c => _communeLabel(c).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === k) || null; };
        const ACTIVE_INSEE = (() => { try { const v = localStorage.getItem(ACTIVE_COMMUNE_KEY); return COMMUNES_66.some(c => c[0] === v) ? v : MOSSET_INSEE; } catch (e) { return MOSSET_INSEE; } })();
        const ACTIVE_DEP = depDe(ACTIVE_INSEE), DEP = DEPS[ACTIVE_DEP];
        // v291 : plusieurs équipes par commune. Équipe 1 = la base historique de la commune ; équipes 2, 3… = bases à part, vierges au départ
        const ACTIVE_TEAM_KEY = 'acca_active_equipe_v1';
        const ACTIVE_TEAM = (() => { try { const m = JSON.parse(localStorage.getItem(ACTIVE_TEAM_KEY) || '{}') || {}, e = String(m[ACTIVE_INSEE] || ''); return /^e([2-9]|[12]\d|30)$/.test(e) ? e : ''; } catch (e) { return ''; } })();
        const IS_MOSSET_PLACE = ACTIVE_INSEE === MOSSET_INSEE; // carte, blason, météo
        const IS_MOSSET_ROOT = IS_MOSSET_PLACE && !ACTIVE_TEAM; // données historiques de Mosset
        // v434 : noms par défaut de l'équipe et de la commune actives (plus jamais « ACCA MOSSET » / « Mosset » dans une autre équipe)
        const communeDefaut = () => { const cc = COMMUNES_66.find(c => c[0] === ACTIVE_INSEE); return cc ? _communeLabel(cc) : 'Mosset (66500)'; };
        const accaDefaut = () => { if (IS_MOSSET_ROOT) return 'ACCA MOSSET'; try { const n = ACTIVE_TEAM && typeof V2 !== 'undefined' && V2.teamName && V2.teamName(); if (n) return n; } catch (e) {} const cc = COMMUNES_66.find(c => c[0] === ACTIVE_INSEE); return 'ACCA ' + (cc ? cc[1] : 'Commune').toUpperCase(); };
        // Mosset garde exactement ses données actuelles ; chaque autre commune a sa propre base, vierge
        const ROOT_NAME = ACTIVE_TEAM ? 'acca_c' + ACTIVE_INSEE + '_' + ACTIVE_TEAM + '_v1' : IS_MOSSET_ROOT ? 'acca_mosset_chasseur_autonome_v1' : 'acca_c' + ACTIVE_INSEE + '_v1';
        const fbRef = db.ref(ROOT_NAME);

        /* APP_BUILD_VERSION : défini dans index.html */
        const APP_VERSION_KEY = 'acca_mosset_app_build_v1';
        // v519 : copie de l'équipe laissée par quelqu'un qui n'est pas (ou plus) connecté : effacée avant tout le reste (voir V2.oubli)
        try { if (localStorage.getItem('acca_oubli_v1') === '1') { localStorage.removeItem('acca_oubli_v1'); Object.keys(localStorage).filter(k => /^acca_(mosset_chasseur_local|local_c|mosset_recovery|recovery_c|mosset_commune_vault|communes_vault|cab_cache_|pf_)/.test(k)).forEach(k => localStorage.removeItem(k)); } } catch (e) {}
        const STORAGE_KEY = IS_MOSSET_ROOT ? 'acca_mosset_chasseur_local_v1' : 'acca_local_c' + ACTIVE_INSEE + (ACTIVE_TEAM ? '_' + ACTIVE_TEAM : '') + '_v1';
        const SESSION_HUNTER_KEY = 'acca_mosset_hunter_session_v1';
        const BIOMETRIC_CREDS_KEY = 'acca_mosset_biometric_v1';
        const DISMISSED_ALERTS_KEY = 'acca_mosset_hunter_dismissed_alerts_v1';
        const READ_NOTIFS_KEY = 'acca_mosset_hunter_read_notifs_v1';
        const DELETED_NOTIFS_KEY = 'acca_mosset_hunter_deleted_notifs_v1';

        const $ = id => document.getElementById(id);
        const E = t => String(t ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
        const stripAccents = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

        const MOS = !IS_MOSSET_PLACE ? [[.02, -.03], [.02, .03], [-.02, .03], [-.02, -.03]].map(p => [DEP.c[0] + p[0], DEP.c[1] + p[1]]) : [
            [42.6948, 2.3155], [42.7075, 2.3010], [42.7115, 2.2740], [42.6960, 2.2510],
            [42.6730, 2.2440], [42.6515, 2.2535], [42.6415, 2.2810], [42.6425, 2.3160],
            [42.6475, 2.3480], [42.6530, 2.3755], [42.6675, 2.3845], [42.6845, 2.3760],
            [42.6935, 2.3495]
        ];

        const ANI = [
            ['Sanglier', ''],
            ['Cerf', 'CEM'],
            ['Biche', 'CEF'],
            ['Daguet', 'CEJ'],
            ['Faon', 'CEJ'],
            ['Cerf élaphe indéterminé', 'CEI'],
            ['Brocard', 'CHI'],
            ['Chevrette', 'CHI'],
            ['Chevrillard', 'CHI']
        ];

        const DAY_NAMES_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
        const now = new Date();
        const pad2 = n => String(n).padStart(2, '0');
        const toIsoLocal = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        const parseIsoLocal = iso => {
            const [y, m, dayNum] = String(iso || '').split('-').map(Number);
            return new Date(y || now.getFullYear(), (m || 1) - 1, dayNum || 1);
        };

        let D = toIsoLocal(now);
        function getTimeBasedSession(refDate = new Date()) {
            return (refDate && typeof refDate.getHours === 'function' && refDate.getHours() >= 12) ? '2' : '1';
        }
        let SESS = getTimeBasedSession(now);
        let tab = 'accueil';
        let subTabs = { territoire: 'map', action: 'kill', saison: 'bilan' };
        let homeOpenSection = 'jour';
        let homeInteractiveMode = 'overview';
        let hunterHistDate = '';
        let hunterHistSess = '';
        let hunterHistWho = false;
        let hunterRegOpen = {
            affichage: false,
            carte: false,
            notifs: false,
            securite: false,
            session: false
        };
        function selectHomeRubrique(mode) {
            homeInteractiveMode = mode;
            renderAll();
            requestAnimationFrame(() => {
                const acc = document.getElementById('v-accueil'); /* v525 : une rubrique est une page à part, on l'ouvre toujours par le haut */
                if (acc) acc.scrollTop = 0;
                try { V2.hdrMontre(); } catch (e) {}
            });
        }
        function toggleHunterRegSection(key) {
            const willOpen = !hunterRegOpen[key];
            Object.keys(hunterRegOpen).forEach(k => { hunterRegOpen[k] = false; });
            hunterRegOpen[key] = willOpen;
            renderAll();
            if (willOpen) {
                requestAnimationFrame(() => {
                    const target = document.getElementById('regl-sec-' + key);
                    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            }
        }
        let hunterCompteOpen = {
            identifiant: false,
            permis: false,
            coordonnees: false,
            securite: false
        };
        function toggleHunterCompteSection(key) {
            const willOpen = !hunterCompteOpen[key];
            Object.keys(hunterCompteOpen).forEach(k => { hunterCompteOpen[k] = false; });
            hunterCompteOpen[key] = willOpen;
            renderAll();
            if (willOpen) {
                requestAnimationFrame(() => {
                    const target = document.getElementById('compte-sec-' + key);
                    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            }
        }
        let selectedZoneFilter = '';
        let eqFilter = '';
        let eqScope = 'all';
        let bilanFilter = '';
        let bilanHunterId = '';
        let photoData = '';
        let permitPhotoDraft = '';
        let assuranceDocDraft = null;
        let validationDocDraft = null;
        let loggedHunterId = '';
        let loggedHunterLogin = '';
        let loggedHunterName = '';
        let activeRoleMode = 'hunter'; // 'hunter' | 'chief'
        let chiefSubTab = 'carnet'; // 'carnet' | 'zones' | 'equipe' | 'gibier' | 'reglages'
        let chiefDraftZonePts = [];
        let chiefDrawingZone = false;
        let addHunterOpen = false;
        let map, curBase, BL, ZL, TL, ML, mosPoly, officialMossetLayer = null, officialMossetLoading = false;
        let miniMap = null;
        let _weatherCache = {};

        let s = {"name": "ACCA MOSSET", "departement": "Pyrénées-Orientales (66)", "commune": "Mosset (66500)", "weatherCityLabel": "Mosset (66500)", "weatherLat": 42.6692, "weatherLng": 2.3489, "weatherElevation": 750, "meteoFranceUrl": "https://pro.meteofrance.com/page/index/affiche/id/247399/insee/66119002", "seasonLabel": "2026-2027", "season": "2026-09-13", "seasonEnd": "2027-02-28", "showMosset": true, "showAllZones": false, "uiTheme": "forest", "uiFontSize": "normal", "uiCompactCards": false, "defaultMapLayer": "hyb", "defaultConsigneText": "Tir fichant 30° - gilet fluo - arme déchargée hors poste", "avisAcca": "", "boarSeasonTotal": 0, "mossetPts": [[42.63636, 2.3533], [42.637816, 2.350255], [42.639298, 2.347264], [42.640025, 2.345743], [42.640609, 2.345136], [42.644255, 2.341901], [42.644165, 2.335563], [42.644054, 2.328867], [42.644393, 2.328332], [42.644653, 2.327888], [42.645813, 2.325758], [42.646037, 2.325387], [42.646434, 2.324835], [42.647406, 2.323724], [42.64774, 2.323197], [42.647812, 2.322989], [42.647625, 2.322702], [42.647451, 2.322534], [42.647391, 2.32243], [42.647333, 2.322161], [42.647231, 2.32184], [42.647407, 2.321389], [42.647493, 2.321086], [42.647765, 2.320321], [42.648932, 2.31745], [42.650279, 2.315137], [42.650862, 2.314225], [42.650862, 2.313555], [42.650951, 2.312887], [42.651176, 2.312399], [42.651499, 2.312218], [42.652307, 2.312156], [42.653026, 2.3119], [42.655773, 2.310075], [42.658916, 2.307761], [42.65914, 2.307274], [42.659139, 2.306472], [42.658825, 2.305741], [42.657927, 2.304464], [42.657837, 2.303856], [42.657836, 2.302517], [42.658151, 2.302275], [42.658645, 2.301727], [42.659049, 2.300923], [42.659092, 2.300071], [42.658823, 2.298733], [42.658733, 2.298003], [42.65989, 2.295751], [42.660711, 2.294863], [42.661181, 2.29413], [42.661772, 2.293496], [42.661926, 2.293173], [42.662024, 2.292887], [42.661989, 2.291899], [42.661561, 2.29093], [42.660879, 2.289447], [42.660323, 2.288211], [42.659886, 2.287429], [42.65941, 2.286359], [42.658951, 2.284279], [42.658637, 2.283549], [42.658322, 2.283245], [42.658097, 2.282697], [42.658052, 2.281785], [42.658231, 2.281116], [42.658635, 2.280567], [42.659173, 2.280142], [42.659496, 2.279654], [42.659496, 2.278851], [42.659406, 2.278548], [42.659451, 2.277452], [42.659539, 2.274532], [42.659897, 2.272938], [42.660256, 2.271903], [42.660524, 2.27093], [42.660568, 2.269895], [42.660479, 2.269531], [42.660209, 2.268984], [42.659922, 2.268777], [42.658897, 2.268316], [42.657459, 2.266298], [42.657235, 2.266116], [42.657055, 2.265811], [42.656829, 2.26496], [42.656111, 2.264109], [42.654574, 2.262639], [42.654125, 2.262457], [42.654123, 2.260937], [42.654347, 2.259598], [42.654793, 2.255631], [42.65489, 2.253259], [42.654836, 2.252468], [42.654888, 2.250692], [42.654609, 2.249719], [42.654293, 2.248381], [42.653798, 2.246679], [42.653482, 2.244842], [42.653029, 2.240816], [42.652355, 2.238992], [42.651454, 2.236621], [42.6506, 2.235394], [42.649781, 2.233875], [42.649106, 2.232355], [42.648476, 2.231141], [42.648431, 2.230471], [42.648205, 2.228879], [42.647754, 2.22748], [42.647394, 2.226812], [42.647484, 2.226629], [42.648157, 2.226141], [42.648919, 2.224984], [42.64977, 2.223328], [42.649949, 2.222659], [42.650082, 2.220834], [42.652599, 2.214916], [42.654446, 2.212832], [42.654536, 2.212528], [42.654624, 2.211372], [42.654577, 2.209851], [42.654397, 2.208939], [42.654082, 2.20838], [42.653443, 2.207772], [42.653174, 2.207652], [42.653039, 2.207835], [42.652365, 2.207472], [42.651871, 2.207046], [42.651736, 2.206803], [42.651598, 2.204249], [42.651325, 2.201379], [42.651683, 2.200952], [42.652266, 2.199794], [42.652399, 2.198882], [42.652668, 2.19803], [42.652665, 2.196375], [42.652529, 2.195646], [42.652079, 2.194735], [42.651629, 2.193641], [42.651628, 2.19291], [42.651762, 2.192363], [42.652076, 2.192179], [42.652659, 2.191801], [42.654149, 2.191188], [42.654912, 2.191188], [42.655945, 2.191367], [42.656978, 2.191243], [42.65757, 2.19118], [42.658155, 2.191301], [42.659054, 2.192162], [42.659324, 2.192892], [42.659506, 2.194107], [42.660171, 2.19493], [42.660406, 2.196113], [42.660622, 2.196838], [42.661884, 2.199773], [42.662235, 2.200719], [42.663027, 2.202446], [42.664297, 2.204226], [42.664444, 2.204654], [42.664782, 2.204949], [42.665635, 2.204947], [42.666481, 2.205411], [42.666893, 2.206028], [42.667006, 2.206433], [42.667081, 2.206871], [42.666982, 2.207127], [42.666683, 2.207618], [42.666681, 2.208546], [42.666726, 2.208911], [42.669653, 2.214222], [42.670083, 2.215063], [42.670372, 2.215534], [42.670514, 2.215677], [42.670875, 2.215626], [42.67108, 2.21573], [42.671571, 2.216371], [42.672115, 2.217265], [42.672222, 2.217502], [42.672302, 2.217814], [42.672259, 2.218193], [42.67213, 2.219023], [42.67271, 2.219461], [42.67286, 2.219739], [42.672948, 2.219968], [42.673125, 2.220848], [42.673126, 2.221639], [42.673024, 2.222367], [42.672887, 2.222672], [42.67308, 2.223035], [42.673306, 2.223601], [42.673525, 2.223921], [42.673938, 2.224428], [42.674112, 2.224756], [42.67418, 2.224993], [42.674231, 2.225779], [42.674324, 2.226688], [42.674518, 2.227847], [42.675033, 2.230025], [42.675213, 2.230633], [42.675781, 2.233097], [42.676108, 2.235793], [42.676178, 2.237533], [42.676209, 2.238656], [42.676578, 2.239349], [42.681336, 2.246493], [42.681573, 2.246755], [42.682409, 2.247124], [42.686261, 2.249142], [42.687798, 2.250173], [42.687904, 2.250283], [42.68889, 2.252487], [42.689682, 2.252985], [42.690741, 2.253633], [42.692363, 2.254636], [42.693449, 2.255277], [42.693967, 2.255556], [42.694253, 2.255546], [42.694809, 2.255474], [42.695321, 2.255424], [42.697179, 2.255318], [42.698188, 2.255314], [42.70058, 2.26171], [42.700982, 2.262828], [42.70125, 2.263418], [42.701658, 2.26452], [42.702285, 2.264557], [42.702889, 2.26453], [42.703624, 2.264546], [42.70624, 2.264533], [42.709255, 2.264714], [42.706268, 2.268907], [42.704624, 2.271135], [42.704018, 2.271911], [42.703306, 2.274439], [42.702538, 2.276966], [42.702712, 2.277573], [42.702596, 2.278219], [42.701808, 2.281576], [42.701633, 2.282557], [42.701501, 2.284125], [42.701862, 2.285514], [42.701707, 2.285956], [42.700236, 2.290538], [42.700262, 2.291521], [42.700374, 2.292459], [42.700457, 2.29272], [42.700556, 2.292873], [42.701073, 2.293271], [42.701031, 2.294945], [42.700989, 2.297102], [42.701674, 2.297465], [42.701803, 2.29851], [42.702558, 2.298916], [42.702683, 2.300868], [42.702986, 2.301449], [42.704003, 2.302827], [42.704365, 2.303367], [42.704823, 2.305107], [42.704853, 2.305292], [42.704957, 2.30529], [42.705952, 2.305418], [42.706052, 2.307371], [42.706231, 2.311385], [42.706235, 2.311827], [42.706275, 2.314216], [42.706457, 2.3166], [42.706703, 2.320139], [42.7077, 2.321946], [42.708145, 2.322891], [42.707948, 2.325891], [42.707701, 2.330251], [42.707628, 2.331719], [42.707445, 2.334002], [42.707081, 2.33716], [42.707053, 2.337542], [42.706661, 2.339635], [42.706519, 2.340262], [42.706267, 2.341195], [42.706465, 2.341769], [42.706178, 2.344071], [42.705208, 2.346904], [42.704141, 2.349387], [42.703067, 2.352087], [42.701696, 2.355547], [42.70074, 2.357638], [42.700819, 2.358106], [42.700969, 2.358405], [42.701157, 2.358605], [42.701277, 2.358991], [42.70141, 2.359351], [42.701608, 2.359614], [42.701736, 2.359934], [42.701842, 2.360065], [42.702071, 2.360488], [42.70231, 2.360646], [42.702672, 2.361076], [42.702868, 2.361364], [42.703126, 2.361567], [42.70356, 2.361981], [42.703715, 2.362084], [42.704125, 2.362285], [42.7038, 2.363068], [42.70234, 2.365007], [42.701751, 2.365712], [42.700796, 2.366358], [42.69907, 2.367631], [42.697666, 2.368524], [42.696978, 2.368999], [42.696333, 2.369607], [42.695729, 2.370406], [42.695307, 2.372137], [42.694758, 2.374533], [42.694492, 2.375578], [42.694014, 2.377175], [42.693003, 2.376908], [42.691449, 2.37655], [42.690421, 2.376279], [42.689917, 2.376221], [42.689473, 2.376245], [42.688784, 2.376366], [42.688307, 2.376518], [42.687774, 2.376632], [42.6872, 2.375883], [42.686808, 2.375407], [42.686484, 2.374969], [42.684941, 2.375404], [42.684099, 2.375632], [42.683355, 2.375802], [42.682752, 2.375878], [42.681657, 2.375952], [42.68059, 2.376008], [42.679664, 2.376027], [42.678119, 2.376043], [42.676694, 2.376123], [42.675239, 2.376046], [42.675145, 2.376094], [42.674851, 2.376145], [42.674452, 2.376052], [42.674142, 2.376045], [42.673268, 2.37621], [42.671731, 2.376418], [42.670809, 2.376505], [42.669154, 2.37738], [42.66716, 2.377263], [42.665968, 2.37711], [42.665406, 2.377109], [42.664382, 2.377261], [42.663492, 2.377239], [42.662496, 2.377913], [42.662026, 2.378217], [42.661378, 2.37832], [42.660412, 2.378254], [42.659936, 2.378001], [42.65946, 2.377879], [42.6577, 2.377818], [42.657026, 2.377938], [42.656487, 2.377695], [42.653516, 2.375491], [42.652932, 2.374335], [42.652305, 2.373361], [42.65199, 2.372813], [42.650438, 2.370271], [42.650412, 2.370071], [42.649827, 2.369697], [42.649019, 2.368967], [42.64875, 2.368846], [42.641637, 2.370484], [42.640784, 2.370605], [42.639616, 2.372198], [42.638978, 2.372805], [42.637003, 2.371333], [42.636689, 2.370359], [42.636195, 2.369022], [42.63493, 2.367075], [42.634571, 2.364874], [42.634617, 2.364448], [42.634707, 2.361104], [42.634887, 2.360727], [42.636737, 2.356592], [42.636782, 2.356166], [42.63636, 2.3533]], "zones": [{"col": "#7c4a27", "id": "z1797015051635", "nom": "Soulane", "pts": [[42.663472, 2.34365], [42.662809, 2.341762], [42.661042, 2.340174], [42.658833, 2.338929], [42.655866, 2.335539], [42.654635, 2.333736], [42.654856, 2.331419], [42.655835, 2.330775], [42.65615, 2.329187], [42.655456, 2.328415], [42.656035, 2.327113], [42.657108, 2.324452], [42.657265, 2.323251], [42.659064, 2.322736], [42.660832, 2.32398], [42.661999, 2.326555], [42.663041, 2.326899], [42.664903, 2.326298], [42.664871, 2.324595], [42.664777, 2.322793], [42.665018, 2.321334], [42.665492, 2.319102], [42.666323, 2.318573], [42.667396, 2.318058], [42.670173, 2.318959], [42.671235, 2.319632], [42.673728, 2.320619], [42.674579, 2.321348], [42.674611, 2.322807], [42.674927, 2.325425], [42.674453, 2.327185], [42.673749, 2.329245], [42.673338, 2.331262], [42.67378, 2.332506], [42.673275, 2.334867], [42.672634, 2.336941], [42.671561, 2.339172], [42.670804, 2.341318], [42.669321, 2.342963], [42.667837, 2.343993], [42.666291, 2.344551], [42.663546, 2.343607]]}, {"col": "#dc2626", "id": "z1797015226679", "nom": "Bergerie", "pts": [[42.674211, 2.33139], [42.675552, 2.332292], [42.67631, 2.333086], [42.676604, 2.333694], [42.677235, 2.333214], [42.67845, 2.33285], [42.679743, 2.332463], [42.680879, 2.332227], [42.681794, 2.33212], [42.682209, 2.331605], [42.682777, 2.33104], [42.682761, 2.329345], [42.68202, 2.329023], [42.680995, 2.328358], [42.680401, 2.327178], [42.68039, 2.325325], [42.681074, 2.323329], [42.681815, 2.322257], [42.682262, 2.322156], [42.682546, 2.321534], [42.683035, 2.320397], [42.68264, 2.319689], [42.681442, 2.318873], [42.679959, 2.319453], [42.679396, 2.318437], [42.679444, 2.316334], [42.679601, 2.314317], [42.678607, 2.314317], [42.677929, 2.316291], [42.677945, 2.318566], [42.67774, 2.319853], [42.677156, 2.320561], [42.676446, 2.321334], [42.675878, 2.321913], [42.675468, 2.322471], [42.675642, 2.323666], [42.675957, 2.324803], [42.675673, 2.326112], [42.675594, 2.327528], [42.675158, 2.329295], [42.674637, 2.33011], [42.674227, 2.331355]]}, {"col": "#eab308", "id": "z1797019538487", "nom": "Carrière ", "pts": [[42.678439, 2.313352], [42.678692, 2.315068], [42.680648, 2.314467], [42.682004, 2.313609], [42.683455, 2.312922], [42.68478, 2.31215], [42.685664, 2.311034], [42.685622, 2.309747], [42.685511, 2.308838], [42.685432, 2.307401], [42.685338, 2.305984], [42.68528, 2.304626], [42.685501, 2.303317], [42.685595, 2.302201], [42.685743, 2.3014], [42.686074, 2.300649], [42.686358, 2.299876], [42.686405, 2.299075], [42.686358, 2.29768], [42.685727, 2.295256], [42.68508, 2.293282], [42.683724, 2.293282], [42.682178, 2.294075], [42.681184, 2.294762], [42.680537, 2.295706], [42.680716, 2.297173], [42.680243, 2.299018], [42.679775, 2.300928], [42.679869, 2.302852], [42.679617, 2.303925], [42.679302, 2.305233], [42.679344, 2.306743], [42.679328, 2.308781], [42.67917, 2.310884], [42.678823, 2.311914], [42.678397, 2.313352]]}, {"col": "#2563eb", "id": "z1797020122362", "nom": "Bas Mafia", "pts": [[42.678539, 2.313688], [42.678444, 2.31504], [42.678965, 2.320311], [42.679249, 2.321012], [42.680637, 2.320175], [42.68273, 2.321048], [42.684118, 2.319002], [42.6862, 2.316942], [42.687588, 2.315612], [42.688261, 2.314997], [42.689649, 2.313216], [42.68998, 2.311306], [42.689696, 2.310083], [42.689055, 2.308509], [42.688329, 2.306385], [42.688187, 2.305098], [42.687877, 2.304039], [42.686505, 2.303503], [42.684628, 2.303932], [42.683108, 2.304876], [42.682698, 2.307687], [42.682425, 2.309189], [42.681594, 2.309375], [42.680395, 2.30974], [42.679591, 2.310576], [42.678613, 2.313688]]}, {"col": "#9333ea", "id": "z1797020350408", "nom": "Planes", "pts": [[42.672844, 2.321491], [42.671298, 2.32162], [42.668616, 2.321663], [42.666502, 2.321105], [42.664051, 2.320161], [42.664461, 2.318444], [42.665218, 2.316899], [42.665629, 2.315097], [42.665692, 2.31308], [42.665597, 2.311249], [42.666133, 2.309661], [42.667301, 2.308288], [42.66809, 2.307215], [42.668658, 2.305799], [42.669594, 2.30514], [42.670762, 2.30454], [42.671329, 2.303166], [42.670888, 2.300892], [42.671403, 2.298946], [42.671866, 2.297473], [42.672245, 2.295113], [42.67297, 2.292838], [42.672676, 2.288547], [42.673728, 2.28766], [42.675368, 2.28663], [42.676756, 2.286329], [42.678334, 2.286544], [42.678902, 2.288604], [42.679123, 2.290578], [42.679249, 2.292967], [42.679501, 2.294683], [42.679975, 2.297087], [42.678755, 2.301507], [42.678281, 2.304254], [42.678071, 2.308574], [42.677535, 2.310805], [42.676914, 2.315855], [42.675842, 2.316928], [42.674737, 2.316413], [42.675147, 2.318387], [42.674422, 2.320275], [42.672939, 2.321434]]}, {"col": "#db2777", "id": "z1797021093799", "nom": "Saradera", "pts": [[42.668174, 2.282495], [42.670919, 2.284169], [42.672686, 2.284985], [42.675084, 2.285757], [42.677261, 2.285843], [42.678492, 2.285628], [42.678807, 2.28374], [42.67906, 2.281208], [42.67947, 2.27932], [42.679912, 2.277904], [42.680669, 2.275844], [42.681447, 2.274027], [42.681973, 2.27201], [42.682414, 2.271023], [42.681705, 2.270701], [42.680648, 2.270615], [42.679812, 2.271023], [42.678755, 2.271559], [42.678092, 2.271967], [42.677288, 2.271817], [42.676346, 2.269957], [42.675258, 2.269056], [42.67469, 2.26927], [42.674374, 2.270129], [42.674001, 2.271502], [42.673906, 2.272725], [42.673244, 2.273498], [42.67255, 2.273862], [42.672087, 2.273698], [42.670904, 2.272797], [42.66972, 2.272303], [42.669436, 2.272732], [42.669179, 2.275293], [42.668768, 2.276087], [42.667953, 2.277861], [42.667843, 2.279341], [42.668127, 2.282302]]}, {"col": "#64748b", "id": "z1797021576323", "nom": "Mafia", "pts": [[42.684139, 2.310777], [42.683871, 2.312622], [42.684018, 2.313759], [42.685106, 2.315669], [42.685885, 2.318423], [42.68763, 2.320118], [42.68886, 2.320075], [42.692519, 2.320075], [42.695831, 2.319231], [42.697493, 2.318144], [42.69908, 2.31667], [42.700468, 2.313924], [42.701635, 2.311521], [42.702644, 2.30916], [42.703464, 2.307358], [42.704126, 2.304955], [42.703012, 2.302752], [42.701687, 2.299962], [42.700436, 2.299032], [42.699217, 2.297487], [42.697924, 2.296543], [42.69622, 2.296157], [42.693792, 2.297058], [42.691615, 2.299032], [42.689996, 2.301378], [42.688492, 2.302365], [42.687199, 2.30391], [42.686158, 2.304854], [42.685306, 2.306657], [42.684612, 2.308717], [42.684139, 2.310777]]}, {"col": "#0d9488", "id": "z1797022237304", "nom": "Cantine", "pts": [[42.685064, 2.271996], [42.685117, 2.274156], [42.685495, 2.27555], [42.685338, 2.277288], [42.6863, 2.278168], [42.687152, 2.277782], [42.68896, 2.277167], [42.691011, 2.276223], [42.69213, 2.275472], [42.692383, 2.27412], [42.692383, 2.272847], [42.692351, 2.271903], [42.692446, 2.270401], [42.692556, 2.269285], [42.692561, 2.267554], [42.692588, 2.266402], [42.692572, 2.26475], [42.692651, 2.262876], [42.691988, 2.261117], [42.690238, 2.260258], [42.689286, 2.258434], [42.688829, 2.256289], [42.688177, 2.254579], [42.687262, 2.253077], [42.685622, 2.252884], [42.683682, 2.254171], [42.681142, 2.255566], [42.680984, 2.257948], [42.680963, 2.260294], [42.681768, 2.260616], [42.682735, 2.261209], [42.682893, 2.261961], [42.683114, 2.262454], [42.683492, 2.263398], [42.683603, 2.264578], [42.683634, 2.265587], [42.684581, 2.265716], [42.684896, 2.266273], [42.684628, 2.267067], [42.684376, 2.267754], [42.68447, 2.268462], [42.684675, 2.269428], [42.684959, 2.270865], [42.685117, 2.271917]]}, {"col": "#c2a878", "id": "z1797022447273", "nom": "Haut Saradera", "pts": [[42.672297, 2.273802], [42.671592, 2.273176], [42.670725, 2.272403], [42.669431, 2.271588], [42.668379, 2.269979], [42.665381, 2.265537], [42.665492, 2.264378], [42.666928, 2.264035], [42.668253, 2.264228], [42.669368, 2.264185], [42.670283, 2.263563], [42.670614, 2.262683], [42.671109, 2.26141], [42.671298, 2.260323], [42.670777, 2.258863], [42.670499, 2.255781], [42.672281, 2.255738], [42.673212, 2.256167], [42.673749, 2.258248], [42.673649, 2.2597], [42.674869, 2.262304], [42.675673, 2.263806], [42.675673, 2.264614], [42.676304, 2.266631], [42.675831, 2.267833], [42.674664, 2.268133], [42.673969, 2.269464], [42.673628, 2.271473], [42.673202, 2.272668], [42.672287, 2.273612]]}, {"col": "#dc2626", "id": "z1797022894160", "nom": "Crête ", "pts": [[42.701766, 2.280471], [42.701466, 2.282789], [42.701346, 2.283854], [42.701551, 2.285035], [42.701677, 2.285678], [42.701551, 2.286601], [42.701051, 2.287581], [42.700704, 2.288804], [42.700163, 2.290435], [42.700242, 2.292581], [42.700573, 2.29316], [42.700936, 2.29331], [42.70093, 2.296], [42.701088, 2.298017], [42.701593, 2.299132], [42.701309, 2.300677], [42.699858, 2.302694], [42.698912, 2.304454], [42.697587, 2.304282], [42.69601, 2.304454], [42.694685, 2.303081], [42.693297, 2.30175], [42.692351, 2.299404], [42.691563, 2.296014], [42.69172, 2.294383], [42.691889, 2.292295], [42.69274, 2.290106], [42.693687, 2.288861], [42.694328, 2.286615], [42.695337, 2.283912], [42.695905, 2.28168], [42.696441, 2.280393], [42.697671, 2.281208], [42.69827, 2.280779], [42.698744, 2.27932], [42.699847, 2.279792], [42.701487, 2.280307]]}, {"col": "#9333ea", "id": "z1797023251082", "nom": "Haut de la Soulane", "pts": [[42.656918, 2.323301], [42.658907, 2.324567], [42.66008, 2.325854], [42.66079, 2.326798], [42.662441, 2.328873], [42.664571, 2.329881], [42.665297, 2.329452], [42.665765, 2.328873], [42.666176, 2.327435], [42.66627, 2.326062], [42.665145, 2.322757], [42.664435, 2.321169], [42.663967, 2.319882], [42.663556, 2.31883], [42.662965, 2.317722], [42.66257, 2.316563], [42.662123, 2.315304], [42.661494, 2.313237], [42.660953, 2.311463], [42.660527, 2.309897], [42.65958, 2.308116], [42.657292, 2.309296], [42.65503, 2.311714], [42.654288, 2.311928], [42.652557, 2.312379], [42.651327, 2.312765], [42.650648, 2.314718], [42.649864, 2.31559], [42.648665, 2.316341], [42.648223, 2.316363], [42.647007, 2.317243], [42.646366, 2.317729], [42.646129, 2.318416], [42.646318, 2.320068], [42.646071, 2.32094], [42.645955, 2.323308], [42.646618, 2.325368], [42.648386, 2.3276], [42.650153, 2.327299], [42.652237, 2.325797], [42.654257, 2.324982], [42.656845, 2.323222]]}], "postes": [{"id": "m1", "lat": 42.6882, "lng": 2.3174, "nom": "Col de Jau", "notes": "", "numero": "Poste N°1", "photo": "", "zone2Id": "", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323"]}, {"id": "m1797015057961", "lat": 42.666901, "lng": 2.332807, "nom": "", "notes": "", "numero": "Cerisier", "photo": "", "zone2Id": "", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635"]}, {"id": "m1797015064682", "lat": 42.665218, "lng": 2.327414, "nom": "", "notes": "", "numero": "Poste Marty", "photo": "", "zone2Id": "z1797023251082", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635", "z1797023251082"]}, {"id": "m1797015068925", "lat": 42.667269, "lng": 2.327993, "nom": "", "notes": "", "numero": "Bouteille", "photo": "", "zone2Id": "", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635"]}, {"id": "m1797015090125", "lat": 42.662068, "lng": 2.32825, "nom": "", "notes": "", "numero": "Poste N°5", "photo": "", "zone2Id": "z1797023251082", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635", "z1797023251082"]}, {"id": "m1797015094154", "lat": 42.660585, "lng": 2.325826, "nom": "", "notes": "", "numero": "Châtaignier ", "photo": "", "zone2Id": "z1797023251082", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635", "z1797023251082"]}, {"id": "m1797015099710", "lat": 42.661284, "lng": 2.331083, "nom": "", "notes": "", "numero": "Poste N°7", "photo": "", "zone2Id": "", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635"]}, {"id": "m1797015104652", "lat": 42.661978, "lng": 2.334709, "nom": "", "notes": "", "numero": "Palette", "photo": "", "zone2Id": "", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635"]}, {"id": "m1797015115304", "lat": 42.67174, "lng": 2.320905, "nom": "", "notes": "", "numero": "Mur", "photo": "", "zone2Id": "z1797020350408", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635", "z1797020350408"]}, {"id": "m1797015118727", "lat": 42.67032, "lng": 2.321184, "nom": "", "notes": "", "numero": "Mirador", "photo": "", "zone2Id": "z1797020350408", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635", "z1797020350408"]}, {"id": "m1797015123222", "lat": 42.669436, "lng": 2.320175, "nom": "", "notes": "", "numero": "Fatge", "photo": "", "zone2Id": "z1797020350408", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635", "z1797020350408"]}, {"id": "m1797015126499", "lat": 42.667732, "lng": 2.320476, "nom": "", "notes": "", "numero": "Tartere", "photo": "", "zone2Id": "z1797020350408", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635", "z1797020350408"]}, {"id": "m1797015134173", "lat": 42.673044, "lng": 2.33114, "nom": "", "notes": "", "numero": "Roc de Caraou", "photo": "", "zone2Id": "", "zoneId": "z1797015051635", "zoneIds": ["z1797015051635"]}, {"id": "m1797015246780", "lat": 42.676877, "lng": 2.327256, "nom": "", "notes": "", "numero": "Roche", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797015253291", "lat": 42.67693, "lng": 2.329466, "nom": "", "notes": "", "numero": "Porte", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797015266434", "lat": 42.681205, "lng": 2.331812, "nom": "", "notes": "", "numero": "Poste N°16", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797015269344", "lat": 42.679233, "lng": 2.332156, "nom": "", "notes": "", "numero": "Poste N°17", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797015276683", "lat": 42.676388, "lng": 2.329853, "nom": "", "notes": "", "numero": "Passage en béton ", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797015279927", "lat": 42.67474, "lng": 2.330185, "nom": "", "notes": "", "numero": "Canal", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797015288168", "lat": 42.67622, "lng": 2.326387, "nom": "", "notes": "", "numero": "Vic", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797015297298", "lat": 42.678781, "lng": 2.320071, "nom": "", "notes": "", "numero": "Virage Tienou", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797015314556", "lat": 42.678886, "lng": 2.323472, "nom": "", "notes": "", "numero": "Poste N°22", "photo": "", "zone2Id": "", "zoneId": "z1797015226679", "zoneIds": ["z1797015226679"]}, {"id": "m1797019549505", "lat": 42.683319, "lng": 2.311785, "nom": "", "notes": "", "numero": "Poste N°23", "photo": "", "zone2Id": "z1797020122362", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487", "z1797020122362"]}, {"id": "m1797019573283", "lat": 42.684228, "lng": 2.309525, "nom": "", "notes": "", "numero": "Poste N°24", "photo": "", "zone2Id": "z1797020122362", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487", "z1797020122362"]}, {"id": "m1797019575898", "lat": 42.683424, "lng": 2.309031, "nom": "", "notes": "", "numero": "Poste N°25", "photo": "", "zone2Id": "", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487"]}, {"id": "m1797019592457", "lat": 42.6833, "lng": 2.306381, "nom": "", "notes": "", "numero": "Poste N°27", "photo": "", "zone2Id": "", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487"]}, {"id": "m1797019594803", "lat": 42.681936, "lng": 2.305384, "nom": "", "notes": "", "numero": "Poste N°28", "photo": "", "zone2Id": "", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487"]}, {"id": "m1797019599046", "lat": 42.68288, "lng": 2.304003, "nom": "", "notes": "", "numero": "Poste N°29", "photo": "", "zone2Id": "", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487"]}, {"id": "m1797019604672", "lat": 42.682004, "lng": 2.301546, "nom": "", "notes": "", "numero": "Poste N°30", "photo": "", "zone2Id": "", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487"]}, {"id": "m1797019609614", "lat": 42.682512, "lng": 2.298996, "nom": "", "notes": "", "numero": "Poste N°31", "photo": "", "zone2Id": "", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487"]}, {"id": "m1797019613377", "lat": 42.681428, "lng": 2.297702, "nom": "", "notes": "", "numero": "Poste N°32", "photo": "", "zone2Id": "", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487"]}, {"id": "m1797019652500", "lat": 42.679688, "lng": 2.305698, "nom": "", "notes": "", "numero": "Poste N°33", "photo": "", "zone2Id": "", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487"]}, {"id": "m1797020025981", "lat": 42.681505, "lng": 2.312171, "nom": "", "notes": "", "numero": "Poste N°33", "photo": "", "zone2Id": "z1797020122362", "zoneId": "z1797019538487", "zoneIds": ["z1797019538487", "z1797020122362"]}, {"id": "m1797020193608", "lat": 42.684662, "lng": 2.306671, "nom": "", "notes": "", "numero": "Poste N°34", "photo": "", "zone2Id": "", "zoneId": "z1797020122362", "zoneIds": ["z1797020122362"]}, {"id": "m1797020199067", "lat": 42.685703, "lng": 2.305645, "nom": "", "notes": "", "numero": "Poste N°35", "photo": "", "zone2Id": "", "zoneId": "z1797020122362", "zoneIds": ["z1797020122362"]}, {"id": "m1797020213827", "lat": 42.687722, "lng": 2.305516, "nom": "", "notes": "", "numero": "Poste N°36", "photo": "", "zone2Id": "z1797021576323", "zoneId": "z1797020122362", "zoneIds": ["z1797020122362", "z1797021576323"]}, {"id": "m1797020221513", "lat": 42.68922, "lng": 2.310909, "nom": "", "notes": "", "numero": "Poste N°37", "photo": "", "zone2Id": "z1797021576323", "zoneId": "z1797020122362", "zoneIds": ["z1797020122362", "z1797021576323"]}, {"id": "m1797020226325", "lat": 42.687541, "lng": 2.311327, "nom": "", "notes": "", "numero": "Poste N°38", "photo": "", "zone2Id": "z1797021576323", "zoneId": "z1797020122362", "zoneIds": ["z1797020122362", "z1797021576323"]}, {"id": "m1797020236759", "lat": 42.68393, "lng": 2.313209, "nom": "", "notes": "", "numero": "Poste N°39", "photo": "", "zone2Id": "", "zoneId": "z1797020122362", "zoneIds": ["z1797020122362"]}, {"id": "m1797020955180", "lat": 42.675494, "lng": 2.313116, "nom": "", "notes": "", "numero": "Poste N°40", "photo": "", "zone2Id": "", "zoneId": "z1797020350408", "zoneIds": ["z1797020350408"]}, {"id": "m1797020967328", "lat": 42.675973, "lng": 2.298081, "nom": "", "notes": "", "numero": "Petite maginaux bas ", "photo": "", "zone2Id": "", "zoneId": "z1797020350408", "zoneIds": ["z1797020350408"]}, {"id": "m1797020969940", "lat": 42.674269, "lng": 2.296901, "nom": "", "notes": "", "numero": "Petite maginaux haut ", "photo": "", "zone2Id": "", "zoneId": "z1797020350408", "zoneIds": ["z1797020350408"]}, {"id": "m1797020972906", "lat": 42.674206, "lng": 2.299562, "nom": "", "notes": "", "numero": "Poste J.Pons", "photo": "", "zone2Id": "", "zoneId": "z1797020350408", "zoneIds": ["z1797020350408"]}, {"id": "m1797021003705", "lat": 42.667159, "lng": 2.311771, "nom": "", "notes": "", "numero": "Grande maginaux bas ", "photo": "", "zone2Id": "", "zoneId": "z1797020350408", "zoneIds": ["z1797020350408"]}, {"id": "m1797021007049", "lat": 42.666007, "lng": 2.311127, "nom": "", "notes": "", "numero": "Grande maginaux haut ", "photo": "", "zone2Id": "", "zoneId": "z1797020350408", "zoneIds": ["z1797020350408"]}, {"id": "m1797021102867", "lat": 42.676399, "lng": 2.284884, "nom": "", "notes": "", "numero": "Poste N°46", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021107093", "lat": 42.675352, "lng": 2.282052, "nom": "", "notes": "", "numero": "Poste N°47", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021116732", "lat": 42.673323, "lng": 2.275736, "nom": "", "notes": "", "numero": "Poste N°48", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021124150", "lat": 42.674616, "lng": 2.276459, "nom": "", "notes": "", "numero": "Poste N°49", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021135569", "lat": 42.675137, "lng": 2.278283, "nom": "", "notes": "", "numero": "Poste N°50", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021139027", "lat": 42.676225, "lng": 2.279119, "nom": "", "notes": "", "numero": "Poste N°51", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021147845", "lat": 42.677114, "lng": 2.275236, "nom": "", "notes": "", "numero": "Poste N°52", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021153074", "lat": 42.671298, "lng": 2.273784, "nom": "", "notes": "", "numero": "Poste N°53", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021159146", "lat": 42.671613, "lng": 2.277839, "nom": "", "notes": "", "numero": "Poste N°54", "photo": "", "zone2Id": "", "zoneId": "z1797021093799", "zoneIds": ["z1797021093799"]}, {"id": "m1797021733680", "lat": 42.696226, "lng": 2.318273, "nom": "", "notes": "", "numero": "Poste N°55", "photo": "", "zone2Id": "", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323"]}, {"id": "m1797021744745", "lat": 42.694307, "lng": 2.316878, "nom": "", "notes": "", "numero": "Poste N°56", "photo": "", "zone2Id": "", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323"]}, {"id": "m1797021760106", "lat": 42.691166, "lng": 2.306929, "nom": "", "notes": "", "numero": "Poste N°57", "photo": "", "zone2Id": "", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323"]}, {"id": "m1797021770141", "lat": 42.693768, "lng": 2.30724, "nom": "", "notes": "", "numero": "Poste N°58", "photo": "", "zone2Id": "", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323"]}, {"id": "m1797021777294", "lat": 42.695537, "lng": 2.31141, "nom": "", "notes": "", "numero": "Poste N°59", "photo": "", "zone2Id": "", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323"]}, {"id": "m1797021788230", "lat": 42.70297, "lng": 2.306893, "nom": "", "notes": "", "numero": "Poste N°60", "photo": "", "zone2Id": "", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323"]}, {"id": "m1797021791323", "lat": 42.70174, "lng": 2.305012, "nom": "", "notes": "", "numero": "Poste N°61", "photo": "", "zone2Id": "", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323"]}, {"id": "m1797021804123", "lat": 42.698891, "lng": 2.297888, "nom": "", "notes": "", "numero": "Poste N°62", "photo": "", "zone2Id": "z1797022894160", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323", "z1797022894160"]}, {"id": "m1797021808928", "lat": 42.698386, "lng": 2.300677, "nom": "", "notes": "", "numero": "Poste N°63", "photo": "", "zone2Id": "z1797022894160", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323", "z1797022894160"]}, {"id": "m1797021819415", "lat": 42.696336, "lng": 2.302444, "nom": "", "notes": "", "numero": "Poste N°64", "photo": "", "zone2Id": "z1797022894160", "zoneId": "z1797021576323", "zoneIds": ["z1797021576323", "z1797022894160"]}, {"id": "m1797022256149", "lat": 42.686012, "lng": 2.262027, "nom": "", "notes": "", "numero": "Poste N°65", "photo": "", "zone2Id": "", "zoneId": "z1797022237304", "zoneIds": ["z1797022237304"]}, {"id": "m1797022262855", "lat": 42.687675, "lng": 2.261589, "nom": "", "notes": "", "numero": "Poste N°66", "photo": "", "zone2Id": "", "zoneId": "z1797022237304", "zoneIds": ["z1797022237304"]}, {"id": "m1797022274021", "lat": 42.688298, "lng": 2.266384, "nom": "", "notes": "", "numero": "Poste N°67", "photo": "", "zone2Id": "", "zoneId": "z1797022237304", "zoneIds": ["z1797022237304"]}, {"id": "m1797022291299", "lat": 42.686427, "lng": 2.267745, "nom": "", "notes": "", "numero": "Poste N°68", "photo": "", "zone2Id": "", "zoneId": "z1797022237304", "zoneIds": ["z1797022237304"]}, {"id": "m1797022307221", "lat": 42.687909, "lng": 2.272074, "nom": "", "notes": "", "numero": "Poste N°69", "photo": "", "zone2Id": "", "zoneId": "z1797022237304", "zoneIds": ["z1797022237304"]}, {"id": "m1797022310734", "lat": 42.691973, "lng": 2.274406, "nom": "", "notes": "", "numero": "Poste N°70", "photo": "", "zone2Id": "", "zoneId": "z1797022237304", "zoneIds": ["z1797022237304"]}, {"id": "m1797022320070", "lat": 42.682172, "lng": 2.257497, "nom": "", "notes": "", "numero": "Poste N°71", "photo": "", "zone2Id": "", "zoneId": "z1797022237304", "zoneIds": ["z1797022237304"]}, {"id": "m1797022459876", "lat": 42.670493, "lng": 2.271788, "nom": "", "notes": "", "numero": "Poste N°72", "photo": "", "zone2Id": "", "zoneId": "z1797022447273", "zoneIds": ["z1797022447273"]}, {"id": "m1797022472536", "lat": 42.670625, "lng": 2.26666, "nom": "", "notes": "", "numero": "Poste N°73", "photo": "", "zone2Id": "", "zoneId": "z1797022447273", "zoneIds": ["z1797022447273"]}, {"id": "m1797022478777", "lat": 42.672823, "lng": 2.263834, "nom": "", "notes": "", "numero": "Poste N°74", "photo": "", "zone2Id": "", "zoneId": "z1797022447273", "zoneIds": ["z1797022447273"]}, {"id": "m1797022481292", "lat": 42.672366, "lng": 2.262762, "nom": "", "notes": "", "numero": "Poste N°75", "photo": "", "zone2Id": "", "zoneId": "z1797022447273", "zoneIds": ["z1797022447273"]}, {"id": "m1797022485017", "lat": 42.671829, "lng": 2.261689, "nom": "", "notes": "", "numero": "Poste N°76", "photo": "", "zone2Id": "", "zoneId": "z1797022447273", "zoneIds": ["z1797022447273"]}, {"id": "m1797022499832", "lat": 42.67571, "lng": 2.265658, "nom": "", "notes": "", "numero": "Poste N°77", "photo": "", "zone2Id": "", "zoneId": "z1797022447273", "zoneIds": ["z1797022447273"]}, {"id": "m1797022945738", "lat": 42.692861, "lng": 2.300134, "nom": "", "notes": "", "numero": "Poste N°78", "photo": "", "zone2Id": "", "zoneId": "z1797022894160", "zoneIds": ["z1797022894160"]}, {"id": "m1797022952312", "lat": 42.694488, "lng": 2.301028, "nom": "", "notes": "", "numero": "Poste N°79", "photo": "", "zone2Id": "", "zoneId": "z1797022894160", "zoneIds": ["z1797022894160"]}, {"id": "m1797022967057", "lat": 42.699369, "lng": 2.28919, "nom": "", "notes": "", "numero": "Poste N°80", "photo": "", "zone2Id": "", "zoneId": "z1797022894160", "zoneIds": ["z1797022894160"]}, {"id": "m1797022981280", "lat": 42.700205, "lng": 2.287796, "nom": "", "notes": "", "numero": "Poste N°81", "photo": "", "zone2Id": "", "zoneId": "z1797022894160", "zoneIds": ["z1797022894160"]}, {"id": "m1797022999721", "lat": 42.694428, "lng": 2.291654, "nom": "", "notes": "", "numero": "Poste N°82", "photo": "", "zone2Id": "", "zoneId": "z1797022894160", "zoneIds": ["z1797022894160"]}, {"id": "m1797023346088", "lat": 42.660942, "lng": 2.318795, "nom": "", "notes": "", "numero": "Poste N°83", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023356175", "lat": 42.656697, "lng": 2.314603, "nom": "", "notes": "", "numero": "Poste N°84", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023360717", "lat": 42.658607, "lng": 2.310941, "nom": "", "notes": "", "numero": "Poste N°85", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023363547", "lat": 42.657439, "lng": 2.310705, "nom": "", "notes": "", "numero": "Poste N°86", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023373113", "lat": 42.647197, "lng": 2.319059, "nom": "", "notes": "", "numero": "Poste N°87", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023375791", "lat": 42.64655, "lng": 2.321956, "nom": "", "notes": "", "numero": "Poste N°88", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023385796", "lat": 42.656797, "lng": 2.322385, "nom": "", "notes": "", "numero": "Poste N°89", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023389488", "lat": 42.656845, "lng": 2.320561, "nom": "", "notes": "", "numero": "Poste N°90", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023405134", "lat": 42.651258, "lng": 2.316628, "nom": "", "notes": "", "numero": "Poste N°91", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}, {"id": "m1797023407714", "lat": 42.652994, "lng": 2.318258, "nom": "", "notes": "", "numero": "Poste N°92", "photo": "", "zone2Id": "", "zoneId": "z1797023251082", "zoneIds": ["z1797023251082"]}], "hunters": [], "battues": {}, "tags": [], "kills": [], "hunterAlerts": [], "hunterNotifications": {}};

        try {
            const local = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
            window._noLocalState = !(local && typeof local === 'object');
            if (local && typeof local === 'object') s = { ...s, ...local };
            else if (!IS_MOSSET_ROOT) { // v242 : commune vierge (v291 : ou nouvelle équipe)
                const cc = COMMUNES_66.find(c => c[0] === ACTIVE_INSEE);
                s = { ...s, name: 'ACCA ' + cc[1].toUpperCase(), departement: DEP.lab, commune: _communeLabel(cc), weatherCityLabel: _communeLabel(cc), weatherLat: DEP.c[0], weatherLng: DEP.c[1], weatherElevation: 300, meteoFranceUrl: '',
                    mossetPts: [], zones: [], postes: [], hunters: [], battues: {}, tags: [], kills: [], hunterAlerts: [], hunterNotifications: {}, boarSeasonTotal: 0, seasonArchives: [], chiefPresetOverrides: {}, deletedChiefAccounts: [], deletedPresetChiefs: [], deletedBattues: [], deletedBattueSessions: [], deletedKillIds: [], deletedHunterIds: [], avisAcca: '', defaultConsigneText: '' };
                if (IS_MOSSET_PLACE) { s.weatherLat = 42.6692; s.weatherLng = 2.3489; }
            }
        } catch (e) {}

        // v228 : le lien d'invitation (…#login) force l'écran de connexion UNE seule fois, et jamais depuis le raccourci
        // de l'écran d'accueil (sinon un raccourci créé depuis le lien d'invitation déconnecte à chaque ouverture).
        const _hadLoginLink = (typeof window !== 'undefined' && window.location && (
            /(?:^|[#&?])login(?:=|&|$)/i.test(window.location.hash || '') ||
            /(?:[?&])login(?:=|&|$)/i.test(window.location.search || '')
        ));
        const _isStandalonePwa = (typeof window !== 'undefined') && Boolean(
            (window.navigator && window.navigator.standalone === true) ||
            (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
        );
        const _forceLoginFromLink = Boolean(_hadLoginLink && !_isStandalonePwa);
        if (_hadLoginLink) {
            try {
                const u = new URL(window.location.href);
                u.hash = '';
                u.searchParams.delete('login');
                window.history.replaceState(null, '', u.pathname + (u.search || ''));
            } catch (e) {}
        }

        function readCookieSessionFallback() {
            try {
                if (typeof document === 'undefined' || !document.cookie) return null;
                const m = document.cookie.match(/(?:^|;\s*)acca_mosset_sess=([^;]+)/);
                if (!m || !m[1]) return null;
                return JSON.parse(decodeURIComponent(m[1]));
            } catch (e) {
                return null;
            }
        }
        try {
            let wnSess = null;
            if (typeof window !== 'undefined' && typeof window.name === 'string' && window.name.indexOf('ACCA_MOSSET_SESS:') !== -1) {
                const rawWn = window.name.slice(window.name.indexOf('ACCA_MOSSET_SESS:') + 'ACCA_MOSSET_SESS:'.length);
                const pipeIdx = rawWn.indexOf('|');
                wnSess = JSON.parse(pipeIdx >= 0 ? rawWn.slice(0, pipeIdx) : rawWn);
            }
            const savedSess = JSON.parse(
                localStorage.getItem(SESSION_HUNTER_KEY) ||
                sessionStorage.getItem(SESSION_HUNTER_KEY) ||
                localStorage.getItem('acca_mosset_android_last_user_v1') ||
                'null'
            ) || wnSess || readCookieSessionFallback();
            if (savedSess && (!savedSess.root || savedSess.root === ROOT_NAME)) { // v263 : une session ouverte dans une commune ne vaut pas dans une autre
                if (savedSess.hunterId) loggedHunterId = String(savedSess.hunterId);
                if (savedSess.login) loggedHunterLogin = String(savedSess.login);
                if (savedSess.fullName) loggedHunterName = String(savedSess.fullName);
                if (savedSess.roleMode === 'chief' || savedSess.roleMode === 'hunter') {
                    activeRoleMode = savedSess.roleMode;
                }
                if (savedSess.commune && !s.commune) {
                    s.commune = savedSess.commune;
                }
            }
        } catch (e) {}

        if (_forceLoginFromLink) {
            loggedHunterId = '';
            loggedHunterLogin = '';
            loggedHunterName = '';
            activeRoleMode = 'hunter';
            try {
                const did = getOrCreateDeviceId();
                localStorage.removeItem(SESSION_HUNTER_KEY);
                sessionStorage.removeItem(SESSION_HUNTER_KEY);
                localStorage.removeItem('acca_mosset_android_last_user_v1');
                if (typeof window !== 'undefined' && typeof window.name === 'string') {
                    window.name = window.name.replace(/ACCA_MOSSET_SESS:\{.*?\}(\||$)/g, '');
                }
                if (did && fbRef && typeof fbRef.child === 'function') {
                    fbRef.child('deviceSessions').child(String(did)).remove().catch(() => {});
                }
            } catch (e) {}
        }


        function isActiveCommuneNonMosset() {
            const loginComm = ($('login-commune-sel')?.value || '').trim();
            const curComm = String(s.commune || s.weatherCityLabel || '').trim();
            const targetComm = loginComm || curComm;
            if (ACTIVE_TEAM) return true; // v291 : une nouvelle équipe ne reçoit jamais les comptes historiques de Mosset
            if (!targetComm) return false;
            return !isMossetLabel(targetComm);
        }

        function getHeaderCommuneName() {
            const raw = String(s.commune || s.weatherCityLabel || s.name || 'Mosset').trim();
            const base = raw.replace(/\s*\([^)]*\)\s*$/, '').replace(/^ACCA\s+/i, '').trim();
            return base || 'Mosset';
        }

        function getActiveChefHeaderLabel(me, sd) {
            if (sd && sd.chefBattue && String(sd.chefBattue).trim()) {
                return String(sd.chefBattue).trim();
            }
            if (me && stripAccents(me.role || '').includes('chef')) {
                return hn(me) || 'Chef de battue';
            }
            const foundChef = (s.hunters || []).find(h => stripAccents(h.role || '').includes('chef'));
            return foundChef ? (hn(foundChef) || 'Chef de battue') : 'Chef de battue';
        }

        // v293 : statuts du plan de chasse modifiables par équipe (ACCA, ONF, ou d'autres). A et O gardent leurs anciens champs (q / o).
        const SRC_DEF = [{ id: 'A', nom: 'ACCA', sous: 'Territoire communal' }, { id: 'O', nom: 'ONF', sous: 'Forêt domaniale' }];
        const SRC_PAL = [{ fg: '#153b2e', bg: '#f4fbf7', bd: '#b7decb', ch: '#d1fae5', ct: '#153b2e', ic: '🏷' }, { fg: '#b85d19', bg: '#fff9f2', bd: '#f2cfa8', ch: '#fef3c7', ct: '#9a470e', ic: '🌲' }, { fg: '#1d4ed8', bg: '#f3f6ff', bd: '#c7d2fe', ch: '#e0e7ff', ct: '#1e3a8a', ic: '🏷' }, { fg: '#7c3aed', bg: '#f8f5ff', bd: '#ddd6fe', ch: '#ede9fe', ct: '#5b21b6', ic: '🏷' }, { fg: '#0f766e', bg: '#f0fdfa', bd: '#99f6e4', ch: '#ccfbf1', ct: '#115e59', ic: '🏷' }, { fg: '#9f1239', bg: '#fff1f2', bd: '#fecdd3', ch: '#ffe4e6', ct: '#9f1239', ic: '🏷' }];
        function gSources() { const l = Array.isArray(s.gibierSources) ? s.gibierSources.filter(x => x && x.id && String(x.nom || '').trim()) : null; return (l && l.length) ? l : (IS_MOSSET_ROOT || gSrcDejaUtilises() ? SRC_DEF : []); }
        function gSrcDejaUtilises() { return (s.tags || []).some(t => t && (Number(t.q) > 0 || Number(t.o) > 0)) || (s.kills || []).some(k => k && k.sp !== 'Sanglier' && /^(a|o)$/i.test(String(k.src || ''))); } // équipe qui utilisait déjà ACCA / ONF : on les garde // v435 : une nouvelle équipe crée elle-même ses statuts
        function gSrc(id) { return gSources().find(x => x.id === id) || null; }
        function gSrcName(id) { const x = gSrc(id) || (IS_MOSSET_ROOT ? SRC_DEF.find(y => y.id === id) : null); return x ? String(x.nom) : (IS_MOSSET_ROOT ? String(id || '') : ''); }
        function gSrcSous(id) { const x = gSrc(id); return x && x.sous ? String(x.sous) : 'Plan de chasse'; }
        function gSrcPal(id) { if (id === 'A') return SRC_PAL[0]; if (id === 'O') return SRC_PAL[1]; const i = gSources().filter(x => x.id !== 'A' && x.id !== 'O').findIndex(x => x.id === id); return SRC_PAL[2 + (Math.max(0, i) % 4)]; }
        function gSrcId(v) { const u = String(v || '').trim(), U = u.toUpperCase(); if (U === 'ACCA') return 'A'; if (U === 'ONF') return 'O'; return u; }
        function gKillSrc(k) { const l = gSources(), def = l.length ? l[0].id : 'A', raw = String((k && k.src) || def), U = raw.toUpperCase(), id = U === 'O' ? 'O' : U === 'A' ? 'A' : raw; return (l.some(x => x.id === id) || (IS_MOSSET_ROOT && (id === 'A' || id === 'O'))) ? id : def; }
        function gAttr(t, id) { if (!t) return 0; return id === 'A' ? (Number(t.q) || 0) : id === 'O' ? (Number(t.o) || 0) : (Number((t.att || {})[id]) || 0); }
        function gSetAttr(t, id, v) { v = Math.max(0, parseInt(v, 10) || 0); if (id === 'A') t.q = v; else if (id === 'O') t.o = v; else t.att = { ...(t.att && typeof t.att === 'object' ? t.att : {}), [id]: v }; }
        function gUsed(t, id, kills) { return (kills || []).filter(k => k && k.code === t.c && k.sp !== 'Sanglier' && gKillSrc(k) === id).length; }
        function gSrcList(sep) { return gSources().map(x => x.nom).join(sep || ' / '); }
        function gSrcSave() { if (typeof snapshotCurrentCommuneToVault === 'function') snapshotCurrentCommuneToVault(false); saveState({ immediate: true }); try { if (typeof ChiefConsole !== 'undefined' && ChiefConsole.render) ChiefConsole.render(); } catch (e) {} try { renderAll(); } catch (e) {} }
        function gSrcRename(id, nom) { nom = String(nom || '').replace(/[<>]/g, '').trim().slice(0, 24); if (!nom) return gSrcSave(); const l = gSources().map(x => ({ ...x })); if (l.some(x => x.id !== id && stripAccents(x.nom) === stripAccents(nom))) { alert('Un autre statut porte déjà ce nom.'); return gSrcSave(); } const x = l.find(y => y.id === id); if (!x) return; x.nom = nom; s.gibierSources = l; gSrcSave(); }
        function gSrcAdd() { const i = $('c-src-new'), nom = String(i ? i.value : '').replace(/[<>]/g, '').trim().slice(0, 24); if (!nom) return alert('Saisissez le nom du statut (ex. Domaine privé).'); const l = gSources().map(x => ({ ...x })); if (l.length >= 6) return alert('6 statuts au maximum.'); if (l.some(x => stripAccents(x.nom) === stripAccents(nom))) return alert('Ce statut existe déjà.'); l.push({ id: 'S' + Date.now().toString(36), nom, sous: 'Plan de chasse' }); s.gibierSources = l; if (i) i.value = ''; gSrcSave(); }
        function gSrcDel(id) {
            const l = gSources(); if (IS_MOSSET_ROOT && l.length <= 1) return alert('Il faut garder au moins un statut.');
            const nbA = (s.tags || []).filter(t => t && gAttr(t, id) > 0).length, nbK = (s.kills || []).filter(k => k && k.sp !== 'Sanglier' && gKillSrc(k) === id).length;
            if (nbA || nbK) return alert('Impossible de supprimer « ' + gSrcName(id) + ' » : ' + [nbA ? nbA + ' espèce' + (nbA > 1 ? 's ont' : ' a') + ' encore des bagues attribuées' : '', nbK ? nbK + ' prélèvement' + (nbK > 1 ? 's sont' : ' est') + ' enregistré' + (nbK > 1 ? 's' : '') + ' avec ce statut' : ''].filter(Boolean).join(' et ') + '.\n\n' + (nbA ? 'Mettez d’abord ses attributions à 0' : '') + (nbA && nbK ? ', puis ' : '') + (nbK ? (nbA ? 'c' : 'C') + 'hangez le statut de ces prélèvements' : '') + '.');
            if (!confirm('Supprimer le statut « ' + gSrcName(id) + ' » ?')) return;
            s.gibierSources = l.filter(x => x.id !== id).map(x => ({ ...x })); if (window._gibierSourceView === id) window._gibierSourceView = ''; gSrcSave();
        }
        function gSrcManageHtml() {
            const l = gSources();
            return `<details class="sheet !p-2.5" style="border-top:3px solid #235946" ${window._gSrcOpen ? 'open' : ''} ontoggle="window._gSrcOpen=this.open">
                <summary class="font-display font-extrabold text-xs text-[#13251e] cursor-pointer list-none flex items-center justify-between gap-2"><span>⚙ Statuts du plan de chasse${gSources().length ? ' (' + E(gSrcList(', ')) + ')' : ' · à créer'}</span><span class="text-[11px] font-extrabold text-[#235946]">+</span></summary>
                <div class="pt-2 space-y-1.5">
                    <div class="text-[11px] text-slate-600">Renommez, ajoutez ou supprimez les statuts de votre équipe. Un statut ne peut être supprimé que s’il n’a plus ni bague attribuée ni prélèvement.</div>
                    ${l.map(x => { const P = gSrcPal(x.id); return `<div class="flex items-center gap-1.5"><span style="width:10px;height:10px;border-radius:99px;background:${P.fg};flex:none"></span><input class="in !py-1 !px-2 text-xs font-bold flex-1" maxlength="24" value="${E(x.nom)}" onchange="gSrcRename('${E(x.id)}',this.value)" aria-label="Nom du statut"><button type="button" onclick="gSrcDel('${E(x.id)}')" class="btn btn-danger text-[11px] py-1 px-2" title="Supprimer ce statut">✕</button></div>`; }).join('')}
                    ${l.length < 6 ? `<div class="flex gap-1.5 pt-1"><input id="c-src-new" class="in !py-1 !px-2 text-xs flex-1" maxlength="24" placeholder="Nouveau statut (ex. Domaine privé)"><button type="button" onclick="gSrcAdd()" class="btn text-xs py-1 px-3">＋ Ajouter</button></div>` : ''}
                </div></details>`;
        }
        // v303 : icônes illustrées sur la carte (poste, poste avec chasseur, traqueur, local de chasse)
        const IMG_V = '?v=' + (typeof APP_IMG_VERSION !== 'undefined' ? APP_IMG_VERSION : String(APP_BUILD_VERSION).split('.').pop()); /* v470 : les images ne changent d'adresse que quand on les modifie (APP_IMG_VERSION) : une mise à jour ne les retélécharge plus */ // v306 : nouvelle adresse à chaque version, le téléphone ne garde pas les anciennes images
        const MAP_IMG = { mirador: 'images/carte/poteau.webp' + IMG_V, poste: 'images/carte/chasseur-poste.webp' + IMG_V, // v323 : poste occupé = le chasseur seul
            posteMirador: 'images/carte/mirador-occupe.webp' + IMG_V, traqueur: 'images/carte/traqueur.webp' + IMG_V, local: 'images/carte/local.webp' + IMG_V };
        function hnCourt(h) { const n = String(hn(h) || '').trim().split(/\s+/); return n.length > 1 ? n[0].charAt(0).toUpperCase() + '. ' + n.slice(1).join(' ') : n.join(''); }
        function posteCourt(t) { const v = String(t || ''); return /^\s*poste\s*n\s*[°o]/i.test(v) ? v.replace(/^\s*poste\s*/i, '').trim() : v; }
        function pmxHtml(o) { return `<div class="pmx${o.small ? ' pmx-s' : ''}${o.cls || ''}" style="${o.style || ''}"${o.title ? ` title="${o.title}"` : ''}><span class="pmx-lbl" style="background:${o.col || '#153b2e'}">${o.label}</span>${o.img ? `<img src="${o.img}" alt="" class="pmx-img${o.img.includes('mirador') ? ' pmx-mir' : o.img.includes('figurines') ? ' pmx-chs pmx-fig' : o.img.includes('chasseur-poste') ? ' pmx-chs' : ''}" draggable="false">` : '<span class="pmx-stake"></span>'}${o.sub ? `<span class="pmx-sub">${o.sub}</span>` : ''}</div>`; }
        function localMarkerHtml(small) { const a = s.localChasse && s.localChasse.adresse ? String(s.localChasse.adresse) : ''; return pmxHtml({ label: small ? '🏠' : '🏠 Local de chasse', img: MAP_IMG.local, col: '#7c4a1e', small, sub: small ? '' : E(a.slice(0, 40)) }); }
        function hasLocal() { const l = s.localChasse; return Boolean(l && Number.isFinite(Number(l.lat)) && Number.isFinite(Number(l.lng))); }
        function pmxZoomSize() { clearTimeout(window._dcT); window._dcT = setTimeout(() => { try { V2.declut2d(); } catch (e) {} }, 90); try { const zz = map.getZoom ? map.getZoom() : 15, w = Math.round(Math.max(26, Math.min(86, 70 * Math.pow(1.32, zz - 15.5)))), ct = map.getContainer(); ct.style.setProperty('--pmx-w', w + 'px'); ct.style.setProperty('--pmx-ws', Math.max(24, Math.round(w * 0.8)) + 'px'); } catch (e) {} }
        // v303 : prélèvements de la battue affichés sur la carte, au poste (ou chez le traqueur) où ils ont été faits
        function killImg(sp) { const x = stripAccents(sp || ''); if (/sanglier|laie|marcassin|verrat/.test(x)) return 'sanglier'; if (/brocard|chevrette|chevrillard|chevreuil/.test(x)) return 'chevreuil'; if (/daguet|daim/.test(x)) return 'daguet'; if (/biche|faon/.test(x)) return 'biche'; if (/cerf/.test(x)) return 'cerf'; if (/mouflon/.test(x)) return 'mouflon'; if (/isard|chamois/.test(x)) return 'isard'; return 'sanglier'; }
        function drawKillMarkers(layer, small) {
            try { if (localStorage.getItem('acca_carte_prelev_v1') === '0') return; } catch (e) {} // v321 : le chef peut masquer les prélèvements sur sa carte
            try {
                const sd = getSessionData(D, SESS), list = (s.kills || []).filter(k => k && k.date === D && String(k.session || '1') === String(SESS));
                const spots = new Map();
                list.forEach(k => {
                    let lat = null, lng = null, key = '';
                    const p = k.posteId ? (s.postes || []).find(x => String(x.id) === String(k.posteId)) : null;
                    // v309 : on reconnaît le tireur par son identifiant OU par son nom (invités, déclarations faites par le chef)
                    const nomT = stripAccents(k.tireur || ''), ids = new Set([String(k.hunterId || '')].filter(Boolean));
                    if (nomT) (s.hunters || []).forEach(h => { if (h && h.id && (stripAccents(hn(h)) === nomT || stripAccents(((h.nom || '') + ' ' + (h.prenom || '')).trim()) === nomT)) ids.add(String(h.id)); });
                    const estTireur = hid => ids.has(String(hid || ''));
                    const posteDans = o => { const pid = Object.keys((o && o.as) || {}).find(x => estTireur(o.as[x])); return pid ? (s.postes || []).find(x => String(x.id) === String(pid) && Number.isFinite(Number(x.lat))) : null; };
                    const traqDans = o => ((o && o.trackers) || []).find(x => x && estTireur(x.hunterId) && Number.isFinite(Number(x.lat)));
                    const sdAutre = getSessionData(D, String(SESS) === '1' ? '2' : '1'); // v310 : placé seulement à l'autre demi-journée ? on le retrouve quand même
                    const pTir = posteDans(sd) || (traqDans(sd) ? null : posteDans(sdAutre));
                    const trTir = traqDans(sd) || (pTir ? null : traqDans(sdAutre));
                    const pa = pTir || (trTir ? null : p); // v307 : l'animal va toujours à côté du chasseur qui l'a tiré (son poste du jour, ou sa position de traqueur)
                    if (pa && Number.isFinite(Number(pa.lat))) { lat = Number(pa.lat); lng = Number(pa.lng); key = 'p' + pa.id; }
                    else if (trTir) { lat = Number(trTir.lat); lng = Number(trTir.lng); key = 't' + (trTir.id || trTir.hunterId); }
                    if (lat === null) { // v308 : ni poste ni traqueur : au centre de la zone du jour, pour ne rien oublier
                        const z = (s.zones || []).find(x => String(x.id) === String(sd.zoneId || '')) || null;
                        const c = z && Array.isArray(z.pts) && z.pts.length >= 3 && typeof getPolygonCenter === 'function' ? getPolygonCenter(z.pts) : null;
                        if (!c) return; lat = Number(c[0]); lng = Number(c[1]); key = 'zone';
                    }
                    if (!spots.has(key)) spots.set(key, { lat, lng, key, l: [] }); spots.get(key).l.push(k);
                });
                spots.forEach(sp => {
                    const cnt = {}; sp.l.forEach(k => { const i = killImg(k.sp); cnt[i] = (cnt[i] || 0) + 1; });
                    const kinds = Object.entries(cnt).sort((a, b) => b[1] - a[1]), n = sp.l.length;
                    const imgs = kinds.map(([i, c]) => `<span class="pkx-one"><img src="images/carte/prelev/${i}.webp${IMG_V}" alt="" class="pkx-img" draggable="false">${c > 1 ? `<b class="pkx-n">×${c}</b>` : ''}</span>`).join(''); // v305 : chaque espèce côte à côte
                    const txt = sp.l.map(k => k.sp).reduce((m, x) => { m[x] = (m[x] || 0) + 1; return m; }, {});
                    const det = Object.entries(txt).map(([x, c]) => x + (c > 1 ? ' ×' + c : '')).join(' · ');
                    L.marker([sp.lat, sp.lng], { interactive: false, zIndexOffset: 600, icon: L.divIcon({ className: 'lf', iconSize: [0, 0], html: `<div class="pkx${small ? ' pkx-s' : ''}"><div class="pkx-row">${imgs}</div>${sp.key === 'zone' && !small ? '<span class="pkx-sub">sans poste</span>' : ''}</div>` }) }).addTo(layer);
                });
            } catch (e) {}
        }
        function goToGibierSource(srcMode) {
            window._gibierSourceView = gSrcId(srcMode);
            window._homeReturnFromSub = 'gibier';
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.setTab) {
                ChiefConsole.setTab('gibier');
                if (ChiefConsole.render) setTimeout(() => ChiefConsole.render(), 20);
            } else {
                subTabs.saison = 'bagues';
                go('saison');
            }
        }

        function goToHomeBoars() {
            window._gibierSourceView = 'ACCA';
            window._homeReturnFromSub = 'gibier';
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.setTab) {
                ChiefConsole.setTab('gibier');
                if (ChiefConsole.render) setTimeout(() => ChiefConsole.render(), 20);
            } else {
                subTabs.saison = 'bilan';
                go('saison');
            }
        }

        function goToHomeTeam() {
            window._homeReturnFromSub = 'equipe';
            if (typeof ChiefConsole !== 'undefined' && ChiefConsole.setTab) {
                ChiefConsole.setTab('equipe');
                if (ChiefConsole.render) setTimeout(() => ChiefConsole.render(), 20);
            } else {
                subTabs.saison = 'equipe';
                go('saison');
            }
        }



        let _permitScanDraft = { hid: '', photo: '', numero: '', date: '', prenom: '', nom: '', rawText: '' };







        function openTopAccount() {
            go('compte');
        }

        function setSubTab(section, sub) {
            subTabs[section] = sub;
            renderAll();
            if (section === 'territoire' && sub === 'map' && map) {
                syncMapLayers({ force: true });
                setTimeout(() => map.invalidateSize(), 60);
            }
        }

        
        const HUNTER_PREFS_KEY = 'acca_mosset_hunter_prefs_v1';
        let hunterPrefs = {
            theme: '',
            fontSize: '',
            compactCards: null,
            mapLayer: '',
            showAllZones: null,
            showMosset: null,
            autoFocusPost: false,
            soundNotif: true,
            vibrateNotif: true,
            meteoCompact: false,
            defaultStartTab: 'accueil'
        };
        try {
            const savedPrefs = JSON.parse(localStorage.getItem(HUNTER_PREFS_KEY) || 'null');
            if (savedPrefs && typeof savedPrefs === 'object') hunterPrefs = { ...hunterPrefs, ...savedPrefs };
            if (!localStorage.getItem('acca_look_268')) { if (hunterPrefs.theme !== 'dark') hunterPrefs.theme = 'forest'; localStorage.setItem(HUNTER_PREFS_KEY, JSON.stringify(hunterPrefs)); localStorage.setItem('acca_look_268', '1'); }
        } catch (e) {}

        function saveHunterPrefs(patch = {}) {
            hunterPrefs = { ...hunterPrefs, ...patch };
            try { localStorage.setItem(HUNTER_PREFS_KEY, JSON.stringify(hunterPrefs)); } catch (e) {}
            refreshAppCacheOnNewBuild();
        applyVisualPreferences();
            syncMapLayers();
            renderAll();
        }



        
        
        function livePreviewChiefHeader(hid, presetOrigLogin = '') {
            const pre = ($('chief-edit-pre-' + hid)?.value || '').trim();
            const nom = ($('chief-edit-nom-' + hid)?.value || '').trim();
            const lid = ($('chief-edit-id-' + hid)?.value || '').trim();
            const full = `${pre} ${nom}`.trim() || lid || 'Chef de battue';
            const hdrTitle = $('chief-card-hdr-' + hid);
            if (hdrTitle) hdrTitle.textContent = `👤 ${full}`;
            const optEl = document.querySelector(`#login-chief-sel option[data-chief-key="${CSS.escape(stripAccents(presetOrigLogin || lid || hid))}"]`);
            if (optEl) {
                const effId = lid || optEl.value;
                optEl.value = effId;
                optEl.textContent = `${full} — ${effId}`;
            }
        }

        function deleteChiefAccountById(hid, presetOrigLogin = '') {
            const presetMap = {
                'preset_chef_mosset': 'chef.mosset',
                'preset_remi_jacoby': 'remi.jacoby',
                'preset_damien_jacoby': 'damien.jacoby'
            };
            const pLogin = (presetOrigLogin || presetMap[hid] || '').trim();
            const curInputId = stripAccents(($('chief-edit-id-' + hid)?.value || '').trim());
            const keysToRemove = new Set([
                stripAccents(hid),
                stripAccents(pLogin),
                curInputId
            ].filter(Boolean));

            if (!confirm('Supprimer cet accès Chef de battue de la liste ?')) return;

            if (!s.deletedChiefAccounts || typeof s.deletedChiefAccounts !== 'object') s.deletedChiefAccounts = {};
            if (!s.deletedPresetChiefs || typeof s.deletedPresetChiefs !== 'object') s.deletedPresetChiefs = {};

            keysToRemove.forEach(k => {
                s.deletedChiefAccounts[k] = true;
            });
            if (pLogin) {
                s.deletedPresetChiefs[pLogin] = true;
                s.deletedPresetChiefs[stripAccents(pLogin)] = true;
                if (s.chiefPresetOverrides && typeof s.chiefPresetOverrides === 'object') {
                    delete s.chiefPresetOverrides[pLogin];
                    delete s.chiefPresetOverrides[stripAccents(pLogin)];
                }
            }

            if (Array.isArray(s.hunters)) {
                s.hunters = s.hunters.filter(h => {
                    if (!h) return false;
                    const hIdKey = stripAccents(h.id);
                    const hLidKey = stripAccents(getHunterLoginId(h));
                    const isMatch = keysToRemove.has(hIdKey) || (hLidKey && keysToRemove.has(hLidKey));
                    if (isMatch && stripAccents(h.role || '').includes('chef')) {
                        h.role = 'Posté';
                    }
                    return !isMatch;
                });
            }

            const cSel = $('login-chief-sel');
            if (cSel) {
                Array.from(cSel.options).forEach(opt => {
                    const optKey = stripAccents(opt.getAttribute('data-chief-key') || opt.value || '');
                    const optValKey = stripAccents(opt.value || '');
                    if (opt.value && (keysToRemove.has(optKey) || keysToRemove.has(optValKey))) {
                        opt.remove();
                    }
                });
                if (cSel.value && (keysToRemove.has(stripAccents(cSel.value)))) {
                    cSel.value = '';
                }
            }

            saveState();
            renderLoginSelect();
            renderAll();
        }

        function addChiefAccountFromSettings() {
            const prenom = ($('chief-add-pre')?.value || '').trim();
            const nom = ($('chief-add-nom')?.value || '').trim();
            const rawIdent = ($('chief-add-id')?.value || '').trim();
            const identifiant = (rawIdent || `${stripAccents(prenom)}.${stripAccents(nom)}`.replace(/^\.+|\.+$/g, '')).toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
            const secretVal = ($('chief-add-secret')?.value || '').trim();
            if (secretVal && !/^\d{4,8}$/.test(secretVal)) return alert('Le code PIN doit faire de 4 à 8 chiffres (chiffres uniquement).');
            const telephone = ($('chief-add-tel')?.value || '').trim();
            const email = ($('chief-add-email')?.value || '').trim();
            const role = ($('chief-add-role')?.value || '').trim() || 'Chef de battue';

            if (!prenom && !nom && !identifiant) {
                alert('Renseignez au moins le prénom, le nom ou l’identifiant du nouveau Chef de battue.');
                return;
            }
            const effId = identifiant || `chef.${Date.now()}`;
            if (!Array.isArray(s.hunters)) s.hunters = [];

            if (s.deletedChiefAccounts && typeof s.deletedChiefAccounts === 'object') {
                delete s.deletedChiefAccounts[stripAccents(effId)];
            }
            if (s.deletedPresetChiefs && typeof s.deletedPresetChiefs === 'object') {
                delete s.deletedPresetChiefs[effId];
                delete s.deletedPresetChiefs[stripAccents(effId)];
            }

            const existingIdx = s.hunters.findIndex(h => h && stripAccents(getHunterLoginId(h)) === stripAccents(effId));
            const newRecord = {
                id: existingIdx >= 0 ? s.hunters[existingIdx].id : ('h_chef_' + Date.now()),
                prenom: prenom || (existingIdx >= 0 ? s.hunters[existingIdx].prenom : '') || '',
                nom: nom || (existingIdx >= 0 ? s.hunters[existingIdx].nom : '') || '',
                identifiant: effId,
                telephone: telephone || (existingIdx >= 0 ? s.hunters[existingIdx].telephone : '') || '',
                email: email || (existingIdx >= 0 ? s.hunters[existingIdx].email : '') || '',
                role,
                present: existingIdx >= 0 ? Boolean(s.hunters[existingIdx].present) : false,
                ...(secretVal ? {
                    password: secretVal,
                    ...(/^\d{4,10}$/.test(secretVal) ? { pin: secretVal } : {})
                } : {})
            };

            if (existingIdx >= 0) {
                s.hunters[existingIdx] = { ...s.hunters[existingIdx], ...newRecord };
            } else {
                s.hunters.push(newRecord);
            }

            if ($('chief-add-pre')) $('chief-add-pre').value = '';
            if ($('chief-add-nom')) $('chief-add-nom').value = '';
            if ($('chief-add-id')) $('chief-add-id').value = '';
            if ($('chief-add-secret')) $('chief-add-secret').value = '';
            if ($('chief-add-tel')) $('chief-add-tel').value = '';
            if ($('chief-add-email')) $('chief-add-email').value = '';

            window._preferredChiefLogin = effId;
            if ($('login-id')) $('login-id').value = effId;
            saveState({ immediate: true });
            renderLoginSelect();
            renderAll();
            alert(`Compte chef de battue enregistré et partagé : ${hn(newRecord) || effId} (identifiant : ${effId}).`);
        }

        function saveChiefAccountById(hid) {
            const presetMap = {
                'preset_chef_mosset': { prenom: 'Chef de battue', nom: 'Mosset', identifiant: 'chef.mosset', role: 'Chef de battue' },
                'preset_remi_jacoby': { prenom: 'Rémy', nom: 'JACOBI', identifiant: 'remi.jacoby', role: 'Chef de battue' },
                'preset_damien_jacoby': { prenom: 'Damien', nom: 'JACOBI', identifiant: 'damien.jacoby', role: 'Chef de battue' }
            };
            const prenom = ($('chief-edit-pre-' + hid)?.value || '').trim();
            const nom = ($('chief-edit-nom-' + hid)?.value || '').trim();
            const identifiant = ($('chief-edit-id-' + hid)?.value || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
            const telephone = ($('chief-edit-tel-' + hid)?.value || '').trim();
            const email = ($('chief-edit-email-' + hid)?.value || '').trim();
            const role = ($('chief-edit-role-' + hid)?.value || '').trim() || 'Chef de battue';
            const secretVal = ($('chief-edit-secret-' + hid)?.value || '').trim();

            if (!prenom && !nom && !identifiant) {
                alert('Renseignez au moins le prénom, le nom ou l’identifiant.');
                return;
            }

            if (!Array.isArray(s.hunters)) s.hunters = [];
            let idx = s.hunters.findIndex(h => String(h.id) === String(hid));
            if (idx === -1 && presetMap[hid]) {
                const basePreset = presetMap[hid];
                idx = s.hunters.findIndex(h => stripAccents(getHunterLoginId(h)) === stripAccents(identifiant || basePreset.identifiant));
                if (idx === -1) {
                    s.hunters.push({
                        id: 'h_chef_' + hid + '_' + Date.now(),
                        prenom: prenom || basePreset.prenom,
                        nom: nom || basePreset.nom,
                        identifiant: identifiant || basePreset.identifiant,
                        telephone,
                        email,
                        role,
                        present: false
                    });
                    idx = s.hunters.length - 1;
                }
            }
            if (idx === -1) return;

            const curH = s.hunters[idx];
            const prevFull = hn(curH);
            s.hunters[idx] = {
                ...curH,
                prenom: prenom || curH.prenom || '',
                nom: nom || curH.nom || '',
                identifiant: identifiant || getHunterLoginId(curH) || '',
                telephone,
                email,
                role
            };
            if (secretVal && secretVal !== getHunterPin(curH)) {
                s.hunters[idx].password = secretVal;
                if (/^\d{4,10}$/.test(secretVal)) {
                    s.hunters[idx].pin = secretVal;
                }
            }

            if (presetMap[hid]) {
                if (!s.chiefPresetOverrides || typeof s.chiefPresetOverrides !== 'object') s.chiefPresetOverrides = {};
                const pKey = presetMap[hid].identifiant;
                s.chiefPresetOverrides[pKey] = {
                    prenom: s.hunters[idx].prenom,
                    nom: s.hunters[idx].nom,
                    identifiant: s.hunters[idx].identifiant,
                    telephone: s.hunters[idx].telephone,
                    email: s.hunters[idx].email,
                    role: s.hunters[idx].role,
                    ...(secretVal ? { password: secretVal, ...(/^\d{4,10}$/.test(secretVal) ? { pin: secretVal } : {}) } : {})
                };
            }

            const newFull = hn(s.hunters[idx]);
            if (prevFull && newFull && prevFull !== newFull && s.battues && typeof s.battues === 'object') {
                Object.values(s.battues).forEach(dayRec => {
                    if (dayRec && dayRec.sessions && typeof dayRec.sessions === 'object') {
                        Object.values(dayRec.sessions).forEach(sessObj => {
                            if (sessObj && sessObj.chefBattue && stripAccents(sessObj.chefBattue) === stripAccents(prevFull)) {
                                sessObj.chefBattue = newFull;
                            }
                        });
                    }
                });
            }

            if (s.deletedPresetChiefs && typeof s.deletedPresetChiefs === 'object') {
                if (presetMap[hid]) delete s.deletedPresetChiefs[presetMap[hid].identifiant];
                delete s.deletedPresetChiefs[s.hunters[idx].identifiant];
            }
            const updatedId = s.hunters[idx].identifiant || getHunterLoginId(s.hunters[idx]) || '';
            if (updatedId) {
                window._preferredChiefLogin = updatedId;
                if ($('login-id')) $('login-id').value = updatedId;
            }
            if (String(curH.id) === String(loggedHunterId) || stripAccents(getHunterLoginId(curH)) === loggedHunterLogin) {
                persistHunterSession(s.hunters[idx]);
            }
            saveState({ immediate: true });
            renderLoginSelect();
            renderAll();
            alert(`Compte chef de battue enregistré et partagé : ${hn(s.hunters[idx]) || updatedId}.`);
        }

        function updateChiefIdentity(e) {
            e.preventDefault();
            const me = getCurrentHunter();
            if (!me) return alert('Connectez-vous pour modifier vos informations d’identifiant.');
            const nextPrenom = ($('chief-acc-prenom')?.value || '').trim();
            const nextNom = ($('chief-acc-nom')?.value || '').trim();
            const nextIdentifiant = ($('chief-acc-identifiant')?.value || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '');
            const nextPinOrPass = ($('chief-acc-pin')?.value || '').trim();
            if (nextPinOrPass && !/^\d{4,8}$/.test(nextPinOrPass)) return alert('Le code PIN doit faire de 4 à 8 chiffres (chiffres uniquement).');
            if (!nextPrenom && !nextNom && !nextIdentifiant) {
                alert('Renseignez au moins le prénom, le nom ou l’identifiant.');
                return;
            }
            const idx = (s.hunters || []).findIndex(h => String(h.id) === String(me.id));
            if (idx === -1) return;
            const prevFull = hn(s.hunters[idx]);
            if (nextPrenom) s.hunters[idx].prenom = nextPrenom;
            if (nextNom) s.hunters[idx].nom = nextNom;
            if (nextIdentifiant) s.hunters[idx].identifiant = nextIdentifiant;
            if (nextPinOrPass && nextPinOrPass !== getHunterPin(s.hunters[idx])) {
                s.hunters[idx].password = nextPinOrPass;
                if (/^\d{4,10}$/.test(nextPinOrPass)) s.hunters[idx].pin = nextPinOrPass;
            }
            const newFull = hn(s.hunters[idx]);
            if (prevFull && newFull && prevFull !== newFull && s.battues && typeof s.battues === 'object') {
                Object.values(s.battues).forEach(dayRec => {
                    if (dayRec && dayRec.sessions && typeof dayRec.sessions === 'object') {
                        Object.values(dayRec.sessions).forEach(sessObj => {
                            if (sessObj && sessObj.chefBattue && stripAccents(sessObj.chefBattue) === stripAccents(prevFull)) {
                                sessObj.chefBattue = newFull;
                            }
                        });
                    }
                });
            }
            persistHunterSession(s.hunters[idx]);
            saveState();
            renderLoginSelect();
            renderAll();
            if ($('chief-acc-msg')) {
                $('chief-acc-msg').textContent = '✓ Informations d’identifiant mises à jour.';
            }
            if (nextPinOrPass && typeof V2 !== 'undefined' && V2.codePartout) V2.codePartout(nextPinOrPass); // v371 : le nouveau code PIN est aussi changé sur le serveur (connexion)
        }

        function resetHunterPrefs() {
            hunterPrefs = {
                theme: '',
                fontSize: '',
                compactCards: null,
                mapLayer: '',
                showAllZones: null,
                showMosset: null,
                autoFocusPost: false,
                soundNotif: true,
                vibrateNotif: true,
                meteoCompact: false,
                defaultStartTab: 'accueil'
            };
            try { localStorage.removeItem(HUNTER_PREFS_KEY); } catch (e) {}
            applyVisualPreferences();
            syncMapLayers();
            renderAll();
        }

        function normalizeImportedBackup(parsed) {
            if (!parsed || typeof parsed !== 'object') return null;
            const nowImport = Date.now();
            const nextBattues = (parsed.battues && typeof parsed.battues === 'object')
                ? JSON.parse(JSON.stringify(parsed.battues))
                : JSON.parse(JSON.stringify(s.battues || {}));
            const delBattues = {
                ...(s.deletedBattues && typeof s.deletedBattues === 'object' ? s.deletedBattues : {}),
                ...(parsed.deletedBattues && typeof parsed.deletedBattues === 'object' ? parsed.deletedBattues : {})
            };
            const delSess = {
                ...(s.deletedBattueSessions && typeof s.deletedBattueSessions === 'object' ? s.deletedBattueSessions : {}),
                ...(parsed.deletedBattueSessions && typeof parsed.deletedBattueSessions === 'object' ? parsed.deletedBattueSessions : {})
            };
            Object.keys(nextBattues).forEach(dKey => {
                delete delBattues[dKey];
                delete delSess[`${dKey}_1`];
                delete delSess[`${dKey}_2`];
                const dayObj = nextBattues[dKey];
                if (dayObj && dayObj.sessions && typeof dayObj.sessions === 'object') {
                    ['1', '2'].forEach(sn => {
                        if (dayObj.sessions[sn] && typeof dayObj.sessions[sn] === 'object') {
                            dayObj.sessions[sn]._carnetSavedAt = Math.max(Number(dayObj.sessions[sn]._carnetSavedAt) || 0, nowImport);
                            dayObj.sessions[sn]._zoneUpdatedAt = Math.max(Number(dayObj.sessions[sn]._zoneUpdatedAt) || 0, nowImport);
                            dayObj.sessions[sn]._asUpdatedAt = Math.max(Number(dayObj.sessions[sn]._asUpdatedAt) || 0, nowImport);
                        }
                    });
                }
            });
            const nextKills = Array.isArray(parsed.kills) ? parsed.kills.filter(Boolean) : (s.kills || []);
            const delKills = {
                ...(s.deletedKillIds && typeof s.deletedKillIds === 'object' ? s.deletedKillIds : {}),
                ...(parsed.deletedKillIds && typeof parsed.deletedKillIds === 'object' ? parsed.deletedKillIds : {})
            };
            nextKills.forEach(k => {
                if (k && k.id) delete delKills[String(k.id)];
                if (k && k.date) delete delBattues[String(k.date)];
            });
            return {
                ...s,
                ...parsed,
                updatedAt: nowImport,
                deletedBattues: delBattues,
                deletedBattueSessions: delSess,
                deletedKillIds: delKills,
                name: String(parsed.name || s.name || accaDefaut()).trim() || accaDefaut(),
                seasonLabel: String(parsed.seasonLabel || s.seasonLabel || '2026-2027'),
                season: String(parsed.season || s.season || '2026-09-13'),
                seasonEnd: String(parsed.seasonEnd || s.seasonEnd || '2027-02-28'),
                postes: Array.isArray(parsed.postes) ? parsed.postes.filter(Boolean) : (s.postes || []),
                zones: Array.isArray(parsed.zones) ? parsed.zones.filter(Boolean) : (s.zones || []),
                hunters: Array.isArray(parsed.hunters) ? parsed.hunters.filter(Boolean) : (s.hunters || []),
                kills: nextKills,
                tags: Array.isArray(parsed.tags) ? parsed.tags.filter(Boolean) : (s.tags || []),
                battues: nextBattues,
                mossetPts: Array.isArray(parsed.mossetPts) && parsed.mossetPts.length >= 3 ? parsed.mossetPts : (s.mossetPts || MOS.map(p => [...p]))
            };
        }

        


        
        function triggerDownloadFile(filename, content, mimeType = 'text/csv;charset=utf-8') {
            const blob = new Blob([content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        function exportStatsByCategoryFile() {
            const kills = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
            const catMap = new Map();
            (ANI || []).forEach(([spLabel, codeVal]) => {
                const key = `${spLabel}__${codeVal || ''}`;
                catMap.set(key, { categorie: spLabel, code: codeVal || '', count: 0 });
            });
            kills.forEach(k => {
                const spRaw = String(k.sp || '').trim() || 'Autre';
                const codeRaw = String(k.code || '').trim();
                const key = `${spRaw}__${codeRaw}`;
                if (!catMap.has(key)) {
                    catMap.set(key, { categorie: spRaw, code: codeRaw, count: 0 });
                }
                catMap.get(key).count += 1;
            });
            const boarManual = Number(s.boarSeasonTotal) || 0;
            const boarDeclared = kills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
            const boarFinal = Math.max(boarManual, boarDeclared);
            const boarKey = 'Sanglier__';
            if (catMap.has(boarKey)) {
                catMap.get(boarKey).count = boarFinal;
            }
            const lines = ['Categorie;Code;Quantite'];
            catMap.forEach(entry => {
                lines.push(`${entry.categorie};${entry.code};${entry.count}`);
            });
            triggerDownloadFile(`stats-par-categorie-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            const msg = `✓ Fichier des statistiques par catégorie exporté (${D}).`;
            if ($('stats-export-msg')) $('stats-export-msg').textContent = msg;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function exportStatsCombinedFile() {
            const kills = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
            const boarManual = Number(s.boarSeasonTotal) || 0;
            const boarDeclared = kills.filter(k => stripAccents(k.sp || '').includes('sanglier')).length;
            const boarFinal = Math.max(boarManual, boarDeclared);
            const cervidDeclared = kills.filter(k => k && !stripAccents(k.sp || '').includes('sanglier')).length;
            const combinedTotal = boarFinal + cervidDeclared;
            const lines = [
                'Indicateur;Valeur',
                `Total confondu (sangliers + cervides);${combinedTotal}`,
                `Sangliers (saison);${boarFinal}`,
                `Cervides / autres declares;${cervidDeclared}`,
                `Total lignes de tir enregistrees;${kills.length}`
            ];
            triggerDownloadFile(`stats-total-confondu-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            const msg = `✓ Fichier du total confondu exporté (${combinedTotal} au total).`;
            if ($('stats-export-msg')) $('stats-export-msg').textContent = msg;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function csvEscapeCell(val) {
            const str = String(val ?? '').replace(/[\r\n]+/g, ' ').trim();
            if (/[;"\n]/.test(str)) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        }

        function getPostDisplayTitle(p) {
            if (!p) return 'Poste';
            const num = String(p.numero || '').trim();
            const nom = String(p.nom || '').trim();
            if (num && nom && stripAccents(nom) !== stripAccents(num)) {
                return `${num} – ${nom}`;
            }
            return num || nom || 'Poste';
        }

        function getOccupiedPostIdsForDateSession(dateIso = D, sessCode = SESS) {
            const occupied = new Set();
            const dayRec = (s.battues && typeof s.battues === 'object') ? s.battues[dateIso] : null;
            if (!dayRec || !dayRec.sessions || typeof dayRec.sessions !== 'object') return occupied;
            const sessObj = dayRec.sessions[sessCode] || dayRec.sessions[dayRec.activeSession] || null;
            if (!sessObj || !sessObj.as || typeof sessObj.as !== 'object') return occupied;
            Object.entries(sessObj.as).forEach(([pid, hid]) => {
                if (pid && hid) occupied.add(String(pid));
            });
            return occupied;
        }

        function buildSatelliteZonesMapHtml(zoneFilterId = '') {
            const allZones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const allPostes = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const chosenZone = zoneFilterId
                ? allZones.find(z => String(z.id) === String(zoneFilterId)) || null
                : null;
            const zonesToInclude = chosenZone ? [chosenZone] : allZones;
            const zoneIdsSet = new Set(zonesToInclude.map(z => String(z.id)));

            const postesToInclude = chosenZone
                ? allPostes.filter(p => p && doesPostBelongToZone(p, chosenZone))
                : allPostes;

            const occupiedSet = getOccupiedPostIdsForDateSession(D, SESS);
            const occupiedCount = postesToInclude.filter(p => p && occupiedSet.has(String(p.id))).length;
            const zoneTitleNom = chosenZone
                ? String(chosenZone.nom || 'Zone').trim()
                : `Toutes les zones (${allZones.length})`;
            const headerLeft = `${String(s.name || accaDefaut()).trim()} – ${zoneTitleNom}`;
            const headerRight = `${fd(D)} · ${sessLabel(SESS)}`;
            const footerLeft = `Vue satellite/hybride · Postes : ${postesToInclude.length} · Occupés : ${occupiedCount}`;
            const zoneBorderColor = (chosenZone && chosenZone.col) ? chosenZone.col : '#facc15';

            const geojsonData = {
                type: 'FeatureCollection',
                features: [
                    ...zonesToInclude.filter(z => Array.isArray(z.pts) && z.pts.length >= 3).map(z => ({
                        type: 'Feature',
                        properties: {
                            type: 'zone',
                            id: String(z.id || ''),
                            nom: String(z.nom || 'Zone').trim(),
                            couleur: chosenZone ? zoneBorderColor : (z.col || '#facc15')
                        },
                        geometry: {
                            type: 'Polygon',
                            coordinates: [[...z.pts.map(pt => [Number(pt[1]), Number(pt[0])]), [Number(z.pts[0][1]), Number(z.pts[0][0])]]]
                        }
                    })),
                    ...postesToInclude.filter(p => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))).map(p => {
                        const zIds = posteZones(p).map(String).filter(zid => !chosenZone || zoneIdsSet.has(zid));
                        const zNames = zIds
                            .map(zid => allZones.find(z => String(z.id) === zid)?.nom)
                            .filter(Boolean);
                        const dayRecOcc = (s.battues && typeof s.battues === 'object') ? s.battues[D] : null;
                        const sessObjOcc = dayRecOcc && dayRecOcc.sessions ? (dayRecOcc.sessions[SESS] || dayRecOcc.sessions[dayRecOcc.activeSession]) : null;
                        const assignedHid = sessObjOcc && sessObjOcc.as ? String(sessObjOcc.as[String(p.id)] || '') : '';
                        const assignedHunterObj = assignedHid ? (s.hunters || []).find(h => String(h.id) === assignedHid) : null;
                        const assignedHunterName = assignedHunterObj ? hn(assignedHunterObj) : '';
                        const isOcc = Boolean(assignedHid || occupiedSet.has(String(p.id)));
                        return {
                            type: 'Feature',
                            properties: {
                                type: 'poste',
                                id: String(p.id || ''),
                                titre: getPostDisplayTitle(p),
                                numero: String(p.numero || '').trim(),
                                nom: String(p.nom || '').trim(),
                                zones: zNames,
                                occupied: isOcc,
                                hunter: assignedHunterName
                            },
                            geometry: {
                                type: 'Point',
                                coordinates: [Number(p.lng), Number(p.lat)]
                            }
                        };
                    })
                ]
            };

            return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${E(headerLeft)} (${E(headerRight)})</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"><\/script>
<style>
html,body{height:100%;margin:0;background:#f4f0e6;color:#13251e;font-family:system-ui,-apple-system,sans-serif}
.wrap{min-height:100%;display:flex;flex-direction:column;background:#ffffff}
.top-bar{background:#153b2e;color:#ffffff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.top-title{font-size:18px;font-weight:800;letter-spacing:-0.01em}
.top-meta{font-size:13px;font-weight:700;color:#d1fae5}
.map-frame{position:relative;flex:1;min-height:420px;background:#1e293b}
#satmap{width:100%;height:100%;min-height:420px}
.post-pill{display:inline-flex;align-items:center;gap:6px;background:rgba(15,23,42,0.88);color:#ffffff;border:1.5px solid rgba(255,255,255,0.85);border-radius:999px;padding:3px 9px 3px 5px;font-size:11.5px;font-weight:800;white-space:nowrap;transform:translate(-14px,-50%);box-shadow:0 3px 10px rgba(0,0,0,0.45)}
.post-dot{width:11px;height:11px;border-radius:9999px;background:#16a34a;border:2px solid #ffffff;flex-shrink:0}
.post-dot.is-occ{background:#ea580c}
.lf{background:none!important;border:0!important}
.bot-bar{background:#ffffff;color:#1e293b;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;font-weight:700;border-top:1px solid #e2e8f0}
.print-btn{background:#153b2e;color:#ffffff;border:0;border-radius:10px;padding:6px 12px;font-size:12px;font-weight:800;cursor:pointer}
@media print{.no-print{display:none!important}.wrap{min-height:auto}}
</style>
</head>
<body>
<div class="wrap">
  <header class="top-bar">
    <div class="top-title">${E(headerLeft)}</div>
    <div class="top-meta">${E(headerRight)}</div>
  </header>
  <div class="map-frame">
    <div id="satmap"></div>
  </div>
  <footer class="bot-bar">
    <div>${E(footerLeft)}</div>
    <button type="button" onclick="window.print()" class="print-btn no-print">🖨 Imprimer / Enregistrer</button>
  </footer>
</div>
<script>
const m = L.map('satmap', { zoomControl: true }).setView([42.675, 2.31], 14);
const satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Satellite' }).addTo(m);
const labelsLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, opacity: 0.72 }).addTo(m);
L.control.layers({ 'Hybride': L.layerGroup([satLayer, labelsLayer]), 'Satellite seul': satLayer }).addTo(m);
const gj = ${JSON.stringify(geojsonData)};
const boundsPts = [];

gj.features.forEach(f => {
  if (f.geometry && f.geometry.type === 'Polygon') {
    const coordsLatLng = f.geometry.coordinates[0].map(c => [c[1], c[0]]);
    const col = f.properties.couleur || '#facc15';
    const poly = L.polygon(coordsLatLng, {
      color: col,
      weight: 3.5,
      opacity: 0.98,
      fillColor: col,
      fillOpacity: 0.14
    }).addTo(m);
    poly.bindPopup('<b>Zone : ' + (f.properties.nom || 'Zone') + '</b>');
    coordsLatLng.forEach(pt => boundsPts.push(pt));
  } else if (f.geometry && f.geometry.type === 'Point') {
    const lat = f.geometry.coordinates[1];
    const lng = f.geometry.coordinates[0];
    const titre = f.properties.titre || f.properties.numero || f.properties.nom || 'Poste';
    const isOcc = Boolean(f.properties.occupied);
    const hName = f.properties.hunter ? String(f.properties.hunter) : '';
    const pillLabel = hName ? (titre + ' · ' + hName) : titre;
    const zTxt = (f.properties.zones && f.properties.zones.length) ? '<br>Zone(s) : ' + f.properties.zones.join(', ') : '';
    const hTxt = hName ? '<br>Chasseur : <b>' + hName + '</b>' : '';
    L.marker([lat, lng], {
      icon: L.divIcon({
        className: 'lf',
        iconSize: [0, 0],
        html: '<div class="post-pill"><span class="post-dot' + (isOcc ? ' is-occ' : '') + '"></span><span>' + pillLabel + '</span></div>'
      })
    }).bindPopup('<b>' + titre + '</b>' + hTxt + zTxt).addTo(m);
    boundsPts.push([lat, lng]);
  }
});

if (boundsPts.length) {
  m.fitBounds(L.latLngBounds(boundsPts).pad(0.14));
}
<\/script>
</body>
</html>`;
        }

        function downloadSatelliteZonesMap(zoneFilterId = '') {
            const zones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const chosenZone = zoneFilterId ? zones.find(z => String(z.id) === String(zoneFilterId)) : null;
            const slug = chosenZone
                ? stripAccents(chosenZone.nom || 'zone').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'zone'
                : 'toutes-zones';
            const html = buildSatelliteZonesMapHtml(zoneFilterId);
            triggerDownloadFile(`carte-satellite-${slug}-${D}.html`, html, 'text/html;charset=utf-8');
            const msg = chosenZone
                ? `✓ Carte satellite exportée pour la zone « ${chosenZone.nom} » avec les noms des postes.`
                : '✓ Carte satellite exportée pour toutes les zones avec les noms des postes.';
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function downloadAllZonesSatelliteMapsSeparately() {
            const zones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            if (!zones.length) {
                alert('Aucune zone définie à exporter.');
                return;
            }
            zones.forEach((z, idx) => {
                setTimeout(() => {
                    downloadSatelliteZonesMap(String(z.id));
                }, idx * 220);
            });
            const msg = `✓ Export lancé pour les ${zones.length} zone(s) séparément.`;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function downloadZonePostsListCsv(zoneFilterId = '') {
            const allZones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const allPostes = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const chosenZone = zoneFilterId ? allZones.find(z => String(z.id) === String(zoneFilterId)) : null;
            const postesToExport = chosenZone
                ? allPostes.filter(p => p && doesPostBelongToZone(p, chosenZone))
                : allPostes;

            const lines = ['Zone;Poste_intitule;Numero;Nom;Latitude;Longitude'];
            postesToExport.forEach(p => {
                const zNames = posteZones(p)
                    .map(zid => allZones.find(z => String(z.id) === String(zid))?.nom)
                    .filter(Boolean);
                const zLabel = chosenZone ? (chosenZone.nom || '') : zNames.join(' / ');
                lines.push([
                    zLabel,
                    getPostDisplayTitle(p),
                    p.numero || '',
                    p.nom || '',
                    p.lat ?? '',
                    p.lng ?? ''
                ].map(csvEscapeCell).join(';'));
            });
            const slug = chosenZone
                ? stripAccents(chosenZone.nom || 'zone').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'zone'
                : 'toutes-zones';
            triggerDownloadFile(`postes-${slug}-${D}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
            const msg = chosenZone
                ? `✓ Liste des postes de la zone « ${chosenZone.nom} » téléchargée (.csv).`
                : '✓ Liste de tous les postes par zone téléchargée (.csv).';
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }

        function openSatelliteZoneExportModal() {
            const zones = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];
            const postes = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const defaultZoneId = zones[0] ? String(zones[0].id) : '';

            const renderZonePostsPreview = (zid) => {
                const zObj = zid ? zones.find(z => String(z.id) === String(zid)) : null;
                const list = zObj
                    ? postes.filter(p => p && doesPostBelongToZone(p, zObj))
                    : postes;
                return `<div class="sheet-alt space-y-1.5">
                    <div class="text-[11px] font-extrabold text-[#153b2e]">
                        ${zObj ? `Zone « ${E(zObj.nom)} » · ${list.length} poste(s)` : `Toutes les zones · ${list.length} poste(s)`}
                    </div>
                    ${list.length ? `<div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-0.5">
                        ${list.map(p => `<span class="px-2 py-1 rounded-lg bg-white border border-[#d9d1c1] text-[11px] font-bold text-[#13251e]">📍 ${E(getPostDisplayTitle(p))}</span>`).join('')}
                    </div>` : '<div class="text-xs text-slate-400">Aucun poste rattaché à cette sélection.</div>'}
                </div>`;
            };

            const zoneChipsHtml = zones.map(z => {
                const cnt = postes.filter(p => p && doesPostBelongToZone(p, z)).length;
                return `<button type="button" onclick="downloadSatelliteZonesMap('${E(z.id)}')" class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-[#d9d1c1] text-[11px] font-extrabold text-[#13251e] cursor-pointer text-left">
                    🛰 ${E(z.nom || 'Zone')} <span class="text-[#235946]">(${cnt})</span>
                </button>`;
            }).join('');

            $('mc').innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <h3 class="font-display font-extrabold text-lg text-[#13251e]">🛰 Export carte satellite par zone</h3>
                        <div class="text-xs font-bold text-[#235946]">Choisissez une zone ou exportez chaque zone indépendamment</div>
                    </div>
                    <button type="button" class="btn btn-soft text-xs py-1 px-2.5" onclick="closeModal()">Fermer</button>
                </div>
                <div class="space-y-2.5 pt-1 text-xs">
                    <div>
                        <label>Zone sélectionnée</label>
                        <select id="sat-zone-export-sel" class="in text-xs font-bold" onchange="if($('sat-zone-posts-preview'))$('sat-zone-posts-preview').innerHTML=renderZonePreviewHtml(this.value)">
                            <option value="">— Toutes les zones (${zones.length}) —</option>
                            ${zones.map(z => {
                                const cnt = postes.filter(p => p && doesPostBelongToZone(p, z)).length;
                                return `<option value="${E(z.id)}" ${String(z.id) === defaultZoneId ? 'selected' : ''}>${E(z.nom || 'Zone')} (${cnt} poste(s))</option>`;
                            }).join('')}
                        </select>
                    </div>
                    <div id="sat-zone-posts-preview">${renderZonePostsPreview(defaultZoneId)}</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <button type="button" onclick="downloadSatelliteZonesMap($('sat-zone-export-sel').value)" class="btn text-xs py-2 px-2.5 text-center">
                            🛰 Télécharger la zone choisie (.html)
                        </button>
                        <button type="button" onclick="downloadZonePostsListCsv($('sat-zone-export-sel').value)" class="btn btn-accent text-xs py-2 px-2.5 text-center">
                            📍 Télécharger noms des postes (.csv)
                        </button>
                    </div>
                    ${zones.length ? `<div class="sheet-alt space-y-2 pt-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-extrabold text-[#153b2e]">Exporter chaque zone indépendamment</span>
                            <button type="button" onclick="downloadAllZonesSatelliteMapsSeparately()" class="text-[11px] font-extrabold text-[#9a470e] underline cursor-pointer">Tout exporter (1 fichier / zone)</button>
                        </div>
                        <div class="flex flex-wrap gap-1.5">${zoneChipsHtml}</div>
                    </div>` : ''}
                </div>
            `;
            window.renderZonePreviewHtml = renderZonePostsPreview;
            $('modal').classList.remove('hidden');
        }

        function exportSatelliteZonesMapHtml(zoneFilterId = '') {
            if (zoneFilterId) {
                downloadSatelliteZonesMap(zoneFilterId);
                return;
            }
            openSatelliteZoneExportModal();
        }

        function buildCarnetFicheHtml(mode = 'day', targetDate = D) {
            const battuesObj = (s.battues && typeof s.battues === 'object') ? s.battues : {};
            const allDates = Object.keys(battuesObj).sort();
            const datesToRender = mode === 'all'
                ? allDates
                : (allDates.includes(targetDate) ? [targetDate] : (targetDate ? [targetDate] : []));
            const killsAll = Array.isArray(s.kills) ? s.kills.filter(Boolean) : [];
            const huntersAll = Array.isArray(s.hunters) ? s.hunters.filter(Boolean) : [];
            const postesAll = Array.isArray(s.postes) ? s.postes.filter(Boolean) : [];
            const zonesAll = Array.isArray(s.zones) ? s.zones.filter(Boolean) : [];

            const dayCards = datesToRender.length ? datesToRender.map(dKey => {
                const dayRec = battuesObj[dKey] || {};
                const sessionsObj = (dayRec.sessions && typeof dayRec.sessions === 'object') ? dayRec.sessions : {};
                const sessHtml = ['1', '2'].map(sn => {
                    const sd = sessionsObj[sn];
                    if (!sd) return '';
                    const zObj = zonesAll.find(z => String(z.id) === String(sd.zoneId || ''));
                    const zoneNom = (zObj && zObj.nom) || sd.secteur || 'Non précisé';
                    const postedEntries = Object.entries(sd.as || {}).map(([pid, hid]) => {
                        const pObj = postesAll.find(p => String(p.id) === String(pid));
                        const hObj = huntersAll.find(h => String(h.id) === String(hid));
                        const _lt = pObj && pObj.ligneId && typeof V2 !== 'undefined' && V2.lgTrouve ? V2.lgTrouve(pObj.ligneId) : null; // v451 : ligne du poste
                        const pLbl = pObj ? `${pObj.numero}${pObj.nom ? ' (' + pObj.nom + ')' : ''}${_lt ? ' · ' + _lt.l.nom : ''}` : pid;
                        const hLbl = hObj ? hn(hObj) : (hid ? 'Chasseur' : 'Libre');
                        return `<div class="px-2.5 py-1 rounded-lg bg-[#f9f6ef] border border-[#d9d1c1] text-xs"><b>${E(pLbl)}</b> : ${E(hLbl)}</div>`;
                    });
                    const trEntries = (sd.trackers || []).map(tr => {
                        const hObj = huntersAll.find(h => String(h.id) === String(tr.hunterId));
                        return `<span class="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#153b2e] text-[11px] font-bold">🐕 ${E(hObj ? hn(hObj) : 'Traqueur')}</span>`;
                    });
                    const sKills = killsAll.filter(k => k && k.date === dKey && ((k.session || '1') === sn || (!k.session && sn === '1')));

                    return `
                        <div class="mt-3 pt-3 border-t border-dashed border-[#d9d1c1] space-y-2">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <span class="px-2.5 py-1 rounded-full bg-[#153b2e] text-white text-xs font-extrabold">${E(sessLabel(sn))}</span>
                                <span class="text-xs font-bold text-[#9a470e]">Zone / Secteur : <b>${E(zoneNom)}</b></span>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs bg-[#fcfaf5] p-2.5 rounded-xl border border-[#e5dec9]">
                                <div><b>Chef de battue :</b> ${E(sd.chefBattue || '—')}</div>
                                <div><b>Secrétaire :</b> ${E(sd.secretaireBattue || '—')}</div>
                                ${(() => { const cl = Object.entries(sd.chefsLigne || {}).map(([lid, hid]) => { const t = typeof V2 !== 'undefined' && V2.lgTrouve ? V2.lgTrouve(lid) : null, h = huntersAll.find(x => String(x.id) === String(hid)); return t && h ? `${E(t.l.nom)} : ${E(hn(h))}` : ''; }).filter(Boolean); return cl.length ? `<div class="sm:col-span-2"><b>Chefs de ligne :</b> ${cl.join(' · ')}</div>` : ''; })()}
                                <div><b>Début traque :</b> ${E(sd.heureDebutTraque || '—')} · <b>Fin :</b> ${E(sd.heureFinTraque || '—')}</div>
                                <div><b>Clôture :</b> ${E(sd.heureCloture || '—')}</div>
                                <div class="sm:col-span-2"><b>Consignes :</b> ${E(sd.consignes || s.defaultConsigneText || '—')}</div><div class="sm:col-span-2" style="font-size:11px"><b>Règles de sécurité en battue (signées par les participants) :</b>${(typeof V2 !== 'undefined' && V2.reglesPrint) ? V2.reglesPrint() : ''}</div>
                            </div>
                            ${postedEntries.length ? `<div>
                                <div class="text-[11px] font-extrabold uppercase text-[#235946] mb-1">Postes affectés (${postedEntries.length})</div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${postedEntries.join('')}</div>
                            </div>` : ''}
                            ${trEntries.length ? `<div>
                                <div class="text-[11px] font-extrabold uppercase text-[#235946] mb-1">Traqueurs (${trEntries.length})</div>
                                <div class="flex flex-wrap gap-1.5">${trEntries.join('')}</div>
                            </div>` : ''}
                            <div>
                                <div class="text-[11px] font-extrabold uppercase text-[#9a470e] mb-1">Prélèvements de la séance (${sKills.length})</div>
                                ${sKills.length ? `<div class="space-y-1 text-xs">
                                    ${sKills.map(k => `<div class="px-2.5 py-1.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
                                        <span><b>${E(k.sp || 'Gibier')}</b>${k.code ? ` (${E(k.code)})` : ''}${k.br ? ` · Bague ${E(k.br)}` : ''}${k.w ? ` · ${E(k.w)} kg` : ''}</span>
                                        <span class="font-bold text-slate-600">${E(k.tireur || '')}${k.poste ? ' · ' + E(k.poste) : ''}</span>
                                    </div>`).join('')}
                                </div>` : '<div class="text-xs text-slate-400">Aucun tir enregistré sur cette séance.</div>'}
                            </div>
                        </div>
                    `;
                }).join('');

                return `
                    <article class="bg-white rounded-3xl p-4 border-2 border-[#d9d1c1] shadow-sm space-y-1 break-inside-avoid">
                        <div class="flex items-center justify-between gap-2 border-b-2 border-[#153b2e] pb-2">
                            <div>
                                <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#235946]">${E(s.name || accaDefaut())} · ${E(s.commune || communeDefaut())}</div>
                                <h3 class="font-display font-extrabold text-lg text-[#13251e]">📖 Carnet de battue · ${fd(dKey)}</h3>
                            </div>
                            <span class="px-3 py-1 rounded-full bg-[#f4f0e6] text-[#153b2e] text-xs font-extrabold">${E(getHuntDayInfo(dKey).dayName)}</span>
                        </div>
                        ${sessHtml || '<div class="text-xs text-slate-400 py-3">Aucune séance enregistrée pour cette date.</div>'}
                    </article>
                `;
            }).join('') : `<div class="bg-white rounded-3xl p-5 border-2 border-[#d9d1c1] text-center text-xs text-slate-500">Aucune donnée de battue disponible pour cette sélection.</div>`;

            const titleBadge = mode === 'all'
                ? `Toutes les battues (${datesToRender.length} jour(s))`
                : `Jour sélectionné (${fd(targetDate)})`;

            return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Carnet de battue – ${E(s.name || accaDefaut())} (${E(titleBadge)})</title>
<link rel="stylesheet" href="${new URL('assets/tw.css', location.href).href}">
<style>
body{background:#f4f0e6;color:#13251e;font-family:system-ui,-apple-system,sans-serif}
@media print{
  .no-print{display:none!important}
  body{background:#fff!important;padding:0!important}
  .break-inside-avoid{break-inside:avoid}
}
</style>
</head>
<body class="p-3 sm:p-6">
<div class="max-w-3xl mx-auto space-y-4">
  <div class="no-print bg-[#153b2e] text-white rounded-2xl p-3.5 flex items-center justify-between gap-2 flex-wrap shadow-md">
    <div>
      <div class="text-[10px] font-extrabold uppercase tracking-widest text-emerald-200">Aperçu Carnet de battue · ${E(s.seasonLabel || '2026-2027')}</div>
      <div class="font-display font-extrabold text-base">${E(titleBadge)}</div>
    </div>
    <div class="flex items-center gap-2">
      <button type="button" onclick="window.print()" class="px-3.5 py-2 rounded-xl bg-[#c9661e] hover:bg-[#b85d19] text-white text-xs font-extrabold cursor-pointer">🖨 Imprimer / Enregistrer en PDF</button>
    </div>
  </div>
  ${dayCards}
</div>
</body>
</html>`;
        }

        function downloadCarnetFicheHtml(mode = 'day', targetDate = D) {
            const html = buildCarnetFicheHtml(mode, targetDate);
            const suffix = mode === 'all' ? 'toutes-battues' : `jour-${targetDate}`;
            triggerDownloadFile(`carnet-de-battue-${suffix}.html`, html, 'text/html;charset=utf-8');
            const msg = mode === 'all'
                ? '✓ Fiche Carnet de battue (toutes les battues) téléchargée.'
                : `✓ Fiche Carnet de battue du ${fd(targetDate)} téléchargée.`;
            if ($('data-export-msg')) $('data-export-msg').textContent = msg;
        }
