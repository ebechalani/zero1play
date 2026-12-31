// One picture of everything that can be discovered, whatever it is.
import type { CSSProperties } from 'react';
import { Picture, type StageEnv } from '@zero1/engine-sdk';
import { Instrument } from './Instrument.tsx';
import { Planet } from './Planet.tsx';
import { COLOURS, type ColourId, type InstrumentId, type SkyId, type Topic } from './pools.ts';
import { Sign } from './Sign.tsx';

export interface ThingProps {
  topic: Topic;
  id: string;
  resource: StageEnv['resource'];
  /** Planets turn. */
  turns?: boolean;
}

export function Thing({ topic, id, resource, turns }: ThingProps) {
  if (topic === 'planets') return <Planet id={id as SkyId} turns={turns} className="di-drawing" />;
  if (topic === 'music') return <Instrument id={id as InstrumentId} className="di-drawing" />;
  if (topic === 'colours') return <Splash id={id as ColourId} />;
  return <Picture resource={resource(id)} alt="" />;
}

/** A big blot of paint, with the thing that the colour is named after. */
export function Splash({ id }: { id: ColourId }) {
  return (
    <span className="di-splash" style={{ '--paint': COLOURS[id] } as CSSProperties}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 6c12-4 15 8 24 9s15 4 14 14 10 14 8 25-12 9-13 19-9 17-19 13-11 9-21 9-9-11-19-11-14-9-11-18S2 54 4 43s14-9 15-19 9-12 17-11S42 9 50 6Z" fill="var(--paint)" />
        <path d="M91 40c4 6 6 9 5 14-2 11-12 9-13 19s-9 17-19 13-11 9-21 9-9-11-19-11c14 2 24-1 34-6 16-6 30-18 33-38Z" fill="#1E2A5A" opacity="0.16" />
        <path d="M22 28c3-7 8-10 15-10" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
        <circle cx="93" cy="16" r="4.5" fill="var(--paint)" />
        <circle cx="8" cy="86" r="5.5" fill="var(--paint)" />
      </svg>
      <span className="di-badge">
        <Sign id={id} />
      </span>
    </span>
  );
}
