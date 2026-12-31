// Plays both games in a real browser: node packages/engines/src/differences/differences.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const DEMO = 'demo=engines/differences/differences';
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

/** Before all the pictures are there, nothing can be touched. */
const isReady = (page) => page.waitForSelector('.df-stage:not([data-loading]) .df-thing', { state: 'attached' });
const spot = (page, side, index) => page.locator(`[data-side="${side}"] [data-spot="${index}"]`).first();
const middle = async (locator) => {
  const { x, y, width, height } = await locator.boundingBox();
  return { x: x + width / 2, y: y + height / 2 };
};
const has = async (log, line) => (await log()).filter((entry) => entry === line).length;
/** A place where nothing is different: a thing that is no part of any change. */
const samePlace = (page) =>
  page.evaluate(() => {
    const spots = [...document.querySelectorAll('[data-side="0"] [data-spot]')].map((one) => one.getBoundingClientRect());
    for (const thing of document.querySelectorAll('[data-side="0"] .df-thing')) {
      const { x, y, width, height } = thing.getBoundingClientRect();
      const at = { x: x + width / 2, y: y + height / 2 };
      if (spots.every((box) => Math.hypot(box.x + box.width / 2 - at.x, box.y + box.height / 2 - at.y) > box.width / 2 + 34)) return at;
    }
    return null;
  });

/** Taps that follow each other immediately, however slow the computer is. Tells how many glasses were dizzy after the last one. */
const tapQuickly = (page, points) =>
  page.evaluate(async (points) => {
    let dizzy = 0;
    for (const { x, y } of points) {
      const window = document.elementFromPoint(x, y).closest('.df-window');
      for (const type of ['pointerdown', 'pointerup']) window.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y, pointerType: 'mouse' }));
      await new Promise((resolve) => setTimeout(resolve, 20));
      dizzy = document.querySelectorAll('.df-glass[data-dizzy]').length;
    }
    return dizzy;
  }, points);
const isFound = (page, index) => page.waitForSelector(`[data-spot="${index}"][data-found]`, { state: 'attached', timeout: 8000 });
/** The light bulb floats, so it never holds still for an ordinary click. */
const askForHelp = (page) => page.locator('.z1-harness-top button').last().dispatchEvent('click');

/* ---------- Two pictures ---------- */

check('two pictures: a whole round with the mouse, in either picture', `${DEMO}&name=Game&lang=en`, async ({ page, log }) => {
  await isReady(page);
  for (const index of [0, 1, 2]) {
    const { x, y } = await middle(spot(page, index % 2, index));
    await page.mouse.click(x, y);
    if (index === 2) break;
    await isFound(page, index);
    equal('rings in both pictures', await page.locator('[data-spot][data-found]').count(), 2 * (index + 1));
    equal('pearls', await page.locator('.df-hole > img').count(), index + 1);
  }
  equal('complete', await has(log, 'complete'), 1);
  equal('no retry', (await log()).some((line) => line.includes('retry')), false);
});

check('two pictures: with a finger on a phone, on the highest level', `${DEMO}&name=Game&lang=fr&level=3`, async ({ page, log }) => {
  await isReady(page);
  for (let index = 0; index < 7; index++) {
    const at = await middle(spot(page, (index + 1) % 2, index));
    await page.touchscreen.tap(at.x, at.y);
    if (index < 6) await isFound(page, index);
  }
  equal('complete', await has(log, 'complete'), 1);
}, PHONE);

check('two pictures: with keys only', `${DEMO}&name=Game&lang=en&level=2`, async ({ page, log }) => {
  await isReady(page);
  await page.locator('.df-key').first().focus();
  await page.keyboard.press('ArrowRight');
  truthy('the arrow moved the focus', await page.evaluate(() => document.activeElement.matches('.df-key') && document.activeElement !== document.querySelector('.df-key')));
  const count = await page.locator('.df-key').count();
  for (let i = 0; i < count; i++) {
    const label = await page.locator('.df-key').nth(i).getAttribute('aria-label');
    // "Place 3: Cow, and in the other picture: nothing"
    const [, one, other] = /: (.*), and in the other picture: (.*)$/.exec(label);
    if (one === other) continue;
    await page.locator('.df-key').nth(i).focus();
    await page.keyboard.press('Enter');
  }
  equal('complete', await has(log, 'complete'), 1);
  equal('no retry', (await log()).some((line) => line.includes('retry')), false);
});

check('two pictures: blind taps slow the glass down, and one difference counts as hard', `${DEMO}&name=Game&lang=en&level=2`, async ({ page, log }) => {
  await isReady(page);
  const at = await samePlace(page);
  truthy('there is a place without a difference', at);
  await page.mouse.click(at.x, at.y);
  equal('a single miss is no mistake', (await log()).some((line) => line.includes('retry')), false);
  const change = await middle(spot(page, 0, 1));
  equal('dizzy glasses', await tapQuickly(page, [at, at, at, at, change]), 2);
  equal('nothing is found while they are dizzy', await page.locator('[data-found]').count(), 0);
  await page.waitForFunction(() => !document.querySelector('[data-dizzy]'));
  await tapQuickly(page, [at, at]);
  equal('one mistake', (await log()).filter((line) => line.includes('retry')).length, 1);
  await page.waitForFunction(() => !document.querySelector('[data-dizzy]'));
  await page.mouse.click(change.x, change.y);
  await isFound(page, 1);
});

