// Plays the game of order in a real browser: node packages/engines/src/order/order.drive.mjs [words of a name]
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/order/order&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/* ---------- What is on the stage ---------- */

// Card 2 belongs to place 2: their numbers say what the solution is.
const card = (index) => `card-${index}`;
const place = (index) => `place-${index}`;
const inTray = ({ page }) => page.evaluate(() => [...document.querySelectorAll('[data-card] [data-piece]')].map(({ dataset }) => Number(dataset.piece.split('-')[1])).sort((a, b) => a - b));
const attempts = async ({ log }) => (await log()).filter((line) => /^(ignored: )?attempt/.test(line));
const count = async ({ log }, line) => (await log()).filter((other) => other === line).length;
const isIn = ({ page }, index) => page.waitForFunction((id) => document.querySelector(`[data-target] [data-piece="${id}"]`), card(index));
const isLogged = ({ page }, line) => page.waitForFunction((line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
const right = (from, to) => Array.from({ length: to - from }, (_, i) => `attempt ${place(from + i)}: correct`);

/** As fast as a child can. The page does it itself, because every message to a busy browser takes its time. */
const tapQuickly = ({ page }, indexes) =>
  page.evaluate(async (indexes) => {
    for (const index of indexes) {
      document.querySelector(`[data-card] [data-piece="card-${index}"]`)?.click();
      await new Promise((done) => setTimeout(done, 60));
    }
  }, indexes);

/* ---------- The train and the caterpillar ---------- */

check('taps load the train, a mistake goes home', demo('Numbers'), async (table) => {
  equal('cards to put in order', await inTray(table), [1, 2, 3]);
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await pause.click();
  await table.piece(card(1)).click({ force: true });
  equal('reports while the game is paused', await attempts(table), []);
  await pause.click();
  await table.piece(card(3)).click();
  await table.settled();
  equal('a card too large', await table.whereIs(card(3)), null);
  truthy('it is not home again', (await table.offset(card(3))) < 1);
  await table.piece(card(1)).click();
  await isIn(table, 1);
  await table.settled();
  await tapQuickly(table, [2, 3, 3]);
  await isLogged(table, 'complete');
  equal('reports', await attempts(table), [`attempt ${place(1)}: retry`, ...right(1, 4)]);
  equal('complete', await count(table, 'complete'), 1);
});

check('the train and its loads answer a touch', demo('Numbers'), async (table) => {
  await table.page.locator('.order-loco').click();
  await isLogged(table, 'note 72 trumpet');
  const notes = async () => (await table.log()).filter((line) => line.endsWith('marimba')).length;
  equal('tones before', await notes(), 0);
  const { x, y } = await table.at(table.piece(card(0)));
  await table.page.mouse.click(x, y);
  await isLogged(table, 'note 60 marimba');
  equal('reports', await attempts(table), []);
});

check('a mouse loads the wagons in any order', demo('Numbers', '&level=3&lang=ar'), async (table) => {
  for (const index of [4, 0, 6, 1, 5, 2, 3]) {
    await table.mouse(await table.at(table.piece(card(index))), await table.at(table.target(place(index))));
    await isIn(table, index);
    await table.settled();
  }
  await isLogged(table, 'complete');
  equal('reports', (await attempts(table)).length, 7);
});

check('a finger feeds the caterpillar on a phone in Arabic', demo('Letters', '&lang=ar'), async (table) => {
  await table.swipe(await table.at(table.piece(card(3))), await table.at(table.target(place(1))));
  await table.settled();
  equal('a letter that comes later', await table.whereIs(card(3)), null);
  for (const index of [1, 2, 3]) {
    await table.swipe(await table.at(table.piece(card(index))), await table.at(table.target(place(index))));
    await isIn(table, index);
    await table.settled();
  }
  await isLogged(table, 'complete');
  equal('reports', await attempts(table), [`attempt ${place(1)}: retry`, ...right(1, 4)]);
}, PHONE);

/* ---------- Help ---------- */

check('two hints leave three cards and then show one, and the solution counts for nothing', demo('Numbers', '&level=2'), async (table) => {
  const hint = table.page.locator('.z1-harness-bar button').first();
  await hint.click();
  equal('cards that stay bright', await table.page.locator('[data-card]:not([data-dim])').count(), 3);
  await hint.click();
  equal('the card that glows', await table.page.locator('[data-state="hint"]').count(), 1);
  equal('it is the right one', await table.piece(card(0)).locator('[data-state="hint"]').count(), 1);
  equal('reports', await attempts(table), []);
});

check('the solution fills the row by itself', demo('Sentence', '&level=2&reveal=1&speed=2'), async (table) => {
  await table.page.waitForFunction(() => !document.querySelector('[data-card] [data-piece]') || document.querySelectorAll('.order-line-word').length >= 5);
  equal('reports', await attempts(table), []);
});

check('a second hint shows one card, and the next one has to be found again', demo('Numbers'), async (table) => {
  const hint = table.page.locator('.z1-harness-bar button').first();
  const bright = () => table.page.locator('[data-card]:not([data-dim]) [data-piece]').count();
  await hint.click();
  equal('cards that stay bright out of three', await bright(), 2);
  await isLogged(table, 'say "Which number comes next, after 1?"');
  await hint.click();
  equal('the card that glows', await table.page.locator('[data-state="hint"]').count(), 1);
  await isLogged(table, 'say "2"');
  await table.piece(card(1)).click();
  await isIn(table, 1);
  await table.settled();
  equal('cards that glow after it', await table.page.locator('[data-state="hint"]').count(), 0);
});

for (const [name, more] of [['Longest', ''], ['Sentence', '&level=3'], ['Own', '']])
  check(`the longest solution is over before the player goes on, also at half speed: ${name}`, demo(name, `${more}&speed=0.5`), async (table) => {
    const took = await table.page.evaluate(async () => {
      document.querySelector('.z1-harness-bar [aria-label="Show answer"]').click();
      const since = performance.now();
      while (document.querySelector('[data-card] [data-piece], [data-flying]') && performance.now() - since < 15000) await new Promise(requestAnimationFrame);
      return performance.now() - since;
    });
    truthy(`it took ${Math.round(took)} ms`, took < 6900);
    truthy('nobody reads it out', name === 'Longest' || (await table.log()).some((line) => line.startsWith('say "') && line.endsWith('."')));
  });

/* ---------- The menu ---------- */

/** Puts all cards down, and opens the menu in the same moment. */
const finishBehindMenu = async (table, last) => {
  await tapQuickly(table, Array.from({ length: last }, (_, i) => i + 1));
  await isIn(table, last);
  await table.page.evaluate(() => document.querySelector('.z1-harness-bar [aria-label="Pause"]').click());
  await table.page.waitForTimeout(300);
};

check('the song of the train waits behind a menu', demo('Numbers'), async (table) => {
  await finishBehindMenu(table, 3);
  const before = await table.log();
  await table.page.waitForTimeout(5500);
  equal('what happened behind the menu', (await table.log()).slice(before.length), []);
  await table.page.getByRole('button', { name: 'Pause' }).click();
  await isLogged(table, 'complete');
  const notes = (await table.log()).slice(before.length).filter((line) => line.endsWith('marimba'));
  equal('the song is whole', notes.length, 4);
});

check('the film waits behind a menu', demo('Story'), async (table) => {
  await finishBehindMenu(table, 3);
  await table.page.waitForTimeout(5500);
  equal('the film', await table.page.locator('.order-film').count(), 0);
  await table.page.getByRole('button', { name: 'Pause' }).click();
  await table.page.locator('.order-film').waitFor();
});

/* ---------- Words ---------- */

check('keys alone make a sentence, and the focus is never lost', demo('Sentence'), async (table) => {
  const { page } = table;
  const [last] = (await inTray(table)).slice(-1);
  await table.piece(card(last)).focus();
  await page.keyboard.press('Enter');
  equal('the last word cannot be the first', (await attempts(table)).at(-1), 'attempt word-0: retry');
  await table.settled();
  for (let index = 0; index <= last; index++) {
    for (let i = 0; i < 40 && (await table.focused()) !== `piece ${card(index)}`; i++) await page.keyboard.press('Tab');
    equal('the focus', await table.focused(), `piece ${card(index)}`);
    await page.keyboard.press('Enter');
    await isIn(table, index);
    await table.settled();
    if (index < last) truthy(`the focus is lost after word ${index + 1}`, await page.evaluate(() => document.activeElement !== document.body));
  }
  await isLogged(table, 'complete');
  equal('complete', await count(table, 'complete'), 1);
});

/* ---------- Pictures ---------- */

check('a story becomes a film, and a button goes on', demo('Story'), async (table) => {
  await tapQuickly(table, [1, 2, 3]);
  const film = table.page.locator('.order-film');
  await film.waitFor();
  equal('saved before the film ends', await count(table, 'solved'), 1);
  const onward = film.getByRole('button');
  for (let i = 0; i < 4 && (await count(table, 'complete')) === 0; i++) await onward.click({ timeout: 4000 }).catch(() => {});
  await isLogged(table, 'complete');
  equal('complete', await count(table, 'complete'), 1);
  equal('reports', await attempts(table), right(1, 4));
});

check('real life is heard first and placed second', demo('History', '&lang=fr'), async (table) => {
  const { page } = table;
  await table.tap(table.piece(card(2)));
  await page.waitForFunction(() => !document.querySelector('.order-panel[data-quiet]'));
  await table.settled();
  await table.tap(table.target(place(0)));
  await isLogged(table, `attempt ${place(0)}: retry`);
  await table.settled();
  for (const index of [2, 0, 3, 1]) {
    await table.tap(table.piece(card(index)));
    await table.tap(table.target(place(index)));
    await isIn(table, index);
    await table.settled();
  }
  await page.locator('.order-film').waitFor();
  equal('reports', (await attempts(table)).length, 5);
}, PHONE);

await runChecks();
