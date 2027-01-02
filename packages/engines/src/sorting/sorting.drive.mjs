// Sorts with a mouse, with fingers, with taps and with keys only, and uses the teacher's baskets.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const GAME = 'demo=engines/sorting/sorting&name=';
/** Checks with many pictures do not have to wait for every little movement. */
const FAST = '&speed=4';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
/** Where the pictures of the demos belong. */
const HOMES = {
  farm: ['cow', 'sheep', 'horse', 'hen', 'duck', 'cat'],
  savanna: ['lion', 'elephant', 'giraffe', 'zebra', 'monkey', 'crocodile'],
  sea: ['fish', 'whale', 'dolphin', 'octopus', 'crab', 'turtle'],
  forest: ['bear', 'fox', 'owl', 'rabbit', 'snake', 'butterfly'],
};
const thingOf = (piece) => piece.slice(2);
const homeOf = (piece) => Object.keys(HOMES).find((home) => HOMES[home].includes(thingOf(piece)));

const idsOf = (page, selector) => page.locator(selector).evaluateAll((bodies) => bodies.map(({ dataset }) => dataset.piece));
/** Everything that lies on the shelf and can be taken. */
const onShelf = ({ page }) => idsOf(page, '[data-piece]:not([aria-disabled])');
const inBaskets = ({ page }) => idsOf(page, '[data-target] [data-piece]');

/** What the player heard from the game, without words that were said. */
const reports = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const right = (pieces) => pieces.map((id) => `attempt ${id}: correct (${thingOf(id)})`);
const said = async (table) => (await table.log()).filter((line) => line.startsWith('say'));

const drag = async (table, piece, basket = homeOf(piece)) => table.mouse(await table.at(table.piece(piece)), await table.at(table.target(basket)), { steps: 3 });
/** A button of the harness, at once: no waiting until nothing moves around it. */
const press = (page, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true }).dispatchEvent('click');

/** Waits until everything has landed, also the thing that comes to the shelf from the line. */
const calmly = async (table, piece) => {
  await table.settled();
  await drag(table, piece);
};
/** Takes whatever comes first until the shelf is empty. Tells what was sorted. */
async function sortAll(table, put = drag) {
  const done = [];
  for (let [next] = await onShelf(table); next; [next] = await onShelf(table)) {
    truthy(`${next} came back`, !done.includes(next));
    await put(table, next);
    done.push(next);
  }
  return done;
}

/** Waits until all of them lie in their own baskets. */
const areHome = ({ page }, pieces) =>
  page.waitForFunction((homes) => homes.every(([piece, home]) => document.querySelector(`[data-target="${home}"] [data-piece="${piece}"]`)), pieces.map((piece) => [piece, homeOf(piece)]));

/** Waits until the round is over and the next one lies there, so that a second report would have been seen. */
async function nextRound({ page }) {
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'));
  await page.waitForFunction(() => !document.querySelector('[data-target] [data-piece]'));
}

/** Walks with a key until something has the focus. */
async function walk(table, key, goal) {
  for (let i = 0; i < 24; i++) {
    if ((await table.focused()) === goal) return;
    await table.page.keyboard.press(key);
  }
  throw new Error(`${key} does not lead to "${goal}"`);
}

/* ---------- Whole rounds ---------- */

check('a quick mouse', `${GAME}Three&level=2`, async (table) => {
  // The next one leaves before the last one has landed.
  const done = await sortAll(table);
  equal('pictures', done.length, 6);
  // All at once: on a busy computer the next round is there before the last one was asked about.
  await areHome(table, done);
  await nextRound(table);
  equal('reports', await reports(table), [...right(done), 'complete']);
});

check('one big thing at a time, with a finger', `${GAME}Two&level=1&lang=ar${FAST}`, async (table) => {
  const done = await sortAll(table, async (table, piece) => {
    equal('things on the shelf', await onShelf(table), [piece]);
    await table.settled();
    await table.swipe(await table.at(table.piece(piece)), await table.at(table.target(homeOf(piece))));
  });
  equal('pictures', done.length, 4);
  await nextRound(table);
  equal('reports', await reports(table), [...right(done), 'complete']);
}, PHONE);

