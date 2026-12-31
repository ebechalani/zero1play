// The parts as vinyl toys, on 100 by 100 units with the stud in the middle. Light comes from the
// upper left however a part is turned: what is long is drawn lying and turned, faces stay upright.
import type { ReactNode } from 'react';
import type { Kind, Part, Side } from './parts.ts';

const INK = '#1E2A5A';

/** What is long lies along the cable. Upside down it would have its light from below, so it is mirrored. */
const Along = ({ rot, children }: { rot: Side; children: ReactNode }) => (
  <g transform={`rotate(${rot * 90} 50 50)${rot === 1 || rot === 2 ? ' translate(0 100) scale(1 -1)' : ''}`}>{children}</g>
);

const Shine = ({ x, y, rx = 5, ry = 3, turn = -30 }: { x: number; y: number; rx?: number; ry?: number; turn?: number }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${turn} ${x} ${y})`} fill="#fff" opacity="0.8" />;

type Mood = 'asleep' | 'glad' | 'hot';
function Face({ y, mood, wide = 9 }: { y: number; mood: Mood; wide?: number }) {
  const stroke = { fill: 'none', stroke: INK, strokeWidth: 2.8, strokeLinecap: 'round' } as const;
  return (
    <g>
      {[50 - wide, 50 + wide].map((x) =>
        mood === 'asleep' ? (
          <path key={x} d={`M${x - 4} ${y}q4 4 8 0`} {...stroke} />
        ) : (
          <g key={x}>
            <ellipse cx={x} cy={y} rx="3.3" ry="4.2" fill={INK} />
            <circle cx={x - 1.1} cy={y - 1.6} r="1.2" fill="#fff" />
          </g>
        ),
      )}
      {mood !== 'asleep' && [50 - wide - 5.5, 50 + wide + 5.5].map((x) => <ellipse key={x} cx={x} cy={y + 6} rx="3" ry="2" fill="#FF6B6B" opacity="0.5" />)}
      <path d={mood === 'asleep' ? `M47 ${y + 8}h6` : mood === 'hot' ? `M44 ${y + 9}q3 -4 6 0t6 0` : `M45 ${y + 6}q5 6 10 0`} {...stroke} />
    </g>
  );
}

const Lamp = ({ power }: { power: number }) => (
  <g>
    <circle cx="50" cy="52" r="31" fill="url(#ci-socket)" />
    <path d="M39 62H61V76Q61 83 50 83Q39 83 39 76Z" fill="url(#ci-metal)" />
    <path d="M39 68.5H61M39 74.5H61" stroke="#7E8CC2" strokeWidth="2.4" />
    <path d={BULB} fill="url(#ci-glass)" />
    <path d={BULB} fill="url(#ci-light)" opacity={power === 0 ? 0 : Math.min(1, 0.4 + 0.6 * Math.sqrt(power))} />
    <Shine x={38} y={24} rx={7} ry={4.4} />
    <Face y={38} mood={power === 0 ? 'asleep' : 'glad'} />
  </g>
);
const BULB = 'M50 8C67 8 78 20 78 35C78 47 71 53 66 59C63.5 62 62 66 60 66H40C38 66 36.5 62 34 59C29 53 22 47 22 35C22 20 33 8 50 8Z';

function Battery({ rot, isHot }: { rot: Side; isHot: boolean }) {
  const plus = rot === 0 ? [78, 50] : rot === 1 ? [50, 78] : rot === 2 ? [22, 50] : [50, 22];
  const isLying = rot % 2 === 0;
  return (
    <g>
      <Along rot={rot}>
        <rect x="86" y="40" width="10" height="20" rx="4" fill="url(#ci-metal)" />
        <rect x="8" y="26" width="82" height="48" rx="15" fill="url(#ci-green)" />
        <path d="M66 26H75Q90 26 90 41V59Q90 74 75 74H66Z" fill="url(#ci-coral)" />
        <rect x="16" y="31" width="38" height="5" rx="2.5" fill="#fff" opacity="0.65" />
      </Along>
      <g stroke="#fff" strokeWidth="5" strokeLinecap="round">
        <path d={`M${plus[0] - 5.5} ${plus[1]}h11M${plus[0]} ${plus[1] - 5.5}v11`} />
        <path d={`M${100 - plus[0] - 4 + (isLying ? -3 : 0)} ${100 - plus[1] + (isLying ? 0 : rot === 1 ? -3 : 3)}h8`} />
      </g>
      <g transform={isLying ? `translate(${rot === 0 ? -6 : 6} 2)` : `translate(0 ${rot === 1 ? -6 : 6})`}>
        <Face y={47} mood={isHot ? 'hot' : 'glad'} wide={7.5} />
      </g>
    </g>
  );
}

const Switch = ({ rot, isClosed }: { rot: Side; isClosed: boolean }) => (
  <Along rot={rot}>
    <rect x="10" y="29" width="80" height="44" rx="22" fill="#8593C4" />
    <rect x="10" y="27" width="80" height="43" rx="21.5" fill="url(#ci-snow)" />
    {[27, 73].map((x) => (
      <g key={x}>
        <circle cx={x} cy="50" r="10.5" fill="#7E8CC2" />
        <circle cx={x} cy="49" r="9" fill="url(#ci-metal)" />
      </g>
    ))}
    {/* The lever closes the gap between the two contacts. */}
    <g className="ci-lever" data-closed={isClosed || undefined}>
      <rect x="21" y="43" width="58" height="12" rx="6" fill="url(#ci-coral)" />
      <circle cx="76" cy="49" r="11.5" fill="url(#ci-sun)" />
      <Shine x={72.5} y={45} rx={3.5} ry={2.2} />
      <circle cx="27" cy="49" r="4" fill={INK} />
    </g>
  </Along>
);

const Push = ({ isClosed }: { isClosed: boolean }) => (
  <g>
    <circle cx="50" cy="52" r="34" fill="#8593C4" />
    <circle cx="50" cy="50" r="34" fill="url(#ci-snow)" />
    <circle cx="50" cy="51" r={isClosed ? 28 : 25} fill={isClosed ? '#FFC531' : '#56639A'} />
    <g className="ci-cap" data-closed={isClosed || undefined}>
      <circle cx="50" cy="52" r="23" fill="#A92B55" />
      <circle cx="50" cy="47" r="23" fill="url(#ci-red)" />
      <Shine x={41} y={37} rx={6} ry={3.6} />
    </g>
  </g>
);

/** Presses a button in the picture of the goal. */
export const Finger = () => (
  <g transform="rotate(38 50 50)">
    <rect x="38" y="-20" width="26" height="70" rx="13" fill="#0D8478" transform="translate(2 3)" />
    <rect x="38" y="-20" width="26" height="70" rx="13" fill="url(#ci-teal)" />
    <rect x="43" y="-12" width="5.5" height="48" rx="2.7" fill="#fff" opacity="0.6" />
  </g>
);

const BLADE = 'M50 50C40 42 36 24 47 15C58 13 64 26 58 38C56 43 53 46 50 50Z';
const Motor = ({ spin }: { spin: ReactNode }) => (
  <g>
    <circle cx="50" cy="51" r="41" fill="#3B4680" />
    <circle cx="50" cy="49" r="41" fill="url(#ci-metal)" />
    <circle cx="50" cy="50" r="35.5" fill="#2A3170" />
    {spin}
  </g>
);
/** The part of the motor that goes round. */
export const Blades = () => (
  <g>
    {[0, 120, 240].map((turn) => (
      <g key={turn} transform={`rotate(${turn} 50 50)`}>
        <path d={BLADE} fill="url(#ci-teal)" />
      </g>
    ))}
    <circle cx="50" cy="50" r="9" fill="url(#ci-sun)" />
    <Shine x={47} y={46.5} rx={3} ry={2} />
  </g>
);

const Buzzer = ({ isOn }: { isOn: boolean }) => (
  <g>
    <circle cx="50" cy="52" r="34" fill="#47249E" />
    <circle cx="50" cy="49" r="34" fill="url(#ci-violet)" />
    <Shine x={33} y={29} rx={7} ry={4} />
    {[40, 60].map((x) => (isOn ? <ellipse key={x} cx={x} cy="38" rx="3.6" ry="4.6" fill={INK} /> : <path key={x} d={`M${x - 4.5} 38q4.5 4 9 0`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />))}
    <ellipse cx="50" cy="60" rx={isOn ? 14 : 10} ry={isOn ? 13 : 6} fill={INK} />
    <ellipse cx="50" cy={isOn ? 65 : 61.5} rx={isOn ? 8 : 5} ry={isOn ? 5.5 : 2} fill="#FF8FBC" />
    {isOn && (
      <g fill="none" stroke="#FFE08A" strokeWidth="4.5" strokeLinecap="round" className="ci-waves">
        <path d="M10 28Q2 48 10 70M90 28Q98 48 90 70" />
      </g>
    )}
  </g>
);

/** Brown, black, black, gold: these rings really mean ten ohms. */
const Resistor = ({ rot }: { rot: Side }) => (
  <Along rot={rot}>
    <rect x="14" y="30" width="72" height="42" rx="21" fill="#B87A3E" />
    <rect x="14" y="29" width="72" height="40" rx="20" fill="url(#ci-wood)" />
    {[['#7A4A28', 31], ['#232A52', 43], ['#232A52', 55]].map(([fill, x]) => (
      <rect key={x} x={x} y="29" width="7" height="40" fill={String(fill)} />
    ))}
    <rect x="70" y="30.5" width="6" height="37" fill="#D9A21B" />
    <rect x="24" y="33.5" width="50" height="4.5" rx="2.2" fill="#fff" opacity="0.55" />
  </Along>
);

/** The arrow shows the only way through. It is also the sign for it in every plan. */
const Led = ({ rot, power }: { rot: Side; power: number }) => (
  <g>
    <circle cx="50" cy="52" r="33" fill="#3B4680" />
    <circle cx="50" cy="50" r="33" fill="url(#ci-metal)" />
    <circle cx="50" cy="50" r="27" fill="url(#ci-cherry-off)" />
    <circle cx="50" cy="50" r="27" fill="url(#ci-cherry-on)" opacity={power === 0 ? 0 : Math.min(1, 0.5 + power / 2)} />
    <g transform={`rotate(${rot * 90} 50 50)`} fill="#fff">
      <path d="M38 38.500Q38 35 41 36.800L59 47.500Q62 50 59 52.500L41 63.200Q38 65 38 61.500Z" />
      <rect x="61" y="35" width="6" height="30" rx="3" />
    </g>
    <Shine x={36} y={33} rx={6} ry={3.4} />
  </g>
);

/** One long wire, bent. */
const CLIP = 'M6 50H30M6 50Q6 30 24 30H76Q94 30 94 50Q94 68 76 68H32Q20 68 20 57Q20 45 32 45H70';
const THINGS: Partial<Record<Kind, ReactNode>> = {
  spoon: (
    <g>
      <rect x="1" y="44" width="62" height="12" rx="6" fill="url(#ci-metal)" />
      <ellipse cx="77" cy="50" rx="22" ry="17" fill="#7E8CC2" />
      <ellipse cx="77" cy="49" rx="22" ry="16" fill="url(#ci-metal)" />
      <ellipse cx="78" cy="50.5" rx="16" ry="10.5" fill="#93A2D3" />
      <ellipse cx="78" cy="53" rx="13" ry="7" fill="#C9D4F1" />
      <Shine x={67} y={42} rx={5} ry={2.4} />
    </g>
  ),
  key: (
    <g>
      <path d="M78 54H86V68Q82 71 78 68ZM89 54H97V64Q93 67 89 64Z" fill="#D97A12" />
      <rect x="34" y="44" width="65" height="12" rx="5" fill="url(#ci-gold)" />
      <path fillRule="evenodd" d="M23 27A22 23 0 1 1 22.9 27ZM20 42A8.5 8.5 0 1 0 20.1 42Z" fill="url(#ci-gold)" />
      <path d="M10 41Q14 33 23 32.5" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" opacity="0.8" />
    </g>
  ),
  nail: (
    <g>
      <path d="M9 43H84L99 50L84 57H9Z" fill="url(#ci-metal)" />
      <rect x="1" y="30" width="11" height="40" rx="5" fill="url(#ci-metal)" />
      <path d="M22 43v14M28 43v14M34 43v14" stroke="#7E8CC2" strokeWidth="2" opacity="0.7" />
    </g>
  ),
  clip: (
    <g fill="none" strokeLinecap="round">
      <path d={CLIP} stroke="#56639A" strokeWidth="8" transform="translate(0.8 1.6)" />
      <path d={CLIP} stroke="#A9B7E2" strokeWidth="7.5" />
      <path d={CLIP} stroke="#FFFFFF" strokeWidth="2.6" transform="translate(-0.8 -1.2)" />
      <path d="M0 50H8M92 50H100" stroke="#A9B7E2" strokeWidth="7.5" strokeLinecap="butt" />
    </g>
  ),
  stick: (
    <g>
      <path d="M46 45Q50 24 66 20Q70 36 52 48Z" fill="url(#ci-green)" />
      <path d="M3 45Q30 38 52 44T97 43Q100 50 97 57Q72 62 50 57T3 57Q0 51 3 45Z" fill="url(#ci-wood)" />
      <path d="M12 52Q32 47 48 51M62 52Q76 54 88 50" fill="none" stroke="#B87A3E" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  ),
  feather: (
    <g>
      <path d="M18 50Q30 22 66 24Q90 28 99 50Q88 70 64 76Q30 78 18 50Z" fill="url(#ci-pink)" />
      <path d="M44 27L52 44M62 24L68 44M44 74L52 56M64 76L68 56" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      <path d="M1 50H92" stroke="#A93A7C" strokeWidth="4.5" strokeLinecap="round" />
    </g>
  ),
  straw: (
    <g>
      <rect x="1" y="38" width="98" height="24" rx="8" fill="url(#ci-snow)" />
      {[10, 34, 58, 82].map((x) => (
        <path key={x} d={`M${x} 38h10l-7 24h-10Z`} fill="url(#ci-coral)" />
      ))}
      <rect x="8" y="42" width="84" height="4" rx="2" fill="#fff" opacity="0.6" />
    </g>
  ),
  eraser: (
    <g>
      <rect x="2" y="28" width="96" height="46" rx="13" fill="#A93A7C" />
      <rect x="2" y="26" width="96" height="44" rx="13" fill="url(#ci-pink)" />
      <rect x="34" y="25" width="64" height="47" rx="11" fill="#2563EB" />
      <rect x="34" y="25" width="64" height="24" rx="11" fill="#5C8CF8" />
      <Shine x={16} y={35} rx={7} ry={3.5} turn={-10} />
    </g>
  ),
};

export interface Life {
  power?: number;
  isClosed?: boolean;
  isHot?: boolean;
  /** The part of a motor that turns, when it is animated. */
  spin?: ReactNode;
}

/** What sits on the stud. Wires are only cables. */
export function Body({ kind, rot, power = 0, isClosed = false, isHot = false, spin }: Pick<Part, 'kind' | 'rot'> & Life) {
  switch (kind) {
    case 'lamp':
      return <Lamp power={power} />;
    case 'battery':
      return <Battery rot={rot} isHot={isHot} />;
    case 'switch':
      return <Switch rot={rot} isClosed={isClosed} />;
    case 'push':
      return <Push isClosed={isClosed} />;
    case 'motor':
      return <Motor spin={spin ?? <Blades />} />;
    case 'buzzer':
      return <Buzzer isOn={power > 0} />;
    case 'resistor':
      return <Resistor rot={rot} />;
    case 'led':
      return <Led rot={rot} power={power} />;
    default:
      return THINGS[kind] ? <Along rot={rot}>{THINGS[kind]}</Along> : null;
  }
}
/** A thing from the house touches the ends of the cables itself. */
export const hasCables = (kind: Kind) => THINGS[kind] === undefined;

/** Tells two of a kind apart: a Zero, a One, or both. */
export const Mark = ({ mark, x = 83, y = 17 }: { mark: number; x?: number; y?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="15" cy="1.5" fill="#8593C4" />
    <circle r="15" fill="#fff" />
    {mark !== 1 && <circle cx={mark === 2 ? -4 : 0} r={mark === 2 ? 5 : 7} fill="none" stroke="#2563EB" strokeWidth="4.5" />}
    {mark !== 0 && <rect x={mark === 2 ? 4.5 : -3} y="-9.5" width="6" height="19" rx="3" fill="#E66A1F" />}
  </g>
);
