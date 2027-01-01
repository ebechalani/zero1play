// Plays the secret writings in a real browser: node packages/engines/src/codes/codes.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { toRoman } from './roman.ts';
import { tableOf } from './tables.ts';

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

const valueOfLamps = async (page) =>
  String(await page.locator('.codes-lamp-row > .codes-lamp').evaluateAll((lamps) => lamps.reduce((sum, lamp, i) => sum + (lamp.querySelector('[data-on]') ? 2 ** (lamps.length - 1 - i) : 0), 0)));

/* ---------- Braille ---------- */

/** What is written in signs on the card, letter by letter. */
const lettersAsked = async (page, code, lang = 'en') => {
  const signs = await page.locator('.codes-letter-sign').evaluateAll((all) => all.map((sign) => [...sign.querySelectorAll('[data-raised]')].map((dot) => dot.dataset.dot).sort().join('') || [...sign.querySelectorAll('[data-beat]')].map((beat) => (beat.dataset.beat === 'long' ? '-' : '.')).join('')));
  const table = [...tableOf(code, lang)];
  return signs.map((sign) => table.find((entry) => entry[1] === sign)[0]);
};
const tileOf = (page, letter) => page.locator('.codes-letter-tile', { has: page.locator('b', { hasText: new RegExp(`^${letter}$`, 'i') }) });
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
  const letters = await lettersAsked(page, 'braille');
  for (const [i, letter] of letters.entries()) {
    equal('done', await page.locator('.codes-letters > [data-done]').count(), i);
    equal('letters that glow', await page.locator('.codes-letter-tile[data-state="hint"]').count(), i === 0 ? 1 : 0);
    await tileOf(page, letter).click({ force: true });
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

/* ---------- Help, the solution and the menu ---------- */

const press = (page, label) => page.evaluate((label) => document.querySelector(`.z1-harness-bar [aria-label="${label}"]`).click(), label);
const isLogged = (page, text) => page.waitForFunction((text) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith(text)), text);
const counted = (page, selector, count) => page.waitForFunction(([selector, count]) => document.querySelectorAll(selector).length === count, [selector, count]);

check('lamps: a hint shows one lamp, and after a touch the child is alone again', demo('Lamps', '&level=3&round=5&seed=2'), async ({ page }) => {
  const glowing = page.locator('.codes-lamp[data-hinted]');
  const hint = page.locator('.z1-harness-bar button').first();
  // Too much light first: then the hint shows a lamp to put out.
  const goal = Number(await page.locator('.codes-number').textContent());
  const wrong = [128, 64, 32, 16, 8, 4, 2, 1].filter((worth) => !(goal & worth));
  const right = [128, 64, 32, 16, 8, 4, 2, 1].filter((worth) => goal & worth);
  for (const worth of right.slice(0, -1)) await lamp(page, worth).click();
  await lamp(page, wrong[0]).click();
  await hint.click();
  equal('lamps that glow', await glowing.evaluateAll((lamps) => lamps.map((lamp) => Number(lamp.dataset.worth))), [wrong[0]]);
  // It beckons, so it never stands still.
  await lamp(page, wrong[0]).click({ force: true });
  equal('lamps that glow afterwards', await glowing.count(), 0);
  await hint.click();
  equal('the second hint', await glowing.evaluateAll((lamps) => lamps.map((lamp) => Number(lamp.dataset.worth))), right.slice(-1));
});
for (const [name, rest] of [['Lamps', ''], ['Game', '&level=2'], ['Morse', '&level=2'], ['Roman', '&round=1'], ['Roman', '']])
  check(`the first hint shows something new: ${name}${rest}`, demo(name, rest), async ({ page }) => {
    const look = () => page.evaluate(() => [document.querySelectorAll('[data-hinted], [data-state="hint"]').length, document.querySelector('.codes-panel').textContent].join());
    const before = await look();
    const lines = await page.locator('.z1-harness-log li').count();
    await page.locator('.z1-harness-bar button').first().click();
    truthy('nothing changed', (await look()) !== before);
    if (name === 'Game' || name === 'Morse') truthy('nobody says it', (await page.locator('.z1-harness-log li').allTextContents()).slice(lines).some((line) => line.startsWith('say')));
  });
