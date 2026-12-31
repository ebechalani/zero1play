import type { Lang } from '../lang.ts';
import type { EngineId } from '../schema/index.ts';
import { dictionary, wordMap, wordSet, type WordSet } from './words.ts';

/*
 * The words that `parseTeacherRequest` knows, in English, French and Arabic.
 * Accents, vowel marks, capitals and Arabic prefixes do not matter. Two words
 * that belong together are joined by an underscore.
 */

export const LANGUAGES = dictionary<Lang>({
  en: 'english anglais anglaise anglaises إنجليزية إنجليزي إنكليزية إنكليزي',
  fr: 'french français française françaises francais فرنسية فرنسي',
  ar: 'arabic arabe arabes عربية عربي',
});

export const LEVELS = dictionary<'1' | '2' | '3'>({
  1: 'easy simple easier facile faciles simples سهل سهلة بسيط بسيطة',
  2: 'medium intermediate moyen moyens moyenne moyennes intermédiaire intermédiaires متوسط متوسطة',
  3: 'hard harder difficult challenging difficile difficiles صعب صعبة',
});

/** Only for games that are made from pictures. Nobody can ask for chess with fruits. */
export const ENGINE_WORDS = dictionary<EngineId>({
  counting:
    'count counting number numbers how_many addition additions subtraction compter compte comptent comptage dénombrer dénombrement nombre nombres chiffre chiffres combien additionner soustraction soustractions soustraire calcul calculer عد أعداد رقم أرقام كم حساب جمع',
  memory: 'memory memorise memorize pair pairs mémoire mémory mémoriser mémorisent paire paires ذاكرة تذكر أزواج',
  sorting:
    'sort sorting classify classifying classification grouping categories trier trie trient tri triage classer classent classement ranger rangent catégories تصنيف صنف يصنف يصنفون فرز ترتيب',
  pattern: 'pattern patterns sequencing comes_next suite suites suite_logique suites_logiques motif motifs algorithme algorithmes rythme نمط أنماط تسلسل متتالية متتاليات تتابع',
  'match-words':
    'word words read reading write writing spell spelling vocabulary mot mots lire lisent lecture écrire écrivent écriture orthographe vocabulaire كلمة كلمات قراءة يقرأ كتابة يكتب إملاء تهجئة مفردات',
  'listen-select':
    'listen listening hear hearing sound sounds pronounce pronunciation écouter écoute écoutent entendre entendent sons bruit bruits prononcer prononciation استمع استماع سماع صوت أصوات نطق لفظ',
  'robot-grid': 'robot robots code coding programming coder codage programmer programmation روبوت روبوتات برمجة',
  'drag-drop':
    'drag match matching shadow shadows associate glisser glisse glissent associer associent relier relient apparier ombre ombres سحب مطابقة طابق توصيل وصل ظل ظلال',
  jigsaw: 'puzzle puzzles jigsaw jigsaws casse_tête أحجية أحاجي بازل',
  differences: 'difference differences différence différences فرق فروق اختلاف اختلافات',
  maze: 'maze mazes labyrinth labyrinths labyrinthe labyrinthes متاهة متاهات',
  trace: 'trace tracing handwriting tracer tracé tracés tracent graphisme تتبع',
  typing: 'typing keyboarding taper tapent dactylographie لوحة_المفاتيح',
  pointer: 'click clicks clicking clic clics cliquer cliquent نقر',
  crane: 'crane cranes grue grues رافعة رافعات',
  treasure: 'treasure treasures trésor trésors كنز كنوز',
  where: 'preposition prepositions préposition prépositions حروف_الجر',
  codes: 'braille morse برايل بريل مورس',
  sums: 'sum sums somme sommes مجموع مجاميع',
  quiz: 'quiz quizzes مسابقة مسابقات',
  discover: 'discover discovering explore exploring dictionary découvrir découvrent découverte explorer explorent imagier dictionnaire اكتشاف يكتشف يكتشفون استكشاف قاموس',
});

/** These name a game, but also something to see. They describe the pictures when nothing else does. */
export const ALSO_TOPICS = wordSet(
  'number numbers nombre nombres chiffre chiffres أعداد رقم أرقام robot robots روبوت روبوتات crane cranes grue grues رافعة رافعات treasure treasures trésor trésors كنز كنوز',
);

