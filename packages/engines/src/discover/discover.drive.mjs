// Visits and answers in a real browser: node packages/engines/src/discover/discover.drive.mjs [words of a name]
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/discover/discover&name=${name}${more}`;
const FINGERS = { hasTouch: true, viewport: { width: 390, height: 844 } };

const linesOf = async ({ log }, word) => (await log()).filter((line) => line.startsWith(word));
const says = (page, start, times = 1) =>
  page.waitForFunction(({ start, times }) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith(start)).length >= times, { start, times });
const thingsOf = (page) => page.locator('.di-prints svg').count();
/** What still has to be visited: the one that glows. */
const next = (page) => page.locator('.di-thing[data-next]');
const once = async (table) => {
  await says(table.page, 'complete');
  await table.page.waitForTimeout(400);
  equal('how often it was over', (await linesOf(table, 'complete')).length, 1);
};
/** The id of the answer cannot be seen, but the second hint shows it. */
const right = (page) => page.locator('.di-answers [data-state="hint"]');
const wrong = (page) => page.locator('.di-answers button:not([data-state="hint"])').first();

/* ---------- The visit ---------- */

for (const name of ['Game', 'Planets', 'Music', 'Colours']) {
  check(`a visit with the mouse: ${name}`, demo(name), async (table) => {
    const { page } = table;
    const count = await thingsOf(page);
    // It looks asleep, but it answers.
    await page.locator('.di-go').click({ force: true });
    equal('nobody leaves before the end', await linesOf(table, 'complete'), []);
    for (let i = 0; i < count; i++) {
      await next(page).click({ force: true });
      await page.locator('.di-card').waitFor();
      await page.locator('.di-done').click();
      await page.locator('.di-card').waitFor({ state: 'detached' });
    }
    // It calls without end, so nobody waits until it holds still.
    await page.locator('.di-trail[data-whole] .di-go').click({ force: true });
    await once(table);
    equal('answers', await linesOf(table, 'attempt'), ['attempt look: correct']);
  });
}

check('a visit with keys only', demo('Game'), async (table) => {
  const { page } = table;
  const count = await thingsOf(page);
  await page.locator('.di-thing').first().focus();
  for (let i = 0; i < count; i++) {
    await page.waitForFunction(() => document.activeElement?.matches('.di-thing'));
    if (i > 0) await next(page).focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.closest('.di-card'));
    await page.keyboard.press('Escape');
  }
  await page.waitForFunction(() => document.activeElement?.matches('.di-thing'));
  const before = await page.evaluate(() => document.activeElement.dataset.thing);
  await page.keyboard.press('ArrowDown');
  truthy('arrow keys walk', before !== (await page.evaluate(() => document.activeElement.dataset.thing)));
  await page.locator('.di-go').focus();
  await page.keyboard.press('Enter');
  await once(table);
});

check('an instrument plays, and is silent when the card goes', demo('Music'), async (table) => {
  const { page } = table;
  await next(page).click({ force: true });
  await says(page, 'note', 3);
  await page.locator('.di-done').click();
  await page.waitForTimeout(300);
  const played = (await linesOf(table, 'note')).length;
  await page.waitForTimeout(900);
  equal('notes after closing', (await linesOf(table, 'note')).length, played);
});

check('fingers turn the pages', demo('TwoLanguages', '&lang=ar'), async (table) => {
  const { page } = table;
  const count = await thingsOf(page);
  const { x, y } = await table.at(page.locator('.di-page').first());
  // Arabic books are turned the other way.
  await table.swipe({ x: x - 90, y }, { x: x + 90, y });
  await page.waitForFunction(() => document.querySelectorAll('.di-prints [data-done]').length === 2);
  await table.swipe({ x: x + 90, y }, { x: x - 90, y });
  await page.waitForFunction(() => document.querySelector('.di-turn').getAttribute('aria-disabled') === 'true');
  // A browser takes a tap right after a swipe for the end of the swipe. No hand is that fast.
  await page.waitForTimeout(400);
  for (let i = 0; i < count; i++) await table.tap(page.locator('.di-go'));
  await once(table);
}, FINGERS);

check('keys turn the pages', demo('Words'), async (table) => {
  const { page } = table;
  const count = await thingsOf(page);
  await page.locator('.di-go').focus();
  for (let i = 0; i < count; i++) await page.keyboard.press('ArrowRight');
  await once(table);
});

/* ---------- The questions ---------- */

for (const [name, more, options] of [['Game', '&level=2&round=1'], ['Planets', '&level=3&round=1'], ['Music', '&level=1&round=2', FINGERS], ['Colours', '&level=3&round=1', FINGERS], ['TwoLanguages', '&level=2&round=2']]) {
  check(`a mistake and the right answer: ${name}`, demo(name, `${more}&hint=2`), async (table) => {
    const { page } = table;
    await wrong(page).click();
    await says(page, 'attempt');
    equal('not over yet', await linesOf(table, 'complete'), []);
    await page.waitForFunction(() => !document.querySelector('.di-answers [data-state="retry"]'));
    // It glows without end, so nobody waits until it holds still.
    await right(page).click({ force: true });
    await once(table);
    equal('answers', (await linesOf(table, 'attempt')).map((line) => line.split(': ')[1].split(' ')[0]), ['retry', 'correct']);
  }, options);
}

check('while the game is paused nothing happens', demo('Game', '&round=1&paused=1'), async (table) => {
  await table.page.locator('.di-answers button').first().click();
  equal('answers', await linesOf(table, 'attempt'), []);
});

/* ---------- The row of planets ---------- */

const ROW = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const ordered = async (page) => {
  const there = await page.evaluate(() => [...document.querySelectorAll('.di-tray-place [data-piece]')].map(({ dataset }) => dataset.piece));
  return ROW.filter((id) => there.includes(id));
};
for (const [how, act, options] of [
  ['taps', (table, id) => table.tap(table.piece(id)), FINGERS],
  ['keys', async ({ page, piece }, id) => { await piece(id).focus(); await page.keyboard.press('Enter'); }],
  ['the mouse', async (table, id, i) => table.mouse(await table.at(table.piece(id)), await table.at(table.target(`place-${i}`)))],
]) {
  check(`planets are put in order with ${how}`, demo('Planets', '&level=3&round=6'), async (table) => {
    const row = await ordered(table.page);
    equal('planets', row, ROW);
    await act(table, row[3], 0);
    await says(table.page, 'attempt');
    await table.settled();
    equal('it goes home', await table.whereIs(row[3]), null);
    for (const [i, id] of row.entries()) {
      await act(table, id, i);
      await table.page.waitForFunction((id) => document.querySelector(`[data-piece="${id}"]`)?.closest('[data-target]'), id);
      await table.settled();
    }
    await once(table);
    equal('answers', (await linesOf(table, 'attempt')).length, 9);
  }, options);
}

await runChecks();
