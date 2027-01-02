import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { changeScene, hasText, LANG_INFO, leadTo, pickText, placeBeside, type Activity, type EndingScene, type GameScene, type MissionScene, type Resource, type ResourceKind } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, IconButton, LocalizedField, TextArea } from '@zero1/ui';
import { AgesField } from '../editor/AgesField.tsx';
import { PresentField } from '../editor/PresentField.tsx';
import { S as E } from '../editor/strings.ts';
import { VoiceRecorder } from '../editor/VoiceRecorder.tsx';
import { useSceneName, useStory } from './context.ts';
import { KINDS } from './Face.tsx';
import { Lines, MOST_LETTERS, withText } from './Lines.tsx';
import { Stage } from './Stage.tsx';
import { S } from './strings.ts';

export interface DeskProps {
  onShift(step: -1 | 1): void;
  onRemove(id: string): void;
  /** Adds a way for children who found a game hard, with somebody who helps. */
  onHelp(gameId: string): void;
  /** Back to the map, where both do not fit beside each other. */
  onClose?(): void;
  /** More about a game, for example a button to change it. */
  gameActions?(activity: Activity): ReactNode;
  /** More about the whole story. */
  about?: ReactNode;
}

const canHaveThings: readonly ResourceKind[] = ['object', 'animal', 'shape', 'number', 'letter', 'flag', 'symbol', 'character'];

/** Everything about the open scene: how it looks, what is said, what is played, and what else belongs to it. */
export function Desk({ onShift, onRemove, onHelp, onClose, gameActions, about }: DeskProps) {
  const { story, selected, tryFrom } = useStory();
  const { t } = useLocale();
  const scene = story.scenes.find(({ id }) => id === selected);
  const title = useRef<HTMLHeadingElement>(null);
  // On a phone the card that was pressed is gone now, and the keyboard with it.
  useEffect(() => void (document.activeElement === document.body && onClose && title.current?.focus({ preventScroll: true })), []);
  const head = scene ? KINDS[scene.type] : ({ name: S.about, icon: 'lesson' } satisfies { name: unknown; icon: IconName });
  return (
    <section className="st-desk" aria-label={t(S.scene)}>
      <header className="st-head">
        {onClose && <IconButton icon="back" label={t(S.toMap)} onClick={onClose} />}
        <h2 ref={title} tabIndex={-1}>
          <Icon name={head.icon} />
          {t(head.name)}
        </h2>
        {scene && (
          <>
            <IconButton icon="play" size="sm" label={t(S.tryFrom)} onClick={() => tryFrom(scene.id)} />
            <IconButton icon="arrow-up" size="sm" label={t(S.earlier)} keys="Alt+↑" disabled={!placeBeside(story, scene.id, -1)} onClick={() => onShift(-1)} />
            <IconButton icon="arrow-down" size="sm" label={t(S.later)} keys="Alt+↓" disabled={!placeBeside(story, scene.id, 1)} onClick={() => onShift(1)} />
            <IconButton icon="trash" size="sm" label={t(S.remove)} disabled={story.scenes.length === 1} onClick={() => onRemove(scene.id)} />
          </>
        )}
      </header>
      <Stage />
      <div className="st-fields" key={selected}>
        {!scene ? (
          <About>{about}</About>
        ) : scene.type === 'activity' ? (
          <Game scene={scene} onHelp={onHelp} actions={gameActions} />
        ) : (
          <>
            <Scenery scene={scene} />
            {scene.type === 'dialogue' ? <Lines scene={scene} /> : <Ending scene={scene} />}
          </>
        )}
      </div>
    </section>
  );
}

/** Where a scene happens, and what stands on its stage. */
function Scenery({ scene }: { scene: Exclude<MissionScene, GameScene> }) {
  const { story, change, pick } = useStory();
  const library = useLibrary();
  const { t } = useLocale();
  const { backgroundId, propId } = scene;
  const set = (part: { backgroundId?: string | null; propId?: string | null }) => change((now) => changeScene(now, scene.id, (one) => (one.type === 'activity' ? one : { ...one, ...part })));
  const usual = library.catalog.worlds.find(({ id }) => id === story.worldId)?.backgroundId ?? 'bg-classroom';
  const choose = async (key: 'backgroundId' | 'propId') => {
    const chosen = await pick(
      key === 'backgroundId' ? { title: E.chooseBackground, kinds: ['background'], max: 1, selected: backgroundId ? [backgroundId] : [] } : { title: S.chooseThing, kinds: canHaveThings, max: 1, selected: propId ? [propId] : [] },
    );
    if (chosen) set({ [key]: chosen[0] });
  };
  return (
    <div className="st-scenery">
      <Choice label={t(E.background)} resource={library.resource(backgroundId ?? usual)} name={backgroundId ? undefined : t(S.noBackground)} wide onChoose={() => void choose('backgroundId')} onClear={backgroundId ? () => set({ backgroundId: null }) : undefined} />
      <Choice label={t(S.thing)} resource={library.resource(propId ?? '')} name={propId ? undefined : t(S.noThing)} onChoose={() => void choose('propId')} onClear={propId ? () => set({ propId: null }) : undefined} />
    </div>
  );
}

