// Plays sudokus in a real browser: a mouse, a finger and keys, something that does not fit, notes, hints and a pause.
import { createRng } from '@zero1/core';
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { sudoku } from './logic.ts';

const GAME = 'demo=engines/sudoku/sudoku&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
const RULES = { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 };
/** The same puzzles as on the screen. */
const puzzles = (config, difficulty) =>
  sudoku.plan(sudoku.schema.parse(config), { lang: 'en', numerals: 'western', difficulty, rules: RULES, rng: createRng(1), catalog: {}, resource: (id) => ({ id }) }).map(({ puzzle }) => puzzle);
const NUMBERS = { signs: 'numbers' };
const FRUIT = { items: ['apple', 'banana', 'strawberry', 'grapes', 'pear', 'watermelon', 'pineapple', 'cherry'] };

const gapsOf = ({ given }) => given.flatMap((sign, cell) => (sign ? [] : [cell]));
const cell = (page, index) => page.locator(`[data-cell="${index}"]`);
/** The square that calls for the first tap never holds still, so nobody waits for that. */
const tapCell = (page, index) => cell(page, index).click({ force: true });
const sign = (page, value) => page.locator(`.sd-button[data-sign="${value}"]`);
const kindOf = (page, index) => cell(page, index).getAttribute('data-kind');
const count = (lines, text) => lines.filter((line) => line.includes(text)).length;
const isDone = ({ page }) => page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'));
/** A sign that is in the row of a gap already. */
const wrongFor = ({ size, given }, index) => given.find((value, other) => value && Math.floor(other / size) === Math.floor(index / size));

check('a whole round with the mouse: the first tap on a sign counts, then square and sign, sign and square, and a pull', `${GAME}Numbers&level=1`, async (table) => {
  const { page } = table;
  const [puzzle] = puzzles(NUMBERS, 1);
  const first = Number(await page.locator('[data-chosen]').getAttribute('data-cell'));
  await sign(page, puzzle.solution[first]).click();
  equal('the square that was chosen', await kindOf(page, first), 'own');
  const [a, b, ...rest] = gapsOf(puzzle).filter((gap) => gap !== first);
  await tapCell(page, a);
  await sign(page, puzzle.solution[a]).click();
  equal('square, then sign', await kindOf(page, a), 'own');
  await sign(page, puzzle.solution[b]).click();
  equal('the sign waits', await sign(page, puzzle.solution[b]).getAttribute('aria-pressed'), 'true');
  await tapCell(page, b);
  equal('sign, then square', await kindOf(page, b), 'own');
  for (const gap of rest) await table.mouse(await table.at(sign(page, puzzle.solution[gap])), await table.at(cell(page, gap)));
  await isDone(table);
  const log = await table.log();
  equal('right answers', count(log, ': correct'), 4);
  equal('complete', count(log, 'complete'), 1);
});

check('two equal signs look at each other, and the one that came goes home', `${GAME}Numbers&level=1`, async (table) => {
  const { page } = table;
  const [puzzle] = puzzles(NUMBERS, 1);
  const first = Number(await page.locator('[data-chosen]').getAttribute('data-cell'));
  await sign(page, wrongFor(puzzle, first)).click();
  truthy('nobody looks', (await page.locator('.sd-eyes').count()) >= 2);
  equal('mistakes', count(await table.log(), ': retry'), 1);
  await page.waitForFunction(() => !document.querySelector('.sd-eyes'));
  equal('the square', await kindOf(page, first), 'gap');
  // It is still chosen, so the next try is one tap.
  await sign(page, puzzle.solution[first]).click();
  equal('the square', await kindOf(page, first), 'own');
});

