import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'more-or-less', engineId: 'compare', group: 'math', preset: { mode: 'more' },
    name: text('Where are there more?', 'Où y en a-t-il le plus ?', 'أَيْنَ الْعَدَدُ الْأَكْبَر؟'),
    description: text(
      'Children compare two groups and tap the one with more, or the one with fewer. Big things and small things make sure that only counting helps, and above ten everything lies in tens. After a mistake, lines show who has no partner.',
      'Les enfants comparent deux groupes et touchent celui où il y en a le plus, ou le moins. Avec des objets tantôt grands, tantôt petits, seul le nombre compte, et au-delà de dix tout est rangé par dizaines. Après une erreur, des lignes montrent qui reste sans partenaire.',
      'يقارن الأطفال مجموعتين ويلمسون الأكثر عددًا أو الأقل. بعض الأشياء كبير وبعضها صغير، فلا ينفع إلا العدّ، وفوق العشرة ترتّب الأشياء في عشرات. وبعد الخطأ تُظهر خطوط من بقي بلا رفيق.',
    ),
  },
  {
    id: 'bigger-smaller-equal', engineId: 'compare', group: 'math', preset: { mode: 'sign' },
    name: text('Bigger, smaller or equal?', 'Plus grand, plus petit ou égal ?', 'أَكْبَرُ أَمْ أَصْغَرُ أَمْ يُسَاوِي؟'),
    description: text(
      'Children put <, = or > between two numbers. The sign is a hungry mouth that opens towards the bigger one. First up to 10 with dots, then up to 100 and 1000, and with sums on both sides. Decimal numbers are possible, too.',
      'Les enfants placent <, = ou > entre deux nombres. Le signe est une bouche gourmande qui s’ouvre vers le plus grand. D’abord jusqu’à 10 avec des points, puis jusqu’à 100 et 1000, et avec des calculs des deux côtés. Les nombres décimaux sont possibles aussi.',
      'يضع الأطفال > أو = أو < بين عددين. الإشارة فم جائع ينفتح نحو الأكبر. أولًا حتى 10 مع نقاط، ثم حتى 100 و1000، ومع عمليات في الجهتين. ويمكن استخدام الأعداد العشرية أيضًا.',
    ),
  },
  {
    id: 'even-or-odd', engineId: 'compare', group: 'math',
    preset: { mode: 'even', levels: { 1: { rounds: 3 }, 2: { rounds: 3 }, 3: { rounds: 3 } } },
    name: text('Even or odd?', 'Pair ou impair ?', 'زَوْجِيٌّ أَمْ فَرْدِيّ؟'),
    description: text(
      'Everybody goes through a door, two by two: through one door when all have a partner, through the other when one is left alone. Later there are only numbers up to 1000, and children discover that the last digit is enough.',
      'Tout le monde passe une porte, deux par deux : l’une quand chacun a un partenaire, l’autre quand il en reste un tout seul. Ensuite, il n’y a plus que des nombres jusqu’à 1000, et les enfants découvrent que le dernier chiffre suffit.',
      'يعبر الجميع بابًا اثنين اثنين: بابًا عندما يكون لكل واحد رفيق، والباب الآخر عندما يبقى واحد وحده. ثم تبقى الأعداد وحدها حتى 1000، ويكتشف الأطفال أن الرقم الأخير يكفي.',
    ),
  },
];

export default templates;
