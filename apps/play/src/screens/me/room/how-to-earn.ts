// How a child gets a present that is still on its way: always one friendly thing to do next, never a price.
import type { Activity, Catalog, Mission, Reward, RewardRule } from '@zero1/core';
import { definePlural, defineStrings, type Locale, type Phrase, type PluralPhrase } from '@zero1/i18n';
import { NO_FILTER } from '@zero1/studio/activity-filter.ts';
import { paths } from '../../../app/paths.ts';
import { placeOf } from '../../worlds/place.ts';

const K = defineStrings('app.earn', {
  welcome: { en: 'Play a game, and it is yours.', fr: 'Joue une partie, et c’est à toi.', ar: 'لِنَلْعَبْ لُعْبَةً، فَتُصْبِحَ الْهَدِيَّةُ لَنَا.' },
  challenge: { en: 'Win two stars in the big challenge: {world}.', fr: 'Gagne deux étoiles au grand défi : {world}.', ar: 'لِنَرْبَحْ نَجْمَتَيْنِ فِي التَّحَدِّي الْكَبِير: {world}.' },
  mission: { en: 'Help in the story “{title}”.', fr: 'Aide les héros de l’histoire « {title} ».', ar: 'لِنُسَاعِدْ فِي قِصَّةِ «{title}».' },
  story: { en: 'Help in a story.', fr: 'Aide les héros d’une histoire.', ar: 'لِنُسَاعِدْ فِي قِصَّة.' },
});

/** What a child calls each kind of game. */
const GAMES = defineStrings('app.earn.game', {
  'drag-drop': { en: 'Matching games', fr: 'Les jeux d’association', ar: 'أَلْعَابُ الْمُطَابَقَة' },
  memory: { en: 'Memory games', fr: 'Les jeux de mémoire', ar: 'أَلْعَابُ الذَّاكِرَة' },
  counting: { en: 'Counting games', fr: 'Les jeux pour compter', ar: 'أَلْعَابُ الْعَدّ' },
  'match-words': { en: 'Games with words', fr: 'Les jeux avec des mots', ar: 'أَلْعَابُ الْكَلِمَات' },
  sorting: { en: 'Sorting games', fr: 'Les jeux de tri', ar: 'أَلْعَابُ التَّصْنِيف' },
  pattern: { en: 'Pattern games', fr: 'Les suites logiques', ar: 'أَلْعَابُ الْأَنْمَاط' },
  'listen-select': { en: 'Listening games', fr: 'Les jeux d’écoute', ar: 'أَلْعَابُ الِاسْتِمَاع' },
  'robot-grid': { en: 'Robot games', fr: 'Les jeux du robot', ar: 'أَلْعَابُ الرُّوبُوت' },
});

