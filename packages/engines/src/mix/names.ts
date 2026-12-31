// Finds the name of a colour. For every name there are a few examples, and the nearest one counts.
import { toLab, type Rgb } from './color.ts';

export const COLOR_NAMES = [
  'red', 'darkRed', 'orange', 'peach', 'yellow', 'lightYellow', 'olive', 'lightGreen', 'green', 'darkGreen', 'turquoise',
  'lightBlue', 'blue', 'darkBlue', 'violet', 'darkViolet', 'lilac', 'pink', 'brown', 'beige', 'white', 'grey', 'darkGrey', 'black',
] as const;
export type ColorName = (typeof COLOR_NAMES)[number];

const EXAMPLES: Record<ColorName, string> = {
  red: 'ef353a f23a20 ff3030 d8263c',
  darkRed: '7a1f2b 54252a 802038 a02030',
  orange: 'fb7d22 fe8d1f f76d26 ff9a30 ff8040 f85030',
  peach: 'fd9f58 ffbe90 ffb088 ff9f7a',
  yellow: 'f9d10b ffd83a ffff40 ffc428',
  lightYellow: 'f6dc5d fff0a0 ffff90 f8eab0',
  olive: '827436 7a7a28 6a6a30 8a8a48 a8a46a 5a5a38 a8a870 c99a18',
  lightGreen: '7eb26e a5d58a 90ff80 80f850 a0f0a0 98c890 d0ffd8',
  green: '4c9e49 62a941 3e9354 30ff40 28c038 40e070 63855f',
  darkGreen: '205c28 2a5038 305030 206838 4a6549',
  turquoise: '40ffff 30c0c0 2a9090 60e0d0 40b0a0',
  lightBlue: '76a5ea 8db5eb a0d0ff 80a0ff 90e8ff b8d0f0 8098b8 d0ffff',
  blue: '3e70f0 2360dc 3050ff 2090ff 3a60c0 4070c0 52649a',
  darkBlue: '293974 1c2a80 202060 304080 2030a0 283058',
  violet: '722993 6d31a8 8040ff 6030d0 8a30b8 8060b8 705c90 802060',
  darkViolet: '4a2060 502878 3c2850 402050',
  lilac: '9b70bb b79adb c0a0ff a080e0 b890d8 d0b8e8',
  pink: 'ff93b2 ff60ff ff50b0 ff90ff e04098 ffa7bf e070d0 f090c8 a56a82 a55c64 9a6a70 c89a9e ffd0d0 c86870 ffb0ff',
  brown: '7f5e47 6a4a30 8a5a30 7a4030 a06030 584030 b07a50 b88d66 a06a30 c08a34',
  beige: 'd8c0a0 c8b098 e8d0b0 ac9478 a08468',
  white: 'ffffff f2f2eb f4f4ff',
  grey: '928e9d 8c8c8c a8a8a8 b8b8c0 787880',
  darkGrey: '505058 5c5a62 484850',
  black: '39303b 202028 101010',
};

const fromHex = (hex: string) => [0, 2, 4].map((at) => ((parseInt(hex.slice(at, at + 2), 16) / 255 + 0.055) / 1.055) ** 2.4) as unknown as Rgb;
const PLACES = COLOR_NAMES.flatMap((name) => EXAMPLES[name].split(' ').map((hex) => ({ name, lab: toLab(fromHex(hex)) })));

export function nameOf(color: Rgb): ColorName {
  const [l, a, b] = toLab(color);
  // What colour it is matters more than how bright it is.
  const far = ({ lab }: (typeof PLACES)[number]) => Math.hypot((lab[0] - l) * 0.8, (lab[1] - a) * 1.2, (lab[2] - b) * 1.2);
  return PLACES.reduce((best, place) => (far(place) < far(best) ? place : best)).name;
}
