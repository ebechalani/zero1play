// Which countries are asked for in which part of the world, from the best known to those that need an atlas.
// All of them are members of the United Nations. Places whose borders or names are disputed belong to the
// picture, but they have no name and no question.
export const REGIONS = ['mediterranean', 'arab', 'europe', 'africa', 'asia', 'north-america', 'south-america', 'world'] as const;
export type Region = (typeof REGIONS)[number];

const list = (words: string) => words.split(' ');

/** Three steps for each region: the words of a level are its own and those of the levels before. */
export const COUNTRIES: Record<Region, [string[], string[], string[]]> = {
  mediterranean: [list('lb eg tr gr it es'), list('fr cy tn dz'), list('sy ly ma mt hr al')],
  arab: [list('lb eg sa dz iq ma'), list('sy ly tn sd'), list('jo ye om ae kw qa bh mr so dj')],
  europe: [list('fr es it de gb gr'), list('pt pl se ie'), list('no fi ua ro at ch nl be dk hu cz bg is hr by lt lv ee sk al')],
  africa: [list('eg dz za mg ng ma'), list('et ke cd sn'), list('ly tn sd ml ne td tz ao na mz gh ci cm so zm zw bw')],
  asia: [list('lb cn in jp sa id'), list('tr ir mn th'), list('iq kz pk vn ph kr my np lk bd mm om uz af kh')],
  'north-america': [list('ca us mx cu'), list('gt ni cr pa'), list('hn bz sv jm ht do bs')],
  'south-america': [list('br ar pe co cl ve'), list('bo py uy ec'), list('gy sr')],
  world: [list('lb ca br au cn eg'), list('us in ar za'), list('ru mx jp sa dz fr id tr mg cd no')],
};

/** The countries of a region up to a level. */
export const countriesOf = (region: Region, level: number): string[] => COUNTRIES[region].slice(0, level).flat();

/** Famous places and the country in which they stand. */
export const WONDERS: Record<string, string> = {
  baalbek: 'lb', pyramids: 'eg', eiffel: 'fr', liberty: 'us', opera: 'au', 'great-wall': 'cn',
  colosseum: 'it', 'big-ben': 'gb', 'taj-mahal': 'in', petra: 'jo', 'machu-picchu': 'pe', 'burj-khalifa': 'ae',
};
