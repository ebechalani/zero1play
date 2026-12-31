import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'read-with-fingers', engineId: 'codes', group: 'digital', preset: { mode: 'braille' },
    name: text('Dots for fingers', 'Des points pour les doigts', 'نِقَاطٌ لِلْأَصَابِع'),
    description: text(
      'Children read and write letters and short words in braille, the writing that blind people read with their fingers.',
      'Les enfants lisent et écrivent des lettres et des mots courts en braille, l’écriture que les personnes aveugles lisent avec les doigts.',
      'يقرأ الأطفال ويكتبون حروفًا وكلمات قصيرة بطريقة برايل التي يقرأها المكفوفون بأصابعهم.',
    ),
  },
  {
    id: 'short-and-long', engineId: 'codes', group: 'digital', preset: { mode: 'morse' },
    name: text('Short and long', 'Court et long', 'قَصِيرٌ وَطَوِيل'),
    description: text(
      'Children read letters in Morse code and send words with a telegraph.',
      'Les enfants lisent des lettres en morse et envoient des mots avec un télégraphe.',
      'يقرأ الأطفال الحروف بشيفرة مورس ويرسلون الكلمات بالتلغراف.',
    ),
  },
  {
    id: 'roman-numerals', engineId: 'codes', group: 'math', preset: { mode: 'roman' },
    name: text('Roman numerals', 'Les chiffres romains', 'الْأَرْقَامُ الرُّومَانِيَّة'),
    description: text(
      'Children read Roman numerals and build them from stones: up to 12, up to 50 and beyond.',
      'Les enfants lisent les chiffres romains et les composent avec des pierres : jusqu’à 12, jusqu’à 50 et plus.',
      'يقرأ الأطفال الأرقام الرومانية ويركّبونها من أحجار: حتى 12، وحتى 50، وأكثر.',
    ),
  },
  {
    id: 'light-the-lamps', engineId: 'codes', group: 'digital', preset: { mode: 'binary' },
    name: text('Light the lamps', 'Allume les lampes', 'لِنُضِئِ الْمَصَابِيح'),
    description: text(
      'Children switch on lamps worth 1, 2, 4, 8 and more until they make the number. This is how computers count.',
      'Les enfants allument des lampes qui valent 1, 2, 4, 8 et plus, jusqu’à obtenir le nombre. C’est ainsi que comptent les ordinateurs.',
      'يضيء الأطفال مصابيح قيمتها 1 و2 و4 و8 وأكثر حتى يصلوا إلى العدد. هكذا تعدّ الحواسيب.',
    ),
  },
];

export default templates;
