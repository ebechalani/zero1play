// Every colour has a sign of its own, so nobody has to tell colours apart to know a tube or a lamp.
import type { Lamp } from './spots.ts';
import type { Paint } from './pigments.ts';

const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);

const SHAPES = {
  red: <path d="M12 21C5 16 2 12.500 2 8.500A5.300 5.300 0 0 1 12 6A5.300 5.300 0 0 1 22 8.500C22 12.500 19 16 12 21Z" />,
  yellow: (
    <>
      <circle cx="12" cy="12" r="5.200" />
      {RAYS.map((angle) => <rect key={angle} x="10.700" y="0.800" width="2.600" height="4.600" rx="1.300" transform={`rotate(${angle} 12 12)`} />)}
    </>
  ),
  blue: <path d="M12 1.500C16 7 19.500 11 19.500 15A7.500 7.500 0 0 1 4.500 15C4.500 11 8 7 12 1.500Z" />,
  green: <path d="M3 21C2 10 8 3 21 3C22 15 15 21 7.500 18.500L4.500 21.500Z M7 17.500L15 9.500" fillRule="evenodd" />,
  white: <path d="M6.500 19.500A4.800 4.800 0 0 1 6 10A6.300 6.300 0 0 1 18 8.800A5.400 5.400 0 0 1 17.800 19.500Z" />,
  black: <path d="M15.500 2.500A9.800 9.800 0 1 0 21.500 15.500A8.300 8.300 0 0 1 15.500 2.500Z" />,
} satisfies Record<Paint | Lamp, unknown>;

export const Sign = ({ of }: { of: Paint | Lamp }) => (
  <svg className="mix-sign" viewBox="0 0 24 24" fill="currentColor" aria-hidden>{SHAPES[of]}</svg>
);
