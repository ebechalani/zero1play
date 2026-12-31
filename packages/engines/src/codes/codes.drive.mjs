// Plays the secret writings in a real browser: node packages/engines/src/codes/codes.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, rest = '') => `demo=engines/codes/codes&name=${name}${rest}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

const attempts = async (table) => (await table.log()).filter((line) => /attempt|right|wrong|correct/i.test(line));
const isComplete = async (table) => (await table.log()).some((line) => line.startsWith('complete'));
/** The last word is said first, and there is time to look. */
const completed = (table) => table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('complete')), null, { timeout: 15_000 });

/* ---------- Lamps ---------- */

const goalOf = (page) => page.locator('.codes-beads > i:not([data-extra])').count();
const lamp = (page, worth) => page.locator(`.codes-lamp[data-worth="${worth}"]`);

check('lamps: a mouse lights the number', demo('Lamps', '&level=2&round=1'), async (table) => {
  const { page } = table;
  const goal = await goalOf(page);
  for (const worth of [16, 8, 4, 2, 1]) if (goal & worth) await lamp(page, worth).click();
  equal('lights', await page.locator('.codes-beads > i[data-lit]').count(), goal);
  await completed(table);
});
check('lamps: too much light is seen, and one lamp less makes it right', demo('Lamps', '&round=1'), async (table) => {
  const { page } = table;
  const goal = await goalOf(page);
  for (const worth of [4, 2, 1]) if (!(goal & worth)) await lamp(page, worth).click();
  const before = (await attempts(table)).length;
  for (const worth of [4, 2, 1]) if (goal & worth) await lamp(page, worth).click();
  truthy('too much light was not noticed', before + (await attempts(table)).length > 0);
  truthy('nothing stands outside', (await page.locator('.codes-beads > i[data-extra]').count()) > 0);
  truthy('it was complete too early', !(await isComplete(table)));
  for (const worth of [4, 2, 1]) if (!(goal & worth)) await lamp(page, worth).click();
  await completed(table);
});
check('lamps: reading a number, typed with keys, after a mistake', demo('Lamps', '&level=3'), async (table) => {
  const { page } = table;
  const worths = await page.locator('.codes-lamp-row > .codes-lamp').evaluateAll((lamps) => lamps.map((lamp, i) => (lamp.querySelector('[data-on]') ? 2 ** (lamps.length - 1 - i) : 0)));
  const value = worths.reduce((sum, worth) => sum + worth, 0);
  const wrong = String(value === 11 ? 12 : 11).padEnd(String(value).length, '1');
  await page.keyboard.type(wrong);
  truthy('the mistake is not shown', await page.locator('.codes-typed[data-wrong]').count());
  await page.keyboard.type(String(value));
  await completed(table);
});

/* ---------- Braille ---------- */

const dotsOf = (page) => page.locator('.codes-model [data-raised]').evaluateAll((dots) => dots.map((dot) => dot.dataset.dot));

check('braille: a finger raises the dots, a wrong one goes down again', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  const dots = await dotsOf(page);
  const wrong = [...'123456'].find((dot) => !dots.includes(dot));
  await table.tap(page.locator(`[data-key="${wrong}"]`));
  equal('the wrong dot', await page.locator(`[data-key="${wrong}"]`).getAttribute('data-state'), 'retry');
  for (const dot of dots) await table.tap(page.locator(`[data-key="${dot}"]`));
  equal('raised', await page.locator('[data-key][data-raised]').count(), dots.length);
  await completed(table);
}, PHONE);
check('braille: the keys of a braille typewriter', demo('Game', '&level=2&round=1&lang=ar'), async (table) => {
  const { page } = table;
  const keys = { 1: 'f', 2: 'd', 3: 's', 4: 'j', 5: 'k', 6: 'l' };
  const dots = await dotsOf(page);
  for (const dot of dots) await page.keyboard.down(keys[dot]);
  for (const dot of dots) await page.keyboard.up(keys[dot]);
  await completed(table);
});
check('braille: hints lead to the letter, with keys only', demo('Game', '&hint=2'), async (table) => {
  const { page } = table;
  await page.locator('.codes-letter-tile[data-state="hint"]').focus();
  await page.keyboard.press('Enter');
  equal('right letters', await page.locator('.codes-letter-tile[data-state="correct"]').count(), 1);
  await completed(table);
});
check('braille: the table opens and closes, and a word is read letter by letter', demo('Game', '&level=3&hint=2'), async (table) => {
  const { page } = table;
  // It beckons, so it never stands still.
  await page.locator('.codes-table-button').click({ force: true });
  truthy('no table', await page.locator('.codes-table').count());
  await page.keyboard.press('Escape');
  equal('tables', await page.locator('.codes-table').count(), 0);
  const letters = await page.locator('.codes-letters > span').count();
  for (let i = 0; i < letters; i++) {
    equal('done', await page.locator('.codes-letters > [data-done]').count(), i);
    await page.locator('.codes-letter-tile[data-state="hint"]').click({ force: true });
  }
  truthy('the picture is not there', await page.locator('.codes-meaning .z1-picture').count());
  await completed(table);
});
check('braille: a letter that was tapped twice is no mistake for the next one', demo('Game', '&level=3&hint=2'), async (table) => {
  const { page } = table;
  const letter = page.locator('.codes-letter-tile[data-state="hint"]');
  const { x, y } = await table.at(letter);
  await page.mouse.dblclick(x, y);
  await page.waitForFunction(() => document.querySelectorAll('.codes-letters > [data-done]').length === 1);
  equal('reports', (await attempts(table)).length, 1);
});
check('nothing moves while the game is paused', demo('Game', '&level=2&paused=1'), async (table) => {
  const { page } = table;
  for (const dot of await dotsOf(page)) await page.locator(`[data-key="${dot}"]`).click({ force: true });
  await page.keyboard.press('f');
  equal('raised', await page.locator('[data-key][data-raised]').count(), 0);
  equal('reports', (await attempts(table)).length, 0);
});

