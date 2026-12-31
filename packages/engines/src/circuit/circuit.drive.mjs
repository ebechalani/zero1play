// Plays the circuits in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/circuit/circuit.drive.mjs          everything
//   node packages/engines/src/circuit/circuit.drive.mjs doors    only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/circuit/circuit&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/* ---------- What is on the stage ---------- */

const SHELF = '.ci-shelf [data-piece]';
/** Things that do not help are called `odd` or `more`. */
const useful = ({ page }) => page.locator(`${SHELF}:not([data-piece^="odd"]):not([data-piece^="more"])`).first();
const useless = ({ page }) => page.locator(`${SHELF}[data-piece^="odd"]`).first();
const gap = ({ page }) => page.locator('.ci-place[data-glow]').first();
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete)/.test(line));
const reported = (table, report) =>
  table.page
    .waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report)
    .catch(async () => {
      throw new Error(`waited in vain for "${report}". The log: ${(await table.log()).join(' | ')}`);
    });
const label = (locator) => locator.getAttribute('aria-label');

/** A gap between two straight ends: not at a corner of the board. */
async function straightGap({ page }) {
  const studs = await page.locator('.ci-stud').evaluateAll((all) => all.map((stud) => [stud.offsetLeft, stud.offsetTop]));
  const isEdge = (value, i) => [Math.min, Math.max].some((end) => Math.abs(value - end(...studs.map((stud) => stud[i]))) < 2);
  for (const place of await page.locator('.ci-place[data-glow]').all()) {
    const spot = await place.evaluate((element) => [element.offsetLeft, element.offsetTop]);
    if (!spot.every(isEdge)) return place;
  }
  throw new Error('every gap is at a corner');
}

/* ---------- A circuit with something missing ---------- */

check('a wire is pulled into the gap, and the lamp shines', demo('Known'), async (table) => {
  await table.mouse(await table.at(useful(table)), await table.at(gap(table)));
  await reported(table, 'attempt circuit: correct');
  await table.page.locator('.ci-part[data-lit]').first().waitFor();
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt circuit: correct', 'complete']);
});

check('a finger tries a thing that does not conduct, and it comes back', demo('Known'), async (table) => {
  const thing = await useless(table).getAttribute('data-piece');
  await table.tap(useless(table));
  await reported(table, 'attempt circuit: retry');
  await table.page.locator(`.ci-shelf [data-piece="${thing}"]`).waitFor();
  await table.settled();
  await table.swipe(await table.at(useful(table)), await table.at(gap(table)));
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt circuit: retry', 'attempt circuit: correct', 'complete']);
}, PHONE);

check('keys alone repair a circuit', demo('Known'), async (table) => {
  const { keyboard } = table.page;
  const wire = await useful(table).getAttribute('data-piece');
  for (let i = 0; i < 12 && !(await table.focused()).startsWith('piece'); i++) await keyboard.press('Tab');
  for (let i = 0; i < 4 && (await table.focused()) !== `piece ${wire}`; i++) await keyboard.press('ArrowDown');
  for (let i = 0; i < 4 && (await table.focused()) !== `piece ${wire}`; i++) await keyboard.press('ArrowRight');
  equal('the focus', await table.focused(), `piece ${wire}`);
  await keyboard.press('Enter');
  await reported(table, 'complete');
});

check('a switch is built in with two taps, and it works before the round is finished', demo('Known', '&level=2&speed=0.5'), async (table) => {
  const { page } = table;
  await table.tap(page.locator(`${SHELF}[data-piece="S"]`));
  await table.tap(await straightGap(table));
  await table.settled();
  const part = page.locator('.ci-board [data-piece="S"]');
  equal('the switch', await label(part), 'Switch: off');
  await table.tap(part);
  await page.waitForFunction(() => document.querySelector('.ci-board [data-piece="S"]').getAttribute('aria-label') === 'Switch: on');
  await table.tap(useful(table));
  await table.tap(gap(table));
  await reported(table, 'complete');
  equal('mistakes', (await reports(table)).filter((line) => line.endsWith('retry')), []);
}, PHONE);

check('a battery that lies the wrong way round is turned with a tap', demo('Turning', '&level=2&hint=1'), async (table) => {
  await table.page.locator('[data-part][data-wanted]').click();
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt circuit: correct', 'complete']);
});

