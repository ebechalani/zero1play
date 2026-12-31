// What happens in the day of a child, and how the sky looks then.
import { hourOf, inDay } from './times.ts';

export type Moment = 'wake' | 'breakfast' | 'school' | 'lunch' | 'play' | 'read' | 'dinner' | 'sleep';

/** Each of them lasts until the next one begins. */
const PLAN: [hour: number, moment: Moment][] = [[0, 'sleep'], [6, 'wake'], [7.5, 'breakfast'], [8.5, 'school'], [12, 'lunch'], [13.5, 'school'], [15.5, 'play'], [17.5, 'read'], [18.75, 'dinner'], [20, 'sleep']];
export const momentAt = (time: number): Moment => PLAN.findLast(([hour]) => inDay(time) >= hour * 60)![1];

export type Light = 'night' | 'dawn' | 'day' | 'dusk';
export function lightAt(time: number): Light {
  const hour = hourOf(time);
  if (hour < 6 || hour >= 20) return 'night';
  if (hour < 9) return 'dawn';
  return hour < 17 ? 'day' : 'dusk';
}

/** Where the sun or the moon stands on its way over a sky of 100 x 100: up on the left, down on the right. */
export function lampAt(time: number): { x: number; y: number } {
  const minutes = inDay(time);
  const isSun = lightAt(time) !== 'night';
  const share = isSun ? (minutes - 360) / 840 : (inDay(minutes - 1200)) / 600;
  return { x: 14 + share * 72, y: 58 - Math.sin(share * Math.PI) * 38 };
}
