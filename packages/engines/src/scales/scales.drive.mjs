// Balances and weighs in a real browser, with a mouse, a finger and keys: node packages/engines/src/scales/scales.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/scales/scales&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/* ---------- What a child can see ---------- */

const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete)/.test(line));
const logged = ({ page }, line, times = 1) =>
  page.waitForFunction(([line, times]) => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent === line).length >= times, [line, times]);
const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
const inBox = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.scales-box [data-piece]')].map((piece) => ({ id: piece.dataset.piece, value: Number(piece.querySelector('b')?.textContent ?? 1) })));
/** The number of things that lie on the left pan from the beginning, and what the weights there make together. */
const onLeft = ({ page }) => page.evaluate(() => {
  const loads = [...document.querySelectorAll('.scales-pan[data-side=left] .scales-fixed')];
  return { count: loads.length, sum: loads.reduce((sum, load) => sum + Number(load.querySelector('b')?.textContent ?? 1), 0) };
});
const holds = ({ page }, side, count) => page.waitForFunction(([side, count]) => document.querySelectorAll(`[data-target=${side}] [data-piece]`).length === count, [side, count]);
/** Degrees: positive when the right side is down. */
const lean = ({ page }) => page.evaluate(() => Number(/rotate\((.+)deg\)/.exec(document.querySelector('.scales-beam').style.transform)[1]));
/** The beam has come to rest. */
const still = async (table) => {
  // Six times the same: a busy computer may draw nothing for a second.
  for (let before = NaN, same = 0; same < 6; ) {
    const now = await lean(table);
    same = now === before ? same + 1 : 0;
    before = now;
    await table.page.waitForTimeout(200);
  }
};
/** Some weights that make this sum. */
function some(weights, sum) {
  if (sum === 0) return [];
  for (const [i, weight] of weights.entries()) {
    const rest = weight.value <= sum && some(weights.slice(i + 1), sum - weight.value);
    if (rest) return [weight, ...rest];
  }
  return null;
}
const SOLVED = ['attempt balance: correct', 'solved', 'complete'];

/* ---------- Things ---------- */

