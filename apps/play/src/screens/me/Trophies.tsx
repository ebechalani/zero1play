import { useEffect, useMemo, useRef, useState } from 'react';
import { Drawing, Icon, roomSvg } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { EffectsContext, EffectsLayer, useEffects } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { SpeechBubble, ToyButton } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { dateText } from '../../parts/dates.ts';
import { usePlayer, usePlayerSettings } from '../../parts/players.ts';
import { rewardText } from '../../parts/rewards.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { perform } from './room/reactions.ts';
import { K as ROOM } from './room/strings.ts';
import { useCompanion } from './room/useCompanion.ts';
import { useHowToEarn, useRewards, type RewardState } from './room/useRewards.ts';
import { Cabinet } from './trophies/Cabinet.tsx';
import { Podium } from './trophies/Podium.tsx';
import { firstOnStage, isTrophy } from './trophies/stage.ts';
import { K } from './trophies/strings.ts';
import { useGuide } from './useGuide.ts';
import './room/me.css';
import './avatar/avatar.css';
import './trophies/trophies.css';

/** The cups and badges of a child. One of them stands in the light, and the companion tells its story. */
export function Screen() {
  const player = usePlayer();
  return player && <Trophies key={player.id} player={player} />;
}

function Trophies({ player }: { player: Profile }) {
  const { audio } = useApp();
  const { t, n, lang, spoken } = useLocale();
  const go = useGo();
  const back = useGoBack(paths.me);
  const { reducedMotion } = usePlayerSettings();
  const { effects, layer } = useEffects(!reducedMotion);
  const rewards = useRewards();
  const trophies = useMemo(() => rewards.filter(isTrophy), [rewards]);
  const [chosen, setChosen] = useState(() => firstOnStage(trophies, player.rewards)?.reward.id);
  const state = trophies.find(({ reward }) => reward.id === chosen) ?? firstOnStage(trophies, player.rewards);
  const howTo = useHowToEarn(paths.trophies);
  const companion = useCompanion(player);
  const { talking, say } = useGuide();
  const picture = useRef<HTMLButtonElement>(null);
  const wall = useMemo(() => roomSvg(player.room.wallpaper), [player.room.wallpaper]);
  useMusic('home');

  const storyOf = ({ reward, earned }: RewardState) => (earned ? spoken(rewardText(reward, player)) : howTo(trophies.find((one) => one.reward === reward)!).spoken);
  const tell = (one: RewardState) => void say(`${spoken(one.reward.name)}. ${storyOf(one)}`);
  const enjoy = (one: RewardState) => {
    audio.sfx(one.earned ? 'pick' : 'hint');
    perform(picture.current, one.earned ? 'hop' : 'wobble');
    if (one.earned) effects.sparkle(picture.current, 16);
    tell(one);
  };
  useEffect(() => {
    if (state) tell(state);
    // Said once, when the cabinet opens.
  }, []);

  const wonAt = state && player.rewards.find(({ id }) => id === state.reward.id)?.earnedAt;
  const way = state && !state.earned ? howTo(state) : null;
  const count = { have: n(trophies.filter(({ earned }) => earned).length), need: n(trophies.length) };
  return (
    <EffectsContext value={effects}>
      <main className="me dressing">
        <div className="dressing-page trophies-page">
          <Drawing svg={wall} className="dressing-wall" />
          <ScreenHead onBack={(origin) => void back(origin)} title={t(ROOM.trophies)}>
            <span className="trophies-count" role="img" aria-label={t(K.won, count)}>
              <Icon name="trophy" />
              {count.have}/{count.need}
            </span>
          </ScreenHead>
          <Podium state={state} ref={picture} onTouch={() => state && enjoy(state)}>
            <CharacterView id={companion.id} expression={!talking ? 'idle' : way ? 'explaining' : 'happy'} talking={talking} className="podium-friend" />
            <SpeechBubble
              tail="start"
              speaking={talking}
              onListen={state && (() => tell(state))}
              live
              wordy
              className="podium-bubble"
              foot={
                way && (
                  <div className="podium-way">
                    {state!.need > 1 && <span className="how-far">{t(ROOM.howFar, { have: n(state!.have), need: n(state!.need) })}</span>}
                    <ToyButton color="yellow" iconEnd="forward" onClick={(event) => void go(way.to, { origin: event })}>
                      {t(ROOM.letsGo)}
                    </ToyButton>
                  </div>
                )
              }
            >
              <span className="podium-story">{state ? (way?.text ?? t(rewardText(state.reward, player))) : t(K.soon)}</span>
              {wonAt && state.earned && <span className="podium-date">{t(K.since, { date: dateText(wonAt, lang, { dateStyle: 'long' }) })}</span>}
            </SpeechBubble>
          </Podium>
          <Cabinet
            trophies={trophies}
            chosen={state?.reward.id}
            onChoose={(next) => {
              setChosen(next.reward.id);
              enjoy(next);
            }}
          />
        </div>
      </main>
      <EffectsLayer ref={layer} />
    </EffectsContext>
  );
}
