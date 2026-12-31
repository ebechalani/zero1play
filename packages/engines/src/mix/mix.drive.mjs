// Mixes paint and light in a real browser, with a mouse, a finger and keys: node packages/engines/src/mix/mix.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/mix/mix&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/* ---------- What a child can see ---------- */

const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete)/.test(line)).map((line) => line.replace(/ \(.*/, ''));
const logged = ({ page }, line, times = 1) =>
  page.waitForFunction(([line, times]) => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent.startsWith(line)).length >= times, [line, times]);
const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
const tube = ({ page }, paint) => page.locator(`[data-tube=${paint}]`);
const tally = ({ page }, paint) => page.locator(`[data-paint=${paint}] .mix-tally`);
const dish = ({ page }) => page.locator('.mix-dish');
const drops = ({ page }) => page.locator('.mix-wells [data-full]').count();
const holds = ({ page }, count) => page.waitForFunction((count) => document.querySelectorAll('.mix-wells [data-full]').length === count, count);
const wanted = ({ page }) => page.locator('.mix-wanted').first().textContent();
/** What the chameleon says about its colour. */
const verdict = ({ page }) => page.locator('.mix-bubble:not([data-dream]) em');
/** What the chameleon thinks: puzzled, hopeful, delighted. */
const mood = ({ page }, mood) => page.locator(`.mix-friend[data-mood=${mood}]`).waitFor();
const RECIPES = { orange: ['red', 'yellow'], green: ['yellow', 'blue'], purple: ['red', 'blue'] };
/** A pixel in the middle of the paint. */
const paintAt = ({ page }, x = 0.5, y = 0.5) => page.evaluate(([x, y]) => {
  const canvas = document.querySelector('.mix-palette canvas');
  return [...canvas.getContext('2d').getImageData(Math.floor(canvas.width * x), Math.floor(canvas.height * y), 1, 1).data];
}, [x, y]);

/* ---------- Paint ---------- */

check('two drops and a tap on the palette, with a mouse', demo('Game'), async (table) => {
  const recipe = RECIPES[await wanted(table)];
  for (const paint of recipe) await tube(table, paint).click();
  await holds(table, 2);
  await dish(table).click();
  await logged(table, 'complete');
  equal('the reports', await reports(table), ['attempt color: correct', 'solved', 'complete']);
  equal('nothing lies on the palette', (await paintAt(table))[3], 255);
});

check('the wrong pair is heard, and the next touch starts anew', demo('Game'), async (table) => {
  const goal = await wanted(table);
  const recipe = RECIPES[goal];
  const other = ['red', 'yellow', 'blue'].find((paint) => !recipe.includes(paint));
  await tube(table, recipe[0]).click();
  await tube(table, other).click();
  // A third one does not fit. The spoon calls.
  await tube(table, recipe[1]).click();
  equal('drops', await drops(table), 2);
  await dish(table).click();
  await mood(table, 'puzzled');
  await logged(table, 'attempt color: retry');
  for (const [i, paint] of recipe.entries()) {
    await tube(table, paint).click();
    await holds(table, i + 1);
  }
  await dish(table).click();
  await logged(table, 'complete');
});

check('taking a wrong drop away is no second mistake', demo('Game'), async (table) => {
  const recipe = RECIPES[await wanted(table)];
  const other = ['red', 'yellow', 'blue'].find((paint) => !recipe.includes(paint));
  await tube(table, recipe[0]).click();
  await tube(table, other).click();
  await holds(table, 2);
  await dish(table).click();
  await logged(table, 'attempt color: retry');
  await tally(table, recipe[0]).click();
  await holds(table, 1);
  await table.page.waitForFunction((other) => document.querySelector('.mix-bubble b')?.textContent === other, other);
  equal('the reports', await reports(table), ['attempt color: retry']);
});

