// Plays the demos of this package in a real browser: from left to right and from right to left,
// with a mouse, with fingers, with two taps and with keys only.
//   node packages/engine-sdk/src/demo/drive.mjs            everything
//   node packages/engine-sdk/src/demo/drive.mjs keys ar    only checks whose name contains these words
import { check, equal, runChecks, truthy } from '../harness/driver.mjs';

/* ---------- Checks. Seed 1 of the sorting demo has cow-like farm animals and savanna animals ---------- */

const SORT = 'demo=engine-sdk/demo/drag&name=Sorting';

for (const lang of ['en', 'ar']) {
  check(`mouse drag ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    await table.mouse(await table.at(table.piece('lion')), await table.at(table.target('savanna')));
    await table.settled();
    equal('the lion', await table.whereIs('lion'), 'savanna');
    truthy('nothing was reported', (await table.log()).includes('attempt lion: correct (lion)'));
  });

  check(`mouse wrong place ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    await table.mouse(await table.at(table.piece('lion')), await table.at(table.target('farm')));
    await table.settled();
    equal('the lion', await table.whereIs('lion'), null);
    truthy('it is not home', (await table.offset('lion')) < 1);
    truthy('nothing was reported', (await table.log()).includes('attempt lion: retry (lion)'));
  });

  check(`mouse dropped nowhere ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    const from = await table.at(table.piece('lion'));
    await table.mouse(from, { x: 200, y: 120 });
    await table.settled();
    equal('the lion', await table.whereIs('lion'), null);
    truthy('it is not home', (await table.offset('lion')) < 1);
    truthy('an attempt was reported', !(await table.log()).some((line) => line.startsWith('attempt')));
  });

  check(`mouse flick without a frame in between ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    await table.mouse(await table.at(table.piece('lion')), await table.at(table.target('savanna')), { steps: 1 });
    await table.settled();
    equal('the lion', await table.whereIs('lion'), 'savanna');
  });

  check(`mouse follows the finger ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    const from = await table.at(table.piece('lion'));
    const to = { x: 700, y: 400 };
    await table.mouse(from, to, { release: false });
    await table.page.waitForTimeout(400);
    const { x, y } = await table.at(table.piece('lion'));
    truthy(`the piece is at ${x}, ${y}`, Math.hypot(x - to.x, y - to.y) < 60);
    await table.page.mouse.up();
  });

  check(`touch drag ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    await table.swipe(await table.at(table.piece('lion')), await table.at(table.target('savanna')));
    await table.settled();
    equal('the lion', await table.whereIs('lion'), 'savanna');
  }, { hasTouch: true });

  check(`touch second finger ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    const [lion, duck, savanna] = [await table.at(table.piece('lion')), await table.at(table.piece('duck')), await table.at(table.target('savanna'))];
    await table.touch('touchStart', lion);
    await table.touch('touchMove', { x: lion.x - 60, y: lion.y });
    await table.touch('touchStart', { x: lion.x - 60, y: lion.y }, { ...duck, id: 1 });
    await table.touch('touchMove', { x: lion.x - 90, y: lion.y }, { x: duck.x - 200, y: duck.y, id: 1 });
    await table.page.waitForTimeout(60);
    truthy('the duck moved', (await table.offset('duck')) < 1);
    await table.touch('touchMove', savanna, { x: duck.x - 200, y: duck.y, id: 1 });
    await table.page.waitForTimeout(60);
    await table.touch('touchEnd');
    await table.settled();
    equal('the lion', await table.whereIs('lion'), 'savanna');
    equal('the duck', await table.whereIs('duck'), null);
  }, { hasTouch: true });

  check(`touch cancelled ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    const lion = await table.at(table.piece('lion'));
    await table.touch('touchStart', lion);
    await table.touch('touchMove', { x: lion.x - 200, y: lion.y });
    await table.page.waitForTimeout(60);
    await table.touch('touchCancel');
    await table.settled();
    equal('the lion', await table.whereIs('lion'), null);
    truthy('it is not home', (await table.offset('lion')) < 1);
  }, { hasTouch: true });

  check(`taps ${lang}`, `${SORT}&lang=${lang}&tap=1`, async (table) => {
    await table.tap(table.piece('lion'));
    equal('state', await table.piece('lion').getAttribute('data-view'), 'held');
    await table.tap(table.target('savanna'));
    await table.settled();
    equal('the lion', await table.whereIs('lion'), 'savanna');
    // Taking another one changes hands, a second tap puts it back.
    await table.tap(table.piece('duck'));
    await table.tap(table.piece('horse'));
    equal('the duck', await table.piece('duck').getAttribute('data-view'), 'idle');
    equal('the horse', await table.piece('horse').getAttribute('data-view'), 'held');
    await table.tap(table.piece('horse'));
    equal('the horse', await table.piece('horse').getAttribute('data-view'), 'idle');
  }, { hasTouch: true });

  check(`keys ${lang}`, `${SORT}&lang=${lang}`, async (table) => {
    const { page } = table;
    const press = (key) => page.keyboard.press(key);
    for (let i = 0; i < 12 && (await table.focused()) !== 'piece lion'; i++) await press('Tab');
    equal('focus', await table.focused(), 'piece lion');
    await press('Enter');
    equal('focus after taking', await table.focused(), 'place farm');
    await press('Escape');
    equal('focus after putting back', await table.focused(), 'piece lion');
    await press('Space');
    await press('ArrowDown');
    equal('focus after an arrow', await table.focused(), 'place savanna');
    await press('Enter');
    await table.settled();
    equal('the lion', await table.whereIs('lion'), 'savanna');
    truthy('the next piece has no focus', (await table.focused()).startsWith('piece '));
    // With the Tab key, into the wrong basket.
    const next = (await table.focused()).slice(6);
    await press('Enter');
    await press('Tab');
    equal('focus after Tab', await table.focused(), 'place savanna');
    await press('Enter');
    await table.settled();
    truthy('it did not come home', (await table.whereIs(next)) === null || (await table.log()).some((line) => line.startsWith(`attempt ${next}: correct`)));
  });
}

