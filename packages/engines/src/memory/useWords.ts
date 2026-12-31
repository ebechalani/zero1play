// What a card is called, what a screen reader says about it, and what is said aloud.
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { nameOfSign } from '../typing/names.ts';
import type { MemoryCard } from './logic.ts';
import { S } from './strings.ts';
import { SIGNS, type Sum } from './sums.ts';
import { LADDER, type Tune } from './tunes.ts';

/** Cards that say nothing when they are turned over, because what they show has to be found out. */
const isSilent = ({ face }: MemoryCard) => face === 'shadow' || face === 'things';

export function useWords(env: StageEnv, api: StageApi, listen: (card: MemoryCard) => void) {
  const { t, n, spoken, lang } = useLocale();

  const tuneName = ({ instrument, steps, shows }: Tune) =>
    shows === 'instrument' ? t(S[instrument]) : steps.map((step) => t(step === 0 ? S.low : step === LADDER.length - 1 ? S.high : S.middle)).join(' ');
  const sumAloud = (say: typeof t, { a, operation, b }: Sum, digits: (value: number) => string) => say(S[operation], { a: digits(a), b: digits(b) });

  /** What stands on the card, or what it shows. */
  const nameOf = ({ resourceId, face, text = '', value = 0, pictureId, sum, tune }: MemoryCard): string => {
    switch (face) {
      case 'letter':
      case 'form': return nameOfSign(text.replaceAll('ـ', ''), lang);
      case 'number': return n(value);
      case 'things': return t(S.count, { n: n(value), name: t(env.resource(pictureId ?? '')?.name) || t(S.balls) });
      case 'sum': return sumAloud(t, sum!, n);
      case 'sound': return tune ? tuneName(tune) : t(env.resource(resourceId)?.name);
      default: return t(env.resource(resourceId)?.name);
    }
  };
  /** What a screen reader says about a card that lies open. */
  const described = (card: MemoryCard, number: string) => {
    const name = nameOf(card);
    if (!name) return t(S.open, { n: number });
    const { face } = card;
    return t(S.shows, { n: number, name: face === 'shadow' || face === 'word' || face === 'letter' || face === 'form' || face === 'sound' ? t(S[face], { name }) : name });
  };
  /** The words on the cards, for finding out how wide they have to be. */
  const written = ({ face, sum, resourceId }: MemoryCard): string => (face === 'sum' ? `${n(sum!.a)}${SIGNS[sum!.operation]}${n(sum!.b)}` : face === 'word' ? t(env.resource(resourceId)?.name) : '');

  /** Says what a card shows. Returns a promise for the end of it. */
  const say = (card: MemoryCard): unknown => {
    const { face, resourceId, text = '', value = 0, sum } = card;
    const resource = env.resource(resourceId);
    if (face === 'sound') return listen(card);
    if (face === 'number' || face === 'things') return api.say(String(value));
    if (face === 'sum') return api.say(sumAloud(spoken, sum!, String));
    if ((face === 'letter' || face === 'form') && !resource?.audio[lang]) return api.say(nameOfSign(text.replaceAll('ـ', ''), lang));
    return resource && api.sayResource(resource);
  };
  return { nameOf, described, written, say, isSilent };
}
export type Words = ReturnType<typeof useWords>;
