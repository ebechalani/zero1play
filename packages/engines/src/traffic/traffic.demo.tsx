import { Drawing } from '@zero1/art';
import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import type { Heading } from './chassis.ts';
import { traffic } from './logic.ts';
import { isLong, MODELS, vehiclePicture, type Model, type PaintName } from './vehicles.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={traffic} config={{}} />;
export const Beach = () => <StageHarness view={view} logic={traffic} config={{ around: 'beach' }} />;
export const City = () => <StageHarness view={view} logic={traffic} config={{ around: 'city' }} />;

const LOOK: Record<Model, PaintName> = {
  taxi: 'red', smallCar: 'blue', beetle: 'leaf', cabrio: 'turquoise', pickup: 'sky', van: 'turquoise', iceCream: 'pink',
  bus: 'yellow', fireEngine: 'fire', ballLorry: 'purple', timberLorry: 'leaf', milkLorry: 'blue',
};
const Row = ({ headings, long, place }: { headings: Heading[]; long: boolean; place: number }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: place * 0.1 }}>
    {(Object.keys(MODELS) as Model[]).filter((model) => isLong(model) === long).flatMap((model) =>
      headings.map((heading) => {
        const [length, width] = [(long ? 3.2 : 2.2) * place, 1.2 * place];
        const isLying = heading === 'left' || heading === 'right';
        return <Drawing key={model + heading} svg={vehiclePicture(model, LOOK[model], heading)} style={{ width: isLying ? length : width, height: isLying ? width : length }} />;
      }),
    )}
  </div>
);
/** All vehicles, to look at them. */
export const Fleet = () => (
  <main style={{ background: '#7380BE', padding: 16, minHeight: '100vh', display: 'grid', gap: 8, alignContent: 'start' }}>
    <Row headings={['right']} long={false} place={92} />
    <Row headings={['down', 'up']} long={false} place={74} />
    <Row headings={['right']} long place={92} />
    <Row headings={['up', 'down']} long place={64} />
  </main>
);
