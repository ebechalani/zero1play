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

check('digits play the bars, and the second hint shows the next one', demo('Echo', '&hint=2'), async (table) => {
  const { page } = table;
  await waits(page);
  const bars = await page.evaluate(() => [...document.querySelectorAll('.mk-bar')].map((bar) => Number(bar.dataset.pitch)));
  for (const note of (await notes(table)).slice(-2)) {
    equal('the bar that calls', await page.locator('[data-state="hint"]').getAttribute('data-pitch'), `${note}`);
    await page.keyboard.press(`Digit${bars.indexOf(note) + 1}`);
  }
  await says(page, 'attempt notes-2: correct');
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
  await page.getByRole('button', { name: 'Hear it again' }).click();
  await pause.click();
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

check('whoever stops too early sees what is missing', demo('Rhythm'), async (table) => {
  const { page } = table;
  await heard(table, 1);
  await table.tap(page.locator('.mk-drum button'));
  await says(page, 'announce "There are more beats"');
  await heard(table, 2);
}, FINGERS);

await runChecks();
