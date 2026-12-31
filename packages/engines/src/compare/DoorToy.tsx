import type { Door } from './crowds.ts';

const PAINTS = {
  even: { light: '#8FEDE0', base: '#17BBA9', deep: '#0B7C79', shade: '#0B6470', leaf: '#FFE08A', leafDeep: '#F0A02A' },
  odd: { light: '#FFD3A6', base: '#FF9640', deep: '#DE6420', shade: '#A9431A', leaf: '#CDB8FF', leafDeep: '#8B5CF6' },
} as const;

/** Two and two, or two and two and one alone. */
const DOTS: Record<Door, [number, number][]> = {
  even: [[-20, -9], [-20, 9], [0, -9], [0, 9], [20, -9], [20, 9]],
  odd: [[-20, -9], [-20, 9], [0, -9], [0, 9], [21, 0]],
};

/** A gate with two leaves. Its sign shows who goes in here, and the word below is written by the stage. */
export function DoorToy({ door }: { door: Door }) {
  const { light, base, deep, shade, leaf, leafDeep } = PAINTS[door];
  const id = `cmp-door-${door}`;
  return (
    <svg viewBox="0 0 200 250" className="cmp-door-toy" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} /><stop offset=".42" stopColor={base} /><stop offset="1" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={leaf} /><stop offset="1" stopColor={leafDeep} />
        </linearGradient>
        <radialGradient id={`${id}-light`} cx=".5" cy=".75" r=".8">
          <stop offset="0" stopColor="#FFF6CF" /><stop offset=".55" stopColor="#FFC85C" /><stop offset="1" stopColor="#B4531F" />
        </radialGradient>
      </defs>
      <path d="M8 244V98a92 92 0 0 1 184 0V244a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6Z" fill={shade} />
      <path d="M8 238V94a92 92 0 0 1 184 0V238a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6Z" fill={`url(#${id})`} />
      <path d="M22 84c4-30 22-52 48-61" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".6" />
      {/* The way in, with a warm light behind it. */}
      <path d="M40 244V146a24 24 0 0 1 24-24H136a24 24 0 0 1 24 24V244Z" fill={shade} />
      <path d="M46 244V148a20 20 0 0 1 20-20H134a20 20 0 0 1 20 20V244Z" fill={`url(#${id}-light)`} />
      <g className="cmp-leaf" data-leaf="left">
        <path d="M46 244V148a20 20 0 0 1 20-20H99V244Z" fill={`url(#${id}-leaf)`} />
        <rect x="58" y="146" width="28" height="34" rx="9" fill="#fff" opacity=".38" />
        <rect x="58" y="190" width="28" height="40" rx="9" fill={leafDeep} opacity=".35" />
        <circle cx="90" cy="192" r="5.5" fill={shade} /><circle cx="88.500" cy="190.200" r="1.800" fill="#fff" />
      </g>
      <g className="cmp-leaf" data-leaf="right">
        <path d="M154 244V148a20 20 0 0 0-20-20H101V244Z" fill={`url(#${id}-leaf)`} />
        <rect x="114" y="146" width="28" height="34" rx="9" fill="#fff" opacity=".38" />
        <rect x="114" y="190" width="28" height="40" rx="9" fill={leafDeep} opacity=".35" />
        <circle cx="110" cy="192" r="5.5" fill={shade} /><circle cx="108.500" cy="190.200" r="1.800" fill="#fff" />
      </g>
      <g transform="translate(100 47)" className="cmp-emblem">
        <rect x="-38" y="-22" width="76" height="46" rx="22" fill={shade} opacity=".5" />
        <rect x="-38" y="-24" width="76" height="46" rx="22" fill="#fff" />
        {DOTS[door].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y - 1})`} className={door === 'odd' && i === 4 ? 'cmp-lonely' : undefined}>
            <circle r="7.400" fill={door === 'odd' && i === 4 ? '#E0455A' : deep} />
            <circle cx="-2.300" cy="-2.600" r="1.900" fill="#fff" opacity=".85" />
          </g>
        ))}
      </g>
      <rect x="28" y="80" width="144" height="38" rx="15" fill={shade} opacity=".55" />
    </svg>
  );
}
