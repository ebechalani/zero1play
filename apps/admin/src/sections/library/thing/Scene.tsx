import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '@zero1/art';
import { zBackdrop, type Backdrop, type Resource } from '@zero1/core';
import { CharacterView, SceneBackdrop } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, ColorSwatches, Panel, Toggle } from '@zero1/ui';
import { sizeProblem } from '../media.ts';
import { SizeHint } from '../SizeHint.tsx';
import { EmptyPicture } from './Slot.tsx';
import { S } from './strings.ts';
import { useFilePlace } from './useFilePlace.tsx';
import { usePicture, type Change } from './usePicture.ts';
import { usePictureFacts } from './usePictureFacts.ts';

const HIGHEST = 0.4;
const inside = (ground: number) => Math.round(Math.min(1, Math.max(HIGHEST, ground)) * 1000) / 1000;
/** The screens on which it will be seen. A tall one shows only the middle of the picture. */
const SCREENS = [
  { name: S.wide, ratio: '16 / 9' },
  { name: S.tablet, ratio: '4 / 3' },
  { name: S.phone, ratio: '9 / 16' },
];

/** A background with somebody standing in it, so that one sees where the ground is. */
export function Scene({ data, onChange }: { data: Resource; onChange: Change }) {
  const { t } = useLocale();
  const { replace, putSmaller } = usePicture(data, onChange);
  const { image } = data;
  const facts = usePictureFacts(image);
  const backdrop = data.backdrop ?? zBackdrop.parse({});
  const change = (part: Partial<Backdrop>) => onChange({ backdrop: { ...backdrop, ...part } });
  const place = useFilePlace('image', t(S.replacePicture), replace);
  if (!image) {
    return (
      <Panel title={t(S.scene)}>
        <EmptyPicture icon="background" onFile={replace} />
      </Panel>
    );
  }
  const problem = sizeProblem(image, data.kind);
  return (
    <Panel title={t(S.scene)} description={t(S.sceneText)}>
      <div className="library-scene" style={{ aspectRatio: `${image.width ?? 16} / ${image.height ?? 9}` }} {...place.drop}>
        <SceneBackdrop resource={{ ...data, backdrop }}>
          <span className="library-standing">
            <CharacterView id="zero" still />
          </span>
          <span className="library-standing" data-end>
            <CharacterView id="one" still />
          </span>
          <strong className="library-scene-text">{t(S.sample)}</strong>
        </SceneBackdrop>
        <GroundLine value={backdrop.ground} onChange={(ground) => change({ ground })} />
      </div>
      <div className="library-screens">
        {SCREENS.map(({ name, ratio }) => (
          <figure key={name.id}>
            <span style={{ aspectRatio: ratio }}>
              <SceneBackdrop resource={{ ...data, backdrop }}>
                <span className="library-standing" data-middle>
                  <CharacterView id="zero" still />
                </span>
              </SceneBackdrop>
            </span>
            <figcaption>{t(name)}</figcaption>
          </figure>
        ))}
      </div>
      <Toggle row label={t(S.isDark)} help={t(S.isDarkHelp)} checked={backdrop.dark} onChange={(dark) => change({ dark })} />
      {facts && facts.isDark !== backdrop.dark && (
        <p className="library-hint" data-warning>
          <Icon name="warning" />
          <span>{t(facts.isDark ? S.looksDark : S.looksLight)}</span>
          <Button size="sm" onClick={() => change({ dark: facts.isDark })}>
            {t(S.switchIt)}
          </Button>
        </p>
      )}
      <div>
        <ColorSwatches label={t(S.sky)} help={t(S.skyHelp)} custom value={backdrop.sky} onChange={(sky) => change({ sky })} />
        {facts && facts.sky.toLowerCase() !== backdrop.sky.toLowerCase() && (
          <Button size="sm" variant="quiet" onClick={() => change({ sky: facts.sky })}>
            <span className="library-sky" style={{ background: facts.sky }} />
            {t(S.skyFromPicture)}
          </Button>
        )}
      </div>
      <div className="library-looks-notes">
        {problem && <SizeHint file={image} kind={data.kind} problem={problem} onSmaller={putSmaller} />}
        <p className="library-hint">
          <Icon name="info" />
          <span>{t(S.ownCopies)}</span>
          <Button size="sm" icon="upload" loading={place.isBusy} onClick={place.choose}>
            {t(S.replacePicture)}
          </Button>
        </p>
        {place.input}
      </div>
    </Panel>
  );
}

const KEYS: Partial<Record<string, number>> = { ArrowUp: -0.01, ArrowDown: 0.01, PageUp: -0.05, PageDown: 0.05 };

/** The line that feet stand on. It follows the finger, and the arrow keys. */
function GroundLine({ value, onChange }: { value: number; onChange(ground: number): void }) {
  const { t, n } = useLocale();
  const line = useRef<HTMLDivElement>(null);
  const follow = (event: PointerEvent) => {
    const { top, height } = line.current!.parentElement!.getBoundingClientRect();
    onChange(inside((event.clientY - top) / height));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = KEYS[event.key];
    const next = event.key === 'Home' ? HIGHEST : event.key === 'End' ? 1 : step && value + step;
    if (next === undefined) return;
    event.preventDefault();
    onChange(inside(next));
  };
  const percent = Math.round(value * 100);
  return (
    <div
      ref={line}
      role="slider"
      tabIndex={0}
      className="library-ground"
      aria-label={t(S.groundLine)}
      aria-orientation="vertical"
      aria-valuemin={HIGHEST * 100}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${n(percent)} %`}
      style={{ '--at': `${value * 100}%` } as CSSProperties}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && follow(event)}
      onMouseDown={(event) => {
        // Otherwise, Safari marks the texts around the line while it is pulled.
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
      }}
    >
      <span>
        <Icon name="drag" />
        {t(S.groundLine)}
      </span>
    </div>
  );
}
