// Plays the five games in a real browser: with a real keyboard, and with fingers on the one on the screen.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, query = '') => `demo=engines/typing/typing&name=${name}${query}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const reports = async (table) => (await table.log()).filter((line) => /^(attempt|solved|complete|ignored)/.test(line));
const until = ({ page }, count, word) =>
  page.waitForFunction(([count, word]) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith(word)).length >= count, [count, word]);
/** Everything on the screen that comes down, the lowest first: its index and its letter or its dots. */
const things = ({ page }) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.ty-falling')]
      .filter((thing) => !thing.querySelector('[data-gone]'))
      .map((thing) => ({ index: Number(thing.dataset.index), letter: thing.querySelector('.ty-coin b')?.textContent, dots: thing.querySelectorAll('.ty-die > i').length }))
      .sort((a, b) => a.index - b.index),
  );
const aThing = ({ page }, index) => page.waitForFunction((index) => [...document.querySelectorAll('.ty-falling')].some((thing) => Number(thing.dataset.index) >= index && !thing.querySelector('[data-gone]')), index);
const key = ({ page }, id) => page.locator(`.z1-key[data-key="${id}"]`);

/** Plays all letters of a round. `press` gets a letter. */
async function playLetters(table, count, press) {
  for (let i = 0; i < count; i++) {
    await aThing(table, 0);
    const [first] = await things(table);
    await press(first.letter.replace('\u0640', ''), i);
    await until(table, 1, `attempt letter-${first.index}: correct`);
    await table.page.waitForFunction((index) => ![...document.querySelectorAll('.ty-falling')].some((thing) => Number(thing.dataset.index) === index && !thing.querySelector('[data-gone]')), first.index);
  }
}

check('letters: one after the other with a real keyboard, and only one slip is counted', demo('Letters'), async (table) => {
  const { page } = table;
  await aThing(table, 0);
  const [{ letter }] = await things(table);
  equal('glowing key', await page.locator('.z1-key[data-glow]').getAttribute('data-key'), letter.toLowerCase());
  const wrong = letter === 'X' ? 'y' : 'x';
  for (let i = 0; i < 3; i++) await page.keyboard.press(wrong);
  await playLetters(table, 5, (sign) => page.keyboard.press(sign.toLowerCase()));
  await until(table, 1, 'complete');
  const all = await reports(table);
  equal('slips', all.filter((line) => line.includes('retry')).length, 1);
  equal('right ones', all.filter((line) => line.includes('correct')).length, 5);
  equal('last reports', all.slice(-2), ['solved', 'complete']);
});

check('letters wait on the grass and nobody loses', demo('Letters', '&level=3&speed=6'), async (table) => {
  const { page } = table;
  await page.waitForFunction(() => document.querySelectorAll('.ty-arriving[data-down]').length >= 6);
  equal('reports so far', await reports(table), []);
  await playLetters(table, 9, (sign) => page.keyboard.press(sign.toLowerCase()));
  await until(table, 1, 'complete');
});

check('letters with fingers, in Arabic', demo('Letters', '&lang=ar&level=2'), async (table) => {
  await playLetters(table, 7, (sign) => table.tap(key(table, sign)));
  await until(table, 1, 'complete');
}, PHONE);

check('letters find a new place when the phone is turned, and stand still while the game is paused', demo('Letters', '&level=3&speed=2'), async (table) => {
  const { page } = table;
  await aThing(table, 1);
  await page.setViewportSize({ width: 844, height: 390 });
  const outside = () => page.evaluate(() => {
    const field = document.querySelector('.ty-meadow').getBoundingClientRect();
    return [...document.querySelectorAll('.ty-thing')]
      .map((thing) => thing.getBoundingClientRect())
      .map(({ left, right }) => Math.round(Math.max(field.left - left, right - field.right)))
      .filter((pixels) => pixels > 4);
  });
  let pixels = [1];
  for (let i = 0; i < 15 && pixels.length > 0; i++) {
    await page.waitForTimeout(200);
    pixels = await outside();
  }
  equal('pixels outside of the sky', pixels, []);
  await page.locator('.z1-harness-bar').getByRole('button', { name: 'Pause' }).first().click();
  const places = () => page.evaluate(() => [...document.querySelectorAll('.ty-falling')].map((thing) => thing.style.transform).join());
  await page.waitForTimeout(150);
  const before = await places();
  await page.waitForTimeout(500);
  equal('places in the pause', await places(), before);
  await page.locator('.z1-harness-bar').getByRole('button', { name: 'Pause' }).first().click();
  await playLetters(table, 9, (sign) => page.keyboard.press(sign.toLowerCase()));
  await until(table, 1, 'complete');
}, PHONE);

