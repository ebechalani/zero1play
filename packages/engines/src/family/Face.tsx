import { faceSvg, type Back, type Mood, type Someone } from './faces.ts';

/** Somebody's face on a round disc. */
export const Face = ({ someone, mood, back, size, className }: { someone: Someone; mood?: Mood; back?: Back; size?: number | string; className?: string }) => (
  <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: faceSvg(someone, { mood, back }) }} />
);
