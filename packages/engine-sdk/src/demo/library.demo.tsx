import { useState, type ReactNode } from 'react';
import { EXPRESSIONS, type Expression } from '@zero1/core';
import { demoFile, demoResource, text } from '../harness/demoContent.ts';
import { CharacterView } from '../library/CharacterView.tsx';
import { Picture, type PictureProps } from '../library/Picture.tsx';
import { SceneBackdrop, useScene } from '../library/SceneBackdrop.tsx';
import { DemoFrame, useResource } from './frame.tsx';

const at = (t: number, y: number) => ({ t, s: [100, y, 0], i: { x: 0.6, y: 1 }, o: { x: 0.3, y: 0 } });
const still = (k: number | number[]) => ({ a: 0, k });
/** A small Lottie file: a ball that bounces. */
const BALL = {
  v: '5.7.0', fr: 30, ip: 0, op: 30, w: 200, h: 200, nm: 'ball', ddd: 0, assets: [],
  layers: [{
    ddd: 0, ind: 1, ty: 4, nm: 'ball', sr: 1, ao: 0, ip: 0, op: 30, st: 0, bm: 0,
    ks: { o: still(100), r: still(0), a: still([0, 0, 0]), s: still([100, 100, 100]), p: { a: 1, k: [at(0, 140), at(15, 60), at(30, 140)] } },
    shapes: [{
      ty: 'gr', nm: 'g',
      it: [
        { ty: 'el', nm: 'e', p: still([0, 0]), s: still([90, 90]) },
        { ty: 'fl', nm: 'f', c: still([1, 0.42, 0.42, 1]), o: still(100), r: 1 },
        { ty: 'tr', p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100) },
      ],
    }],
  }],
};

const EXTRA = [
  demoResource({ id: 'lost', name: text('Helicopter', 'Hélicoptère', 'مِرْوَحِيَّةٌ'), image: demoFile('/art/objects/there-is-no-such-picture.svg') }),
  demoResource({ id: 'wide', name: text('Wide picture', 'Image large', 'صُورَةٌ عَرِيضَةٌ'), image: demoFile('/art/backgrounds/bg-beach.svg', { width: 1600, height: 900 }) }),
  demoResource({
    id: 'ball', name: text('Ball', 'Balle', 'كُرَةٌ'), image: demoFile('/art/objects/orange.svg'),
    animation: demoFile(`data:application/json,${encodeURIComponent(JSON.stringify(BALL))}`, { mime: 'application/json' }),
  }),
  demoResource({
    id: 'leo', kind: 'character', category: 'characters', name: text('Leo', 'Léo', 'لِيُو'),
    image: demoFile('/art/objects/lion.svg'), expressions: { surprised: demoFile('/art/objects/tiger.svg') },
  }),
];

function Cell({ label, id, size = 'w-32', ...picture }: { label: string; id: string; size?: string } & Partial<PictureProps>) {
  return (
    <Labelled label={label}>
      <Picture resource={useResource(id)} className={size} {...picture} />
    </Labelled>
  );
}

const Labelled = ({ label, children }: { label: string; children: ReactNode }) => (
  <figure className="flex flex-col items-center gap-2 rounded-3xl bg-white p-4 shadow-soft">
    <div className="flex h-36 w-36 items-center justify-center">{children}</div>
    <figcaption className="text-sm text-ink-3">{label}</figcaption>
  </figure>
);

export function Pictures() {
  return (
    <DemoFrame extra={EXTRA} className="flex min-h-screen flex-wrap content-start gap-4 bg-sky p-6">
      <Cell label="picture" id="apple" />
      <Cell label="silhouette" id="apple" silhouette />
      <Cell label="silhouette" id="elephant" silhouette />
      <Cell label="number" id="number-5" />
      <Cell label="letter" id="letter-ar-ba" />
      <Cell label="16:9" id="wide" />
      <Cell label="animation" id="ball" />
      <Cell label="animation, still" id="ball" still />
      <Cell label="file is missing" id="lost" />
      <Cell label="file is missing, small" id="lost" size="w-16" />
      <Cell label="resource is missing" id="nobody-knows" />
    </DemoFrame>
  );
}

const Switch = ({ onClick, children }: { onClick(): void; children: ReactNode }) => (
  <button type="button" className="rounded-full bg-white px-4 py-2" onClick={onClick}>
    {children}
  </button>
);

export function Characters() {
  const [look, setLook] = useState<[number, number]>([0, 0]);
  const [talking, setTalking] = useState(false);
  const [expression, setExpression] = useState<Expression>('idle');
  return (
    <DemoFrame extra={EXTRA}>
      <p className="mb-4 flex gap-3">
        <Switch onClick={() => setTalking(!talking)}>talk</Switch>
        {([-1, 0, 1] as const).map((x) => (
          <Switch key={x} onClick={() => setLook([x, 0])}>look {x}</Switch>
        ))}
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-6">
        {EXPRESSIONS.map((each) => (
          <figure key={each}>
            <div className="flex w-52 items-end border-b-2 border-slate">
              <CharacterView id="leo" expression={each} look={look} talking={talking} className="w-24" title="Leo" />
              <CharacterView id="zero" expression={each} look={look} talking={talking} className="w-24" />
            </div>
            <figcaption className="text-sm">{each}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-8 flex items-end gap-4">
        <CharacterView id="leo" expression={expression} className="w-32" />
        <CharacterView id="nobody" className="w-32" />
        {(['idle', 'happy', 'surprised'] as const).map((to) => (
          <Switch key={to} onClick={() => setExpression(to)}>{to}</Switch>
        ))}
      </div>
    </DemoFrame>
  );
}

function OnTheGround() {
  const { ground, dark } = useScene();
  return (
    <>
      <CharacterView id="one" className="w-24" style={{ position: 'absolute', insetInlineStart: '25%', bottom: `calc(100% - ${ground}px)` }} />
      <p className={`absolute start-4 top-3 ${dark ? 'text-white' : ''}`}>{dark ? 'dark' : 'light'}, ground at {ground}</p>
    </>
  );
}

const SCENES = ['bg-beach', 'bg-space', 'bg-classroom'];
const BOXES = [[480, 270], [200, 360], [420, 180]];

const Scene = ({ id, width, height }: { id: string; width: number; height: number }) => (
  <SceneBackdrop resource={useResource(id)} className="rounded-3xl" style={{ width, height }}>
    <OnTheGround />
  </SceneBackdrop>
);

export function Scenes() {
  return (
    <DemoFrame className="flex flex-wrap items-start gap-4 p-4">
      {SCENES.flatMap((id) => BOXES.map(([width, height]) => <Scene key={`${id}${width}`} {...{ id, width, height }} />))}
      <Scene id="not-there" width={300} height={180} />
    </DemoFrame>
  );
}
