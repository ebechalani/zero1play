// Plays every way to play in a real browser: with a mouse, with fingers, with keys, with a wheel.
//   node packages/engines/src/pointer/pointer.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/pointer/pointer&name=${name}&level=1${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete)/.test(line));
const count = async (table, pattern) => (await reports(table)).filter((line) => pattern.test(line)).length;
const reported = ({ page }, start) => page.waitForFunction((start) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith(start)), start);
const complete = (table) => reported(table, 'complete');
/** Playwright waits until a thing stands still. These never do. */
const boxOf = ({ page }, selector) => page.evaluate((selector) => {
  const box = document.querySelector(selector)?.getBoundingClientRect();
  return box && { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width };
}, selector);

/* ---------- Friends to touch ---------- */

const FRIEND = '.ptr-friend:not([data-caught])';
check('touch: a mouse catches everybody', demo('Touch'), async (table) => {
  for (let i = 0; i < 3; i++) {
    await table.page.waitForSelector(FRIEND);
    const { x, y } = await boxOf(table, FRIEND);
    await table.page.mouse.click(x, y);
    await table.page.waitForFunction((n) => document.querySelectorAll('.ptr-shelf .z1-picture').length >= n || document.querySelector('.z1-harness-log')?.textContent.includes('complete'), i + 1);
  }
  await complete(table);
  equal('attempts', await count(table, /^attempt .*correct/), 3);
  equal('completed', await count(table, /^complete/), 1);
});
check('touch: a finger beside a friend is good enough', demo('Touch'), async (table) => {
  const { x, y, width } = await boxOf(table, FRIEND);
  const side = x > 195 ? -1 : 1;
  await table.page.touchscreen.tap(x + side * width * 0.55, y);
  await reported(table, 'attempt');
}, PHONE);
check('touch: arrows choose and Enter touches', demo('Touch', '&reduced=1'), async (table) => {
  await table.page.keyboard.press('ArrowRight');
  await table.page.keyboard.press('Enter');
  await reported(table, 'attempt');
}, { reducedMotion: 'reduce' });

/* ---------- Under a blanket ---------- */

const wipeAll = async ({ page }, draw) => {
  const { x, y, width, height } = await page.locator('.ptr-board').boundingBox();
  const lines = 7;
  const path = Array.from({ length: lines * 2 }, (_, i) => ({ x: x + width * ((i + 1) % 4 < 2 ? 0.03 : 0.97), y: y + (height * (Math.floor(i / 2) + 0.5)) / lines }));
  for (const point of path) await draw(point);
};
check('wipe: the pointer alone wipes, no button is needed', demo('Wipe'), async (table) => {
  await wipeAll(table, ({ x, y }) => table.page.mouse.move(x, y, { steps: 14 }));
  await complete(table);
  equal('reports', await reports(table), ['attempt picture: correct (parrot)', 'complete']);
});
check('wipe: a finger wipes', demo('Foam'), async (table) => {
  let isDown = false;
  await wipeAll(table, async (point) => {
    await table.touch(isDown ? 'touchMove' : 'touchStart', point);
    isDown = true;
  });
  await table.touch('touchEnd');
  await complete(table);
}, PHONE);
check('wipe: two hands wipe at the same time, and nothing between them', demo('Foam', '&level=3'), async (table) => {
  const { x, y, width, height } = await table.page.locator('.ptr-board').boundingBox();
  const at = (share) => [{ x: x + width * 0.08, y: y + height * share, id: 0 }, { x: x + width * 0.92, y: y + height * share, id: 1 }];
  await table.touch('touchStart', ...at(0.1));
  for (let share = 0.2; share < 0.95; share += 0.1) await table.touch('touchMove', ...at(share));
  await table.touch('touchEnd');
  truthy('both sides are wiped', await table.page.evaluate(() => {
    const board = document.querySelector('.ptr-board').getBoundingClientRect();
    const gone = [...document.querySelectorAll('.ptr-patch')].filter((patch) => patch.querySelector('[data-gone]')).map((patch) => (patch.getBoundingClientRect().x + patch.getBoundingClientRect().width / 2 - board.x) / board.width);
    return gone.some((at) => at < 0.3) && gone.some((at) => at > 0.7) && !gone.some((at) => at > 0.4 && at < 0.6);
  }));
}, PHONE);
check('tap: one click takes one patch', demo('Tap'), async (table) => {
  const patches = table.page.locator('.ptr-patch button:not(:disabled)');
  const all = await patches.count();
  await patches.first().click();
  equal('patches', await patches.count(), all - 1);
  while (await patches.count()) await patches.first().click();
  await complete(table);
});
check('tap: with keys only', demo('Tap'), async (table) => {
  const { page } = table;
  await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 12 && (await count(table, /^attempt/)) === 0; i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
  }
  await complete(table);
});
check('double: one click lifts, two open the door', demo('Double'), async (table) => {
  const { page } = table;
  const patches = page.locator('.ptr-patch button:not(:disabled)');
  const all = await patches.count();
  // Inside the page, because a busy computer would miss the short moment.
  equal('lifted at once, and closed again later', await page.evaluate(async () => {
    const lifted = () => document.querySelector('.ptr-patch[data-lifted]') !== null;
    const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
    document.querySelector('.ptr-patch button').click();
    await wait(60);
    const first = lifted();
    await wait(1200);
    return [first, lifted()];
  }), [true, false]);
  equal('doors after a single knock', await patches.count(), all);
  while (await patches.count()) await patches.first().dblclick();
  await complete(table);
});

