// Plays the counting games in a real browser: node packages/engines/src/counting/counting.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const game = (name, more = '') => `demo=engines/counting/counting&name=${name}${more}`;
const TOUCH = { hasTouch: true, viewport: { width: 390, height: 844 } };

/* ---------- What a child can see ---------- */

const things = ({ page }) => page.locator('[data-thing]');
/** By the number on it: what a screen reader says changes with every hint. */
const tile = ({ page }, value) => page.locator('.count-shelf .z1-tile').filter({ has: page.locator('.z1-fit-text', { hasText: new RegExp(`^${value}$`) }) });
const again = ({ page }) => page.locator('.count-again');
const ready = ({ page }) => page.locator('.count-check button');
const goalOf = async ({ page }) => Number(await page.locator('.count-goal > b').textContent());
const inBasket = ({ page }) => page.locator('.count-basket [data-piece]');
const onTable = ({ page }) => page.locator('[data-target="table"] [data-piece]');
const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);
const numbers = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.count-bubble')].map((bubble) => Number(bubble.textContent)).sort((a, b) => a - b));
const reports = async (table) => (await table.log()).filter((line) => /^(ignored|attempt|complete)/.test(line));
const SOLVED = ['attempt number: correct', 'complete'];
/** Waits until enough was reported, and then nothing else may be there. */
async function reported(table, expected) {
  await table.page.waitForFunction(
    (count) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => /^(ignored|attempt|complete)/.test(line.textContent)).length >= count,
    expected.length,
  );
  equal('the reports', await reports(table), expected);
}

const hasNumbers = ({ page }, count) => page.waitForFunction((count) => document.querySelectorAll('.count-bubble').length === count, count);
const hasInBasket = ({ page }, count) => page.waitForFunction((count) => document.querySelectorAll('.count-basket [data-piece]').length === count, count);
/** What was said, without the words around it. */
const said = async (table) => (await table.log()).flatMap((line) => /^say "(.*)"$/.exec(line)?.[1] ?? []);
const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
/** Of the first two rounds, the one whose answer is nothing. */
async function findNothing(table) {
  const { page } = table;
  const isNothing = async () => (await things(table).count()) === 0;
  if (!(await isNothing())) {
    await page.goto(`${page.url()}&round=1`);
    await page.locator('.count-shelf .z1-tile').first().waitFor();
  }
  truthy('there is always something to count', await isNothing());
}
const isFocused = (page, selector) => page.evaluate((selector) => document.activeElement?.matches(selector) ?? false, selector);
/** Presses a key until the focus is where it should be. */
async function walkTo({ page }, selector, key = 'Tab', most = 40) {
  for (let i = 0; i < most && !(await isFocused(page, selector)); i++) await page.keyboard.press(key);
  truthy(`the keyboard never reached ${selector}`, await isFocused(page, selector));
}
/** Any number but the right one. */
async function wrongTile(table, answer) {
  const values = (await table.page.locator('.count-shelf .z1-tile').allTextContents()).map((text) => Number.parseInt(text, 10));
  return tile(table, values.find((value) => value !== answer));
}

/* ---------- Counting ---------- */

check('Add: everything gets one number, then the number is chosen', game('Add', '&level=2'), async (table) => {
  const count = await things(table).count();
  for (let i = 0; i < count; i++) await things(table).nth(i).click();
  await things(table).first().click();
  equal('the numbers', await numbers(table), upTo(count));
  equal('nothing was reported while counting', await reports(table), []);
  await tile(table, count).dblclick();
  await reported(table, SOLVED);
});

check('a miss is no problem, and an answer without counting is fine', game('Dice', '&level=2'), async (table) => {
  const count = await things(table).count();
  await (await wrongTile(table, count)).click();
  await reported(table, ['attempt number: retry']);
  // The next round comes by itself, and a busy computer would look too late. So the page remembers how many numbers it showed.
  await table.page.evaluate(() => {
    window.mostNumbers = 0;
    const look = () => (window.mostNumbers = Math.max(window.mostNumbers, document.querySelectorAll('.count-bubble').length));
    new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
  });
  await tile(table, count).click();
  await reported(table, ['attempt number: retry', ...SOLVED]);
  await table.page.waitForFunction((count) => window.mostNumbers === count, count);
});

