// Plays all four games in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/chess/chess.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/chess/chess&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
/** A square by its name, on a board of so many columns. */
const square = ({ page }, name, size = 8) => page.locator(`[data-place="${(size - Number(name[1])) * size + 'abcdefgh'.indexOf(name[0])}"]`);
const open = ({ page }) => page.waitForFunction(() => document.querySelector('.ch-board[data-open]'));
/** Plays moves such as `e2e4`, one after the other. */
const play = async (table, moves, { size = 8, press = (locator) => locator.click() } = {}) => {
  for (const move of moves.split(' ')) {
    await open(table);
    await press(square(table, move.slice(0, 2), size));
    await press(square(table, move.slice(2), size));
  }
};
const beside = ({ page }) => page.getByRole('switch').click();
const tool = ({ page }, name) => page.getByRole('button', { name, exact: true });
const hint = ({ page }) => page.locator('.z1-harness-bar button').first().click();
const label = (table, name, size) => square(table, name, size).getAttribute('aria-label');
const becomes = async (table, name, should) => {
  await table.page.waitForFunction(([place, should]) => document.querySelector(`[data-place="${place}"]`).getAttribute('aria-label') === should, [Number(await square(table, name).getAttribute('data-place')), should]);
};
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = ({ page }, report) => page.waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report);
const COLLECTED = ['attempt stars: correct', 'attempt short: correct', 'attempt shortest: correct', 'complete'];
const WON = ['attempt played: correct', 'attempt not-lost: correct', 'attempt won: correct', 'complete'];

check('two children play until checkmate, with the mouse', demo('Game'), async (table) => {
  await beside(table);
  await play(table, 'f2f3 e7e5 g2g4 d8h4');
  await table.page.locator('.mt-says', { hasText: 'Checkmate!' }).waitFor();
  equal('kings that have fallen', await table.page.locator('.ch-piece[data-mate]').count(), 1);
  await reported(table, 'complete');
  equal('the reports', await reports(table), WON);
});

check('fingers castle, take in passing and choose what a pawn becomes', demo('Game', '&level=2'), async (table) => {
  await beside(table);
  await play(table, 'e2e4 a7a6 e4e5 d7d5 e5d6 b7b5 g1f3 b5b4 f1e2 b4b3 e1g1', { press: table.tap });
  equal('the pawn that was passed', await label(table, 'd5'), 'd5: empty');
  equal('the king', await label(table, 'g1'), 'g1: King, White');
  equal('the rook', await label(table, 'f1'), 'f1: Rook, White');
  await play(table, 'b3a2 d6c7 a2b1', { press: table.tap });
  await table.page.locator('.ch-become').waitFor();
  equal('choices', await table.page.locator('.ch-become button').count(), 4);
  // A tap that comes too early was meant for the board.
  await table.page.waitForTimeout(600);
  await table.tap(tool(table, 'Knight'));
  await becomes(table, 'b1', 'b1: Knight, Black');
  equal('what lies beside the board', await table.page.locator('.ch-taken img').count(), 4);
}, PHONE);

check('Escape leaves the choice, and the pawn stays where it was', demo('Game', '&level=2'), async (table) => {
  await beside(table);
  await play(table, 'a2a4 b7b5 a4b5 a7a6 b5a6 h7h6 a6a7 h6h5 a7b8');
  await table.page.locator('.ch-become').waitFor();
  await table.page.keyboard.press('Escape');
  equal('choices', await table.page.locator('.ch-become').count(), 0);
  truthy('the pawn is still there', (await label(table, 'a7')).includes('Pawn, White'));
  equal('the focus', await table.focused(), 'place 8');
  // The pawn is still in the hand, so the keys can choose again.
  for (const key of ['ArrowRight', 'ArrowUp', 'Enter']) await table.page.keyboard.press(key);
  await table.page.locator('.ch-become').waitFor();
  await table.page.waitForTimeout(600);
  await table.page.keyboard.press('Enter');
  await becomes(table, 'b8', 'b8: Queen, White');
});

check('a piece is pulled with a mouse and with a finger, and flies home from a wrong square', demo('Game', '&level=2'), async (table) => {
  await beside(table);
  await table.mouse(await table.at(square(table, 'g1')), await table.at(square(table, 'f3')));
  await becomes(table, 'f3', 'f3: Knight, White');
  await table.swipe(await table.at(square(table, 'e7')), await table.at(square(table, 'e5')));
  await becomes(table, 'e5', 'e5: Pawn, Black');
  await table.mouse(await table.at(square(table, 'a1')), await table.at(square(table, 'd5')));
  truthy('the rook is at home', (await label(table, 'a1')).startsWith('a1: Rook, White'));
  equal('pieces in the air', await table.page.locator('[data-held]').count(), 0);
}, { hasTouch: true });

