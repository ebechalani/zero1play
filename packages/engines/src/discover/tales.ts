// What a card shows and tells about one thing, whatever the topic is.
import type { StageEnv } from '@zero1/engine-sdk';
import type { Locale, Translatable } from '@zero1/i18n';
import { tellOf } from './facts.ts';
import { MUSIC_WORDS } from './orchestra.ts';
import { PAINT_WORDS } from './paints.ts';
import { CALLS, type ColourId, type InstrumentId, type SkyId, type Topic } from './pools.ts';
import { SKY_WORDS } from './sky.ts';

export function wordOf(topic: Topic, id: string, resource: StageEnv['resource']): Translatable {
  if (topic === 'planets') return SKY_WORDS[id as SkyId];
  if (topic === 'music') return MUSIC_WORDS[id as InstrumentId];
  if (topic === 'colours') return PAINT_WORDS[id as ColourId];
  return resource(id)?.name;
}

export interface Trait {
  key: string;
  words: string;
  /** Spoken with all vowels. */
  spoken: string;
  iconId?: string;
  color?: string;
}

export interface Tale {
  name: Translatable;
  /** What an animal says. */
  call?: Translatable;
  place?: Translatable;
  /** Sentences that are shown and told. */
  lines: Translatable[];
  traits: Trait[];
}

/** One value of an attribute in the catalogue, such as the sea. */
export const valueOf = (about: string, { catalog }: Pick<StageEnv, 'catalog'>) => {
  const [fact, value] = about.split(':');
  return catalog.attributes.find(({ id }) => id === fact)?.values.find(({ id }) => id === value);
};

/** Colours come from the catalogue with a capital letter, but stand in the middle of a sentence. */
export const colourIn = (say: Locale['t'], about: string, env: Pick<StageEnv, 'catalog' | 'lang'>) => say(valueOf(about, env)?.name).toLocaleLowerCase(env.lang);

export function taleOf(topic: Topic, id: string, tells: readonly string[], env: StageEnv, { t, spoken }: Pick<Locale, 't' | 'spoken'>): Tale {
  const name = wordOf(topic, id, env.resource);
  if (topic === 'planets') return { name, lines: [SKY_WORDS[`${id as SkyId}Size`], SKY_WORDS[`${id as SkyId}Fact`]], traits: [] };
  if (topic === 'music') return { name, place: MUSIC_WORDS[`${id as InstrumentId}Place`], lines: [MUSIC_WORDS[`${id as InstrumentId}Fact`]], traits: [] };
  if (topic === 'colours') return { name, lines: [PAINT_WORDS[`${id as ColourId}Fact`]], traits: [] };
  const thing = env.resource(id);
  const traits = tells.flatMap((fact): Trait[] => {
    const value = thing?.attributes[fact];
    if (value === undefined) return [];
    const about = `${fact}:${value}`;
    const { text } = tellOf(about);
    const known = valueOf(about, env);
    return [{ key: fact, words: t(text, { colour: colourIn(t, about, env) }), spoken: spoken(text, { colour: colourIn(spoken, about, env) }), iconId: known?.iconId ?? undefined, color: fact === 'color' ? (known?.color ?? undefined) : undefined }];
  });
  return { name, call: thing?.sounds.length ? undefined : CALLS[id], lines: thing?.fact && t(thing.fact) ? [thing.fact] : [], traits };
}
