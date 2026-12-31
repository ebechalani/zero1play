// The colours of the parts. Every drawing asks for them by name.
const gradient = (id: string, stops: readonly [number, string][], line = { x1: 0, y1: 0, x2: 0, y2: 1 }) => (
  <linearGradient key={id} id={`ci-${id}`} {...line}>
    {stops.map(([offset, color]) => (
      <stop key={offset} offset={offset} stopColor={color} />
    ))}
  </linearGradient>
);
const ball = (id: string, stops: readonly [number, string][]) => (
  <radialGradient key={id} id={`ci-${id}`} cx="0.36" cy="0.3" r="0.78">
    {stops.map(([offset, color]) => (
      <stop key={offset} offset={offset} stopColor={color} />
    ))}
  </radialGradient>
);
const tube = (id: string, [light, base, deep]: readonly [string, string, string]) => gradient(id, [[0, light], [0.35, base], [0.7, base], [1, deep]]);

/** Colours that all drawings share. It stands once on every page that shows parts. */
export const Paints = () => (
  <svg width="0" height="0" className="ci-paints" aria-hidden="true">
    <defs>
      {tube('green', ['#B7E77B', '#5CC45A', '#2E9E5B'])}
      {tube('coral', ['#FFB3A9', '#FF6B6B', '#C93A5C'])}
      {tube('metal', ['#FFFFFF', '#B7C4E6', '#6C7BB4'])}
      {tube('gold', ['#FFE08A', '#FBBF24', '#D97A12'])}
      {tube('snow', ['#FFFFFF', '#E9EFFD', '#B4C1E8'])}
      {tube('wood', ['#FFE9C2', '#F2C078', '#B87A3E'])}
      {tube('pink', ['#FFC9DF', '#FF8FBC', '#D14C8A'])}
      {ball('glass', [[0, '#F4F7FF'], [0.5, '#B9C6EC'], [1, '#7F8EC6']])}
      {ball('light', [[0, '#FFFFFF'], [0.45, '#FFEFA8'], [1, '#FFC02E']])}
      {ball('socket', [[0, '#8593C4'], [0.6, '#56639A'], [1, '#3B4680']])}
      {ball('red', [[0, '#FFB3A9'], [0.45, '#FF6B6B'], [1, '#C4365A']])}
      {ball('violet', [[0, '#CDB8FF'], [0.5, '#8B5CF6'], [1, '#5A2FC0']])}
      {ball('teal', [[0, '#A9F3E8'], [0.5, '#22C3B1'], [1, '#0B7F78']])}
      {ball('sun', [[0, '#FFF0B8'], [0.5, '#FBBF24'], [1, '#E07C12']])}
      {ball('cherry-off', [[0, '#E9C3D3'], [0.5, '#B86A8E'], [1, '#7D3A66']])}
      {ball('cherry-on', [[0, '#FFFFFF'], [0.4, '#FF9FB4'], [1, '#FF3D68']])}
    </defs>
  </svg>
);
