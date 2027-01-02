// The card that asks: a letter or a word, in signs or in our letters.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { Picture, usePress, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { written } from './names.ts';
import { Sign } from './signs.tsx';
import { S } from './strings.ts';
import { signOf, tableOf, type Code } from './tables.ts';

export const Panel = ({ look, children }: { look: string; children: ReactNode }) => (
  <div className="codes-panel" data-look={look}>
    {children}
  </div>
);

/** What braille is for. In Arabic it is more important that it runs against the usual direction. */
export function Purpose() {
  const { t, lang } = useLocale();
  return <span className="codes-purpose">{t(lang === 'ar' ? S.direction : S.fingers)}</span>;
}

/** A round button that opens the table of all signs. */
export function TableButton({ code, isCalling, onPress }: { code: Code; isCalling: boolean; onPress(): void }) {
  const { t, lang } = useLocale();
  const press = usePress<HTMLButtonElement>(onPress);
  const [letter, sign] = [...tableOf(code, lang)][0];
  return (
    <button type="button" className="codes-table-button" aria-label={t(S.table)} data-calling={isCalling || undefined} {...press}>
      <b aria-hidden>{written(letter, lang)}</b>
      <Sign code={code} sign={sign} />
    </button>
  );
}

/** All letters with their signs. It covers the stage until somebody touches it. */
export function Table({ code, at, onClose }: { code: Code; at?: string; onClose(): void }) {
  const { t, lang, dir } = useLocale();
  const letters = [...tableOf(code, lang)];
  const button = useRef<HTMLButtonElement>(null);
  const press = usePress<HTMLButtonElement>(onClose);
  useEffect(() => button.current!.focus({ preventScroll: true }), []);
  return (
    <button ref={button} type="button" className="codes-table" data-code={code} aria-label={t(S.closeTable)} onKeyDown={(event) => event.key === 'Escape' && onClose()} {...press}>
      <Icon name="close" className="codes-table-close" />
      <span className="codes-table-grid" dir={dir}>
        {letters.map(([letter, sign]) => (
          <span key={letter} data-at={letter === at || undefined}>
            <b>{written(letter, lang)}</b>
            <Sign code={code} sign={sign} />
          </span>
        ))}
      </span>
    </button>
  );
}

export interface LettersProps {
  code: Code;
  word: string;
  pictureId?: string;
  /** Letters before this one are done. */
  at: number;
  /** What is given: signs to read, or letters to write. The other half appears when it is done. */
  given: 'signs' | 'letters';
  /** The sign of the letter that is being written, as far as it is there. */
  partly?: ReactNode;
  /** The solution is being shown: nothing is asked any more. */
  isShown: boolean;
}

/** A word, letter by letter: signs above and letters below. Always from left to right, as braille is. */
export function LetterRow({ code, word, at, given, partly, isShown }: LettersProps) {
  const { lang } = useLocale();
  const letters = [...word];
  return (
    <div className="codes-letters" dir="ltr" data-code={code} data-arrows={lang === 'ar' || undefined} style={{ '--letters': letters.length } as CSSProperties}>
      {letters.map((letter, i) => {
        const isDone = i < at;
        const isNow = i === at && !isShown;
        return (
          <span key={i} data-now={isNow || undefined} data-done={isDone || undefined}>
            <span className="codes-letter-sign">{given === 'signs' || isDone ? <Sign code={code} sign={signOf(code, lang, letter)} /> : i === at && partly}</span>
            <b className="codes-letter">{(given === 'letters' || isDone) && written(letter, lang)}</b>
          </span>
        );
      })}
    </div>
  );
}

/** What the word means. While it is a riddle, there is only a question mark. */
export function Meaning({ word, pictureId, isKnown, env }: { word: string; pictureId?: string; isKnown: boolean; env: StageEnv }) {
  const { lang } = useLocale();
  const picture = pictureId ? env.resource(pictureId) : undefined;
  return (
    <span className="codes-meaning" data-known={isKnown || undefined}>
      {isKnown ? (
        <>
          {picture && <Picture resource={picture} alt="" />}
          {/* Letters of Arabic join hands only when they stand together. */}
          {(!picture || lang === 'ar') && <b>{lang === 'ar' ? word : written(word, lang)}</b>}
        </>
      ) : (
        <Icon name="help" />
      )}
    </span>
  );
}
