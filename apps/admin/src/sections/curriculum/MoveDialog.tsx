import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, SearchField, SelectField } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { S as K } from '../../parts/strings.ts';
import { S as C } from '../categories/strings.ts';
import { useChanges } from '../categories/useChanges.ts';
import { LEVELS, S } from './strings.ts';
import { matches, moving, placesFor, wayTo, withNewest, type Entry } from './tree.ts';
import { useNameOf } from './useNameOf.ts';
import { turn, useShown, view } from './view.ts';

/** Gives an entry another place, below another entry or only among its neighbours. */
export function MoveDialog({ entry, onClose }: { entry: Entry; onClose(): void }) {
  const { t } = useLocale();
  const { tree } = useShown();
  const workspace = useWorkspace();
  const nameOf = useNameOf();
  const { run, isBusy } = useChanges();
  const id = useId();
  const [words, setWords] = useState('');
  const places = useMemo(() => placesFor(tree, entry), [tree, entry]);
  // Something without a place goes to the only one there is, unless there are more to choose from.
  const [placeId, setPlaceId] = useState(entry.parent?.id ?? (places.length === 1 ? places[0].id : undefined));
  const place = tree.byId.get(placeId ?? '');
  const now = entry.parent?.children.indexOf(entry) ?? -1;
  const neighbours = place?.children.filter((one) => one !== entry) ?? [];
  /** Where it will stand among them. Usually at the end, or where it is. */
  const [wanted, setWanted] = useState<number | null>(null);
  const isHere = place !== undefined && place === entry.parent;
  const index = wanted ?? (isHere ? now : neighbours.length);
  const found = words.trim() ? places.filter((one) => matches([...wayTo(one), one], words)) : places;

  // The place where it is now is in view.
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    list.current?.querySelector('input:checked')?.closest('label')?.scrollIntoView({ block: 'center' });
  }, []);

  const isSame = isHere && index === now;
  const move = async () => {
    if (!place || isSame) return;
    const after = neighbours[index - 1]?.id ?? null;
    const plan = withNewest(workspace, (items) => moving(items, entry.id, place.id, after));
    if (!(await run(plan, t(S.moved, { name: nameOf(entry), place: nameOf(place) })))) return;
    turn([...wayTo(place), place], true);
    onClose();
    view.setState({ wanted: { id: entry.id, name: 'more' } });
  };
  return (
    <Dialog
      open
      onClose={onClose}
      onSubmit={() => void move()}
      icon="branch"
      title={t(S.moveOne, { name: nameOf(entry) })}
      description={entry.children.length > 0 && t(S.moveText)}
      footer={
        <>
          <Button onClick={onClose}>{t(C.cancel)}</Button>
          <Button type="submit" variant="primary" disabled={!place || isSame} loading={isBusy}>
            {t(S.move)}
          </Button>
        </>
      }
    >
      <div className="move">
        {places.length === 0 && <p>{t(S.noPlace)}</p>}
        {(places.length > 1 || (places.length === 1 && !entry.parent)) && (
          <fieldset>
            <legend>{t(S.below)}</legend>
            {places.length > 1 && <SearchField label={t(S.find)} value={words} onChange={setWords} />}
            <div ref={list} className="move-places" style={{ '--places': places.length } as CSSProperties}>
              {found.map((one) => (
                <label key={one.id} style={{ paddingInlineStart: `${words ? 0.75 : 0.75 + wayTo(one).length * 1.25}rem` }}>
                  <input
                    type="radio"
                    name={id}
                    checked={one === place}
                    onChange={() => {
                      setPlaceId(one.id);
                      setWanted(null);
                    }}
                  />
                  <span>
                    <bdi>{nameOf(one)}</bdi>
                    {words && <small>{wayTo(one).map(nameOf).join(' › ')}</small>}
                  </span>
                  <small>{t(LEVELS[one.data.level])}</small>
                </label>
              ))}
              {found.length === 0 && <p className="quiet">{t(K.nothingFound)}</p>}
            </div>
          </fieldset>
        )}
        {neighbours.length > 0 && (
          <SelectField
            label={t(S.position)}
            value={`${index}`}
            onChange={(value) => setWanted(Number(value))}
            options={[{ value: '0', label: t(S.atStart) }, ...neighbours.map((one, i) => ({ value: `${i + 1}`, label: t(S.after, { name: nameOf(one) }) }))]}
          />
        )}
      </div>
    </Dialog>
  );
}
