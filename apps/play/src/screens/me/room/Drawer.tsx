import { useEffect, useRef, useState, type PointerEvent, type RefObject, type WheelEvent } from 'react';
import { Icon, RewardArt } from '@zero1/art';
import type { Reward } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { RoundButton, ToyButton } from '@zero1/ui';
import { paths } from '../../../app/paths.ts';
import { RewardPicture } from '../../../parts/RewardPicture.tsx';
import { AwaitedPicture, HowToGetIt } from './Awaited.tsx';
import { PictureTabs, tabId } from './PictureTabs.tsx';
import { glide } from './reactions.ts';
import { paperOf } from './RoomView.tsx';
import { K } from './strings.ts';
import { ROOM_TYPES } from './things.ts';
import { useMore } from './useMore.ts';
import type { RewardState } from './useRewards.ts';

const KINDS = [...ROOM_TYPES, 'wallpaper'] as const;
type Kind = (typeof KINDS)[number];
/** A picture that stands for each kind. */
const SIGNS: Record<Kind, string> = { furniture: 'beanbag', plant: 'plant-cactus', pet: 'pet-cat', decoration: 'deco-globe', invention: 'invention-gear-lamp', wallpaper: 'wallpaper-stars' };

export interface DrawerProps {
  drawer: RefObject<HTMLElement | null>;
  rewards: RewardState[];
  /** Presents that nobody has taken out yet. */
  fresh: ReadonlySet<string>;
  /** How many of each present stand in the room. */
  counts: ReadonlyMap<string, number>;
  wallpaper: string;
  /** The present that waits for a place, after a tap. */
  chosen: string | null;
  /** Something hangs above the drawer and can be put back. */
  isOpen: boolean;
  canUndo: boolean;
  /** A pointer went down on a present that the child owns. */
  onTake(event: PointerEvent, reward: Reward): void;
  /** Chosen with the keyboard: it goes straight to a free place. */
  onPlace(reward: Reward): void;
  onPaper(reward: Reward): void;
  onUndo(): void;
  onDone(): void;
}

/** Everything the child owns, sorted by kind, and what is still on its way. */
export function Drawer({ drawer, rewards, fresh, counts, wallpaper, chosen, isOpen, canUndo, onTake, onPlace, onPaper, onUndo, onDone }: DrawerProps) {
  const { t, n, dir } = useLocale();
  const [kind, setKind] = useState<Kind>(() => KINDS.find((entry) => rewards.some(({ reward }) => reward.type === entry && fresh.has(reward.id))) ?? 'furniture');
  const [asked, setAsked] = useState<string | null>(null);
  const strip = useRef<HTMLUListElement>(null);
  useEffect(() => {
    // Not returned: in new browsers scrolling gives a promise.
    void strip.current?.scrollTo({ left: 0, top: 0 });
  }, [kind]);

  const more = useMore(strip, `${kind} ${asked}`);
  const look = (direction: 1 | -1) => void strip.current?.scrollBy({ left: direction * strip.current.clientWidth * 0.7, behavior: glide() });
  // The wheel of a mouse turns up and down, but the strip lies.
  const roll = ({ deltaX, deltaY, currentTarget }: WheelEvent<HTMLElement>) => {
    if (Math.abs(deltaY) > Math.abs(deltaX)) currentTarget.scrollLeft += deltaY * (dir === 'rtl' ? -1 : 1);
  };

  const inKind = rewards.filter(({ reward }) => reward.type === kind);
  const owned = inKind.filter(({ earned }) => earned).sort((a, b) => Number(fresh.has(b.reward.id)) - Number(fresh.has(a.reward.id)));
  // What is nearly there comes first.
  const awaited = inKind.filter(({ earned }) => !earned).sort((a, b) => b.have / b.need - a.have / a.need);

  const tabs = KINDS.map((entry) => ({
    id: entry,
    name: K[entry],
    picture: <RewardArt id={SIGNS[entry]} />,
    hasNews: rewards.some(({ reward }) => reward.type === entry && fresh.has(reward.id)),
  }));

  return (
    <section className="drawer" ref={drawer} aria-label={t(K.drawer)} data-open={isOpen || undefined}>
      <div className="drawer-head">
        <RoundButton icon="undo" color="white" label={t(K.undo)} disabled={!canUndo} className="drawer-undo" onClick={onUndo} />
        <span className="drawer-kind" aria-hidden>
          {t(K[kind])}
        </span>
        <PictureTabs label={t(K.drawer)} tabs={tabs} value={kind} onChange={setKind} panel="drawer-things" />
        <ToyButton icon="check" color="leaf" className="drawer-done" onClick={onDone}>
          {t(K.done)}
        </ToyButton>
      </div>
      <div className="drawer-tray" id="drawer-things" role="tabpanel" aria-labelledby={tabId('drawer-things', kind)}>
        <ul className="drawer-things" ref={strip} onWheel={roll}>
          {owned.map(({ reward }) => {
            const isPaper = kind === 'wallpaper';
            const count = counts.get(reward.id) ?? 0;
            const isNew = fresh.has(reward.id);
            const thing = t(reward.name);
            return (
              <li key={reward.id}>
                <button
                  type="button"
                  className="drawer-thing"
                  data-reward={reward.id}
                  data-paper={(isPaper && reward.image !== null) || undefined}
                  aria-label={isNew ? t(K.isNew, { thing }) : count > 0 ? t(K.inRoom, { thing, n: n(count) }) : thing}
                  aria-pressed={isPaper ? paperOf(reward) === wallpaper : chosen === reward.id}
                  onPointerDown={isPaper ? undefined : (event) => onTake(event, reward)}
                  // Fingers and mice are followed from the first touch. Keys and screen readers only click.
                  onClick={(event) => (isPaper ? onPaper(reward) : event.detail === 0 && onPlace(reward))}
                >
                  <RewardPicture reward={reward} />
                  {isNew && <Icon name="star" className="drawer-new" />}
                  {count > 0 && <span className="drawer-count">{count === 1 ? <Icon name="check" /> : n(count)}</span>}
                </button>
              </li>
            );
          })}
          {awaited.map((state) => (
            <Awaited key={state.reward.id} state={state} isOpen={asked === state.reward.id} onAsk={() => setAsked(asked === state.reward.id ? null : state.reward.id)} />
          ))}
        </ul>
        {more.left && <RoundButton icon="chevron-left" color="white" label={t(K.moreLeft)} className="drawer-more drawer-more-left" onClick={() => look(-1)} />}
        {more.right && <RoundButton icon="chevron-right" color="white" label={t(K.moreRight)} className="drawer-more drawer-more-right" onClick={() => look(1)} />}
      </div>
    </section>
  );
}

/** Something that is on its way. Asked, it tells how it gets here. */
function Awaited({ state, isOpen, onAsk }: { state: RewardState; isOpen: boolean; onAsk(): void }) {
  const { reward, have, need } = state;
  const { t, n } = useLocale();
  const box = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (isOpen) box.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: glide() });
  }, [isOpen]);
  return (
    <li ref={box} className="drawer-awaited" data-open={isOpen || undefined}>
      <button
        type="button"
        className="drawer-question"
        aria-label={t(K.notYet, { thing: t(reward.name), have: n(have), need: n(need) })}
        aria-expanded={isOpen}
        onClick={onAsk}
      >
        <AwaitedPicture state={state} />
      </button>
      {isOpen && <HowToGetIt state={state} from={paths.me} />}
    </li>
  );
}
