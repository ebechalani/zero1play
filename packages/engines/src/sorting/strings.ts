import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('sorting', {
  /* Only heard, by children who use a screen reader. */
  basket: { en: 'Basket {n}', fr: 'Panier {n}', ar: 'سَلَّةٌ {n}' },
  inside: { en: '{name}, {n} inside', fr: '{name}, {n} dedans', ar: '{name}، فِي الدَّاخِلِ {n}' },
  picture: { en: 'Picture {n}', fr: 'Image {n}', ar: 'صُورَةٌ {n}' },
});

/** What to do with scissors and glue. */
export const PAPER = defineStrings('sorting.paper', {
  cut: {
    en: 'Cut out the pictures and glue them into the right basket.',
    fr: 'Découpe les images et colle-les dans le bon panier.',
    ar: 'لِنَقُصَّ الصُّوَرَ وَلْنُلْصِقْ كُلَّ صُورَةٍ فِي سَلَّتِهَا.',
  },
});
