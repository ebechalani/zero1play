// Plays all three games in a real browser: node packages/engines/src/reach/reach.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, rest = '') => `demo=engines/reach/reach&name=${name}${rest}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

const latin = (text) => text.replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)).trim();
const attempts = async ({ log }) => (await log()).filter((line) => line.startsWith('attempt'));
const completed = ({ page }) => page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('complete')), null, { timeout: 30_000 });

/* ---------- Stones ---------- */

const stones = '.rc-tray [data-piece]';
/** Nothing melts and nothing flies. */
const quiet = async (table) => {
  await table.page.waitForFunction(() => document.querySelector('.rc-machine')?.dataset.phase === 'open' && !document.querySelector('.rc-middle [data-piece]'));
  await table.settled();
};
const goalOf = async (page) => Number(latin(await page.locator('.rc-friend-belly > b').innerText()));
const valuesOf = async (page) => (await page.locator(stones).allInnerTexts()).map((text) => Number(latin(text)));
const isHappy = (page) => page.locator('.rc-friend[data-happy]').count();

const OPERATIONS = { plus: (a, b) => a + b, minus: (a, b) => (a >= b ? a - b : NaN), times: (a, b) => a * b, divided: (a, b) => (b > 0 && a % b === 0 ? a / b : NaN) };
/** Finds a way of its own, so the hints of the game are not needed. */
function wayTo(goal, values, signs, all) {
  for (let i = 0; i < values.length; i++)
    for (let j = 0; j < values.length; j++) {
      if (i === j) continue;
      for (const sign of signs) {
        const result = OPERATIONS[sign](values[i], values[j]);
        if (Number.isNaN(result) || result > 999) continue;
        const step = { a: values[i], sign, b: values[j], result };
        const rest = [...values.filter((_, k) => k !== i && k !== j), result];
        if (result === goal && (!all || rest.length === 1)) return [step];
        const way = rest.length > 1 && wayTo(goal, rest, signs, all);
        if (way) return [step, ...way];
      }
    }
  return null;
}

/** Plays a whole round. `touch` is a mouse, a finger or a key. */
async function solve(table, touch, all = false) {
  const { page } = table;
  const signs = await page.locator('.rc-sign').evaluateAll((buttons) => buttons.map(({ dataset }) => dataset.sign));
  const way = wayTo(await goalOf(page), await valuesOf(page), signs, all);
  for (const { a, sign, b } of way) {
    await quiet(table);
    for (const value of [a, b]) {
      const at = (await valuesOf(page)).indexOf(value);
      await touch(page.locator(stones).nth(at));
      await table.settled();
    }
    if (signs.length > 1) await touch(page.locator(`[data-sign="${sign}"]`));
    await page.waitForFunction(() => document.querySelector('.rc-machine').dataset.phase === 'melting' || document.querySelector('.rc-middle [data-piece]') || document.querySelector('.rc-friend[data-happy]'));
  }
  await page.locator('.rc-friend[data-happy]').waitFor();
  equal('sums below the stones', await page.locator('.rc-way li[data-done]').count(), way.length);
  await completed(table);
  equal('attempts', (await attempts(table)).length, 1);
}
const click = (locator) => locator.click();

check('goal: level 1 with a mouse', demo('Game'), (table) => solve(table, click));
check('goal: level 2 with a finger, on a phone in Arabic', demo('Game', '&level=2&round=3&lang=ar&numerals=arabic'), (table) => solve(table, (locator) => table.tap(locator)), PHONE);
check('goal: level 3 with keys only, in French', demo('Game', '&level=3&round=1&lang=fr'), (table) =>
  solve(table, async (locator) => {
    // Walks there as a child without a mouse does.
    const isThere = () => locator.evaluate((element) => document.activeElement === element);
    for (let step = 0; step < 40 && !(await isThere()); step++) await table.page.keyboard.press('Tab');
    truthy('no way there with the Tab key', await isThere());
    await table.page.keyboard.press('Enter');
  }));
check('24: all four stones', demo('TwentyFour', '&level=2'), (table) => solve(table, click, true));
check('24: in calm mode', demo('TwentyFour', '&level=3&reduced=1'), (table) => solve(table, click, true));

