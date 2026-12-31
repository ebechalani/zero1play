// The colours of cakes, chocolate, windows and flowers. They exist once in every stage.
const RAMPS: [id: string, light: string, base: string, deep: string][] = [
  ['cream', '#fffaf0', '#ffedc6', '#f6cf8e'],
  ['icing0', '#ffd3e4', '#ff86b4', '#e0508f'],
  ['icing1', '#d6c4ff', '#9268f5', '#6637d4'],
  ['icing2', '#a5f0e4', '#2cc2b0', '#0f8f84'],
  ['dark', '#a8714a', '#7a4a2c', '#53301c'],
  ['white', '#fffdf6', '#fff0d2', '#eccf9b'],
  ['petal', '#ffffff', '#f3f5ff', '#cfd9f6'],
  ['petal0', '#ffc2ba', '#ff6f6f', '#d83f5a'],
  ['petal1', '#dccbff', '#9a72f7', '#6a3ad8'],
  ['petal2', '#ffdca8', '#ff9a3d', '#e36a1c'],
  ['heart', '#fff0b8', '#fdc534', '#ec8b18'],
  ['wood0', '#ffe9c2', '#f2c078', '#c98a4b'],
  ['wood1', '#ffffff', '#eaf0ff', '#b4c2ea'],
  ['wood2', '#b9e7ff', '#5fb0f2', '#2f74cf'],
];

export const Paints = () => (
  <svg className="fx-paints" aria-hidden="true">
    <defs>
      {RAMPS.map(([id, light, base, deep]) => (
        <radialGradient key={id} id={`fx-${id}`} cx="0.3" cy="0.2" r="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.48" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
      ))}
      <linearGradient id="fx-night" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#2c3480" />
        <stop offset="1" stopColor="#5b57b8" />
      </linearGradient>
      <radialGradient id="fx-lamp" cx="0.5" cy="0.42" r="0.8">
        <stop offset="0" stopColor="#fffbe0" />
        <stop offset="0.5" stopColor="#ffdc6b" />
        <stop offset="1" stopColor="#ffae35" />
      </radialGradient>
      <radialGradient id="fx-plate" cx="0.34" cy="0.24" r="0.95">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.6" stopColor="#eef3ff" />
        <stop offset="1" stopColor="#bccaf0" />
      </radialGradient>
      <linearGradient id="fx-foil" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff1bd" />
        <stop offset="0.5" stopColor="#f9c646" />
        <stop offset="1" stopColor="#dd8a1c" />
      </linearGradient>
    </defs>
  </svg>
);
