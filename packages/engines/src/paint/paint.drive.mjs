// Paints with a mouse, a finger and keys, colours pictures in and lets the wheels turn.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const GAME = 'demo=engines/paint/paint&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/** A place on the sheet, as shares of its width and height, in pixels of the screen. */
async function spot({ page }, x, y, selector = '.pt-canvases') {
  const box = await page.locator(selector).boundingBox();
  return { x: box.x + x * box.width, y: box.y + y * box.height };
}
/** The colours at some places of the painting. Transparent ones are null. */
const colorsAt = ({ page }, places, selector = '.pt-canvases > canvas') =>
  page.evaluate(([places, selector]) => {
    const canvas = document.querySelector(selector);
    const ctx = canvas.getContext('2d');
    return places.map(([x, y]) => {
      const [r, g, b, a] = ctx.getImageData(Math.floor(x * canvas.width), Math.floor(y * canvas.height), 1, 1).data;
      return a > 100 ? [r, g, b] : null;
    });
  }, [places, selector]);
const isPainted = async (table, places) => (await colorsAt(table, places)).map((color) => color !== null);
const take = ({ page }, id) => page.locator(`.pt-stage [data-id="${id}"]`).click();
/** Something every painter does first. */
async function line(table, places) {
  const points = await Promise.all(places.map(([x, y]) => spot(table, x, y)));
  await table.page.mouse.move(points[0].x, points[0].y);
  await table.page.mouse.down();
  for (const { x, y } of points.slice(1)) await table.page.mouse.move(x, y);
  await table.page.mouse.up();
}
async function done(table) {
  await take(table, 'done');
  await table.page.waitForSelector('.pt-stage[data-framed]');
  await ended(table);
}
/** One answer, one picture for the album and one end, and nothing after it. */
async function ended(table) {
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'));
  const log = (await table.log()).filter((line) => /^(attempt|keep|complete|ignored)/.test(line)).map((line) => line.replace(/ (\(|image).*/, ''));
  equal('answers', log.toSorted(), ['attempt made: correct', 'complete', 'keep']);
}
const press = (page, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true }).dispatchEvent('click');

/* ---------- Painting ---------- */

check('a fast mouse draws a line without gaps, and the picture gets its frame', `${GAME}Game&level=1`, async (table) => {
  await line(table, [[0.1, 0.5], [0.9, 0.5]]);
  truthy('a gap in the line', (await isPainted(table, Array.from({ length: 60 }, (_, i) => [0.1 + (i / 59) * 0.8, 0.5]))).every(Boolean));
  equal('next to the line', await isPainted(table, [[0.5, 0.2], [0.5, 0.8]]), [false, false]);
  await done(table);
});

check('a finger draws, and a touch without moving makes a dot', `${GAME}Game&level=2&lang=ar`, async (table) => {
  const dot = await spot(table, 0.3, 0.2);
  await table.page.touchscreen.tap(dot.x, dot.y);
  await table.swipe(await spot(table, 0.2, 0.6), await spot(table, 0.8, 0.8), 4);
  equal('dot and line', await isPainted(table, [[0.3, 0.2], [0.5, 0.7], [0.75, 0.2]]), [true, true, false]);
  await done(table);
}, PHONE);

check('two fingers paint together and are taken back together', `${GAME}Game&level=1`, async (table) => {
  const at = async (y, x) => ({ ...(await spot(table, x, y)), id: Math.round(y * 10) });
  await table.touch('touchStart', await at(0.3, 0.2));
  await table.touch('touchStart', await at(0.3, 0.2), await at(0.7, 0.2));
  for (const x of [0.4, 0.6, 0.8]) await table.touch('touchMove', await at(0.3, x), await at(0.7, x));
  await table.touch('touchEnd');
  equal('both lines', await isPainted(table, [[0.5, 0.3], [0.5, 0.7]]), [true, true]);
  await take(table, 'undo');
  equal('after undo', await isPainted(table, [[0.5, 0.3], [0.5, 0.7]]), [false, false]);
}, PHONE);

check('keys only: the space bar puts the brush down', `${GAME}Game&level=1&speed=2`, async (table) => {
  const { page } = table;
  await page.locator('.pt-canvases').focus();
  await page.keyboard.press('Space');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.pt-canvases > canvas');
    return canvas.getContext('2d').getImageData(Math.floor(canvas.width * 0.7), canvas.height / 2, 1, 1).data[3] > 100;
  });
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Space');
  // Lifted, it leaves nothing behind.
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowUp');
  equal('only the line', await isPainted(table, [[0.6, 0.5], [0.6, 0.2]]), [true, false]);
  await page.locator('[data-id="done"]').focus();
  await page.keyboard.press('Enter');
  await ended(table);
});

