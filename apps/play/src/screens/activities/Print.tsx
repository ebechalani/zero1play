import { Suspense, use, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Mascot } from '@zero1/art';
import { ActivityUnplayable, LANG_INFO, planActivity, type Activity, type Difficulty, type Lang, type PlannedActivity } from '@zero1/core';
import { WorksheetProvider } from '@zero1/engine-sdk';
import { loadEngineView } from '@zero1/engines/views.ts';
import { defineStrings, LEVEL_NAMES, LEVELS, LocaleProvider, useLocale } from '@zero1/i18n';
import { instructionOf, langFor } from '@zero1/player';
import { useApp, usePlayLang, useSettings } from '@zero1/runtime';
import { Button, EmptyState, NumberField, Segmented, Spinner, Toggle } from '@zero1/ui';
import { useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { useActivity, useLibraryContent } from '../../parts/activities.ts';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { S as MINE } from './strings.ts';
import './print.css';

const S = defineStrings('app.print', {
  title: { en: 'Worksheet', fr: 'Fiche', ar: 'ورقة عمل' },
  print: { en: 'Print', fr: 'Imprimer', ar: 'طباعة' },
  level: { en: 'Level', fr: 'Niveau', ar: 'المستوى' },
  language: { en: 'Language', fr: 'Langue', ar: 'اللغة' },
  exercises: { en: 'Exercises', fr: 'Exercices', ar: 'التمارين' },
  answers: { en: 'Add the answers', fr: 'Ajouter le corrigé', ar: 'إضافة الإجابات' },
  answersHelp: { en: 'On pages of their own, for you.', fr: 'Sur des pages à part, pour vous.', ar: 'على صفحات منفصلة لك.' },
  others: { en: 'Other exercises', fr: 'D’autres exercices', ar: 'تمارين أخرى' },
  paper: { en: 'A4, upright. Black and white is enough.', fr: 'A4, en portrait. Le noir et blanc suffit.', ar: 'A4 عمودي. يكفي الأبيض والأسود.' },
  onTablet: { en: 'Tablets cannot print from here. Save the activity as a file and print it on a computer.', fr: 'Impossible d’imprimer depuis une tablette. Enregistrez l’activité dans un fichier et imprimez-la sur un ordinateur.', ar: 'لا يمكن الطباعة من الجهاز اللوحي. احفظ النشاط في ملف واطبعه من حاسوب.' },
  nothing: { en: 'There is nothing to print', fr: 'Il n’y a rien à imprimer', ar: 'لا شيء للطباعة' },
  gone: { en: 'This activity is not on this device', fr: 'Cette activité n’est pas sur cet appareil', ar: 'هذا النشاط ليس على هذا الجهاز' },
});

/** An activity on paper. */
export function Screen() {
  const { activityId = '' } = useParams();
  const { t } = useLocale();
  const goBack = useGoBack(paths.activities);
  const activity = useActivity(activityId);
  useMusic(null);
  if (activity) return <Worksheet key={activity.id} activity={activity} onBack={(origin) => void goBack(origin)} />;
  return (
    <ToolPage title={t(S.title)} onBack={(origin) => void goBack(origin)}>
      <EmptyState illustration={<Mascot who="zero" expression="thinking" />} title={t(S.gone)} />
    </ToolPage>
  );
}

function Worksheet({ activity, onBack }: { activity: Activity; onBack(origin: Element): void }) {
  const app = useApp();
  const library = useLibraryContent();
  const { t } = useLocale();
  const numerals = useSettings((settings) => settings.numerals);
  const [lang, setLang] = useState<Lang>(langFor(activity, usePlayLang()));
  const [level, setLevel] = useState<Difficulty>(activity.difficulty);
  const [count, setCount] = useState<number | null>(null);
  const [answers, setAnswers] = useState(false);
  const [seed, setSeed] = useState(1);
  const pages = useRef<HTMLDivElement>(null);
  const { revision } = library;

  const planned = useMemo<PlannedActivity | null>(() => {
    try {
      const wanted = { ...activity, rules: { ...activity.rules, rounds: count ?? activity.rules.rounds } };
      return planActivity(wanted, app.engines, library, { lang, numerals, difficulty: level, seed });
    } catch (error) {
      if (error instanceof ActivityUnplayable) return null;
      throw error;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
  }, [activity, app, library, revision, lang, numerals, level, count, seed]);

  const print = async () => {
    // A picture that is still on its way would be missing on the paper.
    await Promise.all([...pages.current!.querySelectorAll('img')].map((image) => image.decode().catch(() => {})));
    window.print();
  };
  const canPrint = app.platform.kind !== 'mobile';
  const isEmpty = !planned || planned.rounds.length === 0;
  return (
    <ToolPage
      title={t(activity.title) || t(MINE.noTitle)}
      onBack={onBack}
      actions={
        canPrint && (
          <Button variant="primary" size="lg" icon="print" disabled={isEmpty} onClick={() => void print()}>
            {t(S.print)}
          </Button>
        )
      }
    >
      <div className="print">
        <aside className="print-options">
          <Segmented label={t(S.level)} value={String(level)} onChange={(value) => setLevel(Number(value) as Difficulty)} options={LEVELS.map((one) => ({ value: String(one), label: t(LEVEL_NAMES[one]) }))} />
          {activity.languages.length > 1 && (
            <Segmented label={t(S.language)} value={lang} onChange={(value: Lang) => setLang(value)} options={activity.languages.map((one) => ({ value: one, label: LANG_INFO[one].nativeName }))} />
          )}
          {!isEmpty && <NumberField label={t(S.exercises)} min={1} max={20} value={planned.rounds.length} onChange={setCount} />}
          <Toggle row label={t(S.answers)} help={t(S.answersHelp)} checked={answers} onChange={setAnswers} />
          <Button icon="refresh" onClick={() => setSeed(seed + 1)}>
            {t(S.others)}
          </Button>
          <p>{t(canPrint ? S.paper : S.onTablet)}</p>
        </aside>
        <div className="print-pages" ref={pages} role="region" aria-label={t(S.title)} tabIndex={0} lang={lang} dir={LANG_INFO[lang].dir}>
          {isEmpty ? (
            <EmptyState illustration={<Mascot who="one" expression="thinking" />} title={t(S.nothing)} />
          ) : (
            <LocaleProvider lang={lang}>
              <Suspense fallback={<Spinner />}>
                <Pages activity={activity} planned={planned} level={level} answers={false} />
                {answers && <Pages activity={activity} planned={planned} level={level} answers />}
              </Suspense>
            </LocaleProvider>
          )}
        </div>
      </div>
    </ToolPage>
  );
}

function Pages({ activity, planned: { config, rounds }, level, answers }: { activity: Activity; planned: PlannedActivity; level: Difficulty; answers: boolean }) {
  const { Worksheet: Exercises } = use(loadEngineView(activity.engine.id));
  const { lang, dir, numerals, t } = useLocale();
  const library = useLibraryContent();
  const env = { lang, dir, numerals, difficulty: level, catalog: library.catalog, resource: (id: string) => library.resource(id) ?? activity.snapshots.find((resource) => resource.id === id) };
  return (
    <WorksheetProvider title={t(activity.title)} instruction={t(instructionOf(activity, config, lang))} answers={answers}>
      <Exercises config={config} rounds={rounds} env={env} answers={answers} />
    </WorksheetProvider>
  );
}
