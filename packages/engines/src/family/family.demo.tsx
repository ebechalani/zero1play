import { createRng } from '@zero1/core';
import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { inventFamily, KINDS, type Size } from './families.ts';
import { Face } from './Face.tsx';
import { family } from './logic.ts';
import { STYLES } from './looks.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={family} background="bg-city" config={{}} />;
export const Find = () => <StageHarness view={view} logic={family} background="bg-city" config={{ mode: 'find' }} />;
export const OneParent = () => <StageHarness view={view} logic={family} background="bg-city" config={{ families: ['one'] }} />;
export const Half = () => <StageHarness view={view} logic={family} background="bg-city" config={{ families: ['half'] }} />;
export const Grandparents = () => <StageHarness view={view} logic={family} background="bg-city" config={{ families: ['grandparents'] }} />;

/** All parts of the faces, and people as they come. */
export const Faces = () => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: 16, background: '#7fc96b' }}>
    {(Object.keys(STYLES) as (keyof typeof STYLES)[]).flatMap((age) =>
      (['f', 'm'] as const).flatMap((sex) =>
        STYLES[age][sex].map((style, i) => (
          <Face key={age + sex + style} size={112} someone={{ sex, age, look: { style, skin: (i * 2 + 1) % 6, hair: age === 'great' ? 6 : age === 'old' ? 5 : (i * 2 + 1) % 6 > 3 ? 0 : i % 5, wear: i % 8, ...(i % 3 === 2 && age !== 'baby' ? { glasses: true as const } : {}), ...(sex === 'm' && age !== 'child' && age !== 'baby' && i % 2 ? { beard: i % 4 === 1 ? ('full' as const) : ('moustache' as const) } : {}) } }} back={(['h', 'm', 'f'] as const)[i % 3]} />
        )),
      ),
    )}
    {KINDS.flatMap((kind, k) => (['wide', 'great'] as Size[]).flatMap((size) => inventFamily(kind, size, createRng(k + 3), false))).map((someone, i) => <Face key={i} size={80} someone={someone} mood={i % 3 === 0 ? 'laugh' : 'smile'} />)}
  </div>
);
