import { draw, Drawing } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import './items.css';

const RINGS = {
  live: draw('release-live', (art) => art.ring(256, 256, 244, 244, 84, 'blue')),
  next: draw('release-next', (art) => art.ring(256, 256, 244, 244, 84, 'snow')),
  earlier: draw('release-earlier', (art) => art.ring(256, 256, 244, 244, 84, 'metal')),
};

/** A release is a Zero with its number in it. The one that everybody has is blue, the next one is still white. */
export function ReleaseRing({ state, number }: { state: keyof typeof RINGS; number: number | null }) {
  const { n } = useLocale();
  return (
    <span className="release-ring" data-state={state} data-digits={String(number ?? '').length}>
      <Drawing svg={RINGS[state]} />
      <span>{number !== null && n(number)}</span>
    </span>
  );
}