/* ---------- Morse code ---------- */

const beatsOf = (page) => page.locator('.codes-tape > .codes-beats > i').evaluateAll((beats) => beats.map((beat) => beat.dataset.beat));
const sent = (page) => page.locator('.codes-tape > .codes-beats > i:not([data-ghost])').count();

check('morse: the big key, held short and long', demo('Morse', '&level=2'), async (table) => {
  const { page } = table;
  const { x, y } = await table.at(page.locator('.codes-key'));
  await page.mouse.move(x, y);
  const beats = await beatsOf(page);
  for (const [i, beat] of beats.entries()) {
    await page.mouse.down();
    await page.waitForTimeout(beat === 'long' ? 700 : 40);
    await page.mouse.up();
    await page.waitForFunction((count) => document.querySelectorAll('.codes-tape > .codes-beats > i:not([data-ghost])').length === count, i + 1);
  }
  await completed(table);
});
check('morse: two buttons for a finger, and a wrong one falls off the strip', demo('Morse', '&level=2&round=1&lang=fr'), async (table) => {
  const { page } = table;
  const beats = await beatsOf(page);
  await table.tap(page.locator(`.codes-beat-button[data-beat="${beats[0] === 'long' ? 'short' : 'long'}"]`));
  truthy('nothing falls', await page.locator('.codes-miss').count());
  equal('sent', await sent(page), 0);
  for (const beat of beats) await table.tap(page.locator(`.codes-beat-button[data-beat="${beat}"]`));
  await completed(table);
}, PHONE);
check('morse: the space bar and the keys for a dot and a line', demo('Morse', '&level=2&round=1'), async (table) => {
  const { page } = table;
  const [first, ...rest] = await beatsOf(page);
  await page.locator('.codes-key').focus();
  // A dot is over at once. On a busy computer every step more between down and up could make a line of it.
  await page.keyboard.press(' ', first === 'long' ? { delay: 700 } : {});
  await page.waitForFunction(() => document.querySelectorAll('.codes-tape > .codes-beats > i:not([data-ghost])').length === 1);
  for (const beat of rest) await page.keyboard.press(beat === 'long' ? '-' : '.');
  await completed(table);
});

/* ---------- Roman numerals ---------- */

const NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const goal = async (page) => NUMERALS[Number(await page.locator('.codes-goal > b').textContent())];
const stones = (page) => page.locator('.codes-row > .codes-stone').count();

check('roman: stones are dragged and tapped, and a wrong one says why', demo('Roman', '&round=1'), async (table) => {
  const { page } = table;
  const numeral = await goal(page);
  const wrong = [...'IVX'].find((stone) => stone !== numeral[0]);
  await table.piece(wrong).click();
  truthy('no reason', await page.locator('.codes-reason').count());
  await table.settled();
  await table.mouse(await table.at(table.piece(numeral[0])), await table.at(table.target('row')));
  await table.settled();
  equal('stones', await stones(page), 1);
  for (const stone of numeral.slice(1)) {
    await table.piece(stone).click();
    await table.settled();
  }
  await completed(table);
});
check('roman: with a finger on a phone', demo('Roman', '&round=3&lang=ar'), async (table) => {
  const { page } = table;
  for (const stone of await goal(page)) {
    await table.tap(table.piece(stone));
    await table.settled();
  }
  await completed(table);
}, PHONE);
check('roman: with letters on the keyboard', demo('Roman', '&round=1&reduced=1'), async (table) => {
  const { page } = table;
  await page.keyboard.type((await goal(page)).toLowerCase());
  await completed(table);
});

await runChecks();