check('taps on a small phone, and the line moves up', `${GAME}Most&level=3&tap=1${FAST}`, async (table) => {
  const places = (await onShelf(table)).length;
  const all = await idsOf(table.page, '[data-piece]');
  equal('pictures', all.length, 16);
  truthy('nobody waits', places < 16);
  const done = await sortAll(table, async (table, piece) => {
    const left = 16 - (await inBaskets(table)).length;
    equal('pictures to choose from', (await onShelf(table)).length, Math.min(left, places));
    await table.settled();
    await table.tap(table.piece(piece));
    await table.page.locator(`[data-place="${homeOf(piece)}"]`).waitFor();
    // An impatient finger. The second tap must not count as another answer.
    await table.tap(table.target(homeOf(piece)));
    await table.tap(table.target(homeOf(piece)));
    // A busy computer hears of a tap later than we do.
    await areHome(table, [piece]);
  });
  equal('all of them, once', done.toSorted(), all.toSorted());
  await nextRound(table);
  // The log of the harness is too short for all of them.
  equal('the last reports', (await reports(table)).slice(-10), [...right(done), 'complete'].slice(-10));
}, { hasTouch: true, viewport: { width: 360, height: 560 } });

check('keys only', `${GAME}Three&level=2${FAST}`, async (table) => {
  const { keyboard } = table.page;
  const pieces = await onShelf(table);
  await walk(table, 'Tab', `piece ${pieces[0]}`);
  await keyboard.press('Enter');
  await keyboard.press('Escape');
  const done = await sortAll(table, async (table, piece) => {
    equal('the focus', await table.focused(), `piece ${piece}`);
    await keyboard.press('Enter');
    await walk(table, 'ArrowRight', `place ${homeOf(piece)}`).catch(() => walk(table, 'ArrowLeft', `place ${homeOf(piece)}`));
    await keyboard.press('Enter');
  });
  await nextRound(table);
  equal('reports', await reports(table), [...right(done), 'complete']);
});

/* ---------- Misses, hints and the answer ---------- */

check('a miss glides home, and baskets and what is in them say their names', `${GAME}Fewest&level=2${FAST}`, async (table) => {
  const [piece, other] = await onShelf(table);
  const wrong = homeOf(other);
  await drag(table, piece, wrong);
  await table.settled();
  equal('its basket', await table.whereIs(piece), null);
  equal('how far from home', Math.round(await table.offset(piece)), 0);
  // The same with a tap: it flies to the basket and back.
  await table.piece(piece).click();
  equal('the thing in hand', (await said(table)).at(-1), `sayResource ${thingOf(piece)}`);
  await table.target(wrong).click();
  await table.settled();
  equal('how far from home after a tap', Math.round(await table.offset(piece)), 0);
  // Beside every basket.
  await table.mouse(await table.at(table.piece(other)), { x: 5, y: 5 });
  await table.settled();
  await drag(table, piece);
  await table.settled();
  const { x, y } = await table.at(table.piece(piece));
  await table.page.mouse.click(x, y);
  equal('the thing in its basket', (await said(table)).at(-1), `sayResource ${thingOf(piece)}`);
  await table.page.getByRole('button', { name: 'Farm', exact: true }).click();
  equal('the basket', (await said(table)).at(-1), 'say "Farm"');
  await drag(table, other);
  await nextRound(table);
  const miss = `attempt ${piece}: retry (${thingOf(piece)})`;
  equal('reports', await reports(table), [miss, miss, ...right([piece, other]), 'complete']);
});

check('hints leave two baskets, then one', `${GAME}Four&level=3`, async (table) => {
  const { page } = table;
  const [, piece] = await onShelf(table);
  // A hint is about the thing that was touched last.
  await table.piece(piece).click();
  await page.keyboard.press('Escape');
  await press(page, 'Hint');
  equal('the thing', await idsOf(page, '[data-piece]:has([data-state="hint"])'), [piece]);
  equal('baskets that turned pale', await page.locator('[data-target][data-quiet]').count(), 2);
  await drag(table, piece, await page.locator('[data-target][data-quiet]').first().getAttribute('data-target'));
  await table.settled();
  equal('an answer that cannot be right', await reports(table), []);
  await press(page, 'Hint');
  equal('the basket', await page.locator('[data-target][data-hint]').getAttribute('data-target'), homeOf(piece));
  equal('baskets that turned pale after the second hint', await page.locator('[data-target][data-quiet]').count(), 3);
  await drag(table, piece);
  equal('reports', await reports(table), right([piece]));
});

check('the answer', `${GAME}Most&level=3${FAST}`, async (table) => {
  const { page } = table;
  const [first] = await onShelf(table);
  await drag(table, first);
  await press(page, 'Show answer');
  await page.waitForFunction(() => document.querySelectorAll('[data-target] [data-piece]').length === 16);
  await table.settled();
  for (const piece of await inBaskets(table)) equal(`the basket of ${piece}`, await table.whereIs(piece), homeOf(piece));
  equal('reports', await reports(table), right([first]));
}, PHONE);