for (const [name, rest, step, all] of [
  ['LongNumbers', '&level=3&round=5', '.codes-row > .codes-stone', null],
  ['Game', '&level=2', '[data-key][data-raised]', null],
  ['Game', '&level=3&round=1', '.codes-letters > [data-done]', '.codes-letters > span'],
  ['LongWords', '&level=3&round=5', '.codes-letters > [data-done]', '.codes-letters > span'],
  ['Morse', '&level=2', '.codes-tape > .codes-beats > i:not([data-ghost])', '.codes-tape > .codes-beats > i'],
  ['Lamps', '&level=3&round=5', '.codes-lamp[aria-pressed="true"]', null],
])
  check(`the solution can be followed and is read out, also at half speed: ${name}${rest}`, demo(name, `${rest}&speed=0.5`), async (table) => {
    const { page } = table;
    const seen = await page.evaluate(async (step) => {
      const counts = [document.querySelectorAll(step).length];
      const lines = () => [...document.querySelectorAll('.z1-harness-log li')].map((line) => line.textContent);
      document.querySelector('.z1-harness-bar [aria-label="Show answer"]').click();
      const since = performance.now();
      const before = lines().length;
      let said = null;
      while (performance.now() - since < 6900 && said === null) {
        await new Promise(requestAnimationFrame);
        const count = document.querySelectorAll(step).length;
        if (count !== counts.at(-1)) counts.push(count);
        if (lines().slice(before).some((line) => line.startsWith('say'))) said = performance.now() - since;
      }
      return { counts, said };
    }, step);
    truthy('nobody reads it out', seen.said !== null);
    truthy(`no time to hear it: after ${Math.round(seen.said)} ms`, seen.said < 5600);
    truthy(`it was there at once: ${seen.counts}`, seen.counts.length > 2);
    if (all) equal('everything is there', seen.counts.at(-1), await page.locator(all).count());
  });
check('the end of a round waits behind the menu', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  for (const dot of await dotsOf(page)) await page.locator(`[data-key="${dot}"]`).click({ force: true });
  await press(page, 'Pause');
  await page.waitForTimeout(200);
  const before = (await table.log()).length;
  await page.waitForTimeout(3000);
  equal('behind the menu', (await table.log()).slice(before), []);
  await press(page, 'Pause');
  await isLogged(page, 'complete');
  truthy('the letter is not said', (await table.log()).slice(before).some((line) => line.startsWith('say "')));
});
check('the lamp of a signal goes out when the menu opens, and the signal comes again', demo('Morse', '&speed=0.25'), async (table) => {
  const { page } = table;
  // Slow, so that a busy computer does not miss the light. The first signal may be over by now.
  await page.locator('.codes-signal').click({ force: true });
  await page.locator('.codes-signal [data-on]').waitFor({ state: 'attached' });
  await press(page, 'Pause');
  await counted(page, '.codes-signal [data-on]', 0);
  equal('beats that are marked', await page.locator('.codes-signal [data-at]').count(), 0);
  const before = (await table.log()).length;
  await page.locator('.codes-signal').click({ force: true });
  await page.waitForTimeout(600);
  equal('behind the menu', (await table.log()).slice(before), []);
  await press(page, 'Pause');
  await page.locator('.codes-signal [data-on]').waitFor({ state: 'attached' });
});
check('a quick child loses no touch between two letters', demo('LongWords', '&lang=fr&level=2'), async (table) => {
  const { page } = table;
  const word = (await page.locator('.codes-letter').allTextContents()).map((letter) => letter.toLowerCase());
  const signs = word.map((letter) => tableOf('morse', 'fr').get(letter));
  for (const beat of signs.join('')) await page.keyboard.press(beat);
  await completed(table);
  equal('mistakes', (await attempts(table)).filter((line) => line.includes('retry')), []);
});
check('braille: a quick child loses no dot between two letters', demo('Game', '&level=3&round=1'), async (table) => {
  const { page } = table;
  const word = (await page.locator('.codes-letter').allTextContents()).map((letter) => tableOf('braille', 'en').get(letter.toLowerCase()));
  truthy('no word to write', word.length > 1);
  // A dot that was the last one is taken for a double tap, so each letter begins with another one.
  const dots = word.reduce((all, sign) => all + [...sign].sort((a, b) => (a === all.at(-1)) - (b === all.at(-1))).join(''), '');
  for (const dot of dots) await page.keyboard.press(dot);
  await completed(table);
  equal('mistakes', (await attempts(table)).filter((line) => line.includes('retry')), []);
});
check('a second finger on the telegraph does not cut a long sign short', demo('Morse', '&level=2&round=1'), async (table) => {
  const { page } = table;
  const key = page.locator('.codes-key');
  const finger = (type, pointerId) => key.evaluate((button, [type, pointerId]) => {
    button.setPointerCapture = () => {};
    button.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId, pointerType: 'touch' }));
  }, [type, pointerId]);
  await finger('pointerdown', 1);
  await key.and(page.locator('[data-down]')).waitFor();
  await finger('pointerdown', 2);
  await finger('pointerup', 2);
  equal('keys that are still held', await page.locator('.codes-key[data-down]').count(), 1);
  await finger('pointerup', 1);
  await counted(page, '.codes-key[data-down]', 0);
});
check('what there is to write is also said', demo('Lamps', '&level=2'), async (table) => {
  await isLogged(table.page, `say "We need ${await table.page.locator('.codes-number').textContent()}.`);
});
check('roman: why a stone does not fit is also said', demo('LongNumbers', '&level=3&round=5'), async (table) => {
  const { page } = table;
  const numeral = toRoman(Number(await page.locator('.codes-goal > b').textContent()));
  await table.piece([...'IVX'].find((stone) => stone !== numeral[0])).click();
  const reason = await page.locator('.codes-reason > span:last-child').textContent();
  await isLogged(page, `say "${reason}"`);
});

