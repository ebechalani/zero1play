// Sows and harvests in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/mancala/mancala.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (more = '', name = 'Game') => `demo=engines/mancala/mancala&name=${name}${more}`;
const FAST = '&speed=6';
const pit = ({ page }, place) => page.locator(`[data-place="${place}"]`);
const tool = ({ page }, name) => page.getByRole('button', { name, exact: true });
const beside = ({ page }) => page.getByRole('switch').click();
/** The child may sow, or everything is over. On a slow computer the last words can be gone before anybody has looked, so `watch` remembers them. */
const ready = ({ page }) => page.waitForFunction(() => document.querySelector('.mc-board[data-open], .mt-says') || document.body.dataset.over, null, { timeout: 60_000 });
const isOver = ({ page }) => page.evaluate(() => document.body.dataset.over === 'yes');
const watch = ({ page }) =>
  page.evaluate(() => {
    delete document.body.dataset.over;
    new MutationObserver((_, observer) => {
      if (!document.querySelector('.mt-says')) return;
      document.body.dataset.over = 'yes';
      observer.disconnect();
    }).observe(document.body, { childList: true, subtree: true });
  });
/** Seeds in every pit, from the lower left counter-clockwise, as they are seen. */
const seeds = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.mc-pit')].map((_, i) => Number(document.querySelectorAll('.mc-sign[data-of]')[i].textContent)));
const stores = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.mc-score')].map((sign) => Number(sign.textContent)));
const landing = ({ page }) => page.evaluate(() => document.querySelector('.mc-pit[data-landing]')?.dataset.place ?? null);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = ({ page }, report) => page.waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report, { timeout: 60_000 });
const LOST = ['attempt played: correct', 'attempt not-lost: retry', 'attempt won: retry', 'complete'];
/** Clumsy on purpose: always the first pit that is open. */
async function playOut(table) {
  await watch(table);
  for (let i = 0; i < 120; i++) {
    await ready(table);
    if (await isOver(table)) return;
    // The end may come just now, and then nothing can be sown any more.
    await table.page.locator('.mc-pit[data-open]').first().click({ timeout: 5000 }).catch(() => {});
    await table.page.waitForTimeout(40);
  }
}

check('two children play with the mouse until all is counted', demo(FAST), async (table) => {
  await beside(table);
  await playOut(table);
  await reported(table, 'complete');
  truthy('everything is right between two children', (await reports(table)).slice(0, 4).join() === ['attempt played: correct', 'attempt not-lost: correct', 'attempt won: correct', 'complete'].join());
});

check('one seed after the other, counter-clockwise', demo('&level=2&lang=ar'), async (table) => {
  await beside(table);
  await pit(table, 4).click();
  await ready(table);
  equal('the seeds', await seeds(table), [3, 3, 3, 3, 0, 4, 4, 4, 3, 3, 3, 3]);
  // Many quick taps are one move.
  for (let i = 0; i < 6; i++) await pit(table, 9).click({ noWaitAfter: true });
  await ready(table);
  equal('the seeds after the answer', await seeds(table), [4, 3, 3, 3, 0, 4, 4, 4, 3, 0, 4, 4]);
});

