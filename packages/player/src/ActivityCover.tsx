import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { Icon, Img, type IconName } from '@zero1/art';
import { PICTURE_KINDS, usedResourceIds, withSnapshots, type Activity, type Library, type Resource } from '@zero1/core';
import { LibraryProvider, Picture, SceneBackdrop, useFileUrl, useLibrary } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import { defineStrings, useLocale, type Phrase } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { sceneFor } from './scene.ts';
import './cover.css';

/** The sign of every game engine. */
export const ENGINE_ICONS: Record<keyof typeof ENGINES, IconName> = {
  'drag-drop': 'drag',
  memory: 'layers',
  counting: 'score',
  'match-words': 'text-size',
  sorting: 'sort',
  pattern: 'repeat',
  'listen-select': 'sound',
  'robot-grid': 'robot',
};
/** What a grown-up calls each kind of game. The words come from the engines, and an administrator may choose others. */
const names = Object.entries(ENGINES).map(([id, { name }]) => [id, { en: '', fr: '', ar: '', ...name }] as const);
export const ENGINE_NAMES = defineStrings('engine', Object.fromEntries(names)) as Record<keyof typeof ENGINES, Phrase>;
export const engineIcon = (engineId: string): IconName => ENGINE_ICONS[engineId as keyof typeof ENGINES] ?? 'template';

export interface ActivityCoverProps {
  activity: Activity;
  /** Hides the small sign that tells which kind of game it is. */
  plain?: boolean;
  className?: string;
}

/**
 * A picture for an activity, made from its own scene and pictures. The arrangement
 * shows what to do: pairs of cards, baskets, a row that goes on, a shadow to fill.
 */
export function ActivityCover({ activity, plain = false, className }: ActivityCoverProps) {
  const shared = useLibrary();
  const library = useMemo(() => withSnapshots(shared, activity.snapshots), [shared, activity]);
  return (
    <LibraryProvider library={library}>
      <span className={cx('z1-cover', className)} data-engine={activity.engine.id} aria-hidden>
        {activity.thumbnail ? <OwnCover activity={activity} /> : <DrawnCover activity={activity} library={library} />}
        {!plain && (
          <span className="z1-cover-sign">
            <Icon name={engineIcon(activity.engine.id)} />
          </span>
        )}
      </span>
    </LibraryProvider>
  );
}

function OwnCover({ activity }: { activity: Activity }) {
  const { url } = useFileUrl(activity.thumbnail);
  return url ? <Img className="z1-cover-own" src={url} alt="" /> : null;
}

function DrawnCover({ activity, library }: { activity: Activity; library: Library }) {
  const scene = useMemo(() => sceneFor(activity, library, CORE_CHARACTER), [activity, library]);
  const pictures = useMemo(() => {
    const scenery = new Set([activity.scene.backgroundId, activity.scene.characterId]);
    return usedResourceIds(activity, ENGINES)
      .filter((id) => !scenery.has(id))
      .flatMap((id) => library.resource(id) ?? [])
      .filter((resource) => PICTURE_KINDS.includes(resource.kind) && (resource.image || resource.rig));
  }, [activity, library]);
  return (
    <SceneBackdrop resource={scene.background} className="z1-cover-scene">
      <span className="z1-cover-things">
        <Things engineId={activity.engine.id} pictures={pictures} config={activity.config} />
      </span>
    </SceneBackdrop>
  );
}

/** Stands on the covers of games where the child's own companion plays along. */
const CORE_CHARACTER = 'zero';

const Tile = ({ children, tilt = 0, className }: { children?: ReactNode; tilt?: number; className?: string }) => (
  <span className={cx('z1-cover-tile', className)} style={{ '--tilt': `${tilt}deg` } as CSSProperties}>
    {children}
  </span>
);

