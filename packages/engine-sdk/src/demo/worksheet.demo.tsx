import { pickText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { text } from '../harness/demoContent.ts';
import { FitPieces } from '../layout/PieceGrid.tsx';
import { useLibrary } from '../library/context.tsx';
import { WorksheetProvider } from '../worksheet/context.tsx';
import { AnswerBox, CutCards, CutLine, PictureBox, TickCircle, WritingLine } from '../worksheet/parts.tsx';
import { ExercisePages, WorksheetPage } from '../worksheet/WorksheetPage.tsx';
import { DemoFrame, demoLang } from './frame.tsx';

const answers = new URLSearchParams(location.search).has('answers');
const say = (en: string, fr: string, ar: string) => pickText(text(en, fr, ar), demoLang);

const Paper = ({ children }: { children: React.ReactNode }) => (
  <DemoFrame className="min-h-screen bg-slate-light p-6 print:p-0">
    <WorksheetProvider title={say('All kinds of things', 'Un peu de tout', 'مِنْ كُلِّ شَيْءٍ قَلِيلٌ')} answers={answers}>
      {children}
    </WorksheetProvider>
  </DemoFrame>
);

const ANIMALS = ['cow', 'sheep', 'horse', 'hen', 'duck', 'lion', 'zebra'];

/** Write the word, or trace it. */
function Words() {
  const { t } = useLocale();
  const library = useLibrary();
  return (
    <ExercisePages items={ANIMALS} perPage={5} instruction={say('Write the names of the animals.', 'Écris le nom des animaux.', 'نَكْتُبُ أَسْمَاءَ الْحَيَوَانَاتِ.')}>
      {(id, i) => (
        <>
          <PictureBox resource={library.resource(id)} size={32} />
          <WritingLine trace={i < 2}>{t(library.resource(id)?.name)}</WritingLine>
        </>
      )}
    </ExercisePages>
  );
}

/** Count and write the number, or tick the right one. */
function Counting() {
  const { n } = useLocale();
  const library = useLibrary();
  const groups = [['apple', 7], ['star', 12], ['fish', 4], ['sun', 30]] as const;
  return (
    <ExercisePages items={groups} perPage={4} instruction={say('How many are there?', 'Combien y en a-t-il ?', 'كَمِ الْعَدَدُ؟')}>
      {([id, count], i) => (
        <>
          <FitPieces count={count} gap={4} max={90}>
            {Array.from({ length: count }, (_, k) => <PictureBox key={k} resource={library.resource(id)} plain />)}
          </FitPieces>
          {i < 2 ? (
            <AnswerBox size={24}>{n(count)}</AnswerBox>
          ) : (
            [count - 1, count, count + 2].map((choice) => (
              <span key={choice} className="flex flex-col items-center gap-2 text-[9mm]/none font-semibold">
                {n(choice)}
                <TickCircle right={choice === count} />
              </span>
            ))
          )}
        </>
      )}
    </ExercisePages>
  );
}

/** Cut out and glue, above and below a line. */
function Cutting() {
  const library = useLibrary();
  return (
    <WorksheetPage instruction={say('Cut out the pictures and glue them in the right order.', 'Découpe les images et colle-les dans le bon ordre.', 'قُصَّ الصُّوَرَ وَأَلْصِقْهَا بِالتَّرْتِيبِ الصَّحِيحِ.')}>
      <div className="flex flex-1 items-center justify-center gap-2">
        {['apple', 'banana', 'apple', null, 'apple', null].map((id, i) =>
          id ? <PictureBox key={i} resource={library.resource(id)} size={27} /> : <AnswerBox key={i} size={27} glue><PictureBox resource={library.resource('banana')} plain /></AnswerBox>,
        )}
      </div>
      <CutLine />
      <CutCards max={44}>
        {['pear', 'banana', 'cherry', 'lemon', 'strawberry', 'banana', 'apple'].map((id, i) => <PictureBox key={i} resource={library.resource(id)} showName plain />)}
        <PictureBox resource={library.resource('pineapple')} silhouette plain />
      </CutCards>
    </WorksheetPage>
  );
}

/** Add `&answers=1` for the copy of the teacher. */
export function Sheets() {
  return (
    <Paper>
      <Words />
      <Counting />
      <Cutting />
    </Paper>
  );
}
