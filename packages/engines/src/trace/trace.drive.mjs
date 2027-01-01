// Follows ways and writes signs with a mouse, with a finger and with keys only, slips off the way,
// scribbles, asks for help, and turns the tablet around.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { signOf } from './sign.ts';

const GAME = 'demo=engines/trace/trace&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
/** The ball glides to the next stroke. */
const REST = 450;

/** Places of a sign on the screen. */
const toScreen = ({ page }, points) =>
  page.evaluate((points) => {
    const { a, d, e, f } = document.querySelector('.tr-touch .tr-drawing').getScreenCTM();
    return points.map(({ x, y }) => ({ x: x * a + e, y: y * d + f }));
  }, points);
/** The points of the way that is on the screen now: its first line is the groove. */
const wayOf = ({ page }) =>
  page.evaluate(() => {
    const line = document.querySelector('.tr-touch .tr-lines path');
    const length = line.getTotalLength();
    return Array.from({ length: 41 }, (_, i) => line.getPointAtLength((length * i) / 40)).map(({ x, y }) => ({ x, y }));
  });
const some = (points, count = 24) => (points.length <= count ? points : Array.from({ length: count }, (_, i) => points[Math.round((i * (points.length - 1)) / (count - 1))]));
const strokesOf = async (table, name) => Promise.all(signOf(name).tracks.map(({ points }) => toScreen(table, some(points))));

async function drawWithMouse({ page }, points) {
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  for (const { x, y } of points) await page.mouse.move(x, y, { steps: 2 });
  await page.mouse.up();
}
async function drawWithFinger(table, points) {
  await table.touch('touchStart', points[0]);
  for (const point of points) await table.touch('touchMove', point);
  await table.touch('touchEnd');
}

const reports = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line)).map((line) => line.replace(/ \(.*/, ''));
const completed = ({ page }) => page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('complete')));
const right = (...questions) => questions.map((question) => `attempt ${question}: correct`);

check('a bee flies home with a mouse', `${GAME}Lines&level=1&signs=wave`, async (table) => {
  await drawWithMouse(table, await toScreen(table, await wayOf(table)));
  await completed(table);
  equal('reports', await reports(table), [...right('stroke-0'), 'complete']);
});

check('a finger writes a capital in two strokes', `${GAME}Capitals&level=2&signs=t`, async (table) => {
  for (const stroke of await strokesOf(table, { alphabet: 'capitals', sign: 'T' })) {
    await drawWithFinger(table, stroke);
    await table.page.waitForTimeout(REST);
  }
  await completed(table);
  equal('reports', await reports(table), [...right('stroke-0', 'stroke-1'), 'complete']);
}, PHONE);

check('two strokes that begin in the same place', `${GAME}Digits&level=1&signs=5`, async (table) => {
  for (const stroke of await strokesOf(table, { alphabet: 'digits', sign: '5' })) {
    await drawWithFinger(table, stroke);
    await table.page.waitForTimeout(REST);
  }
  await completed(table);
  equal('reports', await reports(table), [...right('stroke-0', 'stroke-1'), 'complete']);
}, PHONE);

check('a tap makes the dots of an Arabic letter', `${GAME}Game&level=1&lang=ar&signs=ba`, async (table) => {
  const [bowl, dot] = await strokesOf(table, { alphabet: 'arabic', sign: 'ba' });
  await table.page.touchscreen.tap(bowl[0].x, bowl[0].y);
  await table.page.waitForTimeout(REST);
  equal('a tap is no stroke', await reports(table), []);
  await drawWithFinger(table, bowl);
  await table.page.waitForTimeout(REST);
  await table.page.touchscreen.tap(dot[0].x, dot[0].y);
  await completed(table);
  equal('reports', await reports(table), [...right('stroke-0', 'stroke-1'), 'complete']);
}, PHONE);

