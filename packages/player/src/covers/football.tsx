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

/** A goal with a full net, and the ball on its way. The keeper’s glove waits when two children play. */
const Cover = ({ config }: CoverProps) => {
  const isForTwo = config.keeper === 'child';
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
      ) : (
        <>
          <Cone x={34} y={55} />
          <Cone x={88} y={57} />
        </>
      )}
      {!isForTwo && <path d="M58.4 58L59.6 48H55.6Q54 48 54.9 46.6L60.6 38.6Q61.5 37.5 62.4 38.6L67.6 46.8Q68.4 48.2 66.8 48.2H63L64.2 58Z" fill="url(#fbc-arrow)" />}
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
