// Clears the car park in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/traffic/traffic.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { rangeOf, wayOut } from './jam.ts';

const MOVING = 'demo=engines/traffic/traffic&name=Game';
/** In calm mode, where nobody has to wait for a vehicle. */
const GAME = `${MOVING}&reduced=1`;

/** The car park as it stands on the screen, for our own search. */
const read = async ({ page }) => {
  const cars = await page.evaluate(() =>
    [...document.querySelectorAll('.tf-car')].map((car) => {
      const of = (name) => Number(car.style.getPropertyValue(name));
      return { col: of('--col'), row: of('--row'), length: Math.max(of('--long'), of('--high')), isAcross: car.hasAttribute('data-across') };
    }),
  );
  return {
    jam: { vehicles: cars.map(({ col, row, length, isAcross }) => ({ length, isAcross, lane: isAcross ? row : col })) },
    places: cars.map(({ col, row, isAcross }) => (isAcross ? col : row)),
  };
};
const car = ({ page }, i) => page.locator('.tf-car').nth(i);
const still = ({ page }) => page.waitForFunction(() => document.getAnimations().every((a) => !a.effect?.target?.matches('.tf-car, .tf-boom, .tf-body') || a.effect.getTiming().iterations === Infinity || a.playState === 'finished'));
const log = async ({ log }, pattern) => (await log()).filter((line) => pattern.test(line));
const complete = async (table) => {
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'));
  return log(table, /^(attempt|complete)/);
};
const PERFECT = ['attempt short: correct', 'attempt elegant: correct', 'attempt out: correct', 'complete'];

/** Pulls a vehicle to its new place, from its middle. */
const pull = async (table, { vehicle, to }, how, options) => {
  await still(table);
  const { jam, places } = await read(table);
  const box = await car(table, vehicle).boundingBox();
  const unit = Math.min(box.width, box.height);
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const far = (to - places[vehicle]) * unit;
  await table[how](from, jam.vehicles[vehicle].isAcross ? { x: from.x + far, y: from.y } : { x: from.x, y: from.y + far }, options);
};
const clear = async (table, move) => {
  const { jam, places } = await read(table);
  for (const step of wayOut(jam, places)) await move(step);
};

check('the mouse pulls everybody out of the way, in the fewest moves', `${MOVING}&level=2`, async (table) => {
  await clear(table, (move) => pull(table, move, 'mouse'));
  equal('the reports', await complete(table), PERFECT);
});

check('one single quick movement is enough for a move', `${MOVING}&level=1&seed=4`, async (table) => {
  await clear(table, (move) => pull(table, move, 'mouse', { steps: 1 }));
  equal('the reports', await complete(table), PERFECT);
});