check('morse: the same letter twice is sent twice', demo('LongWords', '&seed=1'), async (table) => {
  const { page } = table;
  let word = [];
  // One of the rounds asks for such a word, for example "moon".
  const twice = () => word.findIndex((letter, i) => letter === word[i + 1]);
  for (let round = 0; round < 6 && twice() < 0; round++) {
    if (round > 0) await press(page, 'Next round');
    await page.waitForTimeout(300);
    word = await lettersAsked(page, 'morse');
  }
  truthy('no word has the same letter twice', twice() >= 0);
  const notes = async () => (await table.log()).filter((line) => line.startsWith('note 76')).length;
  for (const letter of word.slice(0, twice() + 1)) {
    await tileOf(page, letter).click();
    await table.settled();
  }
  const signal = tableOf('morse', 'en').get(word[twice() + 1]).length;
  // What is still on its way belongs to the letter before.
  await page.waitForFunction(() => !document.querySelector('.codes-signal [data-at]'));
  const before = await notes();
  await page.waitForTimeout(3000);
  equal('beats of the second one', (await notes()) - before, signal);
});
for (const [name, rest] of [['Game', '&level=3&round=1'], ['Morse', '&level=3&round=1'], ['Game', '&level=3']])
  check(`the table does not cover the solution: ${name}${rest}`, demo(name, rest), async ({ page }) => {
    await page.locator('.codes-table-button').click({ force: true });
    await page.locator('.codes-table').waitFor();
    await press(page, 'Show answer');
    await counted(page, '.codes-table', 0);
  });
check('a digit that glows is right, also after a wrong one', demo('Lamps', '&level=3&seed=2'), async (table) => {
  const { page } = table;
  const typed = async () => (await page.locator('.codes-typed > b').allTextContents()).join('');
  const value = await valueOfLamps(page);
  truthy('the number is too short', value.length > 1);
  await page.keyboard.type(value[0] === '9' ? '8' : '9');
  const hint = page.locator('.z1-harness-bar button').first();
  await hint.click();
  await hint.click();
  await page.locator('[data-glow]').click({ force: true });
  await page.waitForFunction(() => !document.querySelector('[data-glow]'));
  equal('what is written', await typed(), value[0]);
  await page.keyboard.type(value.slice(1));
  await completed(table);
  equal('reports', (await attempts(table)).filter((line) => line.startsWith('attempt')), ['attempt number: correct']);
});

await runChecks();