check('the keyboard on the screen can be used with Tab, the arrows and Enter', demo('Words', '&level=1'), async (table) => {
  const { page } = table;
  const word = (await page.locator('.ty-slot').allTextContents()).join('');
  const focused = () => page.evaluate(() => document.activeElement?.dataset?.key);
  for (let i = 0; i < 12 && !(await focused()); i++) await page.keyboard.press('Tab');
  // The key that glows is the first stop.
  equal('first stop', await focused(), word[0]);
  await page.keyboard.press('Enter');
  equal('letters that stand', await page.locator('.ty-slot[data-there]').count(), 1);
  await page.keyboard.press('ArrowRight');
  truthy('the arrow did not walk to another key', (await focused()) !== word[0]);
});

check('letters in calm mode stand in a row', demo('Letters', '&level=2'), async (table) => {
  const { page } = table;
  await page.evaluate(() => (document.documentElement.dataset.motion = 'reduced'));
  await page.locator('.z1-harness-bar').getByRole('button', { name: 'Start again', exact: true }).click();
  await page.waitForFunction(() => document.querySelectorAll('.ty-arriving[data-down]').length === 3);
  const boxes = () => page.evaluate(() => [...document.querySelectorAll('.ty-falling')].map((thing) => thing.style.transform));
  // The keyboard comes a moment after the game and takes its share of the room.
  await page.waitForTimeout(700);
  const before = await boxes();
  await page.waitForTimeout(600);
  equal('places', await boxes(), before);
  await playLetters(table, 7, (sign) => page.keyboard.press(sign.toLowerCase()));
  await until(table, 1, 'complete');
});

check('dice: numbers with one and with two digits', demo('Dice', '&level=3&seed=3'), async (table) => {
  const { page } = table;
  for (let i = 0; i < 9; i++) {
    await aThing(table, 0);
    const [{ dots }] = await things(table);
    await page.keyboard.type(String(dots));
    await until(table, i + 1, 'attempt');
  }
  await until(table, 1, 'complete');
  equal('slips', (await reports(table)).filter((line) => line.includes('retry')), []);
});

check('dice: a hint counts the dots, then the key glows', demo('Dice', '&level=2'), async (table) => {
  const { page } = table;
  await aThing(table, 0);
  const [{ dots }] = await things(table);
  await page.getByRole('button', { name: 'Hint' }).first().click();
  await page.waitForFunction((dots) => document.querySelectorAll('.ty-die > i[data-counted]').length === dots, dots);
  equal('glowing key', await page.locator('.z1-key[data-glow]').getAttribute('data-key'), String(dots));
  await table.tap(key(table, dots));
  await until(table, 1, `attempt dice-0: correct`);
}, PHONE);

const wordOf = async ({ page }) => (await page.locator('.ty-model .z1-caption').textContent()).trim();

check('words: accents are welcome but not needed, and one slip is forgiven', demo('Words', '&level=2&lang=fr'), async (table) => {
  const { page } = table;
  const word = await wordOf(table);
  await page.keyboard.press(word[0] === 'w' ? 'k' : 'w');
  await page.keyboard.type(word.normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/g, 'oe').replace(/[^a-z]/g, ''));
  await until(table, 1, 'complete');
  truthy('the word was right first time', (await reports(table))[0].startsWith('attempt word: correct'));
  equal('number of reports', (await reports(table)).length, 3);
});

check('words with fingers, in Arabic', demo('Words', '&level=2&lang=ar'), async (table) => {
  const word = await wordOf(table);
  equal('boxes', await table.page.locator('.ty-slot').count(), [...word].length);
  for (const sign of word) await table.tap(key(table, sign));
  await until(table, 1, 'complete');
}, PHONE);

