// Plays the cakes, wheels, cards and bars in a real browser, with a mouse, a finger and keys.
//   node packages/engines/src/fractions/fractions.drive.mjs          everything
//   node packages/engines/src/fractions/fractions.drive.mjs finger   only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/fractions/fractions&name=${name}&level=1${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const until = (table, what, isTrue, about) =>
  table.page.waitForFunction(isTrue, about).catch(async () => {
    throw new Error(`waited in vain until ${what}. The log: ${(await table.log()).join(' | ')}`);
  });
const logged = (table, start, times = 1) =>
  until(table, `the log says "${start}"`, ([start, times]) => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent.startsWith(start)).length >= times, [start, times]);
const attempts = async ({ log }) => (await log()).filter((line) => line.startsWith('attempt'));
/** Things that beckon never hold still, so the mouse does not wait for them. */
const click = async ({ page, at }, locator) => {
  const { x, y } = await at(locator);
  await page.mouse.click(x, y);
};
const ready = ({ page }) => page.getByRole('button', { name: 'Ready!' });
/** All numbers written in one place, such as 3 and 4 for three quarters. */
const numbersIn = ({ page }, selector) => page.locator(`${selector} b`).evaluateAll((all) => all.map(({ textContent }) => Number(textContent)));

/* ---------- Colour a fraction ---------- */

const part = ({ page }, i) => page.getByRole('checkbox').nth(i);
/** How many parts have to be coloured. */
const wanted = async (table) => {
  const [above, below] = await numbersIn(table, '.fx-goal .fx-frac');
  return (above * (await table.page.getByRole('checkbox').count())) / below;
};
/** A place on a part that no neighbour covers. */
const placeOf = (table, i) => part(table, i).evaluate((part) => {
  const path = [...part.querySelectorAll('path')].at(-1);
  const { x, y, width, height } = path.getBoundingClientRect();
  const at = { x: x + width / 2, y: y + height / 2 };
  if (!part.contains(document.elementFromPoint(at.x, at.y))) throw new Error('the middle of a part belongs to another one');
  return at;
});
const colour = async (table, touch) => {
  for (let i = 0; i < (await wanted(table)); i++) {
    const { x, y } = await placeOf(table, i);
    await (touch ? table.page.touchscreen.tap(x, y) : table.page.mouse.click(x, y));
  }
};

check('a whole game of colouring with the mouse', demo('Game'), async (table) => {
  for (let round = 1; round <= 5; round++) {
    await until(table, `round ${round} begins`, () => document.querySelector('[role=checkbox]') && !document.querySelector('[aria-checked=true]'));
    await colour(table);
    await click(table, ready(table));
    await logged(table, 'complete', round);
  }
  equal('the attempts', await attempts(table), Array(5).fill('attempt parts: correct'));
});

check('colouring with a finger on a phone', demo('Cakes'), async (table) => {
  await colour(table, true);
  await table.tap(ready(table));
  await logged(table, 'complete');
}, PHONE);

check('colouring with keys only', demo('Flowers'), async (table) => {
  const count = await wanted(table);
  await part(table, 0).focus();
  for (let i = 0; i < count; i++) {
    await table.page.keyboard.press('Space');
    if (i < count - 1) await table.page.keyboard.press('ArrowRight');
  }
  equal('coloured parts', await table.page.locator('[aria-checked=true]').count(), count);
  await table.page.keyboard.press('Enter');
  await logged(table, 'complete');
  equal('the attempts', await attempts(table), ['attempt parts: correct']);
});

check('a mistake is told and the colours stay', demo('Bars', '&level=2'), async (table) => {
  const count = await wanted(table);
  const all = await table.page.getByRole('checkbox').count();
  for (let i = 0; i < (count === all ? 1 : count + 1); i++) await click(table, part(table, i));
  await click(table, ready(table));
  await logged(table, 'attempt parts: retry');
  equal('what was made', (await numbersIn(table, '.fx-made .fx-frac'))[0], count + 1);
  await click(table, part(table, 0));
  await click(table, ready(table));
  await logged(table, 'complete');
});

check('an empty cake is no answer, and nothing happens in a pause', demo('Cakes'), async (table) => {
  await click(table, ready(table));
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await pause.click();
  await click(table, part(table, 0));
  equal('coloured parts', await table.page.locator('[aria-checked=true]').count(), 0);
  await pause.click();
  await click(table, part(table, 0));
  equal('coloured parts', await table.page.locator('[aria-checked=true]').count(), 1);
  equal('the attempts', await attempts(table), []);
});

check('the second hint lets the right number of parts glow', demo('Cakes', '&level=2'), async (table) => {
  const help = table.page.locator('.z1-harness-top button').first();
  await help.click();
  await help.click();
  await until(table, 'parts glow', () => document.querySelector('.fx-call'));
  equal('glowing parts', await table.page.locator('.fx-call').count(), await wanted(table));
});

