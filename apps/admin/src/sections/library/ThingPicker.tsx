import { useMemo, useState } from 'react';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Dialog, SearchField } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { S as K } from '../../parts/strings.ts';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { createFinder, EVERYTHING, type Thing } from './find.ts';
import { S } from './strings.ts';
import { Look } from './Tiles.tsx';

interface ThingPickerProps {
  open: boolean;
  title: string;
  isOffered(thing: Thing): boolean;
  onPick(id: string): void;
  onClose(): void;
}

const SHOWN = 60;

/** Finds one thing. Drafts are offered too: the new cow and its new voice arrive on the same evening. */
export function ThingPicker({ open, title, isOffered, onPick, onClose }: ThingPickerProps) {
  const { t, lang } = useLocale();
  const { catalog } = useLibrary();
  const things = useItems('resource');
  const [find] = useState(createFinder);
  const [words, setWords] = useState('');
  const found = useMemo(
    () => (open ? find(things, { ...EVERYTHING, words }, { catalog, lang, releasedAt: undefined }).filter(isOffered).slice(0, SHOWN) : []),
    [open, find, things, words, catalog, lang, isOffered],
  );
  const pick = (id: string) => {
    onPick(id);
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} size="lg" title={title} className="library-picker" onSubmit={() => found[0] && words && pick(found[0].id)}>
      <SearchField label={t(S.search)} value={words} onChange={setWords} autoFocus />
      {found.length === 0 ? (
        <p className="quiet">{t(K.nothingFound)}</p>
      ) : (
        <ul>
          {found.map(({ id, data, status }) => (
            <li key={id}>
              <button type="button" onClick={() => pick(id)}>
                <Look resource={data} />
                <span>{t(data.name) || id}</span>
                {status !== 'published' && <StatusBadge status={status} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
