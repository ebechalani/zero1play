// Plays all three ways of this game with a mouse, with fingers and with keys only, and uses the teacher's list of pairs.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const GAME = 'demo=engines/drag-drop/drag-drop&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
/** What belongs together in the demos. Everything else belongs to itself: a picture to its shadow and to its word. */
const PARTNERS = Object.fromEntries(
  'milk cow, egg hen, honey bee, haystack horse, toothbrush toothpaste, soap towel, key padlock, socks shoe, spoon cup, umbrella rain, leaf tree, banana monkey'.split(', ').map((pair) => pair.split(' ')),
);

/** Every piece in the tray, with the place where it belongs or null. */
const waiting = ({ page }) =>
  page.evaluate((partners) => {
    const places = new Set([...document.querySelectorAll('[data-target]')].map(({ dataset }) => dataset.target));
    return [...document.querySelectorAll('[data-piece]')].flatMap((body) => {
      if (body.closest('[data-target]')) return [];
      const thing = body.dataset.piece.slice(2);
      return [[body.dataset.piece, [`t:${thing}`, `t:${partners[thing]}`].find((id) => places.has(id)) ?? null]];
    });
  }, PARTNERS);
const fitting = async (table) => (await waiting(table)).filter(([, place]) => place !== null);

/** What the player heard from the game, without words that were said. */
const reports = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const right = (pieces) => pieces.map(([id]) => `attempt ${id}: correct (${id.slice(2)})`);
const wasSaid = async (table, id) => (await table.log()).includes(`sayResource ${id}`);

const drag = async (table, piece, place) => table.mouse(await table.at(table.piece(piece)), await table.at(table.target(place)));
const swipe = async (table, piece, place) => table.swipe(await table.at(table.piece(piece)), await table.at(table.target(place)));
/** A button of the harness, at once: no waiting until nothing moves around it. */
const press = (page, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true }).dispatchEvent('click');

/** Waits until the round is over and the next one lies there, so that a second report would have been seen. */
async function nextRound({ page }) {
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'));
  await page.waitForFunction(() => !document.querySelector('[data-target] [data-piece]'));
}

/** Walks with a key until something has the focus. */
async function walk(table, key, goal) {
  for (let i = 0; i < 20; i++) {
    if ((await table.focused()) === goal) return;
    await table.page.keyboard.press(key);
  }
  throw new Error(`${key} does not lead to "${goal}"`);
}

/* ---------- Whole rounds ---------- */

check('shadows with a quick mouse', `${GAME}Shadows`, async (table) => {
  const [first, ...others] = await fitting(table);
  await drag(table, ...first);
  // This place is full now, and nobody hears about it.
  await drag(table, others[0][0], first[1]);
  await table.settled();
  equal('a second picture in the same place', await table.whereIs(others[0][0]), null);
  // The next one leaves before the last one has arrived.
  for (const piece of others) await drag(table, ...piece);
  // All at once: on a busy computer the next round is there before the last one was asked about.
  await table.page.waitForFunction((all) => all.every(([piece, place]) => document.querySelector(`[data-target="${place}"] [data-piece="${piece}"]`)), [first, ...others]);
  await nextRound(table);
  equal('reports', await reports(table), [...right([first, ...others]), 'complete']);
});

check('pairs with fingers on a phone', `${GAME}Pairs&lang=ar`, async (table) => {
  const [first, ...others] = await fitting(table);
  const spot = async (locator, id) => ({ ...(await table.at(locator)), id });
  const [from, to] = [await spot(table.piece(first[0]), 0), await spot(table.target(first[1]), 0)];
  const [second, wrong] = [await spot(table.piece(others[0][0]), 1), await spot(table.target(others[0][1]), 1)];
  await table.touch('touchStart', from);
  await table.touch('touchStart', from, second);
  await table.touch('touchMove', to, wrong);
  await table.touch('touchEnd');
  await table.settled();
  equal('two at once', [await table.whereIs(first[0]), await table.whereIs(others[0][0])], [first[1], null]);
  for (const piece of others) await swipe(table, ...piece);
  await nextRound(table);
  equal('reports', await reports(table), [...right([first, ...others]), 'complete']);
}, PHONE);

