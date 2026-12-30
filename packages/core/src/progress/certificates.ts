import type { Activity, Attempt, Profile } from '../schema/index.ts';
import { bestStars } from './plays.ts';

/** What earns the certificate of a world: its final, or all of its games when it has none. */
export type CertificateWay = 'challenge' | 'games';

/** Two stars in the final show that the world is understood. The third one is for a play without any help. */
const STARS_NEEDED = 2;

/** `games` are the games that a child finds in the world. Null when there is nothing to play. */
export function certificateWay(games: readonly Activity[]): CertificateWay | null {
  if (games.length === 0) return null;
  return games.some((game) => game.mastery) ? 'challenge' : 'games';
}

/**
 * True when these plays earn the certificate of the world and the child does not have it yet. It is
 * kept in the profile from then on, so new games, another final or a deleted history never take it away.
 */
export function earnsCertificate(worldId: string, games: readonly Activity[], attempts: readonly Attempt[], profile: Pick<Profile, 'certificates'>): boolean {
  if (profile.certificates.some((certificate) => certificate.worldId === worldId)) return false;
  const best = bestStars(attempts);
  if (certificateWay(games) === 'challenge') return games.some((game) => game.mastery && (best.get(game.id) ?? 0) >= STARS_NEEDED);
  return games.length > 0 && games.every((game) => best.has(game.id));
}
