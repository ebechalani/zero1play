// Plays the three games: names places, puts things there with a mouse, a finger, taps and keys, and tells hands apart.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, query) => `demo=engines/where/where&name=${name}${query}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const linesOf = async (table, word) => (await table.log()).filter((line) => line.startsWith(word));
const reports = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const until = (page, count, word) =>
  page.waitForFunction(([count, word]) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith(word)).length >= count, [count, word]);
const spots = ({ page }) => page.locator('[data-target]').evaluateAll((all) => all.map(({ dataset }) => dataset.target));
const free = ({ page }) => page.locator('[data-target]').evaluateAll((all) => all.filter((one) => !one.querySelector('[data-piece]')).map(({ dataset }) => dataset.target));
/** The wish on the capsule, without the thing it is about. */
const wish = ({ page }) => page.locator('.wh-ask-text').first().innerText();
const plain = (text) => text.replaceAll('’', "'").replace(/[.!?]/g, '').trim().toLowerCase();

/** Tries every place until the thing stays. Whatever is wrong says so, and never in the words of the wish. */
async function putAll(table, put) {
  let [things, mistakes] = [0, 0];
  for (const total = Math.max(1, await table.page.locator('.wh-waiting > span').count()); things < total; ) {
    await table.piece(`thing-${things}`).waitFor();
    const id = `thing-${things}`;
    const words = plain(await wish(table));
    for (const place of await free(table)) {
      await table.settled();
      await put(table, id, place);
      await until(table.page, things + mistakes + 1, 'attempt');
      const last = (await linesOf(table, 'attempt')).at(-1);
      if (!/retry/.test(last)) break;
      mistakes++;
      await until(table.page, mistakes, 'say "That is');
      const said = plain((await linesOf(table, 'say "That is')).at(-1).slice(13).replaceAll('"', ''));
      truthy(`"${said}" is not where "${words}" is`, !words.endsWith(` ${said}`));
      await table.settled();
      equal('the thing that did not fit', await table.whereIs(id), null);
    }
    things++;
    // The report comes a moment before the picture changes, and after the last thing the next round begins soon.
    if (things < total) await table.page.waitForFunction((id) => document.querySelector(`[data-target] [data-piece="${id}"]`), id);
  }
  await until(table.page, 1, 'complete');
  return { things, mistakes };
}

/* ---------- Where is it? ---------- */

check('name: a mistake, then the right words', demo('Game', '&level=2&round=3&speed=0.3'), async (table) => {
  const { page } = table;
  await until(page, 1, 'say "Where');
  const answers = page.locator('.wh-answer');
  equal('answers', await answers.count(), 4);
  for (let i = 0; i < 4; i++) {
    await answers.nth(i).click();
    await until(page, i + 1, 'attempt');
    if (!/retry/.test((await linesOf(table, 'attempt')).at(-1))) break;
    await until(page, i + 1, 'say "That is');
    equal('what the wrong words would mean', await page.locator('.wh-ghost').count(), 1);
  }
  await until(page, 1, 'complete');
  equal('one is right, and it is over once', (await reports(table)).filter((line) => !/retry/.test(line)).length, 2);
});

check('name: keys only, and everything can be touched', demo('Game', '&level=1&round=1&speed=3'), async (table) => {
  const { page } = table;
  await page.locator('.wh-ask').click();
  await until(page, 1, 'say "Where');
  await page.locator('.wh-thing').click();
  await until(page, 1, 'playSound');
  await page.locator('.wh-answer').first().focus();
  const count = await page.locator('.wh-answer').count();
  for (let i = 0; i < count && (await linesOf(table, 'complete')).length === 0; i++) {
    await page.keyboard.press('Enter');
    await until(page, i + 1, 'attempt');
    if (!/retry/.test((await linesOf(table, 'attempt')).at(-1))) break;
    await page.keyboard.press('ArrowDown');
  }
  await until(page, 1, 'complete');
});

check('name: every size shows everything', demo('Game', '&level=2&round=4&lang=fr'), async ({ page }) => {
  for (const [width, height] of [[360, 640], [844, 390], [1920, 1080], [390, 844], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => {
      const stage = document.querySelector('.wh-stage').getBoundingClientRect();
      const boxes = [...document.querySelectorAll('.wh-answer, .wh-ask, .wh-frame, .wh-thing')].map((one) => one.getBoundingClientRect());
      return boxes.length === 7 && boxes.every((box) => box.left >= stage.left - 1 && box.right <= stage.right + 1 && box.top >= stage.top - 1 && box.bottom <= stage.bottom + 1);
    });
  }
});

