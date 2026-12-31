import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'find-the-way', engineId: 'maze', group: 'coding', preset: { mode: 'see' },
    name: text('Find the way', 'Trouve le chemin', 'لِنَبْحَثْ عَنِ الطَّرِيق'),
    description: text(
      'A friend walks through a maze seen from above. Children lead it with a finger, a tap or the arrow keys, and collect things on the way.',
      'Un ami traverse un labyrinthe vu d’en haut. Les enfants le guident avec le doigt, en touchant une case ou avec les flèches, et ramassent des objets en chemin.',
      'صديق يعبر متاهة مرئية من الأعلى. يقوده الأطفال بالإصبع أو بلمس خانة أو بمفاتيح الأسهم، ويجمعون أشياء في الطريق.',
    ),
  },
  {
    // Every step takes a button, so these mazes are smaller, and there is one way only.
    id: 'left-right-forward', engineId: 'maze', group: 'coding',
    preset: {
      mode: 'turns',
      walls: 'blocks',
      levels: {
        1: { cols: 4, rows: 3, items: 0, loops: 0 },
        2: { cols: 6, rows: 4, items: 1, loops: 0 },
        3: { cols: 7, rows: 5, items: 2, loops: 0 },
      },
    },
    name: text('Left, right, forward', 'À gauche, à droite, tout droit', 'يَسَارًا وَيَمِينًا وَإِلَى الْأَمَام'),
    description: text(
      'Children steer a toy car with three orders. Left and right are those of the driver, whichever way the car looks.',
      'Les enfants conduisent une petite voiture avec trois ordres. La gauche et la droite sont celles du conducteur, où que regarde la voiture.',
      'يقود الأطفال سيارة صغيرة بثلاثة أوامر. اليسار واليمين هما يسار السائق ويمينه، أيًا كان اتجاه السيارة.',
    ),
  },
  {
    // Whoever cannot see the walls needs fewer of them.
    id: 'maze-at-night', engineId: 'maze', group: 'coding',
    preset: {
      mode: 'dark',
      levels: {
        1: { cols: 5, rows: 4, items: 0, loops: 0 },
        2: { cols: 7, rows: 5, items: 2, loops: 0 },
        3: { cols: 10, rows: 7, items: 3, loops: 2 },
      },
    },
    name: text('A maze at night', 'Un labyrinthe la nuit', 'مَتَاهَةٌ فِي اللَّيْل'),
    description: text(
      'Only the places around the friend can be seen. A lantern shows the whole maze for a moment, and children remember the way.',
      'On ne voit que ce qui entoure l’ami. Une lanterne éclaire tout le labyrinthe un instant, et les enfants retiennent le chemin.',
      'لا يظهر إلا ما حول الصديق. يضيء الفانوس المتاهة كلها للحظة، فيتذكر الأطفال الطريق.',
    ),
  },
];

export default templates;
