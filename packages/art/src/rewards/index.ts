import badges from './badges.ts';
import room from './room.ts';
import wearables from './wearables.ts';

/** Every drawing a reward can use: 512 by 512, transparent, by the key that the catalogue calls `art`. */
const DRAWINGS: Readonly<Record<string, () => string>> = { ...badges, ...room, ...wearables };
export const REWARD_ART_IDS: readonly string[] = Object.keys(DRAWINGS);

const made = new Map<string, string>();
/** The drawing of a reward. An unknown key gives the first badge, so a reward never stays without a picture. */
export function rewardSvg(id: string): string {
  let svg = made.get(id);
  if (svg === undefined) {
    svg = (DRAWINGS[id] ?? DRAWINGS['badge-first-steps'])?.() ?? '';
    made.set(id, svg);
  }
  return svg;
}
