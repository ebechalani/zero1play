// Plays the sums in a real browser: node packages/engines/src/sums/sums.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, rest = '') => `demo=engines/sums/sums&name=${name}${rest}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

const attempts = async (table) => (await table.log()).filter((line) => /attempt|right|wrong|correct/i.test(line)).length;
const isComplete = async (table) => (await table.log()).some((line) => line.startsWith('complete'));
const completed = (table) => table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('complete')), null, { timeout: 30_000 });

/** What the plate says, with numbers of any script. */
const written = async (page) => (await page.locator('.sm-plate-sum').innerText()).replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)).replace(/\s+/g, '');
const result = (sum) => {
  const [, a, sign, b] = /^(\d+)([+−×÷])(\d+)=/.exec(sum);
  return { '+': Number(a) + Number(b), '−': a - b, '×': a * b, '÷': a / b }[sign];
};

/* ---------- The rocket ---------- */

/** Solves one sum after the other. `give` does it with a mouse, a finger or keys. */
async function fly(table, give, count = 10) {
  const { page } = table;
  for (let i = 0; i < count; i++) {
    const sum = await written(page);
    await give(result(sum), i);
    equal('stages', await page.locator('.sm-meter-way > [data-full]').count(), i + 1);
    if (i < count - 1) await page.waitForFunction(() => document.querySelector('.sm-slot')?.dataset.state === 'asked');
  }
  await completed(table);
}
const balloon = (page, value) => page.locator('.sm-balloon', { hasText: new RegExp(`^${value}$`) });

check('rocket: ten sums with a mouse, and a mistake only makes it cough', demo('Game'), async (table) => {
  const { page } = table;
  const answer = result(await written(page));
  const values = await page.locator('.sm-balloon').allInnerTexts();
  await balloon(page, values.map(Number).find((value) => value !== answer)).click();
  truthy('it does not cough', await page.locator('.sm-rocket-body[data-cough]').count());
  equal('stages', await page.locator('.sm-meter-way > [data-full]').count(), 0);
  await fly(table, (value) => balloon(page, value).click());
});
check('rocket: the pad with a finger, on a phone in French', demo('Game', '&level=2&lang=fr'), async (table) => {
  const { page } = table;
  await fly(table, async (value) => {
    for (const digit of String(value)) await table.tap(page.locator('.z1-pad button', { hasText: new RegExp(`^${digit}$`) }));
  });
}, PHONE);
for (const [name, rest] of [['Minus', '&level=3&lang=ar&numerals=arabic'], ['Times', '&level=3'], ['Divided', '&level=2&lang=ar']]) {
  check(`rocket: ${name} with the keys of a keyboard`, demo(name, rest), async (table) => fly(table, (value) => table.page.keyboard.type(String(value))));
}
check('rocket: a digit can be taken back', demo('Game', '&level=3'), async (table) => {
  const { page } = table;
  await page.keyboard.type('9');
  equal('typed', await page.locator('.sm-slot').getAttribute('data-state'), 'typed');
  await page.keyboard.press('Backspace');
  equal('taken back', await page.locator('.sm-slot').getAttribute('data-state'), 'asked');
  equal('attempts', await attempts(table), 0);
});
check('rocket: the hints draw the sum and leave two balloons', demo('Game', '&hint=2'), async (table) => {
  const { page } = table;
  truthy('no picture helps', await page.locator('.sm-help').count());
  equal('balloons', await page.locator('.sm-balloon:not([data-state="away"])').count(), 2);
  await balloon(page, result(await written(page))).click();
});
check('rocket: help comes by itself after two mistakes', demo('Game'), async (table) => {
  const { page } = table;
  const answer = result(await written(page));
  const wrong = (await page.locator('.sm-balloon').allInnerTexts()).map(Number).filter((value) => value !== answer);
  for (const value of wrong) await balloon(page, value).click();
  await page.locator('.sm-help').waitFor();
});
check('nothing moves while the game is paused', demo('Game', '&paused=1'), async (table) => {
  const { page } = table;
  await balloon(page, result(await written(page))).click({ force: true });
  await page.keyboard.type(String(result(await written(page))));
  equal('attempts', await attempts(table), 0);
});

/* ---------- Friends of ten ---------- */

const missing = async (page) => 10 - (await page.locator('.sm-place > [data-ball]').count());
const number = (page, value) => page.locator('.sm-choices button', { hasText: new RegExp(`^${value}$`) });

check('ten: a wrong number, touching the empty places, and the right number', demo('Ten'), async (table) => {
  const { page } = table;
  const answer = await missing(page);
  const values = (await page.locator('.sm-choices button').allInnerTexts()).map(Number);
  await number(page, values.find((value) => value !== answer)).click();
  truthy('it was complete too early', !(await isComplete(table)));
  for (let i = 10 - answer; i < 10; i++) await page.locator('.sm-place').nth(i).click();
  equal('counted', await page.locator('.sm-place > b').count(), answer);
  await number(page, answer).click();
  equal('balls', 10 - (await missing(page)), 10);
  await completed(table);
});
check('ten: with a key', demo('Ten', '&round=3&lang=ar'), async (table) => {
  await table.page.keyboard.type(String(await missing(table.page)));
  await completed(table);
});

