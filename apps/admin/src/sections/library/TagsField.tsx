import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { searchKey, tagNames, type Catalog, type Library, type LocalizedText } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Chip, Field, TextField } from '@zero1/ui';
import { S } from './strings.ts';

const SHOWN = 8;

type Names = (tag: string) => LocalizedText;
const namesFor = new WeakMap<Catalog['tags'], Names>();
function namesOf({ tags }: Catalog): Names {
  let names = namesFor.get(tags);
  if (!names) namesFor.set(tags, (names = tagNames({ tags })));
  return names;
}

/** What tags are called in the language of the reader. */
export function useTags() {
  const { t } = useLocale();
  const nameOf = namesOf(useLibrary().catalog);
  return {
    labelOf: (tag: string) => t(nameOf(tag)),
    /** One spelling for everybody: the English word, when there is one. */
    valueOf: (typed: string) => nameOf(typed.trim()).en ?? typed.trim(),
  };
}

interface KnownTag {
  value: string;
  label: string;
  /** Its names in all languages, for searching. */
  keys: string[];
}

/** Every tag that is translated or in use. */
function knownTags({ catalog, resources }: Library, t: (text: LocalizedText) => string): KnownTag[] {
  const nameOf = namesOf(catalog);
  const words = new Set([...catalog.tags.map(({ name }) => name.en ?? name.fr ?? name.ar ?? ''), ...resources().flatMap(({ tags }) => tags)]);
  const known = new Map<string, KnownTag>();
  for (const word of words) {
    const name = nameOf(word);
    const value = name.en ?? word;
    if (value && !known.has(searchKey(value))) known.set(searchKey(value), { value, label: t(name), keys: Object.values(name).map(searchKey) });
  }
  return [...known.values()].sort((a, b) => a.label.localeCompare(b.label));
}

interface TagInputProps {
  label: string;
  hideLabel?: boolean;
  help?: string;
  onAdd(tag: string): void;
  /** Tags that are there already. */
  without?: readonly string[];
  /** Only tags that exist, for looking something up. */
  onlyKnown?: boolean;
}

/** Typing a tag. The ones that exist are offered, so that "farm" does not get three spellings. */
export function TagInput({ label, hideLabel, help, onAdd, without = [], onlyKnown = false }: TagInputProps) {
  const { t } = useLocale();
  const id = useId();
  const library = useLibrary();
  const { valueOf } = useTags();
  const [text, setText] = useState('');
  const [at, setAt] = useState(-1);
  const [open, setOpen] = useState(false);
  const words = searchKey(text);
  // The list is long, so it is made when somebody begins to type.
  const all = useMemo(() => (words === '' ? [] : knownTags(library, t)), [words === '', library, t]);
  const offers = useMemo(() => {
    if (!words) return [];
    const taken = new Set(without.map(searchKey));
    const fitting = all.filter(({ keys, value }) => keys.some((key) => key.includes(words)) && !taken.has(searchKey(value)));
    const first = ({ keys }: KnownTag) => (keys.some((key) => key.startsWith(words)) ? 0 : 1);
    return fitting.sort((a, b) => first(a) - first(b)).slice(0, SHOWN);
  }, [all, words, without]);
  const isOpen = open && offers.length > 0;

  const add = (tag: string) => {
    if (tag) onAdd(tag);
    setText('');
    setAt(-1);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (offers.length === 0) return;
      setOpen(true);
      setAt((before) => (before + (event.key === 'ArrowDown' ? 1 : -1) + offers.length + (before === -1 && event.key === 'ArrowUp' ? 1 : 0)) % offers.length);
    } else if (event.key === 'Enter' || (event.key === ',' && !onlyKnown)) {
      if (!text.trim()) return;
      add(isOpen && at >= 0 ? offers[at].value : onlyKnown ? (offers[0]?.value ?? '') : valueOf(text).slice(0, 48));
    } else if (event.key === 'Escape' && isOpen) {
      setOpen(false);
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className="library-tag-input">
      <TextField
        label={label}
        hideLabel={hideLabel}
        help={help}
        icon="tag"
        placeholder={t(S.tagHint)}
        maxLength={48}
        value={text}
        onChange={(next) => {
          setText(next);
          setAt(-1);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={isOpen && at >= 0 ? `${id}-${at}` : undefined}
        autoComplete="off"
      />
      {isOpen && (
        <ul id={`${id}-list`} role="listbox" aria-label={label} className="library-offers">
          {offers.map(({ value, label: name }, i) => (
            <li
              key={value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === at}
              // The field keeps the focus, so that one can type the next tag right away.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => add(value)}
            >
              {name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The tags of one thing, or those that several things should get. */
export function TagsField({ label, help, value, onChange }: { label: string; help?: string; value: readonly string[]; onChange(tags: string[]): void }) {
  const { labelOf } = useTags();
  const add = (tag: string) => {
    if (!value.some((other) => searchKey(other) === searchKey(tag))) onChange([...value, tag].slice(0, 40));
  };
  return (
    <Field label={label} help={help} group className="library-tags">
      {value.length > 0 && (
        <div className="library-chips">
          {value.map((tag) => (
            <Chip key={tag} label={labelOf(tag)} onRemove={() => onChange(value.filter((other) => other !== tag))} />
          ))}
        </div>
      )}
      <TagInput label={label} hideLabel onAdd={add} without={value} />
    </Field>
  );
}
