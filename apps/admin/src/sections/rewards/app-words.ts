// What the app says about a present, in its own words, so that the preview is true. Wordings that
// were published on the page for translations count here as well, because the texts keep their ids.
import type { Lang, RewardRule } from '@zero1/core';
import type { Locale, Phrase, PluralForms, PluralPhrase } from '@zero1/i18n';
import phrases from '../translations/app-phrases.ts';
import type { Places } from './rules.ts';

const byId = new Map(phrases.map((phrase) => [phrase.id, phrase]));

const word = (id: string): Phrase => byId.get(id)!;
export const WORDS = {
  title: word('app.reward.title'),
  hooray: word('app.reward.hooray'),
  howFar: word('app.room.howFar'),
  letsGo: word('app.room.letsGo'),
};

/** Puts a text that depends on a number together again from its forms. */
function plural(id: string): PluralPhrase {
  const forms = phrases.filter((phrase) => phrase.form && phrase.id === `${id}.${phrase.form}`);
  const formsOf = (lang: Lang) => Object.fromEntries(forms.flatMap((phrase) => (phrase[lang] ? [[phrase.form, phrase[lang]]] : []))) as PluralForms;
  return { id, forms: { en: formsOf('en'), fr: formsOf('fr'), ar: formsOf('ar') } };
}
const COUNTED = {
  stars: plural('app.earn.stars'),
  worlds: plural('app.earn.worlds'),
  mastery: plural('app.earn.challenges'),
  improvement: plural('app.earn.better'),
  perseverance: plural('app.earn.tricky'),
  surprises: plural('app.earn.hidden'),
};
const GAMES = plural('app.earn.games');
const GAMES_IN = plural('app.earn.gamesIn');

/**
 * What a child is told to do next. The worlds are those on the map, and the stories are ready. It is the
 * choice that `howToEarn` makes in apps/play/src/screens/me/room/how-to-earn.ts. A test compares the two.
 */
export function howToEarn(rule: RewardRule, missing: number, { t, tn }: Pick<Locale, 't' | 'tn'>, { worlds, stories }: Places): string {
  const world = 'worldId' in rule ? worlds.find(({ id }) => id === rule.worldId) : undefined;
  switch (rule.kind) {
    case 'welcome':
      return t(word('app.earn.welcome'));
    case 'activities': {
      const place = world?.name ?? byId.get(`app.earn.game.${rule.engineId}`);
      return place ? tn(GAMES_IN, missing, { place: t(place) }) : tn(GAMES, missing);
    }
    case 'mastery':
      return world ? t(word('app.earn.challenge'), { world: t(world.name) }) : tn(COUNTED.mastery, missing);
    case 'mission': {
      const story = stories.find(({ id }) => id === rule.missionId);
      return story ? t(word('app.earn.mission'), { title: t(story.title) }) : t(word('app.earn.story'));
    }
    default:
      return tn(COUNTED[rule.kind], missing);
  }
}
