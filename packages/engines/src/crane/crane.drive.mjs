// Plays the crane in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/crane/crane.drive.mjs          everything
//   node packages/engines/src/crane/crane.drive.mjs keys     only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { hasMadeWay, nextTo, solve, spotOf, waysFrom } from './world.ts';

const demo = (more = '') => `demo=engines/crane/crane&name=Game${more}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const KEYS = { up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', left: 'ArrowLeft' };

/* ---------- What is in the yard ---------- */

/** The yard as it can be seen: its size, the posts, where the things are and where they belong. */
const yardOf = async ({ page }) => {
  const seen = await page.evaluate(() => {
    const axis = (element, name) => Number(element.style.getPropertyValue(name));
    const all = (selector) => [...document.querySelectorAll(selector)];
    const tiles = all('.cr-tile');
    return {
      cols: Math.max(...tiles.map((tile) => axis(tile, '--x'))) + 1,
      rows: Math.max(...tiles.map((tile) => axis(tile, '--y'))) + 1,
      posts: all('.cr-post').map((post) => Number(post.dataset.place)),
      places: all('.cr-thing').map((thing) => Number(thing.dataset.place)),
      goals: all('.cr-drawn:not(.cr-drawn-post)').map((thing) => ({ x: axis(thing, '--x'), y: axis(thing, '--y') })),
      held: Number(document.querySelector('.cr-thing[data-held]')?.dataset.thing ?? -1),
    };
  });
  return { ...seen, goals: seen.goals.map(({ x, y }) => y * seen.cols + x) };
};
/** Waits until something is true on the page. When it never is, the message says what there was instead. */
const until = (table, what, isTrue, about) =>
  table.page.waitForFunction(isTrue, about).catch(async () => {
    throw new Error(`waited in vain until ${what}. The yard: ${JSON.stringify(await yardOf(table))}, the log: ${(await table.log()).slice(-12).join(' | ')}`);
  });
const holds = (table, thing) => until(table, `the crane holds thing ${thing}`, (thing) => document.querySelector(`.cr-thing[data-thing="${thing}"][data-held]`), thing);
const holdsAny = (table) => until(table, 'the crane holds something', () => document.querySelector('.cr-thing[data-held]'));
const isAt = (table, thing, place) => until(table, `thing ${thing} is at ${place}`, ([thing, place]) => document.querySelector(`.cr-thing[data-thing="${thing}"]`).dataset.place === String(place), [thing, place]);
/** The middle of a place, in pixels of the page. */
const spot = async ({ page }, place) => {
  const { cols, rows } = await yardOf({ page });
  const box = await page.locator('.cr-land').last().boundingBox();
  const { x, y } = spotOf({ cols }, place);
  return { x: box.x + ((x + 0.5) * box.width) / cols, y: box.y + ((y + 0.5) * box.height) / rows };
};
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = (table, report) => until(table, `the log says "${report}"`, (report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report);
const button = ({ page }, direction) => page.locator(`.cr-petal[data-direction="${direction}"]`);

/** Solves a round as the solution says: `carry` moves the thing on the magnet one place. */
async function solveRound(table, fetchThing, carry) {
  await holdsAny(table);
  const yard = await yardOf(table);
  const trips = solve(yard, yard.places, yard.goals);
  const now = [...yard.places];
  for (const { thing, way } of trips) {
    await fetchThing(thing);
    await holds(table, thing);
    for (const direction of way) {
      now[thing] = nextTo(yard, now[thing], direction);
      await carry(direction, now[thing]);
      await isAt(table, thing, now[thing]);
    }
  }
  await reported(table, 'complete');
  const answers = await reports(table);
  equal('one right answer for each thing', [...answers].sort(), [...yard.places.map((_, i) => `attempt thing-${i}: correct`), 'complete'].sort());
}

/* ---------- Whole rounds ---------- */

check('a mouse drags every thing to its place', demo('&level=2&round=3'), async (table) => {
  await holdsAny(table);
  const yard = await yardOf(table);
  const trips = solve(yard, yard.places, yard.goals);
  for (const [i, { thing, to }] of trips.entries()) {
    await table.mouse(await spot(table, yard.places[thing]), await spot(table, to), { steps: 6 });
    // After the last one the next round may already be there.
    if (i < trips.length - 1) await isAt(table, thing, to);
  }
  await reported(table, 'complete');
  equal('the reports', (await reports(table)).filter((line) => !line.endsWith('correct')), ['complete']);
});

check('a finger steers with the joystick around the posts', demo('&level=3&round=2&lang=ar'), async (table) => {
  await solveRound(table, async (thing) => table.page.touchscreen.tap(...Object.values(await spot(table, (await yardOf(table)).places[thing]))), (direction) => table.tap(button(table, direction)));
}, PHONE);

check('keys alone are enough', demo('&level=2&lang=fr'), async (table) => {
  await solveRound(
    table,
    async (thing) => {
      for (let i = 0; i < 12 && (await yardOf(table)).held !== thing; i++) {
        await table.page.keyboard.press('Space');
        await holdsAny(table);
      }
    },
    (direction) => table.page.keyboard.press(KEYS[direction]),
  );
});

check('a finger drags a thing home on a phone', demo('&level=1'), async (table) => {
  await holdsAny(table);
  const { places, goals } = await yardOf(table);
  await table.swipe(await spot(table, places[0]), await spot(table, goals[0]));
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt thing-0: correct', 'complete']);
}, PHONE);

/* ---------- Single things ---------- */

check('an arrow is never deaf: it hurries the crane, and moves no thing by surprise', demo('&level=2&speed=0.1&paused=1'), async (table) => {
  await table.page.locator('.cr-thing').first().waitFor();
  const before = await yardOf(table);
  truthy('the crane does not wait behind the menu', before.held < 0);
  const travels = await table.page.evaluate(async () => {
    const drawn = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    // The crane only begins to wait when the menu closes, so a slow computer is not too late.
    document.querySelector('.z1-harness-bar [aria-label="Pause"]').click();
    await drawn();
    for (let i = 0; i < 4; i++) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await drawn();
    return document.querySelector('.cr-yard').style.getPropertyValue('--ms');
  });
  truthy('the crane does not start', travels !== '0ms');
  equal('the places', (await yardOf(table)).places, before.places);
});

check('a crane that was called to a thing in its place goes on by itself', demo('&level=1&round=2'), async (table) => {
  await holdsAny(table);
  const { held, places, goals } = await yardOf(table);
  await table.mouse(await spot(table, places[held]), await spot(table, goals[held]), { steps: 4 });
  await isAt(table, held, goals[held]);
  await table.page.locator(`.cr-thing[data-thing="${held}"]`).press('Enter');
  await holds(table, held);
  await holds(table, 1 - held);
});

check('two taps are enough: the thing goes where one points', demo('&level=1&tap=1'), async (table) => {
  await holdsAny(table);
  const { x, y } = await spot(table, (await yardOf(table)).goals[0]);
  await table.page.mouse.click(x, y);
  await reported(table, 'complete');
});

check('a finger may begin beside the thing, and leads it from there', demo('&level=1&round=1'), async (table) => {
  await holdsAny(table);
  const yard = await yardOf(table);
  const way = waysFrom(yard, [], yard.places[0]).get(yard.goals[0]);
  const beside = nextTo(yard, yard.places[0], way[0]);
  await table.mouse(await spot(table, beside), await spot(table, yard.goals[0]), { steps: 4 });
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt thing-0: correct', 'complete']);
});

check('holding a button goes on until the yard ends', demo('&level=2'), async (table) => {
  await holdsAny(table);
  const yard = await yardOf(table);
  // A thing with a free way of at least two places that does not lead across its own place.
  const free = (thing, direction) => {
    const way = [];
    for (let place = nextTo(yard, yard.places[thing], direction); place !== null && !yard.places.includes(place); place = nextTo(yard, place, direction)) way.push(place);
    return way.includes(yard.goals[thing]) ? [] : way;
  };
  const [thing, direction] = yard.places.flatMap((_, thing) => Object.keys(KEYS).map((direction) => [thing, direction])).sort((a, b) => free(...b).length - free(...a).length)[0];
  truthy('no thing has two free places', free(thing, direction).length >= 2);
  const from = await spot(table, yard.places[thing]);
  if (yard.held !== thing) await table.page.mouse.click(from.x, from.y);
  await holds(table, thing);
  const { x, y } = await table.at(button(table, direction));
  await table.page.mouse.move(x, y);
  await table.page.mouse.down();
  await isAt(table, thing, free(thing, direction).at(-1));
  await table.page.mouse.up();
  await table.page.waitForTimeout(400);
  equal('it stays there', (await yardOf(table)).places[thing], free(thing, direction).at(-1));
});

check('a thing that is left in a wrong place counts once, and nothing moves onto another one', demo('&level=3&round=1'), async (table) => {
  await holdsAny(table);
  const start = await yardOf(table);
  // Bump into everything around: whatever is in the way stays, and nothing is reported.
  const blocked = Object.keys(KEYS).filter((direction) => {
    const next = nextTo(start, start.places[start.held], direction);
    return next === null || start.posts.includes(next) || start.places.includes(next);
  });
  for (const direction of blocked) await table.page.keyboard.press(KEYS[direction]);
  equal('the places after bumping', (await yardOf(table)).places, start.places);
  equal('the reports after bumping', await reports(table), []);
  const open = Object.keys(KEYS).find((direction) => !blocked.includes(direction) && nextTo(start, start.places[start.held], direction) !== start.goals[start.held]);
  truthy('there is a free direction', open);
  await table.page.keyboard.press(KEYS[open]);
  const { places } = await yardOf(table);
  // It only counts when the thing could have gone home, and has not made way for the next one: otherwise it has stepped aside.
  const other = places.findIndex((_, i) => i !== start.held && !hasMadeWay(start, places, start.goals, start.held, start.places[start.held], i));
  await table.page.locator(`.cr-thing[data-thing="${other}"]`).press('Enter');
  await holds(table, other);
  const canGoHome = waysFrom(start, places.toSpliced(start.held, 1), places[start.held]).has(start.goals[start.held]);
  truthy('this round does not show what is to be shown', canGoHome);
  await reported(table, `attempt thing-${start.held}: retry`);
  equal('the reports', await reports(table), [`attempt thing-${start.held}: retry`]);
});

check('hints show which thing, then where it belongs', demo('&level=2&hint=2'), async (table) => {
  await holdsAny(table);
  const { held, goals, cols } = await yardOf(table);
  equal('the marked place', await table.page.locator('.cr-place').evaluate((mark) => [Number(mark.style.getPropertyValue('--x')), Number(mark.style.getPropertyValue('--y'))]), Object.values(spotOf({ cols }, goals[held])));
  equal('marked on the plan', await table.page.locator('.cr-drawn[data-twin]').count(), 1);
});

check('whoever lets another thing pass has made no mistake', demo('&level=3&round=1'), async (table) => {
  await holdsAny(table);
  const start = await yardOf(table);
  const open = Object.keys(KEYS).find((direction) => {
    const next = nextTo(start, start.places[start.held], direction);
    return next !== null && ![...start.posts, ...start.places, start.goals[start.held]].includes(next);
  });
  await table.page.keyboard.press(KEYS[open]);
  const { places } = await yardOf(table);
  const next = places.findIndex((_, i) => i !== start.held && hasMadeWay(start, places, start.goals, start.held, start.places[start.held], i));
  truthy('this round does not show what is to be shown', next >= 0);
  await table.page.locator(`.cr-thing[data-thing="${next}"]`).press('Enter');
  await holds(table, next);
  equal('the reports', await reports(table), []);
});

const pause = ({ page }) => page.evaluate(() => document.querySelector('.z1-harness-bar [aria-label="Pause"]').click());
const hint = ({ page }) => page.evaluate(() => document.querySelector('.z1-harness-top button').click());

check('help is heard, and it is for one thing only', demo('&level=2'), async (table) => {
  await holdsAny(table);
  const { held, places, goals, ...yard } = await yardOf(table);
  await hint(table);
  await until(table, 'the friend says what is missing', () => document.querySelector('.z1-harness-log').textContent.includes('say "Not in its place yet'));
  equal('places that are shown after the first hint', await table.page.locator('.cr-place').count(), 0);
  await hint(table);
  await until(table, 'the friend says where it belongs', () => document.querySelector('.z1-harness-log').textContent.includes('say "Here is the right place'));
  await table.page.locator('.cr-place').waitFor();
  const way = waysFrom(yard, places.toSpliced(held, 1), places[held]).get(goals[held]);
  for (const direction of way) await table.page.keyboard.press(KEYS[direction]);
  await reported(table, `attempt thing-${held}: correct`);
  await until(table, 'the crane holds the next thing', (before) => (document.querySelector('.cr-thing[data-held]')?.dataset.thing ?? before) !== before, String(held));
  equal('places that are shown for the next thing', await table.page.locator('.cr-place, .cr-drawn[data-twin]').count(), 0);
});

check('the first hint on the first level says more than the plan shows already', demo('&level=1'), async (table) => {
  await holdsAny(table);
  await table.page.locator('.cr-drawn[data-twin]').waitFor();
  await hint(table);
  await table.page.locator('.cr-place').waitFor();
});

check('the last word is heard before the praise', demo('&level=1'), async (table) => {
  await solveRound(table, async () => {}, (direction) => table.page.keyboard.press(KEYS[direction]));
  const log = await table.log();
  const [last, word, end] = ['attempt thing-0: correct', 'say "Everything looks like the plan."', 'complete'].map((line) => log.indexOf(line));
  truthy(`the last thing, the word and the praise came as ${last}, ${word}, ${end}`, last >= 0 && last < word && word < end);
});

check('behind the menu the solution waits too', demo('&level=3&round=3&reveal=1&paused=1'), async (table) => {
  await table.page.waitForTimeout(3000);
  const { places, goals } = await yardOf(table);
  truthy('things have moved behind the menu', places.every((place, i) => place !== goals[i]));
  await pause(table);
  await until(table, 'the solution is over', () => document.querySelector('.cr-stage[data-done]'));
});

check('the solution is played in time, and is no answer', demo('&level=3&round=3&reveal=1'), async (table) => {
  await table.page.waitForTimeout(6300);
  const { places, goals } = await yardOf(table);
  equal('the places', places, goals);
  equal('the reports', await reports(table), []);
});

check('while the game is paused nothing moves', demo('&level=1&paused=1'), async (table) => {
  const before = await yardOf(table);
  await table.page.waitForTimeout(900);
  for (const key of Object.values(KEYS)) await table.page.keyboard.press(key);
  const { x, y } = await spot(table, before.goals[0]);
  await table.page.mouse.click(x, y);
  await table.page.waitForTimeout(500);
  equal('the yard', await yardOf(table), before);
  equal('the reports', await reports(table), []);
});

check('a new size of the window moves nothing', demo('&level=2'), async (table) => {
  await holdsAny(table);
  const before = await yardOf(table);
  await table.page.setViewportSize({ width: 390, height: 844 });
  await until(table, 'all parts have their place on the smaller stage', () => {
    const [stage, ...parts] = ['.cr-stage', '.cr-yard', '.cr-plan', '.cr-pad'].map((part) => document.querySelector(part).getBoundingClientRect());
    return stage.width <= 390 && parts.every(({ left, top, right, bottom }) => left >= stage.left - 1 && top >= stage.top - 1 && right <= stage.right + 1 && bottom <= stage.bottom + 1);
  });
  equal('the yard', await yardOf(table), before);
});

await runChecks();
