import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'numbers-in-order', engineId: 'order', group: 'math', preset: { mode: 'numbers' },
    name: text('Numbers in order', 'Les nombres dans l’ordre', 'أَعْدَادٌ بِالتَّرْتِيب'),
    description: text(
      'Children load number tiles onto a train, from small to large and later from large to small. Negative and decimal numbers are possible.',
      'Les enfants chargent des nombres sur un train, du plus petit au plus grand, puis du plus grand au plus petit. Nombres négatifs et décimaux possibles.',
      'يضع الأطفال الأعداد على قطار من الأصغر إلى الأكبر، ثم من الأكبر إلى الأصغر. ويمكن اختيار أعداد سالبة أو عشرية.',
    ),
  },
  {
    id: 'letters-in-order', engineId: 'order', group: 'language', preset: { mode: 'letters' },
    name: text('Letters in order', 'Les lettres dans l’ordre', 'حُرُوفٌ بِالتَّرْتِيب'),
    description: text(
      'Children put letters in the order of the alphabet, and later whole words by their first letters.',
      'Les enfants rangent des lettres dans l’ordre de l’alphabet, puis des mots d’après leur première lettre.',
      'يرتب الأطفال الحروف بحسب حروف الهجاء، ثم كلمات كاملة بحسب حرفها الأول.',
    ),
  },
  {
    id: 'make-a-sentence', engineId: 'order', group: 'language', preset: { mode: 'sentence' },
    name: text('Make a sentence', 'Fais une phrase', 'لِنُكَوِّنْ جُمْلَة'),
    description: text(
      'Children put mixed words in the right order until they make a sentence. You can write your own sentences.',
      'Les enfants remettent des mots mélangés dans l’ordre pour former une phrase. Vous pouvez écrire vos propres phrases.',
      'يرتب الأطفال كلمات مختلطة حتى تصبح جملة. ويمكنك كتابة جملك الخاصة.',
    ),
  },
  {
    id: 'tell-the-story', engineId: 'order', group: 'logic',
    preset: { mode: 'story', levels: { 1: { rounds: 3, count: 3 }, 2: { rounds: 3, count: 4 }, 3: { rounds: 3, count: 6 } } },
    name: text('Tell the story', 'Raconte l’histoire', 'لِنَحْكِ الْقِصَّة'),
    description: text(
      'Children put the pictures of a small story in the order of time. Then the story plays as a film.',
      'Les enfants rangent les images d’une petite histoire dans l’ordre du temps. Ensuite, l’histoire passe en film.',
      'يرتب الأطفال صور قصة صغيرة بحسب الزمن، ثم تُعرض القصة في فيلم.',
    ),
  },
  {
    id: 'long-ago', engineId: 'order', group: 'science',
    preset: { mode: 'history', levels: { 1: { rounds: 3, count: 4 }, 2: { rounds: 3, count: 5 }, 3: { rounds: 3, count: 6 } } },
    name: text('Long ago', 'Il y a longtemps', 'فِي قَدِيمِ الزَّمَان'),
    description: text(
      'Children put true stories on a line of time: Louis Braille, how people travelled, how they sent messages, and the way to the stars.',
      'Les enfants placent des histoires vraies sur une ligne du temps : Louis Braille, les voyages, les messages et le chemin des étoiles.',
      'يضع الأطفال قصصًا حقيقية على خط الزمن: لويس برايل، وكيف سافر الناس، وكيف أرسلوا الرسائل، والطريق إلى النجوم.',
    ),
  },
];

export default templates;
