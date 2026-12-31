import { useState } from 'react';
import { demoFile, demoResource, StageHarness, createDemoLibrary } from '@zero1/engine-sdk/harness.ts';
import { LibraryProvider } from '@zero1/engine-sdk';
import { LocaleProvider } from '@zero1/i18n';
import { Editor } from './Editor.tsx';
import { robotGrid, zRobotConfig, type RobotConfig } from './logic.ts';
import { view } from './view.ts';

type Demo = Parameters<typeof StageHarness>[0];
const demo = (config: object, more: Partial<Demo> = {}) => () => <StageHarness view={view} logic={robotGrid} config={config} {...more} />;

const PICTURES = { robotId: 'robot', goalId: 'house', wallIds: ['tree', 'flower', 'cow'], itemId: 'apple' };
const LIBRARY = ['robot', 'house', 'tree', 'flower', 'cow', 'apple'];

/** Every template. */
export const Game = demo({ levels: { 1: { control: 'arrows', cols: 4, rows: 3, walls: 1, items: 0 }, 2: { control: 'arrows', cols: 5, rows: 3, walls: 2, items: 0 }, 3: { control: 'arrows', repeat: false, cols: 5, rows: 4, walls: 3, items: 1 } } });
export const Maze = demo({ levels: { 1: { control: 'arrows', cols: 5, rows: 4, walls: 9 }, 2: { control: 'turns', cols: 5, rows: 4, walls: 9, items: 1 }, 3: { control: 'turns', repeat: false, cols: 7, rows: 5, walls: 16, items: 1 } } }, { background: 'bg-forest' });
export const Loops = demo({ levels: { 1: { control: 'arrows', repeat: true, cols: 5, rows: 4, walls: 2 }, 2: { control: 'arrows', repeat: true, cols: 6, rows: 5, walls: 4 }, 3: { control: 'turns', repeat: true, cols: 6, rows: 5, walls: 6, items: 1 } } });
export const Debug = demo({ mode: 'debug' });
/** Orders that are given. The numbers are those of the templates. */
export const Read = demo({ mode: 'read', levels: { 1: { cols: 4, rows: 3, walls: 2, items: 1, orders: 5, rounds: 5 }, 2: { cols: 5, rows: 4, walls: 4, items: 0, orders: 8, rounds: 5 }, 3: { cols: 6, rows: 5, walls: 6, items: 0, orders: 11, rounds: 5 } } });
export const ReadTurns = demo({ mode: 'read-turns', levels: { 1: { cols: 4, rows: 3, walls: 1, items: 1, orders: 6, rounds: 5 }, 2: { cols: 5, rows: 4, walls: 3, items: 0, orders: 9, rounds: 5 }, 3: { cols: 6, rows: 5, walls: 6, items: 0, orders: 12, rounds: 5 } } });
export const ReadPictures = demo({ ...PICTURES, mode: 'read', levels: { 1: { walls: 4, items: 1 } } }, { background: 'bg-farm', resources: ['robot', 'house', 'tree', 'flower', 'cow', 'apple'] });
export const Wheel = demo({ mode: 'loop', levels: { 1: { control: 'arrows', cols: 5, rows: 4, walls: 3, slots: 2, turning: 'given', rounds: 5 }, 2: { control: 'turns', cols: 6, rows: 5, walls: 4, slots: 4, turning: 'set', rounds: 5 }, 3: { control: 'turns', cols: 6, rows: 5, walls: 7, slots: 3, turning: 'until', rounds: 5 } } });

export const Pictures = demo({ ...PICTURES, levels: { 1: { walls: 4, items: 1 } } }, { background: 'bg-farm', resources: LIBRARY });
/** The largest board and the most of everything. */
const HUGE = { cols: 8, rows: 6, walls: 16, items: 3, rounds: 3 };
export const Biggest = demo({ levels: { 1: { ...HUGE, control: 'arrows' }, 2: { ...HUGE, control: 'turns', repeat: false }, 3: { ...HUGE, repeat: true } } });
export const Smallest = demo({ levels: { 1: { cols: 3, rows: 2, walls: 0 }, 2: { cols: 3, rows: 2, walls: 0, items: 0, control: 'turns' }, 3: { cols: 3, rows: 2, walls: 0, items: 0, control: 'turns' } } });
/** A long way that a teacher drew. */
const SNAKE = {
  cols: 8, rows: 6, start: { x: 0, y: 0, dir: 'right' }, goal: { x: 0, y: 5 }, items: [{ x: 7, y: 1 }, { x: 0, y: 3 }],
  walls: [0, 1, 2, 3, 4, 5, 6].map((x) => ({ x, y: 1 })).concat([1, 2, 3, 4, 5, 6, 7].map((x) => ({ x, y: 3 }))),
};
export const Drawn = demo({ maps: [{ ...SNAKE, level: 1 }, { ...SNAKE, level: 2 }, { ...SNAKE, level: 3 }], levels: { 1: { control: 'arrows' }, 2: { control: 'turns' }, 3: { control: 'turns', repeat: true } } });

/** A small map that never changes: robot-grid.drive.mjs knows the way. */
const KNOWN = { cols: 3, rows: 2, start: { x: 0, y: 1, dir: 'up' }, goal: { x: 2, y: 0 }, walls: [{ x: 1, y: 1 }] };
export const Known = demo({ maps: [1, 2, 3].map((level) => ({ ...KNOWN, level })) });

const lost = (id: string) => demoResource({ id, name: { en: id, fr: id, ar: id }, image: demoFile(`/art/objects/${id}-gone.svg`) });
export const Missing = demo({ ...PICTURES, levels: { 1: { walls: 3, items: 1 } } }, { resources: [lost('robot'), lost('house'), lost('tree'), 'flower', 'cow', lost('apple')] });

function EditorDemo({ width }: { width: number }) {
  const [config, setConfig] = useState<RobotConfig>(() => zRobotConfig.parse({ ...PICTURES, wallIds: ['tree', 'flower'], maps: [{ ...SNAKE, level: 1 }] }));
  const [library] = useState(() => createDemoLibrary(LIBRARY));
  const lang = (document.documentElement.lang || 'en') as 'en';
  return (
    <LocaleProvider lang={lang}>
      <LibraryProvider library={library}>
        <main style={{ width, margin: '1rem auto', padding: '0.75rem', background: 'var(--color-white)' }}>
          <Editor config={config} onChange={setConfig} library={library} lang={lang} contentLang={lang} difficulty={1} pick={async () => null} />
        </main>
      </LibraryProvider>
    </LocaleProvider>
  );
}
export const EditorNarrow = () => <EditorDemo width={340} />;
export const EditorWide = () => <EditorDemo width={700} />;