check('undo goes back step by step, and a new sheet can be taken back too', `${GAME}Game&level=1`, async (table) => {
  const places = [[0.5, 0.2], [0.5, 0.8]];
  await line(table, [[0.2, 0.2], [0.8, 0.2]]);
  await take(table, 'blue');
  await line(table, [[0.2, 0.8], [0.8, 0.8]]);
  equal('two lines', await isPainted(table, places), [true, true]);
  await take(table, 'fresh');
  equal('a new sheet', await isPainted(table, places), [false, false]);
  await take(table, 'undo');
  equal('it was not meant', await isPainted(table, places), [true, true]);
  await take(table, 'undo');
  equal('the first line', await isPainted(table, places), [true, false]);
  await take(table, 'undo');
  equal('nothing', await isPainted(table, places), [false, false]);
  truthy('there is nothing left to undo', await table.page.locator('[data-id="undo"]').isDisabled());
});

check('keys: after the last undo the sheet has the focus, not nobody', `${GAME}Game&level=1`, async (table) => {
  await line(table, [[0.2, 0.2], [0.8, 0.2]]);
  await table.page.locator('[data-id="undo"]').focus();
  await table.page.keyboard.press('Enter');
  equal('the line', await isPainted(table, [[0.5, 0.2]]), [false]);
  await table.page.waitForFunction(() => document.activeElement?.classList.contains('pt-canvases'));
});

check('an empty sheet does not get a frame', `${GAME}Game&level=1`, async (table) => {
  await take(table, 'done');
  await table.page.waitForSelector('.pt-sheet[data-nudge]');
  equal('no answer', (await table.log()).filter((entry) => /^(attempt|complete)/.test(entry)), []);
  await line(table, [[0.4, 0.4], [0.6, 0.6]]);
  equal('painted after all', await isPainted(table, [[0.5, 0.5]]), [true]);
  await done(table);
});

check('a sheet that was rubbed clean is empty again', `${GAME}Game&level=1`, async (table) => {
  await line(table, [[0.5, 0.5]]);
  await take(table, 'eraser');
  await line(table, [[0.3, 0.5], [0.7, 0.5], [0.3, 0.46], [0.7, 0.54], [0.3, 0.54]]);
  equal('rubbed out', await isPainted(table, [[0.5, 0.5]]), [false]);
  await take(table, 'done');
  await table.page.waitForSelector('.pt-sheet[data-nudge]');
  const log = await table.log();
  equal('no answer', log.filter((entry) => /^(attempt|complete|keep)/.test(entry)), []);
  truthy('nobody says why', log.includes('say "The sheet is still empty."'));
  await take(table, 'undo');
  equal('it was not meant', await isPainted(table, [[0.5, 0.5]]), [true]);
  await done(table);
});

check('the picture waits in its frame while a menu is open', `${GAME}Game&level=1`, async (table) => {
  const { page } = table;
  await line(table, [[0.2, 0.5], [0.8, 0.5]]);
  // The page itself opens the menu with the frame and takes the time. From here both would be too late on a slow computer.
  await page.evaluate(() => {
    const pause = () => [...document.querySelectorAll('.z1-harness-bar button')].find((button) => [button.ariaLabel, button.title, button.textContent].includes('Pause')).click();
    const isOver = () => [...document.querySelectorAll('.z1-harness-log li')].some((entry) => entry.textContent.startsWith('complete'));
    let since = null;
    const look = new MutationObserver(() => {
      if (since === null && document.querySelector('.pt-stage[data-framed]')) {
        since = Infinity;
        pause();
        setTimeout(() => {
          document.body.dataset.behind = String(isOver());
          pause();
          since = performance.now();
        }, 3500);
      }
      if (since === null || !isOver()) return;
      look.disconnect();
      document.body.dataset.waited = String(Math.round(performance.now() - since));
    });
    look.observe(document.body, { childList: true, subtree: true, attributes: true });
  });
  await take(table, 'done');
  await ended(table);
  await page.locator('body[data-waited]').waitFor({ state: 'attached' });
  const { behind, waited } = await page.evaluate(() => ({ ...document.body.dataset }));
  equal('it was over behind the menu', behind, 'false');
  truthy(`it was gone ${waited} ms after the menu was closed`, Number(waited) > 800);
});