check('the friend answers, and speaks up before the queen is lost', demo('Game'), async (table) => {
  await play(table, 'e2e4 d1h5 h5f7');
  await table.page.locator('.ch-says', { hasText: 'can take your queen!' }).waitFor();
  truthy('the queen is still there', (await label(table, 'h5')).includes('Queen, White'));
  // Whoever means it plays it again.
  await square(table, 'f7').click();
  await becomes(table, 'h5', 'h5: empty');
  equal('warnings', await table.page.locator('.ch-says').count(), 0);
});

check('taking back a move takes back the answer as well', demo('Pawns'), async (table) => {
  await play(table, 'c1c2', { size: 5 });
  await open(table);
  await tool(table, 'Take back').click();
  equal('c1', await label(table, 'c1', 5), 'c1: Pawn, White');
  equal('undo', await tool(table, 'Take back').isDisabled(), true);
});

check('nobody moves while the game is paused', demo('Pawns', '&paused=1'), async (table) => {
  for (const name of ['c1', 'c2']) await square(table, name, 5).click();
  await table.page.waitForTimeout(700);
  equal('c1', await label(table, 'c1', 5), 'c1: Pawn, White');
});

check('the rook collects all stars with keys only', demo('Meet', '&lang=ar'), async (table) => {
  const { page } = table;
  await page.locator('.ch-square[tabindex="0"]').focus();
  equal('the place with the focus', await table.focused(), 'place 24');
  // To the left is to the left, also in Arabic.
  for (const key of 'Up Up Up Enter Left Left Enter Down Enter Left Enter Left Enter'.split(' ')) await page.keyboard.press(key === 'Enter' ? key : `Arrow${key}`);
  await reported(table, 'complete');
  equal('the reports', await reports(table), COLLECTED);
});

check('fingers collect stars on a detour, and may start again', demo('Meet'), async (table) => {
  const go = async (names) => {
    for (const name of names.split(' ')) await table.tap(square(table, name, 5));
  };
  await go('e2 e3');
  await table.tap(table.page.locator('.ch-restart'));
  truthy('the rook is back', (await label(table, 'e1', 5)).includes('Rook'));
  await go('e2 e1 e2 e4 c4 c3 b3 a3');
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt stars: correct', 'attempt short: retry', 'attempt shortest: retry', 'complete']);
  // Otherwise a teacher's limit of tries takes the round away again.
  equal('first of all it is solved', (await table.log()).find((line) => /^(solved|attempt)/.test(line)), 'solved');
}, PHONE);

check('a hint shows the next star, and then the way', demo('Meet'), async (table) => {
  await hint(table);
  await table.page.locator('.ch-square[data-glow]').waitFor();
  await hint(table);
  await table.page.locator('.ch-arrows [data-kind="tip"]').waitFor();
});

check('a wrong move shows how the king gets away, then the right one catches it', demo('Mate'), async (table) => {
  await play(table, 'd2b4');
  await table.page.locator('.ch-says', { hasText: 'The king gets away!' }).waitFor();
  await open(table);
  truthy('the bishop is back', (await label(table, 'd2')).includes('Bishop, White'));
  await play(table, 'd2c3');
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt mate: retry', 'attempt mate: correct', 'complete']);
});

check('mate in two: the king answers in between', demo('Mate', '&level=3&lang=ar'), async (table) => {
  await play(table, 'e4d6');
  await open(table);
  equal('moves that are used', await table.page.locator('.ch-pips [data-used]').count(), 1);
  // The hint knows the way on.
  await hint(table);
  await hint(table);
  await table.page.locator('.ch-arrows').waitFor();
  equal('the reports', await reports(table), ['attempt first: correct']);
  await play(table, 'h4c4');
  await reported(table, 'complete');
  equal('the reports at the end', await reports(table), ['attempt first: correct', 'attempt mate: correct', 'complete']);
});

check('a slow solution is over before the player goes on', demo('Mate', '&level=3&speed=0.4&reveal=1'), async (table) => {
  const from = Date.now();
  await table.page.locator('.ch-piece[data-mate]').waitFor();
  truthy(`mate came after ${Date.now() - from} ms`, Date.now() - from < 7000);
});

check('a king that nobody attacks has not got away: that is only a draw', demo('Mate', '&seed=19'), async (table) => {
  await play(table, 'e6e7');
  await table.page.locator('.ch-says', { hasText: 'only a draw' }).waitFor();
  await play(table, 'f2d4');
  await reported(table, 'complete');
});

check('on a small phone a finger that just misses still plays what it meant', demo('Game', '&level=2&bare=1'), async (table) => {
  const width = (await square(table, 'e2').boundingBox()).width;
  truthy(`squares of ${width} pixels are not small`, width < 40);
  await table.page.touchscreen.tap(...Object.values(await table.at(square(table, 'e2'))));
  // Its middle is on f4, close to the edge of e4.
  const { x, y } = await table.at(square(table, 'e4'));
  await table.page.touchscreen.tap(x + width * 0.6, y);
  await becomes(table, 'e4', 'e4: Pawn, White');
}, { hasTouch: true, viewport: { width: 360, height: 640 } });

await runChecks();
