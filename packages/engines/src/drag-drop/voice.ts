// Names are said one after the other, and only then a round is over.
import { useEffect, useRef } from 'react';
import { heard, type StageApi, type StageEnv } from '@zero1/engine-sdk';

interface Names {
  /** Says the names of resources in this order. Whatever is said later makes it fall silent. */
  say(...ids: string[]): Promise<void>;
  /** The same for the last names of a round. Resolves when they were heard and there was time to look. */
  sayLast(...ids: string[]): Promise<void>;
}

export function useNames({ resource, speed }: Pick<StageEnv, 'resource' | 'speed'>, api: Pick<StageApi, 'sayResource'>): Names {
  const newest = useRef(0);
  useEffect(() => () => void newest.current++, []);
  const say = async (...ids: string[]) => {
    const mine = ++newest.current;
    for (const id of ids) {
      const thing = resource(id);
      if (thing && mine === newest.current) await api.sayResource(thing);
    }
  };
  return { say, sayLast: (...ids) => heard(say(...ids), speed) };
}
