// The teacher's own questions, one list for each language.
import type { ContentEditorProps } from '@zero1/engine-sdk';
import { defineStrings, useT } from '@zero1/i18n';
import { LinesField } from '@zero1/ui';
import { OWN, problemsIn } from './lines.ts';
import type { QuizConfig } from './logic.ts';

const S = defineStrings('quiz.editor', {
  own: { en: 'Your questions', fr: 'Vos questions', ar: 'أسئلتك' },
  help: {
    en: 'One question in each line: the question, “=”, the right answer, and then other answers with “/” between them. The game mixes the answers.',
    fr: 'Une question par ligne : la question, « = », la bonne réponse, puis d’autres réponses séparées par « / ». Le jeu mélange les réponses.',
    ar: 'سؤال واحد في كل سطر: السؤال، ثم علامة "="، ثم الجواب الصحيح، ثم أجوبة أخرى تفصل بينها علامة "/". تخلط اللعبة الأجوبة.',
  },
  example: {
    en: 'What is the capital of Lebanon? = Beirut / Paris / Cairo\nHow much is 7 + 5? = 12 / 11 / 13 / 75',
    fr: 'Quelle est la capitale du Liban ? = Beyrouth / Paris / Le Caire\nCombien font 7 + 5 ? = 12 / 11 / 13 / 75',
    ar: 'ما عاصمة لبنان؟ = بيروت / باريس / القاهرة\nكم يساوي 7 + 5؟ = 12 / 11 / 13 / 75',
  },
});

export function Editor({ config, onChange, contentLang }: ContentEditorProps<QuizConfig>) {
  const t = useT();
  if (config.mode !== 'own') return null;
  const problems = problemsIn(config.own[contentLang]);
  return (
    <LinesField
      key={contentLang}
      label={t(S.own)}
      help={t(S.help)}
      error={problems.length > 0 ? t(problems[0]) : undefined}
      placeholder={S.example[contentLang]}
      lang={contentLang}
      dir={contentLang === 'ar' ? 'rtl' : 'ltr'}
      rows={10}
      lines={OWN.questions}
      letters={OWN.letters}
      value={config.own[contentLang]}
      onChange={(lines) => onChange({ ...config, own: { ...config.own, [contentLang]: lines } }, 'own')}
    />
  );
}
