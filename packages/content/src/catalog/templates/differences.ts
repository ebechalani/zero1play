import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'spot-the-difference', engineId: 'differences', group: 'logic', preset: { mode: 'two' },
    name: text('Spot the difference', 'Le jeu des différences', 'لِنَجِدِ الْفُرُوق'),
    description: text(
      'Children compare two pictures that are almost the same. Every game makes a new pair from your pictures.',
      'Les enfants comparent deux images presque pareilles. Chaque partie crée une nouvelle paire avec vos images.',
      'يقارن الأطفال بين صورتين متشابهتين إلى حد بعيد. تصنع كل لعبة صورتين جديدتين من الصور التي تختارها.',
    ),
  },
  {
    id: 'find-the-detail', engineId: 'differences', group: 'logic',
    preset: { mode: 'detail', levels: { 1: { rounds: 5 }, 2: { rounds: 6 }, 3: { rounds: 7 } } },
    name: text('Find the detail', 'Trouve le détail', 'أَيْنَ هٰذَا الْجُزْء؟'),
    description: text(
      'Children see a small piece of a picture enlarged and look for it in the whole picture.',
      'Les enfants voient un petit morceau d’image agrandi et le cherchent dans l’image entière.',
      'يرى الأطفال جزءًا صغيرًا مكبّرًا من صورة ويبحثون عن مكانه في الصورة الكاملة.',
    ),
  },
];

export default templates;
