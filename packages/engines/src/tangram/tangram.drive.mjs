// Lays pictures in a real browser: node packages/engines/src/tangram/tangram.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const DEMO = 'demo=engines/tangram/tangram&lang=en';
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };
/** A finger hides what is below it, so pieces float that much above it. */
const ABOVE_FINGER = 22;

const has = async (log, line) => (await log()).filter((entry) => entry === line).length;
const askForHelp = (page) => page.locator('.z1-harness-top button').last().dispatchEvent('click');

/** All pieces: their form, where their middle is, and where they lie. */
const pieces = (page) =>
  page.evaluate(() => {
    const stage = document.querySelector('.tg-stage').getBoundingClientRect();
    return [...document.querySelectorAll('.tg-piece')].map((piece) => {
      const { m41, m42 } = new DOMMatrix(piece.style.transform);
      return { id: piece.dataset.piece, form: piece.querySelector('.tg-hit').getAttribute('d'), on: piece.dataset.on, mark: piece.dataset.mark, x: stage.left + m41, y: stage.top + m42 };
    });
  });
/** Drawings on the board, for example hollows: their form, and where the middle of a piece would be that lies there. */
const spots = (page, selector) =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)].map((svg) => {
        const { left, top, width } = svg.getBoundingClientRect();
        const { x, y, width: wide } = svg.viewBox.baseVal;
        return { form: svg.querySelector('path:last-of-type, .tg-dark').getAttribute('d'), x: left - (x * width) / wide, y: top - (y * width) / wide };
      }),
    selector,
  );
/** Which piece goes to which hollow, as long as there are pieces. */
async function pairs(page) {
  const open = await spots(page, '.tg-hollow');
  return (await pieces(page)).flatMap((piece) => {
    const index = open.findIndex(({ form }) => form === piece.form);
    return index < 0 ? [] : [{ piece, place: open.splice(index, 1)[0] }];
  });
}
/** Asks for the first half of a hint: which piece, and where. */
async function hinted(page) {
  await askForHelp(page);
  await page.waitForSelector('.tg-glow[data-kind="hint"]');
  const [place] = await spots(page, '.tg-glow[data-kind="hint"]');
  return { place, id: (await pieces(page)).find(({ mark }) => mark === 'hint').id };
}
const formOf = async (page, id) => (await pieces(page)).find((piece) => piece.id === id);
/** The workbench goes on to the next round by itself, so only its log can be asked. */
const says = (page, word) => page.waitForFunction((word) => document.querySelector('.z1-harness-log').textContent.includes(word), word, { polling: 100 });
const isFinished = (page) => says(page, 'solved');

check('first: a whole round with the mouse', `${DEMO}&name=First`, async ({ page, log, mouse, settled }) => {
  for (const { piece, place } of await pairs(page)) {
    await mouse(piece, { x: place.x + 14, y: place.y - 12 });
    await settled();
    equal('it lies in the figure', (await formOf(page, piece.id)).on, 'figure');
  }
  await isFinished(page);
  await says(page, 'complete');
  equal('complete', await has(log, 'complete'), 1);
  equal('no retry', (await log()).some((line) => line.includes('retry')), false);
});

check('first: what does not fit goes home', `${DEMO}&name=First&level=3&round=1`, async ({ page, log, mouse, settled }) => {
  const [one, other] = (await pairs(page)).reduce((found, pair) => (found.length === 0 || (found.length === 1 && pair.piece.form !== found[0].piece.form) ? [...found, pair] : found), []);
  await mouse(one.piece, other.place);
  await settled();
  const after = await formOf(page, one.piece.id);
  equal('back in the tray', [after.on, after.x, after.y], ['free', one.piece.x, one.piece.y]);
  equal('one mistake', (await log()).filter((line) => /^attempt .*: retry/.test(line)).length, 1);
});

check('first: with keys only', `${DEMO}&name=First&level=2`, async ({ page, log }) => {
  for (const { piece, place } of await pairs(page)) {
    await page.locator(`[data-piece="${piece.id}"]`).focus();
    await page.keyboard.press('Enter');
    for (let i = 0; i < 12; i++) {
      const { x, y } = await formOf(page, piece.id);
      if (Math.hypot(x - place.x, y - place.y) < 2) break;
      const [right, down] = [place.x - x, place.y - y];
      // First towards it, then simply on to the next one.
      await page.keyboard.press(i > 5 ? 'ArrowRight' : Math.abs(right) > Math.abs(down) ? (right > 0 ? 'ArrowRight' : 'ArrowLeft') : down > 0 ? 'ArrowDown' : 'ArrowUp');
    }
    await page.keyboard.press('Enter');
    equal('it lies in the figure', (await formOf(page, piece.id)).on, 'figure');
  }
  await isFinished(page);
  equal('no retry', (await log()).some((line) => line.includes('retry')), false);
});