check('a painting stays when the tablet is turned', `${GAME}Game&level=1`, async (table) => {
  const places = [[0.25, 0.25], [0.5, 0.4], [0.9, 0.9]];
  await line(table, [[0.1, 0.17], [0.7, 0.51]]);
  const before = await colorsAt(table, places);
  const shape = async () => {
    const { width, height } = await table.page.locator('.pt-canvases').boundingBox();
    return width / height;
  };
  const wide = await shape();
  for (const size of [{ width: 768, height: 1024 }, { width: 1366, height: 768 }, { width: 640, height: 360 }, { width: 360, height: 640 }]) {
    await table.page.setViewportSize(size);
    await table.page.waitForTimeout(500);
    equal('the painting', await colorsAt(table, places), before);
    truthy('the sheet was squeezed', Math.abs((await shape()) - wide) < 0.05);
  }
}, { hasTouch: true, viewport: { width: 1024, height: 768 } });

check('stamps, shapes, the bucket and the eraser', `${GAME}Game&level=3`, async (table) => {
  await take(table, 'fill');
  await take(table, 'sky');
  await line(table, [[0.5, 0.5]]);
  equal('all of it', await colorsAt(table, [[0.01, 0.02], [0.99, 0.98]]), [[111, 197, 255], [111, 197, 255]]);
  await take(table, 'shapes');
  await take(table, 'red');
  await line(table, [[0.3, 0.5], [0.4, 0.5]]);
  const [shape] = await colorsAt(table, [[0.3, 0.5]]);
  truthy(`a red circle, not ${shape}`, shape[0] > 200 && shape[1] < 130);
  await take(table, 'stamps');
  await take(table, 'heart');
  await line(table, [[0.7, 0.5]]);
  truthy('no stamp', (await colorsAt(table, [[0.7, 0.5]]))[0][0] > 180);
  await take(table, 'eraser');
  await line(table, [[0.1, 0.1], [0.9, 0.1]]);
  equal('rubbed out', await isPainted(table, [[0.5, 0.1], [0.5, 0.3]]), [false, true]);
});

check('nobody paints during a pause', `${GAME}Game&level=1`, async (table) => {
  await press(table.page, 'Pause');
  await line(table, [[0.2, 0.5], [0.8, 0.5]]);
  equal('the sheet', await isPainted(table, [[0.5, 0.5]]), [false]);
});

check('two pictures, one after the other', `${GAME}Two&level=1&speed=2`, async (table) => {
  await line(table, [[0.2, 0.5], [0.8, 0.5]]);
  await take(table, 'done');
  await table.page.waitForFunction(() => {
    const canvas = document.querySelector('.pt-stage:not([data-framed]) .pt-canvases > canvas');
    return canvas && canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3] === 0;
  });
});

check('the mirror shows everything on its other side', `${GAME}Mirror&level=1`, async (table) => {
  await line(table, [[0.1, 0.2], [0.3, 0.6]]);
  equal('left and right', await isPainted(table, [[0.2, 0.4], [0.8, 0.4], [0.5, 0.4]]), [true, true, false]);
  await done(table);
});
check('the kaleidoscope shows everything eight times', `${GAME}Mirror&level=3`, async (table) => {
  await line(table, [[0.6, 0.2], [0.65, 0.25]]);
  const [a, b] = [0.125, 0.275];
  const places = [[a, b], [b, a]].flatMap(([x, y]) => [[x, y], [-x, y], [x, -y], [-x, -y]]).map(([x, y]) => [0.5 + x, 0.5 + y]);
  equal('all parts', await isPainted(table, places), places.map(() => true));
  await done(table);
}, PHONE);

/* ---------- Colouring in ---------- */

const labelOf = ({ page }, index) => page.locator(`[data-field="${index}"]`).getAttribute('aria-label');
/** For every field a place where it can be touched, and how large its smallest visible side is. */
const fieldsOf = ({ page }) =>
  page.evaluate(() => {
    const { left, top, width, height } = document.querySelector('.pt-picture > svg').getBoundingClientRect();
    const seen = new Map();
    for (let y = 1; y < height; y += 3) {
      for (let x = 1; x < width; x += 3) {
        const index = document.elementFromPoint(left + x, top + y)?.closest('[data-field]')?.dataset.field;
        if (index !== undefined) seen.set(index, [...(seen.get(index) ?? []), { x: left + x, y: top + y }]);
      }
    }
    return [...document.querySelectorAll('.pt-picture [data-field]')].map(({ dataset }) => {
      const spots = seen.get(dataset.field) ?? [];
      return { index: Number(dataset.field), area: spots.length * 9, spot: spots[Math.floor(spots.length / 2)] };
    });
  });

