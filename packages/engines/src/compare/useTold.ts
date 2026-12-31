import { useEffect, useEffectEvent } from 'react';
import type { StageApi } from '@zero1/engine-sdk';

/** Says something as soon as there is more help than before. `words` is empty for a help without words. */
export function useTold(help: number, words: string, api: StageApi) {
  const tell = useEffectEvent(() => {
    if (words) void api.say(words);
  });
  useEffect(() => {
    if (help > 0) tell();
  }, [help]);
}
