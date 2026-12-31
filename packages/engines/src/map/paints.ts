// Colours of the toy box for lands: light, base, deep and the edge below.
export interface Paint {
  light: string;
  base: string;
  deep: string;
  edge: string;
}
const paint = (light: string, base: string, deep: string, edge: string): Paint => ({ light, base, deep, edge });

/** The six colours that a map needs so that neighbours differ. None of them is the blue of the sea. */
export const TINTS: Paint[] = [
  paint('#FFB3A9', '#FF7A74', '#E8505F', '#B0304F'),
  paint('#B7E77B', '#66C95B', '#36A65C', '#1B7256'),
  paint('#FFE48F', '#FFC93C', '#F29F22', '#C9620F'),
  paint('#D6C4FF', '#9D74F8', '#7446DE', '#47249E'),
  paint('#FFCB96', '#FF9A48', '#EA7424', '#B0441A'),
  paint('#FFC9DF', '#FF8FBC', '#E45C99', '#A93A7C'),
];
/** The colours that continents have on the wooden maps of many schools. */
export const CONTINENT_TINTS: Record<string, Paint> = {
  europe: TINTS[0], africa: TINTS[1], asia: TINTS[2], 'north-america': TINTS[4], 'south-america': TINTS[5],
  oceania: paint('#E9C49A', '#C98F5A', '#A56B3B', '#7A4826'), antarctica: paint('#FFFFFF', '#F1F5FF', '#CBD8F5', '#93A6D8'),
};
export const SAND = paint('#FFF6DF', '#F6E4BC', '#E6CB95', '#C39A5E');

export const paintOf = (map: string, id: string, tint: number): Paint => (map === 'continents' ? CONTINENT_TINTS[id] : TINTS[tint]);

/**
 * Colours for one round: those of the map, but no two pieces that look for their place have the same one.
 * With more pieces than colours the map keeps its own, because those differ between neighbours.
 */
export function paintsFor(map: string, ids: readonly string[], tintOf: (id: string) => number): (id: string) => Paint {
  const given = new Map<string, number>();
  for (const id of ids.length > TINTS.length ? [] : ids) {
    const free = TINTS.map((_, i) => i).filter((i) => ![...given.values()].includes(i));
    given.set(id, free.includes(tintOf(id)) ? tintOf(id) : (free[0] ?? tintOf(id)));
  }
  return (id) => paintOf(map, id, given.get(id) ?? tintOf(id));
}
