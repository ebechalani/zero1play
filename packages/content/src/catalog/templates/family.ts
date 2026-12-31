import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'who-is-who', engineId: 'family', group: 'language', preset: { mode: 'name' },
    name: text('Who is who?', 'Qui est qui ?', 'مَنْ هُوَ مَنْ؟'),
    description: text(
      'Somebody glows in the tree of this family, and the children choose the right word: my sister, my grandfather, my aunt. With each level the family grows, up to nieces, nephews and great-grandparents. You choose which families appear, also with one parent, with grandparents or with half-brothers and half-sisters.',
      'Quelqu’un brille dans l’arbre de cette famille, et les enfants choisissent le bon mot : ma sœur, mon grand-père, ma tante. La famille grandit à chaque niveau, jusqu’aux nièces, aux neveux et aux arrière-grands-parents. Vous choisissez les familles présentées, aussi avec un seul parent, chez les grands-parents ou avec des demi-frères et demi-sœurs.',
      'يلمع أحد أفراد هذه العائلة في الشجرة، ويختار الأطفال الكلمة الصحيحة: أختي، جدي، خالتي. تكبر العائلة مع كل مستوى حتى أولاد الإخوة والأجداد الكبار. وتختار أنت العائلات التي تظهر، ومنها عائلة مع أحد الوالدين أو مع الجد والجدة أو مع إخوة غير أشقاء.',
    ),
  },
  {
    id: 'find-the-relative', engineId: 'family', group: 'language', preset: { mode: 'find' },
    name: text('Find them in the family', 'Cherche dans la famille', 'لِنَبْحَثْ فِي الْعَائِلَة'),
    description: text(
      'Where is my aunt? The children listen to a family word and touch the right face in the tree of this family. On the highest level they also look for the relatives of somebody else. Whoever is touched by mistake says who they are, so every try teaches something.',
      'Où est ma tante ? Les enfants écoutent un mot de la famille et touchent le bon visage dans l’arbre de cette famille. Au niveau le plus élevé, ils cherchent aussi les proches de quelqu’un d’autre. Une personne touchée par erreur dit qui elle est : chaque essai apprend quelque chose.',
      'أين عمتي؟ يستمع الأطفال إلى كلمة من كلمات العائلة ويلمسون الوجه الصحيح في شجرة هذه العائلة. وفي المستوى الأعلى يبحثون أيضًا عن أقارب شخص آخر. ومن يلمسه الطفل خطأ يقول من هو، فيتعلم الطفل من كل محاولة.',
    ),
  },
];

export default templates;
