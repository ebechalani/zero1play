// Paints with a mouse, with fingers and with keys only, makes a mistake and asks for help.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const GAME = 'demo=engines/grid-paint/grid-paint&seed=3&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/** What lies in every square of a board: its colour, and for mosaics also its form. */
const read = (page, look, isMosaic = false) =>
  page.locator(`[data-look="${look}"][role="group"] > [data-square]`).evaluateAll((squares, isMosaic) =>
    squares.map((square) => {
      const face = square.querySelector('.gp-drop svg > path');
      return face ? face.getAttribute('fill') + (isMosaic ? ` ${face.getAttribute('d')}` : '') : '';
    }), isMosaic);
/** The same for the pots, by their number. */
const pots = (page) =>
  page.locator('[data-pot]').evaluateAll((buttons) =>
    Object.fromEntries(buttons.map((button) => {
      const face = button.querySelector('svg:not(.gp-brush) > path');
      const paint = button.querySelector('circle + circle')?.getAttribute('fill');
      return [button.dataset.pot, paint ?? (face ? `${face.getAttribute('fill')} ${face.getAttribute('d')}` : '')];
    })),
  );
const square = (page, index) => page.locator(`[data-look="sheet"] > [data-square="${index}"]`);
const pot = (page, n) => page.locator(`[data-pot="${n}"]`);
const columnsOf = (page, look) => page.locator(`[data-look="${look}"][role="group"] > [data-square]`).evaluateAll((squares) => new Set(squares.map((one) => one.style.left)).size);
const attempts = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
/** Only happens when every square is right. */
const completed = (page) => page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'), null, { timeout: 15_000 });

/** What has to be painted: for every pot the squares that need it. */
async function plan(page, { look = 'model', isMosaic = false, target } = {}) {
  const goal = target ?? (await read(page, look, isMosaic));
  const pot = Object.entries(await pots(page)).filter(([n]) => n !== '0');
  return pot.map(([n, paint]) => ({ pot: n, squares: goal.flatMap((want, i) => (want && want === paint ? [i] : [])) })).filter(({ squares }) => squares.length > 0);
}
/** Neighbours in one row can be painted with a single stroke. */
function strokes(squares, cols) {
  const runs = [];
  for (const i of squares) {
    const last = runs.at(-1);
    if (last && last.at(-1) === i - 1 && Math.floor(i / cols) === Math.floor((i - 1) / cols)) last.push(i);
    else runs.push([i]);
  }
  return runs;
}

check('a round with the mouse, several squares with one stroke', `${GAME}Game&level=2`, async (table) => {
  const { page, log } = table;
  const cols = await columnsOf(page, 'sheet');
  for (const { pot: n, squares } of await plan(page)) {
    await pot(page, n).click();
    for (const run of strokes(squares, cols)) await table.mouse(await table.at(square(page, run[0])), await table.at(square(page, run.at(-1))), { steps: 3 });
  }
  await completed(page);
  const reports = await attempts(table);
  truthy('a row was reported twice', new Set(reports).size === reports.length);
  truthy('something was wrong', !reports.some((line) => line.includes('retry') || line.includes('ignored')));
  equal('the end', (await log()).filter((line) => line === 'complete').length, 1);
});

// Slowly, so that the next round does not come before somebody has looked.
check('a stroke that runs on over the last square does not spoil the picture', `${GAME}Game&level=1&speed=0.05`, async (table) => {
  const { page } = table;
  const goal = await read(page, 'model');
  const cols = await columnsOf(page, 'sheet');
  // The last square has a neighbour in its row, which has another colour or none.
  const last = goal.findIndex((paint, i) => paint && i % cols < cols - 1 && goal[i + 1] !== paint);
  const steps = await plan(page);
  const lastPot = steps.find(({ squares }) => squares.includes(last)).pot;
  for (const { pot: n, squares } of steps) {
    await pot(page, n).click();
    for (const i of squares) if (i !== last) await square(page, i).click();
  }
  await pot(page, lastPot).click();
  await table.mouse(await table.at(square(page, last)), await table.at(square(page, last + 1)), { steps: 3 });
  equal('the sheet', await read(page, 'sheet'), goal);
  await completed(page);
});

