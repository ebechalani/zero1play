// Turns lights off and on in a real browser, with a mouse, a finger and keys.
//   node packages/engines/src/lights/lights.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { allOf, cellsOf, press, shortest } from './house.ts';

const demo = (name, more = '') => `demo=engines/lights/lights&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
const place = ({ page }, cell) => page.locator(`.lo-window[data-place="${cell}"]`);
const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
/** The lights as anybody can see them, and what the screen reader says about them. */
async function house({ page }, reach = 'cross') {
  const windows = await page.evaluate(() => [...document.querySelectorAll('.lo-window')].map((one) => ({ isLit: one.dataset.lit !== undefined, label: one.ariaLabel })));
  const lit = windows.reduce((mask, { isLit }, cell) => (isLit ? mask | (1 << cell) : mask), 0);
  return { size: Math.sqrt(windows.length), reach, lit, labels: windows.map(({ label }) => label) };
}
const moons = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.lo-window[data-moon]')].map((one) => Number(one.dataset.place)));
const hasMoons = ({ page }, count) => page.waitForFunction((count) => document.querySelectorAll('.lo-window[data-moon]').length === count, count);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete|ignored)/.test(line));
const logged = ({ page }, line) => page.waitForFunction((line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
const isLit = ({ page }, count) => page.waitForFunction((count) => document.querySelectorAll('.lo-window[data-lit]').length === count, count);
/** That it is solved comes first. Otherwise a teacher's limit of tries takes the round away again when there were too many presses. */
const SOLVED = ['solved', 'attempt house: correct', 'attempt few presses: correct', 'solved', 'complete'];

check('a mouse changes a window with its neighbours, and all of it back again', demo('Game', '&level=2'), async (table) => {
  const before = await house(table);
  await place(table, 5).click();
  const after = await house(table);
  equal('the lights', after.lit, press(before, before.lit, [5]));
  truthy('a dark window says that it is dark', after.labels.every((label, cell) => label.endsWith(after.lit & (1 << cell) ? 'light on' : 'dark')));
  await place(table, 5).click();
  equal('the lights at the end', (await house(table)).lit, before.lit);
});

for (const [name, to, more] of [['Game', 0, '&round=3'], ['Party', 1, '&level=2&lang=ar'], ['Rows', 0, '&level=2&round=1']]) {
  check(`a finger finishes a house: ${name}`, demo(name, more), async (table) => {
    const start = await house(table, name === 'Rows' ? 'row' : 'cross');
    const way = cellsOf(shortest(start, start.lit, to ? allOf(start.size) : 0));
    for (const cell of way) await table.tap(place(table, cell));
    await logged(table, 'complete');
    equal('the reports', await reports(table), SOLVED);
    const said = (await table.log()).filter((line) => line.startsWith('say'));
    equal('what was said', said.length, more.includes('level') ? 2 : 1);
  }, PHONE);
}

check('with keys only', demo('Game', '&round=2'), async (table) => {
  const { page } = table;
  const start = await house(table);
  await page.locator('.lo-window[tabindex="0"]').focus();
  let at = 0;
  for (const cell of cellsOf(shortest(start, start.lit, 0))) {
    for (; Math.floor(at / 3) < Math.floor(cell / 3); at += 3) await page.keyboard.press('ArrowDown');
    for (; Math.floor(at / 3) > Math.floor(cell / 3); at -= 3) await page.keyboard.press('ArrowUp');
    for (; at < cell; at++) await page.keyboard.press('ArrowRight');
    for (; at > cell; at--) await page.keyboard.press('ArrowLeft');
    equal('the focus', await table.focused(), `place ${cell}`);
    await page.keyboard.press(cell % 2 ? 'Enter' : 'Space');
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('one hint is good for one press, the second one leads to the end, also after a wrong press', demo('Game', '&level=3'), async (table) => {
  const start = await house(table);
  await tool(table, 'Hint').click();
  await hasMoons(table, 1);
  const [first] = await moons(table);
  truthy('the moon is wrong', shortest(start, start.lit, 0) & (1 << first));
  await place(table, first).click();
  await hasMoons(table, 0);
  await tool(table, 'Hint').click();
  await hasMoons(table, cellsOf(shortest(start, start.lit, 0)).length - 1);
  // Somewhere without a moon.
  const all = await moons(table);
  const wrong = [...Array(25).keys()].find((cell) => !all.includes(cell));
  await place(table, wrong).click();
  for (let rest = await moons(table), guard = 0; rest.length > 0 && guard < 20; rest = await moons(table), guard++) await place(table, rest[0]).click();
  await logged(table, 'complete');
});

check('the solution presses one window after the other, from where the child is now', demo('Game', '&level=3&round=2'), async (table) => {
  await place(table, 12).click();
  await tool(table, 'Show answer').click();
  await isLit(table, 0);
  equal('the moons that are left', await moons(table), []);
  equal('the reports', await reports(table), []);
});

check('start again brings the first lights back, and a pause ignores every tap', demo('Game', '&level=2'), async (table) => {
  const start = await house(table);
  const again = table.page.locator('.lo-again');
  truthy('there is nothing to start again', await again.isHidden());
  await place(table, 3).click();
  await place(table, 9).click();
  await again.click();
  equal('the lights', (await house(table)).lit, start.lit);
  await tool(table, 'Pause').click();
  await place(table, 3).click({ force: true });
  equal('the lights in the pause', (await house(table)).lit, start.lit);
});

check('a pause at the end stops the tune and the words, and then they go on', demo('Game', '&level=2'), async (table) => {
  const start = await house(table);
  for (const cell of cellsOf(shortest(start, start.lit, 0))) await place(table, cell).click();
  await tool(table, 'Pause').click();
  await table.page.waitForTimeout(300);
  const before = await table.log();
  await table.page.waitForTimeout(2500);
  equal('what is heard in the pause', await table.log(), before);
  await tool(table, 'Pause').click();
  await logged(table, 'complete');
});

check('two taps in the same moment both count', demo('Game', '&level=3'), async (table) => {
  const start = await house(table);
  await table.page.evaluate(() => [2, 16].forEach((cell) => document.querySelector(`.lo-window[data-place="${cell}"]`).click()));
  equal('the lights', (await house(table)).lit, press(start, start.lit, [2, 16]));
});

await runChecks();