/** What is still missing, counted. */
const P = {
  stars: definePlural('app.earn.stars', {
    en: { one: 'Collect one more star.', other: 'Collect {count} more stars.' },
    fr: { one: 'Récolte encore une étoile.', other: 'Récolte encore {count} étoiles.' },
    ar: { one: 'لِنَجْمَعْ نَجْمَةً أُخْرَى.', two: 'لِنَجْمَعْ نَجْمَتَيْنِ أُخْرَيَيْن.', few: 'لِنَجْمَعْ {count} نُجُومٍ أُخْرَى.', many: 'لِنَجْمَعْ {count} نَجْمَةً أُخْرَى.', other: 'لِنَجْمَعْ {count} نَجْمَةٍ أُخْرَى.' },
  }),
  games: definePlural('app.earn.games', {
    en: { one: 'Play one more new game.', other: 'Play {count} more new games.' },
    fr: { one: 'Joue encore à un nouveau jeu.', other: 'Joue encore à {count} nouveaux jeux.' },
    ar: { one: 'لِنَلْعَبْ لُعْبَةً جَدِيدَةً أُخْرَى.', two: 'لِنَلْعَبْ لُعْبَتَيْنِ جَدِيدَتَيْن.', few: 'لِنَلْعَبْ {count} أَلْعَابٍ جَدِيدَة.', many: 'لِنَلْعَبْ {count} لُعْبَةً جَدِيدَة.', other: 'لِنَلْعَبْ {count} لُعْبَةٍ جَدِيدَة.' },
  }),
  gamesIn: definePlural('app.earn.gamesIn', {
    en: { one: '{place}: play one more new game.', other: '{place}: play {count} more new games.' },
    fr: { one: '{place} : joue encore à un nouveau jeu.', other: '{place} : joue encore à {count} nouveaux jeux.' },
    ar: { one: '{place}: لِنَلْعَبْ لُعْبَةً جَدِيدَةً أُخْرَى.', two: '{place}: لِنَلْعَبْ لُعْبَتَيْنِ جَدِيدَتَيْن.', few: '{place}: لِنَلْعَبْ {count} أَلْعَابٍ جَدِيدَة.', many: '{place}: لِنَلْعَبْ {count} لُعْبَةً جَدِيدَة.', other: '{place}: لِنَلْعَبْ {count} لُعْبَةٍ جَدِيدَة.' },
  }),
  worlds: definePlural('app.earn.worlds', {
    en: { one: 'Play in one more world.', other: 'Play in {count} more worlds.' },
    fr: { one: 'Joue dans un autre monde.', other: 'Joue dans {count} autres mondes.' },
    ar: { one: 'لِنَلْعَبْ فِي عَالَمٍ آخَر.', two: 'لِنَلْعَبْ فِي عَالَمَيْنِ آخَرَيْن.', few: 'لِنَلْعَبْ فِي {count} عَوَالِمَ أُخْرَى.', many: 'لِنَلْعَبْ فِي {count} عَالَمًا آخَر.', other: 'لِنَلْعَبْ فِي {count} عَالَمٍ آخَر.' },
  }),
  challenges: definePlural('app.earn.challenges', {
    en: { one: 'Win two stars in one more big challenge.', other: 'Win two stars in {count} more big challenges.' },
    fr: { one: 'Gagne deux étoiles à un autre grand défi.', other: 'Gagne deux étoiles à {count} autres grands défis.' },
    ar: { one: 'لِنَرْبَحْ نَجْمَتَيْنِ فِي تَحَدٍّ كَبِيرٍ آخَر.', two: 'لِنَرْبَحْ نَجْمَتَيْنِ فِي تَحَدِّيَيْنِ كَبِيرَيْن.', few: 'لِنَرْبَحْ نَجْمَتَيْنِ فِي {count} تَحَدِّيَاتٍ كَبِيرَة.', many: 'لِنَرْبَحْ نَجْمَتَيْنِ فِي {count} تَحَدِّيًا كَبِيرًا.', other: 'لِنَرْبَحْ نَجْمَتَيْنِ فِي {count} تَحَدٍّ كَبِير.' },
  }),
  better: definePlural('app.earn.better', {
    en: { one: 'Play a game again, and do even better.', other: 'Do better than last time in {count} more games.' },
    fr: { one: 'Rejoue à un jeu, et fais encore mieux.', other: 'Fais encore mieux que la dernière fois dans {count} parties.' },
    ar: { one: 'لِنُعِدْ لُعْبَةً وَنُحَسِّنْ نَتِيجَتَنَا.', two: 'لِنُحَسِّنْ نَتِيجَتَنَا فِي لُعْبَتَيْن.', few: 'لِنُحَسِّنْ نَتِيجَتَنَا فِي {count} أَلْعَاب.', many: 'لِنُحَسِّنْ نَتِيجَتَنَا فِي {count} لُعْبَة.', other: 'لِنُحَسِّنْ نَتِيجَتَنَا فِي {count} لُعْبَة.' },
  }),
  tricky: definePlural('app.earn.tricky', {
    en: { one: 'Finish one more game that feels tricky.', other: 'Finish {count} more games that feel tricky.' },
    fr: { one: 'Va jusqu’au bout d’un jeu difficile.', other: 'Va jusqu’au bout de {count} jeux difficiles.' },
    ar: { one: 'لِنُكْمِلْ لُعْبَةً صَعْبَةً حَتَّى النِّهَايَة.', two: 'لِنُكْمِلْ لُعْبَتَيْنِ صَعْبَتَيْنِ حَتَّى النِّهَايَة.', few: 'لِنُكْمِلْ {count} أَلْعَابٍ صَعْبَةٍ حَتَّى النِّهَايَة.', many: 'لِنُكْمِلْ {count} لُعْبَةً صَعْبَةً حَتَّى النِّهَايَة.', other: 'لِنُكْمِلْ {count} لُعْبَةٍ صَعْبَةٍ حَتَّى النِّهَايَة.' },
  }),
  hidden: definePlural('app.earn.hidden', {
    en: { one: 'Find one more hidden thing in the worlds.', other: 'Find {count} more hidden things in the worlds.' },
    fr: { one: 'Trouve encore une chose cachée dans les mondes.', other: 'Trouve encore {count} choses cachées dans les mondes.' },
    ar: { one: 'لِنَجِدْ شَيْئًا مَخْفِيًّا آخَرَ فِي الْعَوَالِم.', two: 'لِنَجِدْ شَيْئَيْنِ مَخْفِيَّيْنِ فِي الْعَوَالِم.', few: 'لِنَجِدْ {count} أَشْيَاءَ مَخْفِيَّةٍ فِي الْعَوَالِم.', many: 'لِنَجِدْ {count} شَيْئًا مَخْفِيًّا فِي الْعَوَالِم.', other: 'لِنَجِدْ {count} شَيْءٍ مَخْفِيٍّ فِي الْعَوَالِم.' },
  }),
} satisfies Record<string, PluralPhrase>;

