// Letters and numbers drawn like the ones in the library: chunky toys with light from the upper left
// (packages/content/art/objects/glyphs.ts makes those from the outlines of the font).
import { mix, RAMPS, type RampName } from '@zero1/art';

export const GLYPH_COLORS = ['coral', 'orange', 'yellow', 'leaf', 'turquoise', 'blue', 'purple', 'pink'] as const satisfies readonly RampName[];
export type GlyphColor = (typeof GLYPH_COLORS)[number];

const SIDE = 1024;
/** The drawings of the library are 512 wide. */
const UNIT = SIDE / 512;
const LARGEST = 560 * UNIT;
const ROOM = 432 * UNIT;

/** False when the font does not have a letter, such as "ğ". Another font would step in, and the letter would look like a stranger. */
export async function drawGlyph(text: string, color: GlyphColor, canvas: HTMLCanvasElement): Promise<boolean> {
  const font = (size: number) => (/[\u0600-\u06ff]/.test(text) ? `800 ${size}px "Cairo Variable"` : `700 ${size}px "Fredoka Variable"`);
  const faces = await Promise.all([...text].map((letter) => document.fonts.load(font(100), letter)));
  const [paper, face] = [canvas, document.createElement('canvas')].map((one) => {
    one.width = one.height = SIDE;
    const pen = one.getContext('2d')!;
    // The canvas on an Arabic page would write from the right, and the one in memory from the left.
    pen.direction = 'ltr';
    pen.textAlign = 'left';
    return pen;
  });
  if (faces.some(({ length }) => length === 0)) return false;
  paper.font = font(100);
  const probe = paper.measureText(text);
  const [across, down] = [probe.actualBoundingBoxLeft + probe.actualBoundingBoxRight, probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent];
  if (across <= 0 || down <= 0) return false;
  const size = Math.min((ROOM / across) * 100, (ROOM / down) * 100, LARGEST);
  const scale = size / 100;
  // The middle of what can be seen, not of the line of text.
  const x = SIDE / 2 - ((probe.actualBoundingBoxRight - probe.actualBoundingBoxLeft) / 2) * scale;
  const y = SIDE / 2 + ((probe.actualBoundingBoxAscent - probe.actualBoundingBoxDescent) / 2) * scale;
  const write = (pen: CanvasRenderingContext2D, fill: string | CanvasGradient, dx = 0, dy = 0) => {
    pen.font = font(size);
    pen.fillStyle = fill;
    pen.fillText(text, x + dx * UNIT, y + dy * UNIT);
  };
  const { light, base, deep, shade } = RAMPS[color];
  write(paper, shade, 7, 13);
  write(paper, deep, 4, 7);
  // The body lies a little lower than the edge that catches the light.
  const [width, height] = [across * scale, down * scale];
  const [cx, cy] = [SIDE / 2 - width * 0.18, SIDE / 2 - height * 0.26];
  const volume = face.createRadialGradient(cx, cy, 0, cx, cy, ((width + height) / 2) * 0.95);
  for (const [at, stop] of [[0, light], [0.42, base], [0.8, base], [1, deep]] as const) volume.addColorStop(at, stop);
  write(face, mix(light, '#FFFFFF', 0.55));
  face.globalCompositeOperation = 'source-atop';
  write(face, volume, 5, 6);
  paper.drawImage(face.canvas, 0, 0);
  return true;
}
