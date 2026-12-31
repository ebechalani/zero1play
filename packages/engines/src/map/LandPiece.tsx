import type { ComponentProps } from 'react';
import { outlineOf, portraitOf } from './maps.ts';
import { VinylLand } from './VinylLand.tsx';

/** A land of one of the maps; with a `box` it lies on the map itself. */
export function LandPiece({ map, id, box, ...rest }: { map: string; id: string } & Omit<ComponentProps<typeof VinylLand>, 'land'>) {
  return <VinylLand land={box ? outlineOf(map).land(id) : portraitOf(map, id)} box={box} {...rest} />;
}
