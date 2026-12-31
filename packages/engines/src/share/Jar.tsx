// A jar of glass for what is left over. The things lie between its back and its front.

/** The room in the glass, as shares of the whole jar. */
export const JAR_ROOM = { x: 0.17, y: 0.3, width: 0.66, height: 0.56 };

export const JarBack = () => (
  <svg viewBox="0 0 88 100" aria-hidden>
    <defs>
      <linearGradient id="share-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F4FCFF" /><stop offset=".6" stopColor="#D3EEFB" /><stop offset="1" stopColor="#A5CFEF" />
      </linearGradient>
      <linearGradient id="share-lid" x1="0" y1="0" x2=".5" y2="1">
        <stop offset="0" stopColor="#FFB3A9" /><stop offset=".5" stopColor="#FF6B6B" /><stop offset="1" stopColor="#D93E56" />
      </linearGradient>
    </defs>
    <ellipse cx="47" cy="95.500" rx="37" ry="4.500" fill="#1E2A5A" opacity=".16" />
    <path d="M18 15H70V21Q83 27 83 42V79Q83 96 66 96H22Q5 96 5 79V42Q5 27 18 21Z" fill="#6FA6D8" />
    <path d="M18 14H70V20Q81.500 26 81.500 41V77Q81.500 94 65 94H22Q5 94 5 77V41Q5 26 18 20Z" fill="url(#share-glass)" />
    <ellipse cx="44" cy="14" rx="27" ry="6.500" fill="#8FC0E6" /><ellipse cx="44" cy="14.500" rx="22.500" ry="4.500" fill="#5E93C6" />
  </svg>
);

/** The lid leans at the side: this jar is open. */
export const JarFront = () => (
  <svg viewBox="0 0 88 100" aria-hidden>
    <path d="M17 13.500A27 6.500 0 0 0 71 13.500V19A27 6.500 0 0 1 17 19Z" fill="url(#share-lid)" />
    <path d="M22 18.500Q29 21.500 38 22" fill="none" stroke="#FFF" strokeWidth="2" strokeLinecap="round" opacity=".75" />
    <path d="M12 42Q12 33 18 29" fill="none" stroke="#FFF" strokeWidth="5" strokeLinecap="round" opacity=".9" />
    <path d="M12 54V68" stroke="#FFF" strokeWidth="5" strokeLinecap="round" opacity=".7" />
    <path d="M75 48V76Q75 86 66 87.500" fill="none" stroke="#FFF" strokeWidth="3" strokeLinecap="round" opacity=".45" />
  </svg>
);
