// Paints with a mouse, with fingers and with keys only, makes twins, carries a drop and asks for help.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const GAME = 'demo=engines/map-colors/map-colors&seed=3&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const colours = (page) => page.locator('[data-place]').evaluateAll((places) => places.map((place) => Number(place.dataset.colour)));
/** The names for screen readers tell who is beside whom. */
const neighbours = (page) => page.locator('[data-place]').evaluateAll((places) => places.map((place) => place.getAttribute('aria-label').split(':').at(-1).match(/\d+/g).map((n) => Number(n) - 1)));
const pots = (page) => page.locator('[data-pot]:not([data-pot="0"])').count();
const twins = (page) => page.locator('[data-twins]').count();
const completed = (page) => page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'), null, { timeout: 20_000 });

/** A colour for every place, found by trying. What is painted already stays. */
async function plan(page) {
  const [beside, start, count] = [await neighbours(page), await colours(page), await pots(page)];
  const found = [...start];
  const go = (i) => {
    if (i === found.length) return true;
    if (start[i]) return go(i + 1);
    for (let colour = 1; colour <= count; colour++) {
      if (beside[i].some((other) => found[other] === colour)) continue;
      found[i] = colour;
      if (go(i + 1)) return true;
    }
    found[i] = 0;
    return false;
  };
  truthy('there is no solution', go(0));
  return found.map((colour, place) => ({ colour, place })).filter(({ place }) => !start[place]);
}
/** A point inside a place: where its sign grows, or where its lamp hangs. Outlines can be bent, so it is tried out. */
const pointIn = (page, place) =>
  page.evaluate((place) => {
    const element = document.querySelector(`[data-place="${place}"]`);
    const { left, top, width, height } = element.getBoundingClientRect();
    let [best, most] = [null, -1];
    const isOwn = (x, y) => document.elementFromPoint(x, y)?.closest('[data-place]') === element;
    for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
      const [x, y] = [left + (width * i) / 12, top + (height * j) / 12];
      let reach = 0;
      while (reach < 60 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => isOwn(x + dx * reach, y + dy * reach))) reach += 4;
      if (reach > most) [best, most] = [{ x, y }, reach];
    }
    return best;
  }, place);
const press = async (page, locator) => {
  const { x, y, width, height } = await locator.boundingBox();
  return { x: x + width / 2, y: y + height / 2 };
};
const pot = (page, n) => page.locator(`[data-pot="${n}"]`);

for (const [name, lang] of [['Game', 'en'], ['Lamps', 'fr']]) {
  check(`a round with the mouse, level 3 (${name})`, `${GAME}${name}&level=3&lang=${lang}`, async ({ page, log }) => {
    for (const { place, colour } of await plan(page)) {
      const at = await press(page, pot(page, colour));
      await page.mouse.click(at.x, at.y);
      const to = await pointIn(page, place);
      await page.mouse.click(to.x, to.y);
    }
    await completed(page);
    const lines = await log();
    const reports = lines.filter((line) => line.startsWith('attempt'));
    equal('questions', reports.length, 6);
    truthy('something was called wrong', reports.every((line) => line.endsWith('correct')));
    equal('the end', lines.filter((line) => line === 'complete').length, 1);
    truthy('a report was ignored', !lines.some((line) => line.startsWith('ignored')));
  });
}

check('a round with a finger on a phone, in Arabic', `${GAME}Game&level=1&lang=ar`, async ({ page }) => {
  for (const { place, colour } of await plan(page)) {
    const [from, to] = [await press(page, pot(page, colour)), await pointIn(page, place)];
    await page.touchscreen.tap(from.x, from.y);
    await page.touchscreen.tap(to.x, to.y);
  }
  await completed(page);
}, PHONE);

check('a round with keys only', `${GAME}Lamps&level=1`, async ({ page }) => {
  for (const { place, colour } of await plan(page)) {
    await page.keyboard.press(`Digit${colour}`);
    await page.locator(`[data-place="${place}"]`).focus();
    await page.keyboard.press('Enter');
  }
  await completed(page);
});

