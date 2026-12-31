import type { CSSProperties } from 'react';
import { Drawing, Icon } from '@zero1/art';
import { FitText, usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { CAN } from './drawings.ts';
import { widthOf } from './layout.ts';
import { Blossom, Bud, COLOURS } from './shapes.tsx';
import type { Equation, Quest } from './stones.ts';
import { Label } from './StoneButton.tsx';
import { S } from './strings.ts';

/** The rule without words. Prime numbers keep to themselves, so there is only a face. */
const ruleOf = ({ rule, number }: Quest): Equation =>
  rule === 'equal' ? ['=', number] : rule === 'not-equal' ? ['≠', number] : rule === 'multiples' ? ['×', number] : rule === 'factors' ? [number, '÷', '?'] : [];
const WIDE = 122;

interface SignProps {
  quest: Quest;
  words: string;
  /** Instead of the words, as long as somebody needs it. */
  tip: string | null;
  found: number;
  /** Null as long as nobody knows how many there are. */
  total: number | null;
  onHear(): void;
}

/** Tells what is looked for, and shows what was found. Whoever touches it hears it again. */
export function Sign({ quest, words, tip, found, total, onHear }: SignProps) {
  const { t } = useLocale();
  const press = usePress<HTMLButtonElement>(onHear);
  const equation = ruleOf(quest);
  return (
    <button type="button" className="nh-sign" aria-label={`${words}. ${t(S.hear)}`} data-tip={tip !== null || undefined} {...press}>
      <span className="nh-medal" style={{ '--ems': widthOf(equation) } as CSSProperties}>
        <Blossom wide={WIDE} colour={quest.rule === 'not-equal' ? 0 : 1} />
        {equation.length > 0 ? <Label equation={equation} /> : (
          <svg className="nh-face" viewBox="-50 -50 100 100" aria-hidden="true">
            <ellipse cx="-15" cy="-6" rx="6" ry="8" />
            <ellipse cx="15" cy="-6" rx="6" ry="8" />
            <circle cx="-17" cy="-9" r="2.4" fill="#FFF" />
            <circle cx="13" cy="-9" r="2.4" fill="#FFF" />
            <path d="M-11 11Q0 22 11 11" />
          </svg>
        )}
      </span>
      <span className="nh-side">
        <FitText key={tip ?? words} className="nh-words"><bdi>{tip ?? words}</bdi></FitText>
        <span className="nh-buds" aria-hidden="true">
          {Array.from({ length: Math.max(found, total ?? 0) }, (_, i) => <i key={i} data-found={i < found || undefined}><Bud colour={i < found ? i % COLOURS : null} /></i>)}
          {found === 0 && total === null && <Icon name="sound-on" />}
        </span>
      </span>
    </button>
  );
}

interface CanProps {
  /** The friend stands on a stone that nobody has watered yet. */
  isReady: boolean;
  isCalling: boolean;
  pours: number;
  onWater(): void;
}

export function CanButton({ isReady, isCalling, pours, onWater }: CanProps) {
  const { t } = useLocale();
  const press = usePress<HTMLButtonElement>(onWater);
  return (
    <button type="button" className="nh-can" data-ready={isReady || undefined} data-calling={isCalling || undefined} aria-label={t(S.collect)} {...press}>
      <span key={pours} data-pours={pours > 0 || undefined}><Drawing svg={CAN} /></span>
    </button>
  );
}
