import { useState } from 'react';
import { Mascot } from '@zero1/art';
import { useLocale, YEARS_FROM } from '@zero1/i18n';
import { useApp, useContent, useSignal } from '@zero1/runtime';
import { Button, EmptyState, useToast } from '@zero1/ui';
import { useOpenFiles } from '../../app/importing.ts';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { usePlayer } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { DownloadBar, shareOf } from './DownloadBar.tsx';
import { PackBox } from './PackBox.tsx';
import { arrange, type ShelfPack } from './shelf.ts';
import { GAMES, K, S } from './strings.ts';
import './packs.css';

/** The shelf with all collections: what is here, what is new, and what comes from a USB stick. */
export function Screen() {
  const app = useApp();
  const { t, tn, n, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const open = useOpenFiles();
  usePlayer();
  useMusic('home');
  const state = useContent();
  const online = useSignal(app.platform.online);
  const [looking, setLooking] = useState(false);
  const { ready, available } = arrange(state, lang);
  const { job, offer, lastCheckedAt } = state;
  const { newPacks } = app;

  const look = async () => {
    setLooking(true);
    const found = await app.content.check().catch(() => null);
    setLooking(false);
    if (!found) toast.info(t(S.notReached), { message: t(S.notReachedText) });
    else if (found.updates.length + found.available.length === 0) toast.success(t(S.upToDate), { message: t(S.upToDateText) });
  };
  const fromFile = async () => {
    const opened = await open(await app.platform.pickFiles({ extensions: ['zero1pack', 'zero1'], multiple: true }));
    const last = opened.at(-1);
    if (last) void go(last.kind === 'pack' ? paths.pack(last.pack.id) : paths.activities);
  };

  const box = (pack: ShelfPack) => {
    const { summary } = pack;
    const [from, to] = summary.ageRange;
    return (
      <li key={pack.id}>
        <PackBox pack={pack} progress={job?.packIds.includes(pack.id) ? shareOf(job) : undefined} onOpen={(event) => void go(paths.pack(pack.id), { origin: event })} />
        <p className="pack-facts">
          <span>{tn(GAMES, summary.counts.activities)}</span>
          <span>{tn(YEARS_FROM, to, { from: n(from) })}</span>
        </p>
      </li>
    );
  };
  const tools = newPacks !== 'new-version' && (
    <div className="packs-tools">
      {newPacks === 'library' && (
        <Button size="lg" icon="refresh" loading={looking} onClick={() => void look()}>
          {t(S.look)}
        </Button>
      )}
      <Button size="lg" icon="usb" onClick={() => void fromFile()}>
        {t(S.fromFile)}
      </Button>
    </div>
  );
  /** What the shelf for new packs says while it is empty. */
  const nothing = {
    library: offer ? [S.upToDate, S.upToDateText] : [online ? S.neverLooked : S.offlineEmpty, S.notReachedText],
    files: [S.noOnline, S.noOnlineText],
    'new-version': [S.upToDate, S.withNewVersion],
  }[newPacks];
  const names = (job?.packIds ?? []).flatMap((id) => [...ready, ...available].find((pack) => pack.id === id)?.summary.name ?? []).map((name) => t(name));

  return (
    <main className="packs">
      <ScreenHead home title={t(K.title)} color="orange" onBack={(origin) => void go(paths.home, { origin, direction: 'out' })} />
      <div className="packs-room">
        {job && <DownloadBar job={job} names={names} />}
        <h2>{t(K.ready)}</h2>
        <ul className="packs-shelf">{ready.map(box)}</ul>
        <h2>{t(K.fresh)}</h2>
        {available.length > 0 ? (
          <>
            <ul className="packs-shelf">{available.map(box)}</ul>
            {tools}
          </>
        ) : (
          <EmptyState
            className="packs-empty"
            illustration={<Mascot who="one" expression={nothing[0] === S.upToDate ? 'happy' : 'explaining'} />}
            title={t(nothing[0])}
            text={t(nothing[1])}
            action={tools || undefined}
          />
        )}
        {lastCheckedAt && (
          <p className="packs-checked">
            {t(S.lastLooked, { date: new Date(lastCheckedAt).toLocaleString(lang === 'ar' ? 'ar-LB-u-nu-latn' : lang, { dateStyle: 'medium', timeStyle: 'short' }) })}
          </p>
        )}
      </div>
    </main>
  );
}
