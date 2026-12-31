import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'find-the-day', engineId: 'calendar', group: 'math', preset: { mode: 'find' },
    name: text('Find the day', 'Trouve le jour', 'أَيْنَ هٰذَا الْيَوْم؟'),
    description: text(
      'Children find days on a real calendar: the 14th, the second Tuesday, or 8 March, for which the pages have to be turned. They also read which day of the week a date is. You can add special days of your own.',
      'Les enfants cherchent des jours sur un vrai calendrier : le 14, le deuxième mardi, ou le 8 mars, pour lequel il faut tourner les pages. Ils lisent aussi quel jour de la semaine tombe une date. Vous pouvez ajouter vos propres jours de fête.',
      'يبحث الأطفال عن أيام في تقويم حقيقي: اليوم الرابع عشر، أو يوم الثلاثاء الثاني، أو 8 آذار الذي يتطلب تقليب الصفحات. ويقرؤون أيضًا أي يوم من الأسبوع يوافق تاريخًا معينًا. يمكنك إضافة أيامك المميزة.',
    ),
  },
  {
    id: 'count-the-days', engineId: 'calendar', group: 'math', preset: { mode: 'count' },
    name: text('Count the days', 'Compte les jours', 'لِنَعُدَّ الْأَيَّام'),
    description: text(
      'The party is in nine days: when? How many days until the trip? Children count forwards and backwards on a calendar, first within a week, later across the end of a month. Your own special days can be the goal.',
      'La fête est dans neuf jours : quand ? Combien de jours avant le voyage ? Les enfants comptent en avant et en arrière sur un calendrier, d’abord dans la semaine, puis en passant d’un mois à l’autre. Vos propres jours de fête peuvent servir de but.',
      'الحفلة بعد تسعة أيام: متى؟ وكم يومًا بقي حتى الرحلة؟ يعدّ الأطفال إلى الأمام وإلى الخلف في التقويم، أولًا ضمن أسبوع، ثم مع الانتقال من شهر إلى آخر. ويمكن أن تكون أيامك المميزة هي الهدف.',
    ),
  },
  {
    id: 'the-round-year', engineId: 'calendar', group: 'math', preset: { mode: 'year' },
    name: text('The round year', 'La ronde de l’année', 'دَائِرَةُ السَّنَة'),
    description: text(
      'Days of the week, seasons and months go around in a ring. Children fill the empty places, and later work out which month comes three months after May.',
      'Les jours de la semaine, les saisons et les mois forment une ronde. Les enfants remplissent les places vides, puis cherchent quel mois vient trois mois après mai.',
      'تدور أيام الأسبوع والفصول والأشهر في دائرة. يملأ الأطفال الأماكن الفارغة، ثم يعرفون أي شهر يأتي بعد أيار بثلاثة أشهر.',
    ),
  },
];

export default templates;
