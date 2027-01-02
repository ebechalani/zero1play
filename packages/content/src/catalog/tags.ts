// Tags are what teachers type besides names: "weather", "breakfast", "stripes". The
// library writes them in English. This list says what they are called in French and Arabic.
// A tag that is also a picture, a group or a fact takes its names from there.
import { searchKey, type LocalizedText, type Tag } from '@zero1/core';
import type { ResourceSeed } from '../resources/define.ts';
import { text } from '../text.ts';

const WORDS: Record<string, readonly [fr: string, ar: string]> = {
  // Food
  'healthy food': ['aliments sains', 'طعام صحي'], snack: ['goûter', 'وجبة خفيفة'], orchard: ['verger', 'بستان'], tropical: ['tropical', 'استوائي'],
  peel: ['peau', 'قشرة'], citrus: ['agrumes', 'حمضيات'], juice: ['jus', 'عصير'], berry: ['baie', 'توت'], vine: ['vigne', 'كرمة'], bunch: ['grappe', 'عنقود'],
  melon: ['melon', 'شمام'], picnic: ['pique-nique', 'نزهة'], slice: ['tranche', 'شريحة'], vegetable: ['légume', 'خضار'], root: ['racine', 'جذر'],
  tomato: ['tomate', 'طماطم'], salad: ['salade', 'سلطة'], ketchup: ['ketchup', 'كاتشب'], maize: ['maïs', 'ذرة'], popcorn: ['pop-corn', 'فشار'], field: ['champ', 'حقل'], cabbage: ['chou', 'ملفوف'],
  aubergine: ['aubergine', 'باذنجان'], capsicum: ['poivron', 'فليفلة'], eating: ['manger', 'أكل'], eat: ['manger', 'أكل'], bakery: ['boulangerie', 'مخبز'],
  breakfast: ['petit-déjeuner', 'فطور'], loaf: ['miche de pain', 'رغيف'], 'milk product': ['produit laitier', 'مشتقات الحليب'], chicken: ['poulet', 'دجاج'],
  drink: ['boisson', 'مشروب'], 'drinking bottle': ['gourde', 'مطرة'], bottle: ['bouteille', 'زجاجة'], dessert: ['dessert', 'حلوى'], cone: ['cornet', 'مخروط'], frozen: ['glacé', 'مجمد'], jar: ['pot', 'مرطبان'],
  biscuit: ['biscuit', 'بسكويت'], chocolate: ['chocolat', 'شوكولاتة'], flour: ['farine', 'طحين'], grain: ['céréale', 'حبوب'], baking: ['pâtisserie', 'خبز الحلوى'],
  ginger: ['gingembre', 'زنجبيل'], candy: ['bonbon', 'سكاكر'], sugar: ['sucre', 'سكر'], thyme: ['thym', 'زعتر'], zaatar: ['zaatar', 'زعتر'], parsley: ['persil', 'بقدونس'],
  mezze: ['mezzé', 'مازة'], meat: ['viande', 'لحم'], bulgur: ['boulgour', 'برغل'], pistachio: ['pistache', 'فستق حلبي'], pastry: ['pâtisserie', 'معجنات'],
  rakwe: ['rakwé', 'ركوة'], coffee: ['café', 'قهوة'],

  // Animals
  cattle: ['bétail', 'ماشية'], mammal: ['mammifère', 'ثدييات'], riding: ['équitation', 'ركوب الخيل'], stable: ['écurie', 'إسطبل'], wool: ['laine', 'صوف'], lamb: ['agneau', 'حمل'],
  bird: ['oiseau', 'طائر'], poultry: ['volaille', 'دواجن'], 'baby animal': ['bébé animal', 'صغير الحيوان'], pond: ['mare', 'بركة'], horns: ['cornes', 'قرون'], bunny: ['lapin', 'أرنب'],
  pet: ['animal de compagnie', 'حيوان أليف'], puppy: ['chiot', 'جرو'], kitten: ['chaton', 'قطة صغيرة'], insect: ['insecte', 'حشرة'], hive: ['ruche', 'خلية نحل'], wings: ['ailes', 'أجنحة'],
  caterpillar: ['chenille', 'يرقة'], ladybird: ['coccinelle', 'دعسوقة'], beetle: ['coléoptère', 'خنفساء'], spots: ['taches', 'بقع'], slow: ['lent', 'بطيء'], tadpole: ['têtard', 'شرغوف'],
  amphibian: ['amphibien', 'برمائي'], jump: ['saut', 'قفز'], nocturnal: ['nocturne', 'ليلي'], colourful: ['coloré', 'ملون'], talking: ['parler', 'كلام'], zoo: ['zoo', 'حديقة الحيوانات'],
  safari: ['safari', 'سفاري'], 'big cat': ['félin', 'سنوريات'], mane: ['crinière', 'لبدة'], trunk: ['trompe', 'خرطوم'], big: ['grand', 'كبير'], tall: ['grand', 'طويل'],
  climbing: ['grimper', 'تسلق'], stripes: ['rayures', 'خطوط'], hibernation: ['hibernation', 'سبات شتوي'], reptile: ['reptile', 'زواحف'], hump: ['bosse', 'سنام'], caravan: ['caravane', 'قافلة'],
  clever: ['malin', 'ذكي'], slither: ['ramper', 'زحف'], fins: ['nageoires', 'زعانف'], aquarium: ['aquarium', 'حوض أسماك'], tentacles: ['tentacules', 'أذرع'], claws: ['pinces', 'مخالب'],
  animal: ['animal', 'حيوان'], antlers: ['bois du cerf', 'قرون'], crows: ['corbeaux', 'غربان'], tail: ['queue', 'ذيل'],

  // Nature, weather and seasons
  autumn: ['automne', 'خريف'], spring: ['printemps', 'ربيع'], 'life cycle': ['cycle de vie', 'دورة الحياة'], night: ['nuit', 'ليل'], day: ['jour', 'نهار'], cold: ['froid', 'برد'], hot: ['chaud', 'حار'],
  cave: ['grotte', 'كهف'], river: ['rivière', 'نهر'], ice: ['glace', 'جليد'], snow: ['neige', 'ثلج'], ocean: ['océan', 'محيط'], underwater: ['sous l’eau', 'تحت الماء'], sky: ['ciel', 'سماء'],
  weather: ['météo', 'طقس'], sunny: ['ensoleillé', 'مشمس'], cloudy: ['nuageux', 'غائم'], rainy: ['pluvieux', 'ممطر'], snowy: ['neigeux', 'مثلج'], drops: ['gouttes', 'قطرات'], wind: ['vent', 'ريح'],
  crescent: ['croissant', 'هلال'], shine: ['briller', 'لمعان'], plant: ['plante', 'نبات'], park: ['parc', 'حديقة عامة'], petals: ['pétales', 'بتلات'], fungus: ['champignon', 'فطر'],
  landscape: ['paysage', 'منظر طبيعي'], high: ['haut', 'عالٍ'], lava: ['lave', 'حمم'], planting: ['plantation', 'زراعة'], growing: ['croissance', 'نمو'], seedling: ['jeune pousse', 'شتلة'],
  stone: ['pierre', 'حجر'], sand: ['sable', 'رمل'], 'palm tree': ['palmier', 'نخلة'], hills: ['collines', 'تلال'], waterfall: ['cascade', 'شلال'], oasis: ['oasis', 'واحة'],
  rainforest: ['forêt tropicale', 'غابة استوائية'], coral: ['corail', 'مرجان'], countryside: ['campagne', 'ريف'], polar: ['polaire', 'قطبي'], ferns: ['fougères', 'سرخس'], maple: ['érable', 'قيقب'],
  hay: ['foin', 'تبن'], straw: ['paille', 'قش'], harvest: ['moisson', 'حصاد'], rock: ['rocher', 'صخرة'], coast: ['côte', 'ساحل'], honeycomb: ['nid d’abeilles', 'قرص العسل'],

  // Science and space
  lab: ['labo', 'مختبر'], scientist: ['scientifique', 'علماء'], tool: ['outil', 'أداة'], chemistry: ['chimie', 'كيمياء'], experiment: ['expérience', 'تجربة'], detective: ['détective', 'محقق'],
  explorer: ['explorateur', 'مستكشف'], astronomy: ['astronomie', 'علم الفلك'], 'night sky': ['ciel étoilé', 'سماء الليل'], temperature: ['température', 'حرارة'], measuring: ['mesure', 'قياس'],
  'solar system': ['système solaire', 'النظام الشمسي'], Saturn: ['Saturne', 'زحل'], rings: ['anneaux', 'حلقات'], dinosaur: ['dinosaure', 'ديناصور'], ammonite: ['ammonite', 'أمونيت'],
  prehistoric: ['préhistoire', 'ما قبل التاريخ'], universe: ['univers', 'كون'], spacesuit: ['combinaison spatiale', 'بدلة فضاء'], UFO: ['ovni', 'صحن طائر'], extraterrestrial: ['extraterrestre', 'كائن فضائي'],
  creature: ['créature', 'مخلوق'], orbit: ['orbite', 'مدار'], 'lunar rover': ['rover lunaire', 'مركبة قمرية'], 'moon buggy': ['buggy lunaire', 'عربة قمرية'], ISS: ['ISS', 'محطة الفضاء الدولية'],
  spaceship: ['vaisseau spatial', 'سفينة فضاء'], launch: ['lancement', 'إطلاق'],

  // The body, feelings and care
  human: ['humain', 'إنسان'], body: ['corps', 'جسم'], person: ['personne', 'شخص'], face: ['visage', 'وجه'], head: ['tête', 'رأس'], senses: ['cinq sens', 'حواس'], teeth: ['dents', 'أسنان'], lips: ['lèvres', 'شفاه'],
  fingers: ['doigts', 'أصابع'], toes: ['orteils', 'أصابع القدم'], leg: ['jambe', 'ساق'], walking: ['marcher', 'مشي'], feeling: ['sentiment', 'مشاعر'], emotion: ['émotion', 'عاطفة'], mood: ['humeur', 'مزاج'],
  joy: ['joie', 'فرح'], smile: ['sourire', 'ابتسامة'], glad: ['content', 'مسرور'], sadness: ['tristesse', 'حزن'], cry: ['pleurer', 'بكاء'], tears: ['larmes', 'دموع'], anger: ['colère', 'غضب'],
  cross: ['fâché', 'منزعج'], mad: ['furieux', 'غاضب'], surprise: ['surprise', 'مفاجأة'], astonished: ['étonné', 'مندهش'], wow: ['waouh', 'واو'], fear: ['peur', 'خوف'], afraid: ['apeuré', 'خائف'],
  frightened: ['effrayé', 'مرعوب'], calmness: ['calme', 'هدوء'], relaxed: ['détendu', 'مرتاح'], peaceful: ['paisible', 'مطمئن'], hygiene: ['hygiène', 'نظافة'], clean: ['propre', 'نظيف'],
  'healthy habits': ['bonnes habitudes', 'عادات صحية'], wash: ['se laver', 'غسل'], dry: ['sécher', 'تجفيف'], 'sticking plaster': ['pansement', 'لزقة'], 'band-aid': ['sparadrap', 'ضمادة'],
  'first aid': ['premiers secours', 'إسعافات أولية'], health: ['santé', 'صحة'], wound: ['blessure', 'جرح'], sleep: ['dormir', 'نوم'], love: ['amour', 'حب'], friend: ['ami', 'صديق'],

  // Travel and the street
  vehicle: ['véhicule', 'مركبة'], transport: ['transport', 'مواصلات'], travel: ['voyage', 'سفر'], road: ['route', 'طريق'], drive: ['conduire', 'قيادة'], automobile: ['automobile', 'سيارة'], 'school bus': ['bus scolaire', 'باص المدرسة'],
  passengers: ['passagers', 'ركاب'], bike: ['vélo', 'دراجة'], cycling: ['cyclisme', 'ركوب الدراجة'], railway: ['chemin de fer', 'سكة حديد'], rails: ['rails', 'سكة'], station: ['gare', 'محطة'],
  plane: ['avion', 'طائرة'], aeroplane: ['aéroplane', 'طائرة'], airport: ['aéroport', 'مطار'], flying: ['voler', 'طيران'], ship: ['navire', 'سفينة'], sailing: ['navigation', 'إبحار'],
  diving: ['plongée', 'غوص'], rotor: ['rotor', 'مروحة'], rescue: ['sauvetage', 'إنقاذ'], lorry: ['poids lourd', 'شاحنة'], 'dump truck': ['camion-benne', 'شاحنة قلابة'], load: ['chargement', 'حمولة'], emergency: ['urgence', 'طوارئ'],
  hospital: ['hôpital', 'مستشفى'], doctor: ['médecin', 'طبيب'], siren: ['sirène', 'صفارة إنذار'], 'fire engine': ['camion de pompiers', 'سيارة إطفاء'], firefighter: ['pompier', 'إطفائي'],
  ladder: ['échelle', 'سلم'], farmer: ['fermier', 'مزارع'], 'road safety': ['sécurité routière', 'السلامة المرورية'], crossing: ['traverser', 'عبور'], 'traffic sign': ['panneau routier', 'إشارة مرور'],
  directions: ['directions', 'اتجاهات'], north: ['nord', 'شمال'], needle: ['aiguille', 'إبرة'], treasure: ['trésor', 'كنز'], camping: ['camping', 'تخييم'], adventure: ['aventure', 'مغامرة'],
  border: ['frontière', 'حدود'], document: ['document', 'وثيقة'], luggage: ['bagages', 'أمتعة'], holiday: ['vacances', 'عطلة'], pack: ['préparer sa valise', 'توضيب الحقيبة'],
  street: ['rue', 'شارع'], shops: ['magasins', 'متاجر'], town: ['ville', 'مدينة'], 'hot-air balloon': ['montgolfière', 'منطاد'],

  // School, play and music
  reading: ['lecture', 'قراءة'], story: ['conte', 'قصة'], library: ['bibliothèque', 'مكتبة'], writing: ['écriture', 'كتابة'], drawing: ['dessin', 'رسم'], stationery: ['fournitures scolaires', 'قرطاسية'],
  'school bag': ['sac d’école', 'حقيبة مدرسية'], schoolbag: ['cartable', 'حقيبة مدرسية'], bag: ['sac', 'حقيبة'], cutting: ['découpage', 'قص'], craft: ['bricolage', 'أشغال يدوية'], paper: ['papier', 'ورق'],
  length: ['longueur', 'طول'], 'wax crayons': ['crayons de cire', 'أقلام شمع'], colouring: ['coloriage', 'تلوين'], 'desk bell': ['sonnette', 'جرس المكتب'], ring: ['sonner', 'رنين'],
  reception: ['accueil', 'مكتب الاستقبال'], blackboard: ['tableau noir', 'لوح'], toy: ['jouet', 'لعبة'], play: ['jouer', 'لعب'], 'beach ball': ['ballon de plage', 'كرة الشاطئ'],
  'soft toy': ['peluche', 'دمية محشوة'], cuddly: ['doudou', 'ناعم'], sport: ['sport', 'رياضة'], football: ['football', 'كرة القدم'],
  'board games': ['jeux de société', 'ألعاب الطاولة'], chess: ['échecs', 'شطرنج'], lawn: ['pelouse', 'عشب'], instrument: ['instrument', 'آلة موسيقية'], percussion: ['percussion', 'آلات إيقاعية'], rhythm: ['rythme', 'إيقاع'],
  strings: ['cordes', 'أوتار'], brass: ['cuivres', 'آلات نحاسية'], 'wind instrument': ['instrument à vent', 'آلة نفخ'], sound: ['son', 'صوت'], song: ['chanson', 'أغنية'], lute: ['luth', 'عود'],

  // Home and clothes
  building: ['bâtiment', 'مبنى'], family: ['famille', 'عائلة'], address: ['adresse', 'عنوان'], furniture: ['meuble', 'أثاث'], sit: ['s’asseoir', 'جلوس'], seat: ['siège', 'مقعد'], light: ['lumière', 'ضوء'],
  electricity: ['électricité', 'كهرباء'], 'alarm clock': ['réveil', 'منبه'], time: ['heure', 'وقت'], hours: ['heures', 'ساعات'], minutes: ['minutes', 'دقائق'], 'telling the time': ['lire l’heure', 'قراءة الساعة'],
  mug: ['mug', 'كوب'], tableware: ['vaisselle', 'أوانٍ'], cutlery: ['couverts', 'أدوات المائدة'], lock: ['serrure', 'قفل'], door: ['porte', 'باب'], open: ['ouvrir', 'فتح'], indoors: ['à l’intérieur', 'في الداخل'],
  'getting dressed': ['s’habiller', 'ارتداء الملابس'], wear: ['porter', 'لبس'], 'sun hat': ['chapeau de soleil', 'قبعة الشمس'], 'straw hat': ['chapeau de paille', 'قبعة قش'], 'T-shirt': ['tee-shirt', 'تيشيرت'],
  top: ['haut', 'بلوزة'], trainer: ['basket', 'حذاء رياضي'], sneaker: ['chaussure de sport', 'حذاء رياضي'], laces: ['lacets', 'رباط الحذاء'], pair: ['paire', 'زوج'], sock: ['chaussette', 'جورب'],
  fireplace: ['cheminée', 'موقد'], bucket: ['seau', 'دلو'], money: ['argent', 'نقود'], pay: ['payer', 'دفع'], shop: ['magasin', 'دكان'], buy: ['acheter', 'شراء'], glass: ['verre', 'زجاج'],

  // Technology and safety
  digital: ['numérique', 'رقمي'], robotics: ['robotique', 'روبوتات'], device: ['appareil', 'جهاز'], desktop: ['ordinateur de bureau', 'حاسوب مكتبي'], PC: ['PC', 'حاسوب'], screen: ['écran', 'شاشة'], monitor: ['moniteur', 'شاشة'],
  notebook: ['ordinateur portable', 'حاسوب محمول'], 'touch screen': ['écran tactile', 'شاشة لمس'], iPad: ['iPad', 'آيباد'], click: ['cliquer', 'نقر'], pointer: ['pointeur', 'مؤشر'], hardware: ['matériel', 'أجهزة'],
  'input device': ['périphérique d’entrée', 'جهاز إدخال'], 'output device': ['périphérique de sortie', 'جهاز إخراج'], typing: ['taper au clavier', 'كتابة على لوحة المفاتيح'], printing: ['impression', 'طباعة'],
  headset: ['casque audio', 'سماعة رأس'], listen: ['écouter', 'استماع'], photo: ['photo', 'صورة فوتوغرافية'], picture: ['image', 'صورة'], photography: ['photographie', 'تصوير'], telephone: ['téléphone', 'هاتف'],
  mobile: ['mobile', 'هاتف محمول'], smartphone: ['smartphone', 'هاتف ذكي'], call: ['appeler', 'اتصال'], loudspeaker: ['haut-parleur', 'مكبر صوت'], 'flash drive': ['clé USB', 'ذاكرة فلاش'],
  'memory stick': ['clé de stockage', 'ذاكرة محمولة'], storage: ['stockage', 'تخزين'], 'save files': ['enregistrer des fichiers', 'حفظ الملفات'], engineering: ['ingénierie', 'هندسة'], machine: ['machine', 'آلة'],
  machines: ['machines', 'آلات'], coding: ['programmation', 'برمجة'], cog: ['pignon', 'ترس'], cogwheel: ['roue dentée', 'عجلة مسننة'], 'machine part': ['pièce de machine', 'جزء من آلة'],
  mechanics: ['mécanique', 'ميكانيكا'], energy: ['énergie', 'طاقة'], power: ['courant', 'تيار'], engine: ['moteur', 'محرك'], tyre: ['pneu', 'إطار'], rolling: ['rouler', 'تدحرج'], distance: ['distance', 'مسافة'],
  electronics: ['électronique', 'إلكترونيات'], idea: ['idée', 'فكرة'], gripper: ['pince', 'قابض'], signal: ['signal', 'إشارة'], radio: ['radio', 'راديو'], aerial: ['antenne', 'هوائي'], dish: ['parabole', 'صحن'],
  on: ['allumer', 'تشغيل'], off: ['éteindre', 'إطفاء'], button: ['bouton', 'زر'], 'light switch': ['interrupteur', 'مفتاح الكهرباء'], magnetism: ['magnétisme', 'مغناطيسية'], metal: ['métal', 'معدن'],
  attract: ['attirer', 'جذب'], repair: ['réparer', 'تصليح'], screw: ['vis', 'برغي'], workshop: ['atelier', 'ورشة'], propeller: ['hélice', 'مروحة'], 'remote control': ['télécommande', 'جهاز تحكم'],
  television: ['télévision', 'تلفاز'], internet: ['internet', 'إنترنت'], security: ['sécurité', 'أمان'], protection: ['protection', 'حماية'], antivirus: ['antivirus', 'مكافح الفيروسات'],
  locked: ['fermé à clé', 'مقفل'], secret: ['secret', 'سر'], login: ['connexion', 'تسجيل الدخول'], code: ['code', 'رمز'], mail: ['courrier', 'بريد'], email: ['e-mail', 'بريد إلكتروني'],
  message: ['message', 'رسالة'], post: ['poste', 'بريد'], wireless: ['sans fil', 'لاسلكي'], network: ['réseau', 'شبكة'], connection: ['connexion', 'اتصال'], danger: ['danger', 'خطر'],
  attention: ['attention', 'انتباه'], careful: ['prudence', 'حذر'], alert: ['alerte', 'تنبيه'], identity: ['identité', 'هوية'], name: ['nom', 'اسم'], 'personal information': ['informations personnelles', 'معلومات شخصية'],

  // Colours, shapes, numbers and letters
  colours: ['couleurs', 'ألوان'], art: ['art', 'فن'], color: ['couleur', 'لون'], painting: ['peinture', 'رسم بالألوان'], paint: ['peinture', 'دهان'], brush: ['pinceau', 'فرشاة'], brushes: ['pinceaux', 'فراشي'], artist: ['artiste', 'فنان'],
  'mixing colours': ['mélange de couleurs', 'مزج الألوان'], 'primary colour': ['couleur primaire', 'لون أساسي'], 'mixed colour': ['couleur secondaire', 'لون ممزوج'], violet: ['violet', 'بنفسجي'],
  shape: ['forme', 'شكل'], geometry: ['géométrie', 'هندسة'], round: ['rond', 'مستدير'], corners: ['coins', 'زوايا'], 'five points': ['cinq branches', 'خمسة رؤوس'], rhombus: ['losange', 'معين'],
  ellipse: ['ellipse', 'إهليلج'], 'egg shape': ['forme d’œuf', 'شكل بيضة'], number: ['nombre', 'عدد'], counting: ['compter', 'عد'], mathematics: ['mathématiques', 'رياضيات'], maths: ['maths', 'رياضيات'],
  even: ['pair', 'زوجي'], odd: ['impair', 'فردي'], digit: ['chiffre', 'رقم'], letter: ['lettre', 'حرف'], alphabet: ['alphabet', 'أبجدية'], Latin: ['latin', 'لاتيني'], English: ['anglais', 'إنكليزي'],
  French: ['français', 'فرنسي'], Arabic: ['arabe', 'عربي'], vowel: ['voyelle', 'حرف صوتي'], consonant: ['consonne', 'حرف ساكن'], 'moon letter': ['lettre lunaire', 'حرف قمري'], 'sun letter': ['lettre solaire', 'حرف شمسي'],

  // Places
  geography: ['géographie', 'جغرافيا'], world: ['monde', 'عالم'], country: ['pays', 'بلد'], countries: ['pays', 'بلدان'], flag: ['drapeau', 'علم'], 'famous place': ['lieu célèbre', 'مَعلم مشهور'], monument: ['monument', 'مَعلم'],
  tower: ['tour', 'برج'], history: ['histoire', 'تاريخ'], museum: ['musée', 'متحف'], village: ['village', 'قرية'], king: ['roi', 'ملك'], queen: ['reine', 'ملكة'], knight: ['chevalier', 'فارس'],
  'fairy tale': ['conte de fées', 'حكاية خرافية'], Africa: ['Afrique', 'أفريقيا'], Asia: ['Asie', 'آسيا'], Europe: ['Europe', 'أوروبا'], Antarctica: ['Antarctique', 'أنتاركتيكا'],
  'North America': ['Amérique du Nord', 'أميركا الشمالية'], 'South America': ['Amérique du Sud', 'أميركا الجنوبية'], 'Middle East': ['Moyen-Orient', 'الشرق الأوسط'], 'Arab countries': ['pays arabes', 'بلدان عربية'],
  Beirut: ['Beyrouth', 'بيروت'], Paris: ['Paris', 'باريس'], London: ['Londres', 'لندن'], Britain: ['Grande-Bretagne', 'بريطانيا'], England: ['Angleterre', 'إنكلترا'], USA: ['États-Unis', 'الولايات المتحدة'],
  Washington: ['Washington', 'واشنطن'], Ottawa: ['Ottawa', 'أوتاوا'], Rome: ['Rome', 'روما'], Berlin: ['Berlin', 'برلين'], Madrid: ['Madrid', 'مدريد'], Tokyo: ['Tokyo', 'طوكيو'],
  Brasilia: ['Brasilia', 'برازيليا'], Cairo: ['Le Caire', 'القاهرة'], 'Abu Dhabi': ['Abou Dhabi', 'أبو ظبي'], Dubai: ['Dubaï', 'دبي'], Amman: ['Amman', 'عمّان'], Bern: ['Berne', 'برن'],
  background: ['arrière-plan', 'خلفية'], scene: ['décor', 'مشهد'], mascot: ['mascotte', 'شخصية'], companion: ['compagnon', 'رفيق'], imagination: ['imagination', 'خيال'], job: ['métier', 'مهنة'],

  // Festivities and Lebanon
  birthday: ['anniversaire', 'عيد ميلاد'], 'birthday cake': ['gâteau d’anniversaire', 'كعكة عيد ميلاد'], party: ['fête', 'حفلة'], celebration: ['célébration', 'احتفال'], December: ['décembre', 'كانون الأول'], Christmas: ['Noël', 'عيد الميلاد'], Easter: ['Pâques', 'عيد الفصح'], Eid: ['Aïd', 'عيد الفطر وعيد الأضحى'], 'egg hunt': ['chasse aux œufs', 'البحث عن البيض'], foil: ['papier brillant', 'ورق لامع'], dates: ['dattes', 'تمر'], walnuts: ['noix', 'جوز'], pistachios: ['pistaches', 'فستق حلبي'], twigs: ['brindilles', 'أغصان صغيرة'], pattern: ['motif', 'نقش'], 'cherry tree': ['cerisier', 'شجرة كرز'], 'fir tree': ['sapin', 'تنوب'],
  decoration: ['décoration', 'زينة'], present: ['cadeau', 'هدية'], presents: ['cadeaux', 'هدايا'], ribbon: ['ruban', 'شريط'], 'carrot nose': ['nez en carotte', 'أنف من جزر'],
  'Santa Claus': ['père Noël', 'بابا نويل'], 'Father Christmas': ['père Noël', 'بابا نويل'], bauble: ['boule de Noël', 'كرة زينة'], 'Christmas ball': ['boule de Noël', 'كرة الميلاد'], flame: ['flamme', 'لهب'],
  fire: ['feu', 'نار'], sledge: ['luge', 'زلاجة'], sled: ['traîneau', 'زلاجة'], mill: ['moulin', 'طاحونة'], weaving: ['tressage', 'نسج'], Lebanese: ['libanais', 'لبناني'], Raouche: ['Raouché', 'الروشة'],
  Baalbek: ['Baalbek', 'بعلبك'], Roman: ['romain', 'روماني'], columns: ['colonnes', 'أعمدة'], ruins: ['ruines', 'آثار'], guests: ['invités', 'ضيوف'], fez: ['fez', 'طربوش'], tradition: ['tradition', 'تقاليد'],
  Phoenicians: ['Phéniciens', 'فينيقيون'], 'city of Tyre': ['ville de Tyr', 'مدينة صور'], Byblos: ['Byblos', 'جبيل'], 'traditional house': ['maison traditionnelle', 'بيت تراثي'], arches: ['arcades', 'قناطر'], 'red roof': ['toit rouge', 'سقف قرميد'],
};

interface Named {
  name: LocalizedText;
  plural?: LocalizedText;
}

/** The tags of these pictures with their names. Digits need none. Throws when a name is missing. */
export function tagsOf(resources: readonly ResourceSeed[], known: readonly Named[]): Tag[] {
  const names = new Map<string, LocalizedText>();
  for (const { name, plural } of [...resources, ...known]) {
    for (const one of [name, plural]) if (one?.en && !names.has(searchKey(one.en))) names.set(searchKey(one.en), one);
  }
  const tags = new Map<string, Tag>();
  for (const tag of new Set(resources.flatMap((resource) => resource.tags))) {
    if (/^\d+$/.test(tag)) continue;
    const id = searchKey(tag).replaceAll(' ', '-');
    const name = WORDS[tag] ? text(tag, ...WORDS[tag]) : names.get(searchKey(tag));
    if (!name) throw new Error(`The tag "${tag}" needs its French and Arabic names in catalog/tags.ts.`);
    tags.set(id, { id, name });
  }
  return [...tags.values()].sort((a, b) => a.id.localeCompare(b.id));
}
