import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('admin.collections', {
  title: { en: 'Collections', fr: 'Collections', ar: 'المجموعات' },
  text: {
    en: 'Sets of pictures that belong together, such as “Farm animals”. Teachers find them in the library and turn them into games.',
    fr: 'Des images qui vont ensemble, comme « Animaux de la ferme ». Les enseignants les trouvent dans la bibliothèque et en font des jeux.',
    ar: 'مجموعات من الصور المترابطة، مثل "حيوانات المزرعة". يجدها المعلمون في المكتبة ويصنعون منها ألعابًا.',
  },
  add: { en: 'New collection', fr: 'Nouvelle collection', ar: 'مجموعة جديدة' },
  pictures: { en: 'Pictures', fr: 'Images', ar: 'الصور' },
  look: { en: 'Name and look', fr: 'Nom et apparence', ar: 'الاسم والمظهر' },
  empty: { en: 'No collections yet', fr: 'Pas encore de collection', ar: 'لا مجموعات بعد' },
  emptyText: { en: 'Choose a few pictures that belong together.', fr: 'Choisissez quelques images qui vont ensemble.', ar: 'اختر بعض الصور المترابطة.' },
});
