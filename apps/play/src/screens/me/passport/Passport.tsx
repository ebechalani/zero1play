import { useEffect, useMemo, useState } from 'react';
import { Drawing, roomSvg } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { useGoBack } from '../../../app/navigation.ts';
import { paths } from '../../../app/paths.ts';
import { useMusic } from '../../../app/sound.ts';
import { ScreenHead } from '../../../parts/ScreenHead.tsx';
import { K as ROOM } from '../room/strings.ts';
import { useCompanion } from '../room/useCompanion.ts';
import { useRewards } from '../room/useRewards.ts';
import { isTrophy } from '../trophies/stage.ts';
import { useGuide } from '../useGuide.ts';
import { Holder } from './Holder.tsx';
import { Stamp } from './Stamp.tsx';
import { K } from './strings.ts';
import { useVisas, type Visa } from './useVisas.ts';
import { WorldDialog } from './WorldDialog.tsx';
import '../room/me.css';
import '../avatar/avatar.css';
import './passport.css';

/** The passport of a child: who they are, what they have collected, and a stamp from every world they have been to. */
export function Passport({ player }: { player: Profile }) {
  const { audio } = useApp();
  const { t, n, spoken } = useLocale();
  const back = useGoBack(paths.me);
  const companion = useCompanion(player);
  const rewards = useRewards();
  const visas = useVisas();
  const guide = useGuide();
  const [touched, setTouched] = useState<Visa | null>(null);
  const [open, setOpen] = useState(false);
  const wall = useMemo(() => roomSvg(player.room.wallpaper), [player.room.wallpaper]);
  useMusic('home');
  useEffect(() => {
    void guide.say(spoken(K.hello));
    // Said once, when the passport opens.
  }, []);

  const shown = touched && (visas.find(({ world }) => world.id === touched.world.id) ?? touched);
  return (
    <main className="me dressing">
      <div className="dressing-page passport-room">
        <Drawing svg={wall} className="dressing-wall" />
        <ScreenHead onBack={(origin) => void back(origin)} title={t(ROOM.passport)} color="purple">
          <span />
        </ScreenHead>
        <div className="passport">
          <Holder player={player} companion={companion.id} trophies={rewards.filter((state) => isTrophy(state) && state.earned).length} />
          <section className="passport-page passport-visas" aria-label={t(K.stamps)}>
            <ul>
              {visas.map((visa) => {
                const name = t(visa.world.name);
                return (
                  <li key={visa.world.id}>
                    <button
                      type="button"
                      className="passport-stamp"
                      aria-label={visa.visited ? [`${name}.`, t(K.done, { done: n(visa.done), count: n(visa.count) }), visa.sealed && t(K.certificate)].filter(Boolean).join(' ') : t(K.soon, { name })}
                      aria-haspopup="dialog"
                      onClick={() => {
                        audio.sfx(visa.visited ? 'pick' : 'hint');
                        setTouched(visa);
                        setOpen(true);
                      }}
                    >
                      <Stamp {...visa} />
                      <span className="passport-place">{name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
      {shown && <WorldDialog visa={shown} open={open} onClose={() => setOpen(false)} guide={guide} />}
    </main>
  );
}