check('two fingers at once, and touches beside a thing', game('Count', '&level=3'), async (table) => {
  const places = await Promise.all([0, 1, 2, 3].map((i) => table.at(things(table).nth(i))));
  const [a, b, c, d] = places.map((place, id) => ({ ...place, id }));
  await table.touch('touchStart', a, b);
  await table.touch('touchEnd');
  await table.touch('touchStart', c);
  await table.touch('touchStart', c, d);
  await table.touch('touchEnd');
  await hasNumbers(table, 4);
  const { width, height, ...corner } = await things(table).nth(4).boundingBox();
  await table.page.touchscreen.tap(corner.x + width / 2, corner.y + height + 4);
  await hasNumbers(table, 5);
  equal('the numbers', await numbers(table), upTo(5));
}, TOUCH);

check('only keys: count a row and choose', game('Rows', '&level=1&round=1'), async (table) => {
  const { page } = table;
  const count = await things(table).count();
  await walkTo(table, '[data-thing="0"]');
  await page.keyboard.press('Enter');
  for (let i = 1; i < count; i++) {
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
  }
  equal('the numbers', await numbers(table), upTo(count));
  await walkTo(table, '.count-shelf .z1-tile');
  for (let i = 0; i < 6 && !(await page.evaluate((count) => document.activeElement.textContent === String(count), count)); i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await reported(table, SOLVED);
  // The next round comes by itself, and the keys go on where counting begins.
  await page.waitForFunction(() => document.activeElement.matches('[data-thing="0"]') && !document.querySelector('.count-bubble'));
});

check('a long press counts only once', game('Count', '&level=2'), async (table) => {
  const { x, y } = await table.at(things(table).first());
  await table.page.mouse.move(x, y);
  await table.page.mouse.down();
  await table.page.waitForTimeout(900);
  await table.page.mouse.up();
  await hasNumbers(table, 1);
  equal('what was said', await said(table), ['1']);
});

check('nothing on the table is an answer, too', game('Nothing'), async (table) => {
  await findNothing(table);
  await tool(table, 'Hint').click();
  await table.page.waitForSelector('.count-tray[data-lit]');
  await tool(table, 'Show answer').click();
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'say "0"'));
});

check('a hint lets things shine and keeps the numbers, also in a new window size', game('Count', '&level=2'), async (table) => {
  const { page } = table;
  const count = await things(table).count();
  await things(table).nth(0).click();
  await things(table).nth(1).click();
  await page.locator('.z1-harness-top button').click();
  await page.waitForFunction((lit) => document.querySelectorAll('[data-thing][data-lit]').length === lit, count - 2);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => document.querySelector('.count-stage').clientWidth < 400);
  equal('the numbers', await numbers(table), [1, 2]);
  await page.locator('.z1-harness-top button').click();
  equal('the answer shines', await page.locator('.z1-tile[data-state="hint"]').count(), 1);
  for (let i = 2; i < count; i++) await things(table).nth(i).click();
  // A tile that shines never holds still, and Playwright would wait for that.
  const { x, y } = await table.at(tile(table, count));
  await page.mouse.click(x, y);
  await reported(table, SOLVED);
});

/* ---------- Taking away ---------- */

check('Subtract: some leave, the others are counted, and it can be watched again', game('Subtract', '&level=2'), async (table) => {
  const { page } = table;
  await page.locator('.count-again:enabled').waitFor();
  const [total, leaving] = (await page.locator('.count-sum > b').allTextContents()).map(Number);
  equal('those that stay', await things(table).count(), total - leaving);
  equal('the outlines', await page.locator('.count-outline').count(), leaving);
  await things(table).first().click();
  await again(table).click();
  equal('all are back', [await things(table).count(), await numbers(table)], [total, []]);
  // At once, as a screen reader does it: a mouse waits until everything holds still, and by then they may have left.
  await things(table).first().evaluate((thing) => thing.click());
  equal('nobody counts while some are leaving', await numbers(table), []);
  await page.locator('.count-again:enabled').waitFor();
  for (let i = 0; i < total - leaving; i++) await things(table).nth(i).click();
  await tile(table, total - leaving).click();
  await reported(table, SOLVED);
});

check('Subtract, calm: the outlines are there at once', game('Subtract', '&level=2&reduced=1'), async (table) => {
  const [total, leaving] = (await table.page.locator('.count-sum > b').allTextContents()).map(Number);
  equal('those that stay', await things(table).count(), total - leaving);
  equal('nothing flies', await table.page.locator('.count-leaving').count(), 0);
  await tile(table, total - leaving).click();
  await reported(table, SOLVED);
});

