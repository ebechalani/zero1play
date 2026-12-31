import { describe, expect, it } from 'vitest';
import { barKeys, drumKeys, pianoKeys } from './keys.ts';
import { isBlack, letterOf, lookOf, pitchOf, stepOf, whiteKeys } from './notes.ts';
import { heightOf, helperLines, staffBox, stemGoesDown } from './staff.ts';

const press = (code: string, shiftKey = false) => ({ code, shiftKey }) as KeyboardEvent;

describe('notes', () => {
  it('knows black and white keys', () => {
    expect(whiteKeys(60, 72)).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect([61, 63, 66, 68, 70].every(isBlack)).toBe(true);
  });
  it('counts white keys as steps on the staff', () => {
    expect([48, 60, 62, 72].map(stepOf)).toEqual([21, 28, 29, 35]);
    for (const pitch of whiteKeys(36, 96)) expect(pitchOf(stepOf(pitch))).toBe(pitch);
    expect(letterOf(60)).toBe(letterOf(72));
  });
  it('gives every note of an octave its own colour and its own sign', () => {
    const looks = whiteKeys(60, 72).map(lookOf);
    expect(new Set(looks.map(({ paint }) => paint)).size).toBe(8);
    expect(new Set(looks.map(({ sign }) => sign)).size).toBe(8);
  });
});

describe('the staff', () => {
  it('puts notes on lines and between them', () => {
    expect([64, 67, 71, 77].map((pitch) => heightOf('treble', pitch))).toEqual([40, 30, 20, 0]);
    expect([43, 53, 57].map((pitch) => heightOf('bass', pitch))).toEqual([40, 10, 0]);
  });
  it('helps with short lines above and below', () => {
    expect(helperLines('treble', 60)).toEqual([50]);
    expect(helperLines('treble', 62)).toEqual([]);
    expect(helperLines('treble', 81)).toEqual([-10]);
    expect(helperLines('bass', 60)).toEqual([-10]);
  });
  it('turns stems and has room for all of it', () => {
    expect([60, 69, 71, 72].map((pitch) => stemGoesDown('treble', pitch))).toEqual([false, false, true, true]);
    const { top, height } = staffBox('treble', [60, 84], 2, true);
    expect(top).toBeLessThan(heightOf('treble', 84) - 5);
    expect(top + height).toBeGreaterThan(heightOf('treble', 60) + 5);
  });
});

describe('the keyboard of a computer', () => {
  it('plays the piano by the place of a key, not by its letter', () => {
    const keys = pianoKeys(60);
    expect(['KeyA', 'KeyS', 'KeyK', 'KeyW', 'KeyU'].map((code) => keys(press(code)))).toEqual([60, 62, 72, 61, 70]);
    expect(keys(press('KeyA', true))).toBe(72);
    expect(keys(press('KeyR'))).toBeUndefined();
  });
  it('plays bars with digits, and the drum with the space bar', () => {
    expect(['Digit1', 'Numpad2', 'Digit3'].map((code) => barKeys([60, 64])(press(code)))).toEqual([60, 64, undefined]);
    expect(drumKeys(press('Space'))).toBe(0);
    expect(drumKeys(press('Tab'))).toBeUndefined();
  });
});