check('a whole round with a finger on a phone, in Arabic', `${GAME}Game&level=2&lang=ar`, async (table) => {
  const { page } = table;
  const [puzzle] = puzzles(FRUIT, 2);
  for (const [i, gap] of gapsOf(puzzle).entries()) {
    if (i % 3 === 2) {
      const from = await table.at(sign(page, puzzle.solution[gap]));
      const { height } = await cell(page, gap).boundingBox();
      const to = await table.at(cell(page, gap));
      // The sign floats above the finger.
      await table.swipe(from, { x: to.x, y: to.y + height * 0.7 });
    } else {
      await table.tap(cell(page, gap));
      if ((await cell(page, gap).getAttribute('data-chosen')) === null) throw new Error('not chosen');
      await table.tap(sign(page, puzzle.solution[gap]));
    }
    equal(`gap ${gap}`, await kindOf(page, gap), 'own');
  }
  await isDone(table);
  const log = await table.log();
  equal('questions of four rows', count(log, ': correct'), new Set(gapsOf(puzzle).map((gap) => Math.floor(gap / 4))).size);
  equal('mistakes', count(log, ': retry'), 0);
}, PHONE);

check('a whole 9 × 9 with keys only: arrows, digits and Backspace', `${GAME}Numbers&level=3&round=2`, async (table) => {
  const { page } = table;
  const puzzle = puzzles(NUMBERS, 3)[2];
  const { size, solution } = puzzle;
  const start = await page.locator('.sd-square[tabindex="0"]').getAttribute('data-cell');
  await page.locator('.sd-square[tabindex="0"]').focus();
  let at = Number(start);
  const go = async (to) => {
    for (; Math.floor(at / size) < Math.floor(to / size); at += size) await page.keyboard.press('ArrowDown');
    for (; Math.floor(at / size) > Math.floor(to / size); at -= size) await page.keyboard.press('ArrowUp');
    for (; at < to; at++) await page.keyboard.press('ArrowRight');
    for (; at > to; at--) await page.keyboard.press('ArrowLeft');
  };
  const [first, ...rest] = gapsOf(puzzle);
  await go(first);
  await page.keyboard.press(String(solution[first]));
  equal('written', await kindOf(page, first), 'own');
  await page.keyboard.press('Backspace');
  equal('rubbed out', await kindOf(page, first), 'gap');
  for (const gap of [first, ...rest]) {
    await go(gap);
    await page.keyboard.press(String(solution[gap]));
  }
  await isDone(table);
  const right = count(await table.log(), ': correct');
  truthy(`${right} questions`, right <= 8 && right >= 6);
});

check('notes: a pencil writes small numbers, and a number that is found takes them away', `${GAME}Cages&level=2`, async ({ page }) => {
  const [puzzle] = puzzles({ cages: true }, 2);
  const [a] = gapsOf(puzzle);
  const other = puzzle.solution[a] === 1 ? 2 : 1;
  await tapCell(page, a);
  await page.locator('[data-tool="pencil"]').click();
  await sign(page, puzzle.solution[a]).click();
  await sign(page, other).click();
  equal('notes', (await cell(page, a).textContent()).split('').sort().join(''), [puzzle.solution[a], other].sort().join(''));
  equal('still a gap', await kindOf(page, a), 'gap');
  await sign(page, other).click();
  equal('one note less', await cell(page, a).textContent(), String(puzzle.solution[a]));
  await page.locator('[data-tool="pencil"]').click();
  await sign(page, puzzle.solution[a]).click();
  equal('written', await kindOf(page, a), 'own');
  await tapCell(page, a);
  await page.locator('[data-tool="eraser"]').click();
  equal('rubbed out', await kindOf(page, a), 'gap');
});

check('a sign of our own can be pulled to another square and off the board, a given one stays', `${GAME}Numbers&level=2`, async (table) => {
  const { page } = table;
  const [puzzle] = puzzles(NUMBERS, 2);
  const a = gapsOf(puzzle)[0];
  await tapCell(page, a);
  await sign(page, puzzle.solution[a]).click();
  await table.mouse(await table.at(cell(page, a)), { x: 40, y: 400 });
  equal('off the board', await kindOf(page, a), 'gap');
  const given = puzzle.given.findIndex(Boolean);
  await table.mouse(await table.at(cell(page, given)), { x: 40, y: 400 });
  equal('given', await kindOf(page, given), 'given');
});

