import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useStore } from 'zustand';
import { Icon } from '@zero1/art';
import { LANG_INFO, type Lang } from '@zero1/core';
import { useLocale, type Phrase } from '@zero1/i18n';
import { Button } from '@zero1/ui';
import { useItem } from '../../app/context.tsx';
import { bareWords, gapsOf, hintsOf } from './check.ts';
import { cellOf, type Edits } from './edits.ts';
import { HINTS, S } from './strings.ts';
import { ownText } from './texts.ts';

interface TextCellProps {
  phrase: Phrase;
  lang: Lang;
  /** For which numbers this form is there, when the text depends on one. */
  numbers?: string;
  edits: Edits;
}

/** One text in one language: what the app shows, and below it the original when that is something else. */
export function TextCell({ phrase, lang, numbers, edits }: TextCellProps) {
  const { t, dir } = useLocale();
  const field = useRef<HTMLTextAreaElement>(null);
  const noteId = useId();
  const item = useItem('translation', phrase.id);
  const cell = cellOf(phrase.id, lang);
  const typed = useStore(edits, (state) => state.typed.get(cell)?.text);
  /** Exactly what is in the field while somebody writes. What is saved has no spaces too many, for example. */
  const [draft, setDraft] = useState<string | null>(null);
  const before = useRef('');
  const original = phrase[lang];
  const own = typed ?? ownText(item)[lang] ?? '';
  const text = draft ?? (own || original);
  const label = numbers && t(S.forNumbers, { numbers });

  const write = (next: string) => {
    setDraft(next);
    edits.write(phrase, lang, next);
  };
  const insert = (slot: string) => {
    const at = field.current!.selectionEnd;
    const [start, end] = [text.slice(0, at), text.slice(at)];
    const left = `${start}${/[^\s«“"(]$/.test(start) ? ' ' : ''}${slot}`;
    write(`${left}${/^[\p{L}\d{]/u.test(end) ? ' ' : ''}${end}`);
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(left.length, left.length);
    });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || draft === null) return;
    event.preventDefault();
    write(before.current);
  };

  const { missing, unknown } = own ? gapsOf(phrase, lang, own) : { missing: [], unknown: [] };
  const isInvalid = missing.length + unknown.length > 0;
  const bare = own ? bareWords(phrase, lang, own) : [];
  const notes = own ? [...(bare.length > 0 ? [t(S.vowels, { words: bare.join(' · ') })] : []), ...hintsOf(lang, own).map((hint) => t(HINTS[hint]))] : [];
  return (
    <div className="text" data-own={own ? true : undefined}>
      {label && <small dir={dir}>{label}</small>}
      <textarea
        ref={field}
        data-cell={cell}
        lang={lang}
        // Only for browsers in which a field does not grow with its text. Vowel marks take no room.
        rows={Math.ceil(text.replace(/\p{M}/gu, '').length / 30) || 1}
        maxLength={1000}
        autoComplete="off"
        spellCheck
        aria-label={[LANG_INFO[lang].nativeName, label, original].filter(Boolean).join(': ')}
        aria-invalid={isInvalid || undefined}
        aria-describedby={isInvalid || notes.length > 0 ? noteId : undefined}
        value={text}
        onFocus={() => (before.current = text)}
        // A text of the app is a single line, however many it takes on the screen.
        onChange={(event) => write(event.target.value.replace(/\s*\n\s*/g, ' '))}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setDraft(null);
          edits.close();
        }}
      />
      {own && (
        <div className="text-original">
          <p>
            <small>{t(S.original)}</small>
            <bdi lang={lang}>{original}</bdi>
          </p>
          <Button
            size="sm"
            variant="quiet"
            icon="undo"
            aria-label={`${t(S.putBack)}: ${original}`}
            onClick={(event) => {
              edits.write(phrase, lang, '');
              edits.close();
              void edits.save();
              // The button is gone now. Somebody at the keyboard goes on from the text.
              if (event.detail === 0) field.current?.focus();
            }}
          >
            {t(S.putBack)}
          </Button>
        </div>
      )}
      {(isInvalid || notes.length > 0) && (
        <div className="text-notes" id={noteId} dir={dir}>
          {missing.length > 0 && (
            <p data-serious>
              <Icon name="warning" />
              <span>{t(S.missing)}</span>
              {missing.map((slot) => (
                <Button key={slot} size="sm" icon="plus" onClick={() => insert(slot)}>
                  {t(S.insert, { slot })}
                </Button>
              ))}
            </p>
          )}
          {unknown.length > 0 && (
            <p data-serious>
              <Icon name="warning" />
              <span>{t(S.unknown, { slots: unknown.join(' ') })}</span>
            </p>
          )}
          {notes.map((note) => (
            <p key={note}>
              <Icon name="info" />
              <span>{note}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