check('as many as there are, pulled with a mouse', demo('Game'), async (table) => {
  const { count } = await onLeft(table);
  await still(table);
  truthy('the full side is not down', (await lean(table)) < -3);
  const things = await inBox(table);
  for (let i = 0; i < count; i++) {
    await table.mouse(await table.at(table.piece(things[i].id)), await table.at(table.target('right')));
    if (i < count - 1) await holds(table, 'right', i + 1);
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('one too many is heard and seen, taken off again, and then it is right', demo('Game', '&round=1'), async (table) => {
  const { count } = await onLeft(table);
  const things = await inBox(table);
  // The last two very quickly, before anybody can say that it is right: only one of them counts then.
  for (let i = 0; i < count - 1; i++) {
    await table.tap(table.piece(things[i].id));
    await holds(table, 'right', i + 1);
  }
  await table.settled();
  await table.tap(table.piece(things[0].id));
  await holds(table, 'right', count - 2);
  await table.settled();
  await table.tap(table.piece(things[0].id));
  await holds(table, 'right', count - 1);
  await table.tap(table.piece(things[count].id));
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
}, PHONE);

check('a finger pulls something off the pan and lets it go anywhere', demo('Game', '&lang=ar&round=2'), async (table) => {
  const [first] = await inBox(table);
  await table.swipe(await table.at(table.piece(first.id)), await table.at(table.target('right')));
  await holds(table, 'right', 1);
  await table.settled();
  await still(table);
  const from = await table.at(table.piece(first.id));
  await table.swipe(from, { x: 60, y: 90 });
  await holds(table, 'right', 0);
  equal('the reports', await reports(table), []);
}, PHONE);

check('the scales can be pushed, and come to rest where they were', demo('Game'), async (table) => {
  await still(table);
  const before = await lean(table);
  await table.page.locator('.scales-push').click();
  await table.page.waitForFunction((before) => Math.abs(Number(/rotate\((.+)deg\)/.exec(document.querySelector('.scales-beam').style.transform)[1]) - before) > 1, before);
  await still(table);
  equal('the beam', await lean(table), before);
});

check('in calm mode the beam stands still at once', demo('Game', '&reduced=1'), async (table) => {
  const before = await lean(table);
  truthy('it does not lean', before < -3);
  const [first] = await inBox(table);
  await table.piece(first.id).click();
  await holds(table, 'right', 1);
  const after = await lean(table);
  truthy('it did not rise', after > before);
  await table.page.waitForTimeout(300);
  equal('the beam', await lean(table), after);
});

/* ---------- Numbers ---------- */

check('keys put weights on and take them off', demo('Numbers'), async (table) => {
  const { sum } = await onLeft(table);
  const weights = await inBox(table);
  const wrong = weights.find(({ value }) => value < sum);
  await table.piece(wrong.id).focus();
  await table.page.keyboard.press('Enter');
  await holds(table, 'right', 1);
  await table.piece(wrong.id).focus();
  await table.page.keyboard.press('Enter');
  await holds(table, 'right', 0);
  const right = some(weights, sum);
  for (const [i, { id }] of right.entries()) {
    await table.piece(id).focus();
    await table.page.keyboard.press('Enter');
    if (i < right.length - 1) await holds(table, 'right', i + 1);
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('too much counts as a second thought, without a scolding', demo('Numbers', '&level=2'), async (table) => {
  const { sum } = await onLeft(table);
  const heavy = (await inBox(table)).find(({ value }) => value > sum);
  await table.piece(heavy.id).click();
  await holds(table, 'right', 1);
  equal('the reports', (await reports(table)).map((line) => line.replace(/ \(.*/, '')), ['attempt balance: retry']);
  truthy('the screen does not say it', (await table.page.locator('.scales-sign').textContent()) === '<');
});

check('at the third level a tap asks for the side, and weights go to both', demo('Numbers', '&level=3&round=1'), async (table) => {
  const { sum } = await onLeft(table);
  const weights = await inBox(table);
  // One of them on the left, and some of the others on the right.
  const [added, right] = weights.flatMap((weight) => {
    const others = some(weights.filter((other) => other !== weight), sum + weight.value);
    return others ? [[weight, others]] : [];
  })[0];
  await table.piece(added.id).focus();
  await table.page.keyboard.press('Enter');
  equal('places to choose from', await table.page.locator('[data-place]').count(), 2);
  await table.page.locator('[data-place=left]').focus();
  await table.page.keyboard.press('Enter');
  await holds(table, 'left', 1);
  for (const [i, { id }] of right.entries()) {
    await table.piece(id).click();
    await table.page.locator('[data-place=right]').click();
    if (i < right.length - 1) await holds(table, 'right', i + 1);
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('hints lead to a balance, one weight after the other', demo('Numbers', '&level=2&round=4&hint=2'), async (table) => {
  for (let i = 1; !(await reports(table)).includes('solved'); i++) {
    truthy('the hints lead nowhere', i < 6);
    await table.page.locator('.scales-wanted [data-piece]').click();
    await holds(table, 'right', i);
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

/* ---------- Parcels ---------- */

check('a parcel is weighed and gets its label', demo('Weigh', '&level=1&hint=2'), async (table) => {
  const { page } = table;
  let sum = 0;
  while ((await page.locator('.scales-wanted').count()) > 0) {
    const next = page.locator('.scales-wanted [data-piece]');
    sum += Number(await next.locator('b').textContent());
    const count = await page.locator('[data-target=right] [data-piece]').count();
    await next.click();
    await holds(table, 'right', count + 1);
  }
  const labels = page.locator('.scales-labels button');
  await labels.first().waitFor();
  equal('hints for the weights that count for the label', await page.locator('.scales-labels [data-state=hint]').count(), 0);
  const texts = (await labels.allTextContents()).map((text) => parseInt(text, 10));
  await labels.nth(texts.findIndex((value) => value !== sum)).click();
  await logged(table, 'attempt label: retry');
  await labels.nth(texts.indexOf(sum)).click();
  await logged(table, 'complete');
  equal('the reports', (await reports(table)).map((line) => line.replace(/ \(.*/, '')), ['attempt balance: correct', 'attempt label: retry', 'attempt label: correct', 'solved', 'complete']);
});

check('the solution puts everything in its place, also the label', demo('Weigh', '&level=3&reveal=1&speed=2'), async ({ page }) => {
  await page.locator('.scales-labels [data-state=correct]').waitFor();
  truthy('it is not level', await page.locator('.scales-dial[data-level]').count());
});

check('a long solution is over before the player goes on, also at half speed', demo('Weigh', '&level=2&speed=0.5'), async (table) => {
  // Small weights first, as many as fit: most of them have to go back.
  const count = 4;
  for (const { id } of (await inBox(table)).slice(-count)) await table.piece(id).click({ force: true });
  await holds(table, 'right', count);
  const start = Date.now();
  await tool(table, 'Show answer').click();
  await table.page.locator('.scales-labels [data-state=correct]').waitFor();
  const took = Date.now() - start;
  truthy(`it took ${took} ms`, took < 6800);
});

check('while a menu is open nothing moves', demo('Numbers'), async (table) => {
  await tool(table, 'Pause').click();
  const [first] = await inBox(table);
  await table.piece(first.id).click({ force: true });
  await table.page.waitForTimeout(300);
  await holds(table, 'right', 0);
});

await runChecks();