/* ---------- Wheels ---------- */

const wheel = ({ page }, name) => page.getByRole('spinbutton', { name });
const turn = (table, name, way) => wheel(table, name).locator('xpath=..').locator(`.fx-turn[data-way="${way}"]`);
const valueOf = async (table, name) => Number(await wheel(table, name).getAttribute('aria-valuenow'));
/** Coloured parts and all parts. */
const seen = async ({ page }) => page.locator('.fx-whole').first().evaluate((whole) => [whole.querySelectorAll('.fx-part[data-on]').length, whole.querySelectorAll('.fx-part').length]);
const turnTo = async (table, name, value, press = (button) => click(table, button)) => {
  for (let now = await valueOf(table, name); now !== value; now = await valueOf(table, name)) await press(turn(table, name, now < value ? 'plus' : 'minus'));
};

check('naming a fraction with the mouse', demo('Name'), async (table) => {
  const [on, all] = await seen(table);
  await turnTo(table, 'Number above', on);
  await turnTo(table, 'Number below', all);
  await click(table, ready(table));
  await logged(table, 'complete');
  equal('the attempts', await attempts(table), ['attempt below: correct', 'attempt above: correct']);
});

check('naming a fraction with a finger, also by rolling', demo('Name'), async (table) => {
  const [on, all] = await seen(table);
  const { x, y } = await table.at(wheel(table, 'Number above'));
  await table.swipe({ x, y }, { x, y: y - 80 });
  truthy('the wheel did not roll', (await valueOf(table, 'Number above')) > 0);
  await turnTo(table, 'Number above', on, (button) => table.tap(button));
  await turnTo(table, 'Number below', all, (button) => table.tap(button));
  await table.tap(ready(table));
  await logged(table, 'complete');
}, PHONE);

check('naming with keys, after a mistake', demo('Name'), async (table) => {
  const [on, all] = await seen(table);
  await wheel(table, 'Number above').focus();
  await table.page.keyboard.press(String(on));
  await table.page.keyboard.press('Enter');
  await logged(table, 'attempt below: retry');
  truthy('the parts are not counted', (await table.page.locator('.fx-mark').count()) === all);
  await table.page.keyboard.press('Tab');
  await table.page.keyboard.press(String(all));
  await table.page.keyboard.press('Enter');
  await logged(table, 'complete');
});

check('another name for the same amount is right', demo('Name', '&level=2'), async (table) => {
  for (let round = 1; round <= 6; round++) {
    const [on, all] = await seen(table);
    const same = [2, 3, 4].map((by) => [on / by, all / by]).find(([above, below]) => Number.isInteger(above) && Number.isInteger(below));
    const [above, below] = same ?? [on, all];
    await turnTo(table, 'Number above', above);
    await turnTo(table, 'Number below', below);
    await click(table, ready(table));
    if (same) {
      await until(table, 'both names are shown', () => document.querySelector('.fx-wheels .fx-made'));
      await logged(table, 'complete', round);
      truthy('it was counted as a mistake', (await attempts(table)).every((line) => line.endsWith('correct')));
      return;
    }
    await logged(table, 'complete', round);
    await until(table, 'the next round begins', () => !document.querySelector('.fx-wheel[data-right]'));
  }
  throw new Error('no round had a second name');
});

/* ---------- The same amount ---------- */

/** The cards that are right, found out from the numbers on them. */
const rightCards = async ({ page }) => {
  const cards = await page.locator('.fx-card').evaluateAll((all) => all.map((card) => [...card.querySelectorAll('.fx-frac b')].map(({ textContent }) => Number(textContent))));
  const isSame = ([a, b], [c, d]) => a * d === b * c;
  if ((await page.locator('.fx-question').getAttribute('aria-label')).includes('most')) return [cards.reduce((best, card, i) => (card[0] * cards[best][1] > cards[best][0] * card[1] ? i : best), 0)];
  return cards.map((_, i) => i).filter((i) => cards.some((other, j) => i !== j && isSame(cards[i], other)));
};
const card = ({ page }, i) => page.locator('.fx-card').nth(i);

check('a whole game of cards with the mouse', demo('Same'), async (table) => {
  for (let round = 1; round <= 5; round++) {
    await until(table, `round ${round} begins`, () => document.querySelector('.fx-card') && !document.querySelector('.fx-card[data-state=right]'));
    for (const i of await rightCards(table)) await click(table, card(table, i));
    await logged(table, 'complete', round);
  }
  truthy('there was a mistake', (await attempts(table)).every((line) => line.endsWith('correct')));
});

