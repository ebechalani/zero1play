import { describe, expect, it } from 'vitest';
import { closestTone, contrast, easierTone, FAMILIES, familyOf, isTone, readingOn } from './colors.ts';

describe('the colours of Zero1', () => {
  it('knows every swatch as a tone of its own family', () => {
    for (const family of FAMILIES) {
      expect(family.tones).toContain(family.color);
      for (const tone of family.tones) expect(familyOf(tone)).toBe(family);
    }
  });
  it('has a readable tone in every family', () => {
    for (const { tones } of FAMILIES) expect(tones.some((tone) => readingOn(tone).isEasy)).toBe(true);
  });
});

describe('reading on a colour', () => {
  it('measures contrast like the guidelines for accessibility', () => {
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });
  it('takes dark words on light colours and white ones on dark colours', () => {
    expect(readingOn('#FBBF24')).toEqual({ text: 'ink', isEasy: true });
    expect(readingOn('#2563EB')).toEqual({ text: 'white', isEasy: true });
  });
  it('warns where neither can be read, and finds a tone nearby', () => {
    expect(readingOn('#8B5CF6').isEasy).toBe(false);
    expect(easierTone('#8B5CF6')).toBe('#6938D9');
    expect(readingOn(easierTone('#D94040')).isEasy).toBe(true);
  });
});

describe('any other colour', () => {
  it('is led back to the closest one of Zero1', () => {
    expect(isTone('#2563eb')).toBe(true);
    expect(isTone('#2B66E0')).toBe(false);
    expect(closestTone('#2B66E0')).toBe('#2563EB');
  });
});
