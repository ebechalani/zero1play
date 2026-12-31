// Something comes near: big, with its name, its voice and what there is to know about it.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Picture, usePress, type StageEnv } from '@zero1/engine-sdk';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { ballOf, Planet } from './Planet.tsx';
import type { SkyId, Topic } from './pools.ts';
import { SKY_WORDS, WIDTHS } from './sky.ts';
import { S } from './strings.ts';
import type { Tale } from './tales.ts';
import { Thing } from './Thing.tsx';

export interface CardProps {
  topic: Topic;
  id: string;
  tale: Tale;
  /** Where the thing stands: the card grows out of it. */
  from: DOMRect | null;
  env: StageEnv;
  isTelling: boolean;
  onAgain(): void;
  onClose(): void;
}

export function Card({ topic, id, tale, from, env, isTelling, onAgain, onClose }: CardProps) {
  const { t } = useLocale();
  const card = useRef<HTMLDivElement>(null);
  const press = usePress(onAgain);
  const away = usePress(onClose);

  const enter = useEffectEvent(() => {
    const box = card.current!;
    box.querySelector<HTMLElement>('.di-done')!.focus({ preventScroll: true });
    if (env.reducedMotion || !from) return;
    const to = box.getBoundingClientRect();
    const [x, y] = [from.x + from.width / 2 - to.x - to.width / 2, from.y + from.height / 2 - to.y - to.height / 2];
    box.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})`, opacity: 0.3 }, { opacity: 1, offset: 0.4 }, { transform: 'none' }], { duration: 420 / env.speed, easing: 'cubic-bezier(0.3, 1.25, 0.6, 1)' });
  });
  useLayoutEffect(() => enter(), []);

  const close = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || env.paused) return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  });
  useEffect(() => {
    addEventListener('keydown', close, true);
    return () => removeEventListener('keydown', close, true);
  }, []);

  return (
    <div className="di-near" role="dialog" aria-label={t(tale.name)}>
      <button type="button" className="di-away" tabIndex={-1} aria-hidden="true" {...away} />
      <div ref={card} className="di-card" data-topic={topic}>
        <button type="button" className="di-portrait" data-telling={isTelling || undefined} aria-label={`${t(tale.name)}. ${t(S.again)}`} {...press}>
          <span className="di-stagelight" />
          <span className="di-hero" data-beat={topic === 'music' || undefined}>
            <Thing topic={topic} id={id} resource={env.resource} turns={!env.reducedMotion} />
          </span>
          <span className="di-ear" aria-hidden="true">
            <Icon name="sound" />
          </span>
          {tale.call && <span className="di-balloon">{t(tale.call)}</span>}
        </button>
        <div className="di-story">
          <h2>{t(tale.name)}</h2>
          {tale.place && (
            <p className="di-where">
              <Icon name="map" />
              {t(tale.place)}
            </p>
          )}
          {topic === 'planets' && id !== 'earth' && <Compare id={id as SkyId} />}
          {tale.traits.length > 0 && (
            <ul className="di-traits">
              {tale.traits.map(({ key, words, iconId, color }) => (
                <li key={key}>
                  <span style={{ '--paint': color } as CSSProperties}>{iconId ? <Picture resource={env.resource(iconId)} alt="" /> : !color && <Icon name="star" />}</span>
                  {words}
                </li>
              ))}
            </ul>
          )}
          {tale.lines.map((line, i) => (
            <p key={i}>{t(line)}</p>
          ))}
        </div>
        <RoundButton icon="check" color="leaf" size="lg" sound={null} label={t(S.close)} className="di-done" onClick={onClose} />
      </div>
    </div>
  );
}

/** Height and biggest width of the picture that compares two balls. */
const VIEW = { height: 100, sun: 300 };

/** The Earth beside another ball, both in their true sizes. Only a part of the Sun fits into the picture. */
function Compare({ id }: { id: SkyId }) {
  const { t } = useLocale();
  const isSun = id === 'sun';
  const earth = isSun ? 4 : VIEW.height / Math.max(1, WIDTHS[id]);
  const ball = WIDTHS[id] * earth;
  // The edge of the Sun reaches into the picture, and the tiny Earth stands beside it.
  const [ballAt, earthAt] = isSun ? [190 - ball / 2, 246] : [ball / 2 + 4, ball + Math.max(26, earth / 2) + 22];
  const width = isSun ? VIEW.sun : earthAt + Math.max(26, earth / 2) + 4;
  const show = (which: SkyId, size: number, x: number) => {
    const box = size / ballOf(which);
    return (
      <svg x={x - box / 2} y={VIEW.height / 2 + 2 - box / 2} width={box} height={box} viewBox="0 0 100 100">
        <Planet id={which} isBare />
      </svg>
    );
  };
  return (
    <svg className="di-compare" viewBox={`0 0 ${width} ${VIEW.height + 26}`} style={{ aspectRatio: width / (VIEW.height + 26) }} role="img" aria-label={t(SKY_WORDS[`${id}Size`])}>
      {show(id, ball, ballAt)}
      {show('earth', earth, earthAt)}
      <text x={earthAt} y={Math.min(VIEW.height / 2 + earth / 2 + 20, VIEW.height + 20)} textAnchor="middle">
        {t(SKY_WORDS.earth)}
      </text>
    </svg>
  );
}