check('whoever follows the hints comes to the end, also where everything can be built in many ways', demo('Known', '&level=3&hint=2'), async (table) => {
  const { page } = table;
  for (let i = 0; i < 20 && !(await reports(table)).includes('attempt circuit: correct'); i++) {
    const turning = page.locator('.ci-board .ci-held[data-wanted]');
    if (await turning.count()) await turning.click();
    else {
      await page.locator('.ci-tile[data-look="hint"]').click();
      await gap(table).click();
    }
    await table.settled();
  }
  await reported(table, 'complete');
});

check('parts are turned with R, and Delete puts them away', demo('Known', '&level=3'), async (table) => {
  const { page } = table;
  await page.locator(`${SHELF}[data-piece^="more"]`).click();
  await page.locator('.ci-place[data-empty]').first().click();
  await table.settled();
  const part = page.locator('.ci-board [data-piece^="more"]');
  const box = () => part.locator('svg').first().innerHTML();
  const before = await box();
  await part.press('r');
  truthy('the part did not turn', before !== (await box()));
  await part.press('Delete');
  await page.locator(`${SHELF}[data-piece^="more"]`).waitFor();
});

check('nothing moves in a pause', demo('Known', '&paused=1'), async (table) => {
  await table.mouse(await table.at(useful(table)), await table.at(gap(table)));
  equal('the reports', await reports(table), []);
});

/* ---------- Doors ---------- */

check('the doors for signals: every way to light the lamp is found', demo('Doors'), async (table) => {
  const flip = (index) => table.page.locator(`[data-switch="${index}"]`).click();
  await flip(1);
  await reported(table, 'attempt way 1: correct');
  await flip(0);
  await reported(table, 'attempt way 2: correct');
  await flip(1);
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt way 1: correct', 'attempt way 2: correct', 'attempt way 3: correct', 'complete']);
});

check('of the doors a wrong one shows what it does and goes home, and the right one stays', demo('Doors', '&level=2'), async (table) => {
  const { page } = table;
  const wrong = await page.locator('.ci-doors [data-piece]:not([data-piece="and"])').first().getAttribute('data-piece');
  await table.mouse(await table.at(table.piece(wrong)), await table.at(table.target('gap')));
  await reported(table, 'attempt door: retry');
  await page.locator(`.ci-doors [data-piece="${wrong}"]`).waitFor();
  await table.settled();
  await table.piece('and').press('Enter');
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt door: retry', 'attempt door: correct', 'complete']);
});

check('the first hint for two doors shows the row that tells them apart', demo('Doors', '&level=2&hint=1'), async ({ page }) => {
  equal('the rows', await page.locator('.ci-row[data-clue]').count(), 1);
  equal('doors that are put aside', await page.locator('.ci-choice[data-look="aside"]').count(), 0);
});

/* ---------- Building freely ---------- */

check('a workshop: build, undo, throw away and finish', demo('Free'), async (table) => {
  const { page } = table;
  const parts = () => page.locator('.ci-board [data-piece]').count();
  const before = await parts();
  await page.locator('[data-piece="new:wire"]').click();
  await gap(table).click();
  await page.locator('.ci-part[data-lit]').first().waitFor();
  equal('the parts', await parts(), before + 1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await table.settled();
  equal('the parts after undo', await parts(), before);
  await page.locator('.ci-board [data-piece]').first().click();
  await page.getByRole('button', { name: 'Put away' }).click();
  await table.settled();
  equal('the parts after one was put away', await parts(), before - 1);
  await page.getByRole('button', { name: 'Finished' }).click();
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt made: correct', 'complete']);
});

check('every quick tap turns a part a little further', demo('Free'), async (table) => {
  const { page } = table;
  const { x, y } = await table.at(page.locator('.ci-board [data-piece][aria-label*="ire"]').first());
  for (let i = 0; i < 3; i++) {
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(150);
  }
  const undo = page.getByRole('button', { name: 'Undo' });
  for (let i = 0; i < 3; i++) await undo.click({ timeout: 3000 });
  truthy('there is more to take back', await undo.isDisabled());
}, PHONE);

await runChecks();
