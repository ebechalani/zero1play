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
    for (let i = 0; i < 20 && (await table.focused()) !== `place ${place}`; i++) await page.keyboard.press(i < 10 ? 'Tab' : 'Shift+Tab');
    equal('the focus', await table.focused(), `place ${place}`);
    await page.keyboard.press('Enter');
  });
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
check('hands: left stays at the left in Arabic', demo('Hands', '&level=1&lang=ar'), async (table) => {
  const [left, right] = [table.page.locator('.wh-half').first(), table.page.locator('.wh-half').last()];
  truthy('left is at the left', (await table.at(left)).x < (await table.at(right)).x);
  equal('its word', (await left.innerText()).trim(), 'يَسَار');
});

await runChecks();
