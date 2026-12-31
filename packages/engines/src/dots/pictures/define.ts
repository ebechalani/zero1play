import type { Art } from '@zero1/art/kit.ts';

/** Where the picture is at home. The board turns into this place when the picture appears. */
export type SceneName = 'meadow' | 'snow' | 'water' | 'deep' | 'sky' | 'space' | 'party';

export interface DotPicture {
  /** Size of the sheet that it is drawn on. */
  width: number;
  height: number;
  /** The dots in their order, clockwise: see `readDots`. */
  dots: string;
  scene: SceneName;
  /** What it stands on or swims in is at this height. */
  foot?: number;
  /** What paper shows from the beginning, between the dots: eyes, windows, wheels. Afterwards there is something to colour in. */
  inside: string;
  /** The finished picture. `line` is the closed line through all the dots, with soft corners. */
  draw(a: Art, line: string): void;
}
