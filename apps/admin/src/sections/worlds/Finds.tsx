import { useMemo } from 'react';
import { Icon } from '@zero1/art';
import { LANGS, newId, PICTURE_KINDS, type Lang, type World } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useResourcePicker } from '@zero1/studio';
import { Button, IconButton, LocalizedField } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { useWorldPicture, type Find } from './Board.tsx';
import type { Game } from './games.ts';
import { freePlace, troubleWith, type Point, type Reason, type ScreenId } from './layout.ts';
import { S } from './strings.ts';

/** As many as a world can hold. */
const MOST = 12;

/** Changes to what is hidden in a world. Whoever adds something is asked what it should be. */
export function useFinds(world: World, games: readonly Game[], change: (surprises: Find[]) => void, onChoose: (id: string | null) => void) {
  const library = useLibrary();
  const picture = useWorldPicture(world);
  const { pick, picker } = useResourcePicker();
  const { surprises } = world;
  const room = MOST - surprises.length;
  const update = (id: string, part: Partial<Find>) => change(surprises.map((find) => (find.id === id ? { ...find, ...part } : find)));
  /** Without a spot everything finds a free place by itself. */
  const hide = async (spot?: Point) => {
    if (room <= 0) return;
    const ids = await pick({ title: S.hideTitle, kinds: PICTURE_KINDS, max: spot ? 1 : room });
    if (!ids?.length) return;
    const next = [...surprises];
    for (const resourceId of ids) {
      const { x, y } = spot ?? freePlace({ x: 0.5, y: 0.5 }, next, games.length, picture);
      next.push({ id: newId('find'), x, y, resourceId, fact: library.resource(resourceId)?.fact ?? {} });
    }
    change(next);
    onChoose(next[surprises.length].id);
  };
  const replace = async (find: Find) => {
    const ids = await pick({ title: S.hideTitle, kinds: PICTURE_KINDS, max: 1, selected: [find.resourceId] });
    if (!ids?.[0] || ids[0] === find.resourceId) return;
    // A sentence that somebody wrote for the old thing would be wrong for the new one.
    update(find.id, { resourceId: ids[0], fact: library.resource(ids[0])?.fact ?? {} });
  };
  const free = (find: Find) => update(find.id, freePlace(find, surprises.filter(({ id }) => id !== find.id), games.length, picture));
  const remove = (find: Find) => {
    change(surprises.filter(({ id }) => id !== find.id));
    onChoose(null);
  };
  return { room, picker, update, hide, replace, free, remove };
}

interface FindsProps {
  world: World;
  games: readonly Game[];
  chosen: string | null;
  onChoose(id: string | null): void;
  finds: ReturnType<typeof useFinds>;
}

/** Everything that is hidden in a world. Touching one opens its sentence. */
export function Finds({ world, games, chosen, onChoose, finds }: FindsProps) {
  const { t, n } = useLocale();
  const library = useLibrary();
  const { surprises } = world;
  return (
    <div className="stage-side">
      <div className="finds-head">
        <h3>
          {t(S.discoveries)}
          <span>
            {n(surprises.length)}/{n(MOST)}
          </span>
        </h3>
        <p className="quiet">{t(surprises.length > 0 ? S.discoveriesText : S.noneHidden)}</p>
      </div>
      {surprises.length > 0 && (
        <ul className="finds">
          {surprises.map((find, index) => {
            const resource = library.resource(find.resourceId);
            const isOpen = find.id === chosen;
            return (
              <li key={find.id} data-open={isOpen || undefined}>
                <button type="button" aria-expanded={isOpen} onClick={() => onChoose(isOpen ? null : find.id)}>
                  <span>
                    <Picture resource={resource} still alt="" />
                  </span>
                  <span>
                    <strong>{t(resource?.name) || t(S.lostThing)}</strong>
                    {!isOpen && <small data-missing={!t(find.fact) || undefined}>{t(find.fact) || t(S.factMissing)}</small>}
                  </span>
                  <Icon name="chevron-down" />
                </button>
                {isOpen && <FindForm {...{ world, games, find, index, finds }} />}
              </li>
            );
          })}
        </ul>
      )}
      {finds.room > 0 ? (
        <Button icon="plus" onClick={() => void finds.hide()}>
          {t(S.hide)}
        </Button>
      ) : (
        <p className="quiet">{t(S.isFull)}</p>
      )}
      {finds.picker}
    </div>
  );
}

function FindForm({ world, games, find, index, finds }: Pick<FindsProps, 'world' | 'games' | 'finds'> & { find: Find; index: number }) {
  const { t } = useLocale();
  const library = useLibrary();
  const resource = library.resource(find.resourceId);
  const isFromLibrary = LANGS.every((lang) => (find.fact[lang] ?? '') === (resource?.fact?.[lang] ?? ''));
  return (
    <div className="find">
      <Place world={world} games={games} index={index} onFree={() => finds.free(find)} />
      <LocalizedField label={t(S.fact)} multiline rows={3} value={find.fact} onChange={(fact) => finds.update(find.id, { fact })} help={!t(find.fact) && t(S.factMissing)} />
      {t(resource?.fact) && !isFromLibrary && (
        <Button size="sm" variant="quiet" icon="refresh" onClick={() => finds.update(find.id, { fact: resource!.fact })}>
          {t(S.factFrom)}
        </Button>
      )}
      <div className="page-actions">
        <Button size="sm" onClick={() => void finds.replace(find)}>
          {t(S.otherThing)}
        </Button>
        <IconButton size="sm" icon="trash" label={t(K.removeOne, { name: t(resource?.name) || t(S.lostThing) })} onClick={() => finds.remove(find)} />
      </div>
    </div>
  );
}

const ON = { computer: S.onComputer, tablet: S.onTablet, phone: S.onPhone };
const sentence = (text: string, lang: Lang) => text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);

/** Says in plain words on which screens the app has to move something, and why. */
function Place({ world, games, index, onFree }: { world: World; games: readonly Game[]; index: number; onFree(): void }) {
  const { t, lang } = useLocale();
  const picture = useWorldPicture(world);
  const reasons = useMemo(() => {
    const trouble = troubleWith(world.surprises, index, games.length, picture);
    const byReason = new Map<Reason, ScreenId[]>();
    for (const [screen, reason] of Object.entries(trouble) as [ScreenId, Reason][]) byReason.set(reason, [...(byReason.get(reason) ?? []), screen]);
    return [...byReason];
  }, [world.surprises, index, games.length, picture.width, picture.height]);
  const isFree = !reasons.some(([, screens]) => screens.some((screen) => screen !== 'phone'));
  const list = new Intl.ListFormat(lang, { type: 'conjunction' });
  return (
    <div className="find-place" data-free={isFree || undefined}>
      <Icon name={isFree ? 'check' : 'info'} />
      <div>
        {isFree && <p>{t(S.isFree)}</p>}
        {reasons.map(([reason, screens]) => (
          <p key={reason}>{sentence(t(S.why, { screens: list.format(screens.map((screen) => t(ON[screen]))), reason: t(S[reason]) }), lang)}</p>
        ))}
        {!isFree && (
          <Button size="sm" onClick={onFree}>
            {t(S.freePlace)}
          </Button>
        )}
      </div>
    </div>
  );
}
