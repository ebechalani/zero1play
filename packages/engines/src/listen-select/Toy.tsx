import type { CSSProperties, ReactNode } from 'react';
import { draw, Drawing, ellipse, Icon, RAMPS } from '@zero1/art';
import { FitText, type Size } from '@zero1/engine-sdk';

const MIDDLE = 256;
const RIM = 64;
const { yellow, purple } = RAMPS;

/** The Zero. Its lower edge is thicker, as everything that lies on the table. */
const RING = draw(
  'listen-ring',
  (a) => {
    a.group('translate(0 22)', () => a.ring(MIDDLE, MIDDLE, 254, 254, RIM, { light: yellow.deep, base: yellow.deep, deep: yellow.shade, shade: yellow.shade }));
    a.ring(MIDDLE, MIDDLE, 254, 254, RIM, yellow);
  },
  512,
  536,
);

/** The membrane. It lies deeper than the ring, so it is dark where the light comes from. */
const CONE = draw(
  'listen-cone',
  (a) => {
    a.flat(ellipse(MIDDLE, MIDDLE, 250, 250), a.linear([[0, purple.shade], [0.5, purple.deep], [1, purple.base]], 50));
    const groove = a.linear([[0, purple.shade], [0.5, purple.base], [1, purple.light]], 50);
    for (const radius of [214, 172]) a.raw(`<circle cx="${MIDDLE}" cy="${MIDDLE}" r="${radius}" fill="none" stroke="${groove}" stroke-width="9" opacity="0.6"/>`);
  },
  512,
  512,
);

/** The glowing middle. */
const CORE = draw(
  'listen-core',
  (a) => {
    a.flat(ellipse(MIDDLE, MIDDLE, 250, 250), yellow.deep);
    a.flat(ellipse(MIDDLE - 4, MIDDLE - 9, 240, 240), a.radial([[0, '#FFFFFF'], [0.45, '#FFF8E1'], [0.82, yellow.light], [1, yellow.base]], 0.42, 0.38, 0.64));
    a.shine(MIDDLE - 104, MIDDLE - 136, 52, 25, -36, 0.95);
  },
  512,
  512,
);

/** Little Zeros that become Ones while something is heard. */
const BARS = ['coral', 'yellow', 'turquoise', 'blue', 'purple', 'turquoise', 'yellow'];

interface ToyProps {
  /** Pixels: the ring, and the capsule on its lower edge. */
  size: number;
  foot: Size;
  /** Written on the capsule. */
  word?: string;
  /** Lets the capsule glow: here is something to read. */
  isLit?: boolean;
  /** It moves as long as something can be heard. */
  isHeard: boolean;
  /** Lies in the ring, on top of the loudspeaker. */
  children?: ReactNode;
  /** The sign in the middle. */
  icon?: 'sound' | 'sound-off' | 'waveform';
}

/** The magic listening toy: a loudspeaker made of a Zero, standing on a One. */
export function Toy({ size, foot, word, isLit, isHeard, children, icon = 'sound' }: ToyProps) {
  const style = { '--ring': `${size}px`, '--foot-w': `${foot.width}px`, '--foot-h': `${foot.height}px` } as CSSProperties;
  return (
    <span className="ls-toy" data-heard={isHeard || undefined} style={style}>
      <span className="ls-waves">
        <i />
        <i />
        <i />
      </span>
      <span className="ls-body">
        <span className="ls-inside">
          <Drawing svg={CONE} className="ls-cone" />
          <span className="ls-glow" />
          <span className="ls-core">
            <Drawing svg={CORE} />
            <Icon name={icon} />
          </span>
          {children}
        </span>
        <Drawing svg={RING} className="ls-ring" />
        <span className="ls-foot" data-lit={isLit || undefined}>
          {word ? <FitText>{word}</FitText> : BARS.map((color, i) => <i key={i} style={{ '--bar': `var(--color-${color})`, '--i': i } as CSSProperties} />)}
        </span>
      </span>
    </span>
  );
}
