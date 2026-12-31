import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@zero1/art';
import { useAudio } from '@zero1/audio';
import { hasText, slotsIn, type ConfigIssue, type Resource, type SlotSpec } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Menu, Tooltip, type MenuEntry } from '@zero1/ui';
import { PICTURES } from '../library/strings.ts';
import { moved } from '../SortableList.tsx';
import { useEditor } from './context.ts';
import { unnamed } from './draft.ts';
import type { Flight, PictureDrag, Place } from './dragging.tsx';
import { S } from './strings.ts';

/** The pictures of the game, in their slots. Drag them in, out and around, or use the keys. */
export function Tray({ drag, wide }: { drag: PictureDrag; wide: boolean }) {
  const { engine, config } = useEditor();
  const { t } = useLocale();
  const [message, setMessage] = useState('');
  const slots = slotsIn(engine, config);
  return (
    <section className="ed-tray" aria-label={t(S.tray)} data-many={slots.length > 1 || undefined}>
      {slots.map((slot) => (
        <Slot key={slot.id} slot={slot} alone={slots.length === 1} drag={drag} wide={wide} tell={setMessage} />
      ))}
      <span className="sr-only" role="status">
        {message}
      </span>
    </section>
  );
}

/** Stands for the button behind the last picture. */
const ADD = '+';

/** May the picture that is being carried be put here? */
export function accepts(slot: SlotSpec<any>, ids: readonly string[], { resource, from }: Flight): boolean {
  if (!slot.kinds.includes(resource.kind)) return false;
  return from?.slotId === slot.id || slot.max === 1 || ids.includes(resource.id) || ids.length < slot.max;
}

function Slot({ slot, alone, drag: { flight, start }, wide, tell }: { slot: SlotSpec<any>; alone: boolean; drag: PictureDrag; wide: boolean; tell(message: string): void }) {
  const { config, library, issues, slotId, setSlotId, setPictures, pick } = useEditor();
  const { t, tn, n } = useLocale();
  const ids = slot.get(config);
  const single = slot.max === 1;
  const active = slot.id === slotId && !alone;
  const over = flight?.over && flight.over !== 'stage' && flight.over.slotId === slot.id ? (flight.over as Place) : null;
  const fits = flight ? accepts(slot, ids, flight) : false;
  const list = useRef<HTMLUListElement>(null);
  /** The picture that keeps the focus after it was moved with the keyboard. */
  const focus = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (focus.current === null) return;
    list.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(focus.current)}"]`)?.focus();
    focus.current = null;
  }, [ids.join()]);

  const add = async () => {
    setSlotId(slot.id);
    const chosen = await pick({ title: slot.label, kinds: slot.kinds, min: slot.min === 0 ? 0 : 1, max: slot.max, selected: ids });
    if (chosen) setPictures(slot, chosen);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= ids.length) return;
    focus.current = ids[from];
    tell(t(S.tileMoved, { name: t(library.resource(ids[from])?.name), n: n(to + 1) }));
    setPictures(slot, moved(ids, from, to));
  };
  const remove = (index: number) => {
    focus.current = ids[index + 1] ?? ids[index - 1] ?? null;
    tell(t(S.tileRemoved, { name: t(library.resource(ids[index])?.name) }));
    setPictures(slot, ids.filter((_, i) => i !== index));
  };
  const removeAll = () => {
    focus.current = ADD;
    setPictures(slot, []);
  };
  const replace = async (index: number) => {
    const chosen = await pick({ title: S.replacePicture, kinds: slot.kinds, max: 1, selected: [ids[index]] });
    if (chosen) setPictures(slot, ids.map((id, i) => (i === index ? chosen[0] : id)));
  };
  const problem = issues.find((issue) => issue.slotId === slot.id && !issue.resourceId);
  return (
    <div
      className="ed-slot"
      data-slot={slot.id}
      data-single={single || undefined}
      data-active={active || undefined}
      data-open={(flight && fits) || undefined}
      data-over={(over && fits) || undefined}
      onFocus={() => setSlotId(slot.id)}
      onPointerDownCapture={() => setSlotId(slot.id)}
    >
      <div className="ed-slot-head">
        <h3>{t(slot.label)}</h3>
        {!single && ids.length > 0 && <span>{tn(PICTURES, ids.length)}</span>}
        <Tooltip label={t(slot.help)}>
          <button type="button" className="ed-help" aria-label={t(slot.help)}>
            <Icon name="info" />
          </button>
        </Tooltip>
        {!single && ids.length > 1 && (
          <Button size="sm" variant="quiet" className="ed-clear" onClick={removeAll}>
            {t(S.removeAll)}
          </Button>
        )}
      </div>
      <ul ref={list}>
        {ids.map((id, index) => (
          <Tile
            key={id}
            id={id}
            index={index}
            slot={slot}
            count={ids.length}
            mark={over && fits && !single ? (over.index === index ? 'before' : index === ids.length - 1 && over.index > index ? 'after' : undefined) : undefined}
            carried={flight?.from?.slotId === slot.id && flight.from.index === index}
            issue={issues.find((issue) => issue.resourceId === id)}
            onGrab={start}
            onMove={move}
            onRemove={remove}
            onReplace={replace}
          />
        ))}
        {(!single || ids.length === 0) && ids.length < slot.max && (
          <li className="ed-add">
            <button type="button" data-id={ADD} onClick={() => void add()} aria-label={t(S.addPictures)}>
              <Icon name="plus" />
              {ids.length === 0 && alone && <span>{t(wide ? S.touchToAdd : S.addPictures)}</span>}
            </button>
          </li>
        )}
      </ul>
      {problem && (
        <p className="ed-slot-problem" data-level={problem.level}>
          <Icon name="warning" />
          {t(problem.message)}
        </p>
      )}
    </div>
  );
}

