// Plays the number line in a real browser: node packages/engines/src/number-line/number-line.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, rest = '') => `demo=engines/number-line/number-line&name=${name}${rest}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

const lines = async (table, word) => (await table.log()).filter((line) => line.startsWith(word));
const completed = (table) => table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('complete')), null, { timeout: 30_000 });
const western = (text) => text.replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit));
const tile = (page, value) => page.locator('.nl-tray button', { hasText: new RegExp(`^${value}$`) });

/* ---------- The street ---------- */

const signs = async (page) => (await page.locator('.nl-sign > text').allTextContents()).map((text) => Number(western(text)));
/** The number of every house, from two neighbours or from both sides. */
function solved(numbers) {
  const known = numbers.flatMap((value, i) => (Number.isNaN(value) ? [] : [[i, value]]));
  const [[i, a], [j, b]] = known;
  return numbers.map((_, k) => a + ((k - i) * (b - a)) / (j - i));
}

check('street: a number of somebody else, and then the right one with a mouse', demo('Game'), async (table) => {
  const { page } = table;
  const numbers = await signs(page);
  const gap = numbers.findIndex(Number.isNaN);
  const answer = solved(numbers)[gap];
  const wrong = (await page.locator('.nl-tray button').allInnerTexts()).map(Number).find((value) => value !== answer);
  await Promise.all([page.locator('.nl-house[data-look="refused"]').waitFor(), tile(page, wrong).click()]);
  await page.locator('.nl-house').first().click();
  await tile(page, answer).click();
  equal('looks', await page.locator('.nl-house').nth(gap).getAttribute('data-look'), 'right');
  await completed(table);
});
check('street: two empty houses with the keys of a keyboard, the last one first', demo('Game', '&level=3&round=6&lang=ar&numerals=arabic'), async (table) => {
  const { page } = table;
  const numbers = await signs(page);
  const answers = solved(numbers);
  const gaps = numbers.flatMap((value, i) => (Number.isNaN(value) ? [i] : []));
  equal('empty houses', gaps.length, 2);
  await page.locator('.nl-house').first().focus();
  for (let i = 0; i < gaps[1]; i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  equal('looks', await page.locator('.nl-house').nth(gaps[1]).getAttribute('data-look'), 'asked');
  for (const gap of [...gaps].reverse()) await page.keyboard.type(String(answers[gap]));
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, gaps.length);
});

check('street: with two empty houses the longer number can be typed first', demo('Hundred', '&level=3&seed=10&round=4'), async (table) => {
  const { page } = table;
  const answers = solved(await signs(page));
  equal('street', answers.at(-1) > 99 && answers[0] < 99, true);
  const gaps = (await signs(page)).flatMap((value, i) => (Number.isNaN(value) ? [i] : []));
  for (const gap of [...gaps].reverse()) await page.keyboard.type(String(answers[gap]));
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, gaps.length);
});

/* ---------- Reading ---------- */

/** Where the flag stands, from the numbers written on the ruler. */
const flagOf = (page, tenths = false) =>
  page.evaluate((tenths) => {
    const middle = (element) => { const { x, width } = element.getBoundingClientRect(); return x + width / 2; };
    const marks = [...document.querySelectorAll('.nl-ruler text')].map((text) => ({ x: middle(text), value: Number(text.textContent.replace(',', '.')) }));
    const [a, b] = [marks[0], marks.at(-1)];
    const box = document.querySelector('.nl-flag').getBoundingClientRect();
    const value = a.value + ((box.x + (box.width * 15) / 112 - a.x) / (b.x - a.x)) * (b.value - a.value);
    return tenths ? Math.round(value * 10) / 10 : Math.round(value);
  }, tenths);

