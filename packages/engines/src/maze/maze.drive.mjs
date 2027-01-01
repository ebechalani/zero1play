// Walks through mazes with a mouse, a finger, taps, swipes, the arrow keys and the three orders.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { exits, headingTo, ordersTo, stepFrom, turn, viewOf, wayTo } from './maze.ts';
import { runAlong } from './steer.ts';

const GAME = 'demo=engines/maze/maze&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
const ARROWS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];

/** The maze itself, as the game knows it, and how it lies on the screen. */
async function mazeOf({ page }) {
  const { maze, isTurned } = await page.evaluate(() => {
    const board = document.querySelector('.mz-board');
    let fiber = board[Object.keys(board).find((key) => key.startsWith('__reactFiber'))];
    while (!fiber.memoizedProps?.plan) fiber = fiber.return;
    return { maze: fiber.memoizedProps.maze, isTurned: fiber.memoizedProps.plan.isTurned };
  });
  return { maze, view: viewOf(maze, isTurned) };
}
/** The middle of a place on the screen, in pixels. */
async function middleOf({ page }, view, place) {
  const { x, y } = view.at(place);
  return page.evaluate(([x, y]) => {
    const land = document.querySelector('.mz-land').getBoundingClientRect();
    const size = document.querySelector('.mz-friend').getBoundingClientRect().width;
    return { x: land.x + (x + 0.5) * size, y: land.y + (y + 0.5) * size };
  }, [x, y]);
}
const friendAt = ({ page }) => page.evaluate(() => {
  const { x, y, width, height } = document.querySelector('.mz-friend').getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
});
/** Waits until the friend stands on a place. */
async function arrives(table, view, place) {
  const goal = await middleOf(table, view, place);
  await table.page.waitForFunction(({ x, y }) => {
    const box = document.querySelector('.mz-friend')?.getBoundingClientRect();
    return box && Math.hypot(box.x + box.width / 2 - x, box.y + box.height / 2 - y) < 2;
  }, goal);
}
/** What the player heard: an answer for everything that was collected, for the way and for the goal, and one end. */
async function finished(table, items, kind = 'correct') {
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'));
  const log = (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
  equal('answers', log.map((line) => line.replace(/ \(.*/, '')).toSorted(), [...Array.from({ length: items }, (_, i) => `attempt item-${i}: ${kind}`), `attempt goal: ${kind}`, `attempt way: ${kind}`, 'complete'].toSorted());
}
const angleOf = (page) => page.evaluate(() => Number(/rotate\((-?[\d.]+)/.exec(document.querySelector('.mz-car').style.transform)[1]));
const looks = (page, angle) => page.waitForFunction((wanted) => document.querySelector('.mz-car').style.transform === `rotate(${wanted}deg)`, angle);
/** Gives the orders of the shortest way, each one when the one before is done. */
async function drive(table, maze, view, give) {
  let now = { place: maze.start, heading: maze.heading };
  let angle = await angleOf(table.page);
  for (const order of ordersTo(maze, { place: maze.start })) {
    await give(order);
    if (order === 'forward') {
      now = { ...now, place: stepFrom(maze, now.place, now.heading, true) };
      if (now.place !== maze.goal) await arrives(table, view, now.place);
    } else {
      const by = order === 'left' ? -1 : 1;
      now = { ...now, heading: turn(now.heading, by) };
      await looks(table.page, (angle += by * 90));
    }
  }
}
const press = (page, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true }).dispatchEvent('click');

check('the mouse takes the friend along', `${GAME}Garden&level=2&round=1`, async (table) => {
  const { maze, view } = await mazeOf(table);
  const from = await middleOf(table, view, maze.start);
  await table.page.mouse.move(from.x, from.y);
  await table.page.mouse.down();
  for (const place of wayTo(maze, { place: maze.start })) {
    const { x, y } = await middleOf(table, view, place);
    await table.page.mouse.move(x, y, { steps: 2 });
    if (maze.items.includes(place)) await arrives(table, view, place);
  }
  await finished(table, maze.items.length);
  await table.page.mouse.up();
});

check('a finger takes the friend along on a phone', `${GAME}Reef&level=2&round=1&lang=ar`, async (table) => {
  const { maze, view } = await mazeOf(table);
  equal('the maze stands upright', view.cols < view.rows, true);
  await table.touch('touchStart', await middleOf(table, view, maze.start));
  for (const place of wayTo(maze, { place: maze.start })) {
    await table.touch('touchMove', await middleOf(table, view, place));
    await table.page.waitForTimeout(60);
    if (maze.items.includes(place)) await arrives(table, view, place);
  }
  await finished(table, maze.items.length);
  await table.touch('touchEnd');
}, PHONE);

check('taps lead from corner to corner', `${GAME}Blocks&level=1`, async (table) => {
  const { maze, view } = await mazeOf(table);
  const way = [maze.start, ...wayTo(maze, { place: maze.start })];
  // Only where the way turns, and at its end.
  const stops = way.filter((place, i) => i > 0 && (i === way.length - 1 || headingTo(maze, way[i - 1], place) !== headingTo(maze, place, way[i + 1])));
  for (const place of stops) {
    const { x, y } = await middleOf(table, view, place);
    await table.page.touchscreen.tap(x, y);
    if (place !== maze.goal) await arrives(table, view, place);
  }
  await finished(table, 0);
}, PHONE);

check('a swipe runs along a corridor and around its corners', `${GAME}Garden&level=1`, async (table) => {
  const { maze, view } = await mazeOf(table);
  const heading = exits(maze, maze.start)[0];
  const last = runAlong(maze, maze.start, heading, true).at(-1);
  const far = view.at(maze.start).x < view.cols / 2 ? maze.cols * maze.rows - 1 : 0;
  const from = await middleOf(table, view, far === maze.start ? maze.goal : far);
  const [dx, dy] = [[0, -60], [60, 0], [0, 60], [-60, 0]][view.heading(heading)];
  await table.swipe(from, { x: from.x + dx, y: from.y + dy });
  await arrives(table, view, last);
}, PHONE);

check('only the arrow keys', `${GAME}Garden&level=3&round=1&speed=2`, async (table) => {
  const { maze, view } = await mazeOf(table);
  let from = maze.start;
  for (const place of wayTo(maze, { place: maze.start })) {
    await table.page.keyboard.press(ARROWS[view.heading(headingTo(maze, from, place))]);
    if (place !== maze.goal) await arrives(table, view, place);
    from = place;
  }
  await finished(table, maze.items.length);
});

check('arrow keys that are pressed quicker than the friend walks', `${GAME}Garden&level=2&round=1`, async (table) => {
  const { maze, view } = await mazeOf(table);
  let from = maze.start;
  const way = wayTo(maze, { place: maze.start }).slice(0, 3);
  for (const place of way) {
    await table.page.keyboard.press(ARROWS[view.heading(headingTo(maze, from, place))]);
    from = place;
  }
  await arrives(table, view, way.at(-1));
});

check('a quick finger draws the way, and the friend walks it and gets everything', `${GAME}Garden&level=2&round=3`, async (table) => {
  const { maze, view } = await mazeOf(table);
  await table.touch('touchStart', await middleOf(table, view, maze.start));
  for (const place of wayTo(maze, { place: maze.start })) await table.touch('touchMove', await middleOf(table, view, place));
  await finished(table, maze.items.length);
  await table.touch('touchEnd');
}, PHONE);

check('in Arabic nothing lies on top of the maze', `${GAME}Night&level=3&lang=ar`, async (table) => {
  const [board, lantern] = [await table.page.locator('.mz-board').boundingBox(), await table.page.locator('.mz-lantern').boundingBox()];
  truthy('the lantern stands beside the board', lantern.x >= board.x + board.width || lantern.y >= board.y + board.height);
});

check('a wall stops the friend and nothing else happens', `${GAME}Garden&level=1`, async (table) => {
  const { maze, view } = await mazeOf(table);
  const shut = [0, 1, 2, 3].find((heading) => !exits(maze, maze.start).includes(heading));
  await table.page.keyboard.press(ARROWS[view.heading(shut)]);
  await table.page.waitForFunction(() => document.querySelector('.z1-harness-log').textContent.includes('wall'));
  await arrives(table, view, maze.start);
  equal('answers', (await table.log()).filter((line) => line.startsWith('attempt')), []);
});

check('the gate waits until everything is collected', `${GAME}Garden&level=2&round=1&speed=3`, async (table) => {
  const { maze, view } = await mazeOf(table);
  const door = exits(maze, maze.goal)[0];
  const outside = maze.goal + [-maze.cols, 1, maze.cols, -1][door];
  let from = maze.start;
  for (const place of wayTo({ ...maze, items: [], goal: outside }, { place: maze.start })) {
    await table.page.keyboard.press(ARROWS[view.heading(headingTo(maze, from, place))]);
    await arrives(table, view, place);
    from = place;
  }
  equal('collected on the way', await table.page.locator('.mz-item[data-taken]').count() < maze.items.length, true);
  await table.page.keyboard.press(ARROWS[view.heading(turn(door, 2))]);
  await table.page.waitForFunction(() => document.querySelector('.z1-harness-log').textContent.includes('collect everything'));
  await arrives(table, view, outside);
});

check('the voice gets the vowel marks of Arabic also where the page leaves them out', `${GAME}Garden&level=2&round=1&speed=3&lang=ar`, async (table) => {
  const { page } = table;
  // A browser that cannot put the marks where they belong.
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
      draw.call(this, text, x, text === 'لِ' ? y - 12 : y);
    };
  });
  await page.reload();
  await page.locator('.mz-friend').waitFor();
  // The friend pops up, and is measured below.
  await page.waitForFunction(() => document.getAnimations().every((one) => one.effect?.getTiming().iterations === Infinity || one.playState !== 'running'));
  const { maze, view } = await mazeOf(table);
  let from = maze.start;
  for (const place of wayTo({ ...maze, items: [] }, { place: maze.start }).slice(0, -1)) {
    await page.keyboard.press(ARROWS[view.heading(headingTo(maze, from, place))]);
    await arrives(table, view, place);
    from = place;
  }
  await page.keyboard.press(ARROWS[view.heading(headingTo(maze, from, maze.goal))]);
  const line = await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].find((line) => line.textContent.startsWith('say "'))?.textContent);
  const words = await line.jsonValue();
  truthy(`without marks: ${words}`, /\p{M}/u.test(words));
  truthy('the page has no marks', !/\p{M}/u.test(await page.locator('.z1-harness-guide').innerText()));
});

