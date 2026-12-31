// Plays with marbles in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/last-marble/last-marble.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/last-marble/last-marble&name=${name}${more}`;
const place = ({ page }, index) => page.locator(`[data-place="${index}"]`);
const marbles = ({ page }) => page.evaluate(() => document.querySelectorAll('.lm-place[data-place]').length);
const tool = ({ page }, name) => page.getByRole('button', { name, exact: true });
const beside = ({ page }) => page.getByRole('switch').click();
/** The child may move, or everything is over. */
const ready = ({ page }) => page.waitForFunction(() => document.querySelector('.lm-board[data-open], .mt-says'));
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = ({ page }, report) => page.waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report);
const WON = ['attempt played: correct', 'attempt not-lost: correct', 'attempt won: correct', 'complete'];

check('two children take turns with the mouse, and whoever wakes the sleepy one has lost', demo('Game'), async (table) => {
  await beside(table);
  const start = await marbles(table);
  for (let left = start; left > 0; left--) {
    equal('marbles', await marbles(table), left);
    await place(table, left - 1).click();
  }
  // Zero began, so with an even number One has taken the last marble.
  await table.page.locator('.mt-says', { hasText: start % 2 === 0 ? 'Zero wins!' : 'One wins!' }).waitFor();
  await reported(table, 'complete');
  equal('the reports', await reports(table), WON);
});

check('a finger takes three at once, and a marble too far away shakes its head', demo('Game', '&lang=ar&level=2'), async (table) => {
  await beside(table);
  const start = await marbles(table);
  await table.tap(place(table, start - 4));
  equal('marbles after a tap too far away', await marbles(table), start);
  await table.tap(place(table, start - 3));
  equal('marbles after a tap on the third', await marbles(table), start - 3);
  truthy('the number that is left is said', (await table.log()).some((line) => line.includes(String(start - 3))));
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('with keys only, and the keys stay at the open end', demo('Game'), async (table) => {
  const { page } = table;
  const start = await marbles(table);
  await page.locator('.lm-place[tabindex="0"]').focus();
  equal('the marble', await table.focused(), `place ${start - 1}`);
  await page.keyboard.press('Enter');
  await page.waitForFunction((start) => document.querySelectorAll('.lm-place[data-place]').length < start - 1, start);
  await ready(table);
  equal('the marble in the next turn', await table.focused(), `place ${(await marbles(table)) - 1}`);
});

check('taking back brings the marbles home', demo('Game'), async (table) => {
  const start = await marbles(table);
  await place(table, start - 2).click();
  await table.page.waitForFunction((start) => document.querySelectorAll('.lm-place[data-place]').length < start - 2, start);
  await ready(table);
  await tool(table, 'Take back').click();
  equal('marbles', await marbles(table), start);
  equal('marbles that still roll', await table.page.locator('.lm-leaving').count(), 0);
});

check('a whole row can be taken, but only one', demo('Heaps', '&level=3'), async (table) => {
  await beside(table);
  const start = await marbles(table);
  const rows = await table.page.evaluate(() => [...document.querySelectorAll('.lm-track')].map((track) => track.querySelectorAll('[data-place]').length));
  equal('all rows together', rows[0] + rows[1] + rows[2], start);
  await table.page.locator('.lm-track').nth(1).locator('[data-place]').first().click();
  equal('marbles', await marbles(table), start - rows[1]);
});

check('a tip shows the marble and says why', demo('Game', '&level=2&hint=2'), async (table) => {
  await table.page.locator('.lm-place[data-tip]').first().waitFor();
  truthy('the trick is said', (await table.log()).some((line) => line.includes('leave')));
});

check('two quick children do not wait for each other’s marbles, and taking back brings both home', demo('Game'), async (table) => {
  await beside(table);
  const start = await marbles(table);
  const rolling = () => table.page.locator('.lm-leaving').count();
  for (const index of [start - 1, start - 2]) await place(table, index).click();
  equal('marbles', await marbles(table), start - 2);
  equal('marbles that roll', await rolling(), 2);
  await tool(table, 'Take back').click();
  equal('marbles that roll after one move back', await rolling(), 1);
  await tool(table, 'Take back').click();
  equal('marbles in the row again', [await marbles(table), await rolling()], [start, 0]);
});

await runChecks();
