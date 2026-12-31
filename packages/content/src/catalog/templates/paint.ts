import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'free-painting', engineId: 'paint', group: 'creative', preset: { mode: 'free' },
    name: text('Free painting', 'Peinture libre', 'لِنَرْسُمْ مَا نُحِبّ'),
    description: text(
      'A big sheet of paper with paint, crayons and stamps. Older children also get a spray can, a rainbow brush, shapes and a bucket. The chosen pictures become stamps.',
      'Une grande feuille avec de la peinture, des crayons et des tampons. Les plus grands ont aussi une bombe de peinture, un pinceau arc-en-ciel, des formes et un pot à verser. Les images choisies deviennent des tampons.',
      'ورقة كبيرة مع طلاء وأقلام تلوين وأختام. وللأكبر سنًا بخاخ وفرشاة قوس قزح وأشكال ودلو ألوان. تصبح الصور المختارة أختامًا.',
    ),
  },
  {
    id: 'colour-the-picture', engineId: 'paint', group: 'creative', preset: { mode: 'color-in' },
    name: text('Colour the picture', 'Colorie le dessin', 'لِنُلَوِّنِ الصُّورَة'),
    description: text(
      'Pictures with clear fields: one touch fills a field with colour. Small children get large fields, older ones a village, a mandala or a peacock. The pictures can be printed.',
      'Des dessins aux cases bien nettes : il suffit de toucher une case pour la colorier. Les petits ont de grandes cases, les plus grands un village, un mandala ou un paon. Les dessins peuvent être imprimés.',
      'رسوم بأجزاء واضحة: لمسة واحدة تلون الجزء كله. للصغار أجزاء كبيرة، وللأكبر سنًا قرية أو ماندالا أو طاووس. ويمكن طباعة الرسوم.',
    ),
  },
  {
    id: 'mirror-painting', engineId: 'paint', group: 'creative', preset: { mode: 'mirror' },
    name: text('Mirror painting', 'Peinture en miroir', 'لِنَرْسُمْ فِي الْمِرْآة'),
    description: text(
      'Whatever children paint appears in the mirror as well: twice, four times or eight times like in a kaleidoscope. On paper they complete half a picture on squares.',
      'Tout ce que les enfants peignent apparaît aussi dans le miroir : en deux, quatre ou huit parties, comme dans un kaléidoscope. Sur papier, ils complètent une moitié de dessin sur un quadrillage.',
      'كل ما يرسمه الأطفال يظهر في المرآة أيضًا: مرتين أو أربع مرات أو ثماني مرات كما في المشكال. وعلى الورق يكملون نصف رسم على ورق مربعات.',
    ),
  },
  {
    id: 'wheel-drawing', engineId: 'paint', group: 'creative', preset: { mode: 'wheels' },
    name: text('Drawing with wheels', 'Dessin aux roues dentées', 'لِنَرْسُمْ بِالْعَجَلَات'),
    description: text(
      'A toothed wheel rolls around in a ring and draws a flower of lines. Children choose the wheel, the hole for the pen and the colours, and turn it with a finger or let it run.',
      'Une roue dentée roule dans un anneau et trace une rosace. Les enfants choisissent la roue, le trou du crayon et les couleurs, puis la font tourner du doigt ou la laissent rouler.',
      'تدور عجلة مسننة داخل حلقة وترسم زهرة من الخطوط. يختار الأطفال العجلة وثقب القلم والألوان، ثم يديرونها بالإصبع أو يتركونها تدور.',
    ),
  },
];

export default templates;
