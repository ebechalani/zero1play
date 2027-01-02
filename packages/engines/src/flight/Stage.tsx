import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useScene, useStageSize, type Size, type StageProps } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { Backdrop } from './Backdrop.tsx';
import { CloudDrawing } from './CloudDrawing.tsx';
import { Craft } from './Craft.tsx';
import { Flags } from './Flags.tsx';
import './flight.css';
import { landOf } from './Lands.tsx';
import { planSky, type Spot } from './layout.ts';
import type { FlightConfig, FlightRound, Sign } from './logic.ts';
import { S } from './strings.ts';
import { useFlight } from './useFlight.ts';
import { useSteering } from './useSteering.ts';

type Props = StageProps<FlightConfig, FlightRound>;

export function Stage(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useStageSize(ref);
  return (
    <div ref={ref} className="fl-stage">
      {size.width > 0 && <Sky {...props} size={size} />}
    </div>
  );
}

function Sky({ round, roundIndex, env, api, size }: Props & { size: Size }) {
  const t = useT();
  const { dark } = useScene();
  const ref = useRef<HTMLDivElement>(null);
  // A row of numbers grows to the right everywhere. Letters are read as they are written.
  const isRtl = env.dir === 'rtl' && typeof round.signs[0] === 'string';
  const sky = useMemo(() => planSky(size, round, { isRtl, scale: env.scale }), [size, round, isRtl, env.scale]);
  const { world, gone, from, mood, isOver, isPlaying, write, craft, askedFor, showOff, cloudRef } = useFlight(round, sky, env, api);
  const [splash, setSplash] = useState<Spot | null>(null);
  const { flyTo, handlers } = useSteering(ref, world, isPlaying, { sfx: api.sfx, onSky: setSplash, onCraft: showOff });

  // Whoever chooses clouds with keys goes on with the first one of the next wave.
  const wave = useRef(world.wave);
  const hadFocus = useRef(false);
  useLayoutEffect(() => {
    if (wave.current === world.wave) return;
    wave.current = world.wave;
    if (hadFocus.current && document.activeElement === document.body) ref.current!.querySelector<HTMLElement>('.fl-cloud')?.focus({ preventScroll: true });
  });

  const land = landOf(roundIndex, env.difficulty);
  // Every hint is for one sign: the first names it, and the second lets its cloud glow. After that the child looks again.
  const isNamed = env.hint > 0 && askedFor === world.next;
  const isHelped = env.reveal || (isNamed && env.hint >= 2);
  // Later rounds wait a little before they glow, and do not write down what the child can work out.
  const guide = isHelped || (round.guide && roundIndex === 0) ? 'now' : round.guide ? 'late' : undefined;
  const showsNext = isHelped || isNamed || (round.guide && (roundIndex === 0 || round.rule === null));
  const box = { width: sky.cloud.width, height: sky.cloud.height };
  const at = ({ x, y }: Spot) => ({ left: x - sky.cloud.width / 2, top: y - sky.cloud.height / 2 });
  const lengthOf = (sign: Sign) => ({ '--digits': [...write(sign)].length }) as React.CSSProperties;
  const look = (waveOf: number, id: number) => waveOf * 3 + id * 5 + round.seed;

  return (
    <div
      ref={ref}
      className="fl-sky"
      dir="ltr"
      role="group"
      aria-label={t(S.sky)}
      data-land={land}
      data-night={dark || land === 'town' || undefined}
      data-still={world.isStill || undefined}
      data-paused={!isPlaying || undefined}
      data-held={env.held || undefined}
      style={{ '--cloud': `${sky.cloud.height}px`, '--time': `${1 / env.speed}s` } as React.CSSProperties}
      {...handlers}
      onFocus={({ target }) => void (hadFocus.current = target.matches('.fl-cloud:focus-visible'))}
      onPointerDownCapture={() => void (hadFocus.current = false)}
    >
      <Backdrop size={size} land={land} sunTop={Math.max(...sky.flags.map(({ y }) => y)) + sky.flag.height + size.height * 0.02} speed={env.speed} />
      {splash && !env.reducedMotion && <i key={`${splash.x}/${splash.y}`} className="fl-splash" style={{ left: splash.x, top: splash.y }} />}
      {!env.reducedMotion &&
        gone?.clouds.map((cloud) => (
          <span key={`${gone.wave}-${cloud.id}`} className="fl-gone" data-burst={cloud.id === gone.burst || undefined} style={{ ...box, ...at(cloud) }}>
            {cloud.id === gone.burst ? Array.from({ length: 7 }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />) : <CloudDrawing id={`fl-gone-${cloud.id}`} look={look(gone.wave, cloud.id)} />}
          </span>
        ))}
      {world.clouds.map(({ id, sign, isRight, isPuffed }) => (
        <button
          key={`${world.wave}-${id}`}
          ref={cloudRef(id)}
          type="button"
          className="fl-cloud"
          data-guide={isRight ? guide : undefined}
          data-puffed={isPuffed || undefined}
          data-right={isRight || undefined}
          aria-label={isPuffed ? t(S.puffed, { sign: write(sign) }) : write(sign)}
          style={{ ...box, ...lengthOf(sign) }}
          onClick={() => flyTo(id)}
        >
          <span className="fl-cloud-body">
            <CloudDrawing id={`fl-cloud-${id}`} look={look(world.wave, id)} />
            <b>{write(sign)}</b>
          </span>
        </button>
      ))}
      <Flags round={round} sky={sky} next={world.next} showsNext={showsNext} from={env.reducedMotion ? null : from} write={write} />
      <div ref={craft} className="fl-craft" data-craft={round.craft} style={{ ...sky.craft, transformOrigin: `${sky.nose.x * 60}% 50%` }}>
        <div className="fl-craft-body" data-finale={(isOver && !env.reveal && !env.reducedMotion) || undefined} data-low={world.plane.y > size.height * 0.55 || undefined}>
          <Craft craft={round.craft} friend={env.friend} expression={mood} still={env.reducedMotion} />
        </div>
      </div>
    </div>
  );
}
