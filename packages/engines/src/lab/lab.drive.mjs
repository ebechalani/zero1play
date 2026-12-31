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
check('energy: four quick taps on the plus open the dam as far as it goes', at('Energy', '&level=3&round=0&lang=en'), async (table) => {
  const { page } = table;
  await page.evaluate(() => { for (let i = 0; i < 4; i++) document.querySelector('[data-spot="more"]').click(); });
  await page.waitForFunction(() => document.querySelector('.lab-words').textContent.includes('all the way'), null, { timeout: 9000 });
  equal('steps', (await table.log()).filter((line) => line.includes('Falling water turns')).length >= 3, true);
});
check('water: a menu stops the drop, the notes and the last ride', at('Game', '&round=2&level=1'), async (table) => {
  const { page } = table;
  const pause = () => page.getByRole('button', { name: 'Pause' }).click();
  const still = async (what) => {
    await pause();
    // A busy computer needs a moment until it really stands still.
    await page.waitForTimeout(400);
    const look = () => page.evaluate(() => [[...document.querySelectorAll('.lab-thing, .lab-spot')].map((one) => getComputedStyle(one).transform).join(), document.querySelectorAll('.z1-harness-log li').length]);
    const before = await look();
    await page.waitForTimeout(1500);
    equal(what, await look(), before);
    await pause();
  };
  const next = await page.waitForSelector(GLOW);
  await next.click();
  await page.waitForTimeout(300);
  await still('during a step');
  for (let i = 0; i < 40 && !(await words(page)).includes('round and round'); i++) {
    await page.waitForFunction(([glow]) => document.querySelector(glow) || document.querySelector('.lab-words').textContent.includes('round and round'), [GLOW], { timeout: 20_000 });
    await page.evaluate((glow) => document.querySelector(glow)?.click(), GLOW);
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(1200);
  await still('during the last ride');
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'), null, { timeout: 25_000 });
});
check('a first hint shows the hand at level 1 and says the task again', at('Energy', '&lang=en&speed=0.2'), async (table) => {
  const { page } = table;
  await withMouse(table)(page.locator(GLOW));
  await page.waitForSelector(GLOW);
  // The game goes so slowly that the hand does not come by itself.
  await page.locator('.z1-harness-top button').click();
  await page.waitForSelector('.lab-hand', { timeout: 6000 });
  truthy('the task', (await words(page)).includes('light up the houses'));
});
for (const name of ['Game', 'Lock', 'Energy']) {
  for (const speed of [1, 0.5]) check(`${name}: the solution runs by itself in less than seven seconds, at speed ${speed}`, at(name, `&level=3&round=3&reveal=1&speed=${speed}`), async (table) => {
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
