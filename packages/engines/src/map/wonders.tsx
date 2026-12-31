// Twelve famous places as small vinyl models. Each stands on the lower edge of a picture of 100 x 100.
import type { CSSProperties, ReactNode } from 'react';
import { Shine, Toy, type Fill } from './toys.tsx';

const row = (count: number, draw: (i: number) => ReactNode) => Array.from({ length: count }, (_, i) => <g key={i}>{draw(i)}</g>);

const Baalbek = (fill: Fill) => (
  <>
    <rect x="6" y="88" width="88" height="10" rx="3" fill={fill('shade')} />
    <rect x="11" y="81" width="78" height="9" rx="3" fill={fill('stone')} />
    {row(6, (i) => (
      <>
        <rect x={15 + i * 12.4} y="31" width="7.6" height="50" rx="2.4" fill={fill('stone')} />
        <path d={`M${20.6 + i * 12.4} 33v47`} stroke="#A8733C" strokeWidth="1.6" opacity="0.45" />
        <path d={`M${17.2 + i * 12.4} 35v42`} stroke="#fff" strokeWidth="1.3" opacity="0.7" strokeLinecap="round" />
        <rect x={13.2 + i * 12.4} y="26" width="11.2" height="6.4" rx="2.4" fill={fill('stone')} />
        <rect x={13.8 + i * 12.4} y="77" width="10" height="5" rx="2" fill={fill('shade')} />
      </>
    ))}
    <path d="M10 27V17Q10 14 13 14H50L54 11 60 14H87Q90 14 90 17V27Z" fill={fill('stone')} />
    <path d="M10 21.5H90V27H10Z" fill="#A8733C" opacity="0.35" />
    {row(11, (i) => <circle cx={15 + i * 7} cy="18" r="1.3" fill="#A8733C" opacity="0.5" />)}
    <Shine x={22} y={16.4} w={14} h={1.8} turn={0} />
  </>
);

const Pyramids = (fill: Fill) => (
  <>
    <path d="M2 97 21 61 40 97Z" fill={fill('stone')} />
    <path d="M21 61 40 97H27Z" fill={fill('shade')} />
    <path d="M66 97 82 66 98 97Z" fill={fill('stone')} />
    <path d="M82 66 98 97H87Z" fill={fill('shade')} />
    <path d="M14 97 52 19Q53.5 16.5 55 19L93 97Z" fill={fill('stone')} />
    <path d="M53.5 17.5Q54.5 17.5 55 19L93 97H64Z" fill={fill('shade')} />
    <g stroke="#A8733C" strokeWidth="1.3" opacity="0.4" strokeLinecap="round">
      <path d="M44 38H56M38 50H59M32 62H60M26 74H61M20 86H62M48 38v12M43 50v12M52 50v12M36 62v12M47 62v12M41 74v12M53 74v12M31 74v12M35 86v11M47 86v11M57 86v11" />
    </g>
    <path d="M46 33 53.5 17.5 57.5 25.5Q54 31 46 33Z" fill="#FFF7DE" />
    <Shine x={38} y={56} w={22} h={3} turn={-64} opacity={0.55} />
  </>
);

const Eiffel = (fill: Fill) => (
  <>
    <path d="M47.5 14H52.5C53.5 45 60 72 78 98H64Q60 80 50 80 40 80 36 98H22C40 72 46.5 45 47.5 14Z" fill={fill('iron')} />
    <path d="M50 14H52.5C53.5 45 60 72 78 98H71C57 74 51 46 50 14Z" fill="#74431F" opacity="0.35" />
    <g stroke="#FFE3C0" strokeWidth="1.4" strokeLinecap="round" opacity="0.75">
      <path d="M44 48 54 57M56 48 45 57M41 64 32 79M37 63 41 76M59 64 68 79M63 63 59 76M31 84 34 95M69 84 66 95M47.5 26 52 35M52 26 47.5 35" />
    </g>
    <rect x="35" y="58.5" width="30" height="5" rx="2.5" fill={fill('iron')} />
    <rect x="41.5" y="38.5" width="17" height="4.6" rx="2.3" fill={fill('iron')} />
    <rect x="45.5" y="12" width="9" height="4.4" rx="2.2" fill={fill('iron')} />
    <path d="M50 3v10" stroke="#74431F" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M37 60.4h12M43.5 40.2h6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
  </>
);

