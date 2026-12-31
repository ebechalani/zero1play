import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'build-like-the-plan', engineId: 'crane', group: 'coding', preset: {},
    name: text('Build like the plan', 'Comme sur le plan', 'كَمَا فِي الْمُخَطَّط'),
    description: text(
      'A plan shows where everything belongs. Children steer a crane with arrows or a finger and carry each thing to its place, later around posts and without lines to count.',
      'Un plan montre la place de chaque objet. Les enfants pilotent une grue avec des flèches ou avec le doigt et portent chaque objet à sa place, plus tard en contournant des poteaux et sans quadrillage.',
      'يبيّن المخطط مكان كل شيء. يقود الأطفال رافعة بالأسهم أو بالإصبع وينقلون كل شيء إلى مكانه، ثم يلتفّون حول الأعمدة ومن دون خطوط تساعد على العدّ.',
    ),
  },
];

export default templates;
