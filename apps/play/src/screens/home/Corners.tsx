import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { Avatar, Icon, type IconName } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { langOf, useLocale } from '@zero1/i18n';
import { useApp, useContent, useProfiles, useSignal } from '@zero1/runtime';
import { Button, Popover, ProgressBar, Tooltip } from '@zero1/ui';
import { useGo, usePanel } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { K as APP, S as APP_INFO } from '../../app/strings.ts';
import { dateText } from '../../parts/dates.ts';
import { playersOf, useMuted } from '../../parts/players.ts';
import { shareOf } from '../packs/DownloadBar.tsx';
import { K as PACKS, S as PACKS_INFO } from '../packs/strings.ts';
import { K as PLAYERS } from '../players/strings.ts';
import { useNewPacks } from './Place.tsx';
import { K, S } from './strings.ts';

/** Who is playing. The faces behind the name are the others who play here. */
export function Player({ player }: { player: Profile }) {
  const { t } = useLocale();
  const go = useGo();
  const others = playersOf(useProfiles((state) => state)).filter((profile) => profile.id !== player.id);
  return (
    <button
      type="button"
      className="home-player"
      aria-label={`${t(PLAYERS.title)} ${player.name || t(PLAYERS.guest)}`}
      onClick={(event) => void go(paths.players, { origin: event })}
    >
      <Avatar {...player.avatar} className="home-face" />
      <span className="home-player-name" dir="auto" lang={langOf(player.name)} data-asks={!player.name || undefined}>
        {player.name || t(PLAYERS.title)}
      </span>
      {others.length > 0 && (
        <span className="home-others">
          {others.slice(0, 2).map((other) => (
            <Avatar key={other.id} {...other.avatar} />
          ))}
        </span>
      )}
    </button>
  );
}

function Puff({ icon, label, isOff, onClick }: { icon: IconName; label: string; isOff?: boolean; onClick(): void }) {
  return (
    <Tooltip label={label} side="bottom" names>
      <button type="button" className="home-puff" aria-label={label} data-off={isOff || undefined} onClick={onClick}>
        <Icon name={icon} />
      </button>
    </Tooltip>
  );
}

/** Language, sound, accessibility and full screen: a small cloud of round puffs. */
export function Settings({ language = true }: { language?: boolean }) {
  const { platform, audio } = useApp();
  const { t } = useLocale();
  const { open } = usePanel();
  const [muted, setMuted] = useMuted();
  const isFull = useSignal(platform.fullscreen);
  // After a touch on the sound, the way to the rest of its settings shows for a moment.
  const [note, setNote] = useState(false);
  const timer = useRef(0);
  const later = () => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(false), 6000);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="home-settings" role="group" aria-label={t(K.settings)}>
      {language && <Puff icon="language" label={t(K.languages)} onClick={() => open('language')} />}
      <span
        className="home-sound"
        onFocus={() => clearTimeout(timer.current)}
        onBlur={(event: FocusEvent<HTMLElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget)) later();
        }}
      >
        <Puff
          icon={muted ? 'sound-off' : 'sound'}
          label={t(muted ? K.unmute : K.mute)}
          isOff={muted}
          onClick={() => {
            setMuted(!muted);
            if (muted) audio.sfx('correct');
            setNote(true);
            later();
          }}
        />
        {note && (
          <span className="home-note">
            <span role="status">{t(muted ? K.soundIsOff : K.soundIsOn)}</span>
            <button type="button" onClick={() => open('sound')}>
              <Icon name="settings" />
              {t(K.moreSound)}
            </button>
          </span>
        )}
      </span>
      <Puff icon="accessibility" label={t(K.access)} onClick={() => open('accessibility')} />
      {platform.fullscreen.supported && (
        <Puff icon={isFull ? 'fullscreen-exit' : 'fullscreen'} label={t(isFull ? K.leaveFullScreen : K.fullScreen)} onClick={() => void platform.fullscreen.set(!isFull).catch(() => {})} />
      )}
    </div>
  );
}

/** The way to everything that is not for children, and how this device is doing. */
export function GrownUps() {
  const { t } = useLocale();
  const go = useGo();
  return (
    <div className="home-grown-ups">
      <button type="button" className="home-tag" onClick={(event) => void go(paths.grownUps, { origin: event })}>
        <Icon name="settings" />
        {t(APP_INFO.forGrownUps)}
      </button>
      <Status />
    </div>
  );
}

/** Says honestly whether the app works without internet right now, and whether something new is there. */
function Status() {
  const app = useApp();
  const { t, n, lang } = useLocale();
  const go = useGo();
  const online = useSignal(app.platform.online);
  const ready = useSignal(app.platform.offlineReady);
  const { job, lastCheckedAt, offer } = useContent();
  const isNew = useNewPacks();
  const hasUpdate = offer?.updates.some((pack) => pack.compatible) ?? false;
  const share = job ? shareOf(job) : 0;

  const [icon, short, long] = online
    ? ready
      ? (['check', S.ready, S.readyText] as const)
      : (['online', S.online, S.onlineText] as const)
    : ready
      ? (['offline', S.offline, S.offlineText] as const)
      : (['offline', S.offline, S.lostText] as const);
  const percent = `${n(Math.round(share * 100))}%`;
  /** What to say about packs while none is waiting. */
  const calm = {
    library: lastCheckedAt ? `${t(PACKS_INFO.upToDate)}. ${t(PACKS_INFO.lastLooked, { date: dateText(lastCheckedAt, lang, { dateStyle: 'medium' }) })}` : t(PACKS_INFO.neverLooked),
    files: t(PACKS_INFO.noOnlineText),
    'new-version': `${t(PACKS_INFO.upToDate)}. ${t(PACKS_INFO.withNewVersion)}`,
  }[app.newPacks];

  return (
    <Popover
      side="top"
      align="start"
      label={t(S.status)}
      className="home-status-box"
      trigger={
        <button type="button" className="home-tag home-status" data-online={online || undefined} data-ready={ready || undefined}>
          <Icon name={icon} />
          {t(short)}
          {job ? <span className="home-tag-news">{job.status === 'downloading' ? percent : <Icon name="pause" title={t(PACKS.statePaused)} />}</span> : isNew ? <Icon name="star" title={t(PACKS.stateNew)} className="home-tag-star" /> : null}
        </button>
      }
    >
      {(close) => (
        <>
          <p>
            <Icon name={icon} />
            {t(long)}
          </p>
          {job ? (
            <>
              <ProgressBar label={t(APP.onTheWay)} value={job.totalBytes > 0 ? share : null} tone="leaf" />
              {job.status === 'downloading' ? (
                <Button icon="pause" onClick={() => void app.content.pause()}>
                  {t(PACKS.pause)}
                </Button>
              ) : (
                <Button icon="play" onClick={() => void app.content.resume().catch(() => {})}>
                  {t(PACKS.goOn)}
                </Button>
              )}
            </>
          ) : (
            <>
              <p>
                <Icon name={isNew ? 'star' : 'packs'} />
                {hasUpdate ? t(APP.newAdventures) : isNew ? t(PACKS_INFO.more) : calm}
              </p>
              <Button
                variant={isNew ? 'primary' : undefined}
                icon="packs"
                onClick={(event) => {
                  close();
                  void go(paths.packs, { origin: event });
                }}
              >
                {t(PACKS.title)}
              </Button>
            </>
          )}
        </>
      )}
    </Popover>
  );
}