const Liberty = (fill: Fill) => (
  <>
    <path d="M24 98 28 88H72L76 98Z" fill={fill('shade')} />
    <path d="M34 89 37 66H63L66 89Z" fill={fill('stone')} />
    <rect x="34" y="63" width="32" height="5" rx="2" fill={fill('stone')} />
    <path d="M44 78h12M43 83h14" stroke="#A8733C" strokeWidth="1.5" opacity="0.5" strokeLinecap="round" />
    <path d="M39 64Q40 46 44 39Q50 34 56 39Q61 47 62 64Z" fill={fill('copper')} />
    <path d="M46 63Q46 52 49 44M53 63Q55 53 54 45M58 63Q59 56 58 50" stroke="#1F6F6A" strokeWidth="1.5" fill="none" opacity="0.5" strokeLinecap="round" />
    <path d="M55 40Q62 32 64.5 19" stroke={'#6CC9AC'} strokeWidth="6" strokeLinecap="round" fill="none" />
    <path d="M53.5 39Q60 31 62.7 20" stroke="#D8FAEA" strokeWidth="1.7" strokeLinecap="round" fill="none" opacity="0.8" />
    <rect x="35" y="45" width="10" height="14" rx="2" fill={fill('copper')} transform="rotate(-14 40 52)" />
    <circle cx="50" cy="31" r="6.6" fill={fill('copper')} />
    <path d="M42.5 27 50 23.5 57.5 27 56 30H44Z" fill={fill('copper')} />
    <path d="M43 26 37.5 22M45.8 24 42.5 17.5M50 23V15.5M54.2 24 57.5 17.5" stroke="#58B99D" strokeWidth="2" strokeLinecap="round" />
    <circle cx="47.8" cy="32" r="0.9" fill="#1E5B58" /><circle cx="52.2" cy="32" r="0.9" fill="#1E5B58" />
    <path d="M61 19H69L67.5 14H62.5Z" fill={fill('gold')} />
    <path d="M65 3Q70 9 67.5 14H62.5Q60 9 65 3Z" fill={fill('orange')} />
    <path d="M65 8Q67 11 65.8 14H64.2Q63 11 65 8Z" fill="#FFF0A8" />
  </>
);

const Opera = (fill: Fill) => {
  const sail = (x: number, y: number, size: number, key: number) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M0 0C2-20 14-32 30-36 27-22 27-10 31 0Z" fill={fill('marble')} />
      <path d="M30-36C27-22 27-10 31 0H20C19-13 22-26 30-36Z" fill="#8E9BCB" opacity="0.45" />
      <path d="M5-6C8-18 15-26 23-31M12-3C14-14 18-22 25-29" stroke="#B9C5EC" strokeWidth="1" fill="none" opacity="0.8" />
      <path d="M3-7C6-18 12-25 19-29" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <path d="M4 98Q4 90 10 90H92Q97 90 97 98Z" fill={fill('sea')} />
      <path d="M8 91 12 78H90L94 91Q51 95 8 91Z" fill={fill('rose')} />
      <path d="M12 82.5H91" stroke="#fff" strokeWidth="1.4" opacity="0.45" />
      {[[58, 79, 0.86], [40, 79, 1.250], [22, 79, 1.050], [9, 79, 0.720]].map(([x, y, size], i) => sail(x, y, size, i))}
      <path d="M10 95.5q4-3 8 0t8 0 8 0" stroke="#fff" strokeWidth="1.6" fill="none" opacity="0.7" strokeLinecap="round" />
    </>
  );
};

