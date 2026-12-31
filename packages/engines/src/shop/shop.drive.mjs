// Goes shopping in a real browser, with a mouse, a finger and keys: node packages/engines/src/shop/shop.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/shop/shop&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/* ---------- What a child can see ---------- */

const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete)/.test(line));
const logged = ({ page }, line, times = 1) =>
  page.waitForFunction(([line, times]) => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent === line).length >= times, [line, times]);
const goalOf = async ({ page }) => Number(await page.locator('.shop-plate[data-goal]').textContent());
const sumOf = async ({ page }) => page.locator('.shop-plate').first().textContent();
const onTray = ({ page }) => page.locator('.shop-tray [data-piece]');
const hasOnTray = ({ page }, count) => page.waitForFunction((count) => document.querySelectorAll('.shop-tray [data-piece]').length === count, count);
const bell = ({ page }) => page.locator('.shop-bell');
const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
/** Ids and values of the coins in the purse. */
const purse = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.shop-supply [data-piece]')].map((piece) => ({ id: piece.dataset.piece, value: Number(piece.querySelector('b').textContent) })));
/** Some coins that make this amount. */
function some(coins, amount) {
  if (amount === 0) return [];
  for (const [i, coin] of coins.entries()) {
    const rest = coin.value <= amount && some(coins.slice(i + 1), amount - coin.value);
    if (rest) return [coin, ...rest];
  }
  return null;
}
const SOLVED = ['attempt pay: correct', 'solved', 'complete'];

/* ---------- Paying ---------- */

check('coins, pulled with a mouse, pay the price', demo('Game'), async (table) => {
  const coins = some(await purse(table), await goalOf(table));
  for (const [i, { id }] of coins.entries()) {
    await table.mouse(await table.at(table.piece(id)), await table.at(table.target('tray')));
    if (i < coins.length - 1) await hasOnTray(table, i + 1);
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('a tap with a finger lays a coin, another one takes it back', demo('Game'), async (table) => {
  const [{ id, value }] = (await purse(table)).filter(({ value }) => value === 1);
  await table.tap(table.piece(id));
  await hasOnTray(table, 1);
  equal('the sum', await sumOf(table), `${value}`);
  await table.settled();
  await table.tap(table.piece(id));
  await hasOnTray(table, 0);
  equal('the sum', await sumOf(table), '0');
  equal('the reports', await reports(table), []);
}, PHONE);

check('what is too much goes home, and the game goes on', demo('Play', '&level=2'), async (table) => {
  const [coins, goal] = [await purse(table), await goalOf(table)];
  let sum = 0;
  for (const { id, value } of [...coins].sort((a, b) => b.value - a.value)) {
    await table.piece(id).click();
    if (sum + value > goal) {
      await logged(table, 'attempt pay: retry');
      await table.settled();
      equal('the coin', await table.whereIs(id), 'home');
      return;
    }
    sum += value;
    if (sum === goal) break;
  }
  throw new Error('nothing was ever too much');
});

check('keys pay as well', demo('Game'), async (table) => {
  const coins = some(await purse(table), await goalOf(table));
  for (const [i, { id }] of coins.entries()) {
    await table.piece(id).focus();
    await table.page.keyboard.press('Enter');
    if (i < coins.length - 1) await hasOnTray(table, i + 1);
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

/* ---------- The bell ---------- */

check('the bell checks: nothing is no answer, and the same answer counts once', demo('Play', '&level=3'), async (table) => {
  const [coins, goal] = [await purse(table), await goalOf(table)];
  await bell(table).click();
  equal('an empty tray', await reports(table), []);
  const right = some(coins, goal);
  await table.piece(right[0].id).click();
  await hasOnTray(table, 1);
  equal('the secret', await sumOf(table), '?');
  await bell(table).click();
  await logged(table, 'attempt pay: retry');
  equal('the sum, now that somebody asked', await sumOf(table), `${right[0].value}`);
  await bell(table).click();
  for (const { id } of right.slice(1)) await table.piece(id).click();
  await hasOnTray(table, right.length);
  equal('the secret again', await sumOf(table), '?');
  await bell(table).click();
  await logged(table, 'complete');
  equal('the reports', await reports(table), ['attempt pay: retry', ...SOLVED]);
});

/* ---------- Change, basket ---------- */

check('a till gives as many coins as somebody wants', demo('Change', '&level=1&lang=ar'), async (table) => {
  const price = Number(await sumOf(table));
  const goal = await goalOf(table);
  for (let i = 1; i <= goal - price; i++) {
    await table.piece('v0').click();
    // After the last one the next round comes by itself, and a busy computer would look too late.
    if (i < goal - price) await hasOnTray(table, i);
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), ['attempt change: correct', 'solved', 'complete']);
});

check('a thing that costs too much, then the right one', demo('Basket', '&level=1'), async (table) => {
  const prices = (await table.page.locator('.shop-choices .shop-tag b').allTextContents()).map(Number);
  const has = Number(await table.page.locator('.shop-pouch .shop-plate').textContent());
  const tiles = table.page.locator('.shop-choices .z1-tile');
  equal('things to buy', prices.filter((price) => price <= has).length, 1);
  await tiles.nth(prices.findIndex((price) => price > has)).click();
  await logged(table, 'attempt one: retry');
  await tiles.nth(prices.findIndex((price) => price <= has)).click();
  await logged(table, 'complete');
  equal('the reports', await reports(table), ['attempt one: retry', 'attempt one: correct', 'solved', 'complete']);
});

/* ---------- Help, pause ---------- */

check('the solution lays itself on the tray', demo('Game', '&level=3&reveal=1'), async (table) => {
  await table.page.waitForFunction(() => document.querySelector('.shop-meter[data-full]'));
  truthy('nothing lies there', (await onTray(table).count()) > 0);
  equal('the reports', (await reports(table)).filter((line) => line.startsWith('attempt')), []);
});

check('a long solution is over before the player goes on, also at half speed', demo('Play', '&level=3&speed=0.5'), async (table) => {
  // Everything lies there, so that most of it has to go back.
  for (const { id } of await purse(table)) await table.piece(id).click({ force: true });
  await table.page.waitForFunction(() => !document.querySelector('.shop-supply [data-piece]'));
  const start = Date.now();
  await tool(table, 'Show answer').click();
  await table.page.waitForFunction(() => document.querySelector('.shop-meter[data-full]'), null, { timeout: 15_000 });
  const took = Date.now() - start;
  truthy(`it took ${took} ms`, took < 6800);
});

check('the first hint shows a coin, also where the sum is a secret', demo('Play', '&level=3&hint=1'), async (table) => {
  equal('coins that call', await table.page.locator('.shop-supply .shop-wanted').count(), 1);
  equal('the sum', await sumOf(table), '0');
});

check('nothing can be laid in a pause', demo('Game'), async (table) => {
  const [{ id }] = await purse(table);
  await tool(table, 'Pause').click();
  await table.piece(id).click({ force: true });
  await table.page.waitForTimeout(400);
  equal('coins', await onTray(table).count(), 0);
  await tool(table, 'Pause').click();
  await table.piece(id).click();
  await hasOnTray(table, 1);
});

await runChecks();