/** Waits until the game has said this. */
const isSaid = ({ page }, line) => page.waitForFunction((line) => [...document.querySelectorAll('.z1-harness-log li')].some((each) => each.textContent === line), line);

check('the baskets say their names at the beginning, because not everybody can read them', `${GAME}Three&level=2`, async (table) => {
  await isSaid(table, 'say "Farm, Savanna, Sea"');
  await press(table.page, 'Next round');
  await table.page.waitForFunction(() => !document.querySelector('[data-target] [data-piece]'));
  equal('said once', (await said(table)).length, 1);
});

check('a hint says its thing and its baskets, and is over when the thing is sorted', `${GAME}Four&level=3`, async (table) => {
  const { page } = table;
  await press(page, 'Hint');
  await press(page, 'Hint');
  const [piece] = await idsOf(page, '[data-piece]:has([data-state="hint"])');
  equal('the basket', await page.locator('[data-target][data-hint]').getAttribute('data-target'), homeOf(piece));
  const lines = await said(table);
  truthy(`two baskets to choose from: ${lines.at(-2)}`, / or .*\?"$/.test(lines.at(-2)));
  const [first, ...rest] = homeOf(piece);
  truthy(`one basket: ${lines.at(-1)}`, lines.at(-1).endsWith(`: ${first.toUpperCase()}${rest.join('')}."`));
  await drag(table, piece);
  await table.settled();
  equal('nothing is given away any more', [await page.locator('[data-target][data-hint], [data-target][data-quiet]').count(), await page.locator('[data-state="hint"]').count()], [0, 0]);
  // So a mistake is possible again.
  const [next] = await onShelf(table);
  await drag(table, next, Object.keys(HOMES).find((home) => home !== homeOf(next)));
  equal('reports', await reports(table), [...right([piece]), `attempt ${next}: retry (${thingOf(next)})`]);
});

check('the answer fills one basket after the other, says their names, and waits behind a menu', `${GAME}Three&level=3`, async (table) => {
  const { page } = table;
  await press(page, 'Show answer');
  await page.waitForFunction(() => document.querySelector('[data-target] [data-piece]'));
  await press(page, 'Pause');
  const before = (await inBaskets(table)).length;
  await page.waitForTimeout(2000);
  equal('behind the menu', (await inBaskets(table)).length, before);
  await press(page, 'Pause');
  await page.waitForFunction(() => document.querySelectorAll('[data-target] [data-piece]').length === 9);
  for (const name of ['Farm', 'Savanna', 'Sea']) await isSaid(table, `say "${name}"`);
});

check('the answer lets every basket say its whole name, also when only one thing goes into it', `${GAME}Fewest`, async (table) => {
  const { page } = table;
  // A clock in our hands, so that a busy computer changes nothing.
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 5000);
  await press(page, 'Show answer');
  let passed = 0;
  /** When a basket said its name. */
  const saidAt = async (name) => {
    for (; passed < 5000; passed += 50) {
      if ((await said(table)).includes(`say "${name}"`)) return passed;
      await page.clock.runFor(50);
      await page.waitForTimeout(40);
    }
    return Infinity;
  };
  const first = await saidAt('Farm');
  const second = await saidAt('Savanna');
  truthy(`names after ${first} and ${second} ms`, second < Infinity && second - first >= 800);
});

check('a computer that gets stuck in the middle of the answer still names the basket it goes on with', `${GAME}Three&level=3`, async (table) => {
  const { page } = table;
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 5000);
  await press(page, 'Show answer');
  await page.waitForTimeout(300);
  // Three things for each basket: first one on the farm, and then at once the second one on the savanna.
  for (const time of [750, 2444]) {
    await page.clock.fastForward(time);
    await page.waitForTimeout(300);
  }
  equal('things in the baskets', (await inBaskets(table)).length, 5);
  // Where there is a voice, the second name waits for the end of the first one.
  await page.clock.resume();
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'say "Savanna"'));
  equal('names', (await said(table)).filter((line) => /"(Farm|Savanna)"/.test(line)), ['say "Farm"', 'say "Savanna"']);
});

/* ---------- What can get in the way ---------- */

