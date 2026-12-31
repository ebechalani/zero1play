// Plays the robot game in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/robot-grid/robot-grid.drive.mjs          everything
//   node packages/engines/src/robot-grid/robot-grid.drive.mjs hints    only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/robot-grid/robot-grid&name=${name}${more}`;
/** A map that never changes. The way is up, right, right. With turns it is forward, turn right, forward, forward. */
const known = (more) => demo('Known', more);
const SOLVED = ['attempt program: correct', 'complete'];

/* ---------- What is on the stage ---------- */

const BEADS = '.rg-bead > [data-piece]';
const command = ({ piece }, name) => piece(`new:${name}`);
const bead = ({ page }, number) => page.locator(BEADS).nth(number - 1);
const play = ({ page }) => page.locator('.rg-play');
const oneStep = ({ page }) => page.getByRole('button', { name: 'One step' });
/** The names of all beads, in the order in which they run. */
const program = ({ page }) => page.evaluate((beads) => [...document.querySelectorAll(beads)].map((bead) => bead.getAttribute('aria-label')), BEADS);

const tileOf = ({ page }, selector) =>
  page.evaluate((selector) => ['--x', '--y'].map((axis) => Number(document.querySelector(selector).style.getPropertyValue(axis))), selector);
/** Waits until something is true on the page. When it never is, the message says what there was instead. */
const until = (table, what, isTrue, about) =>
  table.page.waitForFunction(isTrue, about).catch(async () => {
    throw new Error(`waited in vain until ${what}. The robot is at ${await tileOf(table, '.rg-robot')}, the program ${await program(table)}, the log: ${(await table.log()).join(' | ')}`);
  });
/** Waits until the robot is on its way to this tile, or already there. */
const robotAt = (table, tile) =>
  until(table, `the robot is at ${tile}`, (tile) => ['--x', '--y'].every((axis, i) => Number(document.querySelector('.rg-robot').style.getPropertyValue(axis)) === tile[i]), tile);

/** The robot has not arrived and is at home again. A mark shows how far it came. */
const isBack = ({ page }) => page.locator('.rg-stopped').waitFor();
/** The bead with which it bumped into something. */
const bumped = ({ page }) => page.locator(`${BEADS}:has([data-state="retry"])`).getAttribute('aria-label');