/* ---------- Ropes. Seed 1 of the words demo starts with a lion, an elephant and a watermelon ---------- */

const WORDS = 'demo=engine-sdk/demo/connect&name=Words';

for (const lang of ['en', 'ar']) {
  check(`rope pulled ${lang}`, `${WORDS}&lang=${lang}`, async (table) => {
    await table.mouse(await table.at(table.piece('lion')), await table.at(table.target('word-lion')), { release: false });
    truthy('no rope follows the mouse', await table.isPulling());
    truthy('the picture moved', (await table.offset('lion')) < 1);
    await table.page.mouse.up();
    equal('ropes', await table.ropes(), ['lion word-lion']);
    equal('a loose rope', await table.isPulling(), false);
    // From the word to the picture is just as good.
    await table.mouse(await table.at(table.piece('word-elephant')), await table.at(table.target('elephant')));
    equal('ropes', await table.ropes(), ['lion word-lion', 'elephant word-elephant']);
    truthy('the second answer was not reported', (await table.log()).includes('attempt elephant: correct (elephant)'));
  });

  check(`rope to the wrong word ${lang}`, `${WORDS}&lang=${lang}`, async (table) => {
    await table.mouse(await table.at(table.piece('lion')), await table.at(table.target('word-elephant')));
    await table.page.waitForFunction(() => !document.querySelector('[data-loose]').hasAttribute('data-shown'));
    equal('ropes', await table.ropes(), []);
    truthy('nothing was reported', (await table.log()).includes('attempt lion: retry (lion)'));
  });

  check(`rope with a finger ${lang}`, `${WORDS}&lang=${lang}`, async (table) => {
    await table.swipe(await table.at(table.piece('lion')), await table.at(table.target('word-lion')));
    equal('ropes', await table.ropes(), ['lion word-lion']);
  }, { hasTouch: true });

  check(`rope with taps ${lang}`, `${WORDS}&lang=${lang}&tap=1`, async (table) => {
    await table.tap(table.piece('lion'));
    await table.tap(table.target('word-lion'));
    equal('ropes', await table.ropes(), ['lion word-lion']);
  }, { hasTouch: true });

  check(`rope with keys ${lang}`, `${WORDS}&lang=${lang}`, async (table) => {
    const press = (key) => table.page.keyboard.press(key);
    await table.piece('lion').focus();
    await press('Enter');
    equal('focus after taking', await table.focused(), 'place word-elephant');
    truthy('no rope points at the word', await table.isPulling());
    await press('ArrowDown');
    await press('ArrowDown');
    equal('focus', await table.focused(), 'place word-lion');
    await press('Enter');
    equal('ropes', await table.ropes(), ['lion word-lion']);
    equal('focus afterwards', await table.focused(), 'piece elephant');
  });
}

/* ---------- Pieces that never run out, and a place inside a place ---------- */

const PROGRAM = 'demo=engine-sdk/demo/program&name=Program';

