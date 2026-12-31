import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'touch-the-animals', engineId: 'pointer', group: 'digital', preset: { mode: 'touch' },
    name: text('Touch the friends', 'Touche les amis', 'لِنَلْمِسِ الْأَصْدِقَاء'),
    description: text(
      'For the youngest: animals or things wander slowly over the screen. Whoever is touched jumps, and its name is said.',
      'Pour les plus petits : des animaux ou des objets se promènent sur l’écran. Celui qu’on touche fait un bond et on entend son nom.',
      'للأصغر سنًا: تتجول حيوانات أو أشياء ببطء على الشاشة. ما يلمسه الطفل يقفز ويُنطق اسمه.',
    ),
  },
  {
    id: 'wipe-it-clean', engineId: 'pointer', group: 'digital', preset: { mode: 'wipe', blanket: 'leaves' },
    name: text('Wipe it clean', 'Balaie tout', 'لِنَمْسَحْ كُلَّ شَيْء'),
    description: text(
      'A picture hides under leaves, snow or foam. Children move the mouse or a finger over it and wipe it free, without any click.',
      'Une image se cache sous des feuilles, de la neige ou de la mousse. Les enfants la découvrent en passant la souris ou le doigt, sans cliquer.',
      'تختبئ صورة تحت أوراق الشجر أو الثلج أو الرغوة. يمرر الأطفال الفأرة أو الإصبع فوقها ليكشفوها من دون نقر.',
    ),
  },
  {
    id: 'one-click-each', engineId: 'pointer', group: 'digital', preset: { mode: 'tap', blanket: 'snow' },
    name: text('One click each', 'Un clic par morceau', 'نَقْرَةٌ لِكُلِّ قِطْعَة'),
    description: text(
      'Each piece that covers the picture goes away with one click. The higher the level, the smaller the pieces.',
      'Chaque morceau qui cache l’image s’en va d’un clic. Plus le niveau est élevé, plus les morceaux sont petits.',
      'تختفي كل قطعة تغطي الصورة بنقرة واحدة. كلما ارتفع المستوى صغرت القطع.',
    ),
  },
  {
    id: 'two-quick-clicks', engineId: 'pointer', group: 'digital', preset: { mode: 'double', blanket: 'doors' },
    name: text('Two quick clicks', 'Deux clics rapides', 'نَقْرَتَانِ سَرِيعَتَان'),
    description: text(
      'Children practise the double click: two quick knocks open a little door. There is plenty of time between the two.',
      'Les enfants s’exercent au double clic : deux petits coups rapides ouvrent une porte. L’intervalle accepté est généreux.',
      'يتدرب الأطفال على النقر المزدوج: نقرتان سريعتان تفتحان بابًا صغيرًا، والوقت المسموح بينهما كافٍ.',
    ),
  },
  {
    id: 'left-or-right-button', engineId: 'pointer', group: 'digital', preset: { mode: 'sides' },
    name: text('Left or right button', 'Bouton gauche ou droit', 'الزِّرُّ الْأَيْسَرُ أَوِ الْأَيْمَن'),
    description: text(
      'Things for the left basket want a left click, things for the right basket a right click. On a touch screen children press a big drawn mouse.',
      'Le panier de gauche demande un clic gauche, celui de droite un clic droit. Sur un écran tactile, les enfants appuient sur une grande souris dessinée.',
      'ما يخص السلة اليسرى يحتاج إلى نقرة بالزر الأيسر، وما يخص السلة اليمنى إلى نقرة بالزر الأيمن. على شاشة اللمس يضغط الأطفال على فأرة كبيرة مرسومة.',
    ),
  },
  {
    id: 'look-closer', engineId: 'pointer', group: 'digital', preset: { mode: 'zoom' },
    name: text('Look closer', 'Regarde de plus près', 'لِنَنْظُرْ عَنْ قُرْب'),
    description: text(
      'Tiny things hide in a wide landscape. Children zoom in with the wheel, two fingers or big buttons, and move the view.',
      'De minuscules objets se cachent dans un grand paysage. Les enfants l’agrandissent avec la molette, deux doigts ou de gros boutons, et le déplacent.',
      'تختبئ أشياء صغيرة جدًا في منظر واسع. يكبّر الأطفال الصورة بعجلة الفأرة أو بإصبعين أو بأزرار كبيرة، ويحركونها.',
    ),
  },
  {
    id: 'both-hands', engineId: 'pointer', group: 'digital', preset: { mode: 'both-hands' },
    name: text('Both hands', 'Les deux mains', 'بِالْيَدَيْنِ مَعًا'),
    description: text(
      'Two hands act at the same moment: two Shift keys, two arrow keys or two thumbs throw the ball to a friend. This prepares for typing with both hands.',
      'Les deux mains agissent au même moment : deux touches Maj, deux flèches ou deux pouces lancent la balle à un ami. Une bonne préparation à la frappe à deux mains.',
      'تعمل اليدان في اللحظة نفسها: تُرمى الكرة إلى صديق بمفتاحي Shift أو بمفتاحي السهمين أو بالإبهامين. وهذا تمهيد للكتابة باليدين.',
    ),
  },
];

export default templates;
