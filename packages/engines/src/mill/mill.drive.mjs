// Plays all three boards in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/mill/mill.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/mill/mill&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
const place = ({ page }, at) => page.locator(`.ml-place[data-place="${at}"]`);
const tool = ({ page }, name) => page.getByRole('button', { name, exact: true });
const beside = ({ page }) => page.getByRole('switch').click();
const hint = ({ page }) => page.locator('.z1-harness-bar button').first().click();
/** The child may move, or everything is over. */
const ready = ({ page }) => page.waitForFunction(() => document.querySelector('.ml-area[data-open], .mt-says'));
/** Nothing is on its way any more. */
const still = ({ page }) => page.waitForFunction(() => document.getAnimations().every((one) => one.effect?.getTiming().iterations === Infinity || one.playState === 'finished'));
/** The places with a piece on them. */
const pieces = ({ page }, side) => page.evaluate((side) => [...document.querySelectorAll('.ml-piece')].filter((one) => one.querySelector(`.mt-piece[data-side="${side}"]`)).map((one) => Number(one.dataset.at)).sort((a, b) => a - b), side);
const have = ({ page }, count) => page.waitForFunction((count) => document.querySelectorAll('.ml-piece').length === count, count);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = ({ page }, report) => page.waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report);
const WON = ['attempt played: correct', 'attempt not-lost: correct', 'attempt won: correct', 'complete'];
/** Puts, slides and takes: every number is a tap on this place. */
const tap = async (table, places, press = (locator) => locator.click()) => {
  for (const at of places) await press(place(table, at));
};

check('two children put, slide and close a line with the mouse', demo('Three'), async (table) => {
  await beside(table);
  await tap(table, [0, 3, 1, 4, 5, 8]);
  // Nothing is chosen yet, so an empty place does nothing.
  await tap(table, [2]);
  equal('the rings', await pieces(table, 0), [0, 1, 5]);
  await tap(table, [5, 2]);
  equal('the rings', await pieces(table, 0), [0, 1, 2]);
  await table.page.locator('.mt-says', { hasText: 'Zero has the line!' }).waitFor();
  equal('hopping pieces', await table.page.locator('[data-look="winning"]').count(), 3);
  await reported(table, 'complete');
  equal('the reports', await reports(table), WON);
  await have(table, 0);
});

check('fingers close mills and take pieces, but none out of a mill', demo('Nine', '&lang=ar'), async (table) => {
  await beside(table);
  const press = table.tap;
  await tap(table, [0, 3, 1, 4, 2], press);
  equal('pieces to take', await table.page.locator('.ml-piece[data-take]').count(), 2);
  // An empty place cannot be taken.
  await tap(table, [8, 3], press);
  equal('the bars', await pieces(table, 1), [4]);
  equal('taken', await table.page.locator('.ml-waits[data-taken]').count(), 1);
  await tap(table, [15, 23, 16, 21, 17], press);
  equal('pieces in a mill', await table.page.locator('.ml-piece[data-safe]').count(), 3);
  await tap(table, [0], press);
  equal('the rings', await pieces(table, 0), [0, 1, 2, 21, 23]);
  await tap(table, [23], press);
  equal('the rings', await pieces(table, 0), [0, 1, 2, 21]);
  truthy('the move was announced', (await table.log()).some((line) => line.replace(/\p{M}/gu, '').includes('أخذ القطعة')));
}, PHONE);

check('pieces are pulled out of the rack and along the lines, with a mouse and a finger', demo('Three', '&level=2'), async (table) => {
  const { page } = table;
  await page.setViewportSize({ width: 844, height: 390 });
  await beside(table);
  const waiting = page.locator('.ml-side .ml-waits[data-next]');
  const mid = async (at) => table.at(place(table, at));
  // The middle is closed for the first piece: it goes home.
  await table.mouse(await table.at(waiting), await mid(4));
  await still(table);
  equal('the rings', await pieces(table, 0), []);
  await table.mouse(await table.at(waiting), await mid(0));
  await still(table);
  equal('the rings', await pieces(table, 0), [0]);
  await table.swipe(await table.at(waiting), await mid(4));
  await still(table);
  equal('the bars', await pieces(table, 1), [4]);
  await tap(table, [1, 2, 6, 3]);
  await still(table);
  // Two places away is too far.
  await table.mouse(await mid(1), await mid(8));
  await still(table);
  equal('the rings', await pieces(table, 0), [0, 1, 6]);
  await tap(table, [1]);
  await table.swipe(await mid(6), await mid(7));
  await still(table);
  equal('the rings', await pieces(table, 0), [0, 1, 7]);
}, { hasTouch: true });