const GreatWall = (fill: Fill) => (
  <>
    <path d="M2 98V72Q18 48 36 58 52 34 74 48 92 44 98 64V98Z" fill={fill('leaf')} />
    <path d="M40 98Q66 74 98 78V98Z" fill="#1B7256" opacity="0.3" />
    <path d="M6 97Q12 80 28 80 50 80 50 66 50 56 66 53" stroke="#9A6636" strokeWidth="14" fill="none" strokeLinecap="round" />
    <path d="M6 94Q12 77 28 77 50 77 50 63 50 53 66 50" stroke="#EBC98C" strokeWidth="11" fill="none" strokeLinecap="round" />
    <path d="M5 89Q12 72 27 71.5 45 71 45 61 45 49 63 45.5" stroke="#FFF3D6" strokeWidth="3.6" fill="none" strokeDasharray="4.2 3" />
    <path d="M12 96Q17 83.5 30 83 55 82 55.5 65 56 59 67 55.5" stroke="#C28F4E" strokeWidth="3" fill="none" strokeDasharray="4.2 3" />
    <rect x="62" y="28" width="27" height="33" rx="2.5" fill={fill('stone')} />
    <path d="M77 28h9.5q2.5 0 2.5 2.5V61H77Z" fill="#9A6636" opacity="0.28" />
    <path d="M59 29V20h6.5v4H72v-4h7v4h6.5v-4H92v9q0 2-2 2H61q-2 0-2-2Z" fill={fill('stone')} />
    <path d="M71 61V51a4.5 4.5 0 0 1 9 0V61Z" fill="#6B4323" />
    <rect x="67" y="36" width="5" height="6.5" rx="2.5" fill="#6B4323" /><rect x="79" y="36" width="5" height="6.5" rx="2.5" fill="#6B4323" />
    <path d="M75.5 20V6" stroke="#8E5A34" strokeWidth="1.8" strokeLinecap="round" /><path d="M76 6H89L85.5 10 89 14H76Z" fill={fill('coral')} />
    <Shine x={67} y={33} w={7} h={2} turn={0} />
  </>
);

const Colosseum = (fill: Fill) => {
  const tier = (y: number, high: number, count: number, from: number, to: number) => row(count, (i) => {
    const x = from + ((i + 0.5) * (to - from)) / count;
    const bend = 5 * (1 - ((x - 50) / 48) ** 2);
    return <path d={`M${x - 2.9} ${y + bend + high}v${-high + 3}a2.9 2.9 0 0 1 5.8 0v${high - 3}Z`} fill="#8A5229" opacity={x > 66 ? 0.95 : 0.8} />;
  });
  return (
    <>
      <path d="M8 36Q50 20 92 48L88 60Q50 42 12 54Z" fill="#8E5A34" />
      <path d="M4 38Q4 33 8 33 22 41 42 42V56Q48 58 58 58L60 52Q80 52 95 46 96 47 96 50V87Q74 98 50 98 26 98 4 87Z" fill={fill('stone')} />
      <path d="M62 53Q80 52 95 46 96 47 96 50V87Q82 94 68 96.5Z" fill="#9A6636" opacity="0.3" />
      <path d="M4 53Q24 61 50 61.5 76 61 96 53.5M4 71Q24 79 50 79.5 76 79 96 71.5" stroke="#FFF3D6" strokeWidth="2" fill="none" />
      {tier(42, 10, 5, 7, 41)}
      {tier(59, 11, 10, 7, 93)}
      {tier(77, 12, 10, 7, 93)}
      <Shine x={14} y={40} w={12} h={2} turn={17} />
    </>
  );
};

const BigBen = (fill: Fill) => (
  <>
    <rect x="30" y="91" width="40" height="7" rx="2.5" fill={fill('shade')} />
    <rect x="36" y="38" width="28" height="55" rx="2" fill={fill('stone')} />
    <path d="M55 38h9v55h-9Z" fill="#9A6636" opacity="0.3" />
    <path d="M42 62v27M47.5 62v27M53 62v27M58.5 62v27" stroke="#A8733C" strokeWidth="1.8" opacity="0.55" strokeLinecap="round" />
    <rect x="33" y="34" width="34" height="26" rx="3" fill={fill('stone')} />
    <circle cx="50" cy="47" r="10.5" fill={fill('gold')} /><circle cx="50" cy="47" r="8.6" fill="#FFFDF4" />
    <path d="M50 47V40.5M50 47 54.5 49.5" stroke="#1E2A5A" strokeWidth="1.9" strokeLinecap="round" />
    {row(12, (i) => <circle cx={50 + 6.9 * Math.sin((i * Math.PI) / 6)} cy={47 - 6.9 * Math.cos((i * Math.PI) / 6)} r="0.6" fill="#1E2A5A" />)}
    <path d="M32 35 38 24H62L68 35Z" fill={fill('slate')} />
    <rect x="40" y="17" width="20" height="8" rx="1.5" fill={fill('stone')} />
    <path d="M44 25v-5M48 25v-5M52 25v-5M56 25v-5" stroke="#8A5229" strokeWidth="1.8" />
    <path d="M39 18 50 1 61 18Z" fill={fill('slate')} />
    <path d="M42 17 49 6" stroke="#fff" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" />
    <path d="M36 32 40 25.5" stroke="#fff" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" />
  </>
);

