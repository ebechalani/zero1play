// The games that came last. They carry the sign "New" until a child has played them.
import calendar from './games/calendar.ts';
import chess from './games/chess.ts';
import clock from './games/clock.ts';
import draughts from './games/draughts.ts';
import family from './games/family.ts';
import lab from './games/lab.ts';
import lastMarble from './games/last-marble.ts';
import lights from './games/lights.ts';
import mancala from './games/mancala.ts';
import mapColors from './games/map-colors.ts';
import mill from './games/mill.ts';
import mix from './games/mix.ts';
import oddOneOut from './games/odd-one-out.ts';
import secretCode from './games/secret-code.ts';
import share from './games/share.ts';
import traffic from './games/traffic.ts';
import train from './games/train.ts';
import type { ActivitySeed } from './seed.ts';

/**
 * By the version that brought them. The sign points at something only as long as few games carry it, so the
 * games of this version and of the one before stand here. `tools/release.test.ts` tells when it is time to
 * take a version out.
 */
export const NEWEST: Readonly<Record<string, readonly ActivitySeed[]>> = {
  '0.7.0': [calendar, draughts, family, lastMarble, lights, mancala, mapColors, mill, mix, oddOneOut, secretCode, share, traffic, train].flat(),
  '0.6.0': [chess, clock, lab].flat(),
};

const ids = new Set(Object.values(NEWEST).flatMap((games) => games.map(({ id }) => id)));
export const isNewest = (id: string): boolean => ids.has(id);
