import { draw, type Art } from '../../art/src/kit.ts';

/** One picture of the library. The id is also the resource id. */
export interface Drawing {
  id: string;
  width: number;
  height: number;
  svg(): string;
}

/** A 512 by 512 object with a transparent background and no ground shadow. */
export function object(id: string, content: (a: Art) => void): Drawing {
  return { id, width: 512, height: 512, svg: () => draw(id, content, 512, 512) };
}

/** A 1600 by 900 scene. The centre stays calm, because games are played there. */
export function background(id: string, content: (a: Art) => void): Drawing {
  return { id, width: 1600, height: 900, svg: () => draw(id, content, 1600, 900) };
}
