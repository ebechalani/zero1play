import { describe, expect, it } from 'vitest';
import { CLIP, EDGE, lockRoom, LEAST_NOTES, notesPlan } from './room.ts';
import { kindFor, liftFor, skyRoom, spotOf, valueAt } from './skyRoom.ts';

const STAGES = [[340, 380], [340, 520], [375, 600], [560, 250], [600, 300], [700, 560], [900, 560], [1050, 640], [1500, 900]].map(([width, height]) => ({ width: width!, height: height! }));

describe('the lock', () => {
  it('fits every stage, with signs that a finger can hit', () => {
    for (const stage of STAGES) {
      for (const scale of [1, 1.4]) {
        for (let places = 2; places <= 5; places++) {
          for (let signs = 3; signs <= 8; signs++) {
            const { isWide, gap, door, tray, notes, spot, peg } = lockRoom(stage, places, signs, signs % 2 === 0, scale);
            const name = `${stage.width}x${stage.height}, ${places} of ${signs}`;
            const width = Math.max(door.width, tray.width) + (isWide ? notes.width + gap : 0);
            const height = door.height + tray.height + gap + (isWide ? 0 : notes.height + gap);
            expect(width, name).toBeLessThanOrEqual(stage.width + 1);
            expect(height, name).toBeLessThanOrEqual(stage.height + 1);
            expect(Math.max(notes.width, notes.height), name).toBeLessThanOrEqual(Math.max(stage.width, stage.height));
            expect(peg, name).toBeGreaterThanOrEqual(40);
            expect(spot, name).toBeGreaterThanOrEqual(places === 5 ? 33 : 38);
          }
        }
      }
    }
  });

  it('keeps the tries in sight, as long as they can be read', () => {
    for (const stage of STAGES) {
      for (const isCount of [false, true]) {
        const { notes, spot } = lockRoom(stage, 4, 6, isCount);
        const box = { width: notes.width - EDGE * 2, height: notes.height - EDGE * 2 - CLIP };
        for (let tries = 0; tries <= 40; tries++) {
          const { cols, rows, mini, note } = notesPlan(notes, tries, 4, isCount, spot);
          expect(cols * rows).toBeGreaterThanOrEqual(Math.min(LEAST_NOTES, tries + 1));
          if (tries > LEAST_NOTES && cols * rows <= tries) expect(mini).toBeLessThan(16);
          expect(cols * note.width * mini).toBeLessThanOrEqual(box.width + 0.01);
          expect(rows * note.height * mini).toBeLessThanOrEqual(box.height + 0.01);
          expect(mini, `${stage.width}x${stage.height}, ${tries} tries`).toBeGreaterThanOrEqual(tries < 4 ? 16 : 12);
        }
      }
    }
  });
});

describe('the number line', () => {
  it('has room for the balloon, for its way up and down, and for fingers', () => {
    for (const stage of STAGES) {
      for (const [max, input] of [[5, 'line'], [10, 'line'], [50, 'line'], [1000, 'line'], [1000, 'pad']] as const) {
        const kind = kindFor(max, input);
        const room = skyRoom(stage, kind, max, kind === 'rope' && input === 'line');
        const name = `${stage.width}x${stage.height}, ${max}`;
        expect(room.sky.height, name).toBeGreaterThan(80);
        expect(liftFor(room), name).toBeGreaterThanOrEqual(8);
        expect(room.balloon * 1.2 + liftFor(room) * 2, name).toBeLessThanOrEqual(room.sky.height + 1);
        if (kind === 'stones') {
          expect(room.stone, name).toBeGreaterThanOrEqual(46);
          for (let value = 1; value <= max; value++) {
            const x = spotOf(value, { low: 1, high: max }, room, kind);
            expect(Math.min(x, room.sky.width - x), name).toBeGreaterThanOrEqual(room.stone / 2);
          }
        }
      }
    }
  });

  it('finds the number below a finger again', () => {
    const room = skyRoom({ width: 900, height: 560 }, 'rope', 50, true);
    const span = { low: 13, high: 41 };
    for (let value = span.low; value <= span.high; value++) expect(valueAt(spotOf(value, span, room, 'rope'), span, room)).toBe(value);
    expect(valueAt(-50, span, room)).toBe(13);
    expect(valueAt(5000, span, room)).toBe(41);
    expect(valueAt(300, { low: 7, high: 7 }, room)).toBe(7);
  });
});
