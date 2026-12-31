// Plays the maps: puts continents, countries, animals and famous places down with a mouse, a finger, taps and
// keys, looks for places on the map, asks for hints and pauses.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, query) => `demo=engines/map/map&name=${name}${query}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const linesOf = async (table, word) => (await table.log()).filter((line) => line.startsWith(word));
const until = (page, count, word) =>
  page.waitForFunction(([count, word]) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith(word)).length >= count, [count, word]);
const inTray = ({ page }) => page.locator('.mp-tray [data-piece]').evaluateAll((all) => all.map(({ dataset }) => dataset.piece));
const targets = ({ page }) => page.locator('[data-target]').evaluateAll((all) => all.map(({ dataset }) => dataset.target));

/** Every piece tries one place after the other until it stays. Returns how often it did not. */
async function putAll(table, put) {
  const { page } = table;
  let [reports, mistakes] = [0, 0];
  for (const id of await inTray(table)) {
    for (const place of (await targets(table)).toReversed()) {
      await table.settled();
      if ((await page.locator(`[data-target="${place}"][data-full]`).count()) > 0) continue;
      await put(table, id, place);
      await until(page, ++reports, 'attempt');
      if (!/retry/.test((await linesOf(table, 'attempt')).at(-1))) break;
      mistakes++;
      await table.settled();
      equal(`${id} after a mistake`, await table.whereIs(id), null);
      await until(page, mistakes, 'say "That is');
    }
  }
  await until(page, 1, 'complete');
  equal('it is over once', (await linesOf(table, 'complete')).length, 1);
  return mistakes;
}
const byMouse = async (table, id, place) => table.mouse(await table.at(table.piece(id)), await table.at(table.target(place)), { steps: 5 });
const byFinger = async (table, id, place) => table.swipe(await table.at(table.piece(id)), await table.at(table.target(place)), 6);
const byTaps = async (table, id, place) => {
  await table.tap(table.piece(id));
  await table.page.locator(`[data-place="${place}"][role=button]`).first().waitFor();
  await table.tap(table.target(place));
};
const byKeys = async (table, id, place) => {
  await table.piece(id).focus();
  await table.page.keyboard.press('Enter');
  const spot = table.page.locator(`[data-place="${place}"][role=button]`).first();
  await spot.focus();
  await table.page.keyboard.press('Enter');
};

