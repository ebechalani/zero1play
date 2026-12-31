// What stands on the buttons, solid and round, to be known without reading.
export type ControlSign = 'flame' | 'left' | 'right' | 'up' | 'down' | 'air' | 'water' | 'faster' | 'slower' | 'rudder';

const ARROW = 'M-5 -8.6 Q-5 -12.6 -1.4 -10.6 L9.6 -2.8 Q13.4 0 9.6 2.8 L-1.4 10.6 Q-5 12.6 -5 8.6 Z';
const TURN = { right: 0, down: 90, left: 180, up: 270 };

const Turned = ({ to, x = 0, y = 0, size = 1 }: { to: keyof typeof TURN; x?: number; y?: number; size?: number }) => (
  <path d={ARROW} fill="currentColor" transform={`translate(${x} ${y}) rotate(${TURN[to]}) scale(${size}) translate(-2.4 0)`} />
);
/** Three blades like the leaves of a clover. */
const Propeller = () => (
  <g>
    {[0, 120, 240].map((turn) => (
      <ellipse key={turn} cx="0" cy="-6" rx="3.6" ry="5.6" fill="currentColor" transform={`rotate(${turn})`} />
    ))}
    <circle r="2.6" fill="currentColor" stroke="#fff" strokeWidth="1.4" />
  </g>
);

export function ControlIcon({ sign }: { sign: ControlSign }) {
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden="true">
      {sign === 'flame' && (
        <>
          <path d="M1 -17 C3 -9.6 12.4 -5.6 12.4 4 C12.4 11.6 6.6 16.4 0 16.4 C-6.6 16.4 -12.4 11.8 -12.4 4.4 C-12.4 -0.4 -9.6 -3.6 -7 -6.6 C-6.4 -3.6 -5 -2.2 -3.2 -1.8 C-4.6 -8 -2.6 -13.4 1 -17 Z" fill="#fff" />
          <path d="M0.6 -1.6 C1.8 2 6.4 3.6 6.4 8.4 C6.4 12 3.4 14.2 0 14.2 C-3.4 14.2 -6.4 12 -6.4 8.6 C-6.4 4.6 -1.6 3 0.6 -1.6 Z" fill="#FBBF24" />
        </>
      )}
      {(sign === 'left' || sign === 'right' || sign === 'up' || sign === 'down') && <Turned to={sign} size={1.12} />}
      {sign === 'air' && (
        <>
          <Turned to="up" y={-6} size={0.86} />
          <circle cx="-7.4" cy="9" r="4.4" fill="currentColor" />
          <circle cx="3" cy="12" r="3.4" fill="currentColor" />
          <circle cx="9.6" cy="6.6" r="2.6" fill="currentColor" />
          <circle cx="-8.8" cy="7.4" r="1.3" fill="#fff" />
        </>
      )}
      {sign === 'water' && (
        <>
          <Turned to="down" y={7} size={0.86} />
          <path d="M-7 -17 C-4.4 -13.4 -2.8 -11.2 -2.8 -8.6 A4.2 4.2 0 0 1 -11.2 -8.6 C-11.2 -11.2 -9.6 -13.4 -7 -17 Z" fill="currentColor" />
          <path d="M7 -17 C9.6 -13.4 11.2 -11.2 11.2 -8.6 A4.2 4.2 0 0 1 2.8 -8.6 C2.8 -11.2 4.4 -13.4 7 -17 Z" fill="currentColor" />
        </>
      )}
      {sign === 'faster' && (
        <>
          <g transform="translate(-7.6 0) scale(0.78)"><Propeller /></g>
          <Turned to="right" x={9} size={0.74} />
        </>
      )}
      {sign === 'slower' && (
        <>
          <g transform="translate(7.6 0) scale(0.78)"><Propeller /></g>
          <Turned to="left" x={-9} size={0.74} />
        </>
      )}
      {sign === 'rudder' && (
        <g className="pi-tilt" fill="currentColor">
          <g transform="translate(0.6 2) scale(1.2)">
          <path d="M-9 0 C-15 -8 -17 -7 -16.4 -1 V1 C-17 7 -15 8 -9 0 Z" />
          <rect x="-4" y="-12" width="9" height="9" rx="3" />
          <ellipse cx="2" cy="0" rx="13.4" ry="6.8" />
          <circle cx="8" cy="-1" r="3" fill="#fff" />
          </g>
        </g>
      )}
    </svg>
  );
}
