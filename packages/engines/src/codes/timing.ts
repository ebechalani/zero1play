// Short or long? Nobody is told to be faster: the limit between the two follows the hand that presses the key.

/** How long the short and the long signs of this child take, in milliseconds. */
export interface Hand {
  short: number;
  long: number;
}
export const NEW_HAND: Hand = { short: 140, long: 520 };

export type Beat = '.' | '-';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** From here on a sign is long. It lies in the middle between the two, as ears hear it. */
export const limitOf = ({ short, long }: Hand) => clamp(Math.sqrt(short * long), 180, 700);

/** Around the limit nobody can tell, so whatever was meant counts. */
const UNCLEAR = 1.4;

export function judge(ms: number, hand: Hand, meant: Beat): Beat {
  const limit = limitOf(hand);
  if (ms > limit / UNCLEAR && ms < limit * UNCLEAR) return meant;
  return ms < limit ? '.' : '-';
}

/** The hand after one more sign. A slow hand gets a later limit, a quick one an earlier. */
export function learn(hand: Hand, ms: number, meant: Beat): Hand {
  const near = (before: number) => before + 0.35 * (clamp(ms, 60, 1600) - before);
  return meant === '.' ? { ...hand, short: near(hand.short) } : { ...hand, long: near(hand.long) };
}
