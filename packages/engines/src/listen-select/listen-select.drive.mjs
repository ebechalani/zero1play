// Plays the game with a mouse, with fingers and with keys only. A made-up voice stands in for the
// one of the device, so that it is clear who was heard when.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, query = '') => `demo=engines/listen-select/listen-select&name=${name}${query}`;
const right = (id) => `attempt ${id}: correct (${id})`;

/* ---------- The table ---------- */

const picture = ({ page }, id) => page.locator(`[data-piece="${id}"] > button`);
const toy = ({ page }) => page.locator('.ls-button');
const written = ({ page }) => page.locator('.ls-button .z1-fit-text');
const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
const ids = ({ page }) => page.evaluate(() => [...document.querySelectorAll('[data-piece]')].map(({ dataset }) => dataset.piece));

/** What the game reported since the voice was changed, only lines that begin with one of these words. */
const lines = async (table, ...words) => (await table.log()).slice(table.begin).filter((line) => words.some((word) => line.startsWith(word)));
const answers = (table) => lines(table, 'attempt', 'complete', 'ignored');
const until = ({ page, begin }, count, word) =>
  page.waitForFunction(([count, word, begin]) => [...document.querySelectorAll('.z1-harness-log li')].slice(begin).filter((line) => line.textContent.startsWith(word)).length >= count, [count, word, begin]);
/** The picture that is asked for in this round, as soon as it was. */
async function asked(table, round = 1, by = 'sayResource') {
  await until(table, round, by);
  return (await lines(table, by)).at(-1).split(/[ :]/)[1];
}

/** Everything has popped up. */
const ready = (page) =>
  page.waitForFunction(
    () => document.querySelector('.ls-table') && !document.querySelector('.ls-answer') && document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity || a.playState === 'finished'),
  );
/** So many words were heard to the end, not more, and the toy has come to rest. */
async function heard({ page }, count) {
  await page.waitForFunction((count) => spoken.length >= count && spoken.at(-1).isOver && !document.querySelector('.ls-toy[data-heard]'), count);
  equal('words that were heard', await page.evaluate(() => spoken.filter((word) => word.isOver).length), count);
}

/** Begins again on a device that needs `ms` for every word, and keeps a list of them. Without `ms` it has no voice at all. */
async function begin(table, ms) {
  // Browsers allow sound after the first touch or key.
  await table.page.keyboard.press('Shift');
  table.begin = await table.page.evaluate((ms) => {
    speechSynthesis.cancel();
    globalThis.spoken = [];
    globalThis.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    let timers = [];
    Object.assign(SpeechSynthesis.prototype, {
      getVoices: () => (ms ? ['en-GB', 'fr-FR', 'ar-SA'].map((lang) => ({ name: lang, lang, voiceURI: lang, localService: true, default: true })) : []),
      speak(words) {
        const word = { text: words.text, isOver: false };
        const start = () => {
          spoken.push(word);
          words.onstart();
        };
        const end = () => {
          word.isOver = true;
          words.onend();
        };
        timers = [setTimeout(start, 5), setTimeout(end, ms)];
      },
      cancel: () => timers.forEach(clearTimeout),
      resume() {},
    });
    const { length } = document.querySelectorAll('.z1-harness-log li');
    // The last game may still have something to say.
    setTimeout(() => (spoken.length = 0), 200);
    // All in one go, so that nothing is reported in between.
    document.querySelector('.z1-harness-bar :is([aria-label="Start again"], [aria-label="البدء من جديد"])').click();
    return length;
  }, ms);
  await ready(table.page);
}

/* ---------- The checks ---------- */

// Loading a page takes longer than playing, so every page is used for as much as possible.

check('names: one round after the other, also on a device without a voice', demo('Names', '&speed=2'), async (table) => {
  await begin(table, 60);
  const reports = [];
  for (const round of [1, 2]) {
    // Every word is said twice: as a question and as the answer.
    const id = await asked(table, round * 2 - 1);
    const { x, y } = await table.at(picture(table, id));
    // An impatient double tap.
    await table.page.mouse.click(x, y, { clickCount: 2 });
    await until(table, round, 'complete');
    equal('last reports', (await lines(table, 'sayResource', 'complete')).slice(-2), [`sayResource ${id}`, 'complete']);
    reports.push(right(id), 'complete');
    await ready(table.page);
  }
  equal('reports', await answers(table), reports);
  equal('rings of the focus, with a mouse', await table.page.locator('.ls-stage :focus-visible').count(), 0);

  await begin(table, 0);
  const name = await written(table).textContent();
  equal('name of the toy', await toy(table).getAttribute('aria-label'), `Listen again: ${name}`);
  await picture(table, name.toLowerCase()).click();
  await until(table, 1, 'complete');
  equal('reports', await answers(table), [right(name.toLowerCase()), 'complete']);
});

