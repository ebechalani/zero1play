import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'let-the-taxi-out', engineId: 'traffic', group: 'logic', preset: {},
    name: text('Let the taxi out', 'Laisse sortir le taxi', 'لِنُخْرِجِ التَّاكْسِي'),
    description: text(
      'Cars, buses and lorries block the way of the red taxi. Children drive them forwards and backwards until it can get out, and learn to plan several moves ahead.',
      'Des voitures, des bus et des camions bloquent le taxi rouge. Les enfants les font avancer et reculer jusqu’à ce qu’il puisse sortir, et apprennent à prévoir plusieurs coups à l’avance.',
      'سيارات وحافلات وشاحنات تسد الطريق أمام التاكسي الأحمر. يحركها الأطفال إلى الأمام وإلى الخلف حتى يخرج، ويتعلمون التخطيط لعدة حركات مسبقًا.',
    ),
  },
];

export default templates;
