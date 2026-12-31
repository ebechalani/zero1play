// "One pear weighs as much as two cherries": a small balance on a card, which stands still.
import type { CSSProperties } from 'react';
import { Picture, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Box } from './layout.ts';
import type { Fact } from './rounds.ts';
import { S } from './strings.ts';

/** Width of a card, compared with its height. */
const SHAPE = 1.9;

export function FactCards({ box, facts, env }: { box: Box; facts: readonly Fact[]; env: Pick<StageEnv, 'resource'> }) {
  const { t, n } = useLocale();
  const gap = Math.min(box.width, box.height) * 0.07;
  const cardIn = (width: number, height: number) => Math.min(width / SHAPE, height);
  const beside = cardIn((box.width - gap * (facts.length - 1)) / facts.length, box.height);
  const below = cardIn(box.width, (box.height - gap * (facts.length - 1)) / facts.length);
  return (
    <div className="scales-facts" data-column={below > beside || undefined} style={{ left: box.x, top: box.y, width: box.width, height: box.height, gap }}>
      {facts.map((fact) => {
        const [one, of] = [env.resource(fact.one), env.resource(fact.of)];
        const label = t(S.fact, { one: t(one?.name) || t(S.thing), count: n(fact.count), of: t(of?.name) || t(S.thing) });
        return (
          <div key={fact.one} className="scales-fact" role="img" aria-label={label} dir="ltr" style={{ '--h': `${Math.floor(Math.max(beside, below))}px` } as CSSProperties}>
            <span className="scales-fact-pan"><Picture resource={one} still alt="" /></span>
            <span className="scales-fact-pan" data-count={fact.count}>{Array.from({ length: fact.count }, (_, i) => <Picture key={i} resource={of} still alt="" />)}</span>
            <SmallBalance />
          </div>
        );
      })}
    </div>
  );
}

const SmallBalance = () => (
  <svg viewBox="0 0 190 34" aria-hidden>
    <path d="M88 10h14l8 20H80Z" fill="#14a596" />
    <rect x="40" y="6" width="110" height="7" rx="3.5" fill="#fbbf24" />
    <path d="M8 0h72c0 8-12 12-22 12H30C20 12 8 8 8 0ZM110 0h72c0 8-12 12-22 12h-28c-10 0-22-4-22-12Z" fill="#25c3b1" />
    <path d="M80 0c0 8-12 12-22 12H40c18 0 30-4 34-12ZM182 0c0 8-12 12-22 12h-18c18 0 30-4 34-12Z" fill="#0b8285" />
    <circle cx="95" cy="10" r="9" fill="#ff6b6b" />
    <path d="M90 10.5l3.5 3.5 6.5-7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="66" y="27" width="58" height="7" rx="3.5" fill="#0e8f86" />
  </svg>
);