check('goal: a stone dropped on another one, and dropped into a bowl', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  await table.mouse(await table.at(table.piece('stone-0')), await table.at(table.piece('stone-1')));
  await table.settled();
  equal('the first one', await table.whereIs('stone-0'), 'bowl-1');
  equal('the other one', await table.whereIs('stone-1'), 'bowl-0');
  await table.piece('stone-0').click();
  await table.settled();
  equal('back in its dent', await table.whereIs('stone-0'), 'dent-0');
  await table.mouse(await table.at(table.piece('stone-2')), await table.at(table.target('bowl-0')));
  await table.settled();
  equal('the new one', await table.whereIs('stone-2'), 'bowl-0');
  equal('the one that lay there', await table.whereIs('stone-1'), 'dent-1');
  await page.locator('.rc-controls button').first().click();
  equal('one step back', await table.whereIs('stone-2'), 'dent-2');
});
check('goal: less than zero turns the stones around and says why', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  const values = await valuesOf(page);
  const order = values.map((value, i) => ({ value, i })).sort((a, b) => a.value - b.value);
  for (const { i } of [order[0], order[1]]) await table.piece(`stone-${i}`).click();
  await table.settled();
  await page.locator('[data-sign="minus"]').click();
  await page.locator('.rc-note').waitFor();
  equal('the larger one', await table.whereIs(`stone-${order[1].i}`), 'bowl-0');
  equal('nothing was counted', (await attempts(table)).length, 0);
  await table.settled();
  await page.locator('[data-sign="minus"]').click();
  await page.locator('.rc-way li[data-done]').waitFor();
});
check('goal: a dead end glows, and steps back lead out of it', demo('Game', '&round=0'), async (table) => {
  const { page } = table;
  const goal = await goalOf(page);
  const values = await valuesOf(page);
  const wrong = [[0, 1], [0, 2], [1, 2]].find(([a, b]) => values[a] + values[b] !== goal && values[0] + values[1] + values[2] !== goal);
  for (const i of wrong) await table.piece(`stone-${i}`).click();
  await quiet(table);
  for (let i = 0; i < 2; i++) {
    await page.locator(stones).first().click();
    await table.settled();
  }
  await page.locator('.rc-controls [data-glow]').waitFor();
  equal('attempts', (await attempts(table)).length, 1);
  // It beckons all the time, so nobody can wait until it holds still.
  for (let i = 0; i < 2; i++) await page.locator('.rc-controls button').first().click({ force: true });
  equal('stones', await valuesOf(page), values);
  equal('sums', await page.locator('.rc-way li[data-done]').count(), 0);
});
check('24: 24 with stones left is not the end', demo('TwentyFour', '&level=2&round=2&seed=1'), async (table) => {
  const { page } = table;
  const values = await valuesOf(page);
  const pair = values.flatMap((a, i) => values.map((b, j) => [i, j, a * b])).find(([i, j, product]) => i < j && product === 24);
  for (const i of pair.slice(0, 2)) await table.piece(`stone-${i}`).click();
  await page.locator('[data-sign="times"]').click();
  await page.locator('.rc-note').waitFor();
  equal('happy', await isHappy(page), 0);
  equal('attempts', (await attempts(table)).length, 0);
});
for (const [name, level] of [['Game', 3], ['TwentyFour', 3], ['Target', 3], ['Target', 1]]) {
  check(`${name}, level ${level}: the solution plays itself`, demo(name, `&level=${level}&reveal=1&speed=2`), async ({ page }) => {
    await page.locator(name === 'Target' ? (level === 1 ? '.rc-goal:not([data-open])' : '.rc-sum[data-state="found"] >> nth=1') : '.rc-friend[data-happy]').waitFor();
  });
}
for (const [name, isBegun, isOver] of [['Target', '.rc-shot', '.rc-sum[data-state="found"] ~ .rc-sum[data-state="found"]'], ['TwentyFour', '.rc-machine[data-phase="melting"]', '.rc-friend[data-happy]']]) {
  check(`${name}: at half speed, too, the solution is over before the player goes on`, demo(name, '&level=3&reveal=1&speed=0.5'), async ({ page }) => {
    const took = await page.evaluate(([isBegun, isOver]) => new Promise((resolve) => {
      let begin = null;
      const look = () => {
        begin ??= document.querySelector(isBegun) && performance.now();
        if (document.querySelector(isOver)) resolve(performance.now() - (begin ?? performance.now()));
        else requestAnimationFrame(look);
      };
      look();
    }), [isBegun, isOver]);
    truthy(`it took ${took} ms`, took < 6200);
  });
}
check('target: also the first hint of level 1 helps', demo('Target'), async (table) => {
  const { page } = table;
  await page.getByRole('button', { name: 'Hint' }).first().click();
  await page.locator('.rc-note').waitFor();
  equal('glowing rings', await page.locator('.rc-ring[data-glow]').count(), 1);
});
check('goal: the hints show two stones and their sign', demo('Game', '&level=3&hint=2'), async ({ page }) => {
  equal('stones', await page.locator('.rc-stone[data-glow]').count(), 2);
  equal('signs', await page.locator('.rc-sign[data-state="glow"]').count(), 1);
});
check('nothing happens while the game is paused', demo('Game', '&paused=1'), async (table) => {
  const { page } = table;
  await table.piece('stone-0').click({ force: true });
  await page.locator('.rc-sign').click({ force: true });
  await page.locator('.rc-friend-press').click({ force: true });
  equal('the stone', await table.whereIs('stone-0'), 'dent-0');
  equal('attempts', (await attempts(table)).length, 0);
});

