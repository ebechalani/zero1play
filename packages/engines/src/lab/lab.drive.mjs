// Plays the three small worlds in a real browser: with a mouse, with fingers, with keys, with mistakes and in calm mode.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const at = (name, more = '') => `demo=engines/lab/lab&name=${name}${more}`;
const spot = (page, id) => page.locator(`[data-spot="${id}"]`);
const GLOW = '[data-spot][data-glow]';
const completed = async (table) => (await table.log()).filter((line) => line === 'complete').length;
const words = (page) => page.locator('.lab-words').textContent();

/** Does what glows until the round is over. `touch` gets the button. */
async function follow(table, touch, most = 40) {
  const { page } = table;
  for (let i = 0; i < most; i++) {
    const next = await page.waitForFunction(
      (glow) => ([...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete') ? 'over' : document.querySelector(glow)?.dataset.spot),
      GLOW, { timeout: 40_000 },
    );
    const id = await next.jsonValue();
    if (id === 'over') return i;
    await touch(spot(page, id), id);
    // The glow goes away while something happens.
    await page.waitForFunction(([glow, id]) => document.querySelector(glow)?.dataset.spot !== id, [GLOW, id], { timeout: 1500 }).catch(() => {});
  }
  throw new Error('the round never ended');
}
const withMouse = ({ page, at }) => async (button) => {
  const { x, y } = await at(button);
  await page.mouse.click(x, y);
};
const withFinger = (table) => (button) => table.tap(button);
/** Tab until the right button has the focus, then Enter. */
const withKeys = ({ page }) => async (_, id) => {
  for (let i = 0; i < 40; i++) {
    if ((await page.evaluate(() => document.activeElement?.dataset?.spot)) === id) return page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never came to ${id}`);
};

check('water: whoever follows the glow sends the drop all the way round, with a mouse', at('Game', '&round=1'), async (table) => {
  await follow(table, withMouse(table));
  equal('complete', await completed(table), 1);
  truthy('there was a mistake', !(await table.log()).some((line) => line.includes('retry')));
});
check('lock: up the hill with a finger on a phone', at('Lock'), async (table) => {
  await follow(table, withFinger(table));
  equal('complete', await completed(table), 1);
}, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
check('lock: through two chambers with nothing but keys', at('Lock', '&level=2&round=3&hint=2'), async (table) => {
  await follow(table, withKeys(table));
  equal('complete', await completed(table), 1);
});
check('energy: a whole day with a mouse', at('Energy', '&level=3&round=3&hint=2'), async (table) => {
  await follow(table, withMouse(table));
  equal('complete', await completed(table), 1);
});
check('lock: water that presses keeps the gate shut, and says why', at('Lock', '&level=1&round=2&lang=en'), async (table) => {
  const { page } = table;
  await withMouse(table)(spot(page, 'gate-0'));
  await page.waitForSelector('.lab-levels');
  equal('the gate', await spot(page, 'gate-0').getAttribute('data-open'), 'false');
  truthy('no reason', (await words(page)).includes('presses the gate shut'));
  truthy('the mistake was not counted', (await table.log()).some((line) => /attempt step-\d+: retry/.test(line)));
  await follow(table, withMouse(table));
  equal('complete', await completed(table), 1);
});
check('energy: no light without electricity', at('Energy', '&level=2&lang=en'), async (table) => {
  const { page } = table;
  await withMouse(table)(spot(page, 'house-0'));
  await page.waitForFunction(() => document.querySelector('.lab-words').textContent.includes('No electricity'));
  equal('the house', await spot(page, 'house-0').getAttribute('data-on'), 'false');
});
check('nothing glows at level 2 until somebody asks for help', at('Lock', '&level=2'), async ({ page }) => {
  await page.waitForTimeout(3500);
  equal('glowing', await page.locator(GLOW).count(), 0);
  equal('hands', await page.locator('.lab-hand').count(), 0);
});
check('nothing happens while the game is paused', at('Lock', '&paused=1'), async (table) => {
  await spot(table.page, 'gate-0').evaluate((button) => button.click());
  await table.page.waitForTimeout(700);
  equal('the gate', await spot(table.page, 'gate-0').getAttribute('data-open'), 'false');
  truthy('something was counted', !(await table.log()).some((line) => line.includes('attempt')));
});
for (const name of ['Game', 'Lock', 'Energy']) {
  check(`${name}: the solution runs by itself in less than seven seconds`, at(name, '&level=3&round=3&reveal=1'), async (table) => {
    await table.page.waitForTimeout(6600);
    equal('glowing', await table.page.locator(GLOW).count(), 0);
    if (name === 'Lock') equal('boats that still have to go', await table.page.locator('[data-spot^="boat"]').count(), 0);
    if (name === 'Energy') equal('dark houses', await table.page.locator('[data-spot^="house"][data-on="false"]').count(), 0);
    if (name === 'Game') equal('wishes', await table.page.locator('.lab-bob:not(.lab-thing *)').count(), 0);
  });
  check(`${name}: calm mode ends as well, and nothing moves by itself`, at(name, '&reduced=1&round=2'), async (table) => {
    equal('endless movements', await table.page.evaluate(() => document.querySelector('.lab-stage').getAnimations({ subtree: true }).filter((a) => a.effect.getTiming().iterations === Infinity && a.effect.target.closest('.lab-glass') && !a.effect.target.closest('.lab-halo, .lab-hand, [data-glow]')).map((a) => a.animationName)), []);
    await follow(table, withMouse(table));
    equal('complete', await completed(table), 1);
  });
}

/** Every button can be reached on every stage: big enough, in the window, and not below another one. */
const SIZES = [[360, 640], [390, 844], [844, 390], [768, 1024], [1024, 768], [1920, 1080]];
for (const [name, rounds] of [['Game', ['&level=1', '&level=3&round=1']], ['Lock', ['&level=1', '&level=3&round=3']], ['Energy', ['&level=2&round=1', '&level=3&round=3']]]) {
  for (const [width, height] of SIZES) {
    check(`${name}: every button can be touched, ${width}x${height}`, at(name, '&bare=1'), async ({ page }) => {
      for (const round of rounds) {
        await page.goto(`http://localhost:5199/?${at(name, `&bare=1${round}`)}`);
        await page.waitForSelector('[data-spot]');
        await page.waitForTimeout(900);
        const problems = await page.evaluate(() => {
          const glass = document.querySelector('.lab-glass').getBoundingClientRect();
          return [...document.querySelectorAll('[data-spot]')].flatMap((button) => {
            const box = button.getBoundingClientRect();
            const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
            const id = button.dataset.spot;
            const isHit = (dx, dy) => document.elementFromPoint(x + dx, y + dy)?.closest('[data-spot]') === button;
            return [
              ...(Math.min(box.width, box.height) < 44 ? [`${id} is too small`] : []),
              ...(x < glass.left + 12 || x > glass.right - 12 || y < glass.top + 12 || y > glass.bottom - 12 ? [`${id} is outside`] : []),
              ...([[0, 0], [-16, 0], [16, 0], [0, -16], [0, 16]].every(([dx, dy]) => isHit(dx, dy)) ? [] : [`${id} is covered`]),
            ];
          });
        });
        equal(`problems of ${round}`, problems, []);
      }
    }, { viewport: { width, height } });
  }
}

await runChecks();