check('words with two taps', `${GAME}Words&tap=1`, async (table) => {
  const pieces = await fitting(table);
  for (const [piece, place] of pieces) {
    await table.tap(table.piece(piece));
    await table.page.locator(`[data-place="${place}"]`).waitFor();
    equal('the word was given away', await wasSaid(table, piece.slice(2)), false);
    // An impatient finger. The second tap must not count as another answer.
    await table.tap(table.target(place));
    await table.tap(table.target(place));
    equal('the word was said', await wasSaid(table, piece.slice(2)), true);
  }
  await nextRound(table);
  equal('reports', await reports(table), [...right(pieces), 'complete']);
}, PHONE);

check('pairs with keys, and nothing moves', `${GAME}Pairs&reduced=1`, async (table) => {
  const { keyboard } = table.page;
  const pieces = await fitting(table);
  await walk(table, 'Tab', `piece ${pieces[0][0]}`);
  await keyboard.press('Enter');
  await keyboard.press('Escape');
  for (const [piece, place] of pieces) {
    equal('the focus', await table.focused(), `piece ${piece}`);
    await keyboard.press('Enter');
    await walk(table, 'ArrowRight', `place ${place}`);
    await keyboard.press('Enter');
  }
  await nextRound(table);
  equal('reports', await reports(table), [...right(pieces), 'complete']);
});

check('flags have the same shadow, and each of them is right', `${GAME}ShadowsAlike`, async (table) => {
  const pieces = await waiting(table);
  const [first, second] = pieces.filter(([, place]) => place);
  const [stranger] = pieces.find(([, place]) => !place);
  // The one that was not asked for takes the first place, and the first one takes the second place.
  await drag(table, stranger, first[1]);
  await drag(table, first[0], second[1]);
  await table.settled();
  equal('their places', [await table.whereIs(stranger), await table.whereIs(first[0]), await table.whereIs(second[0])], [first[1], second[1], null]);
  equal('pictures that are left over and still awake', await table.page.locator('[data-piece]:not([aria-disabled])').count(), 0);
  await nextRound(table);
  equal('reports', await reports(table), [...right([[stranger], first]), 'complete']);
});

/* ---------- Misses, hints and the answer ---------- */

check('a miss glides home and may try again', `${GAME}Shadows&level=3`, async (table) => {
  const all = await waiting(table);
  const [first, second] = all.filter(([, place]) => place);
  const [stranger] = all.find(([, place]) => !place);
  await drag(table, first[0], second[1]);
  await drag(table, stranger, first[1]);
  await table.settled();
  equal('their places', [await table.whereIs(first[0]), await table.whereIs(stranger)], [null, null]);
  equal('how far from home', [await table.offset(first[0]), await table.offset(stranger)].map(Math.round), [0, 0]);
  await drag(table, ...first);
  const misses = [first[0], stranger].map((id) => `attempt ${id}: retry (${id.slice(2)})`);
  equal('reports', await reports(table), [...misses, ...right([first])]);
});

check('a picture that fits nowhere steps aside', `${GAME}ShadowsExtremes&level=2`, async (table) => {
  const { page } = table;
  const isAside = (id) => page.locator(`[data-piece="${id}"][aria-disabled]`).count();
  const all = await waiting(table);
  const [stranger] = all.find(([, place]) => !place);
  const places = all.flatMap(([, place]) => place ?? []);
  await drag(table, stranger, places[0]);
  await table.settled();
  equal('after one try it is aside', await isAside(stranger), 0);
  // The second time with keys, because they must not lose their way.
  await walk(table, 'Tab', `piece ${stranger}`);
  await page.keyboard.press('Enter');
  await walk(table, 'Tab', `place ${places[1]}`);
  await page.keyboard.press('Enter');
  await table.settled();
  equal('after two tries it is aside', await isAside(stranger), 1);
  equal('the focus', await table.focused(), `piece ${stranger}`);
  const told = (await table.log()).filter((line) => line.includes('This picture has no place here. Let it rest.'));
  equal('words for ears and for a screen reader', told.map((line) => line.split(' ')[0]), ['say', 'announce']);
  equal('the last thing a screen reader says', (await table.log()).findLast((line) => line.startsWith('announce')), told[1]);
  await page.keyboard.press('ArrowLeft');
  truthy('the arrow keys do not go on', (await table.focused()) !== `piece ${stranger}`);
});