check('copies fly from the finger', PROGRAM, async (table) => {
  const [from, to] = [await table.at(table.piece('forward')), await table.at(table.target('loop'))];
  await table.mouse(from, { x: to.x + 40, y: to.y + 30 });
  const start = await table.middleOf('forward-1');
  truthy(`the copy began at ${start.x}, ${start.y}`, Math.hypot(start.x - to.x, start.y - to.y) < 110);
  truthy('the original left the tray', (await table.offset('forward')) < 1);
  await table.settled();
  equal('the copy', await table.whereIs('forward-1'), 'loop');
  equal('in hand', await table.page.locator('[data-picked]').getAttribute('data-picked'), 'forward');
});

check('a place inside a place', PROGRAM, async (table) => {
  const loop = await table.target('loop').boundingBox();
  await table.mouse(await table.at(table.piece('left')), { x: loop.x + loop.width + 260, y: loop.y + loop.height / 2 });
  await table.settled();
  equal('the first', await table.whereIs('left-1'), 'program');
  await table.piece('right').click();
  await table.page.mouse.click(loop.x + 60, loop.y + loop.height / 2);
  await table.settled();
  equal('the second', await table.whereIs('right-2'), 'loop');
});

/* ---------- Everything else ---------- */

check('a wobbly tap', SORT, async (table) => {
  const lion = await table.at(table.piece('lion'));
  const view = () => table.piece('lion').getAttribute('data-view');
  await table.wobble(lion);
  equal('state', await view(), 'held');
  await table.settled();
  truthy('it does not wait at home', (await table.offset('lion')) < 12);
  await table.wobble(lion);
  equal('state after the second tap', await view(), 'idle');
  await table.settled();
  await table.wobble(lion, 1500);
  equal('state after a slow little drag', await view(), 'idle');
  await table.settled();
  await table.wobble(lion);
  await table.target('savanna').click();
  await table.settled();
  equal('the lion', await table.whereIs('lion'), 'savanna');
});

check('arrow keys walk over buttons', 'demo=engine-sdk/demo/pieces&name=Choosing', async ({ page }) => {
  const focused = () => page.evaluate(() => document.activeElement.querySelector('img')?.alt);
  await page.keyboard.press('Tab');
  equal('first', await focused(), 'Cow');
  for (const [key, name] of [['ArrowRight', 'Sheep'], ['ArrowDown', 'Lion'], ['ArrowLeft', 'Duck'], ['ArrowUp', 'Cow'], ['ArrowUp', 'Cow']]) {
    await page.keyboard.press(key);
    equal(key, await focused(), name);
  }
});

check('the harness follows the rules of the player', SORT, async (table) => {
  const help = table.page.getByRole('button', { name: 'Hint' }).first();
  await help.click();
  await help.click();
  equal('hints', await table.page.locator('[data-state="hint"]').count(), 1);
  await help.click();
  equal('the lion', await table.whereIs('lion'), 'savanna');
  truthy('an answer was counted', !(await table.log()).some((line) => line.startsWith('attempt')));
});

check('calm', `${SORT}&reduced=1`, async (table) => {
  await table.mouse(await table.at(table.piece('lion')), await table.at(table.target('farm')));
  truthy('it is not home at once', (await table.offset('lion')) < 1);
});

check('calm ropes', `${WORDS}&reduced=1`, async (table) => {
  const word = await table.at(table.target('word-elephant'));
  await table.mouse(await table.at(table.piece('lion')), word, { release: false });
  // The rope is drawn once per frame.
  await table.page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  truthy('no rope follows the mouse', await table.isPulling());
  await table.page.mouse.up();
  await table.page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  equal('a loose rope', await table.isPulling(), false);
  await table.mouse(await table.at(table.piece('lion')), await table.at(table.target('word-lion')));
  equal('ropes', await table.ropes(), ['lion word-lion']);
});

check('pictures are on the paper as soon as they have arrived', 'demo=engine-sdk/demo/drag&name=Shadows&page=worksheet', async ({ page }) => {
  await page.reload({ waitUntil: 'commit' });
  await page.waitForFunction(() => document.querySelector('.z1-paper .z1-picture img'));
  // The app waits for the same before it prints.
  await page.evaluate(() => Promise.all([...document.querySelectorAll('.z1-paper img')].map((picture) => picture.decode())));
  await page.emulateMedia({ media: 'print' });
  equal('pictures that are not there yet', await page.locator('.z1-paper .z1-picture img').evaluateAll((pictures) => pictures.filter((picture) => getComputedStyle(picture).opacity !== '1').length), 0);
});

check('nothing is selected and nothing scrolls', SORT, async (table) => {
  await table.mouse(await table.at(table.piece('lion')), { x: 700, y: 700 });
  equal('selected text', await table.page.evaluate(() => String(getSelection())), '');
  equal('scrolling', await table.page.evaluate(() => [scrollX, scrollY]), [0, 0]);
});

await runChecks();
