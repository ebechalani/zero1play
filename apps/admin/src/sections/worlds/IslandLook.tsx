import { Img, Island, ISLAND_IDS, type IslandId } from '@zero1/art';
import type { World } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';

/** These islands are drawn for the app and have a fixed place on the map. */
export const isBuiltIn = (id: string): id is IslandId => (ISLAND_IDS as string[]).includes(id);

/** The island of a world as it lies on the map. One without games sleeps in the mist. */
export function IslandLook({ world, isAsleep = false }: { world: Pick<World, 'id' | 'image'>; isAsleep?: boolean }) {
  const { url } = useFileUrl(world.image);
  if (isBuiltIn(world.id)) return <Island id={world.id} locked={isAsleep} />;
  return url ? <Img src={url} alt="" className="island-own" /> : <Island id="my-classroom" locked={isAsleep} />;
}