check('Subtract: all of them leave where a teacher allows zero', game('SubtractAll', '&reduced=1'), async (table) => {
  await findNothing(table);
  const [total, leaving] = (await table.page.locator('.count-sum > b').allTextContents()).map(Number);
  equal('those that leave', leaving, total);
  await tool(table, 'Hint').click();
  await table.page.waitForSelector('.count-tray[data-lit]');
  await tile(table, 0).click();
  await reported(table, SOLVED);
});

/* ---------- Collecting ---------- */

check('Collect: drag, touch, take out, too few, enough', game('Collect', '&level=2'), async (table) => {
  const goal = await goalOf(table);
  // The second one is taken while the first one is still in the air.
  const basket = await table.at(table.target('basket'));
  await table.mouse(await table.at(table.piece(0)), basket);
  await table.mouse(await table.at(table.piece(1)), basket);
  await table.piece(2).click();
  await table.settled();
  equal('dragged twice, touched once', await Promise.all(['0', '1', '2'].map(table.whereIs)), ['basket', 'basket', 'basket']);
  const inside = await table.at(table.piece(0));
  await table.mouse(inside, { x: inside.x + 60, y: inside.y + 30 });
  await table.settled();
  equal('moved inside the basket', await table.whereIs('0'), 'basket');
  await table.piece(1).click();
  equal('touched again', await table.whereIs('1'), 'table');
  await table.settled();
  await table.mouse(await table.at(table.piece(0)), { x: 40, y: 200 });
  await table.settled();
  equal('pulled out of the basket', await table.whereIs('0'), 'table');
  // Asked twice, but it is the same answer.
  await ready(table).dblclick();
  await reported(table, ['attempt number: retry']);
  await table.page.setViewportSize({ width: 390, height: 844 });
  await table.page.waitForFunction(() => document.querySelector('.count-stage').clientWidth < 400);
  await table.settled();
  equal('nothing moves in a new window', await table.whereIs('2'), 'basket');
  for (let i = 1; i < goal; i++) await onTable(table).first().click();
  await hasInBasket(table, goal);
  await ready(table).dblclick();
  await reported(table, ['attempt number: retry', ...SOLVED]);
});

check('Collect: only keys', game('Collect', '&level=1&round=2'), async (table) => {
  const goal = await goalOf(table);
  await walkTo(table, '[data-piece]');
  const explained = await table.page.evaluate(() => document.getElementById(document.activeElement.getAttribute('aria-describedby')).textContent);
  equal('what is said about the keys', explained, 'Press Enter to put it into the basket. In the basket, Enter takes it out again.');
  for (let i = 0; i < goal; i++) await table.page.keyboard.press('Enter');
  equal('in the basket', await inBasket(table).count(), goal);
  await walkTo(table, '.count-check button');
  await table.page.keyboard.press('Enter');
  await reported(table, SOLVED);
  await table.page.waitForFunction(() => document.activeElement.matches('[data-target="table"] [data-piece]'));
});

check('Collect: the button asks for a touch when a child rests, or needs help', game('Collect', '&level=1&round=2&speed=2'), async (table) => {
  const goal = await goalOf(table);
  const asking = table.page.locator('.count-check.count-wanted');
  await onTable(table).first().click();
  equal('while the child is busy', await asking.count(), 0);
  // It does so for every number, so it does not tell whether this one is right.
  await asking.waitFor();
  await ready(table).click({ force: true });
  await reported(table, ['attempt number: retry']);
  equal('after a miss', await asking.count(), 0);
  for (let i = 1; i < goal; i++) await onTable(table).first().click();
  await hasInBasket(table, goal);
  equal('something new is in the basket', await asking.count(), 0);
  // All places are taken, so nothing else can glow.
  await tool(table, 'Hint').click();
  equal('with a hint', await asking.count(), 1);
});

check('Collect: fingers, tap mode, and one too many', game('Collect', '&level=2&tap=1&lang=ar'), async (table) => {
  const goal = await goalOf(table);
  // The sign is read aloud, also while another finger lies on the table: that is no click for a browser.
  const sign = await table.at(table.page.locator('.count-goal'));
  const before = (await said(table)).length;
  await table.touch('touchStart', { ...sign, id: 0 }, { x: 8, y: sign.y, id: 1 });
  await table.touch('touchEnd');
  await table.page.waitForFunction((before) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith('say')).length > before, before);
  for (let i = 0; i <= goal; i++) await table.tap(onTable(table).first());
  await hasInBasket(table, goal + 1);
  await table.tap(ready(table));
  await reported(table, ['attempt number: retry']);
  await table.settled();
  await table.tap(inBasket(table).last());
  await hasInBasket(table, goal);
  await table.tap(ready(table));
  await reported(table, ['attempt number: retry', ...SOLVED]);
}, TOUCH);

