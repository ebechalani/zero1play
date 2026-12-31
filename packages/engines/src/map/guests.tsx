// The animals that this game brings along: head and body are circles, legs are capsules.
import type { CSSProperties, ReactNode } from 'react';
import { Cheek, Eye, Shine, Toy, type Fill } from './toys.tsx';

const smile = (x: number, y: number, w = 4) => <path d={`M${x - w / 2} ${y}q${w / 2} ${w * 0.6} ${w} 0`} stroke="#1E2A5A" strokeWidth="1.5" fill="none" strokeLinecap="round" />;

const PolarBear = (fill: Fill) => (
  <>
    <circle cx="13" cy="54" r="5" fill={fill('white')} />
    {[[21, 74], [36, 76], [58, 76], [73, 74]].map(([x, y]) => <rect key={x} x={x} y={y - 12} width="13" height="34" rx="6.5" fill={fill('white')} />)}
    <ellipse cx="47" cy="58" rx="36" ry="23" fill={fill('white')} />
    <path d="M14 66Q46 88 80 66 72 81 47 81 22 81 14 66Z" fill="#9FB0E2" opacity="0.45" />
    <Shine x={32} y={42} w={20} h={5} turn={-16} />
    <circle cx="62" cy="21" r="5.6" fill={fill('white')} /><circle cx="86" cy="22" r="5.6" fill={fill('white')} />
    <circle cx="62.5" cy="22" r="2.8" fill="#FFC9DF" /><circle cx="85.5" cy="23" r="2.8" fill="#FFC9DF" />
    <circle cx="74" cy="36" r="17.5" fill={fill('white')} />
    <ellipse cx="75" cy="42" rx="8.5" ry="6.5" fill="#fff" /><ellipse cx="75" cy="39.5" rx="3.3" ry="2.4" fill="#1E2A5A" />
    {smile(75, 43.5)}
    <Eye x={66.5} y={34} /><Eye x={83} y={34} />
    <Cheek x={62.5} y={41} /><Cheek x={86.5} y={41} />
    <Shine x={65} y={25} w={7} h={3} />
  </>
);

const Panda = (fill: Fill) => (
  <>
    <ellipse cx="50" cy="71" rx="28" ry="25" fill={fill('white')} />
    <path d="M24 78Q50 100 76 78 70 96 50 96 30 96 24 78Z" fill="#9FB0E2" opacity="0.45" />
    <path d="M23 66Q24 51 38 49H62Q76 51 77 66 64 57 50 57 36 57 23 66Z" fill={fill('ink')} />
    <ellipse cx="27" cy="90" rx="13" ry="8" fill={fill('ink')} /><ellipse cx="73" cy="90" rx="13" ry="8" fill={fill('ink')} />
    <ellipse cx="25" cy="70" rx="7.5" ry="14" fill={fill('ink')} transform="rotate(20 25 70)" />
    <ellipse cx="75" cy="70" rx="7.5" ry="14" fill={fill('ink')} transform="rotate(-20 75 70)" />
    <circle cx="27" cy="13" r="9.5" fill={fill('ink')} /><circle cx="73" cy="13" r="9.5" fill={fill('ink')} />
    <ellipse cx="50" cy="33" rx="30" ry="26" fill={fill('white')} />
    <ellipse cx="37" cy="35" rx="7.5" ry="9" fill={fill('ink')} transform="rotate(28 37 35)" /><ellipse cx="63" cy="35" rx="7.5" ry="9" fill={fill('ink')} transform="rotate(-28 63 35)" />
    <circle cx="38.5" cy="34" r="3" fill="#fff" /><circle cx="61.5" cy="34" r="3" fill="#fff" /><circle cx="39" cy="34.5" r="1.9" fill="#1E2A5A" /><circle cx="61" cy="34.5" r="1.9" fill="#1E2A5A" />
    <ellipse cx="50" cy="42.5" rx="3.6" ry="2.5" fill="#1E2A5A" />{smile(50, 46.5, 5)}
    <Cheek x={29} y={47} r={3} /><Cheek x={71} y={47} r={3} />
    <Shine x={36} y={15} w={14} h={5} turn={-24} />
    <path d="M78 58 88 84" stroke="#2E9E5B" strokeWidth="4" strokeLinecap="round" /><path d="M80 62q9-8 14-4-4 7-14 4ZM84 74q-9-3-13 2 6 5 13-2Z" fill={fill('leaf')} />
  </>
);