check('three orders with the mouse', `${GAME}Turns&level=2&round=1&speed=2`, async (table) => {
  const { maze, view } = await mazeOf(table);
  await drive(table, maze, view, (order) => table.page.locator(`[data-order="${order}"]`).click());
  await finished(table, maze.items.length);
});

check('three orders with keys only', `${GAME}Turns&level=1&lang=fr`, async (table) => {
  const { maze, view } = await mazeOf(table);
  const keys = { forward: 'ArrowUp', left: 'ArrowLeft', right: 'ArrowRight' };
  await drive(table, maze, view, (order) => table.page.keyboard.press(keys[order]));
  await finished(table, 0);
});

check('four quick orders are all remembered, and a tap on the board shows the buttons', `${GAME}Turns&level=1`, async (table) => {
  const { maze } = await mazeOf(table);
  const before = await angleOf(table.page);
  for (let i = 0; i < 4; i++) await table.page.locator('[data-order="right"]').dispatchEvent('click');
  await looks(table.page, before + 360);
  equal('no button glows', await table.page.locator('[data-order][data-glow]').count(), 0);
  const { x, y } = await friendAt(table);
  await table.page.mouse.click(x, y);
  await table.page.waitForSelector(`[data-order="${ordersTo(maze, { place: maze.start })[0]}"][data-glow]`);
});

