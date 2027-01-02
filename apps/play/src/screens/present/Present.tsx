import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { Icon, type IconName } from '@zero1/art';
import { hasLevels, type Difficulty, type PlayResult } from '@zero1/core';
import { CharacterView, LibraryProvider } from '@zero1/engine-sdk';
import { langOf, LEVEL_NAMES, LEVELS, useLocale } from '@zero1/i18n';
import { ActivityCover, LEVEL_LOOK, Player, type Game } from '@zero1/player';
import { useApp, usePlayLang, useSettings, useSignal } from '@zero1/runtime';
import { Button, EmptyState, Plate, Popover, Segmented, ToyButton } from '@zero1/ui';
import { useStore } from 'zustand';
import { useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { lessonSteps, useActivity, useLibraryContent, type LessonStep } from '../../parts/activities.ts';
import { useMuted, usePlayerSettings } from '../../parts/players.ts';
import { activeMember, addPoints, afterRound, backTo, drawTurn, NOBODY, passTurn, type Group, type Member } from './group.ts';
import { GroupDialog } from './GroupDialog.tsx';
import { POINTS, S } from './strings.ts';
import './present.css';

const SCALES = { normal: 1, large: 1.3, huge: 1.6 } as const;
type ScaleName = keyof typeof SCALES;

/** An activity or a whole lesson on the whiteboard. Nothing here changes a child's progress. */
export function Screen() {
  const { activityId, lessonId } = useParams();
  const app = useApp();
  const { t } = useLocale();
  const library = useLibraryContent();
  const single = useActivity(activityId ?? '');
  const goBack = useGoBack(paths.activities);
  const steps = useMemo(() => (lessonId ? lessonSteps(app, lessonId) : single ? [{ activity: single }] : []), [app, library, lessonId, single]);
  if (steps.length === 0) {
    return (
      <main className="grid h-full place-items-center bg-paper p-6">
        <EmptyState
          illustration={<Icon name="present" />}
          title={t(S.nothing)}
          text={t(S.nothingText)}
          action={<Button onClick={() => void goBack()}>{t(S.back)}</Button>}
        />
      </main>
    );
  }
  return (
    <LibraryProvider library={library}>
      <Presentation steps={steps} onLeave={() => void goBack()} />
    </LibraryProvider>
  );
}

function Presentation({ steps, onLeave }: { steps: LessonStep[]; onLeave(): void }) {
  const app = useApp();
  const { t } = useLocale();
  const lang = usePlayLang();
  const preferences = usePlayerSettings();
  const [muted, setMuted] = useMuted();
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const [scale, setScale] = useState<ScaleName>('large');
  /** Null as long as the level of the activity is right for the group. */
  const [level, setLevel] = useState<Difficulty | null>(null);
  const [group, setGroup] = useState<Group>(NOBODY);
  /** As the group was when this activity began. */
  const [before, setBefore] = useState<Group>(NOBODY);
  const [choosesGroup, setChoosesGroup] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [done, setDone] = useState(false);
  const { activity } = steps[Math.min(index, steps.length - 1)];

  // A whiteboard must not go dark in the middle of a lesson.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const hold = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((got) => (lock = got), () => {});
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => {
      document.removeEventListener('visibilitychange', hold);
      void lock?.release();
    };
  }, []);

  const start = (next: number) => {
    setIndex(next);
    setLevel(null);
    setRun((count) => count + 1);
    setDone(false);
    setBefore(group);
  };
  /** The points of earlier activities stay. */
  const resetPoints = () => setGroup((current) => backTo(before, current));
  const again = (wanted = level) => {
    resetPoints();
    setLevel(wanted);
    setRun((count) => count + 1);
    setDone(false);
  };
  const finish = (_result: PlayResult) => setDone(true);

  return (
    <div className="present" data-group={group.members.length > 0 || undefined} data-hidden={hidden || undefined}>
      {group.members.length > 0 && <GroupBar group={group} onChange={setGroup} />}
      <div className="present-game">
        <Player
          key={`${activity.id}:${activity.version}:${run}`}
          activity={activity}
          library={app.library}
          lang={lang}
          difficulty={level ?? activity.difficulty}
          companion="zero"
          settings={{ ...preferences, scale: SCALES[scale] }}
          muted={muted}
          onMuted={setMuted}
          relaxed
          onFinish={finish}
          onExit={onLeave}
          controls={(game) => (
            <Controls
              game={game}
              steps={steps}
              index={index}
              onActivity={start}
              onLeave={onLeave}
              onGroup={() => setChoosesGroup(true)}
              onRestart={resetPoints}
              levelled={hasLevels(activity, app.engines)}
              onLevel={again}
              onRound={(solved) => setGroup((current) => afterRound(current, solved))}
              scale={scale}
              onScale={setScale}
              hidden={hidden}
              onHidden={setHidden}
            />
          )}
          outro={
            done && (
              <Finale group={group}>
                {index + 1 < steps.length && (
                  <ToyButton size="xl" color="leaf" iconEnd="forward" onClick={() => start(index + 1)}>
                    {t(S.nextActivity)}
                  </ToyButton>
                )}
                <ToyButton size="lg" color="turquoise" icon="restart" onClick={() => again()}>
                  {t(S.restart)}
                </ToyButton>
                <ToyButton size="lg" color="white" icon="close" onClick={onLeave}>
                  {t(S.leave)}
                </ToyButton>
              </Finale>
            )
          }
        />
      </div>
      <GroupDialog
        open={choosesGroup}
        onClose={() => setChoosesGroup(false)}
        group={group}
        onChange={(chosen) => {
          setGroup(chosen);
          setBefore(chosen);
        }}
      />
    </div>
  );
}

