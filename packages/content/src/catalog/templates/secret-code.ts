import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'open-the-lock', engineId: 'secret-code', group: 'logic', preset: { mode: 'colours' },
    name: text('Open the lock', 'Ouvre la serrure', 'لِنَفْتَحِ الْقُفْل'),
    description: text(
      'A door is locked with hidden signs. After every try the lock says which signs are right, which belong elsewhere and which are not needed. Later it only says how many. Your pictures can wait behind the door.',
      'Une porte est fermée par des signes cachés. Après chaque essai, la serrure dit quels signes sont justes, lesquels vont ailleurs et lesquels sont inutiles. Plus tard, elle dit seulement combien. Vos images peuvent attendre derrière la porte.',
      'باب مقفل برموز مخفية. بعد كل محاولة يخبر القفل أي الرموز صحيح وأيها مكانه مختلف وأيها غير مطلوب، ثم يخبر لاحقًا بالعدد فقط. ويمكن أن تنتظر صورك خلف الباب.',
    ),
  },
  {
    id: 'guess-my-number', engineId: 'secret-code', group: 'math', preset: { mode: 'number' },
    name: text('Guess my number', 'Devine mon nombre', 'مَا الْعَدَدُ السِّرِّيّ؟'),
    description: text(
      'Children look for a secret number. A balloon rises when it is higher and sinks when it is lower, and the number line gets shorter with every try. They discover that the middle is the best question.',
      'Les enfants cherchent un nombre secret. Une montgolfière monte s’il est plus grand et descend s’il est plus petit, et la ligne des nombres raccourcit à chaque essai. Ils découvrent que viser le milieu est la meilleure idée.',
      'يبحث الأطفال عن عدد سري. يرتفع المنطاد إن كان العدد أكبر وينخفض إن كان أصغر، ويقصر خط الأعداد بعد كل محاولة. يكتشفون أن السؤال عن الوسط هو أفضل فكرة.',
    ),
  },
];

export default templates;
