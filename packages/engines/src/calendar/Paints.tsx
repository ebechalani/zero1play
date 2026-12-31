/** Vinyl colours: light, base and deep. They are drawn once for all pictures of a stage or a page. */
const VINYL = {
  red: ['#FFB0A4', '#F4525C', '#B52A55'],
  orange: ['#FFD7A8', '#FF9640', '#D95B16'],
  yellow: ['#FFF0AE', '#FFC83A', '#EE8A14'],
  leaf: ['#D3F29B', '#5CC45A', '#23865A'],
  pine: ['#8FE0A0', '#2FA36B', '#125650'],
  sky: ['#E3F6FF', '#7CC8FF', '#2F7DCB'],
  blue: ['#A9C6FF', '#2F6AF0', '#1B3E9E'],
  purple: ['#D9C8FF', '#8B5CF6', '#5224B4'],
  pink: ['#FFE0EE', '#FF8FBC', '#C9447F'],
  snow: ['#FFFFFF', '#F4F7FF', '#B9C7EC'],
  wood: ['#FFE2B8', '#D9975A', '#8E5A34'],
  slate: ['#F4F7FF', '#A9B9E2', '#5E6DA6'],
  cream: ['#FFFFFF', '#FFF1D6', '#EDC48C'],
} as const;
export type Vinyl = keyof typeof VINYL;
export const paint = (color: Vinyl) => `url(#cal-${color})`;

export const Paints = () => (
  <svg width="0" height="0" className="cal-paints" aria-hidden>
    <defs>
      {Object.entries(VINYL).map(([id, [light, base, deep]]) => (
        <radialGradient key={id} id={`cal-${id}`} cx=".34" cy=".26" r=".86">
          <stop offset="0" stopColor={light} />
          <stop offset=".45" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
      ))}
    </defs>
  </svg>
);