function Things({ engineId, pictures, config }: { engineId: string; pictures: Resource[]; config: Record<string, unknown> }) {
  const { n } = useLocale();
  const library = useLibrary();
  const [a, b = a, c = b] = pictures;
  const show = (resource: Resource | undefined, silhouette = false) => resource && <Picture resource={resource} silhouette={silhouette} still alt="" />;
  /** Lines stand for any written word. */
  const word = (
    <span className="z1-cover-text">
      <i />
      <i />
    </span>
  );
  const group = (count: number, leaving = false) => (
    <span className="z1-cover-group" data-count={count} data-leaving={leaving || undefined}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i}>{show(a)}</span>
      ))}
    </span>
  );
  switch (engineId) {
    case 'memory':
      return (
        <>
          <Tile tilt={-8}>{show(a)}</Tile>
          <Tile className="z1-cover-back" tilt={2} />
          <Tile tilt={9}>{config.pairing === 'word' ? word : show(a, config.pairing === 'shadow')}</Tile>
        </>
      );
    case 'drag-drop':
      return (
        <>
          <span className="z1-cover-thing">{show(a)}</span>
          <Icon name="forward" className="z1-cover-arrow" />
          <span className="z1-cover-hole">{config.mode === 'words' ? word : config.mode === 'pairs' ? show(b) : show(a, true)}</span>
        </>
      );
    case 'counting':
      return config.mode === 'add' ? (
        <>
          {group(2)}
          <Icon name="plus" className="z1-cover-arrow" />
          {group(1)}
        </>
      ) : config.mode === 'collect' ? (
        <>
          <Tile className="z1-cover-number">{n(3)}</Tile>
          <span className="z1-cover-basket">{show(a)}</span>
        </>
      ) : config.mode === 'subtract' ? (
        group(3, true)
      ) : (
        <>
          {group(3)}
          <Tile className="z1-cover-number">{n(3)}</Tile>
        </>
      );
    case 'match-words':
      return config.mode === 'word-to-picture' ? (
        <>
          <Tile className="z1-cover-word" tilt={-4}>
            {word}
          </Tile>
          <Tile tilt={5}>{show(a)}</Tile>
        </>
      ) : (
        <>
          <Tile tilt={-5}>{show(a)}</Tile>
          {config.mode === 'connect' && <span className="z1-cover-rope" />}
          <Tile className="z1-cover-word" tilt={4}>
            {word}
          </Tile>
        </>
      );
    case 'sorting': {
      const { baskets = [], items = [] } = config as { baskets?: { id: string; color: string }[]; items?: { resourceId: string; basketId: string }[] };
      return baskets.slice(0, 2).map(({ id, color }) => (
        <span key={id} className="z1-cover-basket" style={{ '--basket': color } as CSSProperties}>
          {show(pictures.find((picture) => items.some((item) => item.basketId === id && item.resourceId === picture.id)))}
        </span>
      ));
    }
    case 'pattern':
      return (
        <>
          <span className="z1-cover-thing">{show(a)}</span>
          <span className="z1-cover-thing">{show(b)}</span>
          <span className="z1-cover-thing">{show(a)}</span>
          <span className="z1-cover-hole z1-cover-ask" />
        </>
      );
    case 'listen-select':
      return (
        <>
          <span className="z1-cover-listen">
            <Icon name={config.prompt === 'sound' ? 'waveform' : 'sound'} />
          </span>
          <Tile tilt={5}>{show(b)}</Tile>
        </>
      );
    case 'robot-grid': {
      const { mode, robotId, goalId, levels = {} } = config as { mode?: string; robotId?: string | null; goalId?: string | null; levels?: Record<string, { repeat?: boolean }> };
      const command: IconName = mode === 'debug' ? 'bug' : Object.values(levels).some(({ repeat }) => repeat) ? 'repeat' : 'forward';
      const robot = library.resource(robotId ?? CORE_CHARACTER);
      const goal = library.resource(goalId ?? '');
      return (
        <span className="z1-cover-grid" dir="ltr">
          <i />
          <i />
          <i>{goal ? show(goal) : <Icon name="flag" />}</i>
          <i>{robot ? show(robot) : <Icon name="robot" />}</i>
          <i>
            <Icon name={command} />
          </i>
          <i />
        </span>
      );
    }
    default:
      return (
        <>
          {[a, b, c].map((resource, i) => (
            <span key={i} className="z1-cover-thing">
              {show(resource)}
            </span>
          ))}
        </>
      );
  }
}
