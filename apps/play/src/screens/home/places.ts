import type { HomePlaceId } from '@zero1/art';
import type { SfxName } from '@zero1/audio';
import type { Phrase } from '@zero1/i18n';
import { paths } from '../../app/paths.ts';
import { K as PACKS } from '../packs/strings.ts';
import { K } from './strings.ts';

export type PlaceId = 'play' | 'create' | 'activities' | 'packs' | 'world';

interface Place {
  drawing: HomePlaceId;
  name: Phrase;
  /** What Zero says about it. */
  says: Phrase;
  to: string;
  sound: SfxName;
}

/** The five ways out of the home screen, in the order in which Zero shows them. */
export const PLACES: Record<PlaceId, Place> = {
  play: { drawing: 'play', name: PACKS.play, says: K.playSays, to: paths.worlds, sound: 'win' },
  create: { drawing: 'workshop', name: K.create, says: K.createSays, to: paths.create, sound: 'open' },
  activities: { drawing: 'treasure', name: K.activities, says: K.activitiesSays, to: paths.activities, sound: 'open' },
  packs: { drawing: 'parcel', name: PACKS.title, says: K.packsSays, to: paths.packs, sound: 'whoosh' },
  world: { drawing: 'house', name: K.world, says: K.worldSays, to: paths.me, sound: 'open' },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
