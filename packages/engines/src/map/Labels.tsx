import type { Label } from './naming.ts';

/** Names lying on the map. A `sea` has no plate: its name swims. */
export const Labels = ({ labels, font, tone, fresh }: { labels: readonly Label[]; font: number; tone?(id: string): 'sea' | 'no' | undefined; fresh?: string }) =>
  labels.map(({ id, lines, x, y, width, height }) => (
    <span key={id} className="mp-label" data-tone={tone?.(id)} data-fresh={id === fresh || undefined} aria-hidden="true" dir="auto" style={{ left: x - width / 2, top: y - height / 2, width, height, fontSize: font }}>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </span>
  ));
