import { Drawing } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import type { Side } from '../kit/match/rules.ts';
import { kindOf, sideOf } from './board.ts';
import { PIECES } from './drawings.ts';
import { S, TITLES } from './strings.ts';

const ORDER = 'QRBNP';

/** What a side has taken, the big ones first. */
export function Taken({ by, taken }: { by: Side; taken: string }) {
  const { t, listOf } = useLocale();
  const pieces = [...taken].filter((letter) => sideOf(letter) !== by).sort((a, b) => ORDER.indexOf(a.toUpperCase()) - ORDER.indexOf(b.toUpperCase()));
  return (
    <span className="ch-taken" data-many={pieces.length > 7 || undefined} role="img" aria-label={pieces.length > 0 ? t(S.taken, { pieces: listOf(pieces.map((letter) => t(TITLES[kindOf(letter)]))) }) : undefined}>
      {pieces.map((letter, i) => (
        <Drawing key={`${letter}${i}`} svg={PIECES[letter]!} data-new-kind={i > 0 && pieces[i - 1] !== letter ? '' : undefined} />
      ))}
    </span>
  );
}