const said = async (table) => (await linesOf(table, 'say "')).map((line) => line.slice(5, -1));

/** Begins again on a device whose voice needs `ms` for every sentence. */
async function withVoice({ page }, ms) {
  await page.addInitScript((ms) => {
    globalThis.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    let timers = [];
    Object.assign(SpeechSynthesis.prototype, {
      getVoices: () => ['en-GB', 'fr-FR', 'ar-SA'].map((lang) => ({ name: lang, lang, voiceURI: lang, localService: true, default: true })),
      // Where a voice has to be woken by a touch, the first thing to say is a silence that nobody waits for.
      speak: (words) => (timers = [setTimeout(() => words.onstart?.(), 5), setTimeout(() => words.onend?.(), ms)]),
      cancel: () => timers.forEach(clearTimeout),
      resume() {},
    });
  }, ms);
  await page.reload();
  await page.locator('.wh-ask').waitFor();
}

check('name: answers without pictures are read out, one after the other, until somebody touches something', demo('Game', '&level=3&round=5&speed=0.01'), async (table) => {
  const { page } = table;
  await withVoice(table, 800);
  const flat = (text) => text.replace(/\s+/g, ' ').trim();
  const words = (await page.locator('.wh-answer-words').allInnerTexts()).map(flat);
  // Browsers allow sound after the first touch. This one asks, earlier than the game would.
  // The page itself writes down which one lights up, so that a busy computer misses none.
  await page.evaluate(() => {
    const lit = (globalThis.lit = []);
    new MutationObserver(() => {
      const now = [...document.querySelectorAll('.wh-answer')].findIndex((answer) => answer.matches('.wh-answer-heard'));
      if (now >= 0 && now !== lit.at(-1)) lit.push(now);
    }).observe(document.body, { subtree: true, attributes: true });
  });
  await page.locator('.wh-ask').click();
  await page.waitForFunction((last) => globalThis.lit.at(-1) === last && !document.querySelector('.wh-answer-heard'), words.length - 1);
  equal('what lights up', await page.evaluate(() => globalThis.lit), [...words.keys()]);
  equal('what is heard after the question', (await said(table)).slice(1, 1 + words.length).map(flat), words);
  await page.locator('.wh-ask').click();
  await page.locator('.wh-answer-heard').waitFor();
  await page.locator('.wh-thing').click();
  await page.waitForFunction(() => !document.querySelector('.wh-answer-heard'));
  // The thing itself may say its name.
  const read = async () => (await said(table)).filter((line) => words.includes(flat(line))).length;
  const before = await read();
  await page.waitForTimeout(1800);
  equal('the rest is not read', await read(), before);
});
check('name: the shown answer is heard', demo('Game', '&level=3&round=5&reveal=1'), async (table) => until(table.page, 1, 'say "The answer: '));
check('menu: no question is asked behind it', demo('Game', '&level=1&paused=1&speed=3'), async (table) => {
  await table.page.waitForTimeout(1500);
  equal('what was said', await said(table), []);
  await table.page.getByRole('button', { name: 'Pause' }).click();
  await until(table.page, 1, 'say "Where');
});

/* ---------- Put it there ---------- */

