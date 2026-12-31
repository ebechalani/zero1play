import { useState } from 'react';
import { CATALOG } from '@zero1/content/catalog/index.ts';
import { CORE_RESOURCES, toResource } from '@zero1/content/resources/index.ts';
import { zCatalog, type FileRef, type Lang } from '@zero1/core';
import { StageHarness, createDemoLibrary, demoFile } from '@zero1/engine-sdk/harness.ts';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '@zero1/ui';
import { Editor } from './Editor.tsx';
import { quiz, zQuizConfig } from './logic.ts';
import { view } from './view.ts';

/** Any picture that the build could have made. */
class ArtFiles extends Map<string, FileRef> {
  override get(name: string) {
    return name.startsWith('sounds/') ? undefined : demoFile(`/art/${name}.svg`);
  }
}
/** The pictures of the real library, because the ready-made questions use many of them. */
const library = createDemoLibrary(CORE_RESOURCES.map((seed) => toResource(seed, new ArtFiles(), '2026-01-01T00:00:00.000Z')), { catalog: zCatalog.parse(CATALOG) });

const game = (config: Record<string, unknown>, background: string) => () => <StageHarness view={view} logic={quiz} resources={library} config={config} background={background} />;
/** The same for all levels. */
const levels = (level: Record<string, unknown>) => ({ 1: level, 2: level, 3: level });

export const Game = game({ mode: 'world' }, 'bg-desert');
/** All questions of a level, in their order. */
export const AllQuestions = game({ mode: 'world', levels: levels({ rounds: 18, answers: 4 }) }, 'bg-valley');
export const Grammar = game({ mode: 'grammar' }, 'bg-forest');
export const AllSentences = game({ mode: 'grammar', levels: levels({ rounds: 16 }) }, 'bg-forest');

const SHORT = ['apple', 'banana', 'orange', 'pear', 'cow', 'horse', 'sheep', 'duck', 'goat', 'lion', 'bear', 'fox', 'sun', 'moon', 'star', 'tree', 'book', 'ball', 'bed', 'key', 'boat', 'train', 'elephant', 'strawberry', 'pineapple', 'helicopter'];
export const Spot = game({ mode: 'spot', items: SHORT }, 'bg-forest');
export const Column = game({ mode: 'spot', direction: 'column', items: SHORT }, 'bg-forest');
export const LongList = game({ mode: 'spot', items: SHORT.slice(-14), levels: levels({ count: 12, asks: 2, pace: 'fast' }) }, 'bg-space');

const OWN = {
  en: ['What is the capital of Lebanon? = Beirut / Paris / Cairo', 'How much is 7 + 5 = ? = 12 / 11 / 13 / 75', 'Yes or no: is a whale a fish? = No / Yes'],
  fr: ['Quelle est la capitale du Liban ? = Beyrouth / Paris / Le Caire', 'Combien font 7 + 5 ? = 12 / 11 / 13 / 75'],
  ar: ['مَا عَاصِمَةُ لُبْنَان؟ = بَيْرُوت / بَارِيس / الْقَاهِرَة'],
};
export const Own = game({ mode: 'own', own: OWN }, 'bg-classroom');
const LONG = 'Here is a long question that a teacher has written on a rainy afternoon, without a thought for the children who read it on a small phone. What now?';
export const Longest = game({ mode: 'own', own: { en: [`${LONG} = Write a shorter question / Use even more complicated words / Go home / Ask for a bigger screen / Nothing / Paint the classroom orange`] }, levels: levels({ answers: 6 }) }, 'bg-classroom');
/** Lines that cannot be used, and only in one language. */
export const Broken = game({ mode: 'own', own: { fr: ['Pas de réponse', 'Une seule ? = oui', 'Bonne ? = oui / non'] } }, 'bg-classroom');

/** Where teachers write: a broken line is explained at once. */
export function Writing() {
  const [config, setConfig] = useState(() => zQuizConfig.parse({ mode: 'own', own: { ...OWN, en: [...OWN.en, 'Which day comes after Monday?'] } }));
  const lang = (document.documentElement.lang || 'en') as Lang;
  return (
    <LocaleProvider lang={lang}>
      <UiProvider>
        <div style={{ width: '26rem', maxWidth: '100%', padding: '1rem' }}>
          <Editor config={config} onChange={setConfig} library={library} lang={lang} difficulty={1} contentLang={lang} pick={() => Promise.resolve([])} />
        </div>
      </UiProvider>
    </LocaleProvider>
  );
}
