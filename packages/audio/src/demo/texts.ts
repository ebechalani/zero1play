// Words of the demos. Only colleagues read them.
import type { Lang } from '@zero1/core';
import type { MusicTrack, RecorderErrorCode } from '../index.ts';

type Text = Record<Lang, string>;
const text = (en: string, fr: string, ar: string): Text => ({ en, fr, ar });

export const T = {
  volume: text('Volume', 'Volume', 'مستوى الصوت'),
  sound: text('Sound', 'Son', 'الصوت'),
  effects: text('Effects', 'Effets', 'المؤثرات'),
  music: text('Music', 'Musique', 'الموسيقى'),
  voice: text('Voice', 'Voix', 'صوت القارئ'),
  speed: text('Speaking speed', 'Vitesse de la voix', 'سرعة الكلام'),
  slow: text('Slow', 'Lente', 'بطيئة'),
  fast: text('Fast', 'Rapide', 'سريعة'),
  countHint: text('Repeated, “count” climbs the scale.', 'Répété, « count » monte la gamme.', 'عند التكرار يصعد «count» السلّم الموسيقي.'),
  silence: text('Silence', 'Silence', 'بلا موسيقى'),
  tempo: text('Tempo {count}', 'Tempo {count}', 'السرعة {count}'),

  readAloud: text('Reading aloud', 'Lecture à voix haute', 'القراءة بصوت مسموع'),
  read: text('Read', 'Lire', 'اقرأ'),
  stop: text('Stop', 'Arrêter', 'إيقاف'),
  hasVoice: text('Voice found', 'Voix trouvée', 'يوجد صوت'),
  noVoice: text('No voice on this device', 'Aucune voix sur cet appareil', 'لا يوجد صوت على هذا الجهاز'),
  device: text('Spoken by the device', "Lu par l'appareil", 'قرأه الجهاز'),
  recording: text('Recording played', 'Enregistrement lu', 'شُغّل التسجيل'),
  none: text('Nothing was said', "Rien n'a été dit", 'لم يُقرأ شيء'),

  recorder: text('Recorder', 'Enregistreur', 'مسجّل الصوت'),
  recorderHelp: text('Music and effects are silent while you speak.', 'La musique et les effets se taisent pendant que vous parlez.', 'تصمت الموسيقى والمؤثرات أثناء كلامك.'),
  record: text('Record', 'Enregistrer', 'تسجيل'),
  finish: text('Finish', 'Terminer', 'إنهاء'),
  listen: text('Listen', 'Écouter', 'استماع'),
  cancel: text('Cancel', 'Annuler', 'إلغاء'),
  level: text('Loudness', 'Niveau sonore', 'شدة الصوت'),
  seconds: text('{count} s', '{count} s', '{count} ث'),

  things: text('Sounds of things', 'Les bruits des choses', 'أصوات الأشياء'),
  thingsHelp: text('Touch a picture to hear it.', "Touchez une image pour l'entendre.", 'المس صورة لتسمعها.'),
  quiz: text('What is it?', "Qu'est-ce que c'est ?", 'ما هذا؟'),
  quizHelp: text(
    'The honest test: listen without looking. Whatever people confuse is not good enough for a child.',
    "Le vrai test : écouter sans regarder. Ce que l'on confond n'est pas assez bon pour un enfant.",
    'الاختبار الحقيقي: استمع دون أن تنظر. ما يلتبس على الناس لا يصلح لطفل.',
  ),
  start: text('Start', 'Commencer', 'ابدأ'),
  again: text('Hear it again', 'Réécouter', 'استمع مرة أخرى'),
  right: text('Right: {count}', 'Justes : {count}', 'الصحيحة: {count}'),
  mixedUp: text('Mixed up', 'Confusions', 'ما التبس'),
};

export const TRACK_NAMES: Record<MusicTrack, Text> = {
  home: text('Welcome', 'Bienvenue', 'أهلًا وسهلًا'),
  'computer-island': text('Computer Island', "L'île aux ordinateurs", 'جزيرة الحاسوب'),
  'number-kingdom': text('Number Kingdom', 'Le royaume des nombres', 'مملكة الأعداد'),
  'letter-forest': text('Letter Forest', 'La forêt des lettres', 'غابة الحروف'),
  'logic-lab': text('Logic Lab', 'Le labo de la logique', 'مختبر المنطق'),
  'code-planet': text('Code Planet', 'La planète du code', 'كوكب البرمجة'),
  'science-valley': text('Science Valley', 'La vallée des sciences', 'وادي العلوم'),
  'creative-studio': text('Creative Studio', "L'atelier créatif", 'مرسم الإبداع'),
  'discovery-world': text('Discovery World', 'Le monde des découvertes', 'عالم الاكتشاف'),
  'life-city': text('Life City', 'La ville de tous les jours', 'مدينة الحياة'),
  'robotics-factory': text('Robotics Factory', "L'usine à robots", 'مصنع الروبوتات'),
  'digital-heroes': text('Digital Heroes', 'Les héros du numérique', 'أبطال العالم الرقمي'),
  'game-garden': text('Game Garden', 'Le jardin des jeux', 'حديقة الألعاب'),
  'my-classroom': text('My Classroom', 'Ma classe', 'صفّي'),
  calm: text('Quiet time', 'Moment calme', 'وقت الهدوء'),
};

/** Sentences with a question, a pause and a number, which show how well a voice reads. */
export const SAMPLES: Text = text(
  'Hello! Can you count the five red apples, and then find the smallest one?',
  'Bonjour ! Peux-tu compter les cinq pommes rouges, puis trouver la plus petite ?',
  'مَرْحَبًا! هَلْ تَسْتَطِيعُ أَنْ تَعُدَّ التُّفَّاحَاتِ الْخَمْسَ الْحَمْرَاءَ، ثُمَّ تَجِدَ أَصْغَرَ وَاحِدَةٍ؟',
);

export const PROBLEMS: Record<RecorderErrorCode, Text> = {
  denied: text('The microphone is not allowed. Allow it in the settings of the browser.', "Le microphone n'est pas autorisé. Autorisez-le dans les réglages du navigateur.", 'الميكروفون غير مسموح به. اسمح به في إعدادات المتصفح.'),
  'no-microphone': text('There is no microphone.', "Il n'y a pas de microphone.", 'لا يوجد ميكروفون.'),
  busy: text('Another program is using the microphone.', 'Un autre programme utilise le microphone.', 'برنامج آخر يستعمل الميكروفون.'),
  unsupported: text('This browser cannot record.', "Ce navigateur ne sait pas enregistrer.", 'هذا المتصفح لا يستطيع التسجيل.'),
  silent: text('Nothing could be heard. Is the microphone switched off?', "Rien n'a été entendu. Le microphone est-il coupé ?", 'لم يُسمع شيء. هل الميكروفون مغلق؟'),
  cancelled: text('The recording was cancelled.', "L'enregistrement a été annulé.", 'أُلغي التسجيل.'),
};
