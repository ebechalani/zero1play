import { actions } from './actions.ts';
import { commands } from './commands.ts';
import { games } from './games.ts';
import { media } from './media.ts';
import type { Drawing } from './parts.ts';
import { places } from './places.ts';
import { tools } from './tools.ts';

const all = { ...actions, ...media, ...places, ...tools, ...commands, ...games };

export type IconName = keyof typeof all;
export const ICON_NAMES = Object.keys(all) as IconName[];

const finished = new Map<IconName, Drawing>();

/** An icon is worked out the first time it is shown. All of them at once would hold up the start on a slow tablet. */
export function drawing(name: IconName): Drawing {
  let picture = finished.get(name);
  if (!picture) finished.set(name, (picture = all[name]()));
  return picture;
}