check('one quick pull with the mouse is enough for the spoon', demo('Game'), async (table) => {
  const { mouse } = table.page;
  for (const paint of RECIPES[await wanted(table)]) await tube(table, paint).click();
  await holds(table, 2);
  const { x, y, width, height } = await dish(table).boundingBox();
  await mouse.move(x + width * 0.8, y + height * 0.5);
  await mouse.down();
  await mouse.move(x + width * 0.2, y + height * 0.6);
  await mouse.up();
  await logged(table, 'complete');
});

check('a finger goes around in the paint', demo('Game'), async (table) => {
  const recipe = RECIPES[await wanted(table)];
  for (const paint of recipe) await table.tap(tube(table, paint));
  await holds(table, 2);
  const { x, y, width, height } = await dish(table).boundingBox();
  const at = (angle) => ({ x: x + width / 2 + Math.cos(angle) * width * 0.28, y: y + height / 2 + Math.sin(angle) * height * 0.28 });
  await table.touch('touchStart', at(0));
  for (let angle = 0.3; angle < 8; angle += 0.3) await table.touch('touchMove', at(angle));
  await table.touch('touchEnd');
  await logged(table, 'complete');
}, PHONE);

check('ten quick taps never overfill the palette, and the sponge cleans it', demo('Game', '&level=2'), async (table) => {
  for (let i = 0; i < 10; i++) await table.tap(tube(table, 'white'));
  equal('drops', await drops(table), 6);
  await table.tap(dish(table));
  await mood(table, 'puzzled');
  await table.tap(tube(table, 'white'));
  await table.page.locator('.mix-sponge[data-calls]').waitFor();
  await table.tap(table.page.locator('.mix-sponge'));
  await holds(table, 0);
  await table.page.waitForTimeout(500);
  equal('the palette', (await paintAt(table))[3], 0);
}, PHONE);

check('a drop too much is taken away again', demo('Game', '&level=2'), async (table) => {
  await tube(table, 'yellow').click();
  await tube(table, 'white').click();
  await dish(table).click();
  await verdict(table).waitFor();
  await tally(table, 'white').click();
  await holds(table, 1);
  await table.page.waitForFunction(() => document.querySelector('.mix-bubble b')?.textContent === 'yellow');
  await tally(table, 'yellow').click();
  await holds(table, 0);
  equal('nobody says anything about an empty palette', await verdict(table).count(), 0);
});

check('wiping while drops fall leaves nothing behind', demo('Game', '&level=2&speed=0.5'), async (table) => {
  await tube(table, 'red').click();
  await tube(table, 'blue').click();
  await table.page.locator('.mix-sponge').click();
  await table.page.waitForTimeout(1500);
  equal('drops', await drops(table), 0);
  equal('the palette', [(await paintAt(table))[3], (await paintAt(table, 0.4, 0.62))[3]], [0, 0]);
});

check('two hints lead to the colour, with keys only', demo('Game', '&level=3&round=3'), async (table) => {
  const { page } = table;
  // A muddle first, so that something has to go again.
  await tube(table, 'red').focus();
  await page.keyboard.press('Enter');
  await tube(table, 'yellow').focus();
  await page.keyboard.press('Space');
  await dish(table).focus();
  await page.keyboard.press('Enter');
  await verdict(table).waitFor();
  await tool(table, 'Hint').click();
  await tool(table, 'Hint').click();
  await page.locator('.mix-wells [data-wanted]').first().waitFor();
  for (let i = 0; i < 16; i++) {
    const less = page.locator('.mix-tally[data-less]');
    const more = page.locator('.mix-tube[data-more]');
    const next = (await less.count()) ? less : (await more.count()) ? more : null;
    if (!next) break;
    await next.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
  }
  if (!(await log(table, 'solved'))) {
    await dish(table).focus();
    await page.keyboard.press('Enter');
  }
  await logged(table, 'complete');
});
const log = async (table, line) => (await table.log()).some((text) => text.startsWith(line));

check('the solution mixes the right colour', demo('Game', '&level=3&round=5&reveal=1&speed=2'), async (table) => {
  await mood(table, 'delighted');
  truthy('something is missing', (await drops(table)) > 2);
  equal('nothing is reported', (await reports(table)).filter((line) => line.startsWith('attempt')), []);
});

