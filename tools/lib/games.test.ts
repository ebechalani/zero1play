import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GAMES_FILE, gamesText } from './games.ts';

it('docs/GAMES.md says what the app can do today. If not: npm run games', () => {
  expect(readFileSync(GAMES_FILE, 'utf8')).toBe(gamesText());
});