check('nothing to hear: the word is there at once, and help writes the names below the pictures', demo('Names', '&level=2'), async (table) => {
  await begin(table, 0);
  equal('words on the toy', await written(table).count(), 1);
  const names = table.page.locator('.ls-name');
  equal('names below the pictures', await names.count(), 0);
  const places = () => table.page.evaluate(() => [...document.querySelectorAll('[data-piece]')].map((piece) => Math.round(piece.getBoundingClientRect().top)));
  const before = await places();
  await tool(table, 'Hint').click();
  await names.first().waitFor();
  // Whoever cannot read yet looks for the same word.
  truthy('The word on the toy is below no picture.', (await names.allTextContents()).includes(await written(table).textContent()));
  equal('places of the pictures', await places(), before);
});

check('the toy answers every touch, but not in a pause', demo('Names'), async (table) => {
  await begin(table, 600);
  await heard(table, 1);
  equal('words on the toy', await written(table).count(), 0);
  // Five quick touches are heard as one word.
  await toy(table).evaluate((button) => Array.from({ length: 5 }, () => button.click()));
  await heard(table, 2);

  await begin(table, 60);
  const id = await asked(table);
  const pause = tool(table, 'Pause');
  await pause.click();
  await picture(table, id).click({ force: true });
  await toy(table).click({ force: true });
  await pause.click();
  await heard(table, 2);
  // In the middle of the ending, which has to wait: the picture is still on its way into the toy. The page itself opens the
  // menu, because on a busy computer a click from here could come after the word.
  const button = await pause.elementHandle();
  await picture(table, id).evaluate((answer, button) => {
    answer.click();
    setTimeout(() => button.click(), 50);
  }, button);
  await table.page.waitForTimeout(1500);
  equal('words behind the menu', await table.page.evaluate(() => spoken.length), 2);
  await pause.click();
  await heard(table, 3);
  await until(table, 1, 'complete');
  equal('reports', await answers(table), [right(id), 'complete']);
});

check('behind a menu the answer waits, and what the menu has cut off is said again', demo('Names'), async (table) => {
  await begin(table, 400);
  const id = await asked(table);
  await heard(table, 1);
  const pause = tool(table, 'Pause');
  // The menu opens while the name of the answer is being said. The page does it itself: from here it can be too late.
  await pause.evaluate((button) => {
    const timer = setInterval(() => {
      if (spoken.length < 2 || spoken.at(-1).isOver) return;
      clearInterval(timer);
      button.click();
      document.body.dataset.held = 'yes';
    }, 10);
  });
  for (let i = 0; i < 3; i++) await tool(table, i < 2 ? 'Hint' : 'Show answer').click();
  await table.page.waitForSelector('body[data-held]');
  await table.page.waitForFunction(() => !document.querySelector('.ls-toy[data-heard]'));
  await table.page.waitForTimeout(1500);
  const before = (await lines(table, 'sayResource')).length;
  await pause.click();
  await until(table, before + 1, 'sayResource');
  equal('last word', (await lines(table, 'sayResource')).at(-1), `sayResource ${id}`);
});

check('a miss: the picture shakes its head, and the word comes once more', demo('Names', '&level=2'), async (table) => {
  await begin(table, 60);
  const id = await asked(table);
  const wrong = (await ids(table)).filter((other) => other !== id);
  await Promise.all([table.page.waitForSelector(`[data-piece="${wrong[0]}"] > [data-state="retry"]`), picture(table, wrong[0]).click()]);
  await heard(table, 2);
  // Two quick misses, and the word is said once for both.
  await table.page.evaluate((ids) => ids.forEach((id) => document.querySelector(`[data-piece="${id}"] > button`).click()), wrong.slice(0, 2));
  await heard(table, 3);
  // Whoever touches the toy after a miss hears the word at once, and not a second time.
  await table.page.evaluate((id) => [`[data-piece="${id}"] > button`, '.ls-button'].forEach((button) => document.querySelector(button).click()), wrong[0]);
  await until(table, 4, 'sayResource');
  await table.page.waitForFunction(() => document.querySelectorAll('[data-state="retry"]').length === 0);
  await heard(table, 4);
  await picture(table, id).click();
  await until(table, 1, 'complete');
  equal('reports', await answers(table), [...Array(4).fill(`attempt ${id}: retry (${id})`), right(id), 'complete']);
});

