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

/* ---------- From memory ---------- */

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
  const [led] = await strokesOf(table, { alphabet: 'small', sign: 'c' });
  await drawWithMouse(table, led);
  await completed(table);
  equal('the last report', (await reports(table)).at(-1), 'complete');
});

check('keys write from memory', `${GAME}Game&level=3&signs=i`, async ({ page, ...table }) => {
  await page.focus('.tr-touch');
  await page.keyboard.down('Enter');
  await completed({ page });
  await page.keyboard.up('Enter');
  equal('reports', await reports(table), [...right('sign'), 'complete']);
});

await runChecks();
