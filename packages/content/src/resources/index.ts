// All words and facts of the library, one file per group.
import type { CoreGroup, PackGroup } from '../ids.ts';
import fruits from './fruits.ts';
import vegetables from './vegetables.ts';
import food from './food.ts';
import animalsFarm from './animals-farm.ts';
import animalsSmall from './animals-small.ts';
import animalsWild from './animals-wild.ts';
import animalsSea from './animals-sea.ts';
import nature from './nature.ts';
import science from './science.ts';
import body from './body.ts';
import vehicles from './vehicles.ts';
import school from './school.ts';
import toysMusic from './toys-music.ts';
import home from './home.ts';
import clothes from './clothes.ts';
import care from './care.ts';
import feelings from './feelings.ts';
import computers from './computers.ts';
import robots from './robots.ts';
import safety from './safety.ts';
import places from './places.ts';
import creative from './creative.ts';
import shapes from './shapes.ts';
import numbers from './numbers.ts';
import letters from './letters.ts';
import flags from './flags.ts';
import backgrounds from './backgrounds.ts';
import characters from './characters.ts';
import packFarm from './pack-farm.ts';
import packChristmas from './pack-christmas.ts';
import packEaster from './pack-easter.ts';
import packLebanon from './pack-lebanon.ts';
import packSpace from './pack-space.ts';
import type { ResourceSeed } from './define.ts';

const CORE: Record<CoreGroup, ResourceSeed[]> = {
  fruits, vegetables, food, 'animals-farm': animalsFarm, 'animals-small': animalsSmall, 'animals-wild': animalsWild,
  'animals-sea': animalsSea, nature, science, body, vehicles, school, 'toys-music': toysMusic, home, clothes, care, feelings,
  computers, robots, safety, places, creative, shapes, numbers, letters, flags, backgrounds, characters,
};

export const CORE_RESOURCES: ResourceSeed[] = Object.values(CORE).flat();
/** Pictures that only come with a pack. */
export const PACK_RESOURCES: Record<PackGroup, ResourceSeed[]> = {
  'pack-farm': packFarm, 'pack-christmas': packChristmas, 'pack-easter': packEaster, 'pack-lebanon': packLebanon, 'pack-space': packSpace,
};
export { pictureName, toResource, type ResourceSeed } from './define.ts';