check('keys only', `${GAME}Game&level=2&signs=l`, async (table) => {
  const { page } = table;
  for (let i = 0; i < 12 && !(await table.focused()).includes('tr-touch'); i++) await page.keyboard.press('Tab');
  await page.keyboard.down('Enter');
  await completed(table);
  await page.keyboard.up('Enter');
  equal('reports', await reports(table), [...right('stroke-0'), 'complete']);
});

check('who slips off goes on where the ball is', `${GAME}Lines&level=2&signs=wave`, async (table) => {
  const { page } = table;
  const way = await toScreen(table, await wayOf(table));
  await page.mouse.move(way[0].x, way[0].y);
  await page.mouse.down();
  for (const { x, y } of way.slice(0, 16)) await page.mouse.move(x, y, { steps: 2 });
  const { x, y } = way[15];
  await page.mouse.move(x, y + 210, { steps: 12 });
  equal('the slip', await reports(table), ['attempt stroke-0: retry']);
  await page.mouse.up();
  await drawWithMouse(table, way.slice(14));
  await completed(table);
  equal('the last report', (await reports(table)).at(-1), 'complete');
});

check('a scribble leads nowhere', `${GAME}Game&level=1&signs=s`, async (table) => {
  const [stroke] = await strokesOf(table, { alphabet: 'small', sign: 's' });
  const [xs, ys] = [stroke.map(({ x }) => x), stroke.map(({ y }) => y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  await drawWithMouse(table, [stroke[0], ...Array.from({ length: 40 }, (_, i) => ({ x: i % 2 ? left : right, y: top + ((bottom - top) * (i % 9)) / 8 }))]);
  truthy('the scribble was taken for an s', !(await reports(table)).includes('attempt stroke-0: correct'));
});

check('the second hint writes the next stroke', `${GAME}Capitals&level=2&signs=t&hint=2`, async (table) => {
  await table.page.waitForFunction(() => document.querySelector('.tr-touch .tr-drawing').style.getPropertyValue('--shown-0') === '1' && document.querySelector('.tr-touch .tr-drawing').style.getPropertyValue('--left-0') === '0');
  await table.page.waitForTimeout(REST);
  const [, second] = await strokesOf(table, { alphabet: 'capitals', sign: 'T' });
  await drawWithMouse(table, second);
  await completed(table);
  equal('reports', await reports(table), [...right('stroke-1'), 'complete']);
});

check('nothing happens in a pause', `${GAME}Lines&level=1&signs=straight&paused=1`, async (table) => {
  await drawWithMouse(table, await toScreen(table, await wayOf(table)));
  equal('reports', await reports(table), []);
});

check('turning the tablet loses nothing', `${GAME}Game&level=1&signs=l`, async (table) => {
  const [before] = await strokesOf(table, { alphabet: 'small', sign: 'l' });
  await drawWithMouse(table, before.slice(0, 13));
  await table.page.setViewportSize({ width: 768, height: 1024 });
  await table.page.waitForTimeout(400);
  const [after] = await strokesOf(table, { alphabet: 'small', sign: 'l' });
  await drawWithMouse(table, after.slice(11));
  await completed(table);
  equal('reports', await reports(table), [...right('stroke-0'), 'complete']);
});

/** The bar below the game: opens and closes the menu. */
const menu = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.z1-harness-tool')].find(({ title }) => title.toLowerCase().includes('pause')).click());
const left = ({ page }) => page.evaluate(() => document.querySelector('.tr-touch .tr-drawing').style.getPropertyValue('--left-0'));
const said = async (table) => (await table.log()).filter((line) => line.startsWith('say "'));

check('a menu takes the ball out of the hand', `${GAME}Lines&level=1&signs=straight`, async (table) => {
  const { page } = table;
  const way = await toScreen(table, await wayOf(table));
  await page.mouse.move(way[0].x, way[0].y);
  await page.mouse.down();
  for (const { x, y } of way.slice(0, 14)) await page.mouse.move(x, y);
  // The ball is drawn with the next picture, and behind a menu there is none.
  await page.waitForTimeout(200);
  await menu(table);
  await page.waitForSelector('.tr-stage[data-held]');
  const before = await left(table);
  truthy('it has moved', before);
  await page.mouse.move(way[18].x, way[18].y);
  await menu(table);
  await page.waitForSelector('.tr-stage:not([data-held])');
  for (const { x, y } of way.slice(18, 26)) await page.mouse.move(x, y);
  await page.waitForTimeout(100);
  equal('the finger has to take it again', await left(table), before);
  await page.mouse.up();
  await drawWithMouse(table, way.slice(12));
  await completed(table);
});

check('the solution waits behind a menu, and is over in time', `${GAME}Lines&level=3&signs=loops&speed=0.5&reveal=1`, async (table) => {
  const { page } = table;
  await menu(table);
  await page.waitForSelector('.tr-stage[data-held]');
  await page.waitForTimeout(100);
  const before = await left(table);
  await page.waitForTimeout(1200);
  equal('it stands still', await left(table), before);
  await menu(table);
  const needed = await page.evaluate(async () => {
    const since = performance.now();
    while (!document.querySelector('.tr-sign[data-done]') && performance.now() - since < 20_000) await new Promise(requestAnimationFrame);
    return performance.now() - since;
  });
  truthy(`${Math.round(needed)} ms`, needed < 7000);
});

check('a menu right after the last stroke: the name is said once, and the picture has its turn', `${GAME}Game&level=1&signs=l`, async (table) => {
  const { page } = table;
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('say "')));
  const greeted = (await said(table)).length;
  const [stroke] = await strokesOf(table, { alphabet: 'small', sign: 'l' });
  await drawWithMouse(table, stroke);
  await page.waitForSelector('.tr-sign[data-done]');
  await menu(table);
  await page.waitForSelector('.tr-stage[data-held]');
  await menu(table);
  await completed(table);
  await page.waitForTimeout(300);
  equal('names after the last stroke', (await said(table)).length - greeted, 1);
});

