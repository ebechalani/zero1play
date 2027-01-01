import { forLevel, type Difficulty, type EngineLogic, type LocalizedText, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import type { LandRound, Place } from './land.ts';
import type { PlanetsRound } from './planets.ts';
import type { DiveRound } from './sea.ts';

export const MODES = ['land', 'planets', 'submarine'] as const;
export type Mode = (typeof MODES)[number];

const zPilotConfig = z.object({
  mode: z.enum(MODES).default('land'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      // The spaceship.
      place: z.enum(['moon', 'mars', 'earth', 'far']),
      sideways: z.boolean(),
      pad: z.number().int().min(1).max(3),
      hills: z.boolean(),
      moving: z.boolean(),
      // Past the planets.
      planets: z.number().int().min(1).max(4),
      // The submarine.
      steering: z.enum(['tanks', 'propeller', 'rudder']),
      things: z.number().int().min(1).max(5),
      cave: z.boolean(),
    },
    {
      1: { rounds: 3, place: 'moon', sideways: false, pad: 3, hills: false, moving: false, planets: 1, steering: 'tanks', things: 2, cave: false },
      2: { rounds: 4, place: 'moon', sideways: true, pad: 2, hills: false, moving: false, planets: 2, steering: 'propeller', things: 3, cave: false },
      3: { rounds: 4, place: 'far', sideways: true, pad: 2, hills: true, moving: true, planets: 3, steering: 'rudder', things: 4, cave: true },
    },
  ),
});
export type PilotConfig = z.output<typeof zPilotConfig>;
export type PilotRound = LandRound | PlanetsRound | DiveRound;
type Level = PilotConfig['levels'][Difficulty];

/** Width of the landing place for the three choices of a teacher. */
const PADS = [0, 19, 24, 34];
/** How many true sentences there are for the Moon, for Mars and for the Earth, for space and for the sea. They stand in `strings.ts`. */
export const FACTS = { land: 4, planets: 5, submarine: 5 };
const STATIONS = [13, 11, 9.5, 9];

/** Every sentence comes up once before one comes up twice. */
const facts = (rng: Rng, count: number, rounds: number) => {
  const order = rng.shuffle(Array.from({ length: count }, (_, i) => i));
  return Array.from({ length: rounds }, (_, i) => order[i % count]);
};

function land(rng: Rng, level: Level, count: number): LandRound[] {
  const tales = facts(rng, FACTS.land, count);
  return tales.map((fact, i) => {
    const later = count === 1 ? 1 : i / (count - 1);
    // First to Mars and then to the Earth, which pulls most.
    const place: Place = level.place === 'far' ? (later < 0.5 ? 'mars' : 'earth') : level.place;
    return {
      mode: 'land', seed: rng.int(1, 1e9), place, fact, sideways: level.sideways, hills: level.hills,
      // On each world, the first place keeps still.
      moving: level.moving && (level.place === 'far' ? i % 2 === 1 : later >= 0.5),
      pad: Math.round(PADS[level.pad] - later * 4),
      height: Math.round(44 + later * 12),
    };
  });
}
const planets = (rng: Rng, level: Level, count: number): PlanetsRound[] =>
  facts(rng, FACTS.planets, count).map((fact) => ({ mode: 'planets', seed: rng.int(1, 1e9), planets: level.planets, station: STATIONS[level.planets - 1], fact }));
const dive = (rng: Rng, level: Level, count: number): DiveRound[] =>
  facts(rng, FACTS.submarine, count).map((fact, i) => ({
    mode: 'submarine', seed: rng.int(1, 1e9), steering: level.steering, fact,
    quest: i % 2 === 1 ? 'whale' : 'shells',
    things: level.things + (i > 1 && level.things < 5 ? 1 : 0),
    // A cave makes the way longer, so the first round does without it.
    cave: level.cave && (i > 0 || count === 1),
  }));

type Choice = 'place' | 'steering';
type Switch = 'sideways' | 'hills' | 'moving' | 'cave';
type Amount = 'rounds' | 'pad' | 'planets' | 'things';
const only = (mode: Mode) => (config: PilotConfig) => config.mode === mode;
const amount = (id: Amount, label: LocalizedText, min: number, max: number, visible?: (config: PilotConfig) => boolean) => ({
  id, type: 'number' as const, level: true, label, min, max, visible,
  get: (config: PilotConfig, level: Difficulty) => config.levels[level][id],
  set: (config: PilotConfig, value: number, level: Difficulty) => setLevel(config, level, { [id]: value }),
});
const toggle = (id: Switch, label: LocalizedText, visible: (config: PilotConfig) => boolean) => ({
  id, type: 'toggle' as const, level: true, label, visible,
  get: (config: PilotConfig, level: Difficulty) => config.levels[level][id],
  set: (config: PilotConfig, value: boolean, level: Difficulty) => setLevel(config, level, { [id]: value }),
});
const choice = (id: Choice, label: LocalizedText, options: { value: string; label: LocalizedText }[], visible: (config: PilotConfig) => boolean) => ({
  id, type: 'choice' as const, level: true, label, options, visible,
  get: (config: PilotConfig, level: Difficulty): string => config.levels[level][id],
  set: (config: PilotConfig, value: string, level: Difficulty) => setLevel(config, level, { [id]: value }),
});