check('one tap fills a field, and another picture can be fetched', `${GAME}ColorIn&level=1`, async (table) => {
  const { page } = table;
  const fields = await fieldsOf(table);
  await take(table, 'green');
  for (const { spot: { x, y } } of fields.slice(0, 2)) await page.touchscreen.tap(x, y);
  truthy(await labelOf(table, 0), (await labelOf(table, 0)).endsWith('Green'));
  await page.waitForFunction(() => !document.querySelector('.pt-flood'));
  await take(table, 'album');
  const cards = page.locator('.pt-card');
  equal('pictures', await cards.count(), 7);
  const other = await page.locator('.pt-card[aria-pressed="false"]').first().getAttribute('data-picture');
  const first = await page.locator('.pt-card[aria-pressed="true"]').getAttribute('data-picture');
  await page.locator(`[data-picture="${other}"]`).click();
  truthy('the other picture is not empty', (await labelOf(table, 0)).endsWith('not coloured yet'));
  await take(table, 'album');
  await page.locator(`[data-picture="${first}"]`).click();
  truthy('the first picture was forgotten', (await labelOf(table, 1)).endsWith('Green'));
  await take(table, 'undo');
  truthy('undo', (await labelOf(table, 1)).endsWith('not coloured yet'));
  await done(table);
}, PHONE);

check('keys walk through a picture and colour it', `${GAME}ColorIn&level=2&reduced=1`, async (table) => {
  const { page } = table;
  await page.locator('[data-field][tabindex="0"]').focus();
  const seen = new Set();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press(i % 3 === 2 ? 'ArrowDown' : 'ArrowRight');
    seen.add(await page.evaluate(() => document.activeElement.dataset.field));
  }
  truthy(`only ${seen.size} fields`, seen.size >= 6);
  await page.keyboard.press('Enter');
  const field = await page.evaluate(() => document.activeElement.dataset.field);
  truthy('not coloured', (await labelOf(table, field)).endsWith('Red'));
  await page.locator('[data-id="done"]').focus();
  await page.keyboard.press('Space');
  await ended(table);
});

for (const level of [1, 2, 3]) {
  check(`every field of every picture can be touched on a phone, level ${level}`, `${GAME}ColorIn&level=${level}`, async (table) => {
    const { page } = table;
    await take(table, 'album');
    const ids = await page.locator('.pt-card').evaluateAll((cards) => cards.map(({ dataset }) => dataset.picture));
    await page.keyboard.press('Escape');
    for (const id of ids) {
      await take(table, 'album');
      await page.locator(`[data-picture="${id}"]`).click();
      await page.waitForTimeout(150);
      const fields = await fieldsOf(table);
      const hidden = fields.filter(({ area }) => area < 60).map(({ index, area }) => `${index} (${area} px)`);
      equal(`${id}: too small`, hidden, []);
      // The smallest one, with a finger.
      const { index, spot: { x, y } } = fields.toSorted((a, b) => a.area - b.area)[0];
      await page.touchscreen.tap(x, y);
      truthy(`${id}: field ${index} was not hit`, (await labelOf(table, index)).endsWith('Red'));
    }
  }, PHONE);
}

/* ---------- Wheels ---------- */

const FLOWERS = '.pt-flowers';
const drawn = ({ page }) =>
  page.evaluate((selector) => {
    const canvas = document.querySelector(selector);
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 100) count++;
    return count / (canvas.width * canvas.height);
  }, FLOWERS);

check('a wheel draws its flower by itself', `${GAME}Wheels&level=1&speed=2`, async (table) => {
  const { page } = table;
  await take(table, 'play');
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((entry) => entry.textContent.includes('found its beginning')));
  truthy('no lines', (await drawn(table)) > 0.02);
  equal('one curve', await page.locator('.pt-turn').getAttribute('data-curves'), '1');
  await take(table, 'undo');
  equal('nothing left', await drawn(table), 0);
  await take(table, 'done');
  equal('no answer', (await table.log()).filter((entry) => /^(attempt|complete)/.test(entry)), []);
  await take(table, 'play');
  await page.waitForTimeout(1200);
  await take(table, 'play');
  await done(table);
});

check('a flower that is still growing is a picture, too', `${GAME}Wheels&level=1`, async (table) => {
  const { page } = table;
  await take(table, 'play');
  await page.waitForFunction(() => !document.querySelector('[data-id="undo"]').disabled);
  equal('the wheel turns', await page.locator('[data-id="play"]').getAttribute('aria-label'), 'Stop the wheel');
  await done(table);
});

