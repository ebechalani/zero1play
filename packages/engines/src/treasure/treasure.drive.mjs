// Plays the treasure hunts in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/treasure/treasure.drive.mjs          everything
//   node packages/engines/src/treasure/treasure.drive.mjs keys     only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { stepsBetween } from './hex.ts';
import { bestStone } from './explore.ts';

const demo = (name, more = '') => `demo=engines/treasure/treasure&name=${name}&speed=3${more}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

/* ---------- What a player does ---------- */

const mouse = (locator) => locator.click();
const finger = (table) => (locator) => table.tap(locator);
/** Walks to a button with the arrows and turns it with Enter. */
const keys = (table, board) => async (locator) => {
  const { page } = table;
  await page.locator(`${board} button[tabindex="0"]`).focus();
  const to = await table.at(locator);
  for (let i = 0; i < 30; i++) {
    const at = await table.at(page.locator(':focus'));
    const [dx, dy] = [to.x - at.x, to.y - at.y];
    if (Math.hypot(dx, dy) < 6) return page.keyboard.press('Enter');
    await page.keyboard.press(Math.abs(dy) > 12 ? (dy > 0 ? 'ArrowDown' : 'ArrowUp') : dx > 0 ? 'ArrowRight' : 'ArrowLeft');
  }
  throw new Error('the arrows never came to the button');
};

/* ---------- The beach ---------- */

const hit = ({ page }, stone) => page.locator(`[data-stone="${stone}"] .trs-hit`);
const stonesSeen = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.trs-stone')].map(({ dataset }) => ({ stone: Number(dataset.stone), steps: dataset.steps === undefined ? null : Number(dataset.steps) })));

/** Plays one treasure as the clever explorer would, from nothing but what can be seen. */
async function search(table, cols, press) {
  let turned = 0;
  for (; turned < 9; turned++) {
    const seen = await stonesSeen(table);
    if (seen.some(({ steps }) => steps === 0)) return turned;
    const told = seen.filter(({ steps }) => steps !== null);
    const possible = seen.filter(({ stone, steps }) => steps === null && told.every((other) => stepsBetween(stone, other.stone, cols) === other.steps));
    const stone = bestStone({ cols, rows: seen.length / cols }, possible.map(({ stone }) => [stone]));
    await press(hit(table, stone));
    await table.page.waitForSelector(`[data-stone="${stone}"][data-steps]`, { state: 'attached' });
  }
  throw new Error('nine stones were not enough');
}

/* ---------- The map ---------- */

/** The square that the cards or the signs ask for. */
const goalOf = ({ page }) =>
  page.evaluate(() => {
    const order = document.querySelector('.trs-order');
    const squares = [...document.querySelectorAll('.trs-square')];
    const cards = [...order.querySelectorAll('[data-to]')];
    const at = (element) => ({ x: Number(element.style.getPropertyValue('--x')), y: Number(element.style.getPropertyValue('--y')) });
    if (cards.length === 0) return at(squares.find((square) => order.getAttribute('aria-label').includes(square.getAttribute('aria-label').split(',')[0].replace(/\.$/, ''))));
    const sign = order.querySelector('.trs-card-start')?.dataset.landmark;
    const place = sign ? at(squares.find((square) => square.dataset.landmark === sign)) : at(document.querySelector('.trs-friend'));
    for (const card of cards) {
      const count = Number(card.querySelector('b')?.textContent) || card.querySelectorAll('svg').length;
      const [dx, dy] = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[card.dataset.to];
      place.x += dx * count;
      place.y += dy * count;
    }
    return place;
  });
const square = ({ page }, { x, y }) => page.locator(`[data-square="${x} ${y}"]`);
const foundCount = ({ page }) => page.locator('.trs-chest [data-found]').count();

async function readMap(table, press) {
  const finds = await table.page.locator('.trs-chest > span').count();
  for (let i = 0; i < finds; i++) {
    await table.page.waitForFunction((i) => document.querySelectorAll('.trs-chest [data-found]').length === i && document.querySelectorAll('.trs-chest > span')[i].hasAttribute('data-now'), i);
    await press(square(table, await goalOf(table)));
    await table.page.waitForFunction((i) => document.querySelectorAll('.trs-chest [data-found]').length > i || document.querySelector('.trs-stage') === null, i);
  }
  await isComplete(table);
}

const logged = (table, line) => table.page.waitForFunction((line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent.startsWith(line)), line);
const isComplete = (table) => logged(table, 'complete');
const attempts = async (table) => (await table.log()).filter((line) => line.startsWith('attempt'));

/* ---------- The checks ---------- */

for (const [level, cols] of [[1, 5], [2, 7]]) {
  check(`beach with a mouse, level ${level}`, demo('Game', `&level=${level}`), async (table) => {
    await search(table, cols, mouse);
    await isComplete(table);
    const [found, few] = await attempts(table);
    truthy(`the treasure was reported, not "${found}"`, found.startsWith('attempt treasure-0: correct ('));
    equal('the question about few stones', few, 'attempt few: correct');
  });
}
check('beach with a finger', demo('Game', '&level=2&round=2'), async (table) => {
  await search(table, 7, finger(table));
  await isComplete(table);
}, PHONE);
check('beach with keys', demo('Game'), async (table) => {
  await search(table, 5, keys(table, '.trs-beach'));
  await isComplete(table);
});
check('beach with many stones asks for thinking once', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  for (let stone = 0; stone < 42 && (await page.locator('[data-steps="0"]').count()) === 0; stone++) {
    await hit(table, stone).click();
    await page.waitForSelector(`[data-stone="${stone}"][data-steps]`, { state: 'attached' });
  }
  await isComplete(table);
  // On a slow computer the next round has begun already.
  const log = await table.log();
  const few = log.slice(0, log.findIndex((line) => line.startsWith('complete'))).filter((line) => line.startsWith('attempt few'));
  equal('the question about few stones', few, ['attempt few: retry']);
});
check('beach hints and the answer', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  const bulb = page.getByRole('button', { name: 'Hint' }).first();
  await bulb.click();
  await page.waitForSelector('[data-call="best"]');
  equal('faded stones after one hint', await page.locator('.trs-stone[data-faded]').count(), 0);
  await bulb.click();
  await page.waitForFunction(() => document.querySelectorAll('.trs-stone[data-faded]').length >= 20);
  truthy('the best stone never fades', (await page.locator('[data-call="best"][data-faded]').count()) === 0);
  await search(table, 7, mouse);
  await isComplete(table);
});
check('beach stands still while the game is paused', demo('Game', '&paused=1'), async (table) => {
  await hit(table, 3).click();
  await table.page.waitForTimeout(300);
  equal('turned stones', await table.page.locator('[data-steps]').count(), 0);
});

for (const level of [1, 2, 3]) check(`map with a mouse, level ${level}`, demo('Map', `&level=${level}&round=1`), (table) => readMap(table, mouse));
for (const level of [1, 2, 3]) check(`steps with a finger, level ${level}`, demo('Steps', `&level=${level}`), (table) => readMap(table, finger(table)), PHONE);
check('map with keys', demo('Map', '&level=2'), (table) => readMap(table, keys(table, '.trs-paper')));
check('map in Arabic is not mirrored', demo('Map', '&level=2&lang=ar'), async (table) => {
  const [first, last] = await Promise.all([table.at(square(table, { x: 0, y: 0 })), table.at(square(table, { x: 4, y: 0 }))]);
  truthy('the first column is on the left', first.x < last.x);
  equal('the first letter', (await table.page.locator('.trs-edge[data-below] .trs-sign').first().textContent()).charAt(0), 'أ');
});
// At half speed, so that also a busy computer sees the words before they go away.
check('map answers a wrong square kindly', demo('Map', '&level=2&speed=0.5').replace('&speed=3', ''), async (table) => {
  const goal = await goalOf(table);
  const other = { x: goal.x === 0 ? 1 : 0, y: goal.y };
  await square(table, other).click();
  await table.page.waitForSelector('.trs-answer');
  equal('reports', await attempts(table), ['attempt treasure-0: retry (' + (await attempts(table))[0].split('(')[1]]);
  equal('found', await foundCount(table), 0);
  await readMap(table, mouse);
});
check('steps can be walked card by card', demo('Steps', '&level=2&round=3'), async (table) => {
  const { page } = table;
  const before = await page.locator('.trs-card').count();
  truthy('there are several cards', before > 1);
  const to = await goalOf(table);
  const corner = await page.evaluate(() => {
    const friend = document.querySelector('.trs-friend');
    const card = document.querySelector('.trs-card[data-to]');
    const count = Number(card.querySelector('b').textContent);
    const [dx, dy] = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[card.dataset.to];
    return { x: Number(friend.style.getPropertyValue('--x')) + dx * count, y: Number(friend.style.getPropertyValue('--y')) + dy * count };
  });
  await square(table, corner).click();
  await page.waitForSelector('.trs-card[data-done]');
  equal('reports for half of a way', await attempts(table), []);
  await square(table, to).click();
  await logged(table, 'attempt treasure-0: correct');
});

/** Writes down every number of things that could be seen, in the page itself, so that a busy computer misses nothing. It begins with the solution behind a menu and takes that away. */
async function countsOf(page, selector, total) {
  await page.evaluate((selector) => {
    const counts = (globalThis.counts = [document.querySelectorAll(selector).length]);
    globalThis.began = performance.now();
    new MutationObserver(() => {
      const now = document.querySelectorAll(selector).length;
      if (now === counts.at(-1)) return;
      counts.push(now);
      globalThis.ended = performance.now();
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  }, selector);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.waitForFunction((total) => globalThis.counts.at(-1) === total, total);
  return page.evaluate(() => ({ counts: globalThis.counts, took: globalThis.ended - globalThis.began }));
}
const said = async (table) => (await table.log()).filter((line) => line.startsWith('say'));
const pause = ({ page }) => page.getByRole('button', { name: 'Pause' }).click();

check('menu: nobody walks or digs behind it, and afterwards the way goes on', demo('Steps', '&level=3&round=3&speed=0.3').replace('&speed=3', ''), async (table) => {
  const { page } = table;
  const friend = () => page.locator('.trs-friend').evaluate(({ style }) => `${style.getPropertyValue('--x')} ${style.getPropertyValue('--y')}`);
  const goal = await goalOf(table);
  await square(table, goal).click();
  await pause(table);
  const at = await friend();
  const [before, found] = [await said(table), await foundCount(table)];
  await page.waitForTimeout(3000);
  equal('where the friend stands', await friend(), at);
  equal('what was said', await said(table), before);
  equal('found', await foundCount(table), found);
  await pause(table);
  await page.waitForFunction(() => document.querySelectorAll('.trs-chest [data-found]').length === 1);
});
check('paper: the longest French ways stay beside their own map', demo('Biggest', '&level=2&lang=fr&page=answers'), async ({ page }) => {
  await page.locator('.trs-exercise').first().waitFor();
  const over = await page.locator('.trs-exercise').evaluateAll((all) => all.map((one, i) => {
    const [box, tasks, next] = [one.getBoundingClientRect(), one.querySelector('.trs-tasks').getBoundingClientRect(), all[i + 1]?.getBoundingClientRect()];
    return Math.round(Math.max(box.top - tasks.top, tasks.bottom - box.bottom, next && next.top > box.top ? tasks.bottom - next.top : -1));
  }));
  truthy(`text stands over by ${over} pixels`, over.length > 0 && over.every((more) => more <= 1));
});
check('menu: after the other treasure the last words wait', demo('Game', '&level=3&round=1&speed=1').replace('&speed=3', ''), async (table) => {
  const { page } = table;
  // Every stone, until the first treasure lies there.
  for (let stone = 0; (await page.locator('[data-steps="0"]').count()) === 0; stone++) await hit(table, stone).click();
  await pause(table);
  const before = (await said(table)).filter((line) => line.includes('Now the stones')).length;
  await page.waitForTimeout(1500);
  equal('said behind the menu', (await said(table)).filter((line) => line.includes('Now the stones')).length, before);
});
check('map solution: one treasure after the other, and heard', demo('Map', '&level=2&round=1&reveal=1&paused=1&speed=0.5').replace('&speed=3', ''), async (table) => {
  const { page } = table;
  const { counts, took } = await countsOf(page, '.trs-chest [data-found]', 3);
  equal('treasures, one after the other', counts, [0, 1, 2, 3]);
  truthy(`it is over before the player goes on, after ${Math.round(took)} ms`, took < 6900);
  truthy('the first place is said', (await said(table)).some((line) => line.startsWith('say "Go to ')));
});
check('beach solution: the treasure is named', demo('Game', '&level=2&reveal=1'), (table) => logged(table, 'say "It was here: '));
check('map hint: asked for while a treasure is dug out, it helps with the next one', demo('Map', '&level=2&round=1&speed=0.4').replace('&speed=3', ''), async (table) => {
  const { page } = table;
  await square(table, await goalOf(table)).click();
  await page.waitForFunction(() => document.querySelectorAll('.trs-chest [data-found]').length === 1);
  await page.getByRole('button', { name: 'Hint' }).first().click();
  await page.waitForFunction(() => document.querySelectorAll('.trs-chest > span')[1].hasAttribute('data-now'));
  await page.waitForSelector('.trs-edge[data-below][data-lit]');
});
check('beach hint: another stone makes the glow go away', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  await page.getByRole('button', { name: 'Hint' }).first().click();
  const best = Number(await page.locator('[data-call="best"]').getAttribute('data-stone'));
  // Two stones away from the best one it cannot be right any more in most cases, and nobody knows in the others.
  await hit(table, best === 20 ? 21 : 20).click();
  await page.waitForFunction(() => document.querySelector('[data-steps]') && !document.querySelector('[data-call="best"]'));
});
check('map: a wrong square is not only written', demo('Map', '&level=2'), async (table) => {
  const goal = await goalOf(table);
  await square(table, { x: goal.x === 0 ? 1 : 0, y: goal.y }).click();
  await logged(table, 'say "This is ');
});
check('words on the cards can be read on a phone', demo('Map', '&level=3&round=3&lang=fr'), async ({ page }) => {
  await page.evaluate(() => document.fonts.ready);
  const sizes = await page.locator('.trs-card .z1-fit-text > *').evaluateAll((all) => all.map((one) => parseFloat(getComputedStyle(one).fontSize)));
  truthy(`the smallest word has ${Math.min(...sizes)} pixels`, sizes.length > 0 && Math.min(...sizes) >= 14);
  const rows = new Set(await page.locator('.trs-card').evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().top))));
  truthy(`the cards lie in ${rows.size} rows`, rows.size <= 2);
}, PHONE);

await runChecks();
