// What a question says, and how it sounds.
import type { Lang } from '@zero1/core';
import type { StageEnv } from '@zero1/engine-sdk';
import type { Locale, Translatable } from '@zero1/i18n';
import { nameIn } from './asks.ts';
import { askOf } from './facts.ts';
import type { AskRound } from './logic.ts';
import { MUSIC_WORDS } from './orchestra.ts';
import { CALLS, type InstrumentId, type SkyId } from './pools.ts';
import { SKY_WORDS } from './sky.ts';
import { S } from './strings.ts';
import { colourIn, wordOf } from './tales.ts';

/** The sentence, written with `t` or spoken with all vowels. `foreign` is the name in the second language. */
export function sentenceOf({ type, topic, answer, about, foreign }: AskRound, env: Pick<StageEnv, 'resource' | 'catalog' | 'lang'>, say: Locale['t'], second: Lang | null): string {
  const name = foreign && second ? nameIn(env.resource(answer), second) : say(wordOf(topic, answer, env.resource));
  const isAnimal = env.resource(answer)?.kind === 'animal';
  const plain = (text: Translatable, values?: Record<string, string>) => say(text, values);
  switch (type) {
    case 'name': return plain(topic === 'colours' ? S.findColour : S.whereIs, { name });
    case 'call': return plain(S.whoSays, { call: say(CALLS[answer]).replace(/\s*[!.]$/, '') });
    case 'sound': return plain(isAnimal ? S.whoSounds : S.whatSounds);
    case 'fact': return plain(askOf(about!, isAnimal).text, { colour: colourIn(say, about!, env) });
    case 'riddle': return plain(SKY_WORDS[`${answer as SkyId}Ask`]);
    case 'after': return plain(SKY_WORDS[`${about as 'mercury'}After`]);
    case 'hear': return plain(S.hear);
    case 'place': return plain(S.placeAsk, { place: placeOf(answer, say) });
    case 'read': return plain(topic === 'colours' ? S.nameColour : S.nameThing);
  }
}

/** Places are whole sentences on the cards, and stand inside another one here. */
export const placeOf = (id: string, say: Locale['t']) => say(MUSIC_WORDS[`${id as InstrumentId}Place`]).replace(/[.!]$/, '');
