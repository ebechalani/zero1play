import { useLayoutEffect, useRef } from 'react';
import type { AlbumPicture, LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { MAX_PICTURES } from '@zero1/runtime';
import { useSpeak } from '../../../app/sound.ts';
import { useNear } from '../../home/guide.ts';
import { Framed } from './Framed.tsx';
import { K } from './strings.ts';

export interface WallProps {
  pictures: AlbumPicture[];
  nameOf(picture: AlbumPicture): LocalizedText;
  /** The picture that somebody has just looked at. The wall opens there. */
  last: string | null;
  onOpen(picture: AlbumPicture): void;
}

/** All pictures of a child on the wall, the newest one first. */
export function Wall({ pictures, nameOf, last, onOpen }: WallProps) {
  const { t } = useLocale();
  const wall = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const button = last && wall.current!.querySelector<HTMLElement>(`[data-picture="${last}"]`);
    if (!button) return;
    button.scrollIntoView({ block: 'center' });
    button.focus({ preventScroll: true });
    // Once, when somebody comes back to it.
  }, []);
  return (
    <div className="pictures-wall">
      <ul ref={wall} data-few={pictures.length <= 3 ? 3 : pictures.length <= 6 ? 6 : undefined}>
        {pictures.map((picture, index) => (
          <Hanging key={picture.id} {...{ picture, pictures, index, onOpen }} name={nameOf(picture)} />
        ))}
      </ul>
      {pictures.length >= MAX_PICTURES && <p className="pictures-full">{t(K.full)}</p>}
    </div>
  );
}

/** Whoever stays at it for a moment hears its name. */
function Hanging({ picture, pictures, index, name, onOpen }: { picture: AlbumPicture; pictures: AlbumPicture[]; index: number; name: LocalizedText; onOpen(picture: AlbumPicture): void }) {
  const { t, n } = useLocale();
  const speak = useSpeak();
  const { leave, handlers } = useNear(name, false);
  return (
    <li>
      <button
        type="button"
        className="pictures-one"
        data-picture={picture.id}
        aria-label={t(K.which, { name: t(name), n: n(index + 1), count: n(pictures.length) })}
        {...handlers}
        onClick={() => {
          leave();
          void speak(name);
          onOpen(picture);
        }}
      >
        <span className="pictures-string" aria-hidden />
        <Framed picture={picture} />
        <span className="pictures-name">{t(name)}</span>
      </button>
    </li>
  );
}
