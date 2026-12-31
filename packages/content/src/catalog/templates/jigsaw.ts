import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'jigsaw-picture', engineId: 'jigsaw', group: 'logic', preset: { mode: 'pieces' },
    name: text('Jigsaw puzzle', 'Puzzle', 'أُحْجِيَةُ الصُّورَة'),
    description: text(
      'Children put a picture together from pieces with knobs. Any landscape, animal or object can become a puzzle.',
      'Les enfants reconstituent une image avec des pièces à emboîter. Tout paysage, animal ou objet peut devenir un puzzle.',
      'يركّب الأطفال صورة من قطع متشابكة. يمكن أن يصبح أي منظر أو حيوان أو شيء أحجية.',
    ),
  },
  {
    id: 'sliding-puzzle', engineId: 'jigsaw', group: 'logic', preset: { mode: 'slide' },
    name: text('Sliding puzzle', 'Taquin', 'الصُّورَةُ الْمُنْزَلِقَة'),
    description: text(
      'The picture is mixed up on a board with one empty place. Children slide the tiles until it is right again.',
      'L’image est mélangée sur un plateau qui a une case vide. Les enfants font glisser les carreaux pour la remettre en ordre.',
      'الصورة مخلوطة على لوح فيه خانة فارغة. يحرّك الأطفال المربعات حتى تعود الصورة كما كانت.',
    ),
  },
];

export default templates;