function Choice({ label, resource, name, wide = false, onChoose, onClear }: { label: string; resource: Resource | undefined; name?: string; wide?: boolean; onChoose(): void; onClear?(): void }) {
  const { t } = useLocale();
  return (
    <div className="st-choice" data-wide={wide || undefined}>
      <button type="button" onClick={onChoose}>
        <span className="st-choice-picture">{resource ? <Picture resource={resource} still alt="" /> : <Icon name="plus" />}</span>
        <span className="st-choice-words">
          <small>{label}</small>
          <strong>{name ?? t(resource?.name)}</strong>
        </span>
      </button>
      {onClear && <IconButton icon="close" size="sm" label={t(S.takeAway)} onClick={onClear} />}
    </div>
  );
}

function Game({ scene, onHelp, actions }: { scene: GameScene; onHelp(id: string): void; actions?(activity: Activity): ReactNode }) {
  const { story, change, select, activityOf, pickGames } = useStory();
  const { t, n } = useLocale();
  const nameOf = useSceneName();
  const activity = activityOf(scene.activityId);
  const hard = scene.nextIfHard ? story.scenes.find(({ id }) => id === scene.nextIfHard) : undefined;
  const exchange = async () => {
    const chosen = await pickGames(true);
    if (chosen) change((now) => changeScene(now, scene.id, (one) => (one.type === 'activity' ? { ...one, activityId: chosen[0] } : one)));
  };
  return (
    <>
      <div className="st-game">
        <strong>{activity ? t(activity.title) : t(S.gone)}</strong>
        <div>
          <Button size="sm" icon="refresh" onClick={() => void exchange()}>
            {t(S.takeOther)}
          </Button>
          {activity && actions?.(activity)}
        </div>
      </div>
      <section className="st-hard">
        <h3>
          <Icon name="branch" />
          {t(S.hard)}
        </h3>
        <p>{t(S.hardText)}</p>
        {hard ? (
          <div className="st-hard-way">
            <button type="button" className="st-hard-target" onClick={() => select(hard.id, 'card')}>
              <Icon name={KINDS[hard.type].icon} />
              <span dir="auto">{nameOf(hard)}</span>
            </button>
            <Button size="sm" variant="quiet" icon="link-off" onClick={() => change((now) => leadTo(now, { from: scene.id, way: 'hard' }, null))}>
              {t(S.cut)}
            </Button>
          </div>
        ) : (
          <Button size="sm" icon="hint" onClick={() => onHelp(scene.id)}>
            {t(S.helper)}
          </Button>
        )}
        {activity && <p className="ed-note">{t(S.hardWhen, { share: n(Math.round(activity.rules.passAccuracy * 100)) })}</p>}
      </section>
    </>
  );
}

function Ending({ scene }: { scene: EndingScene }) {
  const { change, lang, takeFocus } = useStory();
  const { t } = useLocale();
  const field = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (takeFocus('words')) field.current?.querySelector('textarea')?.focus();
  });
  const set = (part: Partial<EndingScene>, kind?: string) => change((now) => changeScene(now, scene.id, (one) => (one.type === 'ending' ? { ...one, ...part } : one)), kind);
  return (
    <>
      <div ref={field} className="st-last-words">
        <TextArea
          label={t(S.lastWords)}
          lang={lang}
          dir={LANG_INFO[lang].dir}
          rows={2}
          maxLength={MOST_LETTERS}
          placeholder={pickText(scene.text, lang)}
          value={scene.text[lang] ?? ''}
          onChange={(text) => set({ text: withText(scene.text, lang, text) }, `end:${scene.id}:${lang}`)}
        />
        {(hasText(scene.text, lang) || scene.voice[lang]) && <VoiceRecorder key={lang} value={scene.voice[lang]} onChange={(file) => change((now) => changeScene(now, scene.id, (one) => (one.type === 'ending' ? { ...one, voice: { ...one.voice, [lang]: file } } : one)))} />}
      </div>
      <PresentField help={t(S.presentHelp)} value={scene.rewardId} onChange={(rewardId) => set({ rewardId })} />
    </>
  );
}

/** What the story is called, what it is about and for whom it is. */
function About({ children }: { children: ReactNode }) {
  const { story, change, lang, setLang, takeFocus } = useStory();
  const { t } = useLocale();
  const fields = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (takeFocus('words')) fields.current?.querySelector('input')?.focus();
  });
  const [tip] = useState(story.scenes.length < 4);
  return (
    <div ref={fields} className="st-about">
      {tip && (
        <p className="st-tip">
          <Icon name="hint" />
          {t(S.howTo)}
        </p>
      )}
      <LocalizedField label={t(S.title)} value={story.title} onChange={(title) => change((now) => ({ ...now, title }), `title:${lang}`)} lang={lang} onLang={setLang} maxLength={80} />
      <LocalizedField
        multiline
        rows={2}
        optional
        label={t(S.description)}
        help={t(S.descriptionHelp)}
        value={story.description}
        onChange={(description) => change((now) => ({ ...now, description }), `description:${lang}`)}
        lang={lang}
        onLang={setLang}
        maxLength={300}
      />
      <AgesField value={story.ageRange} onChange={(ageRange) => change((now) => ({ ...now, ageRange }))} />
      {children}
    </div>
  );
}
