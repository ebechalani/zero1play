import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'warm-or-cold', engineId: 'treasure', group: 'logic', preset: { mode: 'warm' },
    name: text('Warm or cold?', 'Tu chauffes ou tu refroidis ?', 'سَاخِنٌ أَمْ بَارِد؟'),
    description: text(
      'A treasure lies under one of many stones. Every stone that is turned over tells how far away it is, by a colour, footprints or a number. Children who think need few stones.',
      'Un trésor est caché sous une pierre. Chaque pierre retournée dit à quelle distance il se trouve, par une couleur, des empreintes ou un nombre. En réfléchissant, on en retourne peu.',
      'يختبئ كنز تحت أحد الأحجار. كل حجر نقلبه يخبرنا كم يبعد الكنز، بلون أو بآثار أقدام أو بعدد. ومن يفكر يحتاج إلى أحجار قليلة.',
    ),
  },
  {
    id: 'read-the-map', engineId: 'treasure', group: 'logic', preset: { mode: 'map' },
    name: text('Read the map', 'Lis la carte', 'لِنَقْرَأِ الْخَرِيطَة'),
    description: text(
      'Children find a square on a treasure map: where two signs meet, by a letter and a number such as C4, or by the four directions of the compass.',
      'Les enfants trouvent une case sur une carte au trésor : là où deux signes se croisent, avec une lettre et un nombre comme C4, ou avec les quatre directions de la boussole.',
      'يجد الأطفال مربعًا على خريطة الكنز: حيث يلتقي رمزان، أو بحرف وعدد، أو بالجهات الأربع للبوصلة.',
    ),
  },
  {
    id: 'follow-the-steps', engineId: 'treasure', group: 'coding', preset: { mode: 'steps', levels: { 3: { legs: 4 } } },
    name: text('Follow the steps', 'Suis les pas', 'لِنَتْبَعِ الْخُطُوَات'),
    description: text(
      'Cards tell the way to the treasure, such as 2 to the right and 3 up. First they show arrows, later words, and children follow them in their head.',
      'Des cartes disent le chemin du trésor, par exemple 2 à droite et 3 en haut. Elles montrent d’abord des flèches, puis des mots, et les enfants les suivent dans leur tête.',
      'تصف البطاقات الطريق إلى الكنز، مثل 2 إلى اليمين و3 إلى الأعلى. تظهر الأسهم أولًا ثم الكلمات، ويتبعها الأطفال في أذهانهم.',
    ),
  },
];

export default templates;