check('the second hint leaves the end to the child, and both are heard', `${GAME}Game&level=2&signs=l`, async (table) => {
  const { page } = table;
  const help = () => page.locator('.z1-harness-top button').last().dispatchEvent('click');
  const greeted = (await said(table)).length;
  await help();
  await page.waitForSelector('.tr-hand');
  await help();
  await page.waitForFunction(() => document.querySelector('.tr-ball:not([data-busy])') && document.querySelector('.tr-touch .tr-drawing').style.getPropertyValue('--left-0') !== '');
  await page.waitForTimeout(600);
  equal('nothing is finished yet', await reports(table), []);
  truthy('a hint was silent', (await said(table)).filter((line) => /ball|goes/.test(line)).length === 2 && greeted < 3);
  const [stroke] = await strokesOf(table, { alphabet: 'small', sign: 'l' });
  await drawWithMouse(table, stroke.slice(10));
  await completed(table);
});

check('a finger that waits while the game writes takes the ball when that stands still', `${GAME}Game&level=2&signs=l&speed=0.5`, async (table) => {
  const { page } = table;
  const help = () => page.locator('.z1-harness-top button').last().dispatchEvent('click');
  const [stroke] = await strokesOf(table, { alphabet: 'small', sign: 'l' });
  await help();
  await page.waitForSelector('.tr-hand');
  await help();
  await page.waitForSelector('.tr-ball[data-busy]');
  const rest = stroke.slice(12);
  await page.mouse.move(rest[0].x, rest[0].y);
  await page.mouse.down();
  truthy('the game still writes', await page.locator('.tr-ball[data-busy]').count());
  await page.waitForSelector('.tr-ball:not([data-busy])');
  for (const { x, y } of rest) await page.mouse.move(x, y, { steps: 2 });
  await page.mouse.up();
  await completed(table);
});

