import { useState } from 'react';
import { Icon } from '@zero1/art';
import { useLibrary } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { moveTo, placeOf, useCategoryOptions } from './CategoryField.tsx';
import type { Thing } from './find.ts';
import { changeThings } from './save.ts';
import { S } from './strings.ts';

interface CategorySelectProps {
  thing: Thing;
  /** The name of its category, or null when it has none. */
  place: string | null;
  cell: string;
  name: string;
}

/** The category of one row. The long list is only made when somebody comes to it: a table has hundreds of these. */
export function CategorySelect({ thing, place, cell, name }: CategorySelectProps) {
  const t = useT();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const [isOpen, setIsOpen] = useState(false);
  const value = placeOf(thing.data);
  const open = () => setIsOpen(true);
  return (
    <div className="library-names-category" data-missing={place === null || undefined}>
      <select
        data-cell={cell}
        tabIndex={-1}
        aria-label={`${t(S.category)}: ${name}`}
        value={value}
        onPointerDown={open}
        onFocus={open}
        onChange={(event) => {
          const next = event.target.value;
          void attempt(() => changeThings(workspace, [thing.id], (one) => ({ ...one, data: moveTo(one.data, next, workspace.library.resources()) })));
        }}
      >
        {isOpen ? <Options unknown={place === null ? value : null} /> : <option value={value}>{place ?? t(S.withoutCategory)}</option>}
      </select>
      <Icon name="chevron-down" />
    </div>
  );
}

function Options({ unknown }: { unknown: string | null }) {
  const t = useT();
  const options = useCategoryOptions(useLibrary().catalog);
  return (
    <>
      {unknown !== null && <option value={unknown}>{t(S.withoutCategory)}</option>}
      {options.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </>
  );
}
