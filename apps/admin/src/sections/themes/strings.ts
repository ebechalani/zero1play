import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('admin.themes', {
  // Colours
  light: { en: 'light', fr: 'clair', ar: 'فاتح' },
  full: { en: 'full', fr: 'vif', ar: 'زاهٍ' },
  deep: { en: 'deep', fr: 'soutenu', ar: 'غامق' },
  dark: { en: 'dark', fr: 'foncé', ar: 'داكن' },
  tone: { en: '{color}, {tone}', fr: '{color}, {tone}', ar: '{color}، {tone}' },
  tones: { en: 'How light?', fr: 'Quelle nuance ?', ar: 'أي درجة؟' },
  easyToRead: { en: 'Easy to read', fr: 'Facile à lire', ar: 'سهل القراءة' },
  hardToRead: { en: 'Words are hard to read on this colour.', fr: 'Les mots sont difficiles à lire sur cette couleur.', ar: 'تصعب قراءة الكلمات على هذا اللون.' },
  takeEasier: { en: 'Take this one instead', fr: 'Prendre plutôt celle-ci', ar: 'استخدام هذا بدلًا منه' },
  ownColor: { en: 'This is not a colour of Zero1.', fr: 'Ce n’est pas une couleur de Zero1.', ar: 'هذا ليس من ألوان زيرو ون.' },
  takeClosest: { en: 'Take the closest one', fr: 'Prendre la plus proche', ar: 'استخدام الأقرب إليه' },
  primary: { en: 'Main colour', fr: 'Couleur principale', ar: 'اللون الأساسي' },
  secondary: { en: 'Second colour', fr: 'Deuxième couleur', ar: 'اللون الثاني' },
  accent: { en: 'Accent', fr: 'Accent', ar: 'لون الإبراز' },
  goodTogether: { en: 'Colours that go well together', fr: 'Des couleurs qui vont bien ensemble', ar: 'ألوان متناسقة' },
  colorsOf: { en: 'Colours of “{name}”', fr: 'Couleurs de « {name} »', ar: 'ألوان "{name}"' },

  // Music
  music: { en: 'Music', fr: 'Musique', ar: 'الموسيقى' },
  noMusic: { en: 'No music', fr: 'Pas de musique', ar: 'من دون موسيقى' },
  zeroMelody: { en: 'The Zero1 melody', fr: 'La mélodie de Zero1', ar: 'لحن زيرو ون' },
  calmMelody: { en: 'A calm melody', fr: 'Une mélodie calme', ar: 'لحن هادئ' },
  listen: { en: 'Listen', fr: 'Écouter', ar: 'استماع' },
  stop: { en: 'Stop the music', fr: 'Arrêter la musique', ar: 'إيقاف الموسيقى' },

  // The list
  text: {
    en: 'Looks that a teacher can put on any game: place, character, pictures, pattern and music at once.',
    fr: 'Des ambiances à appliquer à n’importe quel jeu : décor, personnage, images, motif et musique en une seule fois.',
    ar: 'مظاهر يضفيها المعلم على أي لعبة: المكان والشخصية والصور والنقش والموسيقى دفعة واحدة.',
  },
  add: { en: 'New theme', fr: 'Nouveau thème', ar: 'سمة جديدة' },
  empty: { en: 'No themes yet', fr: 'Pas encore de thème', ar: 'لا سمات بعد' },
  emptyText: { en: 'Begin with a place where games can happen.', fr: 'Commencez par un lieu où les jeux se déroulent.', ar: 'ابدأ بمكان تجري فيه الألعاب.' },
  off: { en: 'Not offered', fr: 'Pas proposé', ar: 'غير معروضة' },
  unused: { en: 'Not on any game yet', fr: 'Aucun jeu pour l’instant', ar: 'غير مطبقة على أي لعبة بعد' },

  // One theme
  preview: { en: 'A real game in this theme', fr: 'Un vrai jeu dans ce thème', ar: 'لعبة حقيقية بهذه السمة' },
  previewText: { en: 'Play it. Nothing here is counted or saved.', fr: 'Jouez ! Rien n’est compté ni enregistré ici.', ar: 'جرّبها. لا يُحتسب هنا شيء ولا يُحفظ.' },
  shownWith: { en: 'Shown with', fr: 'Montré avec', ar: 'معروضة مع' },
  otherGame: { en: 'Another game', fr: 'Un autre jeu', ar: 'لعبة أخرى' },
  otherRounds: { en: 'Show other rounds', fr: 'Montrer d’autres manches', ar: 'عرض جولات أخرى' },
  playAgain: { en: 'Play again', fr: 'Rejouer', ar: 'اللعب مجددًا' },
  gameOver: { en: 'That was the whole game', fr: 'C’est la fin du jeu', ar: 'انتهت اللعبة' },
  choosePlace: { en: 'Choose a place', fr: 'Choisir un décor', ar: 'اختيار مكان' },
  previewPlace: { en: 'Then a real game appears here.', fr: 'Un vrai jeu apparaîtra alors ici.', ar: 'ثم تظهر هنا لعبة حقيقية.' },
  noGames: { en: 'There are no games in the library yet.', fr: 'Il n’y a pas encore de jeu dans la bibliothèque.', ar: 'لا ألعاب في المكتبة بعد.' },
  background: { en: 'Where does it happen?', fr: 'Où cela se passe-t-il ?', ar: 'أين تجري اللعبة؟' },
  character: { en: 'Who plays along?', fr: 'Qui joue avec l’enfant ?', ar: 'من يلعب مع الطفل؟' },
  companion: { en: 'The child’s own companion', fr: 'Le compagnon de l’enfant', ar: 'رفيق الطفل' },
  otherCharacter: { en: 'Another character', fr: 'Un autre personnage', ar: 'شخصية أخرى' },
  worldMusic: { en: 'The music of its world', fr: 'La musique de son monde', ar: 'موسيقى عالمها' },
  cards: { en: 'Backs of the cards', fr: 'Dos des cartes', ar: 'ظهر البطاقات' },
  colors: { en: 'Colours', fr: 'Couleurs', ar: 'الألوان' },
  colorsText: {
    en: 'The main colour is on the backs of memory cards. All three make up the confetti at the end of a game.',
    fr: 'La couleur principale se voit au dos des cartes de mémoire. Les trois composent les confettis à la fin d’un jeu.',
    ar: 'يظهر اللون الأساسي على ظهر بطاقات الذاكرة. ومن الألوان الثلاثة تتكون القصاصات الملونة في نهاية اللعبة.',
  },
  objects: { en: 'Things of this theme', fr: 'Objets de ce thème', ar: 'أشياء هذه السمة' },
  objectsText: {
    en: 'They replace pictures that are only decoration: what is counted, put in a row or lies on the robot’s map. What a game teaches always stays.',
    fr: 'Ils remplacent les images purement décoratives : ce que l’on compte, ce que l’on aligne ou ce qui se trouve sur la carte du robot. Ce que le jeu enseigne reste toujours.',
    ar: 'تحل محل الصور التي هي للزينة فقط: ما يُعدّ أو يُصفّ أو يوضع على خريطة الروبوت. أما ما تعلّمه اللعبة فيبقى دائمًا.',
  },
  objectsOrder: {
    en: 'On the robot’s map the first thing is the goal, the next four stand in the way, and the sixth is picked up.',
    fr: 'Sur la carte du robot, le premier objet est le but, les quatre suivants barrent le chemin et le sixième est à ramasser.',
    ar: 'على خريطة الروبوت يكون الشيء الأول هو الهدف، والأربعة التالية عوائق في الطريق، والسادس يُلتقط.',
  },
  goal: { en: 'Goal', fr: 'But', ar: 'الهدف' },
  obstacle: { en: 'In the way', fr: 'Obstacle', ar: 'عائق' },
  toCollect: { en: 'To pick up', fr: 'À ramasser', ar: 'للالتقاط' },
  thing: { en: '{name}, number {n}. Arrow keys move it, Delete removes it.', fr: '{name}, numéro {n}. Les flèches le déplacent, Suppr le retire.', ar: '{name}، رقم {n}. تحرّكه مفاتيح الأسهم ويزيله مفتاح Delete.' },
  movedTo: { en: '{name} is now number {n}', fr: '{name} est maintenant numéro {n}', ar: '{name} الآن رقم {n}' },
  offered: { en: 'Offered to teachers', fr: 'Proposé aux enseignants', ar: 'معروضة على المعلمين' },
  offeredHelp: { en: 'When it is off, games that have it already keep it.', fr: 'Si vous le désactivez, les jeux qui l’ont déjà le gardent.', ar: 'عند إيقافها تحتفظ بها الألعاب التي تستخدمها.' },
  putOn: { en: 'Put it on games', fr: 'L’appliquer à des jeux', ar: 'تطبيقها على ألعاب' },
  putOnSave: { en: 'Save the theme first. Then you can put it on games.', fr: 'Enregistrez d’abord le thème. Vous pourrez ensuite l’appliquer à des jeux.', ar: 'احفظ السمة أولًا، ثم يمكنك تطبيقها على ألعاب.' },
  games: { en: 'Games', fr: 'Jeux', ar: 'الألعاب' },
  name: { en: 'Name and colours', fr: 'Nom et couleurs', ar: 'الاسم والألوان' },
});

