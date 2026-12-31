import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'look-and-listen', engineId: 'discover', group: 'science', preset: { topic: 'pictures' },
    name: text('Look and listen', 'Regarde et écoute', 'لِنَنْظُرْ وَنَسْمَعْ'),
    description: text(
      'Every picture comes close when it is touched, says its name and tells something surprising. Then come questions about what was seen.',
      'Chaque image s’approche quand on la touche, dit son nom et raconte quelque chose d’étonnant. Viennent ensuite des questions sur ce qu’on a vu.',
      'تقترب كل صورة عند لمسها وتقول اسمها وتحكي شيئًا مدهشًا. ثم تأتي أسئلة عما رآه الأطفال.',
    ),
  },
  {
    id: 'the-solar-system', engineId: 'discover', group: 'science', preset: { topic: 'planets' },
    name: text('The solar system', 'Le système solaire', 'الْمَجْمُوعَةُ الشَّمْسِيَّة'),
    description: text(
      'Children fly to the Sun and its planets, compare them with the Earth, answer questions and put the planets in order.',
      'Les enfants partent voir le Soleil et ses planètes, les comparent à la Terre, répondent à des questions et rangent les planètes dans l’ordre.',
      'يسافر الأطفال إلى الشمس وكواكبها ويقارنونها بالأرض، ثم يجيبون عن أسئلة ويرتبون الكواكب.',
    ),
  },
  {
    id: 'music-of-the-world', engineId: 'discover', group: 'creative', preset: { topic: 'music' },
    name: text('Music of the world', 'Les musiques du monde', 'مُوسِيقَى الْعَالَم'),
    description: text(
      'Sixteen instruments live on a map of the world. Each one plays a short tune, and later children recognise them by their sound.',
      'Seize instruments habitent sur une carte du monde. Chacun joue un petit air, puis les enfants les reconnaissent à l’oreille.',
      'ست عشرة آلة موسيقية على خريطة العالم. تعزف كل واحدة لحنًا قصيرًا، ثم يتعرف إليها الأطفال من صوتها.',
    ),
  },
  {
    id: 'rare-colours', engineId: 'discover', group: 'creative', preset: { topic: 'colours', levels: { 2: { answers: 'both' }, 3: { answers: 'both' } } },
    name: text('Rare colours', 'Des couleurs rares', 'أَلْوَانٌ نَادِرَة'),
    description: text(
      'Turquoise, ochre, indigo: children paint a fence with colours that have beautiful names, learn where the names come from, and find them again.',
      'Turquoise, ocre, indigo : les enfants peignent une clôture avec des couleurs aux jolis noms, apprennent d’où ils viennent et les retrouvent.',
      'فيروزي ونيلي وزمردي: يدهن الأطفال سياجًا بألوان ذات أسماء جميلة، ويعرفون من أين جاءت الأسماء، ثم يجدون الألوان من جديد.',
    ),
  },
  {
    id: 'picture-dictionary', engineId: 'discover', group: 'language', preset: { topic: 'words', levels: { 2: { answers: 'both' }, 3: { answers: 'both' } } },
    name: text('Picture dictionary', 'Imagier', 'قَامُوسٌ مُصَوَّر'),
    description: text(
      'A book with a big picture and a word on every page, also in two languages. Afterwards children find pictures and words again.',
      'Un livre avec une grande image et un mot à chaque page, même en deux langues. Ensuite, les enfants retrouvent les images et les mots.',
      'كتاب في كل صفحة منه صورة كبيرة وكلمة، ويمكن أن يكون بلغتين. بعد ذلك يجد الأطفال الصور والكلمات من جديد.',
    ),
  },
];

export default templates;
