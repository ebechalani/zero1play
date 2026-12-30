import { useEffect, useState } from 'react';

// The browser engine of some Linux desktops (WebKitGTK 2.52) moves the letters instead of
// their vowel marks. Words then jump up and down, and nobody can read them. Without marks,
// the same engine writes Arabic correctly.
const SIZE = 60;
const FONT = `${SIZE / 2}px "Cairo Variable", sans-serif`;

/** The highest line on which a text leaves ink. */
function topOf(text: string, pen: CanvasRenderingContext2D): number {
  pen.clearRect(0, 0, SIZE, SIZE);
  pen.fillText(text, SIZE / 2, SIZE * 0.6);
  const { data } = pen.getImageData(0, 0, SIZE, SIZE);
  for (let at = 3; at < data.length; at += 4) if (data[at] > 127) return Math.floor(at / 4 / SIZE);
  return SIZE;
}

function look(): boolean {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return true;
  pen.font = FONT;
  pen.textAlign = 'center';
  // The mark of "li" stands below its letter, so the letter begins as high as without it.
  return Math.abs(topOf('ل', pen) - topOf('لِ', pen)) < 3;
}

let answer: boolean | undefined;

/** Whether this browser puts the vowel marks of Arabic where they belong. */
export function canDrawVowelMarks(): boolean {
  if (answer !== undefined) return answer;
  const can = look();
  // Until our own letters have arrived, those of the system stand in for them.
  if (document.fonts?.check(FONT, 'ل')) answer = can;
  return can;
}

/** The same for a part of the page that may show Arabic. It looks again when our own letters have arrived. */
export function useCanDrawVowelMarks(isArabic: boolean): boolean {
  const [can, setCan] = useState(() => !isArabic || canDrawVowelMarks());
  useEffect(() => {
    if (isArabic) void Promise.resolve(document.fonts?.load(FONT, 'ل')).then(() => setCan(canDrawVowelMarks()), () => {});
  }, [isArabic]);
  return can;
}