check('the lantern shows everything for a moment, then it needs steps', `${GAME}Night&level=2&round=1`, async (table) => {
  const lantern = table.page.locator('.mz-lantern');
  // It begins with a look at everything.
  await table.page.waitForSelector('.mz-dusk:not([data-lit])');
  await lantern.click();
  await table.page.waitForSelector('.mz-dusk[data-lit]');
  await table.page.waitForSelector('.mz-dusk:not([data-lit])');
  equal('empty', await lantern.getAttribute('data-empty') !== null, true);
  await lantern.click();
  equal('still dark', await table.page.locator('.mz-dusk[data-lit]').count(), 0);
});

check('a hint shows the next steps and a pause stops everything', `${GAME}Garden&level=3&round=1`, async (table) => {
  const { maze, view } = await mazeOf(table);
  const way = wayTo(maze, { place: maze.start });
  await press(table.page, 'Hint');
  await table.page.waitForSelector('.mz-dot');
  const first = await table.page.locator('.mz-dot').count();
  truthy(`${first} dots`, first >= 1 && first <= 4);
  await press(table.page, 'Pause');
  await table.page.keyboard.press(ARROWS[view.heading(headingTo(maze, maze.start, way[0]))]);
  await table.page.waitForTimeout(500);
  const [here, start] = [await friendAt(table), await middleOf(table, view, maze.start)];
  truthy('the friend walked in a pause', Math.hypot(here.x - start.x, here.y - start.y) < 2);
});

