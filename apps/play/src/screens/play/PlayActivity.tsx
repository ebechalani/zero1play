import { useRef, useState } from 'react';
import { canChangeLevel, chooseLevel, hasLevels, isFree, scoreSession, starsByLevel, stepLevel, type Activity, type Difficulty, type KeptPicture, type PlayResult, type Profile, type Reward } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Completion, Player } from '@zero1/player';
import { useApp, usePlayLang } from '@zero1/runtime';
import { useToast } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMuted, usePlayer, usePlayerSettings } from '../../parts/players.ts';
import { RewardPicture } from '../../parts/RewardPicture.tsx';
import { rewardText, useOpened } from '../../parts/rewards.ts';
import { S } from './strings.ts';

/** Longer than this no end of a game waits for the album. Milliseconds. */
const PATIENCE = 3000;

/** What the child got for a game. */
interface Prize {
  level: Difficulty;
  stars: number | null;
  rewards: Reward[];
  /** The world whose certificate was won with this game. */
  certificate: string | null;
}

export interface PlayActivityProps {
  activity: Activity;
  /** Words for the way back. */
  back: string;
  onBack(): void;
  /** What comes next. */
  next?: { activity: Activity; onPlay(): void } | null;
  /** Takes over when the game is done, for example to go on with a story. The usual celebration is skipped. */
  onDone?(result: PlayResult, rewards: Reward[]): void;
}

/** Plays an activity as the active child: at the right level, from where it stopped, with stars and rewards at the end. */
export function PlayActivity(props: PlayActivityProps) {
  const player = usePlayer();
  /** The level is null as long as the app may find the right one. */
  const [{ run, level }, setRun] = useState<{ run: number; level: Difficulty | null }>({ run: 0, level: null });
  if (!player) return null;
  const { id, version } = props.activity;
  return <Run key={`${player.id}:${id}:${version}:${run}`} {...props} player={player} level={level} onAgain={(wanted) => setRun({ run: run + 1, level: wanted ?? null })} />;
}

interface RunProps extends PlayActivityProps {
  player: Profile;
  /** What the child has chosen. */
  level: Difficulty | null;
  onAgain(level?: Difficulty): void;
}

function Run({ activity, back, onBack, next, onDone, player, level, onAgain }: RunProps) {
  const app = useApp();
  const { t } = useLocale();
  const toast = useToast();
  const go = useGo();
  const opened = useOpened();
  const lang = usePlayLang();
  const settings = usePlayerSettings();
  const [muted, setMuted] = useMuted();
  const isFreePlay = isFree(activity, app.engines);
  const mayChange = canChangeLevel(activity, player, isFreePlay);
  const mayChoose = mayChange && hasLevels(activity, app.engines);
  const [difficulty] = useState(() => level ?? chooseLevel({ activity, attempts: app.progress.getState().attempts, profile: player, isFree: isFreePlay }).difficulty);
  const [resume] = useState(() => {
    const begun = level === null ? app.progress.session(activity.id) : null;
    // A grown-up may have chosen another level since then, and that always wins.
    return begun && (mayChange || begun.difficulty === difficulty) ? begun : null;
  });
  const [stars] = useState(() => starsByLevel(app.progress.getState().attempts, activity.id));
  const [prize, setPrize] = useState<Prize | null>(null);
  /** What every play has brought, by its beginning. It is stored before the cheering and shown after it. */
  const [kept] = useState(() => new Map<string, ReturnType<typeof app.progress.finish>>());
  const keep = (result: PlayResult) => {
    const outcome = kept.get(result.startedAt) ?? app.progress.finish(result, lang);
    kept.set(result.startedAt, outcome);
    return outcome;
  };
  /** What was painted, on its way into the album. */
  const pictures = useRef<Promise<boolean>[]>([]);
  const keepPicture = (made: Promise<KeptPicture>) => {
    const saved = made.then((picture) => app.pictures.keep(picture, activity.id, player.id)).then(
      (kept) => kept !== null,
      (error: unknown) => {
        // The game goes on, and nothing older was given up for it.
        console.error('A picture could not be kept.', error);
        toast.error(t(S.notKept), { message: t(S.notKeptText) });
        return false;
      },
    );
    pictures.current.push(saved);
    return saved;
  };

  /** Once more at another level. Free play has no end that would be kept, so its level is kept at once. */
  const playAt = (wanted: Difficulty) => {
    if (isFreePlay) app.profiles.update(player.id, ({ freeLevels }) => ({ freeLevels: { ...freeLevels, [activity.id]: wanted } })).catch((error: unknown) => console.error('The level could not be kept.', error));
    onAgain(wanted);
  };

  const finish = async (result: PlayResult) => {
    const counts = activity.rules.scoring === 'stars';
    let [rewards, certificate]: [Reward[], string | null] = [[], null];
    try {
      const outcome = await keep(result);
      if (outcome) ({ rewards, certificate } = outcome);
    } catch (error) {
      // The child has earned the celebration all the same. A grown-up learns what is wrong.
      console.error('A finished game could not be saved.', error);
      toast.error(t(S.notSaved), { message: t(S.notSavedText) });
    }
    // The frames stand on the end page from its beginning, so no button moves away from a finger. Only a picture that takes very long comes later.
    await Promise.race([Promise.all(pictures.current), new Promise((goOn) => setTimeout(goOn, PATIENCE))]);
    if (onDone) onDone(result, rewards);
    else setPrize({ level: result.difficulty, stars: counts ? scoreSession(result, activity.rules).stars : null, rewards, certificate });
  };

  return (
    <Player
      activity={activity}
      library={app.library}
      lang={lang}
      difficulty={difficulty}
      companion={player.companion}
      settings={settings}
      resume={resume}
      muted={muted}
      onMuted={setMuted}
      onProgress={(snapshot) => {
        const kept = snapshot ? app.progress.saveSession(snapshot) : app.progress.dropSession(activity.id);
        kept.catch((error: unknown) => console.error('What is kept of a game for later could not be changed.', error));
      }}
      onPlayed={(result) => {
        // Whoever stays until the end hears of a failure there.
        keep(result).catch((error: unknown) => console.error('A finished game could not be saved.', error));
      }}
      onKeep={keepPicture}
      onFinish={(result) => void finish(result)}
      levels={
        mayChoose
          ? {
              stars,
              onChoose: (wanted) => {
                // The game that was begun is not continued at another level.
                app.progress.dropSession(activity.id).catch((error: unknown) => console.error('An old game could not be forgotten.', error));
                playAt(wanted);
              },
            }
          : null
      }
      onExit={(snapshot) => {
        if (snapshot) void app.progress.saveSession(snapshot).catch(() => {});
        onBack();
      }}
      outro={
        prize && (
          <Completion
            stars={prize.stars}
            rewards={prize.rewards.map((reward) => ({ ...reward, description: rewardText(reward, player), picture: <RewardPicture reward={reward} /> }))}
            onOpen={opened}
            next={next && { title: next.activity.title, onPlay: next.onPlay }}
            onCertificate={prize.certificate ? () => void go(paths.certificate(prize.certificate!, paths.world(prize.certificate!)), { replace: true }) : undefined}
            onAgain={() => onAgain()}
            higher={mayChoose && prize.level < 3 && (prize.stars ?? 3) >= 2 ? { level: stepLevel(prize.level, 1), onPlay: () => playAt(stepLevel(prize.level, 1)) } : null}
            onBack={onBack}
            back={back}
          />
        )
      }
    />
  );
}