check('hints leave two places, then one', `${GAME}WordsExtremes&level=3`, async (table) => {
  const { page } = table;
  await press(page, 'Hint');
  const id = await page.locator('[data-piece]:has([data-state="hint"])').getAttribute('data-piece');
  equal('places that turned pale', await page.locator('[data-target][data-quiet]').count(), 6);
  await table.piece(id).click();
  equal('places that wait', await page.locator('[data-place]').count(), 2);
  equal('its name was said', await wasSaid(table, id.slice(2)), true);
  await page.keyboard.press('Escape');
  await press(page, 'Hint');
  const place = await page.locator('[data-target][data-hint]').getAttribute('data-target');
  await table.piece(id).click();
  equal('places that wait after the second hint', await page.locator('[data-place]').count(), 1);
  await table.target(place).click();
  equal('reports', await reports(table), right([[id]]));
});

check('the answer', `${GAME}PairsExtremes&level=3`, async (table) => {
  const { page } = table;
  const all = await waiting(table);
  const [first, stranger] = [all.find(([, place]) => place), all.find(([, place]) => !place)];
  await drag(table, ...first);
  await press(page, 'Show answer');
  // One after the other.
  await page.waitForFunction(() => document.querySelectorAll('[data-target] [data-piece]').length === 8);
  await table.settled();
  equal('places and pictures in them', [await page.locator('[data-target]').count(), await page.locator('[data-target] [data-piece]').count()], [8, 8]);
  equal('pictures that fit nowhere', (await waiting(table)).map(([, place]) => place), [null, null, null]);
  await drag(table, stranger[0], first[1]);
  equal('reports', await reports(table), right([first]));
});

check('a hint says its picture, and is over when that is in its place', `${GAME}Shadows&level=2`, async (table) => {
  const { page } = table;
  await press(page, 'Hint');
  await press(page, 'Hint');
  const id = await page.locator('[data-piece]:has([data-state="hint"])').getAttribute('data-piece');
  const words = (await table.log()).filter((line) => line.startsWith('say '));
  equal('two places, then one', words.map((line) => line.replace(/^say "[^.]+/, '')), ['. Here or there?"', '. Here!"']);
  await drag(table, id, `t:${id.slice(2)}`);
  await table.settled();
  equal('nothing is given away any more', [await page.locator('[data-target][data-hint], [data-target][data-quiet]').count(), await page.locator('[data-state="hint"]').count()], [0, 0]);
  // So a mistake is possible again.
  const [first, second] = await fitting(table);
  await drag(table, first[0], second[1]);
  await table.settled();
  equal('reports', await reports(table), [...right([[id]]), `attempt ${first[0]}: retry (${first[0].slice(2)})`]);
});

check('the answer brings one pair after the other, says it, and waits behind a menu', `${GAME}Pairs&level=3`, async (table) => {
  const { page } = table;
  const there = () => page.locator('[data-target] [data-piece]').count();
  const names = async () => (await table.log()).flatMap((line) => line.match(/^sayResource (.*)/)?.[1] ?? []);
  await press(page, 'Show answer');
  await page.waitForFunction(() => document.querySelector('[data-target] [data-piece]'));
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent.startsWith('sayResource')).length > 1);
  await press(page, 'Pause');
  const before = await there();
  const [piece, partner] = await names();
  equal('a picture and its partner were said', PARTNERS[piece], partner);
  // So long that the next one would have come.
  await page.waitForTimeout(2500);
  equal('behind the menu', await there(), before);
  await press(page, 'Pause');
  await page.waitForFunction(() => document.querySelectorAll('[data-target] [data-piece]').length === 5);
});

/* ---------- What can get in the way ---------- */

check('the window turns in the middle of a round', `${GAME}Pairs&level=2`, async (table) => {
  const { page } = table;
  const [first, ...others] = await fitting(table);
  await drag(table, ...first);
  for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const { x } = await table.at(table.target(first[1]));
    await page.setViewportSize(size);
    // Everything glides to its new place.
    await page.waitForTimeout(1500);
    truthy('the places did not move', Math.abs((await table.at(table.target(first[1]))).x - x) > 20);
  }
  equal('the first picture', await table.whereIs(first[0]), first[1]);
  for (const piece of others) await drag(table, ...piece);
  await nextRound(table);
  equal('reports', await reports(table), [...right([first, ...others]), 'complete']);
});