const pairsOf = (values) => {
  const free = values.map((_, i) => i);
  const pairs = [];
  for (const i of free) for (const j of free) if (i < j && values[i] + values[j] === 10 && !pairs.flat().some((k) => k === i || k === j)) pairs.push([i, j]);
  return pairs;
};
const coins = async (page) => (await page.locator('.sm-coin').allInnerTexts()).map(Number);

check('pairs: a finger finds both tens, after two that do not fit', demo('Ten', '&level=2&round=3'), async (table) => {
  const { page } = table;
  const values = await coins(page);
  const pairs = pairsOf(values);
  const [first] = pairs[0];
  const stranger = values.findIndex((value, i) => i !== first && value + values[first] !== 10);
  for (const i of [first, stranger]) await table.tap(page.locator('.sm-coin').nth(i));
  equal('tens', await page.locator('.sm-pair').count(), 0);
  for (const [i, coin] of pairs.flat().entries()) {
    await table.tap(page.locator('.sm-coin').nth(coin));
    // Friends roll together, and the others make room for them.
    if (i === 1) await page.waitForTimeout(900);
  }
  equal('tens', await page.locator('.sm-pair').count(), pairs.length);
  await page.keyboard.type(String(values.reduce((a, b) => a + b)));
  await completed(table);
}, PHONE);
check('pairs: with keys only', demo('Ten', '&level=2&lang=fr'), async (table) => {
  const { page } = table;
  const values = await coins(page);
  for (const i of pairsOf(values).flat()) {
    // Walks there as a child without a mouse does.
    const isThere = () => page.evaluate((at) => document.activeElement === document.querySelectorAll('.sm-coin')[at], i);
    for (let step = 0; step < 40 && !(await isThere()); step++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
  }
  equal('tens', await page.locator('.sm-pair').count(), 1);
  await page.keyboard.type(String(values.reduce((a, b) => a + b)));
  await completed(table);
});
check('split: three numbers one after the other, with a mistake', demo('Ten', '&level=3&round=5'), async (table) => {
  const { page } = table;
  const [, a, b] = /^(\d+)\+(\d+)=/.exec(await written(page)).map(Number);
  const fill = 10 - (a % 10);
  await page.keyboard.type(String(fill === 9 ? 8 : fill + 1));
  equal('steps', await page.locator('.sm-slot[data-state="right"]').count(), 0);
  for (const value of [fill, b - fill, a + b]) await page.keyboard.type(String(value));
  await completed(table);
});

/* ---------- The hat ---------- */

/** Reads what a screen reader hears about the hat: how many of each thing went in and came out. */
async function inHat(page) {
  await page.locator('.sm-choices').waitFor();
  const counts = {};
  for (const [, way, count, name] of (await page.locator('.sm-hat-toy').getAttribute('aria-label')).matchAll(/(In|Out): (\d+) \(([^)]+)\)/g)) counts[name] = (counts[name] ?? 0) + (way === 'In' ? 1 : -1) * count;
  return counts;
}
async function answerHat(table, give) {
  const { page } = table;
  const counts = await inHat(page);
  const isAsking = () => page.locator('.sm-choices').count();
  while (await isAsking()) {
    const label = await page.locator('.sm-ask > .sm-plate').getAttribute('aria-label');
    const answer = Object.entries(counts).reduce((sum, [name, count]) => (label.includes(name) ? sum + count : sum), 0);
    await give(answer);
    await page.waitForFunction((before) => document.querySelector('.sm-ask > .sm-plate')?.getAttribute('aria-label') !== before, label);
  }
  await completed(table);
}
check('hat: with a mouse, after watching it twice', demo('Hat'), async (table) => {
  const { page } = table;
  await inHat(page);
  await page.locator('.sm-again').click();
  equal('numbers to choose', await page.locator('.sm-choices').count(), 0);
  await answerHat(table, (value) => number(page, value).click());
  equal('counted', await page.locator('.sm-found[data-lit]').count(), await page.locator('.sm-found').count());
});
check('hat: with a finger, some come out again', demo('Hat', '&level=2&round=4'), async (table) => answerHat(table, (value) => table.tap(number(table.page, value))), PHONE);
check('hat: two colours with keys, in calm mode', demo('Stars', '&level=3&round=5&reduced=1'), async (table) => {
  truthy('the story is not drawn', await table.page.locator('.sm-story').count());
  await answerHat(table, (value) => table.page.keyboard.type(String(value)));
});

await runChecks();
