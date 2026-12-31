import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { ColorPicture } from './ColorPicture.tsx';
import { exampleOf } from './fields.ts';
import { paint } from './logic.ts';
import { PICTURES } from './pictures/index.ts';
import { view } from './view.ts';

type Demo = Parameters<typeof StageHarness>[0];
const demo = (config: object, more: Partial<Demo> = {}) => () => <StageHarness view={view} logic={paint} config={config} background="bg-studio" {...more} />;

const FROM_LIBRARY = ['cow', 'sheep', 'horse', 'lion', 'apple', 'banana', 'pear', 'sun', 'moon', 'cloud'];

export const Game = demo({});
export const Stamps = demo({ stampIds: FROM_LIBRARY, sceneIds: ['bg-farm', 'bg-space'] }, { resources: [...FROM_LIBRARY, 'bg-farm', 'bg-space'] });
export const Scene = demo({ stampIds: FROM_LIBRARY, sceneIds: ['bg-farm', 'bg-space'], paper: 'scene' }, { resources: [...FROM_LIBRARY, 'bg-farm', 'bg-space'] });
export const ColorIn = demo({ mode: 'color-in' });
export const Mirror = demo({ mode: 'mirror' });
export const Wheels = demo({ mode: 'wheels' });
/** Two paintings, one after another. */
export const Two = demo({ levels: { 1: { rounds: 2 }, 2: { rounds: 2 }, 3: { rounds: 2 } } });

/** Every picture to colour in, as an example and empty: `&from=0` shows the first ones. */
export function Album() {
  const from = Number(new URLSearchParams(location.search).get('from')) || 0;
  return (
    <main style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, padding: 12, background: '#fff' }}>
      {Object.entries(PICTURES).slice(from, from + 4).flatMap(([id, picture]) => [
        <ColorPicture key={id} picture={picture} paints={exampleOf(picture)} />,
        <ColorPicture key={`${id}-empty`} picture={picture} paints={new Map()} />,
      ])}
    </main>
  );
}