check('a pause, also in the middle of the ending', `${GAME}Words&speed=0.5`, async (table) => {
  const { page } = table;
  const pieces = await fitting(table);
  await press(page, 'Pause');
  await drag(table, ...pieces[0]);
  equal('reports in the pause', await reports(table), []);
  await press(page, 'Pause');
  for (const piece of pieces) await drag(table, ...piece);
  await press(page, 'Pause');
  // All pictures have made their little jump. Without the pause the round would be over.
  await page.waitForFunction(() => document.querySelector('.dd-stage[data-done]') && document.getAnimations().every(({ animationName }) => animationName !== 'dd-hop'));
  await press(page, 'Pause');
  await nextRound(table);
  equal('reports', await reports(table), [...right(pieces), 'complete']);
});

/* ---------- The teacher's list ---------- */

const rows = (page) => page.locator('.dd-editor-pair').evaluateAll((pairs) => pairs.map((pair) => [...pair.querySelectorAll('button')].map((button) => button.textContent.trim()).join('+')));
const focusedTool = (page) => page.evaluate(() => `${document.activeElement.dataset.tool} ${[...document.querySelectorAll('.dd-editor li')].indexOf(document.activeElement.closest('li'))}`);

check('pairs move, go and come with keys', `${GAME}EditorNarrow`, async ({ page }) => {
  const press = (key) => page.keyboard.press(key);
  const [milk, egg, honey, hay, brush] = await rows(page);
  await page.locator('[data-tool="down"]').first().focus();
  await press('ArrowDown');
  equal('one down', await rows(page), [egg, milk, honey, hay, brush]);
  equal('the focus goes with it', await focusedTool(page), 'down 1');
  for (let i = 0; i < 5; i++) await press('ArrowDown');
  equal('to the end', await rows(page), [egg, honey, hay, brush, milk]);
  equal('the focus at the end', await focusedTool(page), 'up 4');
  await press('Enter');
  equal('one up', await rows(page), [egg, honey, hay, milk, brush]);
  await page.locator('[data-tool="remove"]').nth(4).focus();
  await press('Enter');
  equal('one less', await rows(page), [egg, honey, hay, milk]);
  equal('the focus after it', await focusedTool(page), 'remove 3');
  for (let i = 0; i < 4; i++) await press('Enter');
  equal('nothing left', await rows(page), []);
  equal('the focus at last', await focusedTool(page), 'add -1');
  await press('Enter');
  equal('a new pair', (await rows(page)).length, 1);
});

check('pairs are suggested until there are none', `${GAME}EditorEmpty`, async ({ page }) => {
  const suggest = page.getByRole('button', { name: 'Suggest pairs' });
  await suggest.click();
  const first = await rows(page);
  equal('suggestions', first.length, 4);
  truthy(`the game has a key and a padlock, but they are not among ${first}`, first.some((pair) => pair.includes('padlock')));
  await page.locator('[data-tool="remove"]').first().click();
  for (let i = 0; i < 5; i++) await suggest.click();
  const all = await rows(page);
  equal('different suggestions', new Set(all).size, all.length);
  truthy('a pair that was removed comes back', !all.includes(first[0]));
  truthy('it does not say that this was all', await page.locator('.dd-editor [role="status"]:not(.sr-only)').isVisible());
});

check('problems stand beside the pair', `${GAME}EditorProblems`, async ({ page }) => {
  const problems = page.locator('.dd-editor li .dd-editor-note');
  equal('problems', await problems.count(), 3);
  // With keys, because in Safari a click gives no button the focus.
  await page.locator('.dd-editor-pair > button').first().press('Enter');
  equal('problems with another picture', await problems.count(), 2);
  truthy('the focus is lost', await page.evaluate(() => document.activeElement.matches('.dd-editor-pair > button')));
});

await runChecks();