const Toucan = (fill: Fill) => (
  <>
    <path d="M10 88H92" stroke="#8E5A34" strokeWidth="7" strokeLinecap="round" /><path d="M12 86.500H88" stroke="#D9A066" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M26 66 17 95Q23 99 30 94L42 72Z" fill={fill('ink')} />
    <ellipse cx="40" cy="55" rx="22" ry="30" fill={fill('ink')} />
    <path d="M22 50Q22 76 38 82 30 60 34 40Z" fill={fill('slate')} />
    <circle cx="46" cy="29" r="18" fill={fill('ink')} />
    <path d="M36 40Q38 24 52 20 62 26 60 42 56 55 46 54 37 50 36 40Z" fill={fill('white')} />
    <circle cx="51" cy="27" r="6.5" fill={fill('orange')} /><Eye x={51.5} y={27} r={3.3} />
    <path d="M59 22Q88 16 95 38 96 46 90 47 84 36 60 38Q56 30 59 22Z" fill={fill('gold')} />
    <path d="M60 38Q84 36 90 47 78 45 61 42Q59 40 60 38Z" fill={fill('coral')} /><path d="M88 27Q94 33 95 39 96 46 90 47 91 37 88 27Z" fill="#1E2A5A" />
    <path d="M64 25.500Q76 22 85 27" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.8" />
    <Cheek x={44} y={40} r={3} /><Shine x={37} y={18} w={9} h={4} opacity={0.45} />
    <path d="M36 84v5M44 84v5" stroke="#FF9640" strokeWidth="5" strokeLinecap="round" />
  </>
);

const Kangaroo = (fill: Fill) => (
  <>
    <path d="M33 78Q18 96 5 90" stroke="#B06E38" strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M32 75Q18 91 7 88" stroke="#E3A468" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
    <path d="M57 28 52 3Q59 1 63 10L65 26ZM69 27 71 3Q79 4 78 14L74 28Z" fill={fill('fur')} /><path d="M58 24 55.5 8Q59 8 61 14L62 24ZM71 24 73 9Q76 11 75 17L73 25Z" fill="#FFC9DF" />
    <path d="M56 38Q40 44 32 62 26 82 42 89 62 93 66 74L70 46Z" fill={fill('fur')} />
    <path d="M58 52Q48 62 49 78 54 86 62 80L67 56Z" fill={fill('cream')} />
    <ellipse cx="40" cy="78" rx="14" ry="13" fill={fill('fur')} /><rect x="34" y="88" width="34" height="9" rx="4.5" fill={fill('fur')} />
    <path d="M50 70Q58 78 66 69 66 82 57 82 50 81 50 70Z" fill={fill('fur')} />
    <circle cx="58.5" cy="66" r="5.5" fill={fill('fur')} /><circle cx="54.5" cy="60" r="2.3" fill={fill('fur')} /><circle cx="62.5" cy="60" r="2.3" fill={fill('fur')} /><circle cx="57" cy="65.5" r="1" fill="#1E2A5A" /><circle cx="60.5" cy="65.5" r="1" fill="#1E2A5A" />
    <path d="M65 50Q76 54 78 62" stroke="#CC8748" strokeWidth="6" fill="none" strokeLinecap="round" />
    <ellipse cx="68" cy="33" rx="14" ry="12" fill={fill('fur')} /><ellipse cx="78" cy="37.5" rx="9.5" ry="7" fill={fill('cream')} /><ellipse cx="84.5" cy="35" rx="3" ry="2.3" fill="#1E2A5A" />
    {smile(80, 40.5)}<Eye x={69} y={31} r={3} /><Cheek x={67} y={39} /><Shine x={61} y={26} w={7} h={3} /><Shine x={40} y={60} w={12} h={4} turn={-58} opacity={0.5} />
  </>
);

