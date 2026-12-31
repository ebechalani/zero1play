import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useAudio } from '@zero1/audio';
import type { DialogueLine, DialogueScene, EndingScene, Expression, Mission } from '@zero1/core';
import { CharacterView, Picture, SceneBackdrop, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Plate, RoundButton, SpeechBubble } from '@zero1/ui';
import { useCelebration } from '../effects/Effects.tsx';
import { STORY } from '../texts.ts';
import { castAt, castOfAll, musicOf } from './cast.ts';
import './story.css';

interface PlaceProps {
  story: Mission;
  scene: DialogueScene | EndingScene;
  /** For the preview while somebody writes: silent until it is asked, and a part of a page. */
  quiet?: boolean;
  /** Something else happens in front of the scene now, for example presents. */
  over?: boolean;
  children: ReactNode;
}

/** Where a scene takes place, with its music. */
export function StoryPlace({ story, scene, quiet = false, over = false, children }: PlaceProps) {
  const library = useLibrary();
  const audio = useAudio();
  const { lang, dir } = useLocale();
  const { catalog } = library;
  const ownPlace = catalog.worlds.find(({ id }) => id === story.worldId)?.backgroundId;
  const background = [scene.backgroundId, ownPlace, 'bg-classroom'].map((id) => (id ? library.resource(id) : undefined)).find((found) => found !== undefined);
  const music = quiet ? null : musicOf(catalog, story.worldId, background?.id);
  useEffect(() => {
    if (!quiet) audio.music(music);
  }, [audio, music, quiet]);
  return (
    <div role={quiet ? 'group' : 'main'} className="story" lang={lang} dir={dir} data-quiet={quiet || undefined} data-over={over || undefined}>
      <SceneBackdrop key={background?.id} resource={background} className="story-scene">
        {children}
      </SceneBackdrop>
    </div>
  );
}

/** What the scene is about, floating between the friends. */
function Thing({ scene }: { scene: DialogueScene | EndingScene }) {
  const resource = useLibrary().resource(scene.propId ?? '');
  if (!resource) return null;
  return (
    <div className="story-thing">
      <Picture resource={resource} />
    </div>
  );
}

type Side = 'start' | 'end';

/** One of the two on stage. Whoever listens looks at whoever speaks. */
function Actor({ id, side, expression, speaking, talking = false }: { id: string; side: Side; expression: Expression; speaking: boolean; talking?: boolean }) {
  const { dir } = useLocale();
  const inwards = (side === 'start') === (dir === 'ltr') ? 1 : -1;
  return (
    <div className="story-actor" data-side={side} data-speaking={speaking || undefined}>
      <CharacterView id={id} expression={expression} talking={talking} flip={side === 'end'} look={speaking ? undefined : [inwards * 0.8, 0]} />
    </div>
  );
}

/** Says something aloud as soon as it appears. A preview waits until it is asked. */
function useSpoken({ text, voice }: Pick<DialogueLine, 'text' | 'voice'>, quiet: boolean) {
  const audio = useAudio();
  const library = useLibrary();
  const { spoken, lang } = useLocale();
  const [talking, setTalking] = useState(false);
  const turn = useRef(0);
  const speak = useCallback(async () => {
    const mine = ++turn.current;
    setTalking(true);
    const recording = voice[lang];
    const url = recording ? await library.fileUrl(recording).catch(() => null) : null;
    if (mine !== turn.current) return;
    await audio.say(spoken(text), lang, { recording: url });
    if (mine === turn.current) setTalking(false);
  }, [audio, library, spoken, lang, text, voice]);
  useEffect(() => {
    if (!quiet) void speak();
    return () => {
      turn.current++;
      audio.stopVoice();
      setTalking(false);
    };
  }, [audio, speak, quiet]);
  return { talking, speak: () => void speak() };
}

/** Long texts get smaller letters, so that everybody can still be seen. */
const sizeOf = (text: string) => ({ '--long': text.length > 150 ? 0.75 : text.length > 90 ? 0.86 : 1 }) as CSSProperties;

export interface DialogueViewProps {
  scene: DialogueScene;
  /** Which of its lines is being said. */
  index: number;
  onNext(): void;
  onLeave?(): void;
  quiet?: boolean;
}

/** Two friends talk. Children listen, read along, and go on when they are ready. */
export function DialogueView({ scene, index, onNext, onLeave, quiet = false }: DialogueViewProps) {
  const { t } = useLocale();
  const line = scene.lines[index] ?? scene.lines[scene.lines.length - 1];
  const { talking, speak } = useSpoken(line, quiet);
  const cast = useMemo(() => castAt(scene.lines, index), [scene.lines, index]);
  const side: Side = line.speaker === cast.start ? 'start' : 'end';
  const text = t(line.text);
  return (
    <>
      {onLeave && <RoundButton icon="back" label={t(STORY.leave)} color="white" className="story-leave" onClick={onLeave} />}
      {(['start', 'end'] as const).map((place) => {
        const id = cast[place];
        const speaking = place === side;
        return id && <Actor key={`${place} ${id}`} id={id} side={place} speaking={speaking} talking={talking && speaking} expression={speaking ? (line.expression as Expression) : 'idle'} />;
      })}
      <div className="story-front">
        <div className="story-words" data-side={side}>
          {/* The longest line decides how much room there is, so that nothing moves from one line to the next. */}
          {scene.lines.map((other, i) => (
            <span key={i} className="story-room" style={sizeOf(t(other.text))} aria-hidden>
              <SpeechBubble size="lg" tail="bottom" onListen={() => {}}>
                {t(other.text)}
              </SpeechBubble>
            </span>
          ))}
          {text !== '' && (
            <div key={index} className="story-line" style={sizeOf(text)}>
              <SpeechBubble size="lg" tail="bottom" live={!quiet} speaking={talking} onListen={speak}>
                {text}
              </SpeechBubble>
            </div>
          )}
        </div>
        <Thing scene={scene} />
      </div>
      <RoundButton key={`next-${index}`} icon="forward" size="xl" color="leaf" label={t(STORY.next)} className="story-next" autoFocus={!quiet} onClick={onNext} />
    </>
  );
}

export interface EndingViewProps {
  story: Mission;
  scene: EndingScene;
  quiet?: boolean;
  /** What can be done now. */
  children?: ReactNode;
}

/** The good end: two friends of the story celebrate and say goodbye. */
export function EndingView({ story, scene, quiet = false, children }: EndingViewProps) {
  const { t } = useLocale();
  const audio = useAudio();
  const effects = useCelebration();
  const { talking, speak } = useSpoken(scene, quiet);
  const { start, end } = useMemo(() => castOfAll(story.scenes.flatMap((one) => (one.type === 'dialogue' ? one.lines : []))), [story]);
  const text = t(scene.text);
  useEffect(() => {
    if (quiet) return;
    audio.sfx('win');
    effects.celebrate();
    // Once, when the story is over.
  }, []);
  return (
    <>
      <Actor id={start!} side="start" expression="celebrating" speaking />
      <Actor id={end!} side="end" expression="celebrating" speaking />
      <div className="story-front">
        <div className="story-goodbye" style={sizeOf(text)}>
          <Plate level={quiet ? 3 : 1} size="xl" color="yellow">
            {t(STORY.theEnd)}
          </Plate>
          {text !== '' && (
            <SpeechBubble size="lg" tail="none" live={!quiet} speaking={talking} onListen={speak}>
              {text}
            </SpeechBubble>
          )}
        </div>
        <Thing scene={scene} />
        {children && <div className="story-actions">{children}</div>}
      </div>
    </>
  );
}
