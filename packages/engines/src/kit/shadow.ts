// Flags, coins, pots of paint, photos: some things have the same shadow. Nobody can tell which
// one it is, so in every game with shadows all of them are right.

/** Pixels. Enough to see the dot of a letter. */
const SIDE = 64;
/** So much of both shapes has to be the same. Two Arabic letters that differ in one dot share 0.93. */
const SAME = 0.96;

/** The pixels of the picture in a piece or a place. Null when it is not there, or comes from a server that keeps them for itself. */
function pixelsOf(box: Element): Uint8ClampedArray | null {
  const image = box.querySelector<HTMLImageElement>('.z1-picture[data-ready] > img');
  const pen = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }).getContext('2d');
  if (!image || !pen) return null;
  const scale = SIDE / Math.max(image.naturalWidth, image.naturalHeight, 1);
  const [width, height] = [image.naturalWidth * scale, image.naturalHeight * scale];
  try {
    pen.drawImage(image, (SIDE - width) / 2, (SIDE - height) / 2, width, height);
    return pen.getImageData(0, 0, SIDE, SIDE).data;
  } catch {
    return null;
  }
}

/** Compares how much two pictures cover. Both have to be on the screen. */
export function haveSameShadow(one: Element, other: Element): boolean {
  const [a, b] = [pixelsOf(one), pixelsOf(other)];
  if (!a || !b) return false;
  let [shared, covered] = [0, 0];
  for (let i = 3; i < a.length; i += 4) {
    shared += Math.min(a[i]!, b[i]!);
    covered += Math.max(a[i]!, b[i]!);
  }
  return covered > 0 && shared / covered > SAME;
}