check('with keys only: Tab goes to the board, arrows walk, Enter plays, Escape puts back', demo('Six', '&lang=ar'), async (table) => {
  const { page } = table;
  await page.locator('.ml-place[tabindex="0"]').focus();
  equal('the place', await table.focused(), 'place 8');
  // To the right is to the right, also in Arabic.
  await page.keyboard.press('ArrowRight');
  equal('the place', await table.focused(), 'place 9');
  await page.keyboard.press('Enter');
  await have(table, 2);
  await beside(table);
  await tap(table, [0, 1, 2, 3, 6, 4, 7, 9, 5, 13, 12, 14]);
  equal('all are put', [await pieces(table, 0), await pieces(table, 1)], [[0, 2, 5, 6, 7, 12], [1, 3, 4, 9, 13, 14]]);
  await place(table, 12).focus();
  await page.keyboard.press('Enter');
  equal('chosen', await page.locator('[data-look="chosen"]').count(), 1);
  await page.keyboard.press('Escape');
  equal('chosen', await page.locator('[data-look="chosen"]').count(), 0);
  for (const key of ['Enter', 'ArrowLeft', 'Enter']) await page.keyboard.press(key);
  equal('the rings', await pieces(table, 0), [0, 2, 5, 6, 7, 11]);
});

check('a hint shows a good move until somebody moves, and taking back takes the answer back', demo('Nine', '&level=2'), async (table) => {
  const { page } = table;
  for (let i = 0; i < 3; i++) {
    await hint(table);
    await page.locator('.mt-mark[data-kind="tip"]').waitFor();
  }
  await page.locator('.ml-place:has(.mt-mark[data-kind="tip"])').click();
  equal('tips', await page.locator('.mt-mark[data-kind="tip"]').count(), 0);
  await have(table, 2);
  await ready(table);
  await tool(table, 'Take back').click();
  await have(table, 0);
  equal('the reports', await reports(table), []);
});

check('the past is told after the last match, before the round is complete', demo('Past'), async (table) => {
  await beside(table);
  await tap(table, [0, 3, 1, 4, 5, 8, 5, 2]);
  await table.page.locator('.ml-history').waitFor();
  equal('the reports', await reports(table), WON.slice(0, 3));
  await reported(table, 'complete');
  equal('told', (await table.log()).filter((line) => line.startsWith('say') && line.includes('Romans')).length, 1);
  equal('the reports', await reports(table), WON);
});

check('nobody moves while the game is paused', demo('Nine', '&paused=1'), async (table) => {
  await tap(table, [0, 4]);
  await table.page.waitForTimeout(1500);
  await have(table, 0);
});

/** Any move at all, chosen by a number, until the match is over. */
const playOn = async (table) => {
  const { page } = table;
  for (let i = 0; i < 260; i++) {
    await ready(table);
    if (await page.locator('.mt-says').count()) return;
    const isChosen = await page.evaluate((i) => {
      const some = (selector) => {
        const all = [...document.querySelectorAll(selector)];
        return all[(i * 7) % (all.length || 1)];
      };
      const [take, piece] = [some('.ml-piece[data-take]'), some('.ml-piece:has([data-look="movable"])')];
      const at = take?.dataset.at ?? piece?.dataset.at ?? some('.ml-place[data-target]')?.dataset.place;
      document.querySelector(`.ml-place[data-place="${at}"]`)?.click();
      return !take && piece !== undefined;
    }, i);
    if (isChosen) {
      await page.waitForFunction(() => document.querySelector('.ml-place[data-target]'));
      await page.evaluate((i) => {
        const all = [...document.querySelectorAll('.ml-place[data-target]')];
        all[(i * 5) % all.length].click();
      }, i);
    }
  }
  throw new Error('the match never ends');
};
check('a clumsy child plays a whole match against the friend, and then another one', demo('Nine', '&level=3&speed=4'), async (table) => {
  await playOn(table);
  equal('the reports before the child has chosen', await reports(table), []);
  await tool(table, 'Another match').click();
  await have(table, 0);
  await playOn(table);
  await tool(table, 'Go on').click();
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt played: correct', 'attempt not-lost: retry', 'attempt won: retry', 'complete']);
});

await runChecks();
