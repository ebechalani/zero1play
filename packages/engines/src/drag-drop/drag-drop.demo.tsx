import { useState } from 'react';
import type { Lang, Resource } from '@zero1/core';
import { LibraryProvider, type PickRequest } from '@zero1/engine-sdk';
import { createDemoLibrary, demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '@zero1/ui';
import { Editor } from './Editor.tsx';
import { dragDrop, zDragConfig, type DragConfig } from './logic.ts';
import { view } from './view.ts';

const ANIMALS = ['cow', 'horse', 'hen', 'duck', 'lion', 'elephant', 'giraffe', 'bear', 'owl', 'whale', 'octopus', 'butterfly', 'snail', 'frog'];
const THINGS = [...ANIMALS, 'apple', 'banana', 'strawberry', 'watermelon', 'sun', 'star', 'rainbow', 'flower', 'tree'];

const named = (id: string, en: string, fr: string, ar: string, image = `/art/objects/${id}.svg`) => demoResource({ id, name: { en, fr, ar }, image: demoFile(image) });

/** Pictures that belong together, `a` onto `b`. */
const COUPLES: Resource[] = [
  named('haystack', 'haystack', 'botte de foin', 'كَوْمَةُ قَشّ'),
  named('toothbrush', 'toothbrush', 'brosse à dents', 'فُرْشَاةُ أَسْنَان'),
  named('toothpaste', 'toothpaste', 'dentifrice', 'مَعْجُونُ أَسْنَان'),
  named('soap', 'soap', 'savon', 'صَابُون'),
  named('towel', 'towel', 'serviette', 'مِنْشَفَة'),
  named('key', 'key', 'clé', 'مِفْتَاح'),
  named('padlock', 'padlock', 'cadenas', 'قُفْل'),
  named('socks', 'socks', 'chaussettes', 'جَوَارِب'),
  named('shoe', 'shoe', 'chaussure', 'حِذَاء'),
  named('spoon', 'spoon', 'cuillère', 'مِلْعَقَة'),
  named('cup', 'cup', 'tasse', 'فِنْجَان'),
  named('umbrella', 'umbrella', 'parapluie', 'مِظَلَّة'),
  named('rain', 'rain', 'pluie', 'مَطَر'),
];
const PAIRS = [['milk', 'cow'], ['egg', 'hen'], ['honey', 'bee'], ['haystack', 'horse'], ['toothbrush', 'toothpaste'], ['soap', 'towel'], ['key', 'padlock'], ['socks', 'shoe'], ['spoon', 'cup'], ['umbrella', 'rain'], ['leaf', 'tree'], ['banana', 'monkey']].map(([a, b]) => ({ a, b }));
const PAIRED = ['milk', 'cow', 'egg', 'hen', 'honey', 'bee', 'horse', 'leaf', 'tree', 'banana', named('monkey', 'monkey', 'singe', 'قِرْد'), ...COUPLES];

/** The longest names of the library. */
const LONG = [
  named('gingerbread', 'gingerbread man', 'bonhomme en pain d’épices', 'كَعْكَةُ زَنْجَبِيل'),
  named('stocking', 'Christmas stocking', 'chaussette de Noël', 'جَوْرَبُ الْمِيلَاد'),
  named('globe', 'globe', 'globe terrestre', 'مُجَسَّمُ الْكُرَةِ الْأَرْضِيَّة'),
  named('flag-uae', 'United Arab Emirates', 'Émirats arabes unis', 'الْإِمَارَات'),
  named('flag-usa', 'United States', 'États-Unis', 'الْوِلَايَاتُ الْمُتَّحِدَة'),
  named('light-bulb', 'light bulb', 'ampoule', 'مِصْبَاحٌ كَهْرَبَائِيّ'),
  named('alien', 'alien', 'extraterrestre', 'كَائِنٌ فَضَائِيّ'),
  named('speaker', 'speaker', 'haut-parleur', 'مُكَبِّرُ صَوْت'),
  named('baalbek-temple', 'temple of Baalbek', 'temple de Baalbek', 'مَعْبَدُ بَعْلَبَكّ'),
  named('magnifier', 'magnifying glass', 'loupe', 'عَدَسَةٌ مُكَبِّرَة'),
  named('laptop', 'laptop', 'ordinateur portable', 'حَاسُوبٌ مَحْمُول'),
  named('santa-hat', 'Santa hat', 'bonnet de père Noël', 'قُبَّعَةُ بَابَا نُوِيل'),
];
/** Nobody can tell their shadows apart. */
const ALIKE = [named('flag-france', 'France', 'France', 'فَرَنْسَا'), named('flag-italy', 'Italy', 'Italie', 'إِيطَالِيَا'), named('flag-japan', 'Japan', 'Japon', 'الْيَابَان')];
/** One picture has lost its file. */
const LOST = [named('cow', 'cow', 'vache', 'بَقَرَة', '/art/objects/nowhere.svg'), 'horse', 'lion', 'sun', 'star', 'apple'];

type Levels = Partial<Record<1 | 2 | 3, Partial<DragConfig['levels'][1]>>>;
/** The fewest and the most that a teacher can choose, and something in between. */
const EXTREMES: Levels = { 1: { count: 2, rounds: 3 }, 2: { count: 6, rounds: 3, extra: 1 }, 3: { count: 8, rounds: 3, extra: 3 } };

const game = (config: Partial<Omit<DragConfig, 'levels'>> & { levels?: Levels }, resources: readonly (string | Resource)[], background: string) => {
  const items = resources.map((resource) => (typeof resource === 'string' ? resource : resource.id));
  return () => <StageHarness view={view} logic={dragDrop} config={{ items, ...config }} resources={resources} background={background} />;
};

export const Shadows = game({ mode: 'shadow' }, ANIMALS, 'bg-farm');
export const Pairs = game({ mode: 'pairs', pairs: PAIRS }, PAIRED, 'bg-valley');
export const Words = game({ mode: 'words' }, THINGS, 'bg-forest');

export const ShadowsExtremes = game({ mode: 'shadow', levels: EXTREMES }, THINGS, 'bg-beach');
export const PairsExtremes = game({ mode: 'pairs', pairs: PAIRS, levels: EXTREMES }, PAIRED, 'bg-classroom');
export const WordsExtremes = game({ mode: 'words', levels: EXTREMES }, LONG, 'bg-winter');

export const ShadowOfNothing = game({ mode: 'shadow', levels: EXTREMES }, LOST, 'bg-beach');
export const ShadowsAlike = game({ mode: 'shadow', levels: { 1: { count: 2, rounds: 2, extra: 1 } } }, ALIKE, 'bg-classroom');
export const ShadowsLong = game({ mode: 'shadow', levels: EXTREMES }, LONG, 'bg-winter');

/** The panel of the studio. Its picker takes the next pictures that the game does not use yet. */
function EditorDemo({ width, pairs }: { width: number; pairs: DragConfig['pairs'] }) {
  const lang = (document.documentElement.lang || 'en') as Lang;
  const [library] = useState(() => {
    const library = createDemoLibrary([...PAIRED, ...ANIMALS]);
    for (const { a, b } of PAIRS) library.put({ ...library.resource(a)!, related: [b] });
    return library;
  });
  const [config, setConfig] = useState<DragConfig>(() => zDragConfig.parse({ mode: 'pairs', pairs, items: [...pairs.flatMap(({ a, b }) => [a, b]), 'lion', 'padlock', 'key'] }));
  const pick = async ({ max }: PickRequest) => library.resources().flatMap(({ id }) => (config.items.includes(id) ? [] : id)).slice(0, max);
  return (
    <LocaleProvider lang={lang}>
      <UiProvider>
        <LibraryProvider library={library}>
          <main className="bg-white" style={{ width, margin: '1rem auto', padding: '0.75rem', borderRadius: '1.25rem' }}>
            <Editor config={config} onChange={setConfig} library={library} lang={lang} contentLang={lang} difficulty={1} pick={pick} />
          </main>
        </LibraryProvider>
      </UiProvider>
    </LocaleProvider>
  );
}
export const EditorNarrow = () => <EditorDemo width={340} pairs={PAIRS.slice(0, 5)} />;
export const EditorWide = () => <EditorDemo width={700} pairs={PAIRS.slice(0, 5)} />;
export const EditorEmpty = () => <EditorDemo width={340} pairs={[]} />;
export const EditorProblems = () => <EditorDemo width={340} pairs={[{ a: 'gone', b: 'cow' }, { a: 'hen', b: 'hen' }, { a: 'egg', b: 'hen' }, { a: 'hen', b: 'egg' }]} />;
