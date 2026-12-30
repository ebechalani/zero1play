import { useLocale, type Phrase } from '@zero1/i18n';
import { RewardPicture } from '../../../parts/RewardPicture.tsx';
import { AwaitedPicture } from '../room/Awaited.tsx';
import { K as ROOM } from '../room/strings.ts';
import type { RewardState } from '../room/useRewards.ts';
import { K } from './strings.ts';

interface CabinetProps {
  trophies: RewardState[];
  /** The one that stands on the stage. */
  chosen: string | undefined;
  onChoose(state: RewardState): void;
}

/** Cups on the upper shelf and badges below. What was not won yet has its place already. */
export function Cabinet({ trophies, chosen, onChoose }: CabinetProps) {
  const { t, n } = useLocale();
  const shelf = (type: 'trophy' | 'badge', name: Phrase) => {
    const things = trophies.filter(({ reward }) => reward.type === type);
    return (
      things.length > 0 && (
        <ul className="shelf" data-type={type} aria-label={t(name)}>
          {things.map((state) => {
            const { reward, earned, have, need } = state;
            return (
              <li key={reward.id}>
                <button
                  type="button"
                  className="shelf-thing"
                  aria-label={earned ? t(reward.name) : t(ROOM.notYet, { thing: t(reward.name), have: n(have), need: n(need) })}
                  aria-pressed={reward.id === chosen}
                  onClick={() => onChoose(state)}
                >
                  {earned ? <RewardPicture reward={reward} /> : <AwaitedPicture state={state} />}
                </button>
              </li>
            );
          })}
        </ul>
      )
    );
  };
  return (
    <section className="wardrobe cabinet" aria-label={t(K.cabinet)}>
      <div className="wardrobe-inside cabinet-inside">
        <div className="shelves">
          {shelf('trophy', K.cups)}
          {shelf('badge', K.badges)}
        </div>
      </div>
    </section>
  );
}
