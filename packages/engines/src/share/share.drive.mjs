// Shares in a real browser, with a mouse, a finger and keys: node packages/engines/src/share/share.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/share/share&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/* ---------- What a child can see ---------- */

const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete)/.test(line));
const logged = ({ page }, line) => page.waitForFunction((line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
const plate = ({ page }, i) => page.locator(`[data-target=plate${i}] .share-give`);
/** How many things lie where: by the names that a screen reader hears. */
const lying = ({ page }) => page.evaluate(() => {
  const number = (element) => Number(/: (\d+)/.exec(element?.getAttribute('aria-label') ?? '')?.[1] ?? 0);
  return {
    platter: number(document.querySelector('.share-platter')),
    jar: number(document.querySelector('.share-jar .share-give')),
    plates: [...document.querySelectorAll('.share-seat .share-give')].map(number),
  };
});
const until = async (table, name, test) => {
  for (let i = 0; i < 80; i++) {
    if (test(await lying(table))) return;
    await table.page.waitForTimeout(150);
  }
  throw new Error(`${name}: ${JSON.stringify(await lying(table))}`);
};
const onPlates = (count) => ({ plates }) => plates.reduce((sum, have) => sum + have, 0) === count;
/** In front of the button lies what is in the jar already. A touch on that counts as well. */
async function tapJar(table) {
  const { x, y } = await table.at(table.page.locator('.share-jar .share-give'));
  await table.page.mouse.click(x, y);
}
/** Gives one to each in turn, by whatever `touch` does. */
async function shareOut(table, touch) {
  const { platter, plates } = await lying(table);
  for (let i = 0; i < platter; i++) {
    await touch(i % plates.length, i);
    await until(table, 'one more on the plates', onPlates(i + 1));
  }
}
const SOLVED = ['attempt share: correct', 'solved', 'complete'];

/* ---------- Dealing out ---------- */

check('things are pulled onto the plates with a mouse', demo('Game', '&level=1'), async (table) => {
  await shareOut(table, async (to) => {
    const thing = await table.page.locator('[data-piece]:has([data-on=platter])').first().getAttribute('data-piece');
    await table.mouse(await table.at(table.piece(thing)), await table.at(table.target(`plate${to}`)));
  });
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('ten quick taps on one friend, and the game goes on', demo('Game', '&level=1&round=2'), async (table) => {
  const { platter, plates } = await lying(table);
  await table.page.evaluate(() => {
    const button = document.querySelector('[data-target=plate0] .share-give');
    for (let i = 0; i < 40; i++) button.click();
  });
  await until(table, 'all on one plate', ({ plates: [first] }) => first === platter);
  equal('one answer only', await reports(table), ['attempt share: retry']);
  truthy('nobody is curious', (await table.page.locator('.share-friend-svg[data-mood=curious]').count()) === plates.length - 1);
  for (let i = 0; i < platter - platter / plates.length; i++) {
    await table.page.locator('[data-target=plate0] .share-back').click();
    await until(table, 'taken back', ({ platter: back }) => back === 1);
    await plate(table, 1 + (i % (plates.length - 1))).click();
    // The last one ends the round, and then the next table is laid.
    if (i < platter - platter / plates.length - 1) await until(table, 'given again', ({ platter: back }) => back === 0);
  }
  await logged(table, 'complete');
  // Every step of the way back makes it fairer, so none of them is a mistake.
  equal('the reports', await reports(table), ['attempt share: retry', ...SOLVED]);
});

check('quick taps in the same place all count, also while things fly', demo('Game', '&level=1&round=3'), async (table) => {
  const { x, y } = await table.at(table.target('plate0'));
  for (let i = 0; i < 3; i++) await table.page.touchscreen.tap(x, y);
  await until(table, 'three taps, three things', onPlates(3));
  // Slower, so that the finger meets a thing that lies there already.
  for (let i = 0; i < 3; i++) {
    await table.page.waitForTimeout(200);
    await table.page.touchscreen.tap(x, y);
  }
  await until(table, 'three more', onPlates(6));
  equal('no wrong words', (await table.log()).filter((line) => line.startsWith('announce')), []);
}, PHONE);

check('a finger pulls something off a plate and lets it go anywhere', demo('Game', '&level=1&lang=ar'), async (table) => {
  await table.tap(plate(table, 0));
  await until(table, 'given', onPlates(1));
  await table.settled();
  const thing = await table.page.locator('[data-piece]:has([data-on=plate])').first().getAttribute('data-piece');
  await table.swipe(await table.at(table.piece(thing)), { x: 200, y: 780 });
  await until(table, 'back on the platter', onPlates(0));
  equal('the reports', await reports(table), []);
}, PHONE);

check('the button deals until it is not enough, and the rest goes into the jar', demo('Most', '&level=2&round=0'), async (table) => {
  const all = await lying(table);
  const button = table.page.locator('.share-one');
  const rounds = Math.floor(all.platter / all.plates.length);
  for (let i = 0; i < rounds; i++) await button.click();
  await until(table, 'dealt out', onPlates(rounds * all.plates.length));
  const rest = all.platter - rounds * all.plates.length;
  if (rest > 0) {
    await button.click();
    equal('it does not deal unfairly', (await lying(table)).platter, rest);
    for (let i = 0; i < rest; i++) await tapJar(table);
  }
  // With a wish this is not fair yet.
  if ((await table.page.locator('.share-wish').count()) === 0) await logged(table, 'complete');
  else truthy('a wish is overlooked', !(await reports(table)).includes('complete'));
});

check('a whole round with keys only, also the wish', demo('Birthday', '&level=2'), async (table) => {
  await tool(table, 'Hint').click();
  await tool(table, 'Hint').click();
  await table.page.waitForSelector('.share-sign[data-kind=wanted]');
  const wanted = await table.page.locator('.share-seat .share-sign').allTextContents();
  for (const [i, want] of wanted.map(Number).entries()) {
    await plate(table, i).focus();
    for (let k = 0; k < want; k++) await table.page.keyboard.press('Enter');
  }
  const { platter, plates } = await lying(table);
  equal('what the hint said', plates, wanted.map(Number));
  if (platter > 0) {
    await table.page.locator('.share-jar .share-give').focus();
    for (let k = 0; k < platter; k++) await table.page.keyboard.press('Space');
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED);
});

check('the solution begins with what lies there, and is no answer', demo('Two', '&level=3'), async (table) => {
  for (let i = 0; i < 3; i++) await plate(table, 0).click();
  const start = Date.now();
  await tool(table, 'Show answer').click();
  await until(table, 'everything is shared', ({ platter }) => platter === 0);
  truthy('too slow', Date.now() - start < 14000);
  equal('the reports', await reports(table), []);
});

check('nothing can be moved in a pause', demo('Game', '&level=2&paused=1'), async (table) => {
  const { x, y } = await table.at(plate(table, 0));
  await table.page.mouse.click(x, y);
  await table.page.waitForTimeout(400);
  equal('the plates', (await lying(table)).plates.every((have) => have === 0), true);
});

/* ---------- How many? ---------- */

const facts = ({ page }) => page.evaluate(() => {
  const [count, friends] = document.querySelector('.share-stage > p').textContent.match(/\d+/g).map(Number);
  return { each: Math.floor(count / friends), rest: count % friends };
});
const number = ({ page }, value) => page.locator('.share-answers button').filter({ hasText: new RegExp(`^${value}$`) });

check('a wrong number is tried out, the right ones deal everything out', demo('MostNumbers', '&level=3'), async (table) => {
  const { each, rest } = await facts(table);
  const shown = await table.page.locator('.share-answers button').allTextContents();
  // It lies there for three seconds only, and a busy computer may look too late.
  await table.page.evaluate(() => new MutationObserver((_, observer) => {
    if (!document.querySelector('[data-on=plate]')) return;
    document.body.dataset.tried = '';
    observer.disconnect();
  }).observe(document.body, { subtree: true, childList: true, attributes: true }));
  await number(table, shown.map(Number).find((value) => value !== each)).click();
  await table.page.waitForSelector('body[data-tried]');
  await number(table, each).click();
  // The second question comes in the place of the first.
  await table.page.waitForFunction(() => document.querySelector('.share-question')?.closest('.share-jar'));
  await number(table, rest).click();
  await table.page.waitForFunction(() => !document.querySelector('[data-on=platter]'));
  await logged(table, 'complete');
  const lines = await reports(table);
  equal('retries', lines.filter((line) => line.endsWith('retry')).length, 1);
  equal('the end', lines.at(-1), 'complete');
});

check('a friend who is touched says hello', demo('HowMany', '&level=1&lang=fr'), async (table) => {
  const { x, y, width } = await table.page.locator('[data-target=plate0]').boundingBox();
  await table.page.touchscreen.tap(x + width / 2, y + 40);
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent.startsWith('note 60')));
  equal('the reports', await reports(table), []);
}, PHONE);

await runChecks();
