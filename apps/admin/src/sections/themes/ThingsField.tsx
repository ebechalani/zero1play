import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '@zero1/art';
import { PICTURE_KINDS } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { moved, useResourcePicker } from '@zero1/studio';
import { Field } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { S } from './strings.ts';

/** As many as a theme can hold. */
const MOST = 40;
/** What the first things are on the map of the robot. */
const ROLES = [S.goal, S.obstacle, S.obstacle, S.obstacle, S.obstacle, S.toCollect];

/** The things of a theme in their order: with the mouse, the finger or the arrow keys. */
export function ThingsField({ value, onChange }: { value: readonly string[]; onChange(ids: string[]): void }) {
  const { t, n, dir } = useLocale();
  const library = useLibrary();
  const { pick, picker } = useResourcePicker();
  const list = useRef<HTMLUListElement>(null);
  /** The new order while something is being dragged. */
  const [drag, setDrag] = useState<{ id: string; ids: string[] } | null>(null);
  const [message, setMessage] = useState('');
  const ids = drag?.ids ?? value;
  /** Keeps the focus after a move with the keyboard. */
  const focus = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (focus.current) list.current?.querySelector<HTMLElement>(`[data-thing="${CSS.escape(focus.current)}"] > button`)?.focus();
    focus.current = null;
  }, [value]);

  const pull = (event: PointerEvent) => {
    if (!drag) return;
    const over = document.elementsFromPoint(event.clientX, event.clientY).find((element) => element instanceof HTMLElement && element.dataset.thing) as HTMLElement | undefined;
    const to = drag.ids.indexOf(over?.dataset.thing ?? drag.id);
    setDrag({ ...drag, ids: moved(drag.ids, drag.ids.indexOf(drag.id), to) });
  };
  const drop = () => {
    if (drag && drag.ids.join() !== value.join()) onChange(drag.ids);
    setDrag(null);
  };
  const remove = (id: string) => {
    focus.current = value[value.indexOf(id) + 1] ?? value[value.indexOf(id) - 1] ?? null;
    onChange(value.filter((other) => other !== id));
  };
  const press = (event: KeyboardEvent, id: string) => {
    if (event.key === 'Delete') return remove(id);
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const from = value.indexOf(id);
    const to = from + (dir === 'rtl' ? -step : step);
    if (to < 0 || to >= value.length) return;
    focus.current = id;
    setMessage(t(S.movedTo, { name: t(library.resource(id)?.name) || id, n: n(to + 1) }));
    onChange(moved(value, from, to));
  };
  const add = async () => {
    const chosen = await pick({ title: S.objects, kinds: PICTURE_KINDS, min: 0, max: MOST, selected: value });
    if (chosen) onChange(chosen);
  };
  return (
    <Field group label={t(S.objects)} hideLabel help={t(S.objectsOrder)}>
      <ul ref={list} className="things" data-dragging={drag !== null || undefined}>
        {ids.map((id, index) => {
          const name = t(library.resource(id)?.name) || id;
          return (
            <li key={id} data-thing={id} data-dragged={drag?.id === id || undefined}>
              <button
                type="button"
                title={name}
                aria-label={t(S.thing, { name, n: n(index + 1) })}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setDrag({ id, ids: [...value] });
                }}
                onPointerMove={pull}
                onPointerUp={drop}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(event) => press(event, id)}
              >
                <Picture resource={library.resource(id)} still alt="" />
              </button>
              {ROLES[index] && <span>{t(ROLES[index])}</span>}
              <button type="button" className="things-remove" aria-label={t(K.removeOne, { name })} onClick={() => remove(id)}>
                <Icon name="close" />
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" className="things-add" onClick={() => void add()}>
            <Icon name="plus" />
            <span>{t(K.addPictures)}</span>
          </button>
        </li>
      </ul>
      <span className="sr-only" role="status">
        {message}
      </span>
      {picker}
    </Field>
  );
}
