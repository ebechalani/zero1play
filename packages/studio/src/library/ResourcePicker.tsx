import { useCallback, useState, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import type { LocalizedText, Resource, ResourceKind } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog } from '@zero1/ui';
import type { Search } from './find.ts';
import { ResourceBrowser } from './ResourceBrowser.tsx';
import { CollectMenu, ResourceDetails } from './ResourceDetails.tsx';
import { PICTURES, S } from './strings.ts';
import { useLibrarySearch } from './useLibrarySearch.ts';

export interface PickRequest {
  title: LocalizedText | string;
  /** Null offers every kind. */
  kinds: readonly ResourceKind[] | null;
  min?: number;
  max: number;
  selected?: readonly string[];
  /** Where to start looking. */
  start?: Partial<Search>;
}

export interface ResourcePickerProps extends PickRequest {
  open: boolean;
  onClose(): void;
  /** Gets the ids in the order in which they were chosen. */
  onPick(ids: string[]): void;
}

/** Choose pictures from the library: one, or many in an order. */
export function ResourcePicker(props: ResourcePickerProps) {
  const { open, onClose, onPick, title, kinds, min = 1, max, selected = [], start } = props;
  const { t, tn, n } = useLocale();
  const library = useLibrary();
  const state = useLibrarySearch(kinds, start);
  const [chosen, setChosen] = useState<readonly string[]>(() => selected.filter((id) => library.resource(id)));
  const [looked, setLooked] = useState<Resource | null>(() => (selected.length === 1 ? (library.resource(selected[0]) ?? null) : null));
  const single = max === 1;
  const full = !single && chosen.length >= max;
  const ready = chosen.length >= min && chosen.length <= max;

  const choose = useCallback(
    (resource: Resource) => {
      setLooked(resource);
      setChosen((before) => {
        if (single) return [resource.id];
        if (before.includes(resource.id)) return before.filter((id) => id !== resource.id);
        return before.length < max ? [...before, resource.id] : before;
      });
    },
    [single, max],
  );
  const rest = state.found.filter(({ id }) => !chosen.includes(id));
  const showsAll = !single && state.search.shelf !== 'all' && rest.length > 0 && chosen.length + rest.length <= max;
  const hint = single
    ? t(S.one)
    : full
      ? t(S.isFull)
      : min === max
        ? t(S.exactly, { n: n(max) })
        : min > 1 && max < 100
          ? t(S.between, { min: n(min), max: n(max) })
          : min > 1
            ? t(S.atLeast, { n: n(min) })
            : max < 100
              ? t(S.upTo, { n: n(max) })
              : '';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      icon="image"
      className="lib-picker"
      title={typeof title === 'string' ? title : t(title)}
      description={hint}
      onSubmit={() => ready && onPick([...chosen])}
      footer={
        <>
          {!single && (
            <div className="lib-chosen">
              <strong role="status">{tn(PICTURES, chosen.length)}</strong>
              <ul aria-label={t(S.chosen)}>
                {chosen.map((id) => {
                  const resource = library.resource(id);
                  const name = t(resource?.name);
                  return (
                    <li key={id}>
                      <button type="button" aria-label={t(S.remove, { name })} title={name} onClick={() => setChosen(chosen.filter((other) => other !== id))}>
                        <Picture resource={resource} still alt="" />
                        <Icon name="close" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {chosen.length > 1 && (
                <Button size="sm" variant="quiet" onClick={() => setChosen([])}>
                  {t(S.removeAll)}
                </Button>
              )}
            </div>
          )}
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button variant="primary" type="submit" icon="check" disabled={!ready}>
            {t(S.use)}
          </Button>
        </>
      }
    >
      <ResourceBrowser
        state={state}
        layout="wide"
        chosen={chosen}
        single={single}
        full={full}
        onChoose={choose}
        onLook={setLooked}
        autoFocus
        actions={
          <span className="lib-head-tools">
            {showsAll && (
              <Button size="sm" icon="plus" onClick={() => setChosen([...chosen, ...rest.map(({ id }) => id)])}>
                {t(S.addShelf)}
              </Button>
            )}
            {!single && chosen.length > 1 && <CollectMenu resourceIds={chosen} label={t(S.keepAsCollection)} />}
          </span>
        }
      />
      <ResourceDetails resource={looked ? (library.resource(looked.id) ?? null) : null} />
    </Dialog>
  );
}

/**
 * Asks for pictures from anywhere:
 *
 *     const { pick, picker } = useResourcePicker();
 *     const ids = await pick({ title, kinds, max: 1 });   // null when cancelled
 *     return <>…{picker}</>;
 */
export function useResourcePicker(): { pick(request: PickRequest): Promise<string[] | null>; picker: ReactNode } {
  const [request, setRequest] = useState<(PickRequest & { key: number; answer(ids: string[] | null): void }) | null>(null);
  const [open, setOpen] = useState(false);
  const pick = useCallback(
    (next: PickRequest) =>
      new Promise<string[] | null>((resolve) => {
        setRequest((before) => ({ ...next, key: (before?.key ?? 0) + 1, answer: resolve }));
        setOpen(true);
      }),
    [],
  );
  const answer = (ids: string[] | null) => {
    request?.answer(ids);
    setOpen(false);
  };
  return { pick, picker: request && <ResourcePicker {...request} key={request.key} open={open} onClose={() => answer(null)} onPick={answer} /> };
}
