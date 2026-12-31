// Writes docs/GAMES.md: every kind of game that a teacher can choose, and what every engine
// takes. It is made from the catalogue and the engines, so it cannot say more than the app can do.
import { pathToFileURL } from 'node:url';
import templates from '@zero1/content/catalog/templates.ts';
import type { EngineLogic, Template } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const GAMES_FILE = join(import.meta.dirname, '../../docs/GAMES.md');

/** The groups in the order in which the studio shows them. */
const GROUPS: Record<Template['group'], string> = {
  matching: 'Match and remember',
  math: 'Numbers',
  language: 'Words and sounds',
  logic: 'Sort and think',
  strategy: 'Board games and skill',
  science: 'Science and the world',
  creative: 'Drawing and music',
  coding: 'First steps in coding',
  digital: 'Computers and safety',
};

const cell = (text = '') => text.replaceAll('|', '\\|').replaceAll('\n', ' ');
const table = (head: string[], rows: string[][]) => [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`)].join('\n');

function pictures({ slots }: EngineLogic): string {
  if (slots.length === 0) return 'none';
  return slots.map(({ label, min, max }) => `${label.en}: ${min === 0 ? `none or up to ${max}` : `${min} to ${max}`}`).join('; ');
}
const settings = ({ settings: all }: EngineLogic) => all.map(({ label, level }) => `${label.en}${level ? ' ●' : ''}`).join(', ');

export function gamesText(): string {
  const engines = Object.values(ENGINES);
  const groups = (Object.keys(GROUPS) as Template['group'][]).map((group) => [group, templates.filter((one) => one.group === group)] as const);
  return `# All kinds of games

<!-- Made by \`npm run games\` from the catalogue and the engines. Do not write here: a test compares. -->

**${templates.length} kinds of games on ${engines.length} engines**, as teachers see them under "Choose a game to begin".
Each has three levels, three languages, and works with a finger, a mouse or keys. What all of them have in
common, and what is still planned, is in [GAME_TEMPLATES.md](GAME_TEMPLATES.md).

${groups.map(([group, all]) => `## ${GROUPS[group]}\n\n${table(['Kind of game', 'What children do', 'Engine'], all.map(({ name, description, engineId }) => [`**${name.en}**`, description?.en ?? '', `\`${engineId}\``]))}`).join('\n\n')}

## What every engine takes

Pictures come from the library. ● means that every level has a value of its own. Everything here has a good
default, so a game is ready as soon as it has been chosen.

${table(['Engine', 'Pictures', 'What a teacher can change'], engines.map((engine) => [`\`${engine.id}\``, pictures(engine), settings(engine)]))}
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(GAMES_FILE, gamesText());
  console.log(`docs/GAMES.md: ${templates.length} kinds of games.`);
}
