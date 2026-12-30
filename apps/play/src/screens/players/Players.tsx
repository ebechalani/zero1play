import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Avatar, Icon } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { MAX_PROFILES, useApp, useProfiles } from '@zero1/runtime';
import { useToast } from '@zero1/ui';
import { useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic, useSpeak } from '../../app/sound.ts';
import { randomAvatar } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { NewPlayer } from './NewPlayer.tsx';
import { K, S } from './strings.ts';
import './players.css';

/** Who is playing? Everybody who has played on this device, somebody new, or a guest. */
export function Screen() {
  const app = useApp();
  const { t } = useLocale();
  const speak = useSpeak();
  const toast = useToast();
  const goBack = useGoBack(paths.home);
  // `?new` starts with a new player, `?keep` turns the visit of a guest into a player.
  const [params, setParams] = useSearchParams();
  const profiles = useProfiles((state) => state.profiles);
  const activeId = useProfiles((state) => state.activeId);
  useMusic('home');
  const active = profiles.find((profile) => profile.id === activeId);
  const guest = params.has('keep') && active?.guest ? active : null;
  const creating = params.has('new') || guest !== null;
  // Guests are visitors. Only the one who is here right now is shown.
  const players = profiles.filter((profile) => !profile.guest || profile.id === activeId).sort((a, b) => b.lastPlayedAt.localeCompare(a.lastPlayedAt));
  // The order is set when the screen opens. Otherwise the chosen portrait would jump to the front while the screen closes.
  const [order] = useState(() => new Map(players.map((player, index) => [player.id, index])));
  players.sort((a, b) => (order.get(a.id) ?? -1) - (order.get(b.id) ?? -1));

  const create = (on: boolean) => setParams(on ? { ...Object.fromEntries(params), new: '1' } : Object.fromEntries([...params].filter(([key]) => key !== 'new' && key !== 'keep')), { replace: true });
  useEffect(() => {
    if (!creating) void speak(K.title);
  }, [creating, speak]);

  const start = async (player: Profile, origin?: Element) => {
    app.audio.sfx('unlock');
    void (player.name ? speak(K.hello, { name: player.name }, K.welcome) : speak(K.welcome));
    await goBack(origin);
  };
  const attempt = async (work: () => Promise<void>) => {
    try {
      await work();
    } catch (error) {
      console.error('The player could not be changed.', error);
      toast.error(t(S.failed));
    }
  };
  const choose = (player: Profile, origin: Element) =>
    attempt(async () => {
      await app.profiles.select(player.id);
      await start(player, origin);
    });
  const asGuest = (origin: Element) =>
    attempt(async () => {
      await start(await app.profiles.playAsGuest(randomAvatar()), origin);
    });

  if (creating) return <NewPlayer guest={guest} onCancel={() => (profiles.length > 0 ? create(false) : void goBack())} onDone={(player) => void start(player)} />;

  const full = profiles.length >= MAX_PROFILES;
  return (
    <main className="players">
      <ScreenHead home title={t(K.title)} onBack={(origin) => void goBack(origin)}>
        {null}
      </ScreenHead>
      <div className="players-hill">
        <ul className="players-list" data-many={players.length > 5 || undefined}>
          {players.map((player) => (
            <li key={player.id}>
              <button type="button" className="player" aria-pressed={player.id === activeId} onClick={(event) => void choose(player, event.currentTarget)}>
                <Avatar {...player.avatar} className="player-face" />
                <span className="player-name">{player.name || t(K.guest)}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="player player-new" disabled={full} onClick={() => create(true)}>
              <span className="player-face">
                <Icon name="plus" />
              </span>
              <span className="player-name">{t(K.fresh)}</span>
            </button>
          </li>
          <li>
            <button type="button" className="player player-guest" onClick={(event) => void asGuest(event.currentTarget)}>
              <span className="player-face">
                <Icon name="play" />
              </span>
              <span className="player-name">{t(K.playAsGuest)}</span>
            </button>
          </li>
        </ul>
        {full && <p className="players-note">{t(S.full)}</p>}
      </div>
    </main>
  );
}