check('only with keys, and with all the help there is', demo('Names', '&level=3&speed=2'), async (table) => {
  await begin(table, 60);
  const id = await asked(table);
  const { keyboard } = table.page;
  const focused = () => table.page.evaluate(() => document.activeElement.parentElement?.dataset.piece ?? (document.activeElement.matches('.ls-button') ? 'toy' : 'nothing'));
  await toy(table).focus();
  await keyboard.press('Enter');
  await until(table, 2, 'sayResource');
  // One arrow after the other, always to somewhere new. Every picture can be reached.
  const seen = new Set(['toy']);
  for (const key of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowUp']) {
    await keyboard.press(key);
    seen.add(await focused());
  }
  equal('places', seen.size, 7);
  await toy(table).focus();
  for (let i = 0; i < 6 && (await focused()) !== id; i++) await keyboard.press('Tab');
  await keyboard.press('Space');
  await until(table, 1, 'complete');
  equal('reports', await answers(table), [right(id), 'complete']);
  await ready(table.page);
  equal('focus in the next round', await focused(), 'toy');

  await begin(table, 60);
  await asked(table);
  await tool(table, 'Hint').click();
  await table.page.waitForSelector('[data-quiet]');
  const resting = await table.page.evaluate(() => [...document.querySelectorAll('[data-quiet]')].map(({ dataset }) => dataset.piece));
  equal('quiet pictures', resting.length, 3);
  truthy('The answer has become quiet.', !resting.includes(id));
  // The friend says "Look, here is a little tip!"
  const glowing = await table.page.evaluate(() => [...document.querySelectorAll('[data-piece] > [data-state="hint"]')].map(({ parentElement }) => parentElement.dataset.piece));
  equal('glowing pictures', glowing.length, 3);
  truthy('The answer does not glow.', glowing.includes(id));
  await until(table, 2, 'sayResource');
  await tool(table, 'Hint').click();
  equal('look', await picture(table, id).getAttribute('data-state'), 'hint');
  await until(table, 3, 'sayResource');
  await tool(table, 'Show answer').click();
  await until(table, 4, 'sayResource');
  const name = await table.page.locator('.ls-answer .z1-fit-text').textContent();
  equal('name', name.toLowerCase(), id);
  equal('for screen readers', (await lines(table, 'announce')).at(-1), `announce "The answer: ${name}"`);
  // It is too late now.
  await picture(table, id).click({ force: true });
  await table.page.locator('.z1-harness-next').click();
  await until(table, 5, 'sayResource');
  equal('reports', await answers(table), []);
});

check('sounds: the sound asks, and the name is the answer', demo('Sounds', '&level=2'), async (table) => {
  await begin(table, 60);
  const id = await asked(table, 1, 'playSound');
  await table.page.waitForSelector('.ls-toy[data-heard]');
  equal('names', await lines(table, 'sayResource'), []);
  await picture(table, id).click();
  await until(table, 1, 'complete');
  equal('names', await lines(table, 'sayResource'), [`sayResource ${id}`]);
});

check('a lost sound: the name asks', demo('LostSounds'), async (table) => {
  await begin(table, 60);
  await picture(table, await asked(table)).click();
  await until(table, 1, 'complete');
  // The file was tried, nobody heard anything, and so the name was said.
  truthy('the lost file was not even tried', (await lines(table, 'playSound')).length > 0);
  truthy('the name was never said', (await lines(table, 'sayResource')).length > 0);
});

check('with fingers, in Arabic', demo('Names', '&lang=ar&level=2&tap=1'), async (table) => {
  await begin(table, 60);
  const id = await asked(table);
  await table.tap(toy(table));
  await until(table, 2, 'sayResource');
  // Another finger lies on the table, so this is no click for the browser.
  const middle = await table.at(toy(table));
  await table.touch('touchStart', { ...middle, id: 0 }, { x: 12, y: middle.y, id: 1 });
  await table.touch('touchEnd');
  await until(table, 3, 'sayResource');
  await table.tap(picture(table, id));
  await until(table, 1, 'complete');
  equal('reports', await answers(table), [right(id), 'complete']);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('another size in the middle of a round', demo('Others', '&level=3&words=1'), async (table) => {
  const { page } = table;
  await begin(table, 60);
  const id = await asked(table);
  for (const [width, height] of [[360, 560], [844, 390], [1920, 1080], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => {
      const stage = document.querySelector('.ls-stage').getBoundingClientRect();
      const boxes = [...document.querySelectorAll('.ls-button, .ls-foot, .ls-picture, .ls-name > *')].map((piece) => piece.getBoundingClientRect());
      return boxes.length > 10 && boxes.every((box) => box.left >= stage.left && box.right <= stage.right && box.top >= stage.top && box.bottom <= stage.bottom);
    });
  }
  await picture(table, id).click();
  await page.setViewportSize({ width: 1024, height: 768 });
  await until(table, 1, 'complete');
  equal('reports', await answers(table), [right(id), 'complete']);
});

await runChecks();
