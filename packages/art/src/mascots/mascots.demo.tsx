/** Workbench pages for the mascots and the logo. Development only. */
import type { Expression } from '@zero1/core';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Drawing } from '../image.tsx';
import { appIconSvg } from './logo.ts';
import { Logo } from './Logo.tsx';
import { Mascot } from './Mascot.tsx';
import { POSES } from './poses.ts';
import { mascotSvg } from './static.ts';

const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const WHO = ['zero', 'one'] as const;
const EXPRESSIONS = Object.keys(POSES.zero) as Expression[];
const row: CSSProperties = { display: 'flex', alignItems: 'flex-end', gap: 28 };

/** All ten expressions of both robots. */
export function Poses() {
  return (
    <main style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px 8px', padding: 16 }}>
      {WHO.flatMap((who) =>
        EXPRESSIONS.map((expression) => (
          <figure key={who + expression} style={{ margin: 0, textAlign: 'center' }}>
            <Mascot who={who} expression={expression} title={`${who} ${expression}`} style={{ width: '100%', maxWidth: 270 }} />
            <figcaption style={{ fontSize: 15 }}>{expression}</figcaption>
          </figure>
        )),
      )}
    </main>
  );
}

/** From a list icon to a full-size companion, and the silhouettes: a 0 and a 1. */
export function Sizes() {
  return (
    <main style={{ padding: 24, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
      {WHO.map((who) => (
        <section key={who} style={{ display: 'grid', gap: 20 }}>
          <div style={row}>
            {[48, 96, 200].map((size) => (
              <Mascot key={size} who={who} expression={size === 200 ? 'waving' : 'idle'} style={{ width: size }} />
            ))}
            {[48, 96].map((size) => (
              <Drawing key={size} svg={mascotSvg(who)} style={{ width: size, filter: 'brightness(0)' }} />
            ))}
          </div>
          <Mascot who={who} style={{ width: 420 }} />
        </section>
      ))}
    </main>
  );
}

/** The logo on paper and on colour, and the app icon from the store to a browser tab. */
export function Brand() {
  const Card = ({ background, children }: { background: string; children: ReactNode }) => (
    <div style={{ background, borderRadius: 32, padding: 40, display: 'grid', placeItems: 'center', gap: 28 }}>{children}</div>
  );
  return (
    <main style={{ padding: 24, display: 'grid', gap: 24, width: 1500 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <Card background="var(--color-paper, #FFFCF5)">
          <Logo style={{ width: 600 }} />
          <Logo style={{ width: 160 }} />
        </Card>
        <Card background="#2563EB">
          <Logo sticker style={{ width: 600 }} />
          <Logo sticker style={{ width: 160 }} />
        </Card>
      </div>
      <div style={{ ...row, gap: 40 }}>
        <Drawing svg={appIconSvg()} style={{ width: 1024, borderRadius: 230 }} />
        <div style={{ display: 'grid', gap: 32, justifyItems: 'start' }}>
          <Drawing svg={appIconSvg()} style={{ width: 128, borderRadius: '50%' }} />
          <Drawing svg={appIconSvg({ rounded: true })} style={{ width: 128 }} />
          <Drawing svg={appIconSvg({ rounded: true })} style={{ width: 64 }} />
          <Drawing svg={appIconSvg({ rounded: true })} style={{ width: 32 }} />
        </div>
      </div>
    </main>
  );
}

/** Walks through every expression, to judge how one melts into the next. Options: `list=idle,happy` and `every=2200`. */
export function Show() {
  const list = (params.get('list')?.split(',') as Expression[] | undefined) ?? [...EXPRESSIONS];
  const every = Number(params.get('every') ?? 2200);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((s) => s + 1), every);
    return () => clearInterval(timer);
  }, [every]);
  const expression = list[step % list.length];
  return (
    <main style={{ padding: 24, textAlign: 'center' }}>
      <Mascot who="zero" expression={expression} style={{ width: 420 }} />
      <Mascot who="one" expression={expression} flip style={{ width: 420 }} />
      <p style={{ fontSize: 24 }}>{expression}</p>
    </main>
  );
}
