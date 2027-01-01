// Plays the music games in a real browser: node packages/engines/src/music/music.drive.mjs [words of a name]
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/music/music&name=${name}${more}`;
const FINGERS = { hasTouch: true, viewport: { width: 390, height: 844 } };
/** The white keys of a computer, by their place, and the pitches that they play. */
const KEYS = { 60: 'KeyA', 62: 'KeyS', 64: 'KeyD', 65: 'KeyF', 66: 'KeyT', 67: 'KeyG', 69: 'KeyH', 71: 'KeyJ', 72: 'KeyK' };

const linesOf = async ({ log }, word) => (await log()).filter((line) => line.startsWith(word));
const notes = async (table) => (await linesOf(table, 'note')).map((line) => Number(line.split(' ')[1]));
const count = async ({ log }, line) => (await log()).filter((other) => other === line).length;
const says = (page, line, times = 1) =>
  page.waitForFunction(({ line, times }) => [...document.querySelectorAll('.z1-harness-log li')].filter((other) => other.textContent === line).length >= times, { line, times });
const pitch = (page, value) => page.locator(`[data-pitch="${value}"]`);

/** Waits for the turn of the child, and returns what the friend played since the log had `from` notes. */
async function heard(table, turn, from = 0) {
  await says(table.page, 'announce "Now you"', turn);
  return (await notes(table)).slice(from);
}
const press = (page, name) => page.locator('.z1-harness-bar').getByRole('button', { name }).click();
/** Opens the page again with a voice that needs its time, and that writes down whom it was not allowed to finish. */
async function withVoice(page) {
  await page.addInitScript(() => {
    window.cut = [];
    window.said = [];
    let now = null;
    const voice = { lang: 'en-GB', name: 'en', voiceURI: 'en', localService: true, default: true };
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    const speak = (words) => {
      now = words;
      words.onstart?.(new Event('start'));
      words.timer = setTimeout(() => {
        now = null;
        window.said.push(words.text);
        words.onend?.(new Event('end'));
      }, 1500);
    };
    const cancel = () => {
      if (!now) return;
      clearTimeout(now.timer);
      window.cut.push(now.text);
      now.onerror?.(new Event('error'));
      now = null;
    };
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [voice], speak, cancel, resume() {}, pause() {}, addEventListener() {}, removeEventListener() {}, speaking: false } });
  });
  await page.reload();
  // Voices are allowed after the first touch.
  await page.mouse.click(5, 5);
}
const waits = (page) => page.waitForSelector('.mu-instrument[data-waits]');

/* ---------- Play it back ---------- */

check('a tune is played back with the mouse, and grows', demo('Echo'), async (table) => {
  const { page } = table;
  await waits(page);
  const first = await notes(table);
  equal('notes at first', first.length, 2);
  for (const note of first) await pitch(page, note).click();
  await says(page, 'attempt notes-2: correct');
  await page.waitForFunction(() => document.querySelectorAll('.mu-bead').length === 3);
  await waits(page);
  const second = (await notes(table)).slice(4);
  equal('the same tune with one note more', second.slice(0, 2), first);
  equal('its length', second.length, 3);
  for (const note of second) await pitch(page, note).click();
  await says(page, 'complete');
  equal('answers', await linesOf(table, 'attempt'), ['attempt notes-2: correct', 'attempt notes-3: correct']);
  await page.waitForTimeout(500);
  equal('how often it was over', await count(table, 'complete'), 1);
});

check('a wrong bar is no end: everything is played again', demo('Echo'), async (table) => {
  const { page } = table;
  await waits(page);
  const [first, second] = await notes(table);
  await pitch(page, second).click();
  await says(page, 'attempt notes-2: retry');
  equal('played again', await heard(table, 2, 3), [first, second]);
  await pitch(page, first).click();
  await pitch(page, second).click();
  // Whoever missed one is done with this length.
  await says(page, 'complete');
  equal('beads', await page.locator('.mu-bead').count(), 2);
});

check('fingers on a narrow screen, and touching too early does not count', demo('Echo', '&level=3&speed=0.3'), async (table) => {
  const { page } = table;
  const again = () => page.getByRole('button', { name: 'Hear it again' }).click();
  await waits(page);
  await again();
  await table.tap(pitch(page, 72));
  equal('answers before the turn', await linesOf(table, 'attempt'), []);
  await heard(table, 2);
  const before = (await notes(table)).length;
  await again();
  const tune = await heard(table, 3, before);
  for (const note of tune) await table.tap(pitch(page, note));
  await says(page, 'attempt notes-3: correct');
}, FINGERS);

check('digits play the bars, and the second hint shows the next one, and only this one', demo('Echo', '&speed=0.5'), async (table) => {
  const { page } = table;
  await waits(page);
  const bars = await page.evaluate(() => [...document.querySelectorAll('.mk-bar')].map((bar) => Number(bar.dataset.pitch)));
  await press(page, /hint/i);
  const [first, second] = await heard(table, 2, 2);
  const calling = page.locator('[data-state="hint"]');
  equal('bars that call after the first hint', await calling.count(), 0);
  await page.keyboard.press(`Digit${bars.indexOf(first) + 1}`);
  await press(page, /hint/i);
  await calling.waitFor();
  equal('the bar that calls', await calling.getAttribute('data-pitch'), `${second}`);
  equal('it can be heard', (await notes(table)).at(-1), second);
  await page.keyboard.press(`Digit${bars.indexOf(second) + 1}`);
  await says(page, 'attempt notes-2: correct');
  await heard(table, 3);
  equal('bars that call in the longer tune', await calling.count(), 0);
});

check('a menu silences the answer too', demo('Echo', '&speed=0.3&level=3&round=3'), async (table) => {
  const { page } = table;
  await waits(page);
  // The page itself opens the menu with the first note. On a busy computer this script would come too late.
  await page.evaluate(() => new Promise((done, fail) => {
    setTimeout(() => fail(new Error('the answer was not shown')), 30000);
    const button = (name) => document.querySelector(`.z1-harness-bar [aria-label="${name}"]`);
    button('Show answer').click();
    const look = () => {
      if (document.querySelectorAll('.mu-bead').length < 7 || !document.querySelector('.mu-bead[data-now]')) return setTimeout(look, 20);
      button('Pause').click();
      done();
    };
    look();
  }));
  await page.waitForSelector('.mu-room[data-held]');
  const before = (await notes(table)).length;
  await page.waitForTimeout(2500);
  equal('notes behind the menu', (await notes(table)).length, before);
  await press(page, 'Pause');
  // At this speed seven notes would take twelve seconds, and the player waits for seven.
  await page.waitForFunction(() => document.querySelectorAll('.mu-bead[data-done]').length === 7, null, { timeout: 7000 });
});

check('a hint right after a mistake leaves no sign of it', demo('Echo', '&speed=0.4'), async (table) => {
  const { page } = table;
  await waits(page);
  const [first] = await notes(table);
  await page.locator(`.mk-bar:not([data-pitch="${first}"])`).first().click();
  await page.waitForSelector('.mk-bar[data-state="retry"]');
  await page.locator('.z1-harness-bar').getByRole('button', { name: /hint/i }).click();
  await waits(page);
  equal('bars that shake their head', await page.locator('[data-state="retry"]').count(), 0);
});

check('a pause stops the friend, who begins again afterwards', demo('Echo', '&level=2&speed=0.3'), async (table) => {
  const { page } = table;
  const pause = page.getByRole('button', { name: 'Pause' });
  await waits(page);
  // Both in the page itself: on a busy computer the tune would be over before the second click.
  await page.evaluate(() => {
    document.querySelector('[aria-label="Hear it again"]').click();
    setTimeout(() => document.querySelector('.z1-harness-bar [aria-label="Pause"]').click(), 200);
  });
  await page.waitForSelector('.mu-room[data-held]');
  const before = (await notes(table)).length;
  await page.waitForTimeout(1500);
  equal('notes during the pause', (await notes(table)).length, before);
  await pitch(page, 60).click({ force: true });
  equal('nothing sounds during the pause', (await notes(table)).length, before);
  await pause.click();
  await waits(page);
  truthy('the tune did not begin again', (await notes(table)).length >= before + 2);
});

check('the answer is played and shown', demo('Echo', '&reveal=1'), async ({ page }) => {
  await page.waitForFunction(() => document.querySelectorAll('.mu-bead[data-done]').length === 3);
});

/* ---------- Free ---------- */

check('nothing is finished before something was played', demo('Free'), async ({ page }) => {
  const done = page.getByRole('button', { name: 'Done' });
  truthy('an empty piano can be finished', await done.isDisabled());
  await page.keyboard.press('KeyA');
  truthy('the button stays closed', await done.isEnabled());
});

check('what was recorded goes on after a menu, and nothing comes twice', demo('Free', '&level=3&speed=0.3'), async (table) => {
  const { page } = table;
  await page.getByRole('button', { name: 'Record' }).click();
  for (const key of ['KeyA', 'KeyS', 'KeyD', 'KeyF']) {
    await page.keyboard.press(key);
    await page.waitForTimeout(350);
  }
  await page.getByRole('button', { name: 'Stop' }).click({ force: true });
  const before = (await notes(table)).length;
  await page.getByRole('button', { name: 'Play my music' }).click();
  await page.waitForFunction((count) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith('note')).length >= count, before + 2);
  await press(page, 'Pause');
  await press(page, 'Pause');
  await page.waitForFunction(() => !document.querySelector('[aria-label="Stop"]'));
  equal('what was played', (await notes(table)).slice(before), [60, 62, 64, 65]);
});

check('several fingers at once, gliding, singers, and the end', demo('Free'), async (table) => {
  const { page } = table;
  const at = async (value) => {
    const { x, y } = await table.at(pitch(page, value));
    return { x, y: y + 60 };
  };
  const [low, high, next] = [await at(60), await at(67), await at(69)];
  await table.touch('touchStart', { ...low, id: 1 }, { ...high, id: 2 });
  equal('keys that are down', await page.locator('.mk-key[data-down]').count(), 2);
  await table.touch('touchMove', { ...low, id: 1 }, { ...next, id: 2 });
  await table.touch('touchEnd');
  await page.waitForFunction(() => !document.querySelector('.mk-key[data-down]'));
  equal('notes', (await notes(table)).slice(-3), [60, 67, 69]);
  await table.tap(page.locator('[data-singer="64"]'));
  equal('a singer sings', (await notes(table)).at(-1), 64);
  await page.getByRole('button', { name: 'Done' }).click();
  await says(page, 'complete');
  equal('answers', await linesOf(table, 'attempt'), ['attempt made: correct']);
}, FINGERS);

check('the recorder plays the same again, with the same instruments', demo('Free', '&level=3'), async (table) => {
  const { page } = table;
  await page.getByRole('button', { name: 'Record' }).click();
  await page.keyboard.press('KeyA');
  await page.keyboard.press('KeyW');
  await page.getByRole('radio', { name: 'Trumpet' }).click();
  await page.keyboard.press('Shift+KeyA');
  equal('notes on the staff', await page.locator('.mk-note').count(), 3);
  await page.getByRole('button', { name: 'Stop' }).click({ force: true });
  const before = (await linesOf(table, 'note')).length;
  await page.getByRole('button', { name: 'Play my music' }).click();
  await page.waitForFunction(() => !document.querySelector('[aria-label="Stop"]'));
  equal('what it plays', (await linesOf(table, 'note')).slice(before), ['note 60 keys', 'note 61 keys', 'note 72 trumpet']);
  await page.getByRole('button', { name: 'Clear' }).click();
  equal('an empty staff', await page.locator('.mk-note').count(), 0);
  truthy('there is nothing to play, but the button is there', await page.getByRole('button', { name: 'Play my music' }).isDisabled());
});

check('shortcuts of the browser stay as they are', demo('Free'), async (table) => {
  // A silent note is played at the beginning, so that the first real one comes at once.
  const before = (await notes(table)).length;
  await table.page.keyboard.press('Control+KeyA');
  equal('notes', (await notes(table)).length, before);
  await table.page.keyboard.press('KeyA');
  equal('without Control', (await notes(table)).length, before + 1);
});

/* ---------- Names, reading ---------- */

check('names with keys only: a wrong one shows its place', demo('Names'), async (table) => {
  const { page } = table;
  const LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7 };
  for (let round = 0; round < 2; round++) {
    await page.waitForFunction((at) => document.querySelectorAll('.mk-note[data-state="right"]').length === at, round);
    const pitchNow = await page.waitForFunction(({ round }) => {
      const notes = [...document.querySelectorAll('.z1-harness-log li')].map((line) => line.textContent).filter((line) => line.startsWith('note'));
      return round === 0 ? notes[0] : (notes.length > 3 && notes.at(-1));
    }, { round });
    const asked = Number((await pitchNow.jsonValue()).split(' ')[1]) % 12;
    const right = Object.keys(LETTERS).find((letter) => LETTERS[letter] === asked);
    const tile = (letter) => page.locator('.mu-names-tray').getByRole('button', { name: letter, exact: true });
    if (round === 0) {
      await tile(right === 'C' ? 'D' : 'C').focus();
      await page.keyboard.press('Enter');
      equal('the first answer', await linesOf(table, 'attempt'), ['attempt note-0: retry']);
      equal('a note that shows its own place', await page.locator('.mk-note[data-state="ghost"]').count(), 1);
    }
    await tile(right).focus();
    await page.keyboard.press('Space');
    await says(page, `attempt note-${round}: correct`);
  }
  await says(page, 'complete');
});

check('a second tap of a quick finger is no mistake', demo('Names'), async (table) => {
  const { page } = table;
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('note')));
  const right = ['C', null, 'D', null, 'E', 'F', null, 'G'][(await notes(table))[0] % 12];
  await page.locator('.mu-names-tray').getByRole('button', { name: right, exact: true }).evaluate((tile) => (tile.click(), setTimeout(() => tile.click(), 120)));
  await page.waitForTimeout(600);
  equal('answers', await linesOf(table, 'attempt'), ['attempt note-0: correct']);
});

check('hints for a name are spoken, and are for one note only', demo('Names'), async (table) => {
  const { page } = table;
  const calling = page.locator('.mu-names-tray [data-state="hint"]');
  await press(page, /hint/i);
  await calling.nth(1).waitFor();
  equal('two are left', await calling.count(), 2);
  truthy('nobody says them', (await linesOf(table, 'say')).some((line) => /^say "[A-G] or [A-G]\?"$/.test(line)));
  await press(page, /hint/i);
  await page.waitForFunction(() => document.querySelectorAll('.mu-names-tray [data-state="hint"]').length === 1);
  const name = (await calling.first().innerText()).split('\n')[0];
  truthy('nobody says it', (await linesOf(table, 'say')).includes(`say "${name}"`));
  // The tile breathes, so it is never still enough for an ordinary click.
  await calling.first().click({ force: true });
  await says(page, 'attempt note-0: correct');
  equal('help for the next note', await calling.count(), 0);
});

check('a hint that is asked for while the last name is still spoken is heard to its end', demo('Names'), async (table) => {
  const { page } = table;
  await withVoice(page);
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('note')));
  const right = ['C', null, 'D', null, 'E', 'F', null, 'G'][(await notes(table))[0] % 12];
  // The name takes 1500 milliseconds, and after 650 the next note begins to wait for it.
  await page.evaluate(async (right) => {
    [...document.querySelectorAll('.mu-names-tray button')].find((tile) => (tile.ariaLabel ?? tile.textContent).trim() === right).click();
    await new Promise((resolve) => setTimeout(resolve, 1200));
    document.querySelector('.z1-harness-top button').click();
  }, right);
  await page.waitForTimeout(2600);
  const { cut, said } = await page.evaluate(() => ({ cut: window.cut, said: window.said }));
  truthy(`cut off: ${JSON.stringify(cut)}, heard: ${JSON.stringify(said)}`, said.some((words) => / or /.test(words)));
  equal('the note that comes after it', (await notes(table)).length > 2, true);
});
check('the answer tells the names', demo('Names', '&reveal=1'), async ({ page }) => {
  await page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => /^say "[A-G], [A-G]"$/.test(line.textContent)));
});

check('the second hint calls one key and says its name', demo('Read', '&level=3'), async (table) => {
  const { page } = table;
  const calling = page.locator('.mk-key[data-state="hint"]');
  await press(page, /hint/i);
  await press(page, /hint/i);
  const value = Number(await calling.getAttribute('data-pitch'));
  const name = await page.locator('.mk-note[data-state="now"] .mk-label').textContent();
  truthy('nobody says it', (await linesOf(table, 'say')).includes(`say "${name}"`));
  await page.keyboard.press(KEYS[value]);
  await page.waitForSelector('.mk-note[data-state="right"]');
  equal('keys that call afterwards', await calling.count(), 0);
});

check('a menu does not send the song back to its beginning', demo('Read', '&round=3'), async (table) => {
  const { page } = table;
  const keys = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69 };
  for (const name of await page.locator('.mk-label').allTextContents()) await page.keyboard.press(KEYS[keys[name]]);
  await page.waitForSelector('.mu-title');
  const before = (await notes(table)).length;
  await page.waitForFunction((count) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith('note')).length >= count, before + 9);
  await press(page, 'Pause');
  await press(page, 'Pause');
  await says(page, 'complete');
  // At most the line in which the menu opened comes again.
  truthy('the whole song came again', (await notes(table)).length - before <= 16 + 5);
});

check('the names below the staff do not run into each other, and the answer has room for them', demo('Read', '&level=3&lang=fr&reveal=1'), async ({ page }) => {
  await page.waitForSelector('.mk-label');
  const boxes = await page.evaluate(() => [...document.querySelectorAll('.mk-staff')].map((staff) => ({ end: staff.getBoundingClientRect().bottom, names: [...staff.querySelectorAll('.mk-label')].map((name) => name.getBoundingClientRect()).map(({ left, right, bottom }) => ({ left, right, bottom })) })));
  for (const { end, names } of boxes) {
    truthy('a name is cut off', names.every(({ bottom }) => bottom <= end + 2));
    truthy('two names touch', names.every(({ right }, i) => i + 1 === names.length || right < names[i + 1].left));
  }
}, { viewport: { width: 360, height: 640 } });

check('the title of the song is heard to its end before the song begins', demo('Read', '&round=3'), async (table) => {
  const { page } = table;
  await withVoice(page);
  await page.waitForSelector('.mk-label');
  const keys = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69 };
  for (const name of await page.locator('.mk-label').allTextContents()) await page.keyboard.press(KEYS[keys[name]]);
  const before = (await notes(table)).length;
  await page.waitForFunction((count) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith('note')).length > count, before);
  const title = await page.locator('.mu-title').textContent();
  equal('what was cut off', await page.evaluate(() => window.cut), []);
  truthy('the title was not said', (await page.evaluate(() => window.said)).includes(title));
});

check('a tune is read with the keys of the computer, and played at the end', demo('Read'), async (table) => {
  const { page } = table;
  const tune = [];
  for (;;) {
    // The first key calls. Afterwards the name below the note says which one it is.
    const name = await page.evaluate(() => document.querySelector('.mk-note[data-state="now"] .mk-label')?.textContent);
    if (!name) break;
    const value = { C: 60, D: 62, E: 64, F: 65, G: 67 }[name];
    if (tune.length === 0) equal('the key that calls', await page.locator('.mk-key[data-state="hint"]').getAttribute('data-pitch'), `${value}`);
    if (tune.length === 1) {
      await pitch(page, 71).click();
      equal('a wrong key', await linesOf(table, 'attempt'), ['attempt beginning: retry']);
      await page.waitForSelector('.mk-note[data-state="now"]');
    }
    await page.keyboard.press(KEYS[value]);
    tune.push(value);
    await page.waitForFunction((done) => document.querySelectorAll('.mk-note[data-state="right"]').length === done, tune.length);
  }
  truthy('hardly any notes', tune.length >= 3);
  await says(page, 'complete');
  equal('the whole tune at the end', (await notes(table)).slice(-tune.length), tune);
  equal('told once', await count(table, 'attempt ending: correct'), 1);
});

check('the last line of a song is followed by all of it', demo('Read', '&round=3'), async (table) => {
  const { page } = table;
  const keys = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69 };
  const names = await page.locator('.mk-label').allTextContents();
  for (const name of names) await page.keyboard.press(KEYS[keys[name]]);
  const before = (await notes(table)).length;
  await page.waitForSelector('.mu-title');
  await says(page, 'complete');
  const song = (await notes(table)).slice(before);
  truthy('only one line was played', song.length > 2 * names.length);
  equal('its end', song.slice(-names.length), names.map((name) => keys[name]));
  equal('how often it was over', await count(table, 'complete'), 1);
});

check('the solution does not listen', demo('Read', '&reveal=1'), async (table) => {
  await table.page.keyboard.press('KeyJ');
  await table.page.keyboard.press('KeyA');
  equal('answers', await linesOf(table, 'attempt'), []);
});

/* ---------- Rhythm ---------- */

/** Beats the drum with the space bar. Every beat says itself when it was, because a busy computer would play badly. */
const drum = (page, times) =>
  page.evaluate(async (times) => {
    const start = performance.now();
    for (const time of times) {
      for (const type of ['keydown', 'keyup']) {
        const event = new KeyboardEvent(type, { code: 'Space', bubbles: true });
        Object.defineProperty(event, 'timeStamp', { value: start + time });
        window.dispatchEvent(event);
      }
      await new Promise((done) => setTimeout(done, 60));
    }
  }, times);
/** Milliseconds of every beat, for somebody who plays at this pace. */
async function beatsOf(page, pace) {
  const words = await page.locator('.mu-line').getAttribute('aria-label');
  const beats = [];
  let at = 0;
  for (const word of words.replace(/^The rhythm: /, '').split('. ')[0].split(', ')) {
    if (word !== 'pause') beats.push(at * pace);
    at += word === 'short' ? 1 : 2;
  }
  return beats;
}

check('a rhythm may be slower or faster', demo('Rhythm', '&level=2'), async (table) => {
  const { page } = table;
  await heard(table, 1);
  await drum(page, await beatsOf(page, 420));
  await says(page, 'attempt rhythm: correct');
  equal('beats that fit', await page.locator('[data-fits="false"]').count(), 0);
  await says(page, 'complete');
});

check('an uneven rhythm is shown, and then played again', demo('Rhythm', '&level=2&speed=0.4'), async (table) => {
  const { page } = table;
  await heard(table, 1);
  const beats = await beatsOf(page, 300);
  await drum(page, beats.map((_, i) => i * i * 260));
  await says(page, 'attempt rhythm: retry');
  truthy('no beat is marked', (await page.locator('[data-fits="false"]').count()) > 0);
  await heard(table, 2);
  await drum(page, beats.map((time) => time * 0.8));
  await says(page, 'attempt rhythm: correct');
});

check('the drum listens before the last beat is over, and two hands are one beat', demo('Rhythm', '&level=2&speed=0.5'), async (table) => {
  const { page } = table;
  await heard(table, 1);
  // The page itself asks for the rhythm again, and waits until the last dot has stopped to shine. A child who keeps the time begins here.
  await page.evaluate(() => new Promise((done, fail) => {
    const last = [...document.querySelectorAll('.mu-dot')].at(-1);
    let isLit = false;
    new MutationObserver(() => {
      if (isLit && last.dataset.now === undefined) setTimeout(done, 260);
      isLit = last.dataset.now !== undefined;
    }).observe(last, { attributes: true });
    setTimeout(() => fail(new Error('the last dot did not shine')), 30000);
    document.querySelector('[aria-label="Hear it again"]').click();
  }));
  const beats = await beatsOf(page, 420);
  await drum(page, beats.flatMap((time) => [time, time + 30]));
  await says(page, 'attempt rhythm: correct');
});

check('whoever stops too early sees and hears what is missing', demo('Rhythm'), async (table) => {
  const { page } = table;
  await heard(table, 1);
  await table.tap(page.locator('.mk-drum button'));
  await says(page, 'say "There are more beats"');
  await heard(table, 2);
}, FINGERS);

await runChecks();
