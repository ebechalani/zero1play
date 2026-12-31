// The journey of water to name, and the steps of a lock to put in order.
import { AnswerBox, WorksheetPage, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { defineStrings, useLocale } from '@zero1/i18n';
import type { Way } from './lock.ts';
import { lockPlaces } from './lockPlaces.ts';
import { Canal } from './LockScene.tsx';
import type { LabConfig, LabRound } from './logic.ts';
import { LABELS, lockSteps, mixed, waterSteps, waysOf, type Label } from './paper.ts';
import { Paints } from './paint.tsx';
import { WaterPicture } from './WaterPicture.tsx';
import { WORDS } from './strings.ts';
import { PaperWorld } from './World.tsx';
import './paper.css';

const S = defineStrings('lab-paper', {
  number: { en: 'Find each word in the picture and write its number.', fr: 'Cherche chaque mot dans l’image et écris son numéro.', ar: 'نَبْحَثُ عَنْ كُلِّ كَلِمَةٍ فِي الصُّورَةِ وَنَكْتُبُ رَقْمَهَا.' },
  write: { en: 'What is it called? Write the right word beside each number.', fr: 'Comment ça s’appelle ? Écris le bon mot à côté de chaque numéro.', ar: 'مَا اسْمُهُ؟ نَكْتُبُ الْكَلِمَةَ الْمُنَاسِبَةَ بِجَانِبِ كُلِّ رَقْم.' },
  water: { en: 'How does the water travel? Number the sentences in the right order.', fr: 'Comment l’eau voyage-t-elle ? Numérote les phrases dans le bon ordre.', ar: 'كَيْفَ يُسَافِرُ الْمَاء؟ نُرَقِّمُ الْجُمَلَ بِالتَّرْتِيبِ الصَّحِيح.' },
  up: { en: 'The boat goes up. Number the pictures in the right order.', fr: 'Le bateau monte. Numérote les images dans le bon ordre.', ar: 'الْقَارِبُ يَصْعَد. نُرَقِّمُ الصُّوَرَ بِالتَّرْتِيبِ الصَّحِيح.' },
  down: { en: 'The boat goes down. Number the pictures in the right order.', fr: 'Le bateau descend. Numérote les images dans le bon ordre.', ar: 'الْقَارِبُ يَنْزِل. نُرَقِّمُ الصُّوَرَ بِالتَّرْتِيبِ الصَّحِيح.' },
});

const NAMES = defineStrings('lab-paper-names', {
  sea: { en: 'sea', fr: 'mer', ar: 'بَحْر' },
  vapour: { en: 'water vapour', fr: 'vapeur d’eau', ar: 'بُخَارُ الْمَاء' },
  cloud: { en: 'cloud', fr: 'nuage', ar: 'غَيْمَة' },
  rain: { en: 'rain', fr: 'pluie', ar: 'مَطَر' },
  river: { en: 'river', fr: 'rivière', ar: 'نَهْر' },
  tower: { en: 'water tower', fr: 'château d’eau', ar: 'خَزَّانُ الْمَاء' },
  house: { en: 'house', fr: 'maison', ar: 'بَيْت' },
  works: { en: 'sewage works', fr: 'station d’épuration', ar: 'مَحَطَّةُ التَّنْقِيَة' },
}) satisfies Record<Label, unknown>;

export function Worksheet({ config, rounds }: WorksheetProps<LabConfig, LabRound>) {
  return (
    <>
      <Paints />
      {config.scene === 'lock' ? <LockPages ways={waysOf(rounds)} /> : <WaterPages rounds={rounds} />}
    </>
  );
}

function WaterPages({ rounds }: { rounds: readonly LabRound[] }) {
  const { t, n } = useLocale();
  // Whoever still follows the glow may not write whole words yet.
  const isEasy = rounds.some((round) => round.guide);
  const steps = waterSteps(rounds.some((round) => round.scene === 'water' && round.cold));
  const bank = mixed(LABELS.length);
  return (
    <>
      <WorksheetPage instruction={t(isEasy ? S.number : S.write)} page={1} pages={2}>
        <div className="lab-sheet">
          <PaperWorld width={180}>{() => <WaterPicture />}</PaperWorld>
          {!isEasy && (
            <ul className="lab-bank">
              {bank.map((i) => (
                <li key={i}>{t(NAMES[LABELS[i]])}</li>
              ))}
            </ul>
          )}
          <ol className="lab-labels" data-easy={isEasy || undefined}>
            {(isEasy ? bank : LABELS.map((_, i) => i)).map((i) => (
              <li key={i}>
                {isEasy ? <AnswerBox size={14}>{n(i + 1)}</AnswerBox> : <b className="lab-number">{n(i + 1)}</b>}
                {isEasy ? <span>{t(NAMES[LABELS[i]])}</span> : <WritingLine height={8.5}>{t(NAMES[LABELS[i]])}</WritingLine>}
              </li>
            ))}
          </ol>
        </div>
      </WorksheetPage>
      <WorksheetPage instruction={t(S.water)} page={2} pages={2}>
        <ol className="lab-steps">
          {mixed(steps.length).map((i) => (
            <li key={i}>
              {/* A circle has no beginning, so the first one is given. */}
              {i === 0 ? <b className="lab-number">{n(1)}</b> : <AnswerBox size={16}>{n(i + 1)}</AnswerBox>}
              <span>{t(WORDS.water.news[steps[i]])}</span>
            </li>
          ))}
        </ol>
      </WorksheetPage>
    </>
  );
}

function LockPages({ ways }: { ways: Way[] }) {
  const { t, n } = useLocale();
  return ways.map((way, page) => {
    const steps = lockSteps(way);
    const chamber = { scene: 'lock', task: way, guide: false, full: [false], gates: [false, false], boats: [way] } as const;
    return (
      <WorksheetPage key={way} instruction={t(S[way])} page={page + 1} pages={ways.length}>
        <ol className="lab-pictures">
          {mixed(steps.length).map((i) => (
            <li key={i}>
              <PaperWorld width={87}>{(room) => <Canal round={{ ...chamber, full: [...chamber.full], gates: [...chamber.gates], boats: [...chamber.boats] }} state={steps[i].state} room={room} places={lockPlaces(room, 1)} calm />}</PaperWorld>
              <div>
                <AnswerBox size={12}>{n(i + 1)}</AnswerBox>
                <span>{t(WORDS.lock.news[steps[i].news])}</span>
              </div>
            </li>
          ))}
        </ol>
      </WorksheetPage>
    );
  });
}