check('a finger does the same on a phone, in Arabic', `${GAME}&level=3&lang=ar`, async (table) => {
  await clear(table, (move) => pull(table, move, 'swipe'));
  equal('the reports', await complete(table), PERFECT);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('keys only: Tab chooses, arrows drive', `${GAME}&level=2&seed=5`, async (table) => {
  const { page } = table;
  await clear(table, async ({ vehicle, to }) => {
    const { jam, places } = await read(table);
    for (let i = 0; i < 40; i++) {
      if (await page.evaluate((i) => document.activeElement === document.querySelectorAll('.tf-car')[i], vehicle)) break;
      await page.keyboard.press('Tab');
    }
    const [less, more] = jam.vehicles[vehicle].isAcross ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    for (let k = places[vehicle]; k !== to; k += Math.sign(to - k)) await page.keyboard.press(to > k ? more : less);
  });
  equal('the reports', await complete(table), PERFECT);
});

check('taps alone are enough on the first level, and a second tap goes back', `${GAME}&level=1&seed=9&tap=1`, async (table) => {
  const { jam, places } = await read(table);
  const free = jam.vehicles.findIndex((_, i) => i > 0 && rangeOf(jam, places, i).from !== rangeOf(jam, places, i).to);
  await car(table, free).click();
  await still(table);
  const after = (await read(table)).places;
  truthy('the tap moved nothing', after[free] !== places[free]);
  await car(table, free).click();
  equal('after the second tap', (await read(table)).places, places);
  await clear(table, async ({ vehicle, to }) => {
    for (let i = 0; i < 5 && (await read(table)).places[vehicle] !== to; i++) {
      await still(table);
      await car(table, vehicle).click();
    }
  });
  equal('the reports', await complete(table), PERFECT);
});

check('an arrow on the ground brings a vehicle to that very place', `${GAME}&level=3&seed=2`, async (table) => {
  const { jam, places } = await read(table);
  const vehicle = jam.vehicles.findIndex((_, i) => rangeOf(jam, places, i).to - places[i] >= 1 || places[i] - rangeOf(jam, places, i).from >= 1);
  await car(table, vehicle).focus();
  await table.page.locator('.tf-arrow').first().click();
  const now = (await read(table)).places;
  equal('the way', Math.abs(now[vehicle] - places[vehicle]), 1);
});

check('nobody drives through another one, and the kerb holds', `${GAME}&level=2&seed=3`, async (table) => {
  const { jam, places } = await read(table);
  for (let i = 0; i < jam.vehicles.length; i++) {
    const { places: now } = await read(table);
    const { to } = rangeOf(jam, now, i);
    await pull(table, { vehicle: i, to: now[i] + 9 }, 'mouse');
    const { places: then } = await read(table);
    if (i > 0) equal(`vehicle ${i}`, then[i], to);
  }
  // Every move can be taken back, one after the other.
  for (let i = 0; i < 20; i++) await table.page.locator('[data-tool="undo"]').click();
  equal('after taking everything back', (await read(table)).places, places);
  equal('reports', await log(table, /^attempt/), []);
});

check('from the beginning, and even that can be taken back', `${GAME}&level=2`, async (table) => {
  const start = (await read(table)).places;
  const [first] = wayOut((await read(table)).jam, start);
  await pull(table, first, 'mouse');
  const moved = (await read(table)).places;
  await table.page.locator('[data-tool="restart"]').click();
  equal('at the beginning', (await read(table)).places, start);
  await table.page.locator('[data-tool="undo"]').click();
  equal('taken back', (await read(table)).places, moved);
});

check('the second hint shows a move that helps', `${GAME}&level=3&hint=2`, async (table) => {
  const { jam, places } = await read(table);
  const before = wayOut(jam, places).length;
  await table.page.locator('.tf-car[data-help]').waitFor();
  await table.page.locator('.tf-arrow[data-calling]').last().click();
  const after = await read(table);
  equal('moves that are left', wayOut(jam, after.places).length, before - 1);
});

check('the longest solution is over before the player goes on', `${MOVING}&level=3&round=2&seed=6&reveal=1`, async (table) => {
  const start = Date.now();
  await table.page.locator('.tf-car[data-away]').waitFor({ state: 'attached' });
  truthy(`it took ${Date.now() - start} ms`, Date.now() - start < 7000);
  equal('reports', await log(table, /^(attempt|complete)/), []);
});

check('while the game is paused nothing moves', `${GAME}&level=1&paused=1`, async (table) => {
  const { places } = await read(table);
  await car(table, 1).click({ force: true });
  await car(table, 1).press('ArrowDown');
  await pull(table, { vehicle: 1, to: places[1] + 2 }, 'mouse');
  equal('the places', (await read(table)).places, places);
});

check('a shown solution waits during a pause, and then it goes on', `${MOVING}&level=2&reveal=1`, async (table) => {
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await pause.click();
  const { places } = await read(table);
  await table.page.waitForTimeout(1500);
  equal('the places', (await read(table)).places, places);
  await pause.click();
  await table.page.locator('.tf-car[data-away]').waitFor({ state: 'attached' });
});

check('ten quick taps and two fingers do no harm', `${GAME}&level=2&seed=8`, async (table) => {
  const { jam } = await read(table);
  const [one, two] = [await table.at(car(table, 1)), await table.at(car(table, 2))];
  for (let i = 0; i < 10; i++) await table.page.touchscreen.tap(one.x, one.y);
  await table.touch('touchStart', { ...one, id: 0 }, { ...two, id: 1 });
  await table.touch('touchMove', { x: one.x + 200, y: one.y + 200, id: 0 }, { x: two.x - 200, y: two.y - 200, id: 1 });
  await table.touch('touchEnd');
  await still(table);
  const { places } = await read(table);
  truthy('there is still a way out', wayOut(jam, places).length > 0);
  equal('held vehicles', await table.page.locator('.tf-car[data-held]').count(), 0);
}, { hasTouch: true });

await runChecks();
