import type { ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { CORE_CHARACTER, Look, Scene, Tile, Words, type CoverProps, type EngineCover } from './parts.tsx';

/** What stands on two cards that belong together, when they are not made of a picture. Large and without words. */
const Sign = ({ children }: { children: ReactNode }) => (
  <span className="z1-cover-number" dir="ltr" style={{ whiteSpace: 'nowrap' }}>
    {children}
  </span>
);
/** Sums are longer. */
const Small = ({ children }: { children: ReactNode }) => (
  <span className="z1-cover-number" dir="ltr" style={{ whiteSpace: 'nowrap', fontSize: '9.4cqw' }}>
    {children}
  </span>
);

const SUMS: Record<string, (n: (value: number) => string) => [string, string]> = {
  plus: (n) => [`${n(4)}+${n(3)}`, n(7)],
  minus: (n) => [`${n(9)}−${n(4)}`, n(5)],
  times: (n) => [`${n(3)}×${n(8)}`, n(24)],
  divide: (n) => [`${n(18)}÷${n(3)}`, n(6)],
};

const AllFour = () => (
  <span dir="ltr" className="z1-cover-number" style={{ display: 'grid', grid: 'repeat(2, 1fr) / repeat(2, 1fr)', placeItems: 'center', width: '100%', height: '88%', fontSize: '12cqw' }}>
    {['+', '−', '×', '÷'].map((sign, i) => (
      <span key={sign} style={{ color: `var(--color-${['blue', 'coral', 'purple', 'leaf-deep'][i]})` }}>
        {sign}
      </span>
    ))}
  </span>
);

/** Five things as on a die. */
const Five = ({ children }: { children: ReactNode }) => (
  <span style={{ position: 'relative', width: '100%', height: '100%' }}>
    {['4% 4%', '4% 58%', '33% 31%', '62% 4%', '62% 58%'].map((at) => (
      <span key={at} style={{ position: 'absolute', top: at.split(' ')[0], left: at.split(' ')[1], width: '40%', aspectRatio: 1 }}>
        {children}
      </span>
    ))}
  </span>
);

const Wave = () => (
  <span style={{ display: 'flex', alignItems: 'center', gap: '1.3cqw', height: '16cqw' }}>
    {[36, 72, 100, 60, 30].map((height, i) => (
      <i key={i} style={{ width: '2.3cqw', height: `${height}%`, borderRadius: 99, background: 'linear-gradient(100deg, var(--color-blue-light), var(--color-blue) 55%, var(--color-blue-deep))' }} />
    ))}
  </span>
);
/** The back of a card that can be heard. */
const Loud = () => (
  <span style={{ display: 'grid', placeItems: 'center', width: '17cqw', height: '17cqw', borderRadius: '50%', background: 'var(--color-blue)', color: 'white' }}>
    <Icon name="sound" className="size-[62%]" />
  </span>
);

/** Two children at one screen: a blue ring and an orange bar, as on the table. They stand at the corners of the cards. */
const Sides = () => (
  <Scene>
    {[['#1660CF', 2], ['#1F9BF0', 0]].map(([color, y]) => (
      <circle key={color} cx="27" cy={16 + Number(y)} r="7.4" fill="none" stroke={String(color)} strokeWidth="5.6" />
    ))}
    <path d="M21.6 12.8a7 7 0 0 1 4-3.2" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" opacity=".85" />
    {[['#E8590C', 2], ['#FF9A1F', 0]].map(([color, y]) => (
      <rect key={color} x="88" y={5.5 + Number(y)} width="10" height="21" rx="5" fill={String(color)} />
    ))}
    <path d="M91 10.4v4.6" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" opacity=".85" />
  </Scene>
);

/** The two faces of a pair. */
function useFaces({ config, pictures: [a, b], show }: CoverProps): [ReactNode, ReactNode] {
  const { n, lang } = useLocale();
  switch (config.pairing) {
    case 'word': return [show(a), <Words key="b" />];
    case 'shadow': return [show(a), show(a, true)];
    case 'sounds': return [<Wave key="a" />, a ? show(a) : <Wave key="b" />];
    case 'case': return lang === 'ar' ? [<Sign key="a">ب</Sign>, <Sign key="b">بـ</Sign>] : [<Sign key="a">A</Sign>, <Sign key="b">a</Sign>];
    case 'quantity': return [<Sign key="a">{n(5)}</Sign>, <Five key="b">{show(b ?? a)}</Five>];
    case 'sum': {
      if (config.operation === 'mixed') return [<AllFour key="a" />, <Sign key="b">{n(12)}</Sign>];
      const [sum, result] = SUMS[config.operation]?.(n) ?? SUMS.plus!(n);
      return [<Small key="a">{sum}</Small>, <Sign key="b">{result}</Sign>];
    }
    default: return [show(a), show(a)];
  }
}

function Cover(props: CoverProps) {
  const [one, other] = useFaces(props);
  const { config } = props;
  return (
    <>
      <Tile tilt={-8}>{one}</Tile>
      <Tile className={config.pairing === 'sounds' ? undefined : 'z1-cover-back'} tilt={2}>
        {config.pairing === 'sounds' && <Loud />}
      </Tile>
      <Tile tilt={9}>{other}</Tile>
      {config.against === 'friend' && <Look width={97}><Sides /></Look>}
      {/* The friend on the screen stands in front of the cards. */}
      {config.against === 'zero' && (
        <span style={{ position: 'absolute', zIndex: 1, bottom: '1cqw', left: '34cqw', width: '32cqw' }}>
          <CharacterView id={CORE_CHARACTER} expression="happy" still />
        </span>
      )}
    </>
  );
}

export const cover: EngineCover = { icon: 'layers', Cover };
