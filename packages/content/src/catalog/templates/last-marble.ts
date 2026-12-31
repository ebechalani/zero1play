import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'the-last-marble', engineId: 'last-marble', group: 'strategy', preset: { mode: 'row', last: 'loses' },
    name: text('The last marble', 'La dernière bille', 'الْكُلَّةُ الْأَخِيرَة'),
    description: text(
      'Take one, two or three marbles in turn. Whoever has to wake the sleepy one at the end has lost. Children discover a trick that always works.',
      'Prenez une, deux ou trois billes à tour de rôle. Qui doit réveiller la bille endormie à la fin a perdu. Les enfants découvrent une astuce qui marche à tous les coups.',
      'يأخذ كل لاعب كلة أو اثنتين أو ثلاثًا في دوره، ومن يوقظ الكلة النائمة في النهاية يخسر. يكتشف الأطفال حيلة تنجح دائمًا.',
    ),
  },
  {
    id: 'the-golden-marble', engineId: 'last-marble', group: 'strategy', preset: { mode: 'row', last: 'wins' },
    name: text('The golden marble', 'La bille dorée', 'الْكُلَّةُ الذَّهَبِيَّة'),
    description: text(
      'The same game the other way round: at the end of the row lies a golden marble, and whoever gets it wins.',
      'Le même jeu à l’envers : une bille dorée attend au bout de la rangée, et qui l’attrape gagne.',
      'اللعبة نفسها بالعكس: في آخر الصف كلة ذهبية، ومن يأخذها يفوز.',
    ),
  },
  {
    id: 'three-heaps', engineId: 'last-marble', group: 'strategy', preset: { mode: 'heaps', last: 'loses' },
    name: text('Three rows of marbles', 'Trois rangées de billes', 'ثَلَاثَةُ صُفُوفٍ مِنَ الْكُلَل'),
    description: text(
      'Take as many marbles as you like, but only from one row. Whoever takes the very last one has lost. This old game is called Nim.',
      'Prenez autant de billes que vous voulez, mais dans une seule rangée. Qui prend la toute dernière a perdu. Ce vieux jeu s’appelle le jeu de Nim.',
      'يأخذ كل لاعب ما يشاء من الكلل، لكن من صف واحد فقط، ومن يأخذ الأخيرة يخسر. اسم هذه اللعبة القديمة «نيم».',
    ),
  },
];

export default templates;
