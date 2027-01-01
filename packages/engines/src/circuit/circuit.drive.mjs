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

check('the second hint helps with one part, and for the next one only the place glows', demo('Known', '&level=3&hint=2'), async (table) => {
  const { page } = table;
  const shownPart = page.locator('.ci-tile[data-look="hint"]');
  await shownPart.click();
  await gap(table).click();
  await table.settled();
  const turning = page.locator('.ci-board .ci-held[data-wanted]');
  if (await turning.count()) await turning.click();
  await shownPart.waitFor({ state: 'detached' });
  equal('the places that glow', await page.locator('.ci-place[data-glow]').count(), 1);
  truthy('the hint was not read out', (await table.log()).some((line) => line.startsWith('say "This belongs here: ')));
});

/* ---------- Menus, the solution, quick children ---------- */

const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
/** What the stage shows from now on: the number of parts on the board, and which picture of the goal. */
const watch = ({ page }) =>
  page.evaluate(() => {
    const seen = (window.seen = []);
    const look = () => {
      const picture = [...document.querySelectorAll('.ci-case')].findIndex((one) => one.hasAttribute('data-current'));
      const now = `${document.querySelectorAll('.ci-board [data-piece]').length} ${picture}`;
      if (seen.at(-1)?.now !== now) seen.push({ now, at: performance.now() });
      requestAnimationFrame(look);
    };
    look();
  });

check('behind an open menu a thing that does not help stays where it is', demo('Known'), async (table) => {
  const { page } = table;
  const lying = page.locator('.ci-board [data-piece^="odd"]');
  // The menu opens in the moment in which the thing lies there, however busy the computer is.
  const menu = tool(table, 'Pause').evaluate((button) => new Promise((done) => {
    const look = () => (document.querySelector('.ci-board [data-piece^="odd"]') ? done(button.click()) : requestAnimationFrame(look));
    look();
  }));
  await useless(table).click();
  await menu;
  await page.waitForTimeout(3000);
  equal('the thing in the gap', await lying.count(), 1);
  await tool(table, 'Pause').click();
  await lying.waitFor({ state: 'detached' });
});

check('whoever has the next idea at once does not have to wait', demo('Known', '&speed=0.1'), async (table) => {
  await useless(table).click();
  await table.page.locator('.ci-board [data-piece^="odd"]').waitFor();
  const before = Date.now();
  await useful(table).click();
  await reported(table, 'attempt circuit: correct');
  truthy('it had to wait', Date.now() - before < 10_000);
});

check('the shown solution is built part by part, read out, and over in time at half speed', demo('Known', '&level=3&speed=0.5'), async (table) => {
  const { page } = table;
  await watch(table);
  await tool(table, 'Show answer').click();
  await page.waitForFunction(() => window.seen.some(({ now }, i) => now.endsWith(' 0') && window.seen[i - 1]?.now.endsWith(' 2')));
  const seen = await page.evaluate(() => window.seen);
  const parts = seen.map(({ now }) => Number(now.split(' ')[0]));
  truthy(`the parts came all at once: ${parts.join(' ')}`, new Set(parts).size >= 4);
  equal('the pictures', [...new Set(seen.map(({ now }) => now.split(' ')[1]))], ['-1', '0', '1', '2']);
  const time = seen.at(-1).at - seen[1].at;
  truthy(`it takes ${Math.round(time)} ms`, time < 6500);
  truthy('nothing was said', (await table.log()).includes('say "One switch is enough for the lamp."'));
});

check('the shown solution waits behind a menu', demo('Known', '&level=3'), async (table) => {
  const { page } = table;
  const parts = () => page.locator('.ci-board [data-piece]').count();
  await tool(table, 'Show answer').click();
  await page.waitForFunction(() => document.querySelectorAll('.ci-board [data-piece]').length >= 1);
  await tool(table, 'Pause').click();
  const before = await parts();
  await page.waitForTimeout(2500);
  equal('the parts', await parts(), before);
  await tool(table, 'Pause').click();
  await page.locator('.ci-case[data-current]').first().waitFor();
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

check('the lamp shines for a moment before the round is over', demo('Doors'), async (table) => {
  const { page } = table;
  await page.evaluate(() => {
    window.times = {};
    new MutationObserver(() => document.querySelectorAll('.z1-harness-log li').forEach(({ textContent }) => (window.times[textContent] ??= performance.now()))).observe(document.querySelector('.z1-harness-log'), { childList: true, subtree: true });
  });
  for (const index of [1, 0, 1]) await page.locator(`[data-switch="${index}"]`).click();
  await reported(table, 'complete');
  const time = await page.evaluate(() => window.times.complete - window.times['attempt way 3: correct']);
  truthy(`only ${Math.round(time)} ms`, time > 900);
});

check('of the doors a second idea counts while the first one still hangs there', demo('Doors', '&level=2&speed=0.1'), async (table) => {
  await table.page.locator('.ci-doors [data-piece]:not([data-piece="and"])').first().click();
  await reported(table, 'attempt door: retry');
  const before = Date.now();
  await table.piece('and').click();
  await reported(table, 'attempt door: correct');
  truthy('it had to wait', Date.now() - before < 15_000);
  truthy('nobody says what the door does', (await table.log()).includes('say "The AND door opens when both signals come."'));
});

check('of the doors the solution shows every row in time, and says why', demo('Doors', '&level=2&speed=0.5'), async (table) => {
  const { page } = table;
  await page.evaluate(() => {
    const rows = (window.rows = []);
    const look = () => {
      const now = [...document.querySelectorAll('.ci-row')].findIndex((row) => row.dataset.look === 'now');
      if (rows.at(-1)?.now !== now) rows.push({ now, at: performance.now() });
      requestAnimationFrame(look);
    };
    look();
  });
  await tool(table, 'Show answer').click();
  const begin = await page.evaluate(() => performance.now());
  await page.waitForFunction(() => window.rows.at(-1).now === 3);
  const time = (await page.evaluate(() => window.rows.at(-1).at)) - begin;
  truthy(`the last row comes after ${Math.round(time)} ms`, time < 6500);
  truthy('nobody says why', (await table.log()).includes('say "The AND door opens when both signals come."'));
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

check('in an empty workshop the battery invites', demo('Free', '&level=3'), async ({ page }) => {
  const inviting = () => page.locator('.ci-shelf [data-piece]').evaluateAll((all) => all.filter((one) => one.querySelector('.ci-tile[data-look="hint"]')).map((one) => one.dataset.piece));
  equal('the things that invite', await inviting(), ['new:battery']);
  await page.locator('[data-piece="new:battery"]').click();
  await page.locator('.ci-place[data-empty]').first().click();
  await page.locator('.ci-board [data-piece]').waitFor();
  equal('the things that invite after the first one', await inviting(), []);
});

check('every quick tap turns a part a little further', demo('Free'), async (table) => {
  const { page } = table;
  const { x, y } = await table.at(page.locator('.ci-board [data-piece][aria-label*="ire"]').first());
  for (let i = 0; i < 3; i++) {
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(150);
  }
  const undo = page.getByRole('button', { name: 'Undo' });
  for (let i = 0; i < 3; i++) await undo.click();
  truthy('there is more to take back', await undo.isDisabled());
}, PHONE);

await runChecks();
