import { picturesIn } from '@zero1/art';

/** Wide enough for a sharp print on A4. */
const WIDTH = 2376;

/**
 * Paints what stands in `sheet` into a picture file: its pictures first, then every line of text. It knows
 * only what a certificate needs: pictures in their own proportions, and lines of text around their middle.
 */
export async function pictureOf(sheet: HTMLElement): Promise<Uint8Array<ArrayBuffer>> {
  const box = sheet.getBoundingClientRect();
  const scale = WIDTH / box.width;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = Math.round(box.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';

  await picturesIn(sheet);
  const images = [...sheet.querySelectorAll('img')];
  await Promise.all([document.fonts.ready, ...images.map((image) => image.decode())]);
  for (const image of images) {
    // The place before anything turned or grew it, because nothing in a certificate is meant to be turned.
    const { left, top, width, height } = image.getBoundingClientRect();
    context.drawImage(image, (left - box.left) * scale, (top - box.top) * scale, width * scale, height * scale);
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const line of sheet.querySelectorAll<HTMLElement>('[data-line]')) {
    const { left, top, width, height } = line.getBoundingClientRect();
    const { fontFamily, fontWeight, fontSize, color, direction } = getComputedStyle(line);
    context.font = `${fontWeight} ${Number.parseFloat(fontSize) * scale}px ${fontFamily}`;
    context.fillStyle = color;
    context.direction = direction === 'rtl' ? 'rtl' : 'ltr';
    context.fillText(line.textContent, (left + width / 2 - box.left) * scale, (top + height / 2 - box.top) * scale);
  }
  const file = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made.'))), 'image/png'));
  return new Uint8Array(await file.arrayBuffer());
}
