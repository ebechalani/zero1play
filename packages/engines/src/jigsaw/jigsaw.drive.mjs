// Puts a puzzle together with a mouse, a finger and keys only, and slides a picture right.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { isSolved, pushed, search } from './slide.ts';

const GAME = 'demo=engines/jigsaw/jigsaw&seed=3&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const reports = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const completed = (page) => page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'), null, { timeout: 15_000 });
const endedOnce = async (table) => {
  await completed(table.page);
  const lines = await reports(table);
  equal('the end', lines.filter((line) => line === 'complete').length, 1);
  truthy(`a report was ignored: ${lines.join(' | ')}`, !lines.some((line) => line.startsWith('ignored')));
  return lines;
};

/* ---------- Pieces ---------- */

const loose = (page) => page.locator('.jig-home [data-piece]').evaluateAll((pieces) => pieces.map(({ dataset }) => dataset.piece));
const home = (id) => id.replace('piece', 'place');
/** The whole picture. More pieces can come when one has left, and after the end the next round follows. */
async function putTogether(table, put) {
  await table.page.locator('.jig-home canvas').first().waitFor();
  const count = await table.page.locator('.jig-place').count();
  for (let i = 0; i < count; i++) {
    const [id] = await loose(table.page);
    await put(id);
    await table.page.waitForFunction((id) => document.querySelector(`[data-piece="${id}"]`)?.closest('[data-target]'), id);
  }
  return count;
}

check('pieces with the mouse', `${GAME}Game&level=2`, async (table) => {
  const count = await putTogether(table, async (id) => table.mouse(await table.at(table.piece(id)), await table.at(table.target(home(id)))));
  equal('pieces', count, 9);
  const lines = await endedOnce(table);
  equal('questions', lines.length, 10);
});

check('pieces with a finger, more come when one has left', `${GAME}Game&level=3&lang=ar`, async (table) => {
  await table.page.locator('.jig-waiting').waitFor();
  const count = await putTogether(table, async (id) => table.swipe(await table.at(table.piece(id)), await table.at(table.target(home(id)))));
  equal('the sign at the end', await table.page.locator('.jig-waiting').count(), 0);
  truthy(`only ${count} pieces`, count >= 12);
  await endedOnce(table);
}, PHONE);

check('pieces with two taps', `${GAME}Things&level=1&tap=1`, async (table) => {
  await putTogether(table, async (id) => {
    await table.tap(table.piece(id));
    await table.tap(table.target(home(id)));
  });
  await endedOnce(table);
}, PHONE);

check('pieces with keys only', `${GAME}Game&level=1`, async (table) => {
  const { page } = table;
  await putTogether(table, async (id) => {
    await table.piece(id).focus();
    await page.keyboard.press('Enter');
    for (let i = 0; i < 12; i++) {
      if (await page.evaluate((id) => document.activeElement?.dataset.target === id || document.activeElement?.closest('[data-target]')?.dataset.target === id, home(id))) break;
      await page.keyboard.press('Tab');
    }
    await page.keyboard.press('Enter');
  });
  await endedOnce(table);
});

check('a wrong place, and a place just beside', `${GAME}Game&level=2`, async (table) => {
  const { page } = table;
  const [id] = await loose(page);
  const own = await table.at(table.target(home(id)));
  const other = await page.locator('.jig-place').evaluateAll((places, own) => {
    const middles = places.map((place) => place.getBoundingClientRect()).map(({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 }));
    return middles.toSorted((a, b) => Math.hypot(b.x - own.x, b.y - own.y) - Math.hypot(a.x - own.x, a.y - own.y))[0];
  }, own);
  await table.mouse(await table.at(table.piece(id)), other);
  await table.settled();
  equal('a wrong place', await table.whereIs(id), null);
  truthy('the mistake was not reported', (await reports(table)).length === 1);
  const { width, height } = await table.target(home(id)).boundingBox();
  const aside = own.x < other.x ? 1 : -1;
  await table.mouse(await table.at(table.piece(id)), { x: own.x + aside * Math.min(width, height) * 0.54, y: own.y });
  await table.settled();
  equal('a place just beside', await table.whereIs(id), home(id));
});

/* ---------- Tiles ---------- */

const read = (page) =>
  page.locator('.jig-tile').evaluateAll((tiles) => {
    const places = tiles.map((tile) => [Number(tile.style.getPropertyValue('--row')), Number(tile.style.getPropertyValue('--col')), Number(tile.dataset.tile)]);
    const cols = Math.max(...places.map(([, col]) => col)) + 1;
    const board = Array.from({ length: tiles.length + 1 }, () => 0);
    for (const [row, col, tile] of places) board[row * cols + col] = tile;
    return { board, cols };
  });