check('arrows walk over the regions, and Tab reaches all of them', `${GAME}Game&level=2`, async ({ page }) => {
  const focused = () => page.evaluate(() => document.activeElement?.dataset.place ?? null);
  await page.locator('[data-place="0"]').focus();
  const seen = new Set();
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight']) {
    await page.keyboard.press(key);
    seen.add(await focused());
  }
  truthy('the arrows hardly move', seen.size >= 3 && !seen.has(null));
  await page.locator('[data-place="0"]').focus();
  const count = await page.locator('[data-place]').count();
  for (let i = 1; i < count; i++) await page.keyboard.press('Tab');
  equal('the last place', await focused(), String(count - 1));
});

check('twins shiver, can be painted over, and count as one miss', `${GAME}Game&level=2`, async ({ page, log }) => {
  const other = (await neighbours(page))[0][0];
  await page.keyboard.press('Digit2');
  for (const place of [0, other]) {
    const at = await pointIn(page, place);
    await page.mouse.click(at.x, at.y);
  }
  equal('pairs in trouble', await twins(page), 1);
  truthy('the miss is not reported', (await log()).some((line) => line.startsWith('attempt') && line.endsWith('retry')));
  const at = await pointIn(page, other);
  await page.keyboard.press('Digit1');
  await page.mouse.click(at.x, at.y);
  equal('pairs in trouble', await twins(page), 0);
  equal('the colour', (await colours(page))[other], 1);
  await page.keyboard.press('Digit0');
  await page.mouse.click(at.x, at.y);
  equal('after the sponge', (await colours(page))[other], 0);
});

check('a drop is carried from its pot', `${GAME}Lamps&level=2`, async (table) => {
  const { page } = table;
  await table.mouse(await press(page, pot(page, 3)), await pointIn(page, 2));
  equal('the lamp', (await colours(page))[2], 3);
  // Beside everything, nothing happens.
  const before = await colours(page);
  await table.mouse(await press(page, pot(page, 2)), { x: 2, y: 2 });
  equal('the lamps', await colours(page), before);
});

check('hints show a place and then paint it', `${GAME}Game&level=3`, async ({ page }) => {
  const bulb = page.getByRole('main').getByRole('button', { name: 'Hint' });
  await bulb.click();
  const place = Number(await page.locator('[data-glow]').getAttribute('data-glow'));
  equal('painted', (await colours(page)).filter(Boolean).length, 0);
  await bulb.click();
  await page.waitForTimeout(150);
  truthy('the place is not painted', (await colours(page))[place] > 0);
});

check('the solution repairs what was painted, and is over in time', `${GAME}Game&level=3&speed=0.5`, async ({ page }) => {
  for (const place of [0, 1, 2, 3, 4, 5]) {
    const at = await pointIn(page, place);
    await page.mouse.click(at.x, at.y);
  }
  const bulb = page.getByRole('main').getByRole('button', { name: 'Hint' });
  for (let i = 0; i < 3; i++) await bulb.click();
  await page.waitForTimeout(7000);
  const [painted, beside] = [await colours(page), await neighbours(page)];
  truthy('a place is empty', painted.every(Boolean));
  truthy('there are twins', beside.every((others, i) => others.every((other) => painted[other] !== painted[i])));
});

check('nothing changes while the game is paused', `${GAME}Game&level=1&paused=1`, async ({ page }) => {
  const before = await colours(page);
  const at = await pointIn(page, before.indexOf(0));
  await page.mouse.click(at.x, at.y);
  equal('the island', await colours(page), before);
});

check('a tablet that turns keeps the paint', `${GAME}Game&level=2`, async ({ page }) => {
  const at = await pointIn(page, 1);
  await page.mouse.click(at.x, at.y);
  const before = await colours(page);
  await page.setViewportSize({ width: 390, height: 844 });
  // A busy computer needs a while to lay out the map anew.
  await page.waitForTimeout(1500);
  equal('the island', await colours(page), before);
  const next = await pointIn(page, 2);
  await page.keyboard.press('Digit2');
  await page.mouse.click(next.x, next.y);
  equal('the next region', (await colours(page))[2], 2);
});

await runChecks();
