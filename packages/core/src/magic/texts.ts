import { hasText, LANGS, type Lang, type LocalizedText } from '../lang.ts';

/*
 * The few texts this folder produces. Core sits below @zero1/i18n, so they are
 * plain localized texts that the interface shows with its usual `t()`. Whatever
 * becomes part of a title is read by children and carries Arabic vowel marks.
 */
type Text = Record<Lang, string>;

export const NEEDS_NEWER_APP: Text = {
  en: 'This activity needs a newer version of Zero1 Play.',
  fr: "Cette activité a besoin d'une version plus récente de Zero1 Play.",
  ar: 'يحتاج هذا النشاط إلى إصدار أحدث من زيرو ون بلاي.',
};
export const CONTENT_UNREADABLE: Text = {
  en: 'The content of this activity is damaged and cannot be read.',
  fr: 'Le contenu de cette activité est endommagé et ne peut pas être lu.',
  ar: 'محتوى هذا النشاط تالف ولا يمكن قراءته.',
};
export const TITLE_MISSING: Text = {
  en: 'Give the activity a title.',
  fr: "Donnez un titre à l'activité.",
  ar: 'اكتب عنوانًا للنشاط.',
};
export const NOTHING_TO_PLAY: Text = {
  en: 'There is not enough here to play with yet. Add more pictures.',
  fr: "Il n'y a pas encore assez de contenu pour jouer. Ajoutez des images.",
  ar: 'المحتوى لا يكفي للعب بعد. أضف المزيد من الصور.',
};
export const PICTURE_GONE: Text = {
  en: 'A picture in this activity is no longer available. Choose another one.',
  fr: "Une image de cette activité n'est plus disponible. Choisissez-en une autre.",
  ar: 'إحدى صور هذا النشاط لم تعد موجودة. اختر صورة أخرى.',
};
export const BACKGROUND_GONE: Text = {
  en: 'The background is no longer available. The usual one is shown instead.',
  fr: "Le décor n'est plus disponible. Le décor habituel le remplace.",
  ar: 'الخلفية لم تعد موجودة. تظهر الخلفية المعتادة بدلًا منها.',
};
export const CHARACTER_GONE: Text = {
  en: "The character is no longer available. The child's own companion appears instead.",
  fr: "Le personnage n'est plus disponible. Le compagnon de l'enfant le remplace.",
  ar: 'الشخصية لم تعد موجودة. يظهر رفيق الطفل بدلًا منها.',
};

export const COPY: Text = { en: 'copy', fr: 'copie', ar: 'نُسْخَة' };
export const LESSON: Text = { en: 'Lesson', fr: 'Leçon', ar: 'دَرْس' };
export const MY_LESSON: Text = { en: 'My lesson', fr: 'Ma leçon', ar: 'دَرْسِي' };

/** Between a name and what it is about. French sets a no-break space before the colon. */
export const COLON: Text = { en: ': ', fr: '\u00A0: ', ar: ': ' };

/** `base` with the texts of `top` wherever `top` has one. */
export function overlay(base: LocalizedText, top: LocalizedText | null | undefined): LocalizedText {
  const out = { ...base };
  for (const lang of LANGS) if (hasText(top, lang)) out[lang] = top![lang];
  return out;
}
