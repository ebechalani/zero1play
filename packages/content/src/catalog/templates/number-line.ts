import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'number-neighbours', engineId: 'number-line', group: 'math', preset: { mode: 'neighbours' },
    name: text('Neighbours in the number street', 'Les voisins de la rue des nombres', 'الْجِيرَانُ فِي شَارِعِ الْأَعْدَاد'),
    description: text(
      'Every house has a number, and one is missing. Children find the number before, after or between, up to 1000 and also in steps of 2, 5 and 10.',
      'Chaque maison porte un nombre, et il en manque un. Les enfants trouvent celui d’avant, d’après ou du milieu, jusqu’à 1000 et aussi de 2 en 2, de 5 en 5 ou de 10 en 10.',
      'لكل بيت عدد، وواحد منها ناقص. يجد الأطفال العدد السابق أو التالي أو الذي في الوسط، حتى 1000 وبخطوات 2 و5 و10 أيضًا.',
    ),
  },
  {
    id: 'read-the-line', engineId: 'number-line', group: 'math', preset: { mode: 'read' },
    name: text('Read the ruler', 'Lire la règle', 'لِنَقْرَأِ الْمِسْطَرَة'),
    description: text(
      'A flag stands on a long ruler. Children read which number it marks. Fewer and fewer numbers are written, and in the end each mark counts 2, 5, 25 or 50. Tenths are possible, too.',
      'Un drapeau est planté sur une longue règle. Les enfants lisent le nombre qu’il indique. Il y a de moins en moins de nombres écrits, et à la fin chaque repère vaut 2, 5, 25 ou 50. Les dixièmes sont possibles aussi.',
      'يقف علم على مسطرة طويلة، ويقرأ الأطفال العدد الذي يدل عليه. تقل الأعداد المكتوبة شيئًا فشيئًا، وفي النهاية تساوي كل علامة 2 أو 5 أو 25 أو 50. ويمكن استخدام الأعشار أيضًا.',
    ),
  },
  {
    id: 'find-the-place', engineId: 'number-line', group: 'math', preset: { mode: 'place' },
    name: text('Plant the flag', 'Planter le drapeau', 'لِنَغْرِسِ الْعَلَم'),
    description: text(
      'A number is on the flag, and children plant it where it belongs: first on a mark, later on an empty line where a good estimate is enough.',
      'Un nombre est écrit sur le drapeau, et les enfants le plantent au bon endroit : d’abord sur un repère, puis sur une ligne vide où une bonne estimation suffit.',
      'على العلم عدد، ويغرسه الأطفال في مكانه: أولًا على علامة، ثم على خط فارغ يكفي فيه تقدير جيد.',
    ),
  },
  {
    id: 'how-many-jumps', engineId: 'number-line', group: 'math', preset: { mode: 'jump' },
    name: text('How many jumps?', 'Combien de sauts ?', 'كَمْ قَفْزَة؟'),
    description: text(
      'A friend jumps from stone to stone. Children say how many jumps it takes: with a die up to 6, then up to 10 and back again, and finally over the next ten, such as from 7 to 23.',
      'Un ami saute de pierre en pierre. Les enfants disent combien de sauts il faut : avec un dé jusqu’à 6, puis jusqu’à 10 et en arrière, enfin en passant par la dizaine, par exemple de 7 à 23.',
      'صديق يقفز من حجر إلى حجر، ويقول الأطفال كم قفزة يحتاج: بحجر نرد حتى 6، ثم حتى 10 وإلى الخلف أيضًا، وأخيرًا مرورًا بالعشرة التالية، مثل الطريق من 7 إلى 23.',
    ),
  },
];

export default templates;