interface TileProps {
  id: string;
  index: number;
  count: number;
  slot: SlotSpec<any>;
  mark: 'before' | 'after' | undefined;
  carried: boolean;
  issue: ConfigIssue | undefined;
  onGrab: PictureDrag['start'];
  onMove(from: number, to: number): void;
  onRemove(index: number): void;
  onReplace(index: number): void;
}

function Tile({ id, index, count, slot, mark, carried, issue, onGrab, onMove, onRemove, onReplace }: TileProps) {
  const editor = useEditor();
  const { library, lang, complete } = editor;
  const { t, n, dir, spoken } = useLocale();
  const audio = useAudio();
  const resource: Resource | undefined = library.resource(id);
  const name = t(resource?.name) || id;
  const gaps = unnamed(editor, library).filter((gap) => gap.resourceId === id);

  const press = (event: KeyboardEvent) => {
    const ahead = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === ahead) onMove(index, index + 1);
    else if (event.key === back) onMove(index, index - 1);
    else if (event.key === 'Delete' || event.key === 'Backspace') onRemove(index);
    else return;
    event.preventDefault();
  };
  const entries: MenuEntry[] = [
    { heading: issue ? t(issue.message) : name },
    gaps.length > 0 && { label: t(S.addNames), icon: 'edit', onSelect: () => complete(gaps.map((gap) => ({ resourceId: gap.resourceId, fields: gap.langs.map((one) => ({ kind: 'name', lang: one })) }))) },
    resource && hasText(resource.name, lang) && { label: t(S.listen), icon: 'sound', onSelect: () => void audio.say(spoken({ [lang]: resource.name[lang] }), lang) },
    { label: t(S.replacePicture), icon: 'image', onSelect: () => onReplace(index) },
    slot.max > 1 && index > 0 && { label: t(S.moveEarlier), icon: 'previous', onSelect: () => onMove(index, index - 1) },
    slot.max > 1 && index < count - 1 && { label: t(S.moveLater), icon: 'next', onSelect: () => onMove(index, index + 1) },
    'line',
    { label: t(S.remove), icon: 'trash', danger: true, onSelect: () => onRemove(index) },
  ];
  return (
    <li className="ed-tile" data-tile data-mark={mark} data-carried={carried || undefined} data-problem={issue?.level}>
      <Menu
        label={name}
        entries={entries}
        trigger={
          <button
            type="button"
            data-id={id}
            title={name}
            aria-label={t(S.tileHelp, { name, n: n(index + 1), count: n(count) })}
            onPointerDown={(event) => resource && onGrab(event, resource, { slotId: slot.id, index })}
            onKeyDown={press}
          >
            {resource ? <Picture resource={resource} still alt="" /> : <Icon name="image" />}
          </button>
        }
      />
      {issue && (
        <span className="ed-tile-sign" aria-hidden>
          <Icon name="warning" />
        </span>
      )}
      <button type="button" className="ed-tile-remove" tabIndex={-1} aria-hidden title={t(S.remove)} onClick={() => onRemove(index)}>
        <Icon name="close" />
      </button>
    </li>
  );
}

