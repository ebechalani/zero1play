// Plays the flight in a real browser, with the mouse, a finger and keys.
//   node packages/engines/src/flight/flight.drive.mjs          everything
//   node packages/engines/src/flight/flight.drive.mjs hints    only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (more, name = 'Game') => `demo=engines/flight/flight&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const RIGHT = '.fl-cloud[data-right]';
const WRONG = '.fl-cloud:not([data-right], [data-puffed])';
const full = ({ page }) => page.locator('.fl-flag[data-state="full"]').count();
const flags = ({ page }) => page.locator('.fl-flag').count();
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete)/.test(line));
const has = ({ page }, line) => page.waitForFunction((line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);

/** Where such a cloud is now, once all of it can be seen. Clouds drift, so it is asked for at the last moment. */
async function seen({ page }, selector) {
  const spot = await page.waitForFunction((selector) => {
    const sky = document.querySelector('.fl-sky').getBoundingClientRect();
    for (const cloud of document.querySelectorAll(selector)) {
      const { left, right, top, bottom } = cloud.getBoundingClientRect();
      if (right < sky.right && left > sky.left) return { x: (left + right) / 2, y: (top + bottom) / 2 };
    }
    return null;
  }, selector);
  return spot.jsonValue();
}
/** Does something again and again until one more flag is full. */
async function collect(table, act) {
  const before = await full(table);
  for (let i = 0; i < 40 && (await full(table)) === before; i++) {
    if ((await full(table)) === before) await act();
    await table.page.waitForFunction((before) => document.querySelectorAll('.fl-flag[data-state="full"]').length > before, before, { timeout: 1500 }).catch(() => {});
  }
  truthy('no new flag', (await full(table)) > before);
}
/** A whole round. The flags of the next one are empty again, so the end shows in the log. */
async function playRound(table, act) {
  const all = await flags(table);
  while ((await full(table)) < all) {
    await collect(table, act);
    if ((await table.log()).includes('complete')) break;
  }
  await has(table, 'complete');
}

for (const [who, more, options] of [['the mouse', '&level=2'], ['a finger', '&lang=ar&level=1', PHONE]]) {
  check(`${who} taps clouds and wins a round without a mistake`, demo(more), async (table) => {
    await playRound(table, async () => {
      const { x, y } = await seen(table, RIGHT);
      if (options) await table.page.touchscreen.tap(x, y);
      else await table.page.mouse.click(x, y);
    });
    const lines = await reports(table);
    equal('mistakes', lines.filter((line) => line.includes('retry')), []);
    equal('how often it is complete', lines.filter((line) => line === 'complete').length, 1);
  }, options);
}

check('the plane glides to the mouse, without a click', demo('&level=2'), async (table) => {
  await collect(table, async () => {
    const { x, y } = await seen(table, RIGHT);
    await table.page.mouse.move(x, y, { steps: 3 });
  });
  equal('the reports', await reports(table), ['attempt flag-1: correct']);
});

check('a cloud that was clicked is reached although the mouse moves on', demo('&level=2&speed=0.5'), async (table) => {
  const { page } = table;
  const { x, y } = await seen(table, RIGHT);
  await page.mouse.click(x, y);
  await page.mouse.move(x - 160, y < 420 ? y + 180 : y - 180, { steps: 4 });
  await page.waitForFunction(() => document.querySelectorAll('.fl-flag[data-state="full"]').length === 2, null, { timeout: 9000 });
  equal('the reports', await reports(table), ['attempt flag-1: correct']);
});

check('a tap on the plane is only fun', demo('&level=2'), async (table) => {
  const { page } = table;
  // In the first half second of a wave, a tap was still meant for the cloud before it.
  await page.waitForTimeout(1000);
  const plane = await table.at(page.locator('.fl-craft'));
  await page.touchscreen.tap(plane.x, plane.y);
  await page.waitForFunction(() => document.querySelector('.fl-craft-body').getAnimations().length > 1);
  equal('the reports', await reports(table), []);
}, PHONE);

check('a finger that stays down pulls the plane along', demo('&level=2'), async (table) => {
  const start = await table.at(table.page.locator('.fl-sky'));
  await table.touch('touchStart', { x: start.x, y: start.y + 10 });
  await collect(table, async () => table.touch('touchMove', await seen(table, RIGHT)));
  await table.touch('touchEnd');
}, PHONE);

check('arrow keys steer from cloud to cloud', demo('&level=2&speed=0.6'), async (table) => {
  const { page } = table;
  await collect(table, async () => {
    await page.evaluate((right) => new Promise((done) => {
      const press = (type, key) => dispatchEvent(new KeyboardEvent(type, { key }));
      const middle = (element) => { const { top, bottom } = element.getBoundingClientRect(); return (top + bottom) / 2; };
      const started = performance.now();
      let held = null;
      const look = () => {
        const cloud = document.querySelector(right);
        const away = cloud ? middle(cloud) - middle(document.querySelector('.fl-propeller')) : 0;
        const key = Math.abs(away) < 14 ? null : away > 0 ? 'ArrowDown' : 'ArrowUp';
        if (key !== held) {
          if (held) press('keyup', held);
          if (key) press('keydown', key);
          held = key;
        }
        if (performance.now() - started < 1200) return requestAnimationFrame(look);
        if (held) press('keyup', held);
        done();
      };
      look();
    }), RIGHT);
  });
});

check('Tab and Enter choose clouds, and the focus stays in the sky', demo('&level=1&reduced=1', 'Numbers'), async (table) => {
  const { page } = table;
  await page.locator('.fl-cloud').first().focus();
  for (let i = 0; i < 2; i++) {
    const before = await full(table);
    for (let j = 0; j < 3 && !(await page.evaluate((right) => document.activeElement.matches(right), RIGHT)); j++) await page.keyboard.press(j === 0 ? 'Tab' : 'Shift+Tab');
    await page.keyboard.press('Enter');
    await page.waitForFunction((before) => document.querySelectorAll('.fl-flag[data-state="full"]').length > before, before);
    truthy('the focus is lost', await page.evaluate(() => document.activeElement.matches('.fl-cloud')));
  }
}, { reducedMotion: 'reduce' });

check('a wrong cloud wobbles, keeps its place, and the right one still counts', demo('&level=1&reduced=1', 'Numbers'), async (table) => {
  const { page } = table;
  const wrong = await seen(table, WRONG);
  await page.mouse.click(wrong.x, wrong.y);
  await page.locator('.fl-cloud[data-puffed]').waitFor();
  equal('the flags', await full(table), 0);
  const right = await seen(table, RIGHT);
  await page.mouse.click(right.x, right.y);
  await page.locator('.fl-flag[data-state="full"]').waitFor();
  equal('the reports', await reports(table), ['attempt flag-0: retry', 'attempt flag-0: correct']);
}, { reducedMotion: 'reduce' });

check('in calm mode nothing moves', demo('&level=3&reduced=1'), async (table) => {
  const places = () => table.page.evaluate(() => [...document.querySelectorAll('.fl-cloud, .fl-craft')].map(({ style }) => style.transform));
  const before = await places();
  await table.page.mouse.move(700, 400);
  await table.page.waitForTimeout(900);
  equal('the places', await places(), before);
}, { reducedMotion: 'reduce' });

for (const [hint, glowing] of [[1, 0], [2, 1]]) {
  check(`hint ${hint} names the next sign and lets ${glowing} clouds glow`, demo(`&level=2&hint=${hint}`), async (table) => {
    truthy('nobody names it', (await table.log()).some((line) => line.includes('Now we look for B')));
    equal('on its flag', await table.page.locator('.fl-asked').textContent(), 'B');
    equal('glowing clouds', await table.page.locator('.fl-cloud[data-guide]').count(), glowing);
  });
}

for (const hint of [1, 2]) {
  check(`hint ${hint} is for one sign, and then the child looks again`, demo(`&level=2&hint=${hint}`), async (table) => {
    const { page } = table;
    await collect(table, async () => {
      const { x, y } = await seen(table, RIGHT);
      await page.mouse.click(x, y);
    });
    equal('on the next flag', await page.locator('.fl-asked').textContent(), '?');
    equal('glowing clouds', await page.locator('.fl-cloud[data-guide]').count(), 0);
  });
}

check('counting in steps asks from the second round on, even at the first level', demo('&level=1&round=1&reduced=1', 'Steps'), async ({ page }) => {
  equal('on the flag', await page.locator('.fl-asked').textContent(), '?');
}, { reducedMotion: 'reduce' });

for (const [name, more, options] of [['the answer flies through all of them', ''], ['in calm mode the answer hangs there flag by flag', '&reduced=1', { reducedMotion: 'reduce' }]]) {
  check(`${name} and reports nothing`, demo(`&level=3&reveal=1${more}`, 'Steps'), async (table) => {
    await table.page.waitForFunction(() => !document.querySelector('.fl-flag:not([data-state="full"])'));
    await table.page.waitForTimeout(400);
    equal('the reports', (await table.log()).filter((line) => /attempt|complete/.test(line)), []);
  }, options);
}

for (const [who, more, options] of [['flies', ''], ['in calm mode', '&reduced=1', { reducedMotion: 'reduce' }]]) {
  check(`the answer (${who}) is over in time, is read out, and stands still behind a menu`, demo(`&level=3&speed=0.5${more}`, 'Most'), async (table) => {
    const { page } = table;
    const button = (name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
    const menu = () => button('Pause').click();
    const eye = await button('Show answer').elementHandle();
    // The page itself opens the menu after the first flag. On a busy computer this script would come too late.
    await page.evaluate(({ eye, pause }) => new Promise((done) => {
      const full = () => document.querySelectorAll('.fl-flag[data-state="full"]').length;
      const before = full();
      eye.click();
      const look = () => {
        if (full() === before) return setTimeout(look, 20);
        pause.click();
        done();
      };
      look();
    }), { eye, pause: await button('Pause').elementHandle() });
    await page.waitForSelector('.fl-sky[data-held]');
    truthy('nobody reads it out', (await table.log()).some((line) => /^say "\d+, \d+"/.test(line)));
    const [flagsNow, place] = [await full(table), await page.locator('.fl-craft').evaluate(({ style }) => style.transform)];
    await page.waitForTimeout(2500);
    equal('the flags behind the menu', await full(table), flagsNow);
    equal('the plane behind the menu', await page.locator('.fl-craft').evaluate(({ style }) => style.transform), place);
    equal('moving behind the menu', await page.evaluate(() => document.querySelector('.fl-sky').getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && !(a instanceof CSSTransition)).length), 0);
    await menu();
    // Seven seconds, as in the player, and a little for the computer.
    await page.waitForFunction(() => !document.querySelector('.fl-flag:not([data-state="full"])'), null, { timeout: 7500 });
  }, options);
}

check('while the game is paused the sky stands still', demo('&level=1&paused=1'), async (table) => {
  const { page } = table;
  const places = () => page.evaluate(() => [...document.querySelectorAll('.fl-cloud, .fl-craft')].map(({ style }) => style.transform));
  const before = await places();
  await page.mouse.click(900, 400);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(600);
  equal('the places', await places(), before);
});

check('a tablet that is turned keeps what was collected', demo('&level=2'), async (table) => {
  const { page } = table;
  await collect(table, async () => {
    const { x, y } = await seen(table, RIGHT);
    await page.mouse.click(x, y);
  });
  const before = await full(table);
  await page.setViewportSize({ width: 768, height: 1024 });
  await seen(table, RIGHT);
  equal('the flags', await full(table), before);
  const isOutside = await page.evaluate(() => {
    const sky = document.querySelector('.fl-sky').getBoundingClientRect();
    return [...document.querySelectorAll('.fl-flag')].some((flag) => flag.getBoundingClientRect().right > sky.right + 1);
  });
  equal('flags outside of the sky', isOutside, false);
});

await runChecks();
