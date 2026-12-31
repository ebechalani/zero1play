// Something comes near: big, with its name, its voice and what there is to know about it.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Picture, usePress, type StageEnv } from '@zero1/engine-sdk';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import type { Tale } from './tales.ts';
import { BALL, Planet } from './Planet.tsx';
import type { SkyId, Topic } from './pools.ts';
import { WIDTHS, SKY_WORDS } from './sky.ts';
import { S } from './strings.ts';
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
              <Icon name="pin" />
              {t(tale.place)}
            </p>
          )}
          {topic === 'planets' && id !== 'earth' && <Compare id={id as SkyId} />}
          {tale.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          {tale.traits.length > 0 && (
            <ul className="di-traits">
              {tale.traits.map(({ key, words, iconId, color }) => (
                <li key={key}>
                  <span style={{ '--paint': color } as CSSProperties}>{iconId && env.resource(iconId) && <Picture resource={env.resource(iconId)} alt="" />}</span>
                  {words}
                </li>
              ))}
            </ul>
          )}
        </div>
        <RoundButton icon="check" color="leaf" size="lg" sound={null} label={t(S.close)} className="di-done" onClick={onClose} />
      </div>
    </div>
  );
}

/** The Earth beside another ball, both in their true sizes. Only a part of the Sun fits into the picture. */
export function Compare({ id }: { id: SkyId }) {
  const { t } = useLocale();
  const [high, long] = [100, 300];
  const width = WIDTHS[id];
  const isSun = id === 'sun';
  const unit = isSun ? 3 : high / Math.max(1, width);
  const [ball, earth] = [isSun ? 109 * unit : width * unit, unit];
  // Tiny balls would touch the words, so everything stands on one line.
  const at = (which: SkyId, size: number, x: number) => {
    const box = size / BALL[which];
    return { size: box, x: x - box / 2, y: high / 2 - box / 2 };
  };
  const [one, other] = [at('earth', earth, isSun ? 246 : Math.max(26, earth / 2)), at(id, ball, isSun ? 40 : Math.max(26, earth / 2) + Math.max(30, earth / 2 + 14) + ball / 2)];
  return (
    <svg className="di-compare" viewBox={`0 0 ${isSun ? long : Math.max(190, other.x + other.size)} ${high + 26}`} role="img" aria-label={t(SKY_WORDS[`${id}Size`])}>
      <defs>
        <clipPath id="di-frame">
          <rect width={long} height={high + 26} rx="16" />
        </clipPath>
      </defs>
      <g clipPath="url(#di-frame)">
        <foreignPlanet />
      </g>
      <Ball id={id} {...other} />
      <Ball id="earth" {...one} />
      <text x={isSun ? 246 : Math.max(26, earth / 2)} y={high + 20} textAnchor="middle">{t(SKY_WORDS.earth)}</text>
    </svg>
  );
}
const Ball = ({ id, x, y, size }: { id: SkyId; x: number; y: number; size: number }) => (
  <svg x={x} y={y} width={size} height={size} viewBox="0 0 100 100">
    <Planet id={id} />
  </svg>
);
