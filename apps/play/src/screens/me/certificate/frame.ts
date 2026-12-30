import type { CertificateVariant } from '@zero1/art';

/** The frame that goes with the colour of a world, such as `#8B5CF6`. */
export function frameFor(color: string): CertificateVariant {
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
  const most = Math.max(red, green, blue);
  if (most === blue && blue > red) return blue > green + 20 ? 'blue' : 'green';
  return most === green && green > red + 20 ? 'green' : 'gold';
}