check('the answer walks to the goal', `${GAME}Night&level=3&round=1&reveal=1`, async (table) => {
  await table.page.waitForSelector('.mz-board[data-won]');
  equal('no answers of its own', (await table.log()).filter((line) => /^(attempt|complete)/.test(line)), []);
});

/** Where the friend is right now. */
const place = ({ page }) => page.evaluate(() => document.querySelector('.mz-friend').style.transform);

check('the answer stands still behind the menu, and is over in time', `${GAME}Garden&level=3&round=3&speed=0.5`, async (table) => {
  const { page } = table;
  const from = await place(table);
  await press(page, 'Show answer');
  await page.waitForFunction((from) => document.querySelector('.mz-friend').style.transform !== from, from);
  await press(page, 'Pause');
  const at = await place(table);
  await page.waitForTimeout(1500);
  equal('behind the menu', await place(table), at);
  // Counted in the page from the moment when the friend may walk again. Two long breaks of a busy computer are forgiven.
  const took = await page.evaluate(() => new Promise((done) => {
    [...document.querySelectorAll('.z1-harness-bar button')].find((button) => button.getAttribute('aria-label') === 'Pause').click();
    const times = [performance.now()];
    const look = () => {
      times.push(performance.now());
      if (!document.querySelector('.mz-board[data-won]')) return requestAnimationFrame(look);
      const breaks = times.slice(1).map((time, i) => time - times[i]).sort((a, b) => b - a);
      done(times.at(-1) - times[0] - breaks[0] - (breaks[1] ?? 0));
    };
    look();
  }));
  truthy(`it took ${Math.round(took)} ms`, took < 6300);
});

check('a hint says what to do', `${GAME}Garden&level=2&hint=1`, async (table) => {
  await table.page.waitForFunction(() => document.querySelector('.z1-harness-log').textContent.includes('say "Follow the dots!"'));
});
check('a hint for the driver says the order that helps', `${GAME}Turns&level=2&hint=1`, async (table) => {
  const { maze } = await mazeOf(table);
  const name = { forward: 'Forward', left: 'Turn left', right: 'Turn right' }[ordersTo(maze, { place: maze.start })[0]];
  await table.page.waitForFunction((name) => document.querySelector('.z1-harness-log').textContent.includes(`say "${name}"`), name);
  equal('it glows', await table.page.locator('[data-order][data-glow]').count(), 1);
});

await runChecks();