check('a tap lets the wheel roll a little, and a new sheet of the wheels can be taken back', `${GAME}Wheels&level=1`, async (table) => {
  const { page } = table;
  const { x, y } = await spot(table, 0.5, 0.2, '.pt-turn');
  await page.touchscreen.tap(x, y);
  await page.waitForFunction(() => document.querySelector('[data-id="done"]').hasAttribute('data-glow'));
  // It has come to rest when two pictures are the same.
  let before = 0;
  for (let now = await drawn(table); now !== before; now = await drawn(table)) {
    before = now;
    await page.waitForTimeout(400);
  }
  truthy('no line', before > 0.001);
  await take(table, 'fresh');
  equal('a new sheet', await drawn(table), 0);
  await take(table, 'undo');
  // Drawn anew in one piece, its edges are a hair smoother. On a slow computer it may have grown a little since it was measured.
  truthy('it was not meant', (await drawn(table)) > before * 0.8);
  await take(table, 'undo');
  equal('nothing left', await drawn(table), 0);
  truthy('there is nothing left to undo', await page.locator('[data-id="undo"]').isDisabled());
}, PHONE);

check('the second flower is taken back, and the next one can be seen again', `${GAME}Wheels&level=1&speed=4`, async (table) => {
  const { page } = table;
  await take(table, 'play');
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'sfx collect'));
  const roll = async () => {
    await take(table, 'play');
    await page.waitForTimeout(700);
    await take(table, 'play');
  };
  await roll();
  await take(table, 'undo');
  const one = await drawn(table);
  truthy('the first flower', one > 0.01);
  await roll();
  truthy('the wheel turned and nothing was drawn', (await drawn(table)) > one * 1.05);
});

check('a menu opens while a finger holds the wheel: nothing jumps afterwards', `${GAME}Wheels&level=1`, async (table) => {
  const { page } = table;
  const around = (angle) => spot(table, 0.5 + 0.35 * Math.cos(angle), 0.5 + 0.35 * Math.sin(angle), '.pt-turn');
  const gear = () => page.evaluate(() => document.querySelector('.pt-gear').style.transform);
  await table.touch('touchStart', await around(-1.5));
  for (let angle = -1.4; angle < -0.5; angle += 0.1) await table.touch('touchMove', await around(angle));
  await page.waitForTimeout(600);
  await press(page, 'Pause');
  await page.waitForFunction(() => document.querySelector('.pt-turn').tabIndex === -1);
  const before = await gear();
  for (let angle = -0.5; angle < 1.5; angle += 0.1) await table.touch('touchMove', await around(angle));
  await press(page, 'Pause');
  await page.waitForFunction(() => document.querySelector('.pt-turn').tabIndex === 0);
  await page.waitForTimeout(500);
  equal('the wheel', await gear(), before);
  await table.touch('touchEnd');
}, PHONE);

check('a finger turns the wheel', `${GAME}Wheels&level=2`, async (table) => {
  const around = (angle) => spot(table, 0.5 + 0.35 * Math.cos(angle), 0.5 + 0.35 * Math.sin(angle), '.pt-turn');
  await table.touch('touchStart', await around(-1.5));
  for (let angle = -1.4; angle < 1.6; angle += 0.2) {
    await table.touch('touchMove', await around(angle));
    await table.page.waitForTimeout(40);
  }
  await table.page.waitForTimeout(700);
  await table.touch('touchEnd');
  truthy('no lines', (await drawn(table)) > 0.002);
  await done(table);
}, PHONE);

check('the pen stands in its hole, also in a mirrored page', `${GAME}Wheels&level=1&lang=ar`, async ({ page }) => {
  const away = await page.evaluate(() => {
    const [hole, pen] = ['.pt-gear .pt-hole', '.pt-pen > img'].map((selector) => document.querySelector(selector).getBoundingClientRect());
    return Math.hypot(pen.left + pen.width * 0.19 - hole.left - hole.width / 2, pen.top + pen.height * 0.87 - hole.top - hole.height / 2);
  });
  truthy(`the pen is ${Math.round(away)} px away`, away < 8);
});

check('keys turn the wheel, and a new size of the window keeps the flower', `${GAME}Wheels&level=3&speed=2`, async (table) => {
  const { page } = table;
  await page.locator('.pt-turn').focus();
  await page.keyboard.down('ArrowRight');
  // A busy computer turns slowly.
  for (let i = 0; i < 20 && (i < 3 || (await drawn(table)) <= 0.002); i++) await page.waitForTimeout(500);
  await page.keyboard.up('ArrowRight');
  const before = await drawn(table);
  truthy('no lines', before > 0.002);
  await page.setViewportSize({ width: 1000, height: 640 });
  await page.waitForTimeout(500);
  truthy('the flower is gone', Math.abs((await drawn(table)) - before) < before * 0.4);
  await page.locator('[data-id="done"]').focus();
  await page.keyboard.press('Enter');
  await ended(table);
});

await runChecks();