/* ---------- Left and right ---------- */

const sideOf = ({ page }) => page.evaluate(() => document.querySelector('.ptr-thing')?.dataset.side);
const next = ({ page }, index) => page.waitForFunction((index) => !document.querySelector('.ptr-thing') || Number(document.querySelector('.ptr-thing').dataset.thing) > index, index);
const all = async (table, press) => {
  for (let i = 0, side; (side = await sideOf(table)); i++) {
    await press(side);
    await next(table, i);
  }
};
check('sides: both buttons of a real mouse, and no menu opens', demo('Sides'), async (table) => {
  const { page } = table;
  await page.evaluate(() => window.addEventListener('contextmenu', (event) => (document.body.dataset.menu = String(!event.defaultPrevented))));
  const { x, y } = await boxOf(table, '.ptr-thing');
  const first = await sideOf(table);
  await page.mouse.click(x, y, { button: first === 'left' ? 'right' : 'left' });
  // It shakes its head first, and hears nothing meanwhile.
  await reported(table, 'attempt thing-0: retry');
  await page.waitForFunction(() => document.querySelector('.ptr-thing').getAnimations().every(({ playState }) => playState === 'finished'));
  await page.waitForTimeout(150);
  equal('the thing after the wrong button', await sideOf(table), first);
  await all(table, (side) => page.mouse.click(x, y, { button: side }));
  await complete(table);
  equal('a menu', await page.evaluate(() => document.body.dataset.menu), 'false');
  equal('first answers', await count(table, /^attempt thing-0: retry/), 1);
});
check('sides: the left button on the right basket is no wrong answer, it shows the other button', demo('Sides'), async (table) => {
  const { x, y } = await boxOf(table, '[data-tub="right"]');
  await table.page.mouse.click(x, y);
  await table.page.waitForSelector('[data-half="right"][data-glow]');
  equal('answers', await count(table, /^attempt/), 0);
  const thing = await boxOf(table, '.ptr-thing');
  await all(table, (side) => table.page.mouse.click(thing.x, thing.y, { button: side }));
  await complete(table);
});
check('sides: fingers press the drawn mouse', demo('Sides', '&lang=ar'), async (table) => {
  const [left, right] = [await boxOf(table, '[data-half="left"]'), await boxOf(table, '[data-half="right"]')];
  truthy('left is left, also in Arabic', left.x < right.x);
  truthy('the halves are large enough', left.width >= 48);
  await all(table, (side) => table.page.touchscreen.tap((side === 'left' ? left : right).x, left.y));
  await complete(table);
}, PHONE);
check('sides: arrows and Enter', demo('Sides'), async (table) => {
  await all(table, async (side) => {
    await table.page.keyboard.press('ArrowLeft');
    await table.page.keyboard.press(side === 'left' ? 'ArrowLeft' : 'ArrowRight');
    await table.page.keyboard.press('Enter');
  });
  await complete(table);
});

/* ---------- Looking closer ---------- */