check('a sign that is flicked in with one single movement arrives, too', `${GAME}Numbers&level=1`, async (table) => {
  const { page } = table;
  const [puzzle] = puzzles(NUMBERS, 1);
  for (const gap of gapsOf(puzzle)) {
    const [from, to] = [await table.at(sign(page, puzzle.solution[gap])), await table.at(cell(page, gap))];
    // All in one breath, so that nothing is drawn in between.
    await page.evaluate(([from, to]) => {
      const send = (type, { x, y }) => (type === 'pointerdown' ? document.elementFromPoint(x, y) : document.querySelector('.sd-game')).dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', button: 0 }));
      document.querySelector('.sd-game').setPointerCapture = () => {};
      send('pointerdown', from);
      send('pointermove', to);
      send('pointerup', to);
    }, [from, to]);
    await page.waitForFunction((gap) => document.querySelector(`[data-cell="${gap}"]`).dataset.kind === 'own', gap, { timeout: 5000 });
  }
  await isDone(table);
});

check('the first hint shows where, the second one fills it in, and a wrong guess is looked at first', `${GAME}Numbers&level=2&round=3`, async (table) => {
  const { page } = table;
  const puzzle = puzzles(NUMBERS, 2)[3];
  const bulb = page.locator('.z1-harness-top button');
  // A guess with nothing against it, which is wrong all the same.
  const { size, given, solution } = puzzle;
  const sees = (one, other) => one !== other && (one % size === other % size || Math.floor(one / size) === Math.floor(other / size) || (Math.floor(one / size / 2) === Math.floor(other / size / 2) && Math.floor((one % size) / 3) === Math.floor((other % size) / 3)));
  const guess = gapsOf(puzzle).flatMap((gap) => [1, 2, 3, 4, 5, 6].filter((value) => value !== solution[gap] && !given.some((old, other) => old === value && sees(gap, other))).map((value) => [gap, value]))[0];
  await tapCell(page, guess[0]);
  await sign(page, guess[1]).click();
  equal('the guess stays', await kindOf(page, guess[0]), 'own');
  equal('no remark', count(await table.log(), 'attempt'), 0);
  await bulb.click();
  equal('the hint', Number(await page.locator('[data-chosen]').getAttribute('data-cell')), guess[0]);
  await bulb.click();
  equal('put right', await cell(page, guess[0]).textContent(), String(solution[guess[0]]));
  await page.locator('.z1-harness-top button').click();
  await page.waitForFunction(() => !document.querySelector('[data-kind="gap"]'));
  equal('the solution', (await page.locator('.sd-square').allTextContents()).map(Number), solution);
  equal('nothing is complete', count(await table.log(), 'complete'), 0);
});

check('nothing happens while the game is paused', `${GAME}Numbers&level=1&paused=1`, async (table) => {
  const { page } = table;
  await sign(page, 1).click();
  await page.keyboard.press('2');
  await tapCell(page, 0);
  equal('reports', (await table.log()).length, 0);
  equal('own signs', await page.locator('[data-kind="own"]').count(), 0);
});

check('ten quick taps on the last sign end the round once', `${GAME}Cages&level=1`, async (table) => {
  const { page } = table;
  const [puzzle] = puzzles({ cages: true }, 1);
  const gaps = gapsOf(puzzle);
  for (const gap of gaps) {
    await tapCell(page, gap);
    await sign(page, puzzle.solution[gap]).click({ clickCount: gap === gaps.at(-1) ? 10 : 1 });
  }
  await isDone(table);
  equal('complete', count(await table.log(), 'complete'), 1);
});

check('a telephone held upright has room for nine rows, a small one gets six', `${GAME}Numbers&level=3&round=2&bare=1`, async ({ page }) => {
  const rows = async () => Math.sqrt(await page.locator('.sd-square').count());
  await page.waitForSelector('.sd-square');
  equal('rows', await rows(), 9);
  truthy('squares for a finger', (await cell(page, 0).boundingBox()).width >= 33);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.reload();
  await page.waitForSelector('.sd-square');
  equal('rows', await rows(), 6);
}, PHONE);

await runChecks();