export const THEME_WORDS = {
  farm: 'farm barn ferme مزرعة',
  jungle: 'jungle safari savanna savannah savane أدغال سفاري سافانا',
  forest: 'forest woods forêt غابة',
  ocean: 'ocean sea underwater océan mer marin marins بحر محيط',
  beach: 'beach plage شاطئ',
  space: 'space planet planets galaxy rocket espace planète planètes galaxie fusée فضاء كوكب كواكب مجرة صاروخ',
  city: 'city town ville مدينة',
  garden: 'garden jardin حديقة بستان',
  home: 'home house maison بيت منزل',
  kitchen: 'kitchen cuisine مطبخ',
  school: 'school classroom école مدرسة',
  winter: 'winter snow hiver neige شتاء ثلج',
  spring: 'spring printemps ربيع',
  summer: 'summer été صيف',
  autumn: 'autumn fall automne خريف',
  desert: 'desert désert صحراء',
  mountain: 'mountain mountains montagne montagnes جبل جبال',
  castle: 'castle castles knights château châteaux chevalier chevaliers قلعة قصر',
  circus: 'circus cirque سيرك',
  dinosaurs: 'dinosaur dinosaurs dinosaure dinosaures ديناصور ديناصورات',
  pirates: 'pirate pirates قرصان قراصنة',
  party: 'party birthday fête anniversaire حفلة عيد',
  robots: 'robot robots روبوت روبوتات',
};
export type ThemeHint = keyof typeof THEME_WORDS;
export const THEMES = dictionary<ThemeHint>(THEME_WORDS);
/** Next to one of these, a setting is about the look and not about the pictures: "with a space theme". */
export const LOOK_WORDS = wordSet('theme themed background setting scenery style look thème décor ambiance fond خلفية ديكور أجواء');

export const SINGLE_ACTIVITY = wordSet('activity game exercise worksheet quiz task activité jeu exercice fiche atelier نشاط نشاطا لعبة تمرين تمرينا');
export const TWO_ACTIVITIES = wordSet('نشاطين نشاطان لعبتين لعبتان تمرينين تمرينان');
export const MANY_ACTIVITIES = wordSet('activities games exercises worksheets quizzes tasks activités jeux exercices fiches ateliers أنشطة نشاطات ألعاب تمارين');

export const PEOPLE = wordSet(`
  child children kid kids pupil pupils student students learner learners toddler toddlers boy boys girl girls class
  enfant enfants élève élèves garçon garçons fille filles classe
  طفل أطفال ولد أولاد بنات تلميذ تلاميذ تلامذة طالب طلاب متعلم متعلمين صف`);
/** Before one of `PEOPLE` these describe the children: "petits élèves". Elsewhere they may describe the pictures. */
export const PEOPLE_ADJECTIVES = wordSet('young younger older little small big petit petits petite petites jeune jeunes grand grands');

/** A number before one of these is not a number of activities. */
export const NOT_COUNTED = wordSet('for with about pour avec sur minute minutes min دقيقة دقائق');

export const YEARS = wordSet('year years yr yrs yo an ans سنة سنوات سنين عام أعوام عاما');
export const AGES = wordSet('age aged ages âge âges âgé âgés âgée âgées عمر أعمار عمره عمرها عمرهم أعمارهم عمرية سن');
export const AGE_FILLERS = wordSet('of is are group range between from about de d des entre environ من بين حوالي');
export const JOINERS = wordSet('to and or until till through à et ou jusqu jusque إلى حتى و أو لغاية');
export const UP_TO = wordSet('until till حتى لغاية');
export const TO = wordSet('to à إلى');
export const BEFORE_TO = wordSet('up jusqu jusque');

export const KINDERGARTEN = wordSet('kg kindergarten preschool nursery maternelle maternelles garderie روضة حضانة');
export const GRADES = wordSet('grade eb صف');
/** French classes as they are written, with the ages of their children. */
export const FRENCH_CLASSES: Readonly<Record<string, [number, number]>> = {
  petite_section: [3, 4],
  petites_sections: [3, 4],
  moyenne_section: [4, 5],
  moyennes_sections: [4, 5],
  grande_section: [5, 6],
  grandes_sections: [5, 6],
  cp: [6, 7],
  ce1: [7, 8],
  ce2: [8, 9],
  cm1: [9, 10],
  cm2: [10, 11],
};

const numbers = (lists: Record<number, string>) => wordMap(() => Object.entries(lists).map(([value, list]) => [Number(value), list] as const));

export const NUMBERS = numbers({
  0: 'zero صفر',
  1: 'one un une واحد واحدة أحد إحدى',
  2: 'two deux اثنان اثنين اثنتان اثنتين اثنا اثني',
  3: 'three trois ثلاث ثلاثة',
  4: 'four quatre أربع أربعة',
  5: 'five cinq خمس خمسة',
  6: 'six ست ستة',
  7: 'seven sept سبع سبعة',
  8: 'eight huit ثمان ثماني ثمانية',
  9: 'nine neuf تسع تسعة',
  10: 'ten dix عشر عشرة',
  11: 'eleven onze',
  12: 'twelve douze',
  13: 'thirteen treize',
  14: 'fourteen quatorze',
  15: 'fifteen quinze',
  16: 'sixteen seize',
  17: 'seventeen',
  18: 'eighteen',
  19: 'nineteen',
  20: 'twenty vingt vingts عشرون عشرين',
  30: 'thirty trente ثلاثون ثلاثين',
  40: 'forty quarante أربعون أربعين',
  50: 'fifty cinquante خمسون خمسين',
  60: 'sixty soixante ستون ستين',
  70: 'seventy سبعون سبعين',
  80: 'eighty ثمانون ثمانين',
  90: 'ninety تسعون تسعين',
  100: 'hundred cent مئة مائة',
});
/** Used for classes and Arabic ages: "third grade", "الصف الثالث", "في سن الخامسة". */
export const ORDINALS = numbers({
  1: 'first أول أولى',
  2: 'second ثاني ثانية',
  3: 'third ثالث ثالثة',
  4: 'fourth رابع رابعة',
  5: 'fifth خامس خامسة',
  6: 'sixth سادس سادسة',
  7: 'سابع سابعة',
  8: 'ثامن ثامنة',
  9: 'تاسع تاسعة',
  10: 'عاشر عاشرة',
});