check('ruler: read with a finger on a phone, and it plays a tune', demo('Read', '&level=2&round=1&lang=fr'), async (table) => {
  const { page } = table;
  await table.tap(page.locator('.nl-ruler'));
  await table.tap(tile(page, await flagOf(page)));
  await completed(table);
}, PHONE);
check('ruler: a wrong number, and help after two of them', demo('Read', '&level=3&round=3'), async (table) => {
  const { page } = table;
  const answer = await flagOf(page);
  const wrong = String(answer).replace(/./g, (digit) => (digit === '9' ? '8' : '9'));
  await Promise.all([page.locator('.nl-flag text', { hasText: wrong }).waitFor(), page.keyboard.type(wrong)]);
  equal('labels', await page.locator('.nl-tag').count(), 0);
  await page.keyboard.type(wrong);
  equal('labels', await page.locator('.nl-tag').count(), 2);
  await page.keyboard.type(String(answer));
  await completed(table);
});
check('ruler: tenths are typed with a comma', demo('Tenths', '&level=3&round=2'), async (table) => {
  const { page } = table;
  await page.keyboard.type(String(await flagOf(page, true)));
  await completed(table);
});

/* ---------- Planting ---------- */

const wanted = async (page) => Number(western(await page.locator('.nl-flag text').textContent()));
/** Where a number is on the screen. */
const placeOf = (page, value) =>
  page.evaluate((value) => {
    const middle = (element) => { const { x, width } = element.getBoundingClientRect(); return x + width / 2; };
    const marks = [...document.querySelectorAll('.nl-ruler text')].map((text) => ({ x: middle(text), value: Number(text.textContent) }));
    const [a, b] = [marks[0], marks.at(-1)];
    const { y, height } = document.querySelector('.nl-ruler').getBoundingClientRect();
    return { x: a.x + ((value - a.value) / (b.value - a.value)) * (b.x - a.x), y: y + height / 2 };
  }, value);

check('flag: dragged with a mouse to a wrong mark, which says its number, and then home and to the right one', demo('Place'), async (table) => {
  const { page } = table;
  const value = await wanted(page);
  const pole = async () => {
    const { x, y, width, height } = await page.locator('.nl-flag').boundingBox();
    return { x: x + width * 0.6, y: y + height * 0.3, foot: x + (width * 15) / 112 };
  };
  const wrong = value > 5 ? 3 : 7;
  let from = await pole();
  await table.mouse(from, { x: (await placeOf(page, wrong)).x + from.x - from.foot, y: from.y });
  equal('what lives there', await page.locator('.nl-tag[data-look="seen"]').textContent(), String(wrong));
  await page.locator('.nl-flag[data-waits]').waitFor();
  await page.waitForTimeout(500);
  from = await pole();
  await table.mouse(from, { x: (await placeOf(page, value)).x + from.x - from.foot, y: from.y });
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, 2);
});
check('flag: a second finger does not plant it', demo('Place'), async (table) => {
  const value = await wanted(table.page);
  const [there, elsewhere] = [await placeOf(table.page, value), await placeOf(table.page, value > 5 ? 1 : 9)];
  await table.touch('touchStart', { ...there, id: 0 });
  await table.touch('touchStart', { ...there, id: 0 }, { ...elsewhere, id: 1 });
  await table.touch('touchMove', { ...there, id: 0 });
  equal('attempts', (await lines(table, 'attempt')).length, 0);
  await table.touch('touchEnd');
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, 1);
}, { hasTouch: true });
check('flag: a touch without moving only tells its number', demo('Place'), async (table) => {
  const { page } = table;
  await page.locator('.nl-flag').click();
  equal('attempts', (await lines(table, 'attempt')).length, 0);
  truthy('it does not wait any more', await page.locator('.nl-flag[data-waits]').count());
});
check('flag: a ruler that is longer than the phone moves on under the finger', demo('Place', '&level=2&round=3'), async (table) => {
  const { page } = table;
  const value = await wanted(page);
  const { y } = await placeOf(page, value);
  await table.touch('touchStart', { x: 200, y });
  const { width } = page.viewportSize();
  for (let i = 0; i < 80; i++) {
    const { x } = await placeOf(page, value);
    const aim = Math.min(width - 14, Math.max(14, x));
    await table.touch('touchMove', { x: aim, y });
    await page.waitForTimeout(90);
    if (aim === x && Math.abs((await placeOf(page, value)).x - x) < 1) break;
  }
  await table.touch('touchEnd');
  await completed(table);
}, PHONE);
check('flag: close enough on an open line, with a tap', demo('Place', '&level=3&round=5&lang=ar'), async (table) => {
  const { page } = table;
  const { x, y } = await placeOf(page, await wanted(page));
  await page.mouse.click(x + 9, y);
  await completed(table);
});
check('flag: planted with keys only', demo('Place', '&level=2'), async (table) => {
  const { page } = table;
  const value = await wanted(page);
  await page.locator('[role="slider"]').focus();
  await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 25; i++) {
    const { x } = await placeOf(page, value);
    await page.waitForTimeout(120);
    const box = await page.locator('.nl-flag').boundingBox();
    await page.waitForTimeout(260);
    const foot = (await page.locator('.nl-flag').boundingBox()).x + (box.width * 15) / 112;
    if (Math.abs(foot - x) < 4) break;
    await page.keyboard.press(foot < x ? 'ArrowRight' : 'ArrowLeft');
  }
  await page.keyboard.press('Enter');
  await completed(table);
});