check('words: the word hides, and a hint shows it again', demo('Words', '&level=3'), async (table) => {
  const { page } = table;
  const isShown = (shown) => page.waitForFunction((shown) => (document.querySelector('.ty-model[data-shown]') !== null) === shown, shown);
  await isShown(false);
  await page.getByRole('button', { name: 'Hint' }).first().click();
  await isShown(true);
  await isShown(false);
  await page.getByRole('button', { name: 'Hint' }).first().click();
  await page.locator('.z1-key[data-glow]').waitFor();
});

check('free play: every key does something, and the button ends it', demo('Free'), async (table) => {
  const { page } = table;
  equal('done before anything was pressed', await page.locator('.ty-done').count(), 0);
  // The big key that beckons is a key as well.
  await page.locator('.ty-huge[data-inviting]').click();
  equal('sign', await page.locator('.ty-sign').textContent(), 'B');
  await page.keyboard.press('c');
  await page.locator('.ty-huge .z1-picture, .ty-things img').first().waitFor();
  equal('sign', (await page.locator('.ty-sign').textContent()), 'C');
  await page.keyboard.press('4');
  equal('things', await page.locator('.ty-things > span').count(), 4);
  for (const other of ['Space', 'Enter', '?', 'Backspace']) await page.keyboard.press(other);
  equal('shelf', await page.locator('.ty-shelf > b').count(), 7);
  await page.locator('.ty-done').click();
  await until(table, 1, 'complete');
  equal('reports', await reports(table), ['attempt made: correct', 'complete']);
});

check('a white page: writing, deleting, a new line, and nothing is told to anybody', demo('Write'), async (table) => {
  const { page } = table;
  const page1 = () => page.locator('.ty-paper').evaluate((paper) => paper.textContent);
  await page.keyboard.type('Hi Maya!!');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Enter');
  // A button that was clicked must not catch the next space.
  await page.getByRole('button', { name: 'Bigger letters' }).click();
  await page.keyboard.type('I am 7');
  equal('text', await page1(), 'Hi Maya!\nI am 7');
  await key(table, 'case').click();
  await key(table, 'b').click();
  equal('text', await page1(), 'Hi Maya!\nI am 7B');
  await page.getByRole('button', { name: 'Another colour' }).click();
  equal('ink', await page.locator('.ty-write').evaluate((page) => page.style.getPropertyValue('--ink')), '#d92f4b');
  // A very long text gets smaller instead of leaving the paper.
  const size = () => page.locator('.ty-paper').evaluate((paper) => parseFloat(paper.style.fontSize));
  const before = await size();
  await page.keyboard.type('the quick brown fox jumps over the lazy dog '.repeat(5));
  truthy('the letters did not get smaller', (await size()) < before);
  await page.getByRole('button', { name: 'Read my page aloud' }).click();
  await page.getByRole('button', { name: 'I’m done' }).click();
  await until(table, 1, 'complete');
  truthy('the text is in a report', !(await table.log()).some((line) => /maya/i.test(line)));
});

const inBar = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name }).first().click();
const slotsThere = ({ page }) => page.locator('.ty-slot[data-there]').count();

check('a key that is pressed twice by accident is no mistake for the next letter', demo('Letters', '&seed=2'), async (table) => {
  const { page } = table;
  await aThing(table, 0);
  const [{ letter }] = await things(table);
  await page.evaluate((key) => {
    const press = () => dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    const look = new MutationObserver(() => {
      const next = [...document.querySelectorAll('.ty-falling')].find((thing) => Number(thing.dataset.index) === 1);
      if (!next) return;
      look.disconnect();
      // The next letter has just come, and the finger comes down once more.
      press();
      setTimeout(() => (document.body.dataset.twice = 'yes'), 300);
    });
    look.observe(document.body, { childList: true, subtree: true });
    press();
  }, letter.toLowerCase());
  await page.locator('body[data-twice]').waitFor();
  equal('reports', await reports(table), ['attempt letter-0: correct']);
});