/** Everything that a rule only knows by its id. */
export interface Places {
  worlds: Catalog['worlds'];
  missions: Mission[];
}

export interface HowToEarn {
  /** The next thing to do, in the language of the screen. */
  text: string;
  /** Where to do it. */
  to: string;
}

const worldOf = (rule: RewardRule, { worlds }: Places) => ('worldId' in rule ? worlds.find(({ id, enabled }) => id === rule.worldId && enabled) : undefined);
const storyOf = (rule: RewardRule, { missions }: Places) => (rule.kind === 'mission' ? missions.find(({ id, status }) => id === rule.missionId && status === 'published') : undefined);

/**
 * Whether the place that a present asks for is here, with something to play in it. Worlds and stories
 * can leave the app, and some come with a pack. `games` are those in the language of the child.
 */
export function isPossible({ rule }: Pick<Reward, 'rule'>, places: Places, games: readonly Pick<Activity, 'worldId'>[]): boolean {
  if (rule.kind === 'mission') return storyOf(rule, places) !== undefined;
  if (!('worldId' in rule) || !rule.worldId) return true;
  return worldOf(rule, places) !== undefined && games.some(({ worldId }) => worldId === rule.worldId);
}

/** `missing` is what is left to do, at least 1. */
export function howToEarn({ rule }: Pick<Reward, 'rule'>, missing: number, { t, tn }: Pick<Locale, 't' | 'tn'>, places: Places, from: string): HowToEarn {
  const world = worldOf(rule, places);
  const to = world ? paths.world(world.id) : paths.worlds;
  switch (rule.kind) {
    case 'welcome':
      return { text: t(K.welcome), to };
    case 'stars':
      return { text: tn(P.stars, missing), to };
    case 'activities': {
      const kind: Phrase | undefined = GAMES[rule.engineId as keyof typeof GAMES];
      const place = world?.name ?? kind;
      return { text: place ? tn(P.gamesIn, missing, { place: t(place) }) : tn(P.games, missing), to: kind && !world ? placeOf({ ...NO_FILTER, engineId: rule.engineId! }) : to };
    }
    case 'worlds':
      return { text: tn(P.worlds, missing), to };
    case 'mastery':
      return { text: world ? t(K.challenge, { world: t(world.name) }) : tn(P.challenges, missing), to };
    case 'improvement':
      return { text: tn(P.better, missing), to };
    case 'perseverance':
      return { text: tn(P.tricky, missing), to };
    case 'surprises':
      return { text: tn(P.hidden, missing), to };
    case 'mission': {
      const mission = storyOf(rule, places);
      return mission ? { text: t(K.mission, { title: t(mission.title) }), to: paths.story(mission.id, from) } : { text: t(K.story), to };
    }
  }
}
