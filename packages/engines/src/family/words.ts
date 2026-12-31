import { defineStrings } from '@zero1/i18n';
import { FORMS } from './forms.ts';

/** `WORDS.my['aunt-f']` is "my aunt", "ma tante", "خَالَتِي". The form `of` needs a `{name}`. */
export const WORDS = {
  my: defineStrings('family.my', FORMS.my),
  her: defineStrings('family.her', FORMS.her),
  his: defineStrings('family.his', FORMS.his),
  of: defineStrings('family.of', FORMS.of),
};