check('the window turns in the middle of a round', `${GAME}Three&level=2${FAST}`, async (table) => {
  const { page } = table;
  const pieces = await onShelf(table);
  await drag(table, pieces[4]);
  await drag(table, pieces[0]);
  for (const size of [{ width: 360, height: 560 }, { width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const { x } = await table.target('sea').boundingBox();
    await page.setViewportSize(size);
    // Everything glides to its new place.
    await page.waitForTimeout(1500);
    truthy('the baskets did not move', Math.abs((await table.target('sea').boundingBox()).x - x) > 20);
  }
  equal('what is in the baskets', (await inBaskets(table)).toSorted(), [pieces[0], pieces[4]].toSorted());
  equal('all pictures, once', (await idsOf(page, '[data-piece]')).toSorted(), pieces.toSorted());
  const done = await sortAll(table, calmly);
  await nextRound(table);
  equal('reports', await reports(table), [...right([pieces[4], pieces[0], ...done]), 'complete']);
});

check('a pause, also in the middle of the ending', `${GAME}Fewest&speed=0.5`, async (table) => {
  const { page } = table;
  await press(page, 'Pause');
  await drag(table, (await idsOf(page, '[data-piece]'))[0]);
  equal('reports in the pause', await reports(table), []);
  await press(page, 'Pause');
  const done = await sortAll(table, calmly);
  await press(page, 'Pause');
  // The baskets have made their little jump. Without the pause the round would be over.
  await page.waitForFunction(() => document.querySelector('.sort-stage[data-done]') && document.getAnimations().every(({ animationName }) => animationName !== 'sort-cheer'));
  await press(page, 'Pause');
  await nextRound(table);
  equal('reports', await reports(table), [...right(done), 'complete']);
});

/* ---------- The teacher's baskets ---------- */

/** What lies in every basket, and at last what was left out. */
const lists = (page) => page.locator('.sort-editor ul').evaluateAll((lists) => lists.map((list) => [...list.querySelectorAll('[data-picture]')].map(({ dataset }) => dataset.picture)));
const focusedPicture = (page) => page.evaluate(() => document.activeElement.dataset.picture ?? null);

check('the teacher moves pictures and baskets, and sorts by a fact', `${GAME}EditorNarrow`, async ({ page }) => {
  const { keyboard } = page;
  await page.locator('[data-picture="hen"]').focus();
  await keyboard.press('Enter');
  await keyboard.press('ArrowDown');
  await keyboard.press('Enter');
  const [farm, , sea] = await lists(page);
  equal('the farm', farm, ['cow', 'sheep', 'horse', 'duck', 'cat']);
  equal('the sea', sea, [...HOMES.sea, 'hen']);
  equal('the focus goes with it', await focusedPicture(page), 'hen');
  await keyboard.press('Enter');
  await page.getByRole('menuitem', { name: 'Take out of the game' }).click();
  equal('the sea without it', (await lists(page))[2], HOMES.sea);
  equal('the focus on its neighbour', await focusedPicture(page), 'turtle');
  // The same with the mouse.
  await page.locator('[data-picture="cow"]').dragTo(page.locator('.sort-editor-basket').nth(1));
  equal('the savanna', (await lists(page))[1], [...HOMES.savanna, 'cow']);

  const lengths = async () => (await lists(page)).map(({ length }) => length);
  await page.getByRole('button', { name: 'Remove basket: Sea' }).click();
  equal('three baskets, and at last what lies in none', await lengths(), [4, 7, 6, 6]);
  await page.locator('[data-picture="whale"]').click();
  await page.getByRole('menuitem', { name: 'Put into Farm' }).click();
  equal('the whale on the farm', await lengths(), [5, 7, 6, 5]);
  await page.getByRole('button', { name: 'Add a basket' }).click();
  equal('a new basket', await page.locator('.sort-editor-note').count(), 1);
  await page.locator('[data-add]').last().click();
  equal('with pictures, but without a name', [(await lengths())[3], await page.locator('.sort-editor-note').count()], [2, 1]);
  await page.locator('.sort-editor-basket').last().getByRole('textbox').fill('Sky');
  equal('and a name', await page.locator('.sort-editor-note').count(), 0);

  const all = (await lists(page)).flat();
  const [fact] = await page.locator('.sort-editor-facts button').all();
  equal('sorted by a fact', await fact.getAttribute('aria-pressed'), 'false');
  await fact.click();
  equal('sorted by a fact, after a touch', await fact.getAttribute('aria-pressed'), 'true');
  equal('no picture is lost', (await lists(page)).flat().toSorted(), all.toSorted());
});

await runChecks();
