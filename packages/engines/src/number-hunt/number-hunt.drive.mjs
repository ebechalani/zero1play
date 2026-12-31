// Hunts through the garden with a mouse, a finger and the arrow keys.
//   node packages/engines/src/number-hunt/number-hunt.drive.mjs          everything
//   node packages/engines/src/number-hunt/number-hunt.drive.mjs keys     only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { fits } from './stones.ts';

const demo = (name, more = '') => `demo=engines/number-hunt/number-hunt&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/** The garden as the game knows it, where the friend is, and which stones fit. */
async function gardenOf({ page }) {
  const { round, plot, friend } = await page.evaluate(() => {
    const garden = document.querySelector('.nh-garden');
    let fiber = garden[Object.keys(garden).find((key) => key.startsWith('__reactFiber'))];
    while (!fiber.memoizedProps?.plot) fiber = fiber.return;
    const { round, plot, friend } = fiber.memoizedProps;
    return { round, plot, friend };
  });
  return { round, plot, friend, right: round.stones.flatMap((stone, id) => (fits(round, stone) ? [id] : [])) };
}
const stone = ({ page }, id) => page.locator(`[data-stone="${id}"]`);
const bar = (page, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true }).dispatchEvent('click');
const attempts = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const flowers = ({ page }) => page.locator('.nh-place[data-flower]').count();
const arrived = ({ page }, id) => page.waitForSelector(`.nh-place[data-stone="${id}"][data-held]`);
const logged = ({ page }, line) => page.waitForFunction((line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
/** The end of the round was heard, and every flower was right the first time. */
async function finished(table, count) {
  await logged(table, 'complete');
  equal('answers', await attempts(table), [...Array.from({ length: count }, (_, i) => `attempt flower-${i + 1}: correct`), 'complete']);
}

/** Waters all stones that fit. `water` sends the friend to one of them and lets it pour. */
async function hunt(table, water) {
  const { right } = await gardenOf(table);
  for (const [i, id] of right.entries()) {
    await water(id);
    await table.page.waitForFunction((count) => document.querySelectorAll('.nh-place[data-flower]').length === count, i + 1);
  }
  await finished(table, right.length);
}

for (const [name, level] of [['Game', 1], ['NotEqual', 2], ['Multiples', 1], ['Factors', 2], ['Primes', 3]]) {
  check(`mouse: ${name}, level ${level}`, demo(name, `&level=${level}`), (table) => hunt(table, (id) => stone(table, id).dblclick()));
}
check('finger: two taps on every stone', demo('Game', '&level=3&lang=ar'), (table) => hunt(table, async (id) => {
  await table.tap(stone(table, id));
  await table.tap(stone(table, id));
}), PHONE);
check('finger: a tap, and then the big button', demo('Game', '&level=2&lang=fr'), (table) => hunt(table, async (id) => {
  await table.tap(stone(table, id));
  await arrived(table, id);
  await table.tap(table.page.locator('.nh-can'));
}), PHONE);

check('finger: the friend follows', demo('Multiples', '&level=1'), async (table) => {
  const { round, friend } = await gardenOf(table);
  const goal = friend.at < 10 ? 19 : 0;
  await table.swipe(await table.at(stone(table, friend.at)), await table.at(stone(table, goal)), 20);
  await arrived(table, goal);
  equal('nothing was watered', await attempts(table), []);
  equal('stones', round.stones.length, 20);
}, PHONE);

check('keys only', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  let { friend: { goal: at } } = await gardenOf(table);
  const { plot: { isTurned }, round: { cols } } = await gardenOf(table);
  const spot = (id) => (isTurned ? { x: Math.floor(id / cols), y: id % cols } : { x: id % cols, y: Math.floor(id / cols) });
  await hunt(table, async (id) => {
    const [from, to] = [spot(at), spot(id)];
    for (let i = 0; i < Math.abs(to.x - from.x); i++) await page.keyboard.press(to.x > from.x ? 'ArrowRight' : 'ArrowLeft');
    for (let i = 0; i < Math.abs(to.y - from.y); i++) await page.keyboard.press(to.y > from.y ? 'ArrowDown' : 'ArrowUp');
    await page.waitForFunction((id) => document.activeElement?.dataset.stone === String(id), id);
    await page.keyboard.press(id % 2 ? 'Enter' : ' ');
    at = id;
  });
});

check('a mistake says why, counts once, and everything goes on', demo('Primes', '&level=1'), async (table) => {
  const { page } = table;
  const { round, right } = await gardenOf(table);
  const one = round.stones.findIndex(({ a }) => a === 1);
  const other = round.stones.findIndex(({ a }, id) => a > 3 && !right.includes(id));
  for (const id of [one, other, other]) {
    await stone(table, id).dblclick();
    await page.waitForSelector(`[data-stone="${id}"][data-tried]`);
    await arrived(table, id);
  }
  truthy('nobody says why', /=.*×/.test((await page.locator('.nh-remark').textContent()).replaceAll(/\s/g, '')));
  await stone(table, right[0]).dblclick();
  await logged(table, 'attempt flower-1: correct');
  equal('answers', await attempts(table), ['attempt flower-1: retry', 'attempt flower-1: retry', 'attempt flower-1: correct']);
  equal('flowers', await flowers(table), 1);
});

check('hints: how many, and then one glows', demo('Factors', '&level=2'), async (table) => {
  const { page } = table;
  const { right } = await gardenOf(table);
  const bulb = page.getByRole('button', { name: 'Hint' }).first();
  equal('rings before', await page.locator('.nh-buds > i').count(), 0);
  await bulb.click();
  await page.waitForSelector('.nh-sign[data-tip]');
  equal('rings after a hint', await page.locator('.nh-buds > i').count(), right.length);
  await bulb.click();
  const glowing = page.locator('[data-call="glow"]');
  await glowing.waitFor();
  truthy('a wrong stone glows', right.includes(Number(await glowing.getAttribute('data-stone'))));
  await glowing.dblclick();
  await logged(table, 'attempt flower-1: correct');
  equal('nothing glows for a while', await glowing.count(), 0);
  await bulb.click();
  await page.waitForFunction((count) => document.querySelectorAll('[data-flower]').length >= count, right.length);
  await stone(table, 0).click();
  equal('answers', await attempts(table), ['attempt flower-1: correct']);
});

check('pause: nothing happens until it is over', demo('Game', '&level=3&paused=1'), async (table) => {
  const { page } = table;
  const { right, friend } = await gardenOf(table);
  await stone(table, right[0]).dblclick();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.nh-can').click();
  equal('the friend', (await gardenOf(table)).friend.at, friend.at);
  equal('answers', await attempts(table), []);
  await bar(page, 'Pause');
  await stone(table, right[0]).dblclick();
  await logged(table, 'attempt flower-1: correct');
});

check('pause: the tune of the last flower waits, too', demo('Game'), async (table) => {
  const { page } = table;
  const { right } = await gardenOf(table);
  for (const id of right) {
    await stone(table, id).dblclick();
    await page.waitForSelector(`[data-stone="${id}"][data-flower]`);
  }
  await page.waitForFunction(() => /note \d+ harp/.test(document.querySelector('.z1-harness-log').textContent));
  await bar(page, 'Pause');
  await page.waitForTimeout(200);
  const notes = async () => (await table.log()).filter((line) => /harp|complete/.test(line)).length;
  const before = await notes();
  await page.waitForTimeout(1500);
  equal('notes', await notes(), before);
  await bar(page, 'Pause');
  await finished(table, right.length);
});

check('the snail makes room', demo('Game', '&level=3'), async (table) => {
  const { page } = table;
  const at = await page.locator('.nh-snail').getAttribute('data-stone-of-snail');
  await stone(table, at).click();
  await page.waitForFunction((at) => document.querySelector('.nh-snail').dataset.stoneOfSnail !== at, at);
  await arrived(table, at);
});

check('calm: the snail sleeps beside the stones, and the friend is there at once', demo('Game', '&level=3&reduced=1'), async (table) => {
  equal('snails among the stones', await table.page.locator('.nh-snail').count(), 0);
  equal('snails on the wood', await table.page.locator('.nh-resting').count(), 1);
  await hunt(table, (id) => stone(table, id).dblclick());
});

check('a window that turns keeps every flower', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  const { right, plot } = await gardenOf(table);
  await stone(table, right[0]).dblclick();
  await page.waitForSelector(`[data-stone="${right[0]}"][data-flower]`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction((cols) => document.querySelector('.nh-garden').getBoundingClientRect().width < 400 && cols, plot.cols);
  equal('flowers', await page.locator('[data-flower]').first().getAttribute('data-stone'), String(right[0]));
  await stone(table, right[1]).dblclick();
  await logged(table, 'attempt flower-2: correct');
});

await runChecks();