check('first: two taps on a phone', `${DEMO}&name=First&tap=1`, async ({ page }) => {
  for (const { piece, place } of await pairs(page)) {
    await page.touchscreen.tap(piece.x, piece.y);
    await page.waitForSelector(`[data-piece="${piece.id}"][data-mark="chosen"]`);
    await page.touchscreen.tap(place.x, place.y);
    equal('it lies in the figure', (await formOf(page, piece.id)).on, 'figure');
  }
  await isFinished(page);
}, PHONE);

check('tangram: every place visible, with a finger', `${DEMO}&name=Game`, async ({ page, swipe, settled }) => {
  for (const { piece, place } of await pairs(page)) {
    await swipe({ x: piece.x, y: piece.y }, { x: place.x, y: place.y + ABOVE_FINGER });
    await settled();
    equal('it lies in the figure', (await formOf(page, piece.id)).on, 'figure');
  }
  await isFinished(page);
}, PHONE);

/** Taps or keys, until a piece looks like its place. */
async function turnUntilRight(page, id, place, turn, flip) {
  for (let i = 0; i < 17; i++) {
    if ((await formOf(page, id)).form === place.form) return;
    await (i === 8 ? flip() : turn());
  }
  throw new Error(`${id} never looks like its place`);
}

check('tangram: turning by taps, laying with the mouse', `${DEMO}&name=Game&level=2`, async ({ page, log, mouse, settled }) => {
  await page.waitForSelector('.tg-ring[data-calling]');
  for (let i = 0; i < 7; i++) {
    const { place, id } = await hinted(page);
    const tap = async () => {
      const { x, y } = await formOf(page, id);
      await page.mouse.click(x, y);
    };
    await turnUntilRight(page, id, place, tap, () => page.locator('.tg-flip').click());
    await settled();
    await mouse(await formOf(page, id), { x: place.x + 9, y: place.y + 9 });
    await settled();
    equal('it lies in the figure', (await formOf(page, id)).on, 'figure');
  }
  await isFinished(page);
  equal('no retry', (await log()).some((line) => line.includes('retry')), false);
});

check('tangram: with keys only', `${DEMO}&name=Game&level=3`, async ({ page }) => {
  for (let i = 0; i < 7; i++) {
    const { place, id } = await hinted(page);
    await page.locator(`[data-piece="${id}"]`).focus();
    await turnUntilRight(page, id, place, () => page.keyboard.press('r'), () => page.keyboard.press('f'));
    await page.keyboard.press('Enter');
    const unit = await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.tg-figure > g')).transform).a || document.querySelector('.tg-figure > g').getCTM().a);
    for (let step = 0; step < 40; step++) {
      const { x, y } = await formOf(page, id);
      const [right, down] = [(place.x - x) / unit, (place.y - y) / unit];
      if (Math.abs(right) <= 0.26 && Math.abs(down) <= 0.26) break;
      await page.keyboard.press(Math.abs(right) > 0.26 ? (right > 0 ? 'ArrowRight' : 'ArrowLeft') : down > 0 ? 'ArrowDown' : 'ArrowUp');
    }
    await page.keyboard.press('Enter');
    equal(`piece ${i} lies in the figure`, (await formOf(page, id)).on, 'figure');
  }
  await isFinished(page);
});

check('tangram: a piece can lie anywhere and go back to the tray', `${DEMO}&name=Game&level=3`, async ({ page, mouse, settled }) => {
  const [first] = await pieces(page);
  const field = await page.locator('.tg-field').first().boundingBox();
  const corner = { x: field.x + 70, y: field.y + field.height - 40 };
  await mouse(first, corner);
  await settled();
  const lying = await formOf(page, first.id);
  truthy('it stayed where it was let go', Math.hypot(lying.x - corner.x, lying.y - corner.y) < 60);
  await mouse(lying, first);
  await settled();
  equal('it is back', await formOf(page, first.id), first);
});

