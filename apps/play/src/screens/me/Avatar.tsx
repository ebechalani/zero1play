import { useMemo, useRef, useState } from 'react';
import { Avatar, Drawing, Icon, RewardArt, roomSvg } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale, type Translatable } from '@zero1/i18n';
import { EffectsContext, EffectsLayer, useEffects } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { Plate, useToast } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic, useSpeak } from '../../app/sound.ts';
import { AVATAR_NAMES, COLOR_NAMES } from '../../parts/avatar-names.ts';
import { AvatarPicker } from '../../parts/AvatarPicker.tsx';
import { COMPANIONS, CompanionPicker } from '../../parts/CompanionPicker.tsx';
import { usePlayer, usePlayerSettings } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { Clothes } from './avatar/Clothes.tsx';
import { glassSvg, mirrorSvg } from './avatar/mirror-art.ts';
import { K } from './avatar/strings.ts';
import { Figure } from './room/Figure.tsx';
import { PictureTabs, tabId, type PictureTab } from './room/PictureTabs.tsx';
import { perform } from './room/reactions.ts';
import { K as ROOM, S } from './room/strings.ts';
import { useCompanion } from './room/useCompanion.ts';
import './room/me.css';
import './avatar/avatar.css';

/** Dressing up in front of a mirror. Every change is visible at once and saved by itself. */
export function Screen() {
  const player = usePlayer();
  return player && <Mirror key={player.id} player={player} />;
}

const WARDROBE = 'wardrobe-inside';

function Mirror({ player }: { player: Profile }) {
  const app = useApp();
  const { t } = useLocale();
  const go = useGo();
  const back = useGoBack(paths.me);
  const speak = useSpeak();
  const toast = useToast();
  const { reducedMotion } = usePlayerSettings();
  const { effects, layer } = useEffects(!reducedMotion);
  const [tab, setTab] = useState<'face' | 'wear' | 'friend'>('face');
  const me = useRef<HTMLDivElement>(null);
  const { avatar, name, guest } = player;
  const companion = useCompanion(player);
  const wall = useMemo(() => roomSvg(player.room.wallpaper), [player.room.wallpaper]);
  useMusic('home');

  const change = (next: Partial<Profile>, says?: Translatable) => {
    perform(me.current, 'hop');
    if (next.avatar) effects.sparkle(me.current, 12);
    if (says) void speak(says);
    app.profiles.update(player.id, next).catch((error: unknown) => {
      console.error('The new look could not be saved.', error);
      toast.error(t(K.notSaved), { message: t(S.notSavedText) });
    });
  };
  const tabs: PictureTab<typeof tab>[] = [
    { id: 'face', name: K.face, picture: <Avatar id={avatar.id} color={avatar.color} /> },
    { id: 'wear', name: K.wear, picture: <RewardArt id="hat-explorer" /> },
    { id: 'friend', name: COMPANIONS.who, picture: <CharacterView id={companion.id} /> },
  ];

  return (
    <EffectsContext value={effects}>
      <main className="me dressing">
        <div className="dressing-page">
          <Drawing svg={wall} className="dressing-wall" />
          <ScreenHead onBack={(origin) => void back(origin)} title={t(ROOM.look)}>
            <span />
          </ScreenHead>
          <div className="dressing-corner">
            <div className="dressing-mirror">
              <Drawing svg={mirrorSvg} />
              <div className="dressing-me" ref={me}>
                <Figure avatar={avatar} />
              </div>
              <Drawing svg={glassSvg} />
              <CharacterView id={companion.id} expression="happy" className="dressing-friend" />
              {guest || !name ? (
                <button type="button" className="dressing-wanted" onClick={(event) => void go(`${paths.players}?keep=1&from=${encodeURIComponent(paths.avatar)}`, { origin: event })}>
                  <Icon name="edit" />
                  {t(ROOM.nameMe)}
                </button>
              ) : (
                <Plate size="md" color="white" className="dressing-name">
                  {name}
                </Plate>
              )}
            </div>
          </div>
          <section className="wardrobe" aria-label={t(K.wardrobe)}>
            <PictureTabs label={t(K.wardrobe)} tabs={tabs} value={tab} onChange={setTab} panel={WARDROBE} />
            <div className="wardrobe-inside" id={WARDROBE} role="tabpanel" aria-labelledby={tabId(WARDROBE, tab)}>
              {tab === 'face' && (
                <AvatarPicker
                  value={avatar}
                  onChange={(next) => change({ avatar: next }, next.id === avatar.id ? COLOR_NAMES[next.color as keyof typeof COLOR_NAMES] : AVATAR_NAMES[next.id as keyof typeof AVATAR_NAMES])}
                />
              )}
              {tab === 'wear' && <Clothes avatar={avatar} onChange={(accessory, says) => change({ avatar: { ...avatar, accessory } }, says)} />}
              {/* A new companion introduces itself. */}
              {tab === 'friend' && <CompanionPicker value={companion.id} onChange={(id) => change({ companion: id })} />}
            </div>
          </section>
        </div>
      </main>
      <EffectsLayer ref={layer} />
    </EffectsContext>
  );
}