check('cards with keys, after a mistake with a finger', demo('Same'), async (table) => {
  const right = await rightCards(table);
  const wrong = [0, 1, 2].find((i) => !right.includes(i));
  if (right.length > 1) await table.tap(card(table, right[0]));
  await table.tap(card(table, wrong));
  await until(table, 'it says no', () => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => /^attempt .*retry/.test(textContent)));
  for (const i of right) {
    await card(table, i).focus();
    await table.page.keyboard.press('Enter');
  }
  await logged(table, 'complete');
}, PHONE);

/* ---------- Tenths ---------- */

const goalTenths = async (table) => {
  const [wholes, slices] = await numbersIn(table, '.fx-goal .fx-decimal');
  return [wholes, slices];
};
const laid = async ({ page }) => [await page.locator('.fx-pile [data-whole]').count(), await page.locator('.fx-pile [data-tray] .fx-slice').count()];

check('slices are pulled onto the tray with the mouse', demo('Tenths'), async (table) => {
  const [, slices] = await goalTenths(table);
  for (let i = 0; i < slices; i++) await table.mouse(await table.at(table.piece('slice')), await table.at(table.target('tray')));
  await until(table, 'all slices are there', (slices) => document.querySelectorAll('.fx-pile [data-tray] .fx-slice').length === slices, slices);
  await click(table, ready(table));
  await logged(table, 'complete');
});

check('bars and slices are touched with a finger, and taken back', demo('Tenths', '&level=2'), async (table) => {
  const [wholes, slices] = await goalTenths(table);
  for (let i = 0; i <= wholes; i++) await table.tap(table.piece('whole'));
  await until(table, 'a bar too many lies there', (count) => document.querySelectorAll('.fx-pile [data-whole]').length === count, wholes + 1);
  await table.tap(table.page.locator('.fx-pile [data-whole]').first());
  for (let i = 0; i < slices; i++) await table.tap(table.piece('slice'));
  await until(table, 'the last slice is there', (slices) => document.querySelectorAll('.fx-pile [data-tray] .fx-slice').length === slices, slices);
  equal('what lies there', await laid(table), [wholes, slices]);
  await table.tap(ready(table));
  await logged(table, 'complete');
}, PHONE);

check('ten slices become a bar, with keys only', demo('Tenths', '&level=2'), async (table) => {
  const [wholes, slices] = await goalTenths(table);
  await table.piece('slice').focus();
  for (let i = 0; i < 10; i++) await table.page.keyboard.press('Enter');
  equal('what lies there', await laid(table), [1, 0]);
  for (let i = 10; i < wholes * 10 + slices; i++) await table.page.keyboard.press('Enter');
  await ready(table).focus();
  await table.page.keyboard.press('Enter');
  await logged(table, 'complete');
});

/* ---------- Sums ---------- */

const sum = async (table, sign) => {
  const [a, b, c, d] = await numbersIn(table, '.fx-sum');
  return sign === '+' ? a * 10 + b + c * 10 + d : a * 10 + b - c * 10 - d;
};

check('all slices move over, then the answer is set with the mouse', demo('Plus', '&level=2'), async (table) => {
  const result = await sum(table, '+');
  while (!(await table.page.locator('.fx-move[data-empty]').count())) await click(table, table.page.locator('.fx-move'));
  const [wholes, slices] = await table.page.evaluate(() => {
    const main = document.querySelector('.fx-tray[data-where=main]');
    return [main.querySelectorAll('[data-whole]').length, main.querySelectorAll('[data-tray] .fx-slice').length];
  });
  equal('what lies there', wholes * 10 + slices, result);
  await turnTo(table, 'Whole bars', wholes);
  await turnTo(table, 'Slices', slices);
  await click(table, ready(table));
  await logged(table, 'complete');
});

check('taking away with a finger', demo('Minus', '&level=2'), async (table) => {
  const result = await sum(table, '-');
  for (let i = 0; i < 4; i++) await table.tap(table.page.locator('.fx-move'));
  await turnTo(table, 'Whole bars', Math.floor(result / 10), (button) => table.tap(button));
  await turnTo(table, 'Slices', result % 10, (button) => table.tap(button));
  await table.tap(ready(table));
  await logged(table, 'complete');
}, PHONE);

check('a sum with keys only, after a mistake', demo('Both'), async (table) => {
  const isPlus = (await table.page.locator('.fx-sum').textContent()).includes('+');
  const result = await sum(table, isPlus ? '+' : '-');
  await wheel(table, 'Slices').focus();
  await table.page.keyboard.press(String((result + 1) % 10));
  await table.page.keyboard.press('Enter');
  await logged(table, 'attempt slices: retry');
  await table.page.keyboard.press(String(result % 10));
  await wheel(table, 'Whole bars').focus();
  await table.page.keyboard.press(String(Math.floor(result / 10)));
  await table.page.keyboard.press('Enter');
  await logged(table, 'complete');
});

await runChecks();
