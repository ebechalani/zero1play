// Works out sums in a real browser: with the keys on the screen, a real keyboard, a finger that drags digits, and hints.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, query = '') => `demo=engines/columns/columns&name=${name}${query}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const reports = async (table) => (await table.log()).filter((line) => /^(attempt|solved|complete|ignored)/.test(line));
const until = ({ page }, word) => page.waitForFunction((word) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith(word)), word);
const key = ({ page }, digit) => page.locator(`.z1-key[data-key="${digit}"]`);
const place = ({ page }, id) => page.locator(`[data-cell="${id}"]`);
const chosen = ({ page }) => page.evaluate(() => document.querySelector('[data-cell][data-chosen]')?.dataset.cell ?? null);
const written = ({ page }) => page.evaluate(() => [...document.querySelectorAll('[data-cell][data-done]')].map(({ dataset }) => dataset.cell));
const ready = ({ page }) => page.locator('.z1-key').first().waitFor();
/** The numbers of the sum, as the paper calls itself. */
const numbers = async ({ page }) => (await page.locator('.cs-paper').getAttribute('aria-label')).match(/\d+/g).map(Number);
/** How many blocks stand in a lane. */
const standing = ({ page }, lane) => page.locator(`.cs-lane[data-place="${lane}"] .cs-spot:is([data-state="here"], [data-state="leaving"])`).count();
const digitsOf = (number) => [...String(number)].reverse().map(Number);
const pad = (table, digit) => key(table, digit).click();

check('plus with the keys on the screen, without anything to carry', demo('Game'), async (table) => {
  await ready(table);
  const [a, b] = await numbers(table);
  equal('first place', await chosen(table), 'result-0');
  const digits = digitsOf(a + b);
  await pad(table, digits[0]);
  equal('next place', await chosen(table), 'result-1');
  // A wrong digit shakes its head, and the place stays open.
  // It stays for a moment only, so the look begins before the key: a busy machine would miss it.
  await Promise.all([table.page.waitForSelector('.cs-tried'), pad(table, (digits[1] + 1) % 10)]);
  equal('still there', await chosen(table), 'result-1');
  await table.page.locator('.cs-tried').waitFor({ state: 'detached' });
  await pad(table, digits[1]);
  await until(table, 'complete');
  const all = await reports(table);
  equal('last reports', all.slice(-2), ['solved', 'complete']);
  equal('answers', all.filter((line) => line.startsWith('attempt')).map((line) => /attempt (\S+): (\w+)/.exec(line).slice(1, 3).join(' ')), ['result-0 correct', 'result-1 retry', 'result-1 correct']);
});

check('plus with carrying: the tower becomes a ten, with a real keyboard', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  await ready(table);
  const [a, b] = await numbers(table);
  const ones = (a % 10) + (b % 10);
  truthy('nothing is carried', ones >= 10);
  equal('ones', await standing(table, 0), ones);
  await page.keyboard.press(String(ones % 10));
  equal('place for the ten', await chosen(table), 'carry-1');
  const tens = await standing(table, 1);
  await page.keyboard.press('1');
  equal('ones that stay', await standing(table, 0), ones - 10);
  equal('tens', await standing(table, 1), tens + 1);
  for (const digit of digitsOf(a + b).slice(1)) await page.keyboard.press(String(digit));
  await until(table, 'complete');
  equal('slips', (await reports(table)).filter((line) => line.includes('retry')), []);
});

check('whoever writes 1 and then the ones means the same', demo('Game', '&level=2&seed=11'), async (table) => {
  const { page } = table;
  await ready(table);
  const [a, b] = await numbers(table);
  const ones = (a % 10) + (b % 10);
  if (ones === 11) return;
  await page.keyboard.type(String(ones));
  equal('both stand', (await written(table)).sort(), ['carry-1', 'result-0']);
});