check('a round with a finger on a phone, in Arabic', `${GAME}Game&level=1&lang=ar`, async (table) => {
  const { page } = table;
  const cols = await columnsOf(page, 'sheet');
  for (const { pot: n, squares } of await plan(page)) {
    await table.tap(pot(page, n));
    for (const run of strokes(squares, cols)) {
      if (run.length === 1) await table.tap(square(page, run[0]));
      else await table.swipe(await table.at(square(page, run[0])), await table.at(square(page, run.at(-1))), 4);
    }
  }
  await completed(page);
}, PHONE);

check('a mirror picture with keys only', `${GAME}Mirror&level=1`, async (table) => {
  const { page } = table;
  const start = await read(page, 'sheet');
  const cols = await columnsOf(page, 'sheet');
  const target = start.map((paint, i) => (i % cols < cols / 2 ? '' : start[i - (i % cols) + cols - 1 - (i % cols)]));
  const steps = await plan(page, { target });
  // The first square that can be painted, from wherever the focus is.
  await page.locator('[data-look="sheet"] > button[tabindex="0"]').focus();
  let at = Number(await page.evaluate(() => document.activeElement.dataset.square));
  const go = async (to) => {
    const [dx, dy] = [(to % cols) - (at % cols), Math.floor(to / cols) - Math.floor(at / cols)];
    for (let i = 0; i < Math.abs(dy); i++) await page.keyboard.press(dy > 0 ? 'ArrowDown' : 'ArrowUp');
    for (let i = 0; i < Math.abs(dx); i++) await page.keyboard.press(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    at = to;
  };
  // The given half is no place for the focus.
  await page.keyboard.press('ArrowLeft');
  equal('the focus', Number(await page.evaluate(() => document.activeElement.dataset.square)), at);
  for (const { pot: n, squares } of steps) {
    await page.keyboard.press(`Digit${n}`);
    for (const i of squares) {
      await go(i);
      await page.keyboard.press('Enter');
    }
  }
  await completed(page);
});

check('a mosaic: tiles are carried to their places, and chosen with a tap', `${GAME}Mosaic&level=1`, async (table) => {
  const { page } = table;
  let isCarried = true;
  for (const { pot: n, squares } of await plan(page, { isMosaic: true })) {
    for (const i of squares) {
      if (isCarried) await table.mouse(await table.at(pot(page, n)), await table.at(square(page, i)));
      else {
        await pot(page, n).click();
        await square(page, i).click();
      }
      isCarried = !isCarried;
    }
  }
  await completed(page);
});

check('a mistake is only named when somebody compares, and hints show where', `${GAME}Game&level=1`, async (table) => {
  const { page } = table;
  const goal = await read(page, 'model');
  const wrong = goal.findIndex((paint) => paint === '');
  await square(page, wrong).click();
  equal('reports after a mistake', await attempts(table), []);
  await page.locator('[data-look="compare"]').click();
  const different = goal.filter(Boolean).length + 1;
  equal('the number', await page.locator('[data-look="compare"] b').textContent(), String(different));
  equal('one report', (await attempts(table)).length, 1);
  truthy('it is no mistake', (await attempts(table))[0].includes('retry'));
  const hint = page.locator('.z1-harness-bar [title="Hint"], .z1-harness-top .z1-toy').last();
  await hint.click();
  equal('glowing after one hint', await page.locator('[data-state="hint"]').count(), 0);
  await hint.click();
  truthy('nothing glows', (await page.locator('[data-look="sheet"] > [data-state="hint"]').count()) > 0);
  equal('the mistake', await square(page, wrong).getAttribute('data-state'), 'hint');
  // Tapping it again with the same colour takes it away.
  await square(page, wrong).click();
  equal('the square', (await read(page, 'sheet'))[wrong], '');
});

const hintButton = (page) => page.locator('.z1-harness-bar [title="Hint"], .z1-harness-top .z1-toy').last();
const press = (page, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true }).dispatchEvent('click');