interface ControlsProps {
  game: Game;
  steps: LessonStep[];
  index: number;
  onActivity(index: number): void;
  onLeave(): void;
  onGroup(): void;
  onRestart(): void;
  /** Another level changes something. */
  levelled: boolean;
  onLevel(level: Difficulty): void;
  /** A round is over. */
  onRound(solved: boolean): void;
  scale: ScaleName;
  onScale(scale: ScaleName): void;
  hidden: boolean;
  onHidden(hidden: boolean): void;
}

/** Everything a teacher needs, along the lower edge where everybody can reach it. */
function Controls({ game, steps, index, onActivity, onLeave, onGroup, onRestart, levelled, onLevel, onRound, scale, onScale, hidden, onHidden }: ControlsProps) {
  const { t, n } = useLocale();
  const { platform } = useApp();
  const fullscreen = useSignal(platform.fullscreen);
  const [muted, setMuted] = useMuted();
  const { phase, roundIndex, roundCount, roundSolved, hint } = useStore(game);
  const isOver = phase === 'finished';
  const isSolved = !isOver && (roundSolved || phase === 'answer');
  const hasNote = Boolean(t(steps[index]?.note));
  const [notesShown, setNotesShown] = useState(false);

  const next = () => {
    const { phase: now, roundIndex: at, roundSolved: isRight } = game.getState();
    if (now === 'finished') return;
    if (isRight || now === 'answer') {
      onRound(isRight);
      return game.next();
    }
    // Skipping a round is fine. Only the last one needs an end.
    if (at + 1 < roundCount) game.goTo(at + 1);
    else {
      game.showAnswer();
      game.next();
    }
  };
  const actions = {
    next,
    previous: () => game.goTo(game.getState().roundIndex - 1),
    hint: () => void game.help(),
    answer: () => game.showAnswer(),
    restart: () => {
      onRestart();
      game.restart();
    },
    hide: () => onHidden(!hidden),
    fullscreen: () => void platform.fullscreen.set(!fullscreen),
  };
  const latest = useRef(actions);
  latest.current = actions;
  // A key counts from the moment the game can be seen.
  useLayoutEffect(() => {
    // The keys of remote controls for presentations, and letters that are easy to remember.
    const keys: Record<string, keyof typeof actions> = {
      PageDown: 'next', n: 'next', PageUp: 'previous', p: 'previous', h: 'hint', a: 'answer', r: 'restart', f: 'fullscreen', c: 'hide',
    };
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, dialog');
      const action = keys[event.key];
      // A game that listens to letters has had its turn already.
      if (!action || typing || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      latest.current[action]();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  if (hidden) {
    return (
      <button type="button" className="present-show" aria-label={t(S.show)} onClick={() => onHidden(false)}>
        <Icon name="chevron-up" />
      </button>
    );
  }
  return (
    <div className="present-controls" role="toolbar" aria-label={t(S.controls)}>
      <div>
        <Control icon="close" label={t(S.leave)} onClick={onLeave} />
        {platform.fullscreen.supported && (
          <Control icon={fullscreen ? 'fullscreen-exit' : 'fullscreen'} label={t(fullscreen ? S.leaveFullscreen : S.fullscreen)} onClick={actions.fullscreen} />
        )}
        <Control icon={muted ? 'sound-off' : 'sound'} label={t(S.sound)} pressed={!muted} onClick={() => setMuted(!muted)} />
        <Popover label={t(S.bigger)} side="top" trigger={<Control icon="text-size" label={t(S.bigger)} />}>
          <Segmented<ScaleName>
            label={t(S.bigger)}
            value={scale}
            onChange={onScale}
            options={[
              { value: 'normal', label: t(S.normal) },
              { value: 'large', label: t(S.large) },
              { value: 'huge', label: t(S.huge) },
            ]}
          />
        </Popover>
      </div>
      <div>
        <Control icon="previous" label={t(S.previousRound)} disabled={isOver || roundIndex === 0} onClick={actions.previous} />
        <Control icon="hint" label={t(S.hint)} text={t(S.hint)} disabled={phase !== 'playing' || game.helps === 'none'} pressed={hint > 0 && phase === 'playing'} onClick={actions.hint} />
        <span className="present-round">{t(S.round, { n: n(roundIndex + 1), count: n(roundCount) })}</span>
        <Control icon="answer" label={t(S.answer)} text={t(S.answerShort)} disabled={phase !== 'playing' || game.helps !== 'answer'} onClick={actions.answer} />
        <Control icon="next" label={t(roundIndex + 1 < roundCount ? S.nextRound : S.finish)} disabled={isOver} call={isSolved} onClick={next} />
      </div>
      <div>
        <Control icon="restart" label={t(S.restart)} onClick={actions.restart} />
        {levelled && (
          <Popover label={t(S.level)} side="top" align="end" trigger={<Control icon={LEVEL_LOOK[game.difficulty].icon} label={t(S.level)} />}>
            <Segmented label={t(S.level)} value={String(game.difficulty)} onChange={(value) => onLevel(Number(value) as Difficulty)} options={LEVELS.map((each) => ({ value: String(each), label: t(LEVEL_NAMES[each]) }))} />
          </Popover>
        )}
        <Control icon="teams" label={t(S.group)} onClick={onGroup} />
        {(steps.length > 1 || hasNote) && (
          <Popover label={t(S.lesson)} side="top" align="end" trigger={<Control icon="lesson" label={t(hasNote ? S.lessonNote : S.lesson)} data-note={hasNote || undefined} />}>
            {(close) => (
              <>
                <ol className="present-lesson">
                  {steps.map(({ activity, note }, at) => (
                    <li key={`${at}:${activity.id}`}>
                      <button
                        type="button"
                        aria-current={at === index || undefined}
                        onClick={() => {
                          close();
                          onActivity(at);
                        }}
                      >
                        <ActivityCover activity={activity} plain className="present-cover" />
                        <span>
                          {n(at + 1)}. {t(activity.title)}
                          {at === index && <small>{t(S.now)}</small>}
                          {notesShown && t(note) && (
                            <span className="present-note" dir="auto">
                              {t(note)}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
                {steps.some(({ note }) => t(note)) && (
                  <Button size="sm" variant="quiet" icon={notesShown ? 'eye-off' : 'eye'} className="present-notes" onClick={() => setNotesShown(!notesShown)}>
                    {t(notesShown ? S.hideNotes : S.showNotes)}
                  </Button>
                )}
              </>
            )}
          </Popover>
        )}
        <Control icon="chevron-down" label={t(S.hide)} onClick={actions.hide} />
      </div>
    </div>
  );
}

interface ControlProps extends React.ComponentProps<'button'> {
  icon: IconName;
  label: string;
  /** Written below the icon. */
  text?: string;
  pressed?: boolean;
  /** Draws attention to what comes next. */
  call?: boolean;
}

function Control({ icon, label, text, pressed, call, ...rest }: ControlProps) {
  return (
    <button type="button" className="present-control" aria-label={label} title={label} aria-pressed={pressed} data-call={call || undefined} {...rest}>
      <Icon name={icon} />
      {text && <span>{text}</span>}
    </button>
  );
}

const memberStyle = (member: Member) => ({ '--member': member.color }) as CSSProperties;

/** Whose turn it is, and the points. */
function GroupBar({ group, onChange }: { group: Group; onChange(group: Group): void }) {
  const { t, tn } = useLocale();
  const active = activeMember(group);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const calm = document.documentElement.dataset.motion === 'reduced';
    list.current?.children[group.turn]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
  }, [group.turn]);
  return (
    <div className="present-group">
      <ul ref={list}>
        {group.members.map((member, at) => (
          <li key={member.id} style={memberStyle(member)} data-active={at === group.turn || undefined}>
            <button type="button" className="present-name" lang={langOf(member.name)} aria-pressed={at === group.turn} onClick={() => onChange({ ...group, turn: at })}>
              {member.name}
            </button>
            {group.scoring && (
              <span className="present-points">
                <button type="button" aria-label={t(S.minusPoint, { name: member.name })} disabled={member.points === 0} onClick={() => onChange(addPoints(group, member.id, -1))}>
                  <Icon name="minus" />
                </button>
                <b aria-label={tn(POINTS, member.points)}>
                  <Points value={member.points} />
                </b>
                <button type="button" aria-label={t(S.plusPoint, { name: member.name })} onClick={() => onChange(addPoints(group, member.id, 1))}>
                  <Icon name="plus" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        {active && t(S.turnOf, { name: active.name })}
      </p>
      <Control icon="turns" label={t(S.nextTurn)} onClick={() => onChange(passTurn(group))} />
      <Control icon="magic" label={t(S.drawTurn)} disabled={group.members.length < 2} onClick={() => onChange(drawTurn(group))} />
    </div>
  );
}

function Points({ value }: { value: number }) {
  const { n } = useLocale();
  return <>{n(value)}</>;
}

/** The end of an activity in front of the group. Everybody is praised; points are shown without places. */
function Finale({ group, children }: { group: Group; children: ReactNode }) {
  const { t, tn } = useLocale();
  const { reducedMotion } = usePlayerSettings();
  const muted = useSettings((settings) => settings.muted);
  const { audio } = useApp();
  useEffect(() => {
    if (!muted) audio.sfx('win');
    // Once, when the activity is over.
  }, []);
  return (
    <div className="present-finale" data-calm={reducedMotion || undefined}>
      <div className="present-friends">
        <CharacterView id="zero" expression="celebrating" />
        <CharacterView id="one" expression="celebrating" flip />
      </div>
      <Plate level={1} size="xl" color="yellow">
        {t(S.wellDone)}
      </Plate>
      {group.scoring && group.members.length > 0 && (
        <ul className="present-result">
          {group.members.map((member) => (
            <li key={member.id} style={memberStyle(member)}>
              <span lang={langOf(member.name)}>{member.name}</span>
              <b>{tn(POINTS, member.points)}</b>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-center gap-4">{children}</div>
    </div>
  );
}