/** Words that carry no topic. Also used to tell English from French. */
export const FILLERS: Record<Lang, WordSet> = {
  en: wordSet(`
    a an the and or but of for to in on at by with from up into about around between through than then also only very so if as is are be am was were
    it its this that these those there here which who what when where how why some any all each every both other another more most many much few several
    my our your their his her i me we us you he she they them one ones s t ll d re ve
    please can could would should will shall may might must do does did let lets want wants wanted need needs like love help helps give show
    make makes making create creates creating build builds generate design prepare produce set use uses using used based include including contain containing
    have has had not no without during while because etc live lives
    learn learns learning teach teaches teaching practise practising practice practicing discover explore know recognise recognize identify understand improve review revise play playing
    activity activities game games exercise exercises worksheet worksheets quiz quizzes task tasks lesson lessons unit sequence series
    year years old olds age aged ages level levels group suitable fun funny nice beautiful cute interactive educational new different various
    picture pictures image images photo photos object objects thing things item items name names language topic subject skill skills
    theme themed background setting style today tomorrow week minute minutes min`),
  fr: wordSet(`
    un une des de du d le la les l et ou à au aux en dans sur sous par pour avec sans chez ce cet cette ces c est sont être mon ma mes notre nos votre vos leur leurs son sa ses
    a ai as ont avons avez avoir vit vivent habite habitent
    qui que qu quoi dont où je j tu il elle on nous vous ils elles me m te se s y ne n pas plus moins très bien tout tous toute toutes chaque comme si aussi entre autour environ jusqu jusque
    svp plaît merci bonjour veux voudrais voudrait souhaite souhaiterais aimerais besoin faut peux pouvez peut doit doivent afin destiné destinés destinée destinées
    trouver trouve trouvent chercher cherche cherchent compléter complète complètent continuer continuent parmi petit petite petits petites
    crée créer créez création fais faire faites fabrique fabriquer prépare préparer préparez génère générer générez conçois concevoir construis construire donne donner donnez propose proposer proposez invente
    apprendre apprends apprennent apprenne apprentissage enseigner découvrir explorer réviser révision connaître reconnaître comprendre pratiquer travailler aider aide jouer utiliser utilisant utilise
    activité activités jeu jeux exercice exercices fiche fiches atelier ateliers leçon leçons cours séquence série
    an ans année années âge âges âgé âgés âgée âgées niveau niveaux ludique ludiques amusant amusants amusante amusantes interactif interactifs interactive interactives éducatif éducatifs éducative éducatives
    beau belle nouveau nouveaux nouvelle nouvelles différent différents différentes plusieurs quelques
    image images photo photos objet objets chose choses nom noms langue thème thèmes sujet décor fond minute minutes`),
  ar: wordSet(`
    من إلى في على عن مع أو و ثم حول حتى بين عبر خلال كي لكي أن التي الذي هذا هذه ذلك كل لكل بعض أي ما هو هي هم أنا نحن أنت لي لنا لهم عدد عدة لغاية بها فيها
    أريد نريد أحتاج نحتاج أرجو رجاء فضلك لطفا يمكنك باستخدام استخدام مستخدما بواسطة تستخدم يستخدم تحتوي تتضمن يعيش تعيش
    اصنع أنشئ أنشىء إنشاء اعمل عمل صمم تصميم حضر تحضير جهز تجهيز أعط أعطني اقترح ضع كون ابتكر
    تعلم تعليم يتعلم يتعلمون يتعلموا يتعلمها نتعلم أعلم معرفة يعرف يعرفوا اكتشاف تعرف مراجعة تدريب تدرب ممارسة مساعدة لعب يلعب
    نشاط نشاطا نشاطين نشاطان أنشطة نشاطات لعبة لعبتين لعبتان ألعاب تمرين تمرينا تمرينين تمرينان تمارين درس دروس مجموعة سلسلة
    عمر أعمار عمره عمرها عمرهم أعمارهم عمرية فئة سن سنة سنوات سنين عام أعوام عاما مستوى صغار كبار
    ممتع ممتعة جميل جميلة جديد جديدة مختلف مختلفة متنوع متنوعة تفاعلي تفاعلية تعليمي تعليمية مناسب مناسبة
    موضوع مواضيع صورة صور لغة شيء أشياء اسم أسماء مهارة مهارات خلفية دقيقة دقائق`),
};