const Taj = (fill: Fill) => {
  const minaret = (x: number) => (
    <g key={x}>
      <path d={`M${x - 2.7} 88 ${x - 2} 34H${x + 2}L${x + 2.7} 88Z`} fill={fill('marble')} />
      <path d={`M${x - 3.4} 60h6.8M${x - 3} 45h6`} stroke="#A9B7E2" strokeWidth="1.8" strokeLinecap="round" />
      <path d={`M${x - 2.8} 34a2.8 3.4 0 0 1 5.6 0Z`} fill={fill('marble')} />
      <path d={`M${x} 31v-4`} stroke="#E8A92A" strokeWidth="1.3" strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <rect x="3" y="87" width="94" height="11" rx="3" fill={fill('marble')} />
      <path d="M3 93h94v2q0 3-3 3H6q-3 0-3-3Z" fill="#8E9BCB" opacity="0.35" />
      {[9, 91].map(minaret)}
      <path d="M22 88V58l5-4H73l5 4V88Z" fill={fill('marble')} />
      <path d="M62 54h11l5 4V88H62Z" fill="#8E9BCB" opacity="0.28" />
      <path d="M50 14Q52 21 58 25 69 33 65 45 64 48 62 50H38Q36 48 35 45 31 33 42 25 48 21 50 14Z" fill={fill('marble')} />
      <path d="M55 23Q69 33 65 45 64 48 62 50H54Q64 38 55 23Z" fill="#8E9BCB" opacity="0.35" />
      <rect x="37" y="48.5" width="26" height="6" rx="1.5" fill={fill('marble')} />
      {[28, 72].map((x) => <path key={x} d={`M${x} 42q1 2.6 3.6 4.2 2.4 2.5 1 5.8H${x - 4.6}q-1.4-3.3 1-5.8Q${x - 1} 44.6 ${x} 42Z`} fill={fill('marble')} />)}
      <path d="M50 15V7" stroke="#E8A92A" strokeWidth="2" strokeLinecap="round" /><circle cx="50" cy="10.5" r="1.9" fill="#FFC93C" />
      <rect x="39" y="55" width="22" height="33" rx="2" fill={fill('white')} />
      <path d="M43 88V70Q43 63 50 59 57 63 57 70V88Z" fill="#7F8DC2" /><path d="M46 88V73Q46 68 50 65 54 68 54 73V88Z" fill="#4C5996" />
      {[[27, 63], [27, 77], [34.5, 63], [34.5, 77], [65.5, 63], [65.5, 77], [73, 63], [73, 77]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 2.3} ${y + 7.5}v-5q0-2.5 2.3-4 2.3 1.5 2.3 4v5Z`} fill="#8E9BCB" />)}
      <Shine x={42.5} y={32} w={12} h={4} turn={-58} opacity={0.95} />
    </>
  );
};

const Petra = (fill: Fill) => (
  <>
    <path d="M4 98Q2 60 8 34 12 8 30 7 44 1 62 6 84 6 91 30 98 60 96 98Z" fill={fill('rose')} />
    <path d="M66 6Q85 8 91 30 98 60 96 98H80Q86 50 66 6Z" fill="#8E3B40" opacity="0.32" />
    <path d="M10 40Q16 34 14 22M9 62q5-5 4-13M88 48q4 6 3 15" stroke="#FFD9C9" strokeWidth="1.8" fill="none" opacity="0.6" strokeLinecap="round" />
    <path d="M19 96V58H81V96Z" fill="#A24A47" />
    <path d="M22 58V30H78V58Z" fill="#B65C54" />
    <path d="M17 60 50 47 83 60V63H17Z" fill={fill('rose')} /><path d="M20 60.5 50 49.3 80 60.5" stroke="#FFE0D3" strokeWidth="1.5" fill="none" />
    {[21, 32.5, 62, 73.5].map((x) => <g key={x}><rect x={x} y="63" width="6" height="32" rx="2" fill={fill('rose')} /><path d={`M${x + 1.7} 66v26`} stroke="#FFE6DA" strokeWidth="1.3" strokeLinecap="round" /></g>)}
    {[24, 34, 61, 71].map((x) => <rect key={x} x={x} y="31" width="5" height="19" rx="1.6" fill={fill('rose')} />)}
    <path d="M21 31 24 24H40V31ZM60 31V24H76L79 31Z" fill={fill('rose')} />
    <rect x="43" y="28" width="14" height="20" rx="2" fill={fill('rose')} /><path d="M41 29Q50 13 59 29Z" fill={fill('rose')} /><circle cx="50" cy="17.5" r="2.8" fill={fill('rose')} />
    <path d="M47.5 47V37a2.5 2.5 0 0 1 5 0V47Z" fill="#7C2F38" />
    <path d="M42 96V74H58V96Z" fill="#5E2230" /><path d="M42 74h16" stroke="#FFD9C9" strokeWidth="2" />
    <rect x="13" y="94" width="74" height="5" rx="2" fill={fill('rose')} />
  </>
);

const MachuPicchu = (fill: Fill) => (
  <>
    <path d="M46 70Q56 40 66 14 70 5 75 14 86 42 98 72V80H40Z" fill={fill('leaf')} /><path d="M72 9Q75 8 77 18 88 46 98 72V80H78Q84 46 72 9Z" fill="#1B7256" opacity="0.4" />
    <path d="M36 74Q42 54 49 48 56 52 62 74Z" fill="#4DB065" />
    <path d="M2 98V74Q30 58 60 66 84 66 98 76V98Z" fill={fill('leaf')} />
    {[[70, 0], [79, 1], [88, 2]].map(([y, i]) => (
      <g key={y}>
        <path d={`M${6 - i * 2} ${y + 3}Q32 ${y - 9} 62 ${y - 2} 82 ${y} ${95 + i} ${y + 5}v5Q82 ${y + 5} 62 ${y + 3} 32 ${y - 4} ${6 - i * 2} ${y + 8}Z`} fill={fill('stone')} />
        <path d={`M${10 + i * 4} ${y + 4}q4-2.6 8-3.4M34 ${y - 0.5}q8-1.2 16-0.5M66 ${y + 3}q8 1 14 2`} stroke="#A8733C" strokeWidth="1.3" fill="none" opacity="0.55" strokeLinecap="round" />
      </g>
    ))}
    {[[13, 52, 1.050], [33, 44, 1.2], [58, 53, 0.950]].map(([x, y, size]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
        <path d="M0 18V7L8.5 0 17 7V18Z" fill={fill('stone')} /><path d="M10 1.3 17 7V18H11Z" fill="#9A6636" opacity="0.35" />
        <path d="M5.5 18V11.5h5V18Z" fill="#6B4323" /><path d="M-1.5 8 8.5-0.8 18.5 8" stroke="#C28F4E" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ))}
    <ellipse cx="82" cy="33" rx="12" ry="3.4" fill="#fff" opacity="0.85" /><ellipse cx="74" cy="36" rx="8" ry="2.6" fill="#fff" opacity="0.85" />
  </>
);

const Burj = (fill: Fill) => (
  <>
    <path d="M18 98Q18 91 26 91H74Q82 91 82 98Z" fill={fill('shade')} />
    <path d="M49 2q1-1.5 2 0l.8 20h-3.6Z" fill={fill('slate')} />
    {[[27, 11, 66], [62, 11, 60], [34, 11, 48], [56, 10, 42], [40, 10, 30], [51, 9, 26], [45, 10, 18]].map(([x, wide, y], i) => (
      <g key={i}>
        <path d={`M${x} 93V${y + 4}Q${x} ${y} ${x + wide / 2} ${y} ${x + wide} ${y} ${x + wide} ${y + 4}V93Z`} fill={fill('glass')} />
        <path d={`M${x + 2.5} ${y + 5}V91`} stroke="#fff" strokeWidth="1.5" opacity="0.85" strokeLinecap="round" />
        {row(Math.floor((90 - y) / 9), (j) => <path d={`M${x + 1} ${y + 9 + j * 9}h${wide - 2}`} stroke="#35619F" strokeWidth="0.9" opacity="0.4" />)}
      </g>
    ))}
  </>
);

const MODELS: Record<string, (fill: Fill) => ReactNode> = {
  baalbek: Baalbek, pyramids: Pyramids, eiffel: Eiffel, liberty: Liberty, opera: Opera, 'great-wall': GreatWall, colosseum: Colosseum, 'big-ben': BigBen, 'taj-mahal': Taj, petra: Petra, 'machu-picchu': MachuPicchu, 'burj-khalifa': Burj,
};
export const Wonder = ({ id, className, style }: { id: string; className?: string; style?: CSSProperties }) => <Toy className={className} style={style}>{MODELS[id]}</Toy>;
