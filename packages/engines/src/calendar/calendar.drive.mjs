// Plays the calendar in a real browser: node packages/engines/src/calendar/calendar.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, rest = '') => `demo=engines/calendar/calendar&name=${name}${rest}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

const lines = async (table, word) => (await table.log()).filter((line) => line.startsWith(word));
const count = async (table, word) => (await lines(table, word)).length;
const completed = async (table) => {
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('complete')), null, { timeout: 30_000 });
  equal('complete', await count(table, 'complete'), 1);
};
const day = (page, number) => page.locator(`.cal-day[data-day="${number}"]`);
const active = (page) => page.evaluate(() => ({ ...document.activeElement?.dataset }));
/** Goes on with the Tab key until something like this has the focus. */
async function tabTo(page, selector) {
  for (let i = 0; i < 30; i++) {
    if (await page.evaluate((selector) => document.activeElement?.matches(selector), selector)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`the Tab key does not come to ${selector}`);
}
const ringOn = (page) => page.evaluate(() => Number(document.querySelector('.cal-day[data-ringed]')?.dataset.day ?? 0));
const pressAt = async (table, locator) => {
  const { x, y } = await table.at(locator);
  await table.page.mouse.click(x, y);
};

/* ---------- Finding ---------- */

check('find: another day first, then the right one with a mouse', demo('Game'), async (table) => {
  const { page } = table;
  const goal = Number(await page.locator('.cal-leaf-main').textContent());
  await day(page, goal === 1 ? 2 : goal - 1).click();
  equal('a miss', await lines(table, 'attempt'), ['attempt day: retry']);
  await day(page, goal).click();
  equal('the ring lies on', await ringOn(page), goal);
  await day(page, goal === 1 ? 3 : 1).click();
  await completed(table);
  // On a busy computer the last click may come after the round. The next one is there by then.
  const log = await table.log();
  equal('attempts', log.slice(0, log.indexOf('complete')).filter((line) => line.startsWith('attempt')).length, 2);
});
check('find: any day of the column will do, with a finger', demo('Game', '&level=2&lang=ar'), async (table) => {
  const { page } = table;
  const called = (await page.locator('.cal-leaf-top').textContent()).trim();
  const heads = await page.locator('.cal-head').evaluateAll((heads) => heads.map((head) => head.getAttribute('aria-label')));
  const column = heads.findIndex((name) => name === called);
  truthy('the leaf shows a day of the week', column >= 0);
  const { x } = await table.at(page.locator('.cal-head').nth(column));
  const { y } = await table.at(day(page, 15));
  await page.touchscreen.tap(x, y);
  await completed(table);
}, PHONE);
check('find: the name of a day is touched above', demo('Weekday', '&lang=fr'), async (table) => {
  const { page } = table;
  const goal = await page.locator('.cal-leaf-main').textContent();
  await day(page, goal).click();
  equal('a day only says itself', await count(table, 'attempt'), 0);
  const [mine, others] = await page.evaluate((goal) => {
    const left = (element) => Math.round(element.getBoundingClientRect().x / 20);
    const at = left(document.querySelector(`.cal-day[data-day="${goal}"]`));
    const heads = [...document.querySelectorAll('.cal-head')];
    return [heads.find((head) => Math.abs(left(head) - at) < 2).dataset.head, heads.filter((head) => Math.abs(left(head) - at) >= 2).map((head) => head.dataset.head)];
  }, goal);
  await pressAt(table, page.locator(`.cal-head[data-head="${others[0]}"]`));
  await pressAt(table, page.locator(`.cal-head[data-head="${mine}"]`));
  await completed(table);
  equal('attempts', await count(table, 'attempt'), 2);
});
check('find: pages are turned and the day is found with keys only, in Arabic', demo('Far', '&lang=ar&hint=1'), async (table) => {
  const { page } = table;
  await tabTo(page, '.cal-day');
  for (let i = 0; i < 6 && (await page.locator('.cal-turn[data-calling]').count()) > 0; i++) {
    const by = await page.locator('.cal-turn[data-calling]').getAttribute('data-by');
    await page.keyboard.press(by === '1' ? 'PageDown' : 'PageUp');
    await page.waitForTimeout(100);
  }
  const goal = Number(await page.locator('.cal-day[data-state="hint"]').getAttribute('data-day'));
  for (let i = 0; i < 31; i++) {
    const at = Number((await active(page)).day);
    if (at === goal) break;
    const far = goal - at;
    await page.keyboard.press(Math.abs(far) >= 7 ? (far > 0 ? 'ArrowDown' : 'ArrowUp') : far > 0 ? 'ArrowLeft' : 'ArrowRight');
  }
  equal('the focus is on', (await active(page)).day, String(goal));
  for (let i = 0; i < 7 && (await active(page)).head === undefined; i++) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await completed(table);
  equal('no miss', await count(table, 'attempt'), 1);
});
check('find: the arrow keys turn the page at its edge', demo('Far'), async (table) => {
  const { page } = table;
  await tabTo(page, '.cal-day');
  const title = () => page.locator('.cal-title').getAttribute('aria-label');
  const before = await title();
  const isLast = (await page.locator('.cal-turn[data-by="1"][aria-disabled]').count()) > 0;
  // On the last page there is only the way back, before the first day.
  for (let i = 0; i < 6 && (await title()) === before && !isLast; i++) await page.keyboard.press('ArrowDown');
  if (isLast) await page.keyboard.press('ArrowLeft');
  truthy('another month', (await title()) !== before);
  if (!isLast) equal('the focus went along', (await active(page)).day, '1');
  else truthy('the focus went along', Number((await active(page)).day) > 27);
});
check('find: nothing happens while the game is paused', demo('Game', '&paused=1'), async (table) => {
  const { page } = table;
  await day(page, await page.locator('.cal-leaf-main').textContent()).click();
  equal('attempts', await count(table, 'attempt'), 0);
  equal('says nothing', await count(table, 'say'), 0);
});

/* ---------- Counting ---------- */

check('count: the ring hops to the day, with a finger on a phone', demo('Count', '&level=3&hint=2'), async (table) => {
  const { page } = table;
  const today = await ringOn(page);
  const goal = page.locator('.cal-day[data-state="hint"]');
  const [number, steps] = [Number(await goal.getAttribute('data-day')), Number(await goal.locator('.cal-step').textContent())];
  equal('steps', Math.abs(number - today), steps);
  await table.tap(goal);
  await completed(table);
  equal('the ring lies on', await ringOn(page), number);
  equal('notes', await count(table, 'note'), steps);
}, PHONE);
check('count: a wrong day, then across the end of the month', demo('Until', '&level=3&round=2&hint=1'), async (table) => {
  const { page } = table;
  await page.locator('.cal-day[data-ringed]').click();
  equal('today is no answer', await count(table, 'attempt'), 0);
  const goal = await page.locator('.cal-goal-day b').textContent();
  truthy('the card knows the day', Number(goal) > 0);
  const tiles = page.locator('.cal-tiles button');
  for (let i = 0; i < 3 && (await count(table, 'attempt days: correct')) === 0; i++) await pressAt(table, tiles.nth(i));
  await completed(table);
  equal('the ring lies on', await ringOn(page), Number(goal));
});
check('count: with keys only', demo('Count', '&level=1&hint=2&lang=fr'), async (table) => {
  const { page } = table;
  await tabTo(page, '.cal-day');
  equal('begins at today', Number((await active(page)).day), await ringOn(page));
  const goal = await page.locator('.cal-day[data-state="hint"]').getAttribute('data-day');
  for (let i = 0; i < 10 && (await active(page)).day !== goal; i++) await page.keyboard.press(Number(goal) > Number((await active(page)).day) ? 'ArrowRight' : 'ArrowLeft');
  await page.keyboard.press('Enter');
  await completed(table);
});
check('count: in calm mode everything is there at once', demo('Count', '&level=3&reduced=1&hint=2'), async (table) => {
  const { page } = table;
  const goal = page.locator('.cal-day[data-state="hint"]');
  const number = Number(await goal.getAttribute('data-day'));
  await goal.click();
  equal('the ring lies on', await ringOn(page), number);
  await completed(table);
  equal('no notes', await count(table, 'note'), 0);
});
check('count: a shown solution walks the whole way in time and does not count', demo('Until', '&level=3&reveal=1&round=2'), async (table) => {
  const { page } = table;
  const goal = Number(await page.locator('.cal-goal-day b').textContent());
  await page.waitForFunction((goal) => Number(document.querySelector('.cal-day[data-ringed]')?.dataset.day) === goal, goal, { timeout: 7500 });
  await page.waitForTimeout(800);
  equal('complete', await count(table, 'complete'), 0);
  equal('attempts', await count(table, 'attempt'), 0);
});

/* ---------- The round year ---------- */

const NEXT = '.cal-gap:has(.cal-hollow[data-next])';
const nextId = async (page) => (await page.locator(NEXT).getAttribute('data-target')).replace('place ', '');
const placeOf = (id) => `place ${id}`;
/** The piece has landed where it belongs. */
const landed = (page, id) => page.waitForFunction((id) => document.querySelector(`[data-piece="${id}"]`)?.closest('[data-target]')?.dataset.target === `place ${id}`, id);
const loose = (table, id) => table.page.locator(`.cal-ring-tray [data-piece="${id}"]`);

check('year: pieces are dragged with a mouse, and a wrong one goes back', demo('Year', '&level=1'), async (table) => {
  const { page } = table;
  const gaps = await page.locator('.cal-gap').count();
  const first = await nextId(page);
  const other = await page.locator('.cal-ring-tray [data-piece]').evaluateAll((pieces, first) => pieces.map((piece) => piece.dataset.piece).find((id) => id !== first), first);
  await table.mouse(await table.at(loose(table, other)), await table.at(table.target(placeOf(first))));
  await table.settled();
  equal('it lies in the tray', await table.whereIs(other), null);
  // It fits where it belongs, although another place glows.
  await table.mouse(await table.at(loose(table, other)), await table.at(table.target(placeOf(other))));
  await table.settled();
  equal('its own place', await table.whereIs(other), placeOf(other));
  for (let i = 1; i < gaps; i++) {
    const id = await nextId(page);
    await table.mouse(await table.at(loose(table, id)), await table.at(table.target(placeOf(id))));
    await table.settled();
  }
  await completed(table);
  equal('attempts', await count(table, 'attempt'), gaps + 1);
});
check('year: eleven months with taps on a phone, more than the tray holds', demo('Months', '&level=2&lang=ar'), async (table) => {
  const { page } = table;
  const gaps = await page.locator('.cal-gap').count();
  for (let i = 0; i < gaps; i++) {
    const id = await nextId(page);
    await table.tap(loose(table, id));
    await landed(page, id);
    await table.settled();
  }
  await completed(table);
  equal('attempts', await count(table, 'attempt'), gaps);
}, PHONE);
check('year: with keys only', demo('Year', '&level=2&hint=2'), async (table) => {
  const { page } = table;
  const gaps = await page.locator('.cal-gap').count();
  for (let i = 0; i < gaps; i++) {
    const id = await nextId(page);
    await tabTo(page, `.cal-ring-tray [data-piece="${id}"]`);
    await page.keyboard.press('Enter');
    await landed(page, id);
    await table.settled();
  }
  await completed(table);
});
check('year: steps are counted around the ring', demo('Steps', '&hint=2'), async (table) => {
  const { page } = table;
  const goal = page.locator('.cal-ring-button:has([data-state="hint"])');
  const steps = Number(await goal.locator('.cal-step').textContent());
  const other = page.locator('.cal-ring-button:not(:has([data-state="hint"])):has(.cal-step)').first();
  await other.click();
  await goal.click();
  await completed(table);
  equal('notes', await count(table, 'note'), steps);
  equal('attempts', await count(table, 'attempt'), 2);
});
check('year: names to choose from when the ring is empty, with quick taps', demo('Year', '&level=3&round=5&hint=2'), async (table) => {
  const { page } = table;
  equal('empty places', (await page.locator('.cal-piece[data-hidden]').count()) > 4, true);
  const { x, y } = await table.at(page.locator('.cal-ring-tray [data-state="hint"]').first());
  for (let i = 0; i < 4; i++) await page.touchscreen.tap(x, y);
  await completed(table);
  equal('attempts', await count(table, 'attempt'), 1);
  equal('all names', await page.locator('.cal-piece[data-hidden]').count(), 0);
}, PHONE);
await runChecks();