check('a finger that waits where the dot comes makes it', `${GAME}Game&level=2&signs=i&speed=0.5`, async (table) => {
  const { page } = table;
  const help = () => page.locator('.z1-harness-top button').last().dispatchEvent('click');
  const [, [dot]] = await strokesOf(table, { alphabet: 'small', sign: 'i' });
  await help();
  await page.waitForSelector('.tr-hand');
  await help();
  await page.waitForSelector('.tr-ball[data-busy]');
  await page.mouse.move(dot.x, dot.y);
  await page.mouse.down();
  await completed(table);
  equal('reports', await reports(table), [...right('stroke-1'), 'complete']);
});

/* ---------- From memory ---------- */

check('a menu lifts the pen', `${GAME}Game&level=3&signs=s`, async (table) => {
  const { page } = table;
  const [stroke] = await strokesOf(table, { alphabet: 'small', sign: 's' });
  const wet = () => page.evaluate(() => [...document.querySelectorAll('.tr-touch .tr-drawing > g')].at(-1).querySelector('path').getAttribute('d'));
  await page.mouse.move(stroke[0].x, stroke[0].y);
  await page.mouse.down();
  for (const { x, y } of stroke.slice(0, 8)) await page.mouse.move(x, y);
  truthy('the line is wet', await wet());
  await menu(table);
  await page.waitForSelector('.tr-stage[data-held]');
  for (const { x, y } of stroke.slice(8)) await page.mouse.move(x, y);
  equal('nothing is written behind the menu', await wet(), '');
  await page.mouse.up();
  equal('nothing was judged', await reports(table), []);
});

check('a sign from memory', `${GAME}Digits&level=3&signs=4`, async (table) => {
  for (const stroke of await strokesOf(table, { alphabet: 'digits', sign: '4' })) await drawWithMouse(table, stroke);
  await completed(table);
  equal('reports', await reports(table), [...right('sign'), 'complete']);
});

check('after two tries in vain comes the groove', `${GAME}Game&level=3&signs=c`, async (table) => {
  const { page } = table;
  const [stroke] = await strokesOf(table, { alphabet: 'small', sign: 'c' });
  const wrong = [stroke[0], { x: stroke[0].x - 60, y: stroke[0].y + 200 }];
  const ready = page.locator('.tr-buttons button').nth(1);
  await drawWithMouse(table, wrong);
  truthy('nothing shows what to do next', await page.locator('.tr-ready[data-asks]').count());
  await ready.click();
  await page.waitForSelector('.tr-touch .tr-start');
  await drawWithMouse(table, wrong);
  await ready.click();
  await page.waitForSelector('.tr-ball');
  truthy('the groove comes without a word', await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.includes('Put your finger on the yellow ball'))));
  truthy('no arrows show the way', await page.locator('[stroke="var(--arrow)"] path').count());
  const [led] = await strokesOf(table, { alphabet: 'small', sign: 'c' });
  await drawWithMouse(table, led);
  await completed(table);
  equal('the last report', (await reports(table)).at(-1), 'complete');
});

check('the Arabic zero is a dot, also in the words of the friend', `${GAME}Digits&level=3&signs=0&lang=ar&numerals=arabic`, async (table) => {
  const { page } = table;
  await page.locator('.tr-touch .tr-drawing').waitFor();
  const { x, y, width, height } = await page.locator('.tr-touch .tr-drawing').boundingBox();
  const ring = Array.from({ length: 25 }, (_, i) => ({ x: x + width / 2 + 60 * Math.cos(i / 4), y: y + height / 2 + 60 * Math.sin(i / 4) }));
  const ready = page.locator('.tr-buttons button').nth(1);
  for (let tries = 0; tries < 2; tries++) {
    await drawWithMouse(table, ring);
    await ready.click();
  }
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.includes('لِنَرْسُمَ نُقْطَة')));
  equal('words about arrows', (await said(table)).filter((line) => line.includes('الْأَسْهُم')), []);
});

check('keys write from memory', `${GAME}Game&level=3&signs=i`, async ({ page, ...table }) => {
  await page.focus('.tr-touch');
  await page.keyboard.down('Enter');
  await completed({ page });
  await page.keyboard.up('Enter');
  equal('reports', await reports(table), [...right('sign'), 'complete']);
});

await runChecks();
