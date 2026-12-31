// The teacher's own sentences. As long as there are none, ours are played.
import type { ContentEditorProps } from '@zero1/engine-sdk';
import { defineStrings, useT } from '@zero1/i18n';
import { LinesField } from '@zero1/ui';
import { OWN, type OrderConfig } from './logic.ts';

const S = defineStrings('order.editor', {
  own: { en: 'Your own sentences', fr: 'Vos propres phrases', ar: 'جملك الخاصة' },
  help: {
    en: 'One sentence in each line, with 3 to 10 words. Choose sentences that are right in one order only. Without your own sentences, the game brings its own.',
    fr: 'Une phrase par ligne, de 3 à 10 mots. Choisissez des phrases qui n’ont qu’un seul ordre correct. Sans vos phrases, le jeu apporte les siennes.',
    ar: 'جملة واحدة في كل سطر، من 3 إلى 10 كلمات. اختر جملًا لها ترتيب صحيح واحد فقط. إن لم تكتب جملًا، تستخدم اللعبة جملها.',
  },
});

export function Editor({ config, onChange, contentLang }: ContentEditorProps<OrderConfig>) {
  const t = useT();
  if (config.mode !== 'sentence') return null;
  return (
    <LinesField
      key={contentLang}
      label={t(S.own)}
      help={t(S.help)}
      lang={contentLang}
      dir={contentLang === 'ar' ? 'rtl' : 'ltr'}
      lines={OWN.sentences}
      letters={OWN.letters}
      value={config.own[contentLang]}
      onChange={(lines) => onChange({ ...config, own: { ...config.own, [contentLang]: lines } }, 'own')}
    />
  );
}