export const PATTERNS = defineStrings('admin.themes.patterns', {
  rings: { en: 'Zeros and Ones', fr: 'Des 0 et des 1', ar: 'أصفار وآحاد' },
  waves: { en: 'Waves', fr: 'Vagues', ar: 'أمواج' },
  stars: { en: 'Stars', fr: 'Étoiles', ar: 'نجوم' },
  leaves: { en: 'Leaves', fr: 'Feuilles', ar: 'أوراق شجر' },
  bolts: { en: 'Nuts and bolts', fr: 'Écrous et boulons', ar: 'صواميل وبراغٍ' },
  bricks: { en: 'Bricks', fr: 'Briques', ar: 'طوب' },
  snow: { en: 'Snow', fr: 'Neige', ar: 'ثلج' },
  dots: { en: 'Dots', fr: 'Points', ar: 'نقاط' },
});

export const P = {
  games: definePlural('admin.themes.games', {
    en: { one: '{count} game', other: '{count} games' },
    fr: { one: '{count} jeu', other: '{count} jeux' },
    ar: { zero: 'لا ألعاب', one: 'لعبة واحدة', two: 'لعبتان', few: '{count} ألعاب', many: '{count} لعبة', other: '{count} لعبة' },
  }),
  changed: definePlural('admin.themes.changed', {
    en: { one: '{count} game has this theme now', other: '{count} games have this theme now' },
    fr: { one: '{count} jeu a maintenant ce thème', other: '{count} jeux ont maintenant ce thème' },
    ar: { zero: 'لم تتغير أي لعبة', one: 'لعبة واحدة بهذه السمة الآن', two: 'لعبتان بهذه السمة الآن', few: '{count} ألعاب بهذه السمة الآن', many: '{count} لعبة بهذه السمة الآن', other: '{count} لعبة بهذه السمة الآن' },
  }),
};