export const pilot: EngineLogic<PilotConfig, PilotRound> = {
  id: 'pilot',
  version: '1.0.0',
  name: text('Little pilot', 'Petit pilote', 'الطَّيَّارُ الصَّغِير'),
  description: text(
    'Children steer a spaceship or a submarine and discover how gravity, engines, water and air push and pull.',
    'Les enfants pilotent un vaisseau ou un sous-marin et découvrent comment la pesanteur, les moteurs, l’eau et l’air poussent et tirent.',
    'يقود الأطفال مركبة فضائية أو غواصة ويكتشفون كيف تدفع الجاذبية والمحركات والماء والهواء وتجذب.',
  ),
  schema: zPilotConfig,

  createConfig: ({ catalog, preset }) => zPilotConfig.parse(startingConfig('pilot', catalog, preset)),
  instructions: ({ mode, levels }, difficulty, round) => {
    const { sideways } = forLevel(levels, difficulty);
    if (round?.mode === 'submarine' && round.quest === 'whale') return text('Free the whale from the seaweed and dive to the round gate!', 'Libère la baleine des algues et plonge jusqu’à la porte ronde !', 'لِنُحَرِّرِ الْحُوتَ مِنَ الْأَعْشَابِ، ثُمَّ إِلَى الْبَوَّابَةِ!');
    if (mode === 'land' && sideways) return text('Fly to the landing place and brake with the flame!', 'Vole jusqu’à la piste et freine avec la flamme !', 'لِنَطِرْ إِلَى مَكَانِ الْهُبُوطِ وَنُبْطِئْ بِاللَّهَبِ!');
    return {
      land: text('Brake with the flame and land softly!', 'Freine avec la flamme et pose-toi en douceur !', 'نُبْطِئُ بِاللَّهَبِ وَنَهْبِطُ بِلُطْفٍ!'),
      planets: text('Fly past the planets to the station!', 'Vole entre les planètes jusqu’à la station !', 'لِنَطِرْ بَيْنَ الْكَوَاكِبِ إِلَى الْمَحَطَّةِ!'),
      submarine: text('Collect everything and dive to the round gate!', 'Ramasse tout et plonge jusqu’à la porte ronde !', 'لِنَجْمَعْ كُلَّ شَيْءٍ وَنَغُصْ إِلَى الْبَوَّابَةِ الْمُسْتَدِيرَةِ!'),
    }[mode];
  },
  resourceIds: () => [],

  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What children steer', 'Ce que les enfants pilotent', 'ما يقوده الأطفال'),
      options: [
        { value: 'land', label: text('A spaceship that lands', 'Un vaisseau qui se pose', 'مركبة فضائية تهبط') },
        { value: 'planets', label: text('A spaceship between planets', 'Un vaisseau entre les planètes', 'مركبة فضائية بين الكواكب') },
        { value: 'submarine', label: text('A submarine', 'Un sous-marin', 'غواصة') },
      ],
      get: (config) => config.mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    amount('rounds', text('Rounds', 'Manches', 'الجولات'), 1, 20),
    choice('place', text('Where the ship lands', 'Où le vaisseau se pose', 'أين تهبط المركبة'), [
      { value: 'moon', label: text('On the Moon (weak pull)', 'Sur la Lune (attraction faible)', 'على القمر (جاذبية ضعيفة)') },
      { value: 'mars', label: text('On Mars', 'Sur Mars', 'على المريخ') },
      { value: 'earth', label: text('On the Earth (strong pull)', 'Sur la Terre (attraction forte)', 'على الأرض (جاذبية قوية)') },
      { value: 'far', label: text('First on Mars, then on the Earth', 'D’abord sur Mars, puis sur la Terre', 'على المريخ أولًا، ثم على الأرض') },
    ], only('land')),
    toggle('sideways', text('Steer sideways too', 'Diriger aussi vers les côtés', 'القيادة إلى الجانبين أيضًا'), only('land')),
    amount('pad', text('Size of the landing place', 'Taille de la piste', 'حجم مكان الهبوط'), 1, 3, only('land')),
    toggle('hills', text('Hills around it', 'Des collines autour', 'تلال حوله'), only('land')),
    toggle('moving', text('The landing place moves', 'La piste se déplace', 'مكان الهبوط يتحرك'), only('land')),
    amount('planets', text('Planets on the way', 'Planètes sur le chemin', 'الكواكب على الطريق'), 1, 4, only('planets')),
    choice('steering', text('What children work', 'Ce que les enfants manœuvrent', 'ما يتحكم به الأطفال'), [
      { value: 'tanks', label: text('Up and down only', 'Monter et descendre seulement', 'الصعود والنزول فقط') },
      { value: 'propeller', label: text('The propeller as well', 'L’hélice aussi', 'المروحة أيضًا') },
      { value: 'rudder', label: text('Propeller and rudder', 'L’hélice et le gouvernail', 'المروحة والدفة') },
    ], only('submarine')),
    amount('things', text('Shells to collect', 'Coquillages à ramasser', 'الأصداف للجمع'), 1, 5, only('submarine')),
    toggle('cave', text('A cave on the way', 'Une grotte sur le chemin', 'كهف على الطريق'), only('submarine')),
  ],

  validate: () => [],
  plan: (config, { difficulty, rules, rng }) => {
    const level = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? level.rounds;
    return { land, planets, submarine: dive }[config.mode](rng, level, count);
  },
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
  help: () => 'tips',
};