check('Collect: a menu opens while a thing of the basket is in the hand, and it falls back', game('Collect', '&level=1&round=2'), async (table) => {
  const { page } = table;
  await table.piece(0).click();
  await hasInBasket(table, 1);
  await table.settled();
  await table.mouse(await table.at(table.piece(0)), { x: 40, y: 200 }, { release: false });
  await page.waitForSelector('[data-lifted]');
  // Another finger, or somebody leaves the app for a moment.
  const pause = () => tool(table, 'Pause').evaluate((button) => button.click());
  await pause();
  await table.settled();
  equal('in the basket', await table.whereIs('0'), 'basket');
  equal('what was said', await said(table), ['1']);
  await page.mouse.move(60, 220);
  await page.mouse.up();
  await pause();
  equal('afterwards', [await table.whereIs('0'), await page.locator('[data-lifted]').count()], ['basket', 0]);
});

/* ---------- What is heard ---------- */

/** The newest lines of the log, once one of them is this one. */
const heardAfter = async (table, line, from = 0) => {
  await table.page.waitForFunction(([line, from]) => [...document.querySelectorAll('.z1-harness-log li')].slice(from).some((each) => each.textContent === line), [line, from]);
  return (await table.log()).slice(from);
};

check('the first hint says what to do, in every state', game('Count', '&level=1&round=1'), async (table) => {
  const hint = table.page.locator('.z1-harness-top button');
  await hint.click();
  await heardAfter(table, 'say "Touch every picture and count."');
  await tool(table, 'Start again').click();
  await table.page.waitForFunction(() => !document.querySelector('[data-thing][data-lit]') && document.querySelector('.z1-harness-top button:enabled'));
  for (let i = (await things(table).count()) - 1; i >= 0; i--) await things(table).nth(i).click();
  await hint.click();
  await heardAfter(table, 'say "The last number tells how many there are."');
});

check('Collect: the friend asks for the number, and the first hint says what is missing', game('Collect', '&level=1&round=2'), async (table) => {
  const goal = await goalOf(table);
  equal('the bubble', (await table.page.locator('.z1-harness-guide').textContent()).includes(`Put ${goal} into the basket.`), true);
  await onTable(table).first().click();
  await table.page.locator('.z1-harness-top button').click();
  await heardAfter(table, `say "That makes 1. We need ${goal}."`);
});

check('Collect: where a teacher wrote the task, the game itself says how many', game('Collect', '&level=1&round=2&own=1'), async (table) => {
  const goal = await goalOf(table);
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('say ')));
  equal('words', await said(table), [`Put ${goal} into the basket.`]);
});

check('the end of a round: first the sum is heard, then the round is over', game('Add', '&level=2'), async (table) => {
  const [a, b] = (await table.page.locator('.count-sum > b').allTextContents()).map(Number);
  await table.page.locator('.count-sum').click();
  await heardAfter(table, `say "${a} plus ${b}"`);
  const before = (await table.log()).length;
  await tile(table, a + b).click();
  equal('the end', (await heardAfter(table, 'complete', before)).filter((line) => line !== 'solved'), ['attempt number: correct', `say "${a} plus ${b} makes ${a + b}."`, 'complete']);
});

check('the numbers of the answer wait while a menu is open', game('Many', '&reveal=1'), async (table) => {
  const isSaid = (n) => heardAfter(table, `say "${n}"`);
  await isSaid(3);
  await tool(table, 'Pause').click();
  const before = (await said(table)).length;
  await table.page.waitForTimeout(1500);
  equal('behind the menu', (await said(table)).slice(before), []);
  await tool(table, 'Pause').click();
  await isSaid(29);
});

/* ---------- The answer ---------- */

for (const name of ['Subtract', 'Collect']) {
  check(`${name}: the answer is counted, and nobody can answer any more`, game(name, '&level=1&round=1&reveal=1'), async (table) => {
    const { page } = table;
    const answer = name === 'Collect' ? await goalOf(table) : Number.parseInt(await page.locator('.z1-tile[data-state="correct"]').textContent(), 10);
    await hasNumbers(table, answer);
    equal('the numbers', await numbers(table), upTo(answer));
    if (name === 'Collect') await inBasket(table).first().click({ force: true });
    else await page.locator('.count-shelf .z1-tile').first().click({ force: true });
    equal('the reports', await reports(table), []);
    truthy('nobody tells the answer to a screen reader', (await table.log()).includes(`announce "The answer: ${answer}"`));
  });
}

await runChecks();
