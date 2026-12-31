// The stamps of a painting: pictures of the activity, or a few that belong to the game.
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { mascotSvg, svgUrl } from '@zero1/art';
import { Picture, useLibrary, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { STAMPS, stampSvg, type StampId } from './drawings.ts';
import { S } from './strings.ts';

export interface Stamp {
  id: string;
  label: string;
  look: string | ReactNode;
}
export interface StampBox {
  stamps: Stamp[];
  /** The picture, as soon as it has been loaded. */
  pictureOf(id: string): HTMLImageElement | undefined;
}

const OWN = Object.keys(STAMPS) as StampId[];

export function useStamps(ids: string[], most: number, env: StageEnv): StampBox {
  const { t } = useLocale();
  const library = useLibrary();
  const pictures = useRef(new Map<string, HTMLImageElement>());
  const isOwn = ids.length === 0;

  const stamps = useMemo<Stamp[]>(() => {
    if (isOwn) {
      const own = OWN.map((id) => ({ id, label: t(S[id]), look: stampSvg(id) }));
      const friends = (['zero', 'one'] as const).map((id) => ({ id, label: t(S[id]), look: mascotSvg(id, 'happy') }));
      return [...friends, ...own].slice(0, most);
    }
    return ids.map((id) => ({ id, label: t(env.resource(id)?.name), look: <Picture resource={env.resource(id)} still alt="" /> }));
  }, [isOwn, ids, most, env, t]);

  useEffect(() => {
    let isGone = false;
    const load = (id: string, url: string | undefined) => {
      if (!url || isGone || pictures.current.has(id)) return;
      const image = new Image();
      image.src = url;
      image.decode().then(() => pictures.current.set(id, image), () => {});
    };
    for (const { id, look } of stamps) {
      if (typeof look === 'string') load(id, svgUrl(look));
      else {
        const { image, rig } = env.resource(id) ?? {};
        if (image) library.fileUrl(image).then((url) => load(id, url), () => {});
        else if (rig) load(id, svgUrl(mascotSvg(rig, 'happy')));
      }
    }
    return () => {
      isGone = true;
    };
  }, [stamps, env, library]);

  return { stamps, pictureOf: (id) => pictures.current.get(id) };
}
