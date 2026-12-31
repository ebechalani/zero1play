// Two letters that make one sound together, and the long vowels of Arabic.
import type { Lang } from '@zero1/core';

interface Sound {
  /** What stands on the sign. */
  sign: string;
  /** Where it is written and heard. In Arabic a word comes here with all its vowel marks. */
  is: RegExp;
  /** Words that are left out: the letters sound different there, or the sound is written differently. */
  unsure?: RegExp;
}

export const SOUNDS: Record<Lang, readonly Sound[]> = {
  en: [
    { sign: 'sh', is: /sh/ },
    { sign: 'ch', is: /ch/, unsure: /chr|chorus|choir|chute|chine|chef|ache|school|stomach/ },
    { sign: 'th', is: /th/ },
    { sign: 'ee', is: /ee/, unsure: /eer|ea/ },
    { sign: 'oo', is: /oo/, unsure: /ook|oor|foot|good|wood|wool|ew|ue|ute/ },
    { sign: 'ai', is: /ai/, unsure: /air|ay|ey|aid/ },
    { sign: 'ck', is: /ck/ },
    { sign: 'ph', is: /ph/, unsure: /ph[eo]r/ },
  ],
  fr: [
    { sign: 'ou', is: /ou/, unsure: /ou[eiïèéâ]|aoû/ },
    { sign: 'ch', is: /ch/, unsure: /ch[lrt]|sh|orch|sch/ },
    { sign: 'on', is: /on(?![aeiouyàâéèêëîïôûhnm])/, unsure: /on[aeiouyàâéèêëîïôûhnm]|om[bp]/ },
    { sign: 'an', is: /an(?![aeiouyàâéèêëîïôûhn])/, unsure: /an[aeiouyàâéèêëîïôûhn]|am[bp]|e[nm]/ },
    { sign: 'in', is: /in(?![aeiouyàâéèêëîïôûhn])/, unsure: /in[aeiouyàâéèêëîïôûhn]|[iy]m[bp]|[ae]in|en|un/ },
    { sign: 'oi', is: /oi/, unsure: /oin|oign|oy|oe|oê/ },
    { sign: 'eau', is: /eau/, unsure: /[^e]au|ô|os?$|ot$/ },
    { sign: 'gn', is: /gn/ },
  ],
  ar: [
    { sign: 'ـُو', is: /\u064F\u0651?و(?![\u064B-\u0652])/ },
    { sign: 'ـِي', is: /\u0650\u0651?ي(?![\u064B-\u0652])/, unsure: /\u0650ي\u0651/ },
    { sign: 'ـَا', is: /\u064E\u0651?ا/, unsure: /آ|ى|هٰ/ },
  ],
};
