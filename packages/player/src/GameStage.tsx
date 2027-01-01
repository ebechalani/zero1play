import { use, useEffect, useMemo, useRef, useState } from 'react';
import { type Activity, type KeptPicture, type Library, type LocalizedText, type Resource, type Theme } from '@zero1/core';
import type { AudioEngine } from '@zero1/audio';
import { holdClock, type EngineView, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { loadEngineView } from '@zero1/engines/views.ts';
import { useLocale } from '@zero1/i18n';
import { useStore } from 'zustand';
import type { Companion } from './companion.ts';
import type { Effects } from './effects/Effects.tsx';
import { hasOwnWords } from './game.ts';
import { sleepy } from './quiet.ts';
import type { Game } from './session.ts';

/** How somebody prefers to play. */
export interface PlayerSettings {
  tapMode: boolean;
  reducedMotion: boolean;
  speed: number;
  showWords: boolean;
  /** Bigger pieces for a whiteboard. 1 is normal. */
  scale?: number;
}

const views = new Map<string, Promise<EngineView>>();
/** Every engine is its own small download, kept once it is there. */
export function engineView(id: string): Promise<EngineView> {
  let view = views.get(id);
  if (!view) {
    view = loadEngineView(id as Parameters<typeof loadEngineView>[0]);
    view.catch(() => views.delete(id));
    views.set(id, view);
  }
  return view;
}

export interface GameStageProps {
  game: Game;
  activity: Activity;
  library: Library;
  audio: AudioEngine;
  companion: Companion;
  effects: Effects;
  settings: PlayerSettings;
  theme: Theme | null;
  /** The character who acts in the game while the companion talks. */
  friend: string;
  /** Told about every answer that counted. `isQuiet`: the game says itself how it went, so nobody else remarks on it. */
  onAnswer?(outcome: 'first-try' | 'correct' | 'retry', isQuiet: boolean): void;
  /** The game has a second question in this round. */
  onAsk(question: LocalizedText): void;
  /** Told about everything the child has made. */
  onKeep(picture: KeptPicture | Promise<KeptPicture>): void;
}

/** Runs the current round of a game: gives the engine what it needs to know and to do. */
export function GameStage({ game, activity, library, audio, companion, effects, settings, theme, friend, onAnswer, onAsk, onKeep }: GameStageProps) {
  const { Stage } = use(engineView(activity.engine.id));
  const { lang, dir, numerals, spoken } = useLocale();
  const { run, roundIndex, roundCount, hint, phase, paused } = useStore(game);
  const [announcement, setAnnouncement] = useState('');
  const latest = useRef({ onAnswer, onAsk, onKeep });
  latest.current = { onAnswer, onAsk, onKeep };
  const { tapMode, reducedMotion, speed, showWords, scale = 1 } = settings;

  useEffect(() => (paused ? holdClock() : undefined), [paused]);
  // Behind an open menu nobody plays. What some games still show there makes no sound.
  const sounds = useMemo(() => sleepy(audio, () => !game.getState().paused), [audio, game]);

  const env = useMemo<StageEnv>(
    () => ({
      lang, dir, numerals, theme, friend, scale, speed, reducedMotion, tapMode, showWords, hint,
      difficulty: game.difficulty,
      catalog: library.catalog,
      resource: (id) => library.resource(id),
      reveal: phase === 'answer',
      paused: paused || phase !== 'playing',
      held: paused,
      ownWords: hasOwnWords(activity, lang),
    }),
    [lang, dir, numerals, theme, friend, scale, speed, reducedMotion, tapMode, showWords, hint, activity, game, library, phase, paused],
  );

  const api = useMemo<StageApi>(
    () => ({
      attempt(report) {
        const outcome = game.attempt(report);
        if (outcome === 'ignored') return;
        if (!report.quiet) {
          audio.sfx(outcome === 'retry' ? 'retry' : 'correct');
          companion.react(outcome === 'retry' ? 'encouraging' : 'happy', 1300);
        }
        latest.current.onAnswer?.(outcome, report.quiet === true);
      },
      markSolved: () => game.markSolved(),
      complete: () => game.complete(),
      say: (text) => companion.say(spoken(text as LocalizedText)),
      ask: (question) => latest.current.onAsk(question),
      sayResource: (resource: Resource) => companion.say(spoken(resource.name), resource.audio[lang]),
      playSound: ({ sounds }) => (sounds.length > 0 ? companion.play(sounds[0]) : Promise.resolve(false)),
      sfx: (name) => sounds.sfx(name),
      note: (pitch, options) => sounds.note(pitch, options),
      sparkle: (target) => effects.sparkle(target),
      mascot: (expression, ms) => companion.react(expression, ms),
      // The same words twice in a row would not be read out again without a difference.
      announce: (text) => setAnnouncement((before) => (before === text ? `${text}\u00A0` : text)),
      keep: (picture) => latest.current.onKeep(picture),
    }),
    [game, audio, sounds, companion, spoken, lang, library, effects],
  );

  return (
    <>
      <div key={`${run}-${roundIndex}`} className="zp-round">
        <Stage config={game.config} round={game.rounds()[roundIndex]} roundIndex={roundIndex} roundCount={roundCount} env={env} api={api} />
      </div>
      <p className="sr-only" aria-live="assertive">
        {announcement}
      </p>
    </>
  );
}