/* ---------- The target ---------- */

const rings = async (page) => page.locator('.rc-ring').evaluateAll((all) => all.map((ring) => Number(/\d+/.exec(ring.getAttribute('aria-label').replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))[0])));
/** A point in a ring, from the widest one inwards. */
async function pointIn({ page }, index, angle = 0.6) {
  const box = await page.locator('.rc-ring').nth(index).boundingBox();
  const inner = (await page.locator('.rc-ring').count()) - 1 > index ? (await page.locator('.rc-ring').nth(index + 1).boundingBox()).width / 2 : 0;
  const away = (box.width / 2 + inner) / 2;
  return { x: box.x + box.width / 2 + Math.cos(angle) * away, y: box.y + box.height / 2 + Math.sin(angle) * away };
}
function waysTo(goal, count, values, from = 0) {
  if (count === 0) return goal === 0 ? [[]] : [];
  return values.flatMap((value, i) => (i < from ? [] : waysTo(goal - value, count - 1, values, i).map((way) => [i, ...way])));
}
const slots = async (page) => page.locator('.rc-sum').first().locator('.rc-slot').count();

check('target: throw with a mouse, a wrong total, and the right one', demo('Target'), async (table) => {
  const { page } = table;
  const values = await rings(page);
  for (const [i, ring] of [0, 2, 3].entries()) {
    const { x, y } = await pointIn(table, ring, i);
    await page.mouse.click(x, y);
  }
  const total = values[0] + values[2] + values[3];
  equal('what was hit', (await page.locator('.rc-hit').allInnerTexts()).map(Number), [values[0], values[2], values[3]]);
  const numbers = (await page.locator('.rc-totals button').allInnerTexts()).map(Number);
  await page.locator('.rc-totals button').nth(numbers.findIndex((value) => value !== total)).click();
  equal('attempts', (await attempts(table)).length, 1);
  await page.locator('.rc-totals button').nth(numbers.indexOf(total)).click();
  await completed(table);
});
for (const [name, rest, options, isTouch] of [['a finger on a phone', '&level=2&lang=ar', PHONE, true], ['two ways with keys', '&level=3&lang=fr', {}, false]]) {
  check(`target: ${name}`, demo('Target', rest), async (table) => {
    const { page } = table;
    const values = await rings(page);
    const goal = Number(latin(await page.locator('.rc-goal').first().innerText()));
    const ways = waysTo(goal, await slots(page), values);
    const wanted = await page.locator('.rc-sum').count();
    for (let k = 0; k < wanted; k++) {
      for (const [i, ring] of ways[k].entries()) {
        if (isTouch) {
          const { x, y } = await pointIn(table, ring, i);
          await page.touchscreen.tap(x, y);
        } else {
          await page.locator('.rc-ring').nth(ring).focus();
          await page.keyboard.press('Enter');
        }
      }
      await page.waitForFunction((count) => document.querySelectorAll('.rc-sum[data-state="found"]').length === count, k + 1);
    }
    await completed(table);
    equal('attempts', (await attempts(table)).length, wanted);
  }, options);
}
check('target: too many points, one arrow comes back, and the same way twice', demo('Target', '&level=3'), async (table) => {
  const { page } = table;
  const [ways, count] = [waysTo(100, 4, await rings(page)), await slots(page)];
  const hit = async (ring, i) => {
    const { x, y } = await pointIn(table, ring, i);
    await page.mouse.click(x, y);
  };
  for (let i = 0; i < count; i++) await hit(3, i);
  await page.locator('.rc-sum[data-state="off"]').waitFor();
  const { x, y } = await pointIn(table, 0);
  await page.mouse.click(x, y);
  equal('no fifth arrow', await page.locator('.rc-shot').count(), count);
  await page.locator('.rc-hit').nth(1).click();
  equal('arrows', await page.locator('.rc-shot').count(), count - 1);
  await page.locator('.rc-controls button').last().click();
  equal('from the beginning', await page.locator('.rc-shot').count(), 0);
  for (const [i, ring] of ways[0].entries()) await hit(ring, i);
  await page.waitForFunction(() => document.querySelectorAll('.rc-sum[data-state="found"]').length === 1);
  for (const [i, ring] of [...ways[0]].reverse().entries()) await hit(ring, i);
  await page.locator('.rc-sum[data-state="off"]').waitFor();
  equal('found', await page.locator('.rc-sum[data-state="found"]').count(), 1);
  equal('attempts: one wrong, one right', (await attempts(table)).length, 2);
});

await runChecks();
