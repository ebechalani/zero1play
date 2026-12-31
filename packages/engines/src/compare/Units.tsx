import { Ball } from './Things.tsx';

/** The last digit as dots, two by two. That is all one has to look at. */
export const Units = ({ unit, text }: { unit: number; text: string }) => (
  <span className="cmp-board cmp-units" dir="auto">
    <span>{text}</span>
    {unit > 0 && (
      <span className="cmp-unit-dots" dir="ltr" aria-hidden>
        {Array.from({ length: Math.ceil(unit / 2) }, (_, i) => (
          <i key={i} data-alone={2 * i + 1 === unit || undefined}>
            <Ball paint={2 * i + 1 === unit ? 'coral' : 'blue'} />
            {2 * i + 1 < unit && <Ball paint="blue" />}
          </i>
        ))}
      </span>
    )}
  </span>
);