const Llama = (fill: Fill) => (
  <>
    {[24, 35, 55, 66].map((x) => <rect key={x} x={x} y="66" width="9" height="31" rx="4.5" fill={fill('cream')} />)}
    {[24, 35, 55, 66].map((x) => <path key={x} d={`M${x} 91h9v2q0 4-4.5 4t-4.5-4Z`} fill="#8E5A34" />)}
    <circle cx="19" cy="52" r="6" fill={fill('cream')} />
    <path d="M18 60Q16 44 30 44 40 38 50 44 58 40 62 44V20Q62 12 70 12 80 12 80 24V56Q82 78 64 78H34Q18 78 18 60Z" fill={fill('cream')} />
    <path d="M18 62Q20 78 34 78H64Q82 78 80 58 74 70 56 70H36Q24 70 18 62Z" fill="#B98C52" opacity="0.35" />
    <path d="M31 43Q42 38 53 44L55 66Q42 71 30 66Z" fill={fill('coral')} /><path d="M30.5 51Q42 47 53.7 51.500M30 60Q42 57 54.5 60" stroke="#FFC93C" strokeWidth="3" fill="none" /><path d="M31 66v5M36 67.500v5M42 68v5M48 68v5M54 66v5" stroke="#FFC93C" strokeWidth="2" strokeLinecap="round" />
    <path d="M64 14 62 1Q69 1 70 13ZM74 13 76 1Q82 4 79 15Z" fill={fill('cream')} />
    <ellipse cx="74" cy="21" rx="12" ry="11" fill={fill('cream')} /><circle cx="66" cy="12.5" r="4.5" fill={fill('cream')} /><circle cx="72" cy="10.5" r="5" fill={fill('cream')} /><circle cx="78" cy="13" r="4" fill={fill('cream')} />
    <ellipse cx="84" cy="25" rx="8" ry="6" fill={fill('white')} /><ellipse cx="88" cy="23" rx="2.2" ry="1.7" fill="#1E2A5A" />{smile(85.5, 27.5, 3.5)}
    <Eye x={75.5} y={20} r={2.8} /><Cheek x={73} y={27} /><Shine x={66} y={34} w={14} h={4} turn={-86} opacity={0.8} />
  </>
);

const Bison = (fill: Fill) => (
  <>
    <path d="M10 48Q4 58 8 68" stroke="#8F5426" strokeWidth="3.6" fill="none" strokeLinecap="round" /><circle cx="8.5" cy="70" r="3.2" fill={fill('dark')} />
    {[17, 29, 54, 66].map((x) => <rect key={x} x={x} y="68" width="10" height="28" rx="5" fill={fill('dark')} />)}
    <path d="M9 56Q9 42 26 40 40 18 60 20 82 24 82 52 80 78 58 80H26Q9 78 9 56Z" fill={fill('fur')} />
    <path d="M44 27Q52 19 62 20 84 24 84 52 82 80 62 82 44 76 42 52 40 36 44 27Z" fill={fill('dark')} />
    <path d="M12 68Q30 82 58 80 40 86 26 80 15 77 12 68Z" fill="#432417" opacity="0.35" />
    <path d="M62 40Q53 34 57 25" stroke="#FFF3D6" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M86 40Q95 34 91 25" stroke="#FFF3D6" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M58 48Q56 34 74 33 92 34 90 48 91 66 84 75 74 86 64 75 57 66 58 48Z" fill={fill('dark')} />
    <circle cx="66" cy="35" r="6" fill={fill('dark')} /><circle cx="74" cy="32.5" r="7" fill={fill('dark')} /><circle cx="82" cy="35" r="6" fill={fill('dark')} />
    <ellipse cx="74" cy="65" rx="10" ry="8" fill={fill('fur')} /><ellipse cx="70.5" cy="63" rx="1.7" ry="2" fill="#1E2A5A" /><ellipse cx="77.5" cy="63" rx="1.7" ry="2" fill="#1E2A5A" />{smile(74, 68.5, 5)}
    <circle cx="66" cy="50" r="4" fill="#fff" opacity="0.9" /><circle cx="82" cy="50" r="4" fill="#fff" opacity="0.9" /><Eye x={66.3} y={50.3} r={2.9} /><Eye x={81.7} y={50.3} r={2.9} />
    <Cheek x={62} y={58} /><Cheek x={86} y={58} /><Shine x={52} y={30} w={13} h={4} turn={-34} opacity={0.45} /><Shine x={24} y={46} w={12} h={4} turn={-14} opacity={0.6} />
  </>
);

const DRAWINGS: Record<string, (fill: Fill) => ReactNode> = { 'polar-bear': PolarBear, panda: Panda, toucan: Toucan, kangaroo: Kangaroo, llama: Llama, bison: Bison };
export const Guest = ({ id, className, style }: { id: string; className?: string; style?: CSSProperties }) => <Toy className={className} style={style}>{DRAWINGS[id]}</Toy>;