/* ---------- Jumping ---------- */

/** How many jumps, as the label for screen readers tells it. */
const jumps = async (page) => {
  const [, , from, to] = western(await page.locator('.nl-pond').getAttribute('aria-label')).match(/\d+/g).map(Number);
  return Math.abs(to - from);
};

check('stones: a wrong die, the friend comes back, and then the right one', demo('Jump'), async (table) => {
  const { page } = table;
  const answer = await jumps(page);
  const values = await page.locator('.nl-tray button').evaluateAll((tiles) => tiles.map((die) => Number(die.getAttribute('aria-label').match(/\d+/)[0])));
  await Promise.all([page.locator('.nl-bubble[data-look="refused"]').waitFor(), page.locator('.nl-tray button').nth(values.findIndex((value) => value !== answer)).click()]);
  await page.locator('.nl-bubble[data-look="asked"]').waitFor();
  equal('back again', await jumps(page), answer);
  await page.locator('.nl-tray button').nth(values.indexOf(answer)).click();
  await completed(table);
});
check('stones: over the ten in two parts, typed on the pad with a finger', demo('Jump', '&level=3&round=4&lang=ar'), async (table) => {
  const { page } = table;
  for (let leg = 0; leg < 2; leg++) {
    await page.locator('.nl-bubble[data-look="asked"]').waitFor();
    for (const digit of String(await jumps(page))) await table.tap(page.locator(`.z1-pad [data-key="${digit}"]`));
  }
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, 2);
}, PHONE);
check('stones: a number that is much too large ends at the last stone', demo('Jump', '&level=3'), async (table) => {
  const { page } = table;
  // Nobody needs nine jumps to the ten from here.
  await Promise.all([page.locator('.nl-bubble[data-look="refused"]').waitFor(), page.keyboard.type('9')]);
  await page.locator('.nl-bubble[data-look="asked"]').waitFor();
});

/* ---------- Everywhere ---------- */

/** What is only there when the solution is shown. */
const SOLUTION = { Game: '.nl-house[data-look="right"]', Read: '.nl-tag[data-look="right"] > b', Place: '.nl-tag[data-look="right"] > b', Jump: '.nl-goal[data-found]' };
for (const name of ['Game', 'Read', 'Place', 'Jump']) {
  check(`${name}: the solution is shown when it is asked for, and is no answer of the child`, demo(name, '&level=2&reveal=1'), async (table) => {
    await table.page.locator(SOLUTION[name]).first().waitFor();
    equal('attempts', (await lines(table, 'attempt')).length, 0);
  });
  check(`${name}: nothing happens while the game is paused`, demo(name, '&paused=1'), async (table) => {
    const { page } = table;
    await page.locator(name === 'Place' ? '.nl-ruler' : '.nl-tray button').first().click({ force: true });
    await page.keyboard.type('5');
    equal('attempts', (await lines(table, 'attempt')).length, 0);
  });
}
await runChecks();