check('put: continents with a mouse', demo('Game', '&level=1&speed=3'), async (table) => truthy('wrong places were tried, too', (await putAll(table, byMouse)) > 0));
check('put: names and oceans with a mouse', demo('Game', '&level=3&round=2&speed=3'), async (table) => void (await putAll(table, byMouse)));
check('put: countries with a finger', demo('Countries', '&level=2&speed=3'), async (table) => {
  truthy('Lebanon belongs to the first round', (await inTray(table)).includes('lb'));
  await putAll(table, byFinger);
}, PHONE);
check('put: Lebanon with two taps', demo('Lebanon', '&level=2&round=2&speed=3'), async (table) => void (await putAll(table, byTaps)), PHONE);
check('put: capitals with keys', demo('Lebanon', '&level=3&round=2&speed=3'), async (table) => void (await putAll(table, byKeys)));
check('put: animals with a finger', demo('Animals', '&level=2&round=4&speed=3'), async (table) => void (await putAll(table, byFinger)), PHONE);
check('put: animals on their continents', demo('Animals', '&level=3&round=5&speed=3'), async (table) => void (await putAll(table, byMouse)));
check('put: famous places tell something', demo('Buildings', '&level=2&round=4&speed=3'), async (table) => {
  // It stands there only until the next place is held, so the page itself writes down what was told.
  await table.page.evaluate(() => {
    window.tales = new Set();
    new MutationObserver(() => {
      const tale = document.querySelector('.mp-ask[data-tale]');
      if (tale) window.tales.add(tale.textContent);
    }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  await putAll(table, byMouse);
  equal('stories on the screen', await table.page.evaluate(() => window.tales.size), 5);
  truthy('a story', (await linesOf(table, 'say "In ')).length === 5);
});

check('put: hints, a pause, and keys go on', demo('Game', '&level=1&speed=3'), async (table) => {
  const { page } = table;
  const [first] = await inTray(table);
  await byKeys(table, first, `${first}@0`);
  await until(page, 1, 'attempt');
  await page.waitForFunction(() => document.activeElement?.matches('.mp-tray [data-piece]'));
  equal('nothing glows', await page.locator('.mp-spot [data-hint]').count(), 0);
});

/** Answers every question by touching the land itself. */
async function findAll(table, touch) {
  const { page } = table;
  const total = await page.locator('.mp-findable').count();
  for (let i = 0; i < total; i++) {
    await until(page, i + 1, 'say "Where');
    const question = await page.locator('.mp-ask-text').innerText();
    const ids = await page.locator('.mp-findable').evaluateAll((all) => all.map((one) => ({ id: one.dataset.find, name: one.querySelector('.mp-key').getAttribute('aria-label') })));
    const { id } = ids.find(({ name }) => question.includes(name));
    if (i === 0) {
      const other = ids.find((one) => one.id !== id);
      // The name shows only for a moment, so the look out for it begins first.
      const name = page.locator('.mp-label[data-tone=no]').first().waitFor();
      await touch(table, other.id);
      await until(page, 1, 'attempt');
      truthy('a mistake', /retry/.test((await linesOf(table, 'attempt'))[0]));
      await until(page, 1, 'say "That is');
      await name;
    }
    await touch(table, id);
    await until(page, i + 2, 'attempt');
    truthy(`${id} is right`, !/retry/.test((await linesOf(table, 'attempt')).at(-1)));
  }
  await until(page, 1, 'complete');
}
const place = (table, id) => table.at(table.page.locator(`[data-find="${id}"]`));
check('find: continents with a mouse', demo('Game', '&level=1&round=1&speed=3'), async (table) => findAll(table, async (table, id) => {
  const { x, y } = await place(table, id);
  await table.page.mouse.click(x, y);
}));
check('find: countries with a finger', demo('Countries', '&level=2&round=1&speed=3'), async (table) => findAll(table, async (table, id) => {
  const { x, y } = await place(table, id);
  await table.page.touchscreen.tap(x, y);
}), PHONE);
check('find: Lebanon with keys', demo('Lebanon', '&level=2&round=1&speed=3'), async (table) => findAll(table, async (table, id) => {
  await table.page.locator(`[data-find="${id}"] .mp-key`).focus();
  await table.page.keyboard.press('Enter');
}));
check('find: two hints', demo('Game', '&level=1&round=1&hint=2'), async ({ page }) => {
  await page.waitForFunction(() => document.querySelectorAll('.mp-dent[data-look=glow]').length === 1);
});

/* ---------- Every size ---------- */

const SIZES = [[360, 640], [844, 390], [1920, 1080], [390, 844], [1024, 768], [740, 360], [640, 360]];
for (const [name, query] of [['Game', '&level=3&round=5'], ['Countries', '&level=2&round=1&lang=fr'], ['Lebanon', '&level=2&round=4&lang=ar'], ['Animals', '&level=2&round=4&words=1'], ['Buildings', '&level=3&round=5&lang=fr&scale=1.4']])
  check(`size: ${name} fits everywhere`, demo(name, `${query}&bare=1&reduced=1`), async ({ page }) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(1200);
      const wrong = await page.evaluate(() => {
        const stage = document.querySelector('.mp-stage').getBoundingClientRect();
        const out = [...document.querySelectorAll('.mp-board, .mp-tray, .mp-ask, .mp-tray [data-piece], [data-target], .mp-findable')].filter((one) => {
          const box = one.getBoundingClientRect();
          return box.left < stage.left - 3 || box.right > stage.right + 3 || box.top < stage.top - 3 || box.bottom > stage.bottom + 9;
        });
        const spots = [...document.querySelectorAll('[data-target]')].map((one) => one.getBoundingClientRect());
        const small = spots.filter((box) => Math.min(box.width, box.height) < 43);
        const near = Math.min(...spots.flatMap((a, i) => spots.slice(i + 1).map((b) => Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2))));
        // Spots may only come closer than a finger likes where the stage is smaller than any we promise.
        const isPromised = stage.width >= 340 && stage.height >= 380 || stage.width >= 540;
        const close = near < 30 && isPromised ? [near] : [];
        return [...out.map((one) => `${one.className} outside`), ...small.map(() => 'small spot'), ...close.map((far) => `spots only ${Math.round(far)} apart`)];
      });
      equal(`${width}x${height}`, wrong, []);
    }
  });

await runChecks();