check('a finger that stays shows where the last seed falls, and may change its mind', demo('&lang=ar'), async (table) => {
  const { page } = table;
  await beside(table);
  const [first, second] = [await table.at(pit(table, 0)), await table.at(pit(table, 1))];
  await table.touch('touchStart', first);
  await page.waitForSelector('.mc-pit[data-landing]');
  equal('the last seed', await landing(table), '3');
  await table.touch('touchMove', second);
  await page.waitForFunction(() => document.querySelector('.mc-pit[data-landing]')?.dataset.place === '4');
  // Away from the board: nothing happens.
  await table.touch('touchMove', { x: 4, y: 300 });
  await table.touch('touchEnd');
  equal('the seeds', await seeds(table), [3, 3, 3, 3, 3, 3]);
  equal('the last seed is no longer shown', await landing(table), null);
  // From one pit to the next one: that one is sown.
  await table.swipe(first, second);
  await ready(table);
  equal('the seeds after sliding', await seeds(table), [3, 0, 4, 4, 4, 3]);
  await table.tap(pit(table, 5));
  await ready(table);
  equal('the seeds after a tap', await seeds(table), [4, 1, 5, 4, 4, 0]);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('an empty pit and one of the other side shake their heads', demo(), async (table) => {
  await beside(table);
  await table.page.evaluate(() => {
    const { animate } = Element.prototype;
    Element.prototype.animate = function (...how) {
      document.body.dataset.shaken = Number(document.body.dataset.shaken ?? 0) + 1;
      return animate.apply(this, how);
    };
  });
  await pit(table, 4).click();
  equal('the seeds', await seeds(table), [3, 3, 3, 3, 3, 3]);
  // Three seeds and their number.
  equal('what shakes', await table.page.evaluate(() => document.body.dataset.shaken), '4');
});

check('with keys only, and they show the last seed as well', demo(), async (table) => {
  const { page } = table;
  await page.locator('.mc-pit[tabindex="0"]').focus();
  await page.keyboard.press('ArrowRight');
  equal('the pit', await table.focused(), 'place 2');
  equal('the last seed', await landing(table), '5');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.mc-board:not([data-open])'));
  await ready(table);
  equal('the keys stay where they are', await table.focused(), 'place 2');
  truthy('the move was announced', (await table.log()).some((line) => line.includes('pit 3')));
});

check('taking back brings every seed home', demo(), async (table) => {
  await pit(table, 1).click();
  await ready(table);
  await tool(table, 'Take back').click();
  equal('the seeds', await seeds(table), [3, 3, 3, 3, 3, 3]);
  equal('the harvest', await stores(table), [0, 0]);
  equal('undo', await tool(table, 'Take back').isDisabled(), true);
  // In the middle of sowing, too.
  await pit(table, 0).click();
  await table.page.waitForTimeout(500);
  await tool(table, 'Take back').click();
  equal('the seeds', await seeds(table), [3, 3, 3, 3, 3, 3]);
  equal('open pits', await table.page.locator('.mc-pit[data-open]').count(), 3);
});

check('a hint shows a pit and its last seed on every level', demo('&level=3'), async (table) => {
  await table.page.locator('.z1-harness-bar button').first().click();
  await table.page.locator('.mc-pit[data-tip]').waitFor();
  truthy('the last seed is not shown', (await landing(table)) !== null);
  await table.page.locator('.mc-pit[data-tip]').click();
  equal('tips', await table.page.locator('.mc-pit[data-tip]').count(), 0);
});

check('a pause in the middle of sowing holds the seeds', demo('&speed=0.5'), async (table) => {
  const { page } = table;
  await beside(table);
  await pit(table, 0).click();
  await page.waitForSelector('.mc-hand[data-shown]');
  await page.waitForTimeout(900);
  const pause = page.locator('.z1-harness-bar button').last();
  await pause.click();
  const held = await seeds(table);
  await page.waitForTimeout(1500);
  equal('the seeds during the pause', await seeds(table), held);
  await pause.click();
  await ready(table);
  equal('the seeds at the end', await seeds(table), [0, 4, 4, 4, 3, 3]);
});

check('in calm mode a move is there at once, and its trace stays', demo('&reduced=1'), async (table) => {
  await beside(table);
  await pit(table, 1).click();
  equal('the seeds', await seeds(table), [3, 0, 4, 4, 4, 3]);
  equal('the trace', await landing(table), '4');
});

check('after a lost match a child can go on', demo(`&level=3${FAST}`), async (table) => {
  await playOut(table);
  equal('the reports before the child has chosen', await reports(table), []);
  await tool(table, 'Go on').click();
  await reported(table, 'complete');
  equal('the reports', await reports(table), LOST);
});

check('a lost match can be played again, against a kinder friend', demo(`&level=3${FAST}`), async (table) => {
  await playOut(table);
  for (let match = 0; match < 6; match++) {
    const again = tool(table, 'Another match');
    if (!(await again.isVisible())) break;
    await again.click();
    await ready(table);
    equal('the harvest', await stores(table), [0, 0]);
    await playOut(table);
    await table.page.waitForTimeout(300);
  }
  // Also the clumsiest child wins, or at least does not lose, after a few matches.
  await reported(table, 'complete');
});

await runChecks();