check('two pictures: hints go on from one difference to the next', `${DEMO}&name=Game&lang=en`, async ({ page }) => {
  await isReady(page);
  await askForHelp(page);
  equal('a quarter in both', await page.locator('.df-quarter').count(), 2);
  await askForHelp(page);
  equal('no quarter', await page.locator('.df-quarter').count(), 0);
  const halo = page.locator('[data-side="1"] .df-halo').first();
  const at = await middle(halo);
  await page.mouse.click(at.x, at.y);
  equal('found', await page.locator('[data-found]').count(), 2);
  equal('no halo', await page.locator('.df-halo').count(), 0);
  await askForHelp(page);
  equal('a quarter again', await page.locator('.df-quarter').count(), 2);
});

check('two pictures: nothing happens during a pause', `${DEMO}&name=Game&lang=en&paused=1`, async ({ page, log }) => {
  await isReady(page);
  const at = await middle(spot(page, 0, 0));
  await page.mouse.click(at.x, at.y);
  equal('found', await page.locator('[data-found]').count(), 0);
  equal('reports', (await log()).length, 0);
});

check('two pictures: lost pictures keep nobody waiting', `${DEMO}&name=Missing&lang=en`, async ({ page }) => {
  await isReady(page);
  truthy('there are changes', (await page.locator('[data-side="0"] [data-spot]').count()) >= 3);
});

/* ---------- A detail ---------- */

const target = (page) => page.locator('[data-target]');
/** The lens at rest: where to take the glass. */
const glassAt = (page) => middle(page.locator('.df-glass-body > img')).then(({ x, y }) => ({ x: x - 12, y: y - 12 }));

check('detail: the glass is dragged with the mouse', `${DEMO}&name=Detail&lang=en`, async ({ page, log, mouse }) => {
  await isReady(page);
  const from = await glassAt(page);
  const lens = await page.evaluate(() => {
    const { x, y } = document.querySelector('.df-glass').getBoundingClientRect();
    return { x, y };
  });
  const to = await middle(target(page));
  await mouse(from, { x: to.x + from.x - lens.x, y: to.y + from.y - lens.y }, { release: false });
  equal('one sees through it', await page.locator('.df-under-glass').count(), 1);
  await page.mouse.up();
  equal('complete', await has(log, 'complete'), 1);
});

check('detail: a finger taps, first at the wrong place', `${DEMO}&name=Detail&lang=ar`, async ({ page, log }) => {
  await isReady(page);
  const right = await target(page).getAttribute('data-target');
  const wrong = await middle(page.locator(`.df-mark:not([data-mark="${right}"])`).first());
  // It is over quickly, so somebody has to look out for it before.
  const shaken = page.waitForSelector('.df-mark[data-state="retry"]');
  await page.touchscreen.tap(wrong.x, wrong.y);
  truthy('it shakes its head', await shaken);
  equal('one mistake', (await log()).filter((line) => line.includes('retry')).length, 1);
  const at = await middle(target(page));
  await page.touchscreen.tap(at.x, at.y);
  equal('complete', await has(log, 'complete'), 1);
}, PHONE);

check('detail: a finger drags over the whole picture', `${DEMO}&name=Detail&lang=en&level=3&round=1`, async ({ page, log, touch }) => {
  await isReady(page);
  const to = await middle(target(page));
  await touch('touchStart', { x: to.x - 60, y: to.y - 30 });
  await touch('touchMove', { x: to.x - 40, y: to.y - 10 });
  // The lens floats above the finger, so that the finger hides nothing.
  const lens = await page.evaluate(() => document.querySelector('.df-glass').getBoundingClientRect().y);
  truthy('the lens is above the finger', lens < to.y - 30);
  const above = to.y - 10 - lens;
  await touch('touchMove', { x: to.x, y: to.y + above });
  await touch('touchEnd');
  equal('complete', await has(log, 'complete'), 1);
}, PHONE);

check('detail: with keys only', `${DEMO}&name=Detail&lang=en&level=2`, async ({ page, log }) => {
  await isReady(page);
  const right = await target(page).getAttribute('data-target');
  await page.locator('.df-key').first().focus();
  for (let i = 0; i < 12 && (await page.evaluate(() => document.activeElement.dataset.key)) !== right; i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  equal('complete', await has(log, 'complete'), 1);
});

check('detail: the meadow is no answer', `${DEMO}&name=Detail&lang=en&level=1`, async ({ page, log }) => {
  await isReady(page);
  const box = await page.locator('.df-window').boundingBox();
  const marks = await page.locator('.df-mark').evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()));
  let free = null;
  for (let x = 10; x < box.width && !free; x += 20) {
    for (let y = 10; y < box.height && !free; y += 20) {
      const at = { x: box.x + x, y: box.y + y };
      if (marks.every((m) => at.x < m.x - 40 || at.x > m.x + m.width + 40 || at.y < m.y - 40 || at.y > m.y + m.height + 40)) free = at;
    }
  }
  await page.mouse.click(free.x, free.y);
  equal('no report', (await log()).filter((line) => line.startsWith('attempt')).length, 0);
});

check('detail: hints leave two places, then show it', `${DEMO}&name=Detail&lang=en&level=1&hint=2`, async ({ page }) => {
  await isReady(page);
  equal('marks that are left', await page.locator('.df-mark:not([data-out])').count(), 2);
  equal('halo', await page.locator('.df-halo').count(), 1);
});

check('detail: the answer is shown', `${DEMO}&name=Detail&lang=en&level=3&reveal=1`, async ({ page, log }) => {
  await page.waitForSelector('.df-ring');
  equal('no reports', (await log()).filter((line) => line.startsWith('attempt')).length, 0);
});

await runChecks();