const TINY = '.ptr-tiny[data-target]';
const things = ({ page }) => page.locator('.ptr-panel li').count();
check('zoom: the wheel goes in, a click takes, the wheel goes out', demo('Zoom'), async (table) => {
  const { page } = table;
  // Counted once: the next round has more of them.
  const count = await things(table);
  for (let i = 0; i < count; i++) {
    for (let step = 0; step < 14; step++) {
      const { x, y } = await boxOf(table, TINY);
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, -120);
      await page.waitForTimeout(120);
    }
    // However busy the computer is: the landscape has come to rest first.
    await page.waitForFunction(() => !document.querySelector('.ptr-land[data-moving]'));
    const { x, y } = await boxOf(table, TINY);
    await page.mouse.click(x, y);
    await reported(table, `attempt thing-${i}: correct`);
    for (let step = 0; step < 14; step++) await page.mouse.wheel(0, 200);
    await page.waitForTimeout(200);
    await page.waitForFunction(() => !document.querySelector('.ptr-land[data-moving]'));
  }
  await complete(table);
});
check('zoom: two fingers pinch, one finger moves', demo('Zoom'), async (table) => {
  const { x, y, width } = await boxOf(table, TINY);
  const at = (spread) => [{ x: x - spread, y, id: 0 }, { x: x + spread, y, id: 1 }];
  await table.touch('touchStart', ...at(12));
  for (let spread = 14; spread <= 60; spread += 4) await table.touch('touchMove', ...at(spread));
  await table.touch('touchEnd');
  await table.page.waitForTimeout(500);
  const near = await boxOf(table, TINY);
  truthy(`it is larger now: ${width} and ${near.width}`, near.width > width * 1.8);
  const pane = await boxOf(table, '.ptr-pane');
  await table.swipe(pane, { x: pane.x + 50, y: pane.y });
  await table.page.waitForTimeout(500);
  equal('nothing was taken by moving', await count(table, /^attempt/), 0);
}, PHONE);
check('zoom: big buttons and a finger', demo('Zoom'), async (table) => {
  const { page } = table;
  // Every tap on the thing goes one step nearer, until it is large enough to be taken.
  for (let i = 0; i < 8 && (await count(table, /^attempt/)) === 0; i++) {
    const { x, y } = await boxOf(table, TINY);
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(900);
  }
  equal('taken', await count(table, /^attempt thing-0: correct/), 1);
  await page.locator('.ptr-knob button').last().tap();
}, PHONE);
check('zoom: with keys only', demo('Zoom', '&reduced=1'), async (table) => {
  const { page } = table;
  await page.locator('.ptr-pane').focus();
  for (let i = 0; i < 60 && (await count(table, /^attempt/)) === 0; i++) {
    const [tiny, pane] = [await boxOf(table, TINY), await boxOf(table, '.ptr-pane')];
    const [dx, dy] = [tiny.x - pane.x, tiny.y - pane.y];
    if (i > 1 && Math.abs(dx) > 90) await page.keyboard.press(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (i > 1 && Math.abs(dy) > 70) await page.keyboard.press(dy > 0 ? 'ArrowDown' : 'ArrowUp');
    if (i <= 1 || (Math.abs(dx) <= 90 && Math.abs(dy) <= 70)) await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
  }
  equal('taken', await count(table, /^attempt thing-0: correct/), 1);
}, { reducedMotion: 'reduce' });

/* ---------- Both hands ---------- */

const resting = ({ page }, throws) => page.waitForFunction((throws) => document.querySelectorAll('.ptr-count [data-on]').length >= throws && !document.querySelector('.ptr-meter[data-shown]'), throws);
const together = async ({ page }, [a, b]) => {
  await Promise.all([page.keyboard.down(a), page.keyboard.down(b)]);
  await Promise.all([page.keyboard.up(a), page.keyboard.up(b)]);
};
check('hands: both Shift keys, and then both arrows', demo('Hands'), async (table) => {
  for (const [i, pair] of [['ShiftLeft', 'ShiftRight'], ['ArrowLeft', 'ArrowRight'], ['ShiftRight', 'ShiftLeft']].entries()) {
    await together(table, pair);
    if (i < 2) await resting(table, i + 1);
  }
  await complete(table);
  equal('throws', await count(table, /^attempt throw-\d: correct/), 3);
});
check('hands: one after the other flies crooked and can be tried again', demo('Hands'), async (table) => {
  const { page } = table;
  await page.keyboard.press('ShiftLeft');
  await page.waitForTimeout(900);
  await page.keyboard.press('ShiftRight');
  await reported(table, 'attempt throw-0: retry');
  await resting(table, 0);
  await page.waitForTimeout(1200);
  await together(table, ['ShiftLeft', 'ShiftRight']);
  await resting(table, 1);
});
check('hands: two thumbs', demo('Hands', '&lang=ar'), async (table) => {
  const [left, right] = [await boxOf(table, '[data-pad="left"]'), await boxOf(table, '[data-pad="right"]')];
  truthy('left is left, also in Arabic', left.x < right.x);
  await table.touch('touchStart', { ...left, id: 0 }, { ...right, id: 1 });
  await table.touch('touchEnd');
  await reported(table, 'attempt throw-0: correct');
}, PHONE);
check('hands: one press after the other is enough with two-tap mode', demo('Hands', '&tap=1'), async (table) => {
  const { page } = table;
  await page.locator('[data-pad="left"]').click();
  await page.waitForTimeout(1200);
  await page.locator('[data-pad="right"]').click();
  await reported(table, 'attempt throw-0: correct');
});

/* ---------- A menu, a hint and a quick hand, in odd moments ---------- */

const menu = ({ page }) => page.evaluate(() => document.querySelector('.z1-harness-bar [aria-label="Pause"]').click());
/** Opens the menu now, and looks whether anything goes on behind it: a report, a word, a note, a place on the stage. */
const standsStill = async (table, selector) => {
  const see = async () => JSON.stringify([await table.log(), await boxOf(table, selector), await table.page.locator('.ptr-shelf button, .ptr-tub-things > *, .ptr-count [data-on]').count()]);
  await menu(table);
  await table.page.waitForTimeout(150);
  const before = await see();
  await table.page.waitForTimeout(2600);
  equal('behind the menu', await see(), before);
  await menu(table);
};
check('menu: a friend who was touched waits with its way home', demo('Touch'), async (table) => {
  const { x, y } = await boxOf(table, FRIEND);
  await table.page.mouse.click(x, y);
  await table.page.waitForSelector('.ptr-friend[data-caught]');
  await standsStill(table, '.ptr-friend[data-caught]');
  await table.page.waitForSelector('.ptr-shelf button');
});
check('menu: a thing stops on its slide, and arrives later', demo('Sides', '&speed=0.5'), async (table) => {
  await table.page.evaluate(() => document.querySelector(`[data-half="${document.querySelector('.ptr-thing').dataset.side}"]`).click());
  await table.page.waitForTimeout(200);
  await standsStill(table, '.ptr-thing');
  await next(table, 0);
});
check('menu: the ball stops in the air, and comes back later', demo('Hands', '&speed=0.5'), async (table) => {
  await together(table, ['ShiftLeft', 'ShiftRight']);
  await table.page.waitForTimeout(300);
  await standsStill(table, '.ptr-ball > span');
  await resting(table, 1);
});
check('menu: what was found stops on its way to the glass', demo('Zoom', '&speed=0.5'), async (table) => {
  const { page } = table;
  for (let i = 0; i < 8 && (await count(table, /^attempt/)) === 0; i++) {
    const { x, y } = await boxOf(table, TINY);
    await page.mouse.click(x, y);
    await page.waitForFunction(() => !document.querySelector('.ptr-land[data-moving]') || document.querySelector('.ptr-fetched'));
  }
  await page.waitForSelector('.ptr-fetched');
  await standsStill(table, '.ptr-fetched');
  await page.waitForSelector('.ptr-fetched', { state: 'detached' });
});
check('end: the round is praised when the last friend is home, not while it flies', demo('Touch'), async (table) => {
  const { page } = table;
  await page.evaluate(() => new MutationObserver(() => {
    if (document.body.dataset.flying === undefined && document.querySelector('.z1-harness-log ol').textContent.includes('complete'))
      document.body.dataset.flying = [...document.querySelectorAll('.ptr-shelf button')].filter((one) => one.getAnimations().some((a) => a.playState === 'running')).length;
  }).observe(document.querySelector('.z1-harness-log'), { childList: true, subtree: true }));
  for (let i = 0; i < 3; i++) {
    await page.waitForSelector(FRIEND);
    const { x, y } = await boxOf(table, FRIEND);
    await page.mouse.click(x, y);
    await page.waitForFunction((n) => document.querySelectorAll('.ptr-shelf button, .ptr-friend[data-caught]').length >= n, i + 1);
  }
  await complete(table);
  equal('friends in the air', await page.evaluate(() => document.body.dataset.flying), '0');
});
check('end: a hand that wipes the rest in one go opens the picture once', demo('Wipe'), async (table) => {
  await table.page.evaluate(() => {
    const board = document.querySelector('.ptr-board');
    const { x, y, width, height } = board.getBoundingClientRect();
    // All of it between two pictures of the screen.
    for (let row = 0; row < 14; row++) board.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, pointerType: 'mouse', clientX: x + width * (row % 2 ? 0.99 : 0.01), clientY: y + (height * (row + 0.5)) / 14 }));
  });
  await complete(table);
  equal('reports', await reports(table), ['attempt picture: correct (parrot)', 'complete']);
});
check('quick: whoever greets two friends hears the name of the second one only', demo('Touch', '&seed=2'), async (table) => {
  await table.page.evaluate(() => [...document.querySelectorAll('.ptr-friend')].slice(0, 2).forEach((friend) => friend.click()));
  await table.page.waitForFunction(() => document.querySelectorAll('.ptr-shelf button').length === 2);
  equal('names', (await table.log()).filter((line) => line.startsWith('sayResource')).length, 1);
});
check('quick: both hands that come while the ball flies back throw it again', demo('Hands', '&speed=0.5'), async (table) => {
  await together(table, ['ShiftLeft', 'ShiftRight']);
  await table.page.waitForFunction(() => document.querySelectorAll('.ptr-count [data-on]').length === 1);
  await together(table, ['ShiftLeft', 'ShiftRight']);
  await reported(table, 'attempt throw-1: correct');
});
check('quick: the other button right after the wrong one counts at once', demo('Sides', '&speed=0.5'), async (table) => {
  await table.page.evaluate(() => {
    const { side } = document.querySelector('.ptr-thing').dataset;
    const press = (half) => document.querySelector(`[data-half="${half}"]`).click();
    press(side === 'left' ? 'right' : 'left');
    press(side);
  });
  await next(table, 0);
});
check('hint: sides says where the thing goes', demo('Sides'), async (table) => {
  const side = await sideOf(table);
  await table.page.locator('.z1-harness-top button').click();
  await table.page.waitForFunction((side) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => new RegExp(`^say .*${side}`).test(line.textContent)), side);
});
check('quick: whoever finds the last thing right after the one before hears its name to the end', demo('Zoom', '&speed=0.4&reduced=1'), async (table) => {
  const { page } = table;
  // Inside the page, because a busy computer would be too slow between the last two things.
  const time = await page.evaluate(async (count) => {
    // A finger that only this page knows cannot be held by the browser.
    Element.prototype.setPointerCapture = () => {};
    const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
    const has = (line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line);
    const pane = document.querySelector('.ptr-pane');
    for (let i = 0; i < count; i++) {
      for (let tries = 0; tries < 300 && !has(`attempt thing-${i}: correct`); tries++) {
        const [window, thing] = [pane, document.querySelector('.ptr-tiny[data-target]')].map((element) => element?.getBoundingClientRect());
        if (!thing) break;
        const at = { bubbles: true, pointerId: 7, clientX: thing.x + thing.width / 2, clientY: thing.y + thing.height / 2 };
        if (at.clientX > window.x && at.clientX < window.right && at.clientY > window.y && at.clientY < window.bottom) for (const type of ['pointerdown', 'pointerup']) pane.dispatchEvent(new PointerEvent(type, at));
        else pane.dispatchEvent(new KeyboardEvent('keydown', { key: '-', bubbles: true }));
        await wait(20);
      }
      // The name of this thing takes more than three seconds at this speed, and the last one is found before it is over.
      if (i < count - 1) await wait(i === count - 2 ? 0 : 4000);
    }
    const found = performance.now();
    while (!has('complete') && performance.now() - found < 20000) await wait(20);
    return performance.now() - found;
  }, await things(table));
  truthy(`the round was over ${Math.round(time)} ms after the last thing was found`, time > 2800);
}, { reducedMotion: 'reduce' });
check('hint: looking closer names the thing, and shows the way in when it is in sight', demo('Zoom', '&round=1'), async (table) => {
  const { page } = table;
  for (let i = 0; i < 9 && (await count(table, /^attempt/)) === 0; i++) {
    const { x, y } = await boxOf(table, TINY);
    await page.mouse.click(x, y);
    await page.waitForFunction(() => !document.querySelector('.ptr-land[data-moving]') || document.querySelector('.ptr-fetched'));
  }
  const glows = () => page.evaluate(() => [...document.querySelectorAll('.ptr-knob')].map((knob) => knob.hasAttribute('data-glow')));
  // Far from the next thing the way goes out.
  await page.waitForFunction(() => document.querySelector('.ptr-knob:last-child[data-glow]'));
  const pane = await boxOf(table, '.ptr-pane');
  await page.mouse.move(pane.x, pane.y);
  for (let step = 0; step < 20; step++) await page.mouse.wheel(0, 200);
  await page.waitForFunction(() => !document.querySelector('.ptr-land[data-moving]'));
  // Half the way in, exactly above the next thing.
  const { x, y } = await boxOf(table, TINY);
  await page.mouse.move(x, y);
  for (let step = 0; step < 2; step++) await page.mouse.wheel(0, -100);
  await page.waitForFunction(() => !document.querySelector('.ptr-land[data-moving]'));
  await page.locator('.z1-harness-top button').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => /^say ".*Find this/.test(line.textContent)));
  equal('the glow on closer and on further away', await glows(), [true, false]);
});

await runChecks();