check('words: a hint is about one letter, the second one shows its key, and the next letter is a game again', demo('Words', '&level=2&seed=4'), async (table) => {
  const { page } = table;
  const word = await wordOf(table);
  const glowing = () => page.locator('.z1-key[data-glow]').evaluateAll((keys) => keys.map((key) => key.dataset.key).join());
  await inBar(table, 'Hint');
  await page.waitForFunction((first) => document.querySelector('.ty-slot[data-next]')?.textContent === first, word[0]);
  await until(table, 1, `say "${word[0].toUpperCase()}"`);
  equal('glowing key after one hint', await glowing(), '');
  await inBar(table, 'Hint');
  await page.locator('.z1-key[data-glow]').waitFor();
  equal('glowing key after two hints', await glowing(), word[0]);
  await page.keyboard.press(word[0]);
  await page.waitForFunction(() => document.querySelectorAll('.ty-slot[data-there]').length === 1);
  equal('glowing key for the next letter', await glowing(), '');
});

check('words: a hint that a menu cuts off names its letter afterwards', demo('Words', '&level=2&seed=4'), async (table) => {
  const { page } = table;
  const word = await wordOf(table);
  const named = async () => (await table.log()).filter((line) => line.includes(`say "${word[0].toUpperCase()}"`)).length;
  // Both in one go: otherwise a quick voice has said everything before the menu opens.
  await page.evaluate(() => {
    const press = (name) => [...document.querySelectorAll('.z1-harness-bar button')].find((button) => [button.ariaLabel, button.title, button.textContent].includes(name)).click();
    press('Hint');
    setTimeout(() => press('Pause'), 0);
  });
  await page.waitForTimeout(700);
  equal('the letter is named behind the menu', await named(), 0);
  await inBar(table, 'Pause');
  await until(table, 1, `say "${word[0].toUpperCase()}"`);
});

check('words: the solution writes letter by letter, and stands still behind a menu', demo('Words', '&level=3&seed=2'), async (table) => {
  const { page } = table;
  const count = await page.locator('.ty-slot').count();
  // The page itself opens the menu with the first letter. From here it would be too late on a slow computer.
  await page.evaluate(() => {
    const look = new MutationObserver(() => {
      if (!document.querySelector('.ty-slot[data-there]')) return;
      look.disconnect();
      [...document.querySelectorAll('.z1-harness-bar button')].find((button) => [button.ariaLabel, button.title, button.textContent].includes('Pause')).click();
      document.body.dataset.held = 'yes';
    });
    look.observe(document.body, { childList: true, subtree: true, attributes: true });
  });
  await inBar(table, 'Show answer');
  await page.locator('body[data-held]').waitFor();
  await page.waitForTimeout(150);
  const before = await slotsThere(table);
  truthy('all letters came at once', before < count);
  await page.waitForTimeout(1600);
  equal('letters behind the menu', await slotsThere(table), before);
  await inBar(table, 'Pause');
  await page.waitForFunction((count) => document.querySelectorAll('.ty-slot[data-there]').length === count, count);
  await page.locator('.ty-model[data-shown]').waitFor();
});

check('dice: counting ends with the number, said aloud', demo('Dice', '&level=2'), async (table) => {
  await aThing(table, 0);
  const [{ dots }] = await things(table);
  await inBar(table, 'Hint');
  await until(table, 1, `say "${dots}"`);
});

check('calm mode on a small phone: no dice lie under others, and the hint is about dice that can be seen', demo('Dice', '&level=3&seed=2&reduced=1&hint=1'), async (table) => {
  const { page } = table;
  await page.locator('.ty-arriving[data-marked]').waitFor();
  const places = () => page.locator('.ty-falling').evaluateAll((all) => all.map((thing) => Math.round(thing.getBoundingClientRect().left)));
  // The keyboard comes a moment after the game and takes its share of the room.
  await page.waitForFunction(() => document.querySelectorAll('.ty-falling').length === 2);
  const lefts = await places();
  equal('places', new Set(lefts).size, lefts.length);
  const marked = await page.locator('.ty-falling:has([data-marked]) .ty-die > i').count();
  equal('glowing key', await page.locator('.z1-key[data-glow]').getAttribute('data-key'), String(marked)[0]);
}, { hasTouch: true, viewport: { width: 360, height: 640 } });