/** What the game has told the player so far. */
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete)/.test(line));
const reported = (table, report) =>
  until(table, `the log says "${report}"`, (report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report);

/* ---------- Building and running ---------- */

check('touching commands and pressing play twice solves the round once', known('&words=1'), async (table) => {
  for (const name of ['go-up', 'go-right']) await command(table, name).click();
  // The word below a command does the same.
  const word = await table.at(table.page.locator('.rg-command .z1-caption', { hasText: 'Right' }));
  await table.page.mouse.click(word.x, word.y);
  equal('the program', await program(table), ['1. Up', '2. Right', '3. Right']);
  await play(table).dblclick();
  await reported(table, 'complete');
  // The next round begins with an empty string. Until then nothing may be reported again.
  await until(table, 'the next round begins', (beads) => !document.querySelector(beads), BEADS);
  equal('the reports', await reports(table), SOLVED);
});

check('after a miss the robot goes home and the program stays', known(), async (table) => {
  await command(table, 'go-up').click();
  await command(table, 'go-up').click();
  await play(table).click();
  await reported(table, 'attempt program: retry');
  await robotAt(table, [0, 1]);
  equal('the program', await program(table), ['1. Up', '2. Up']);
  equal('the marked bead', await bumped(table), '2. Up');
  await bead(table, 2).press('Delete');
  await command(table, 'go-right').click();
  await command(table, 'go-right').click();
  await play(table).click();
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt program: retry', ...SOLVED]);
});

// Slow, so that there is time to press stop on a busy computer.
check('one step at a time, and stopping is no answer', known('&speed=0.2'), async (table) => {
  for (const name of ['go-up', 'go-right', 'go-right']) await command(table, name).click();
  await play(table).click();
  await robotAt(table, [0, 0]);
  await play(table).click();
  await robotAt(table, [0, 1]);
  equal('the reports after stopping', await reports(table), []);
  for (const tile of [[0, 0], [1, 0], [2, 0]]) {
    await oneStep(table).click();
    await robotAt(table, tile);
  }
  await reported(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('looking at a program step by step is no answer', known(), async (table) => {
  for (const name of ['go-up', 'go-up']) await command(table, name).click();
  await oneStep(table).click();
  await robotAt(table, [0, 0]);
  await oneStep(table).click();
  await isBack(table);
  equal('the marked bead', await bumped(table), '2. Up');
  equal('the reports', await reports(table), []);
});

check('watching the program that has the mistake is no answer, but an own one is', demo('Debug', '&speed=4'), async (table) => {
  await play(table).click();
  await isBack(table);
  equal('the reports', await reports(table), []);
  await table.page.locator('.rg-buttons').getByRole('button', { name: 'Start again' }).click();
  await command(table, 'go-up').click();
  await play(table).click();
  await isBack(table);
  equal('the reports after an own program', await reports(table), ['attempt program: retry']);
});

check('a voice says every command that is chosen, and every single step', known('&level=2'), async (table) => {
  for (const name of ['forward', 'turn-right']) await command(table, name).click();
  await oneStep(table).click();
  await robotAt(table, [0, 0]);
  equal('the voice', (await table.log()).filter((line) => line.startsWith('say ')), ['say "Forward"', 'say "Turn right"', 'say "Forward"']);
});

/* ---------- Keys, mouse and fingers ---------- */

check('keys build a program, move a bead and start it', known('&level=2'), async (table) => {
  const { keyboard } = table.page;
  await command(table, 'forward').focus();
  for (const key of ['Enter', 'Enter', 'Tab', 'Tab', 'Enter']) await keyboard.press(key);
  equal('the program', await program(table), ['1. Forward', '2. Forward', '3. Turn right']);
  await bead(table, 3).press('Enter');
  equal('the first place', await table.focused(), 'place gap::0');
  await keyboard.press('ArrowRight');
  await keyboard.press('Enter');
  equal('the program after the move', await program(table), ['1. Forward', '2. Turn right', '3. Forward']);
  await command(table, 'forward').press('Space');
  await play(table).press('Enter');
  await reported(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('the mouse fills a ring and takes a bead out, and undo brings it back', known('&level=3'), async (table) => {
  const { page, mouse, at, settled } = table;
  for (const name of ['forward', 'turn-right', 'repeat']) await command(table, name).click();
  await settled();
  await mouse(await at(command(table, 'forward')), await at(page.locator('.rg-place[data-next]')));
  const whole = ['1. Forward', '2. Turn right', '3. Repeat', '3.1. Forward'];
  equal('the program', await program(table), whole);

  const times = page.locator('.rg-times button');
  await times.click();
  equal('the ring after a touch', await times.getAttribute('aria-label'), 'Repeat 3 times');
  await times.press('ArrowDown');
  equal('the ring after a key', await times.getAttribute('aria-label'), 'Repeat 2 times');

  await settled();
  await mouse(await at(bead(table, 2)), await at(page.locator('.rg-board')));
  equal('without the second bead', await program(table), ['1. Forward', '2. Repeat', '2.1. Forward']);
  await page.getByRole('button', { name: 'Undo' }).click();
  equal('the program after undo', await program(table), whole);
  await play(table).click();
  await reported(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('a ring waits for its first bead, and its number counts while it goes round', demo('Loops', '&hint=2'), async (table) => {
  const { page } = table;
  const last = async () => (await program(table)).at(-1);
  const number = () => page.locator('.rg-times').innerText();
  truthy(`no ring at the end of ${await program(table)}`, (await last()).endsWith('Repeat'));
  equal('the number', await number(), '2');
  // The hint knows what belongs into the ring.
  await page.locator('.rg-shelf [data-piece]:has([data-state="hint"])').click();
  truthy(`nothing in the ring: ${await program(table)}`, /^\d\.1\. /.test(await last()));
  while ((await number()) !== '1') await oneStep(table).click();
  await oneStep(table).click();
  equal('the number when the ring goes round again', await number(), '2');
});

check(
  'two taps move, exchange and take out a bead',
  known('&tap=1'),
  async (table) => {
    const { page, tap, settled } = table;
    for (const name of ['go-right', 'go-up', 'go-left', 'go-down']) await tap(command(table, name));
    await settled();
    await tap(bead(table, 1));
    await tap(page.locator('[data-place="gap::2"]'));
    equal('after the move', await program(table), ['1. Up', '2. Right', '3. Left', '4. Down']);
    await settled();
    await tap(bead(table, 3));
    await tap(command(table, 'go-right'));
    equal('after the exchange', await program(table), ['1. Up', '2. Right', '3. Right', '4. Down']);
    await settled();
    await tap(bead(table, 4));
    await tap(page.locator('.rg-bead:has([data-view="held"]) + .rg-take-out'));
    equal('after taking one out', await program(table), ['1. Up', '2. Right', '3. Right']);
    await tap(play(table));
    await reported(table, 'complete');
    equal('the reports', await reports(table), SOLVED);
  },
  { hasTouch: true, viewport: { width: 1024, height: 768 } },
);

check('a trembling tap counts once, and a full string takes no more but can be changed', known(), async (table) => {
  const { page, at, wobble } = table;
  await wobble(await at(command(table, 'go-up')));
  equal('after a trembling tap', await program(table), ['1. Up']);
  // Faster than any finger, and more often than there are places.
  await command(table, 'go-up').evaluate((piece) => Array.from({ length: 40 }, () => piece.click()));
  const [, used, room] = /(\d+) of (\d+)/.exec(await page.locator('.rg-string').getAttribute('aria-label'));
  equal('the places used', used, room);
  equal('the beads', (await program(table)).length, Number(room));
  await bead(table, 2).click();
  await command(table, 'go-right').click();
  equal('the start after an exchange', (await program(table)).slice(0, 3), ['1. Up', '2. Right', '3. Up']);
});

check('the window may change its size at any time', known(), async (table) => {
  const { page } = table;
  await command(table, 'go-up').click();
  await page.setViewportSize({ width: 768, height: 1024 });
  await command(table, 'go-right').click();
  await page.setViewportSize({ width: 1366, height: 768 });
  await command(table, 'go-right').click();
  await play(table).click();
  await page.setViewportSize({ width: 768, height: 1024 });
  await reported(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

/* ---------- Help and the answer ---------- */

/** Does what the second hint says until the robot has arrived. */
async function followHints(table) {
  const { page } = table;
  const start = page.locator('.rg-play[data-glow]');
  // The number of a ring, a command on the shelf, or the button that takes a bead out.
  const glowing = page.locator('.rg-times:has([data-state="hint"]), .rg-shelf [data-piece]:has([data-state="hint"]), .rg-take-out[data-shown]');
  for (let step = 0; step < 60; step++) {
    if (await start.count()) {
      await start.click();
      return reported(table, 'complete');
    }
    await glowing.click();
  }
  throw new Error(`the hints never lead to the goal: ${await program(table)}`);
}

for (const [name, level] of [['Game', 1], ['Maze', 3], ['Loops', 3], ['Debug', 1], ['Debug', 2], ['Debug', 3]]) {
  check(`hints lead to the goal: ${name}, level ${level}`, demo(name, `&level=${level}&hint=2&speed=4`), async (table) => {
    await followHints(table);
    equal('the reports', await reports(table), SOLVED);
  });
}

check('the answer is built and walked without a report', demo('Loops', '&level=3&reveal=1&speed=4'), async (table) => {
  await robotAt(table, await tileOf(table, '.rg-goal'));
  truthy('the answer is not on the string', (await program(table)).length > 0);
  equal('the reports', await reports(table), []);
});

/* ---------- The map editor ---------- */

check('a teacher draws maps with the mouse and with keys', demo('EditorNarrow'), async (table) => {
  const { page, at, mouse } = table;
  const { keyboard } = page;
  const tile = (x, y) => page.locator(`.rg-canvas button[aria-label^="Column ${x}, row ${y}"]`);
  const tool = (name) => page.getByRole('radio', { name, exact: true });
  const result = async () => (await page.locator('.rg-editor-result').textContent()).trim();
  equal('the map of the demo', await result(), 'Can be solved in 19 steps');

  // One quick stroke over a whole row.
  await tool('Eraser').check();
  await mouse(await at(tile(1, 2)), await at(tile(8, 2)), { steps: 2 });
  equal('without the second row', await result(), 'Can be solved in 5 steps');

  await tool('Obstacle').check();
  await tile(1, 1).focus();
  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'Enter']) await keyboard.press(key);
  equal('with the way blocked', await result(), 'The robot cannot reach everything');
  await keyboard.press('Enter');
  equal('open again', await result(), 'Can be solved in 5 steps');

  // On its way the robot leaves everything where it is.
  await tool('Robot').check();
  await mouse(await at(tile(1, 1)), await at(tile(2, 6)));
  equal('the robot below the obstacles', await tile(2, 6).getAttribute('aria-label'), 'Column 2, row 6: Robot');
  equal('an obstacle on its way', await tile(2, 4).getAttribute('aria-label'), 'Column 2, row 4: Obstacle');

  await page.getByRole('button', { name: 'Draw a map' }).click();
  equal('a new map', await result(), 'Can be solved in 3 steps');
  await page.getByRole('button', { name: 'Invent a map' }).click();
  equal('the maps', await page.locator('.rg-editor-maps > button').count(), 3);
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Remove the map' }).click();
  truthy('no word about invented maps', await page.getByText('the game invents new ones').isVisible());
});

await runChecks();