check('minus: a finger touches the ten, it breaks, and digits are dragged', demo('Minus', '&level=2'), async (table) => {
  const { page } = table;
  await ready(table);
  const [a, b] = await numbers(table);
  equal('first place', await chosen(table), 'over-1');
  const [ones, tens] = [await standing(table, 0), await standing(table, 1)];
  await table.tap(page.locator('.cs-lane[data-place="1"]'));
  equal('ones', await standing(table, 0), ones + 10);
  equal('tens', await standing(table, 1), tens - 1);
  equal('nothing is written yet', await written(table), []);
  const drag = async (digit, id) => table.swipe(await table.at(key(table, digit)), await table.at(place(table, id)));
  // Beside the paper nothing happens.
  await table.swipe(await table.at(key(table, 1)), { x: 5, y: 5 });
  equal('still nothing', await written(table), []);
  await drag(digitsOf(a)[1] - 1, 'over-1');
  equal('the new ten', await written(table), ['over-1']);
  const result = digitsOf(a - b);
  await drag(result[0], 'result-0');
  await drag(result[1], 'result-1');
  await until(table, 'complete');
  equal('slips', (await reports(table)).filter((line) => line.includes('retry')), []);
}, PHONE);

check('minus the other way: ten above and one ten below, with the mouse', demo('MinusAdd', '&level=2'), async (table) => {
  await ready(table);
  const [a, b] = await numbers(table);
  equal('first place', await chosen(table), 'ten-0');
  await table.mouse(await table.at(key(table, 1)), await table.at(place(table, 'ten-0')));
  await pad(table, 1);
  equal('written', (await written(table)).sort(), ['below-1', 'ten-0']);
  for (const digit of digitsOf(a - b)) await pad(table, digit);
  await until(table, 'complete');
});

check('level 3 in any order, with Tab and arrows, notes only for those who want them', demo('Game', '&level=3'), async (table) => {
  const { page } = table;
  await ready(table);
  const [a, b] = await numbers(table);
  const result = digitsOf(a + b);
  const cell = () => page.evaluate(() => document.activeElement?.dataset?.cell);
  for (let i = 0; i < 30 && !(await cell()); i++) await page.keyboard.press('Tab');
  truthy('Tab does not reach the paper', await cell());
  while ((await cell()) !== `result-${result.length - 1}`) {
    const before = await cell();
    await page.keyboard.press(before.startsWith('carry') ? 'ArrowDown' : 'ArrowLeft');
    truthy(`the arrow does not leave ${before}`, (await cell()) !== before);
  }
  await page.keyboard.press(String(result.at(-1)));
  equal('the last digit first', await written(table), [`result-${result.length - 1}`]);
  truthy('the focus was lost', await cell());
  // A note that does not fit is no mistake.
  await place(table, 'carry-1').click();
  await page.keyboard.press('7');
  equal('reports', (await reports(table)).length, 1);
  for (const [i, digit] of result.slice(0, -1).entries()) {
    await place(table, `result-${i}`).click();
    await page.keyboard.press(String(digit));
  }
  await until(table, 'complete');
  equal('questions', (await reports(table)).filter((line) => line.startsWith('attempt')).length, result.length);
});

check('hints: first the sum of the column, then its digit', demo('Times', '&level=3&lang=fr'), async (table) => {
  const { page } = table;
  await ready(table);
  const [a, factor] = await numbers(table);
  const hint = page.getByRole('button', { name: /Indice|Aide|Hint/ }).first();
  await hint.click();
  equal('the sum', await page.locator('.cs-thought').textContent(), `${factor}×${a % 10}=?`);
  equal('no key glows', await page.locator('.z1-key[data-glow]').count(), 0);
  equal('ones', await standing(table, 0), (a % 10) * factor);
  await hint.click();
  equal('with its total', await page.locator('.cs-thought').textContent(), `${factor}×${a % 10}=${(a % 10) * factor}`);
  const digit = ((a % 10) * factor) % 10;
  equal('glowing key', await page.locator('.z1-key[data-glow]').getAttribute('data-key'), String(digit));
  await pad(table, digit);
  equal('no help for the next column', await page.locator('.cs-thought').count(), 0);
});

check('the solution writes itself', demo('OwnAdd', '&level=3&reveal=1&speed=3'), async (table) => {
  await table.page.waitForFunction(() => document.querySelectorAll('[data-kind="result"]:not([data-done])').length === 0);
  equal('reports', await reports(table), []);
});

check('nothing is written in the pause', demo('Game', '&paused=1'), async (table) => {
  await ready(table);
  await table.page.keyboard.type('0123456789');
  await key(table, 5).click();
  await place(table, 'result-1').click();
  equal('written', await written(table), []);
  equal('reports', await reports(table), []);
});

await runChecks();