check('a page that is read aloud is silent behind a menu', demo('Write'), async (table) => {
  const { page } = table;
  // A voice that never comes to an end, so that only the menu can stop it.
  await page.evaluate(() => {
    const calls = (window.calls = []);
    const voice = { name: 'Test', lang: 'en-US', localService: true, default: true, voiceURI: 'test' };
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.assign(speechSynthesis, {
      getVoices: () => [voice],
      speak: (words) => (calls.push(words.text), setTimeout(() => words.onstart?.(), 10)),
      cancel: () => calls.push('silence'),
      resume: () => {},
    });
    speechSynthesis.dispatchEvent(new Event('voiceschanged'));
  });
  // A long page: its own end is far away.
  await page.keyboard.type('hello '.repeat(40));
  await page.getByRole('button', { name: 'Read my page aloud' }).click();
  await page.waitForFunction(() => window.calls.at(-1)?.includes('hello'));
  await inBar(table, 'Pause');
  await page.waitForFunction(() => window.calls.at(-1) === 'silence', undefined, { timeout: 6000 });
});

check('words: a computer that gets stuck in the middle of the solution says the word all the same', demo('Words', '&level=3'), async (table) => {
  const { page } = table;
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 5000);
  await inBar(table, 'Show answer');
  await page.waitForTimeout(300);
  const before = (await table.log()).filter((line) => line.startsWith('sayResource')).length;
  // The look up and the first letter, and then everything at once.
  for (const time of [800, 6000, 100]) {
    await page.clock.fastForward(time);
    await page.waitForTimeout(300);
  }
  equal('the word is said', (await table.log()).filter((line) => line.startsWith('sayResource')).length, before + 1);
});

check('press any key: few large keys for the youngest, all letters and digits at the last level', demo('Free', '&level=1'), async (table) => {
  const { page } = table;
  const keys = () => page.locator('.z1-key').count();
  await key(table, 'b').waitFor();
  equal('keys for the youngest', await keys(), 10);
  await inBar(table, 'Level 3');
  await page.waitForFunction(() => document.querySelectorAll('.z1-key').length === 36);
}, PHONE);

check('the youngest have large keys on a phone, and the letter they look for is among them', demo('Letters', '&level=1'), async (table) => {
  const { page } = table;
  await aThing(table, 0);
  const narrow = await page.locator('.z1-key').evaluateAll((keys) => Math.min(...keys.map((key) => Math.min(key.getBoundingClientRect().width, key.getBoundingClientRect().height))));
  truthy(`a key has only ${narrow} pixels`, narrow >= 48);
  await playLetters(table, 5, (sign) => table.tap(key(table, sign.toLowerCase())));
  await until(table, 1, 'complete');
}, PHONE);

for (const name of ['Letters', 'Dice', 'Words', 'Free', 'Write']) {
  check(`${name}: everything fits, on every screen`, demo(name, '&level=3'), async ({ page }) => {
    const problems = [];
    /** What lies outside of the stage or under the keys. */
    const misfits = () =>
      page.evaluate(() => {
        const stage = document.querySelector('.z1-pad-stage').getBoundingClientRect();
        const pad = document.querySelector('.z1-pad').getBoundingClientRect();
        const names = '.z1-pad, .z1-key, .ty-picture, .ty-model, .ty-slot, .ty-tools button, .ty-sheet, .ty-shelf, .ty-done, .ty-sign, .ty-things > span';
        const out = [...document.querySelectorAll(names)].filter((element) => {
          const box = element.getBoundingClientRect();
          const isOutside = box.left < stage.left - 2 || box.right > stage.right + 2 || box.top < stage.top - 2 || box.bottom > stage.bottom + 2;
          const isCovered = !element.closest('.z1-pad') && box.left < pad.right - 1 && box.right > pad.left + 1 && box.top < pad.bottom - 1 && box.bottom > pad.top + 1;
          return isOutside || isCovered;
        });
        return [...new Set(out.map((element) => element.className || element.tagName))].join(', ');
      });
    for (const lang of ['English', 'Français', 'العربية']) {
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.locator('.z1-harness-bar').getByRole('button', { name: lang }).click();
      if (name === 'Free' || name === 'Write') await page.keyboard.press('8');
      for (const [width, height] of [[360, 640], [390, 844], [844, 390], [1024, 768], [1366, 768], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        // Everything may need a moment to find its new place.
        let out = 'not looked yet';
        // Long, because the computer may be busy with other things.
        for (let i = 0; i < 40 && out; i++) {
          await page.waitForTimeout(120);
          out = await misfits();
        }
        if (out) problems.push(`${lang} ${width}x${height}: ${out}`);
      }
    }
    equal('things that do not fit', problems, []);
  });
}

await runChecks();
