/**
 * Mots des étiquettes qui ne cachent rien d'animal. Tirés des ingrédients que la base Open Food Facts classe « vegan » (949 fiches), relus, puis complétés.
 * Sert à relire un ingrédient que la base ne reconnaît pas : un seul mot absent d'ici (« jus de moules ») et l'on demande de vérifier.
 */
export const PLANT_WORDS = new Set(
  `
  abricotine abricots acacia acai aceite acerola acesulfam acesulfame acetate acetates aceto acid acide acides acidifiants acidite acido acqua agar
  agaricus agave agent agents agglomerant agglomerants aglio agrumes agua ail airelle airelles ajo albahaca alcohol alcool alginate algue alimentaire
  alimentaires allege allongees almendras almidon almonds alpha amande amandes amarante amidon amidons ammonium ammoniumhydrogencarbonat ammonuim ananas
  aneth anis annatto anthocyanes anthocyanins anti antioxydant antioxydants antioxyidant apio appelzuur apple aqua arabique arachide arachides aromate
  aromates aromatic aromatiques arome aromes aronie arroz ascorbate ascorbic ascorbico ascorbique aspartam aspartame asperge assaisonnement au aubergine
  aubergines autres aux avec avena avocat avoine azuki baies baking balsamic balsamique bamboo bambou bananes baobab barley base basil basilic basilico
  basilikum basmati bean beans beet beetroot benzoate benzoique bergamote betterave betteraves bianco bicarbonate biere bigarade bio biologique biscuits
  bisglycinate bisporus bixin bixine black blanc blanche blancs ble blette bleu blue bois bolet bolets boletus borlotti boulangere boulgour bouquet
  bourbon bran bresil brillant brilliant brisures brocoli brocolis brombeeren bruine brun brut buffered butternut butylated cacahuete cacahuetes cacao
  cacaoboter cacaomassa cacaopoeder cacaote cafe cafeine caffeine cajou caju calabacin calcareum calcium camomille cane canne canneberge canneberges
  cannelle capre capres capsule caramel caramelise caramelises carbon carbonate carbonated carbonates carbone carbonique carboxymethylcellulose cardamome
  cardon carnauba carob carotenes carotte carottes caroube carrageenan carraghenane carraghenanes carrot carrots carthame carvi cashew cashewkerne
  cashews casses cassis cassonade cauliflower cayenne cebada cebolla cebollas celeri celeriac celery cellulose cepes cereale cereales cereals cerfeuil
  cerises champ champignon champignons chapelure charbon chataigne chataignes chervil chia chiche chiches chicoree chicory chili chlorhydrate chlorure
  choix chou choux chrome ciboule ciboulette cider cidre cinnamon cipolla cire citrata citrate citrates citric citrique citriques citroenzuur citron
  citronensaure citronnelle citrons citrouille clavo clou coco cocoa coconut cocos cocotier coffee colorant colorants colour colza combava commerce
  complet complete completes complets composee concassees concentrate concentre concentree concentres concombre concombres condiment confit confite
  confites confits confiture conservateur conservateurs conserve contain contenant cooked copos coprah coque corail coriandre corn cornflour cornichon
  cornichons correcteur correcteurs cote coulis courge courges courgette courgettes crackers cranberries cranberry cristallise crushed cubes cuisine
  cuisson cuit cuite cuites cuits cuivre cumin curcuma curcumin curcumine curry cyanocobalamin cyanocobalamine cyclamate cyklaminiany cytryniany dans
  dattes de decortiquees demerara denoyautees denoyautes des desactivee desgrasado deshydrate deshydratee deshydratees deshydrates devitalise dextrin
  dextrine dextrose di dinkelweizenmehl dioxide dioxyde diphosphate diphosphates dipotasico disodique disodium disulfite dite dominicaine dont dore douce
  douces doux du dulse dur duro dwutlenek eau echalote echalotes eclats ecorce ecorces edamame edta edulcorant edulcorants edulis effilees egruge elabore
  elabores elementaire emulsifiant emulsifiants en endive endives enrichi enrichie enrobage entier entieres entiers environ epaississant epaississants
  epeautre epice epices epinard epinards equateur equeutes equitable erable ergocalciferol erythritol espagne espinacas essentielle estragon et
  ethylvanilline etuve europe extra extract extraction extracts extrait extraits extrakte extrude faba farbendes farce farina farine farines farineux
  fats fcf fecule fecules fenouil fenugrec fer fermente fermentee fermentes ferreux fette feuille feuilles feve feves fiber fibre fibres figue figues
  fine finement fines fini finis flakes fleur fleurs flocons flour folic folique fondante fonio fort fosfato fosforowy fourrage fraiches frais fraise
  fraises framboise framboises france freekeh fresh froid froment frucht fructose fruhlingszwiebel fruit fruits fruktosesirup fuits gallate garam garlic
  garni gaz gazefiee gazeifiee gazeuse gazeux geel gehackte gelee gelifiant gelifiants gellan gellane gellangom genievre germ germe germees germes
  geroosterde gerstemoutextract gerstenmalzextrakt ghana giallo gingembre ginseng girasol girasole girofle gluconate glucose glukose glukosesirup
  glutamate gluten glyceriques glycosides goji gojis gomme gousse goyave grain graine graines graisses grand grano grape grasses grenade grille grillee
  grillees grilles gros groseille groseilles grosses guar guarana guarkernmehl guarpitmeel guerande guimauve gum hachees haches hafervollkornflocken
  hafervollkornmehl halva hanout haricot haricots harina hartweizengrie haselnusse haselnusskerne haver hazelnut hazelnuts hefeextrakt herb herbes herbs
  hibiscus himbeere huile huiles hydrogen hydrogenated hydrogenee hydrogenees hydrolysees hydroxyanisole hydroxyde hydroxypropylcellulose igname ijzer
  including inde infusion ingredients inklusive inositol integral integrale inuline invert inverted inverti iodate iode iodee iodure iron isoascorbate
  isolat isomalt issu issue issues issus italie ivoire jalapeno jaune jaunes johannisbrotkernmehl judias juice jus kakao kakaobutter kakaomasse
  kakaopulver kaliumphosphate kamut karite karotten katoenzaadolie kiwi knoblauch kofeina koffein koji kokos kokoscreme kokosmilch kokosnootmelk
  kokosroom kolsyrat kombu kombucha konjac koolzaadolie kudzu kurbiskonzentrat kwas la lactate laitue lamelles lattico laurier le lean lecithin lecithine
  lecithines lecithins lecitina leek legume legumes lemon lentille lentilles les levadura levain levure levures lin liquide liquorice litchi
  lithothamnium liveche long low lucuma lupin lupins lutein luteine lycopene maca macadamia mache madagascar magerer magnesium mais maismeel maisstarke
  maisvezel maiz maize malate malates malic malique malt malte malted maltee maltitol maltitols maltodextrin maltodextrine maltodextrins mandarine
  mandeln mandorle manganese mangue manioc marin marinade marinees marjolaine masala mass masse matcha mate matieres meersalz melange melasse melon
  mentha menthe mer metabisulfite methylcellulose meule mexique microbien mijo milchsaure millet mineral minerale mineraux miso mix mixte modena
  modificado modifie modified modifizierte mononatriumglutamat monopotassique monopotassium monosodique monosodium morceaux moringa moulu moulue moulues
  moulus mout moutarde mungo mure mures muscade muscovado must mustard myrtille myrtilles nabina nabo natives natriumcitrate natriumhydrogencarbonat
  natriumsulfit natural naturel naturelle naturels natuurlijk navet navets nectarine nettle nigari nitrite noir noire noires noirs noisette noisettes
  noix non norbixine nori noyau noyaux nucifera nuts oat oats obtenu obtenue obtenus of ogm oignon oignons oil oils oleique oligofructose olijfolie olio
  oliva olive olivenol olives onion onions oplosbare orange oranges ordinaire orge origan origine ou ouganda oxyde palm palme palmfett palmiste palmol
  pamplemousse panais pantothenic pantothenique papaye papier paprika par paris parsley parsnips partiellement partir passierte passiflore passion paste
  pasteque patate patates pate patede patent patente pates pavot pays pea peau pecan pecans peche pectine pectines pektine pelees peper peperoncino
  peperoni pepites pepper perou persil petales petersilie petillante petit petite petits pfeffer pflanzliche ph phosphate phosphoric phosphorique
  picolinate pignons piment pimienta pin pinda pinoli piperita pistache pistaches plain plant plantain plantes plants plein poireau poireaux pois poivre
  poivron poivrons polenta polpa polyphosphate polyphosphates pomme pommes pomodori pomodoro potasico potasio potassium potato potatoes potimarron
  potimarrons potiron potirons poudre pour pourpre pousse pousses pouvoir powder powders precuit precuite precuites premium pression prezzemolo printemps
  production produit produits programme propionate proportions propyl provenant provence provitamine prune pruneau pruneaux psyllium puerros pulp pulpe
  pulpes pulverise pumpkin pur pure puree pures pyridoxine pyrophosphate qualite quinine quinoa racine radis raffine raffiniertes raisin raisins rapadura
  rape rapee rapeseed ras rave raw reconstituee reduced reduite refinado reglisse resine rhubarbe rice riche ricola rijst rijstmeel riso roasted rocou
  rohrzuckersirup rolled romarin rondelles rooibos root roquette rosemary rossi rouge rouges roux royal rucola rutabaga rye safflower safran saison sal
  salade sale salin salsifis salt salz sans sarrasin sauge sauvage sauvages schnittlauch schwarzer sea sechage seche sechee sechees seches secs seed
  seeds seigle seitan sel selenium semi semola semolina semoule sesame seve shea shoyu silice silicium sirop sirops sjalot sockerkulor sodium sodu soja
  sojabohnen sojalecithinen solids soluble son sonnenblumenlecithin sonnenblumenol sorbate sorbato sorbique sorbitol sorbitols sorbitsirup sorgho souffle
  souffles source soy soya soybeans specerijen specialite spezie spice spices spinach spirit spirulina spiruline stabilisant stabilisants starch stark
  starke stevia steviol steviolglykoside sucralose sucre sucres sugar suiker sulfate sulfates sulfite sultane sumac sunflower superieure sur sureau
  surgele surgelee surgelees surgeles syrup table tablette tahin tahini tamari tamponne tangerine tanzanie tapioca tapiokastarke tartrate tartrates
  tartrique tarwe tatige tbhq teff tempeh tendre terre textured texturees thaumatine the thes thiamin thiamine thym thymian tilleul titane tocopherol
  tocopherolhaltige tocopherols tofu tomaat tomate tomaten tomatenfruchtfleisch tomatenmark tomatenpulp tomates tomatoes topinambour topinambours
  torrefie torrefiee torrefiees torrefies tournesol traite traites tranches transforme transparence trempees trempes tricalcique tricalcium
  tricalciumcitrat tricalciumfosfaat tricalciumphosphat trigo triple trisodique turmeric turnip tym type ultra un und une unrefined valeriane vanilla
  vanille vanillearoma vanilleextrakt vanillin vanilline vapeur variete varietes varying vatten vegan vegetable vegetables vegetal vegetale vegetales
  vegetarien vegetaux venezuela verdes vergeoise vert verte vertes verts verveine vierge vin vinagre vinaigre vinaigres vinegar virgen virgin vitamina
  vitaminas vitamine vitaminen vitamines vitamins volkoren volvic wakame walnusskerne wasser water wax wegla weizenmehl weizenvollkornflocken wheat white
  whole wine wit with woda wortel xanthaangom xanthan xanthane yeast yoduro yuzu zanahorias zeezout zeste zestes zinc zonnebloemolie zout zucchini zwarte
  zwiebeln
  herbe residu residus sec hydrogenocarbonate hydrogenocarbonates bicarbonate thermophilus bulgaricus streptococcus lactobacillus bifidobacterium bifidus acidophilus casei lactis delbrueckii subsp
  `.trim().split(/\s+/),
);
