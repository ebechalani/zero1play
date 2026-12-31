// The calm half of the game: everything waits to be touched, comes near and tells about itself.
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { Book } from './Book.tsx';
import { Card } from './Card.tsx';
import { secondOf, type DiscoverConfig, type LookRound } from './logic.ts';
import { Meadow, PaintedFence, SolarSystem, WorldMap, type PlaceProps } from './Places.tsx';
import type { Topic } from './pools.ts';
import { S } from './strings.ts';
import { taleOf } from './tales.ts';
import { useTelling } from './telling.ts';
import { Trail } from './Trail.tsx';

const PLACES: Record<Exclude<Topic, 'words'>, (props: PlaceProps) => ReactNode> = { pictures: Meadow, planets: SolarSystem, music: WorldMap, colours: PaintedFence };

interface Opened {
  id: string;
  from: DOMRect | null;
}

export function Look({ config, round: { topic, things, tells }, env, api }: StageProps<DiscoverConfig, LookRound>) {
  const locale = useLocale();
  const { t, spoken } = locale;
  const place = useRef<HTMLDivElement>(null);
  const room = useStageSize(place);
  const telling = useTelling(env, api);
  const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState<Opened | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const isDone = useRef(false);

  // The Sun shines anyway, and nobody would see that it glows.
  const waiting = things.filter((id) => !visited.has(id));
  const next = waiting.find((id) => id !== 'sun') ?? waiting[0];
  const isWhole = waiting.length === 0;
  const isActive = !env.paused && !env.reveal;
  const isHelped = env.hint > hintsUsed && !isWhole;
  const nameOf = (id: string) => taleOf(topic, id, tells, env, locale).name;

  const tell = (id: string) => {
    const thing = env.resource(id);
    const { name, call, lines, traits } = taleOf(topic, id, tells, env, locale);
    void telling.tell(
      () => (thing ? api.sayResource(thing) : api.say(spoken(name))),
      ...(topic === 'music' ? [telling.tune(id)] : []),
      ...(thing?.sounds.length ? [() => api.playSound(thing)] : []),
      ...(call ? [() => api.say(spoken(call))] : []),
      ...traits.map((trait) => () => api.say(trait.spoken)),
      ...lines.map((line) => () => api.say(spoken(line))),
    );
  };
  const visit = (id: string) => {
    if (!visited.has(id)) setVisited(new Set([...visited, id]));
    setHintsUsed(env.hint);
  };
  const come = (id: string, button: HTMLElement) => {
    if (!isActive) return;
    api.sfx(topic === 'colours' ? 'drop' : 'open');
    setOpen({ id, from: button.getBoundingClientRect() });
    visit(id);
    tell(id);
  };
  const leave = () => {
    if (!open || !isActive) return;
    telling.stop();
    api.sfx('close');
    setOpen(null);
    // Whoever plays with keys goes on where they were.
    place.current?.querySelector<HTMLElement>(`[data-thing="${open.id}"]`)?.focus({ preventScroll: true });
    void api.say(isWhole ? spoken(S.allSeen) : '');
  };
  const goOn = () => {
    if (!isActive || isDone.current) return;
    if (!isWhole) return showNext();
    isDone.current = true;
    telling.stop();
    api.attempt({ question: 'look', correct: true });
    api.complete();
  };

  const showNext = useEffectEvent(() => {
    if (next === undefined) return;
    const one = place.current?.querySelector<HTMLElement>(`[data-thing="${next}"]`);
    if (!env.reducedMotion) one?.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 900 / env.speed, easing: 'ease-in-out' });
    api.announce(t(S.try, { name: t(nameOf(next)) }));
    if (topic !== 'words') void api.say(spoken(S.try, { name: spoken(nameOf(next)) }));
  });
  useEffect(() => {
    if (env.hint > 0) showNext();
  }, [env.hint]);

  if (topic === 'words') {
    return <Book things={things} second={secondOf(config, env.lang)} visited={visited} onVisit={visit} onEnd={goOn} telling={telling} env={env} api={api} isHelped={env.hint > hintsUsed} />;
  }
  const Place = PLACES[topic];
  return (
    <div className="di-stage" data-topic={topic} data-near={open !== null || undefined} onKeyDown={open ? undefined : walkWithArrows}>
      <div ref={place} className="di-place" dir="ltr" role="group" aria-label={t(S.things)}>
        {room.width > 0 && <Place topic={topic} things={things} visited={visited} next={next} isHelped={isHelped} room={room} env={env} isBehind={open !== null} onOpen={come} />}
      </div>
      <Trail things={things} visited={visited} isWhole={isWhole && open === null} onNext={goOn} />
      {open && <Card key={open.id} topic={topic} id={open.id} tale={taleOf(topic, open.id, tells, env, locale)} from={open.from} env={env} isTelling={telling.isTelling} onAgain={() => isActive && tell(open.id)} onClose={leave} />}
    </div>
  );
}