check('a hint before the first touch shows where to begin, and is heard', `${GAME}Game&level=1&round=1`, async (table) => {
  const { page } = table;
  equal('nobody calls in the second round', await page.locator('[data-state="calling"]').count(), 0);
  await hintButton(page).click();
  truthy('no square calls', (await page.locator('[data-look="sheet"] > [data-state="calling"]').count()) > 0);
  truthy('nothing is said', (await table.log()).some((line) => /^say ".*different"$/.test(line)));
});

check('the second hint helps with some squares, and the rest stays a game', `${GAME}Game&level=3`, async (table) => {
  const { page } = table;
  await hintButton(page).click();
  await hintButton(page).click();
  const glowing = () => page.locator('[data-look="sheet"] > [data-state="hint"]').evaluateAll((all) => all.map((one) => Number(one.dataset.square)));
  const before = await glowing();
  equal('glowing', before.length, 6);
  const goal = await read(page, 'model');
  const { pot: n } = (await plan(page)).find(({ squares }) => squares.includes(before[0]));
  await pot(page, n).click();
  await square(page, before[0]).click();
  equal('the sheet', (await read(page, 'sheet'))[before[0]], goal[before[0]]);
  equal('glowing afterwards', await glowing(), before.slice(1));
});

check('two quick taps of a small child paint a square, a later one takes the colour away', `${GAME}Game&level=1`, async (table) => {
  const { page } = table;
  // In the page itself, because a busy computer would be slower than any child.
  const tap = (times) => page.evaluate((times) => {
    const one = document.querySelector('[data-look="sheet"] > [data-square="0"]');
    const { x, y, width, height } = one.getBoundingClientRect();
    const send = (type) => one.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: x + width / 2, clientY: y + height / 2 }));
    const original = Element.prototype.setPointerCapture;
    Element.prototype.setPointerCapture = () => {};
    for (let i = 0; i < times; i++) {
      send('pointerdown');
      send('pointerup');
    }
    Element.prototype.setPointerCapture = original;
  }, times);
  await tap(2);
  truthy('the second tap took the colour away', (await read(page, 'sheet'))[0] !== '');
  await page.waitForTimeout(500);
  await tap(1);
  equal('a tap later', (await read(page, 'sheet'))[0], '');
});

check('a stroke that begins on a finished square paints on', `${GAME}Game&level=2`, async (table) => {
  const { page } = table;
  await square(page, 0).click();
  await table.mouse(await table.at(square(page, 0)), await table.at(square(page, 3)), { steps: 2 });
  const sheet = await read(page, 'sheet');
  truthy('the way was not painted', sheet.slice(0, 4).every((paint) => paint && paint === sheet[0]));
  await pot(page, 0).click();
  await table.mouse(await table.at(square(page, 0)), await table.at(square(page, 3)), { steps: 2 });
  equal('after the sponge', (await read(page, 'sheet')).slice(0, 4), ['', '', '', '']);
});

check('a square of the pattern gives its colour', `${GAME}Game&level=2`, async ({ page }) => {
  const goal = await read(page, 'model');
  const other = Object.entries(await pots(page)).find(([n, paint]) => n !== '0' && goal.includes(paint) && paint !== goal.find(Boolean));
  await page.locator(`[data-look="model"] > [data-square="${goal.indexOf(other[1])}"]`).click();
  equal('the chosen pot', await page.locator('[data-pot][aria-pressed="true"]').getAttribute('data-pot'), other[0]);
});

check('nothing can be painted during a pause or while the solution is shown', `${GAME}Game&level=1&paused=1`, async (table) => {
  const { page } = table;
  await square(page, 0).click();
  await pot(page, 2).click();
  equal('the sheet', (await read(page, 'sheet')).filter(Boolean), []);
  equal('the pot', await page.locator('[data-pot="2"]').getAttribute('aria-pressed'), 'false');
});
check('the solution paints itself', `${GAME}Mirror&level=3&reveal=1&speed=3`, async ({ page }) => {
  await page.waitForFunction(() => document.querySelector('.gp-done'));
  const sheet = await read(page, 'sheet');
  const cols = await columnsOf(page, 'sheet');
  sheet.forEach((paint, i) => equal(`square ${i}`, paint, sheet[i - (i % cols) + cols - 1 - (i % cols)]));
});