check('the stage turns in the middle, and the paint is still there', demo('Game', '&level=2'), async (table) => {
  await table.tap(tube(table, 'red'));
  await table.tap(tube(table, 'blue'));
  await table.tap(dish(table));
  await verdict(table).waitFor().catch(() => {});
  const before = await paintAt(table);
  await table.page.setViewportSize({ width: 844, height: 390 });
  await table.page.waitForTimeout(400);
  const after = await paintAt(table);
  truthy(`another colour: ${before} ${after}`, before.every((value, i) => Math.abs(value - after[i]) < 25));
}, PHONE);

check('while a menu is open nothing happens, and a mixture that is ready waits', demo('Game', '&speed=0.25'), async (table) => {
  const recipe = RECIPES[await wanted(table)];
  for (const paint of recipe) await tube(table, paint).click();
  await holds(table, 2);
  await dish(table).click();
  await tool(table, 'Pause').click();
  await tube(table, 'red').click({ force: true });
  await table.page.waitForTimeout(4800);
  equal('reports', await reports(table), []);
  await tool(table, 'Pause').click();
  await logged(table, 'complete');
});

/* ---------- Light ---------- */

const lamp = ({ page }, name) => page.locator(`[data-lamp=${name}]`);
const step = ({ page }, name, way) => page.locator('.mix-lamp-place', { has: page.locator(`[data-lamp=${name}]`) }).locator(`[data-step=${way}]`);

check('three lamps make white', demo('Light', '&round=4'), async (table) => {
  equal('the ball', await wanted(table), 'white');
  for (const name of ['red', 'green', 'blue']) await lamp(table, name).click();
  await logged(table, 'complete');
  equal('the reports', await reports(table), ['attempt red: correct', 'attempt green: correct', 'attempt blue: correct', 'solved', 'complete']);
});

check('a lamp that is not needed goes on and off again, with a finger', demo('Light', '&round=1'), async (table) => {
  const uses = { yellow: ['red', 'green'], turquoise: ['green', 'blue'], pink: ['red', 'blue'] }[await wanted(table)];
  const other = ['red', 'green', 'blue'].find((name) => !uses.includes(name));
  await table.tap(lamp(table, other));
  await table.tap(lamp(table, other));
  for (const name of uses) await table.tap(lamp(table, name));
  await logged(table, 'complete');
  truthy('the second thought is not counted', (await reports(table)).includes(`attempt ${other}: retry`));
}, PHONE);

for (const level of [2, 3]) {
  check(`hints lead to every lamp at level ${level}, with keys`, demo('Light', `&level=${level}&round=2`), async (table) => {
    const { page } = table;
    await tool(table, 'Hint').click();
    for (let i = 0; i < 16 && !(await log(table, 'solved')); i++) {
      await page.locator('.mix-step[data-calls]').first().focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(80);
    }
    await logged(table, 'complete');
  });
}

check('more than the brightest is off again', demo('Light', '&level=2'), async (table) => {
  const { page } = table;
  for (let i = 0; i < 3; i++) await step(table, 'green', 'brighter').click();
  // A button that has no more to do still takes a touch.
  await step(table, 'green', 'brighter').click({ force: true });
  equal('the brightest', await lamp(table, 'green').getAttribute('aria-label'), 'Spotlight: green, 3');
  await lamp(table, 'green').click();
  equal('off', await lamp(table, 'green').getAttribute('aria-label'), 'Spotlight: green, 0');
  await step(table, 'green', 'dimmer').click({ force: true });
  equal('still off', await lamp(table, 'green').getAttribute('aria-label'), 'Spotlight: green, 0');
  equal('nobody speaks in the dark', await page.locator('.mix-bubble').count(), 0);
});

check('the solution sets all lamps', demo('Light', '&level=3&reveal=1&speed=2'), async (table) => mood(table, 'delighted'));

await runChecks();
