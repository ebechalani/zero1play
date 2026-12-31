// Times are minutes since midnight: 15:40 is 940. A dial goes round twice a day.
export const HOUR = 60;
export const DIAL = 12 * HOUR;
export const DAY = 24 * HOUR;

const wrap = (value: number, around: number) => ((value % around) + around) % around;

export const inDay = (time: number) => wrap(time, DAY);
export const hourOf = (time: number) => Math.floor(inDay(time) / HOUR);
export const minuteOf = (time: number) => wrap(time, HOUR);
/** 1 to 12, as on the dial. */
export const dialHour = (time: number) => hourOf(time) % 12 || 12;
/** The hands stand in the same way. */
export const isSameDial = (one: number, other: number) => wrap(one - other, DIAL) === 0;

/** Degrees from the top. They go on after a whole turn, so that a hand never runs back through the whole dial. */
export const hourAngle = (time: number) => time / 2;
export const minuteAngle = (time: number) => time * 6;

/** The shortest way from one angle to another, from -180 to 180. */
export const turnBetween = (from: number, to: number) => wrap(to - from + 180, 360) - 180;

export const snapTo = (time: number, step: number) => Math.round(time / step) * step;

export type Hand = 'hour' | 'minute';
/** How far the hands reach. The dial has a radius of 100. */
export const REACH: Record<Hand, number> = { hour: 50, minute: 82 };

/** Whoever touches the dial means the hand that points there. When both do, the inner part belongs to the short one. */
export function handAt(time: number, angle: number, distance: number): Hand {
  const away = { hour: Math.abs(turnBetween(hourAngle(time), angle)), minute: Math.abs(turnBetween(minuteAngle(time), angle)) };
  if (Math.abs(away.hour - away.minute) < 12) return distance < REACH.hour + 6 ? 'hour' : 'minute';
  return away.hour < away.minute ? 'hour' : 'minute';
}

/**
 * Where the hands come to rest after one of them was turned. The long hand takes the short one along, as the
 * wheels of a real clock do. The short one goes from hour to hour, and the minutes stay as they are.
 */
export function turnHand(time: number, hand: Hand, degrees: number, step: number): number {
  return hand === 'minute' ? snapTo(time + degrees / 6, step) : time + Math.round(degrees / 30) * HOUR;
}

/** Hours and minutes as a digital clock shows them. */
export const digitsOf = (time: number, isDay: boolean): [hours: string, minutes: string] => [
  String(isDay ? hourOf(time) : dialHour(time)),
  String(minuteOf(time)).padStart(2, '0'),
];