/** Until the mixing has been shown. */
async function mixed(page) {
  let before = '';
  await page.waitForFunction(() => document.querySelector('.jig-tile canvas'));
  await page.waitForTimeout(1200);
  for (let same = 0; same < 3; ) {
    const now = JSON.stringify(await read(page));
    same = now === before && !isSolved((await read(page)).board) ? same + 1 : 0;
    before = now;
    await page.waitForTimeout(250);
  }
}
const tile = (page, n) => page.locator(`.jig-tile[data-tile="${n}"]`);
async function solve(page, slide) {
  const { board, cols } = await read(page);
  const way = search(board, cols, 400_000);
  truthy('there is no way home', way);
  for (const n of way) {
    const now = await read(page);
    const place = now.board.indexOf(n);
    const hole = now.board.indexOf(0);
    await slide(n, { x: (hole % cols) - (place % cols), y: Math.floor(hole / cols) - Math.floor(place / cols) });
    await page.waitForFunction(([n, hole, cols]) => {
      const { style } = document.querySelector(`.jig-tile[data-tile="${n}"]`);
      return Number(style.getPropertyValue('--row')) * cols + Number(style.getPropertyValue('--col')) === hole;
    }, [n, hole, cols]);
    // The tile is still on its way.
    await page.waitForTimeout(260);
  }
}

check('tiles with clicks', `${GAME}Slide&level=1`, async (table) => {
  const { page } = table;
  await mixed(page);
  await solve(page, async (n) => {
    const { x, y } = await table.at(tile(page, n));
    await page.mouse.click(x, y);
  });
  equal('reports', (await endedOnce(table)).length, 3);
});

check('tiles pulled with a finger, in Arabic', `${GAME}SlideThings&level=2&lang=ar`, async (table) => {
  const { page } = table;
  await mixed(page);
  await solve(page, async (n, { x, y }) => {
    const from = await table.at(tile(page, n));
    const { width, height } = await tile(page, n).boundingBox();
    await table.swipe(from, { x: from.x + x * width * 0.6, y: from.y + y * height * 0.6 }, 6);
  });
  await endedOnce(table);
}, PHONE);

check('tiles with arrow keys, and a tile that is stuck', `${GAME}Slide&level=1`, async (table) => {
  const { page } = table;
  await mixed(page);
  const { board, cols } = await read(page);
  const stuck = board.find((n) => n > 0 && pushed(board, cols, n).length === 0);
  await page.mouse.click(...Object.values(await table.at(tile(page, stuck))));
  equal('the board', (await read(page)).board, board);
  // Pulled away from the empty place, it shakes its head, too.
  const from = await table.at(tile(page, stuck));
  await table.mouse(from, { x: from.x, y: from.y + 60 });
  equal('the board after pulling', (await read(page)).board, board);
  equal('a stuck tile is no mistake', (await reports(table)).length, 0);
  await page.locator('.jig-tile[tabindex="0"]').first().focus();
  await solve(page, async (n, { x, y }) => page.keyboard.press(x > 0 ? 'ArrowRight' : x < 0 ? 'ArrowLeft' : y > 0 ? 'ArrowDown' : 'ArrowUp'));
  await endedOnce(table);
});

check('a hint shows one good step, and the next hints every step', `${GAME}Slide&level=2&hint=1`, async (table) => {
  const { page } = table;
  await page.locator('.jig-tile canvas').first().waitFor();
  const shown = () => page.locator('.jig-tile[data-hint]').evaluateAll((tiles) => tiles.map(({ dataset }) => Number(dataset.tile)));
  const { board, cols } = await read(page);
  const before = search(board, cols, 400_000).length;
  const [good] = await shown();
  await page.mouse.click(...Object.values(await table.at(tile(page, good))));
  equal('after the step', await shown(), []);
  equal('moves that are left', search((await read(page)).board, cols, 400_000).length, before - 1);
});

check('a pause holds everything', `${GAME}Slide&level=1&reduced=1&paused=1`, async (table) => {
  const { page } = table;
  await page.waitForFunction(() => document.querySelector('.jig-tile canvas'));
  const { board, cols } = await read(page);
  const free = board.find((n) => n > 0 && pushed(board, cols, n).length > 0);
  const { x, y } = await table.at(tile(page, free));
  await page.mouse.click(x, y);
  equal('the board', (await read(page)).board, board);
});

await runChecks();
