import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { LANGS, type LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { moved, SortableList } from '@zero1/studio';
import { Button, LocalizedField } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { S } from './strings.ts';

interface Named {
  id: string;
  name: LocalizedText;
}

interface NamedRowsProps<T extends Named> {
  items: readonly T[];
  onChange(items: T[]): void;
  /** What stands before the name. */
  look?(item: T, index: number): ReactNode;
  /** A short remark at the end, such as how often it is used. */
  detail(item: T): ReactNode;
  /** More about an entry than its names, while it is open. */
  children?(item: T, index: number): ReactNode;
  addLabel: string;
  create(): T;
  onRemove(item: T): void;
}

/** Small things with names, in an order. One at a time is open to be changed. */
export function NamedRows<T extends Named>({ items, onChange, look, detail, children, addLabel, create, onRemove }: NamedRowsProps<T>) {
  const { t, lang } = useLocale();
  const [opened, setOpened] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const nameOf = ({ name }: T) => t(name) || t(S.noName);

  // Whoever adds something wants to write its name.
  useLayoutEffect(() => {
    if (added) list.current!.querySelector<HTMLElement>('.named-form input')?.focus();
  }, [added]);

  const add = () => {
    const item = create();
    onChange([...items, item]);
    setOpened(item.id);
    setAdded(item.id);
  };
  return (
    <div ref={list} className="named">
      {items.length > 0 && (
        <SortableList items={items} keyOf={(item) => item.id} nameOf={nameOf} onMove={(from, to) => onChange(moved(items, from, to))} className="named-rows">
          {(item, index, handle) => {
            const isOpen = item.id === opened;
            return (
              <div className="named-row" data-open={isOpen || undefined}>
                <div>
                  {handle}
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpened(isOpen ? null : item.id)}>
                    {look?.(item, index)}
                    <span className="named-names">
                      <strong data-missing={!t(item.name) || undefined}>{nameOf(item)}</strong>
                      <small>
                        {LANGS.filter((one) => one !== lang && item.name[one]).map((one) => (
                          <span key={one} lang={one}>
                            {item.name[one]}
                          </span>
                        ))}
                      </small>
                    </span>
                    <Icon name="chevron-down" />
                  </button>
                  {detail(item)}
                </div>
                {isOpen && (
                  <div className="named-form">
                    <LocalizedField label={t(S.names)} layout="stack" value={item.name} onChange={(name) => onChange(items.map((one) => (one.id === item.id ? { ...one, name } : one)))} />
                    {children?.(item, index)}
                    <Button size="sm" variant="quiet" icon="trash" aria-label={t(K.removeOne, { name: nameOf(item) })} onClick={() => onRemove(item)}>
                      {t(S.remove)}
                    </Button>
                  </div>
                )}
              </div>
            );
          }}
        </SortableList>
      )}
      <Button icon="plus" onClick={add}>
        {addLabel}
      </Button>
    </div>
  );
}