check('the solution stands still behind a menu, and ends with the name of the picture', `${GAME}Game&level=3`, async (table) => {
  const { page } = table;
  const painted = async () => (await read(page, 'sheet')).filter(Boolean).length;
  await press(page, 'Show answer');
  await page.waitForFunction(() => document.querySelectorAll('[data-look="sheet"] > [data-filled]').length > 3);
  await press(page, 'Pause');
  await page.waitForTimeout(200);
  const before = await painted();
  await page.waitForTimeout(1500);
  equal('painted behind the menu', await painted(), before);
  await press(page, 'Pause');
  await page.waitForFunction(() => document.querySelector('.gp-done'));
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('say ')));
});

check('the picture is named also when a slow computer leaves out some steps of the solution', `${GAME}Game&level=3`, async (table) => {
  const { page } = table;
  await press(page, 'Show answer');
  // From before the last square until after it the page has something else to do, a long moment each time.
  await page.evaluate(async () => {
    for (const end = performance.now() + 7500; performance.now() < end; ) {
      for (const until = performance.now() + 330; performance.now() < until; );
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  });
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('say "')), undefined, { timeout: 5000 });
});

check('free painting: the mouse needs no button, a tap changes the colour, the big button ends it', `${GAME}Free&level=1`, async (table) => {
  const { page } = table;
  equal('the big button', await page.locator('[data-look="finish"]').isDisabled(), true);
  const [from, to] = [await table.at(square(page, 0)), await table.at(square(page, 3))];
  await page.mouse.move(from.x, from.y - 200);
  await page.mouse.move(from.x, from.y, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
  const first = await read(page, 'sheet');
  equal('squares in the first row', first.slice(0, 4).filter(Boolean).length, 4);
  equal('different colours', new Set(first.slice(0, 4)).size, 4);
  await page.mouse.down();
  await page.mouse.up();
  truthy('the colour is still the same', (await read(page, 'sheet'))[3] !== first[3]);
  await page.locator('[data-look="finish"]').click();
  // The picture plays itself first.
  await completed(page);
  equal('the end', await attempts(table), ['attempt made: correct', 'complete']);
  const log = await table.log();
  equal('pictures for the album', log.filter((line) => line.startsWith('keep image/svg+xml, 448 x 348')).length, 1);
});
check('free painting: the picture stays as it is when somebody turns the tablet', `${GAME}Free&level=2`, async ({ page }) => {
  for (const index of [0, 7]) await square(page, index).click();
  const [cols, before] = [await columnsOf(page, 'sheet'), await read(page, 'sheet')];
  await page.setViewportSize({ width: 600, height: 900 });
  await page.waitForTimeout(400);
  equal('columns', await columnsOf(page, 'sheet'), cols);
  equal('the picture', await read(page, 'sheet'), before);
});
check('free painting: two mirrors paint along, with fingers', `${GAME}Free&level=3&round=1`, async (table) => {
  const { page } = table;
  await table.tap(square(page, 0));
  equal('painted squares', (await read(page, 'sheet')).filter(Boolean).length, 4);
}, PHONE);
/** Begins again in a browser that cannot put the vowel marks of Arabic where they belong, so that the page leaves them out. */
async function withoutMarks(page) {
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
      draw.call(this, text, x, text === 'لِ' ? y - 12 : y);
    };
  });
  await page.reload();
}
/** The first words of the game, as the voice gets them. */
async function firstWords(page) {
  const line = await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].find((line) => line.textContent.startsWith('say "'))?.textContent);
  return line.jsonValue();
}
check('the voice gets the vowel marks of Arabic also where the page leaves them out', `${GAME}Game&level=1&lang=ar`, async ({ page }) => {
  await withoutMarks(page);
  await page.locator('[data-look="sheet"]').first().waitFor();
  await page.locator('.z1-harness-top button').last().dispatchEvent('click');
  const words = await firstWords(page);
  truthy(`without marks: ${words}`, /\p{M}/u.test(words));
  truthy('the page has no marks', !/\p{M}/u.test(await page.locator('.z1-harness-guide').innerText()));
});

await runChecks();