check('put: a mouse tries every place', demo('Put', '&level=2&round=1&speed=3'), async (table) => {
  const { things } = await putAll(table, async (table, id, place) => table.mouse(await table.at(table.piece(id)), await table.at(table.target(place)), { steps: 4 }));
  equal('things', things, 3);
});
check('put: a finger, left and right', demo('Put', '&level=3&round=7&speed=3'), async (table) => {
  truthy('places on both sides', (await spots(table)).some((id) => id.endsWith(':left')));
  await putAll(table, async (table, id, place) => table.swipe(await table.at(table.piece(id)), await table.at(table.target(place)), 5));
}, PHONE);
check('put: two taps on a phone', demo('Put', '&level=1&round=2&speed=3'), async (table) => {
  const { things } = await putAll(table, async (table, id, place) => {
    await table.tap(table.piece(id));
    await table.page.locator(`[data-place="${place}"]:is(button, [role=button])`).first().waitFor();
    await table.tap(table.target(place));
  });
  equal('things', things, 2);
}, PHONE);
check('put: keys only', demo('Put', '&level=2&round=1&speed=3'), async (table) => {
  const { page } = table;
  await putAll(table, async (table, id, place) => {
    if (id === 'thing-0') await table.piece(id).focus();
    else equal('the next thing has the focus', await page.evaluate(() => document.activeElement.closest('[data-piece]')?.dataset.piece), id);
    await page.keyboard.press('Enter');
    truthy('a place has the focus', (await table.focused()).startsWith('place '));
    // The arrows lead everywhere, as layout.test.ts proves. The tab key needs no map for that.
    await page.keyboard.press('ArrowRight');
    truthy('an arrow stays on the places', (await table.focused()).startsWith('place '));
    for (let i = 0; i < 36 && (await table.focused()) !== `place ${place}`; i++) await page.keyboard.press(i < 6 ? 'Tab' : 'Shift+Tab');
    equal('the focus', await table.focused(), `place ${place}`);
    await page.keyboard.press('Enter');
  });
});

/** Writes down every number of things that could be seen, in the page itself, so that a busy computer misses nothing. It begins with the solution behind a menu and takes that away. */
async function countsOf(page, selector, total) {
  await page.evaluate((selector) => {
    const counts = (globalThis.counts = [document.querySelectorAll(selector).length]);
    // On a busy computer the click below arrives late.
    addEventListener('click', () => void (globalThis.began = performance.now()), { capture: true, once: true });
    new MutationObserver(() => {
      const now = document.querySelectorAll(selector).length;
      if (now === counts.at(-1)) return;
      counts.push(now);
      globalThis.ended = performance.now();
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  }, selector);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.waitForFunction((total) => globalThis.counts.at(-1) === total, total);
  return page.evaluate(() => ({ counts: globalThis.counts, took: globalThis.ended - globalThis.began }));
}
check('put: the solution shows one thing after the other, names it, and never says that the child did it', demo('Put', '&level=2&round=1&reveal=1&paused=1&speed=0.5'), async (table) => {
  const { page } = table;
  const total = await page.locator('.wh-waiting > span').count();
  equal('things', total, 3);
  const { counts, took } = await countsOf(page, '.wh-placed', total);
  equal('things, one after the other', counts, [0, 1, 2, 3]);
  truthy('the line above still tells where things go', !/Everything/.test(await wish(table)));
  truthy(`it is over before the player goes on, after ${Math.round(took)} ms`, took < 6900);
  truthy('a place is heard', (await said(table)).length > 0);
});

/* ---------- Left or right? ---------- */

check('hands: one mistake, a hint that turns the hand, and the answer', demo('Hands', '&level=3&round=4&hint=1&speed=3'), async (table) => {
  const { page } = table;
  const [left, right] = [page.locator('.wh-half').first(), page.locator('.wh-half').last()];
  truthy('left is at the left', (await table.at(left)).x < (await table.at(right)).x);
  await left.click();
  await until(page, 1, 'attempt');
  if (/retry/.test((await linesOf(table, 'attempt'))[0])) await right.click();
  await until(page, 1, 'complete');
});
check('hands: the first hint says what helps, in every kind of round', demo('Hands', '&level=2&round=1'), async (table) => {
  const { page } = table;
  for (const words of ['We are standing behind', 'Hold up your own hand']) {
    await page.getByRole('button', { name: 'Hint' }).first().click();
    await until(page, 1, `say "${words}`);
    await page.getByRole('button', { name: 'Next' }).first().click();
  }
});
check('hands: the shown answer is heard', demo('Hands', '&level=3&round=4&reveal=1'), async (table) => until(table.page, 1, 'say "The answer: the '));
check('hands: left stays at the left in Arabic', demo('Hands', '&level=1&lang=ar'), async (table) => {
  const [left, right] = [table.page.locator('.wh-half').first(), table.page.locator('.wh-half').last()];
  truthy('left is at the left', (await table.at(left)).x < (await table.at(right)).x);
  equal('its word', (await left.innerText()).trim().replace(/\p{M}/gu, ''), 'يسار');
});

await runChecks();
