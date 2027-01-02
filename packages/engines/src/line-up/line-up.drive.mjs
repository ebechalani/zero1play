// Plays both games in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/line-up/line-up.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/line-up/line-up&name=${name}${more}`;
const place = ({ page }, index) => page.locator(`[data-place="${index}"]`);
const tool = ({ page }, name) => page.getByRole('button', { name, exact: true });
const beside = ({ page }) => page.getByRole('switch').click();
/** The child may move, or everything is over. */
const ready = ({ page }) => page.waitForFunction(() => document.querySelector('.lu-tray[data-open], .lu-next, .mt-says'));
const isOver = ({ page }) => page.evaluate(() => document.querySelector('.mt-says') !== null);
/** How many pieces lie on the board. */
const pieces = ({ page }) => page.evaluate(() => document.querySelectorAll('.lu-drop, .lu-piece').length);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = ({ page }, report) => page.waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report);
const WON = ['attempt played: correct', 'attempt not-lost: correct', 'attempt won: correct', 'complete'];
const LOST = ['attempt played: correct', 'attempt not-lost: retry', 'attempt won: retry', 'complete'];

check('two children play with the mouse, and the round is complete', demo('Game'), async (table) => {
  await beside(table);
  for (const cell of [0, 3, 1, 4, 2]) await place(table, cell).click();
  await table.page.locator('.mt-says', { hasText: 'Zero has the row!' }).waitFor();
  equal('hopping pieces', await table.page.locator('[data-look="winning"]').count(), 3);
  await reported(table, 'complete');
  equal('the reports', await reports(table), WON);
  // The next round begins, and there are still two children.
  await table.page.waitForFunction(() => document.querySelectorAll('.lu-drop').length === 0);
  equal('the switch', await table.page.getByRole('switch').getAttribute('aria-checked'), 'true');
});

check('fingers let pieces fall, and a full column shakes its head', demo('Four', '&lang=ar'), async (table) => {
  await beside(table);
  for (const column of [1, 1, 1, 1, 1]) {
    await table.tap(place(table, column));
    // A second tap on the same column counts when the first piece lies still.
    await table.page.waitForFunction(() => [...document.querySelectorAll('.lu-fall')].every((piece) => piece.getAnimations().every(({ playState }) => playState === 'finished')));
  }
  equal('pieces', await pieces(table), 5);
  await table.tap(place(table, 1));
  equal('pieces after a tap on a full column', await pieces(table), 5);
  for (const column of [2, 0, 3, 0, 4, 0, 5]) await table.tap(place(table, column));
  await reported(table, 'complete');
  equal('the reports', await reports(table), WON);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('the hanging piece is pulled to a column, with a mouse and with a finger', demo('Four', '&lang=ar'), async (table) => {
  const { page } = table;
  await beside(table);
  const at = async (column) => table.at(place(table, column));
  const filled = () => page.evaluate(() => [...document.querySelectorAll('.lu-piece')].map((piece) => Number(piece.style.getPropertyValue('--x'))).sort());
  const [from, to] = [await at(2), await at(5)];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  equal('the columns with a piece', await filled(), [5]);
  await table.swipe(to, await at(0));
  equal('the columns with a piece', await filled(), [0, 5]);
}, { hasTouch: true });

check('with keys only: Tab goes to the board, arrows walk, Enter plays', demo('Four', '&lang=ar'), async (table) => {
  const { page } = table;
  await page.locator('.lu-column[tabindex="0"]').focus();
  // To the right is to the right, also in Arabic.
  await page.keyboard.press('ArrowRight');
  equal('the column', (await table.focused()), 'place 4');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelectorAll('.lu-piece').length === 2);
  await ready(table);
  for (const key of ['ArrowLeft', 'ArrowLeft', 'Enter']) await page.keyboard.press(key);
  await page.waitForFunction(() => document.querySelectorAll('.lu-piece').length === 4);
  truthy('no move was announced', (await table.log()).some((line) => line.replace(/\p{M}/gu, '').includes('العمود 5')));
});

check('taking back a move takes back the answer as well', demo('Game'), async (table) => {
  await place(table, 4).click();
  await ready(table);
  await table.page.waitForFunction(() => document.querySelectorAll('.lu-drop').length === 2);
  await tool(table, 'Take back').click();
  equal('pieces', await pieces(table), 0);
  equal('undo', await tool(table, 'Take back').isDisabled(), true);
});

check('a hint shows a good place until somebody moves', demo('Game', '&level=3'), async (table) => {
  await place(table, 0).click();
  await table.page.waitForFunction(() => document.querySelectorAll('.lu-drop').length === 2);
  for (let i = 0; i < 3; i++) {
    await table.page.locator('.z1-harness-bar button').first().click();
    await table.page.locator('.mt-mark[data-kind="tip"]').waitFor();
  }
  await table.page.locator('.lu-hollow:has(.mt-mark)').click();
  equal('tips', await table.page.locator('.mt-mark').count(), 0);
  equal('the reports', await reports(table), []);
});

check('nobody moves while the game is paused', demo('Game', '&paused=1'), async (table) => {
  await place(table, 4).click();
  await table.page.waitForTimeout(1200);
  equal('pieces', await pieces(table), 0);
});

/** Two taps within a blink. They say themselves when they happened, because a busy computer gets around to the second one much later. */
const tapTwice = (column) => column.evaluate((column) => {
  const now = performance.now();
  const tap = (timeStamp) => column.dispatchEvent(Object.defineProperty(new MouseEvent('click', { bubbles: true }), 'timeStamp', { value: timeStamp }));
  tap(now);
  return new Promise((done) => setTimeout(() => done(tap(now + 120)), 60));
});

check('a double tap does not play the piece of the other child', demo('Four'), async (table) => {
  await beside(table);
  await tapTwice(place(table, 2));
  equal('pieces', await pieces(table), 1);
  // Later the same column is as good as any other.
  await table.page.waitForTimeout(400);
  await place(table, 2).click();
  equal('pieces', await pieces(table), 2);
});

check('a falling piece waits behind a menu', demo('Four'), async (table) => {
  const { page } = table;
  const isLanded = () => page.evaluate(() => !document.querySelector('.lu-fall').getAnimations().some(({ playState }) => playState !== 'finished'));
  await beside(table);
  // The page opens the menu itself, because a message to a busy browser may come when the piece has landed.
  await page.evaluate(async () => {
    document.querySelector('.lu-column').click();
    await new Promise((done) => setTimeout(done, 30));
    [...document.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Pause' || button.getAttribute('aria-label') === 'Pause').click();
  });
  await page.waitForTimeout(1500);
  equal('it has landed behind the menu', await isLanded(), false);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.waitForFunction(() => !document.querySelector('.lu-fall').getAnimations().some(({ playState }) => playState !== 'finished'));
});

check('after a lost match there is another one, and then the way on', demo('Four', '&level=3'), async (table) => {
  const { page } = table;
  const lose = async () => {
    for (let i = 0; i < 40; i++) {
      await ready(table);
      if (await isOver(table)) return;
      // Clumsy on purpose: always in the first column that is still open.
      await page.locator('.lu-column[data-open]').first().click().catch(() => {});
      await page.waitForTimeout(200);
    }
  };
  await lose();
  equal('the reports before the child has chosen', await reports(table), []);
  await tool(table, 'Another match').click();
  equal('pieces', await pieces(table), 0);
  await lose();
  await tool(table, 'Go on').click();
  await reported(table, 'complete');
  equal('the reports', await reports(table), LOST);
});

await runChecks();
