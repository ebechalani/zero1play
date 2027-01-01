// Where in the app a text stands, as people would say it. Nobody ever sees the id of a text.

/** The beginnings of the ids that belong together, in the order of the page. The longest one that fits decides. */
const STARTS = {
  children: {
    home: ['app.home', 'app.head', 'app.kids'],
    worlds: ['app.worlds', 'app.playable'],
    playing: ['player', 'app.play', 'stage', 'rope', 'match', 'pads', 'ui.kids'],
    looks: ['app.players', 'app.avatar', 'avatar', 'companion'],
    room: ['app.room', 'app.reward', 'app.gift'],
    earning: ['app.earn'],
    trophies: ['app.trophies', 'app.passport', 'app.certificate', 'app.pictures'],
  },
  grownUps: {
    browse: ['app.browse'],
    create: ['app.create', 'app.finish', 'studio.kinds'],
    activities: ['app.activities', 'import'],
    studio: ['studio.editor', 'studio.activities', 'studio.sortable'],
    stories: ['studio.story'],
    pictures: ['studio.library'],
    present: ['app.present'],
    worksheets: ['app.print'],
    packs: ['app.packs'],
    progress: ['app.report', 'results'],
    settings: ['app.settings', 'panels'],
  },
  everywhere: {
    fields: ['ui'],
    levels: ['age', 'levels'],
    messages: ['app', 'app.new-pictures', 'app.wait', 'app.lost', 'saving', 'import.drop'],
  },
} as const;

/** Every kind of game is a place of its own, with the name of its engine. */
export type Group = 'children' | 'games' | 'grownUps' | 'everywhere';
export type NamedPlace = { [G in keyof typeof STARTS]: keyof (typeof STARTS)[G] }[keyof typeof STARTS];
export interface Place {
  id: string;
  group: Group;
}
interface Spot {
  place: Place;
  start: string;
  /** Texts stand in this order. */
  rank: number;
}

/** Tells where a text stands. `games` are the ids of all engines. */
export function createLocator(games: readonly string[]): (id: string) => Spot {
  const places = (group: keyof typeof STARTS) => Object.entries(STARTS[group]).map(([id, starts]): [Place, readonly string[]] => [{ id, group }, starts]);
  const all = [...places('children'), ...games.map((id): [Place, readonly string[]] => [{ id, group: 'games' }, [`engine.${id}`, id]]), ...places('grownUps'), ...places('everywhere')];
  const spots = new Map(all.flatMap(([place, starts]) => starts.map((start) => ({ place, start }))).map((spot, rank) => [spot.start, { ...spot, rank }]));
  return (id) => {
    // `discover-sky.moon` belongs to the game `discover`, too.
    for (let start = id; start; start = start.slice(0, Math.max(0, start.lastIndexOf('.'), start.lastIndexOf('-')))) {
      const spot = spots.get(start);
      if (spot) return spot;
    }
    // Something new in the app. The test asks for its place.
    return spots.get('app')!;
  };
}
