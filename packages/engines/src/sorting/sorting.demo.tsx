import { useState } from 'react';
import type { Lang } from '@zero1/core';
import { LibraryProvider, type PickRequest } from '@zero1/engine-sdk';
import { createDemoLibrary, demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '@zero1/ui';
import { Editor } from './Editor.tsx';
import { BASKET_COLORS, sorting, zSortingConfig, type SortingConfig } from './logic.ts';
import { view } from './view.ts';

const label = (en: string, fr: string, ar: string) => ({ en, fr, ar });
const HOMES = [
  { id: 'farm', label: label('Farm', 'Ferme', 'مَزْرَعَة'), color: '#FF6B6B', iconId: 'tractor', items: ['cow', 'sheep', 'horse', 'hen', 'duck', 'cat'] },
  { id: 'savanna', label: label('Savanna', 'Savane', 'سَافَانَا'), color: '#FBBF24', iconId: 'sun', items: ['lion', 'elephant', 'giraffe', 'zebra', 'monkey', 'crocodile'] },
  { id: 'sea', label: label('Sea', 'Mer', 'بَحْر'), color: '#2563EB', iconId: 'boat', items: ['fish', 'whale', 'dolphin', 'octopus', 'crab', 'turtle'] },
  { id: 'forest', label: label('Forest', 'Forêt', 'غَابَة'), color: '#5CC45A', iconId: 'tree', items: ['bear', 'fox', 'owl', 'rabbit', 'snake', 'butterfly'] },
];
const QUESTION = label('Where do they live?', 'Où vivent-ils ?', 'أَيْنَ تَعِيشُ؟');

type Home = (typeof HOMES)[number];
const configOf = (homes: readonly Home[]) => ({
  question: QUESTION,
  baskets: homes.map(({ id, label, color, iconId }) => ({ id, label, color, iconId })),
  items: homes.flatMap(({ id, items }) => items.map((resourceId) => ({ resourceId, basketId: id }))),
});
const game = (homes: readonly Home[], config: object = {}) => () => (
  <StageHarness
    view={view}
    logic={sorting}
    config={{ ...configOf(homes), ...config }}
    resources={homes.flatMap(({ iconId, items }) => (iconId ? [iconId, ...items] : items))}
    background="bg-farm"
  />
);
/** The same number of pictures on every level, for the extremes that a teacher can choose. */
const always = (count: number) => ({ levels: { 1: { count, rounds: 2 }, 2: { count, rounds: 2 }, 3: { count, rounds: 2 } } });

export const Two = game(HOMES.slice(0, 2));
export const Three = game(HOMES.slice(0, 3));
export const Four = game(HOMES);
export const Fewest = game(HOMES.slice(0, 2).map((home) => ({ ...home, items: home.items.slice(0, 1) })), always(2));
export const Most = game(HOMES, always(16));
export const MostInTwo = game([{ ...HOMES[0], items: HOMES.flatMap(({ items }) => items).slice(0, 15) }, { ...HOMES[1], items: ['lion'] }], always(16));

const LONG = [
  label('Carapace or shell', 'Carapace ou coquille', 'صَدَفَةٌ أَوْ دِرْع'),
  label('Dairy products', 'Produits laitiers', 'أَلْبَانٌ وَأَجْبَان'),
  label('Bread and cereals', 'Pain et céréales', 'خُبْزٌ وَحُبُوب'),
  label('Snow and ice', 'Neige et glace', 'ثَلْجٌ وَجَلِيد'),
];
export const LongNames = game(HOMES.map((home, i) => ({ ...home, label: LONG[i] })));
export const OnlyPictures = game(HOMES.slice(0, 3).map((home) => ({ ...home, label: label('', '', '') })));
export const OnlyNames = game(HOMES.slice(0, 3).map((home) => ({ ...home, iconId: null as unknown as string })));
export const Nothing = game(HOMES.slice(0, 2).map((home) => ({ ...home, label: label('', '', ''), iconId: null as unknown as string })));
export const Six = game([...HOMES, ...HOMES.slice(0, 2).map((home, i) => ({ ...home, id: `more-${i}`, items: [['apple', 'banana'], ['robot', 'rocket']][i] }))].map((home, i) => ({ ...home, color: BASKET_COLORS[i] })), always(12));

/** One picture has lost its file. Another one is no longer in the library, and neither is the one of a basket. */
const LOST = demoResource({ id: 'lost', name: label('Goat', 'Chèvre', 'مَاعِز'), image: demoFile('/art/objects/not-there.svg') });
const LOSSES = [{ ...HOMES[0], iconId: 'gone', items: ['lost', 'gone', 'hen'] }, { ...HOMES[1], iconId: 'lost', items: ['lion', 'zebra'] }];
export const Lost = () => <StageHarness view={view} logic={sorting} config={{ ...configOf(LOSSES), ...always(5) }} resources={['hen', 'lion', 'zebra', LOST]} background="bg-farm" />;

/** The panel of the studio. Its picker takes the next pictures that the game does not use yet. */
function EditorDemo({ width, start }: { width: number; start: object }) {
  const lang = (document.documentElement.lang || 'en') as Lang;
  const [library] = useState(() => createDemoLibrary([...HOMES.flatMap(({ iconId, items }) => [iconId, ...items]), 'apple', 'robot', 'rocket', 'banana', 'house']));
  const [config, setConfig] = useState<SortingConfig>(() => zSortingConfig.parse(start));
  const pick = async ({ max, selected = [] }: PickRequest) => {
    const free = library.resources().flatMap(({ id }) => (config.items.some(({ resourceId }) => resourceId === id) ? [] : id));
    return max === 1 ? free.slice(-1) : [...selected, ...free.slice(0, 2)];
  };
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
export const EditorNarrow = () => <EditorDemo width={340} start={configOf(HOMES)} />;
export const EditorWide = () => <EditorDemo width={700} start={configOf(HOMES)} />;
export const EditorEmpty = () => <EditorDemo width={340} start={{ baskets: [{ id: 'basket-1', label: {} }, { id: 'basket-2', label: {}, color: BASKET_COLORS[1] }] }} />;
export const EditorProblems = () => <EditorDemo width={340} start={{ ...configOf([HOMES[0], { ...HOMES[1], label: label('', '', ''), iconId: null as unknown as string, items: ['gone'] }, { ...HOMES[2], items: [] }]) }} />;