check('tangram: help alone leads to the end', `${DEMO}&name=Game&level=3&round=3`, async ({ page, log }) => {
  for (let i = 0; i < 7; i++) {
    await hinted(page);
    await askForHelp(page);
    await page.waitForFunction((count) => document.querySelectorAll('.tg-piece[data-on="figure"]').length === count, i + 1);
  }
  await isFinished(page);
  await says(page, 'complete');
  equal('complete', await has(log, 'complete'), 1);
});

check('two fingers move two pieces', `${DEMO}&name=First&level=2`, async ({ page, touch, settled }) => {
  const [one, other] = await pairs(page);
  const at = (share) => [one, other].map(({ piece, place }, id) => ({ id, x: piece.x + (place.x - piece.x) * share, y: piece.y + (place.y + ABOVE_FINGER - piece.y) * share }));
  await touch('touchStart', ...at(0));
  for (let i = 1; i <= 10; i++) {
    await touch('touchMove', ...at(i / 10));
    await page.waitForTimeout(16);
  }
  await touch('touchEnd');
  await settled();
  equal('both lie in the figure', (await pieces(page)).filter(({ on }) => on === 'figure').length, 2);
}, PHONE);

/** Gives the window another size, and waits until every piece has found its place on the stage. */
async function resized(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.waitForFunction(() => {
    const stage = document.querySelector('.tg-stage').getBoundingClientRect();
    const [, tray] = [...document.querySelectorAll('.tg-field')].map((field) => field.getBoundingClientRect());
    const isInside = ({ left, top, right, bottom }) => left > stage.left && top > stage.top && right < stage.right && bottom < stage.bottom;
    // The board was laid out anew when it reaches into the far corner again.
    const isLaidOut = stage.right <= innerWidth && stage.right - tray.right < 20 && stage.bottom - tray.bottom < 20;
    return isLaidOut && [...document.querySelectorAll('.tg-hit')].every((piece) => isInside(piece.getBoundingClientRect()));
  });
}

check('tangram: ten quick taps, and the tablet is turned in the middle', `${DEMO}&name=Game&level=3`, async ({ page, mouse, settled }) => {
  const { place, id } = await hinted(page);
  const [start] = (await pieces(page)).filter((piece) => piece.id === id);
  // Eight taps are a whole turn, so sixteen change nothing. A piece swings away below the finger, and still every tap counts.
  for (let i = 0; i < 16; i++) await page.mouse.click(start.x, start.y);
  equal('it looks as before', (await formOf(page, id)).form, start.form);
  await turnUntilRight(page, id, place, () => page.mouse.click(start.x, start.y), () => {});
  await settled();
  await mouse(await formOf(page, id), place);
  await settled();
  await resized(page, 600, 960);
  equal('it still lies in the figure', (await formOf(page, id)).on, 'figure');
  const field = await page.locator('.tg-field').first().boundingBox();
  const { x, y } = await formOf(page, id);
  truthy('on the board', x > field.x && x < field.x + field.width && y > field.y && y < field.y + field.height);
});

check('tangram: the button to flip lies on no other piece', `${DEMO}&name=Game&level=3`, async ({ page }) => {
  for (const [width, height] of [[390, 844], [844, 390], [1024, 768], [1366, 768]]) {
    await resized(page, width, height);
    const all = await pieces(page);
    const slant = all.find(({ id }) => id === 'piece-6');
    if (!(await page.locator('.tg-flip').count())) await page.mouse.click(slant.x, slant.y);
    await page.waitForSelector('.tg-flip');
    // Whoever touches the middle of a piece gets that piece.
    const hit = await page.evaluate((all) => all.filter(({ id, x, y }) => document.elementFromPoint(x, y)?.closest('button')?.dataset.piece !== id).map(({ id }) => id), all);
    equal(`${width} x ${height}`, hit, []);
  }
});

/** The bar below the game: opens and closes the menu, or shows the solution. */
const press = (page, name) => page.evaluate((name) => [...document.querySelectorAll('.z1-harness-tool')].find(({ title }) => title.toLowerCase().includes(name)).click(), name);
/** Remembers when each sound began. */
const listen = (page) =>
  page.evaluate(() => {
    globalThis.sounds = [];
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...args) {
      globalThis.sounds.push(performance.now());
      return start.apply(this, args);
    };
  });
const inFigure = async (page) => (await pieces(page)).filter(({ on }) => on === 'figure').length;

