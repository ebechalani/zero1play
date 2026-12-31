// Plays matches and puzzles in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/draughts/draughts.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/draughts/draughts&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
/** A dark square by its name. They are numbered row by row. */
const square = ({ page }, name, size = 8) => page.locator(`button[data-place="${(size - Number(name[1])) * (size / 2) + Math.floor('abcdefgh'.indexOf(name[0]) / 2)}"]`);
const open = ({ page }) => page.waitForFunction(() => document.querySelector('.dr-board[data-open]'));
/** Plays moves such as `c3-e5-g7`, one after the other. */
const play = async (table, moves, { size = 8, press = (locator) => locator.click() } = {}) => {
  for (const move of moves.split(' ')) {
    await open(table);
    for (const name of move.split('-')) await press(square(table, name, size));
  }
};
const beside = ({ page }) => page.getByRole('switch').click();
const tool = ({ page }, name) => page.getByRole('button', { name, exact: true });
const hint = ({ page }) => page.locator('.z1-harness-bar button').first().click();
const label = (table, name, size) => square(table, name, size).getAttribute('aria-label');
const becomes = async (table, name, should, size) => {
  const place = await square(table, name, size).getAttribute('data-place');
  await table.page.waitForFunction(([place, should]) => document.querySelector(`button[data-place="${place}"]`).getAttribute('aria-label').startsWith(should), [place, `${name}: ${should}`]);
};
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = ({ page }, report) => page.waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report);
const said = ({ page }, text) => page.locator('.dr-says', { hasText: text }).waitFor();
/** Plays whatever is allowed until the match is over: always the first piece that can move, and the first square for it. */
const playToTheEnd = async ({ page }) => {
  for (let taps = 0; taps < 600; taps++) {
    const isOver = await page.evaluate(() => {
      // The words at the end may be gone again before a busy computer looks.
      if (document.querySelector('.mt-says') || [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete')) return true;
      if (!document.querySelector('.dr-board[data-open]')) return false;
      const marks = [...document.querySelectorAll('.dr-square')];
      const buttons = [...document.querySelectorAll('.dr-place')];
      const target = marks.findIndex((mark) => mark.dataset.target);
      const at = target >= 0 ? target : buttons.findIndex((button) => button.getAttribute('aria-label').includes('a move is possible'));
      buttons[at]?.click();
      return false;
    });
    if (isOver) return;
    await page.waitForTimeout(30);
  }
  throw new Error('The match never ended');
};

check('two children play a whole match with the mouse', demo('Game', '&level=2&speed=4'), async (table) => {
  await beside(table);
  await playToTheEnd(table);
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt played: correct', 'attempt not-lost: correct', 'attempt won: correct', 'complete']);
});

check('fingers take two in one go, and only what can take may move', demo('Game', '&level=2'), async (table) => {
  const press = table.tap;
  await beside(table);
  await play(table, 'c3-d4 b6-c5', { press });
  await open(table);
  // d4 can take c5, so a3 has to wait.
  await press(square(table, 'a3'));
  await said(table, 'A piece can be taken!');
  await play(table, 'd4-b6', { press });
  await becomes(table, 'c5', 'empty');
  await play(table, 'a7-c5 e3-f4', { press });
  await becomes(table, 'f4', 'Piece, Zero');
  equal('taken by each side', await table.page.locator('.dr-taken-sum b').allTextContents(), ['1', '1']);
}, PHONE);

check('a piece is pulled, and flies home from a square where it cannot go', demo('Game', '&level=2'), async (table) => {
  await beside(table);
  await table.mouse(await table.at(square(table, 'c3')), await table.at(square(table, 'd4')));
  await becomes(table, 'd4', 'Piece, Zero');
  await table.swipe(await table.at(square(table, 'f6')), await table.at(square(table, 'e5')));
  await becomes(table, 'e5', 'Piece, One');
  // One single jump of the mouse over the piece that is taken.
  await table.mouse(await table.at(square(table, 'd4')), await table.at(square(table, 'f6')), { steps: 1 });
  await becomes(table, 'f6', 'Piece, Zero');
  await becomes(table, 'e5', 'empty');
  await open(table);
  await table.mouse(await table.at(square(table, 'g7')), await table.at(square(table, 'c5')));
  truthy('the piece is at home', (await label(table, 'g7')).includes('Piece, One'));
  equal('pieces in the air', await table.page.locator('[data-held]').count(), 0);
}, { hasTouch: true });

check('the friend answers, and taking back takes back both moves', demo('Game'), async (table) => {
  await play(table, 'b2-c3', { size: 6 });
  await open(table);
  equal('b2', await label(table, 'b2', 6), 'b2: empty');
  await tool(table, 'Take back').click();
  await becomes(table, 'b2', 'Piece, Zero', 6);
  equal('undo', await tool(table, 'Take back').isDisabled(), true);
});

check('nobody moves while the game is paused', demo('Game', '&paused=1'), async (table) => {
  for (const name of ['b2', 'c3']) await square(table, name, 6).click();
  await table.page.waitForTimeout(700);
  truthy('b2', (await label(table, 'b2', 6)).startsWith('b2: Piece, Zero'));
});

check('a hint shows a good move until somebody plays', demo('Game', '&level=3&lang=ar'), async (table) => {
  await hint(table);
  await table.page.locator('.dr-arrows').waitFor();
  equal('glowing squares', await table.page.locator('.dr-square[data-glow]').count(), 1);
  await play(table, 'c3-b4');
  equal('arrows', await table.page.locator('.dr-arrows').count(), 0);
});

check('three pieces with keys only, also in Arabic', demo('Puzzle', '&lang=ar'), async (table) => {
  const { page } = table;
  await page.locator('.dr-place[tabindex="0"]').focus();
  const at = () => page.evaluate(() => Number(document.activeElement.dataset.place));
  // The place with the focus is the piece that can move.
  await page.keyboard.press('Enter');
  for (let hop = 0; hop < 3; hop++) {
    const target = await page.evaluate(() => [...document.querySelectorAll('.dr-square')].findIndex((mark) => mark.dataset.target));
    const [row, col] = [Math.floor(target / 4), target % 4];
    for (let i = 0; i < 20 && (await at()) !== target; i++) {
      const [r, c] = [Math.floor((await at()) / 4), (await at()) % 4];
      await page.keyboard.press(r > row ? 'ArrowUp' : r < row ? 'ArrowDown' : c < col ? 'ArrowRight' : 'ArrowLeft');
    }
    equal('the place with the focus', await at(), target);
    await page.keyboard.press('Enter');
  }
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt all: correct', 'complete']);
});

check('what does not take everything comes back, and hints lead to the way', demo('Puzzle', '&level=2'), async (table) => {
  const { page } = table;
  await open(table);
  const targets = () => page.evaluate(() => [...document.querySelectorAll('.dr-square')].flatMap((mark, i) => (mark.dataset.target ? [i] : [])));
  const place = (at) => page.locator(`button[data-place="${at}"]`);
  await hint(table);
  await hint(table);
  await page.locator('.dr-arrows').waitFor();
  const right = await page.evaluate(() => [...document.querySelectorAll('.dr-square')].findIndex((mark) => 'glow' in mark.dataset));
  // Another piece can take as well, but not everything.
  const before = await page.locator('.dr-place').evaluateAll((all) => all.map((one) => one.getAttribute('aria-label')));
  const other = before.findIndex((name, i) => name.includes('a move is possible') && i !== right);
  await place(other).click();
  for (let hop = 0; hop < 8 && (await page.locator('.dr-board[data-open]').count()) > 0; hop++) {
    const [first] = await targets();
    if (first === undefined) break;
    await place(first).click();
  }
  await reported(table, 'attempt all: retry');
  await open(table);
  equal('the pieces', await page.locator('.dr-place').evaluateAll((all) => all.map((one) => one.getAttribute('aria-label'))), before);
  equal('the reports', await reports(table), ['attempt all: retry']);
});

check('one piece is given away, then all are taken, while the finger pulls', demo('Puzzle', '&level=3'), async (table) => {
  const { page } = table;
  const wayOf = () => page.evaluate(() => {
    const [w, area] = [document.querySelector('.dr-area').getBoundingClientRect(), document.querySelector('.dr-arrows')];
    // The arrows begin beside the middle of a square, so the tips tell the way.
    return [...area.querySelectorAll('g > path:first-child')].map((path) => {
      const [x, y] = path.getAttribute('d').split('L')[3].split(' ').map(Number);
      return { x: w.x + (Math.floor(x) + 0.5) * (w.width / 8), y: w.y + (Math.floor(y) + 0.5) * (w.width / 8) };
    });
  });
  await hint(table);
  await hint(table);
  for (const part of ['first', 'all']) {
    await page.locator('.dr-arrows').waitFor();
    const way = await wayOf();
    const start = await table.at(page.locator('.dr-square[data-glow]'));
    await table.touch('touchStart', start);
    let last = start;
    for (const point of way) {
      for (let i = 1; i <= 4; i++) await table.touch('touchMove', { x: last.x + ((point.x - last.x) * i) / 4, y: last.y + ((point.y - last.y) * i) / 4 });
      last = point;
    }
    await table.touch('touchEnd');
    await reported(table, `attempt ${part}: correct`);
  }
  await reported(table, 'complete');
}, PHONE);

check('a shown solution is over in time, also after half a move', demo('Puzzle', '&level=3&speed=0.5&reveal=1'), async ({ page }) => {
  await page.waitForFunction(() => document.querySelectorAll('.dr-hole img[data-full]').length >= 3, undefined, { timeout: 7000 });
});

await runChecks();
