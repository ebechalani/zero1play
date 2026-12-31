import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

const Patches = () => (
  <g fill="#2C3A74">
    <path d="M0 -4.6L4.4 -1.4L2.7 3.7H-2.7L-4.4 -1.4Z" stroke="#2C3A74" strokeWidth="1.2" strokeLinejoin="round" />
    {[0, 1, 2, 3, 4].map((i) => (
      <ellipse key={i} cy="-12.2" rx="4.4" ry="2.8" transform={`rotate(${i * 72 + 4})`} />
    ))}
  </g>
);

const Cone = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="3" cy="1.6" rx="9" ry="3" fill="#0B4A3A" opacity=".3" />
    <ellipse rx="7.6" ry="3" fill="#E66A1F" />
    <path d="M-1.4 -14.6Q0 -16.6 1.4 -14.6L5 -.8Q0 1.8 -5 -.8Z" fill="url(#fbc-cone)" />
    <path d="M-2.6 -9.8Q0 -8.6 2.6 -9.8L3.6 -6Q0 -4.4 -3.6 -6Z" fill="#fff" />
  </g>
);

/** The friend in front of the net. */
const Keeper = () => (
  <g transform="translate(77 45)">
    <ellipse cx="3" cy="1.4" rx="12" ry="3" fill="#0B4A3A" opacity=".3" />
    <path d="M-4.6 -2V0M4.6 -2V0" stroke="#D65A1B" strokeWidth="5" strokeLinecap="round" />
    <path d="M-8 -12L-14.5 -19M8 -12L14.5 -19" stroke="#F08C1A" strokeWidth="3.6" strokeLinecap="round" />
    <circle cx="-15" cy="-20" r="3.8" fill="#FF9640" />
    <circle cx="15" cy="-20" r="3.8" fill="#FF9640" />
    <rect x="-8.4" y="-32" width="16.8" height="31.4" rx="8.4" fill="url(#fbc-arrow)" />
    <rect x="-6" y="-28" width="12" height="13.4" rx="6" fill="#1E2A5A" />
    <ellipse cx="-2.6" cy="-22.4" rx="1.4" ry="1.9" fill="#BDFBF2" />
    <ellipse cx="2.6" cy="-22.4" rx="1.4" ry="1.9" fill="#BDFBF2" />
    <path d="M-2 -18.8Q0 -17 2 -18.8" fill="none" stroke="#BDFBF2" strokeWidth="1" strokeLinecap="round" />
  </g>
);

/** A goal with a full net, and what the game is about: a friend who guards it, a way around cones, or the glove of a second child. */
const Cover = ({ config }: CoverProps) => {
  const isForTwo = config.keeper === 'child';
  const isSlalom = !isForTwo && config.levels?.[1]?.toys > 0;
  return (
    <Scene>
      <defs>
        <linearGradient id="fbc-grass" x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#A9E573" />
          <stop offset="1" stopColor="#5DBB45" />
        </linearGradient>
        <linearGradient id="fbc-cone" x1="0" x2="1">
          <stop offset="0" stopColor="#FFC08A" />
          <stop offset=".45" stopColor="#FF9640" />
          <stop offset="1" stopColor="#D65A1B" />
        </linearGradient>
        <linearGradient id="fbc-post" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#CBD6F5" />
        </linearGradient>
        <linearGradient id="fbc-arrow" x1="0" x2="1">
          <stop offset="0" stopColor="#FFF0B3" />
          <stop offset=".45" stopColor="#FFC928" />
          <stop offset="1" stopColor="#F08C1A" />
        </linearGradient>
        <linearGradient id="fbc-glove" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB3A9" />
          <stop offset=".5" stopColor="#FF6B6B" />
          <stop offset="1" stopColor="#C93A55" />
        </linearGradient>
        <radialGradient id="fbc-ball" cx=".34" cy=".28" r=".85">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#F1F5FF" />
          <stop offset="1" stopColor="#A9B7E2" />
        </radialGradient>
        <clipPath id="fbc-round">
          <circle r="12.4" />
        </clipPath>
      </defs>
      <path d="M-40 41H160V120H-40Z" fill="url(#fbc-grass)" />
      <path d="M-40 52H160V62H-40ZM-40 73H160V120H-40Z" fill="#4CAB45" opacity=".35" />
      <path d="M14 41L4 60H116L106 41" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" opacity=".9" />
      <path d="M32 13H88L92 41H28Z" fill="#1B46B8" opacity=".32" />
      <g fill="none" stroke="#fff" strokeWidth=".9" opacity=".92">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${32 + i * 7} 13L${28 + i * 8} 41`} />
        ))}
        {[13, 19.5, 26, 33].map((y, i) => (
          <path key={y} d={`M${32 - i * 0.95} ${y}H${88 + i * 0.95}`} />
        ))}
      </g>
      <path d="M22 43V12.5Q22 9 25.5 9H94.5Q98 9 98 12.5V43" fill="none" stroke="#A9B7E2" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M21.6 42.6V12.4Q21.6 8.6 25.4 8.6H94.4Q97.6 8.6 97.6 12.4V42.6" fill="none" stroke="url(#fbc-post)" strokeWidth="3.4" strokeLinecap="round" />
      {isForTwo ? (
        <g transform="translate(61 37) rotate(-8)">
          <ellipse cx="2" cy="7" rx="15" ry="3" fill="#0B4A3A" opacity=".28" />
          {[-9, -3, 3, 8.6].map((x, i) => (
            <rect key={x} x={x - 2.6} y={[-17, -20, -19, -15][i]} width="5.2" height="18" rx="2.6" fill="url(#fbc-glove)" />
          ))}
          <rect x="-17" y="-8" width="5" height="13" rx="2.5" transform="rotate(-34 -14 -2)" fill="url(#fbc-glove)" />
          <path d="M-11.6 -4H11.2V1Q11.2 8 4.4 8H-4.8Q-11.6 8 -11.6 1Z" fill="url(#fbc-glove)" />
          <rect x="-8.4" y="5.4" width="16.6" height="5" rx="2.5" fill="#fff" />
        </g>
      ) : isSlalom ? (
        <>
          <Cone x={33} y={52} />
          <Cone x={57} y={47} />
          <Cone x={93} y={55} />
          <path d="M70 52Q80 43 75.5 34" fill="none" stroke="#FFC928" strokeWidth="3.6" strokeLinecap="round" strokeDasharray=".1 6.2" />
          <path d="M73 25.6Q74 23.4 75.6 25.2L81.4 31.6Q82.6 33.4 80.6 33.6L71.4 34Q69.4 34 70 32Z" fill="url(#fbc-arrow)" />
        </>
      ) : (
        <>
          <Keeper />
          <path d="M52.6 53L49.4 42.6L46 43.8Q44.2 44.2 44.6 42.4L46.8 31.4Q47.2 29.8 48.6 30.8L58 37.6Q59.4 38.8 57.8 39.6L54.6 41L58.2 51Z" fill="url(#fbc-arrow)" />
        </>
      )}
      <ellipse cx="65" cy="75.5" rx="13" ry="3.4" fill="#0B4A3A" opacity=".35" />
      <g transform="translate(61 65)">
        <circle r="12.4" fill="url(#fbc-ball)" />
        <g clipPath="url(#fbc-round)">
          <Patches />
        </g>
        <ellipse cx="-4.6" cy="-6.8" rx="3.2" ry="1.6" transform="rotate(-32 -4.6 -6.8)" fill="#fff" opacity=".9" />
      </g>
    </Scene>
  );
};

export const cover: EngineCover = { icon: 'football', Cover };