check('a menu takes the piece out of the hand', `${DEMO}&name=First`, async ({ page, mouse }) => {
  const [{ piece, place }] = await pairs(page);
  await mouse(piece, { x: place.x, y: place.y - 60 }, { release: false });
  await page.waitForSelector(`[data-piece="${piece.id}"][data-held]`);
  await press(page, 'pause');
  await page.waitForSelector(`[data-piece="${piece.id}"]:not([data-held])`);
  await page.mouse.move(place.x, place.y);
  equal('it waits at home', await formOf(page, piece.id), piece);
  await press(page, 'pause');
  await page.mouse.move(place.x + 3, place.y);
  equal('the finger has lost it', await formOf(page, piece.id), piece);
});

check('the solution comes piece by piece, and waits behind a menu', `${DEMO}&name=First&level=3`, async ({ page }) => {
  await page.evaluate(() => {
    globalThis.seen = new Set();
    new MutationObserver(() => seen.add(document.querySelectorAll('.tg-piece[data-on="figure"]').length)).observe(document.querySelector('.tg-layer'), { subtree: true, attributes: true });
  });
  await press(page, 'answer');
  await page.waitForSelector('.tg-piece[data-on="figure"]');
  await press(page, 'pause');
  const now = await inFigure(page);
  await page.waitForTimeout(2500);
  equal('nothing came meanwhile', await inFigure(page), now);
  await press(page, 'pause');
  await page.waitForSelector('.tg-face');
  truthy('everything came at once', (await page.evaluate(() => seen.size)) > 2);
});

check('the last piece lands before the picture is praised', `${DEMO}&name=First`, async ({ page, log, mouse, settled }) => {
  await listen(page);
  for (const { piece, place } of await pairs(page)) {
    await mouse(piece, place);
    await settled();
  }
  await says(page, 'complete');
  const sounds = await page.evaluate(() => globalThis.sounds);
  truthy('nothing was heard', sounds.length > 0);
  // A piece touches the table and plays its note. Anything more in the same moment is noise.
  const most = Math.max(...sounds.map((at) => sounds.filter((other) => other >= at && other < at + 80).length));
  truthy(`${most} sounds at once`, most <= 2);
  const lines = await log();
  truthy('named before it landed', lines.findIndex((line) => line.startsWith('say "A ')) > lines.findLastIndex((line) => line.startsWith('note')));
});

check('first: a tap beside everything and a double tap keep the piece', `${DEMO}&name=First&tap=1`, async ({ page }) => {
  const [{ piece }] = await pairs(page);
  await page.mouse.dblclick(piece.x, piece.y);
  await page.waitForSelector(`[data-piece="${piece.id}"][data-mark="chosen"]`);
  const field = await page.locator('.tg-field').first().boundingBox();
  await page.mouse.click(field.x + 6, field.y + 6);
  equal('it still waits for a place', (await formOf(page, piece.id)).mark, 'chosen');
});

check('tangram: a hint is heard, also with the piece in the hand', `${DEMO}&name=Game&level=3`, async ({ page, log, mouse }) => {
  const [first] = await pieces(page);
  await mouse(first, { x: first.x - 300, y: first.y }, { release: false });
  for (const count of [1, 2]) {
    await askForHelp(page);
    await page.waitForFunction((count) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => /^say "(Turn|This|Flip)/.test(line.textContent)).length === count, count);
  }
  equal('about the piece in the hand', (await page.locator('.tg-piece[data-mark="hint"]').getAttribute('data-piece')), first.id);
  equal('and nobody takes it away', await inFigure(page), 0);
  await page.mouse.up();
  truthy('it can be let go', (await log()).length > 0);
});

check('nothing moves during a pause', `${DEMO}&name=First&paused=1`, async ({ page, mouse }) => {
  await listen(page);
  const [{ piece, place }] = await pairs(page);
  await mouse(piece, place);
  equal('it did not move', await formOf(page, piece.id), piece);
  equal('silence', await page.evaluate(() => globalThis.sounds.length), 0);
});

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
check('the voice gets the vowel marks of Arabic also where the page leaves them out', `${DEMO.replace('lang=en', 'lang=ar')}&name=Game&level=3`, async ({ page }) => {
  await withoutMarks(page);
  await page.locator('.tg-piece').first().waitFor();
  await page.locator('.z1-harness-top button').last().dispatchEvent('click');
  const words = await firstWords(page);
  truthy(`without marks: ${words}`, /\p{M}/u.test(words));
  truthy('the page has no marks', !/\p{M}/u.test(await page.locator('.z1-harness-guide').innerText()));
});

await runChecks();
