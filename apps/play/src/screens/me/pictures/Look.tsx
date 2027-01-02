import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { AlbumPicture, LocalizedText, Profile } from '@zero1/core';
import { CharacterView, useLibrary } from '@zero1/engine-sdk';
import { langOf, useLocale } from '@zero1/i18n';
import { useCelebration } from '@zero1/player';
import { isHung, pictureFile, useApp } from '@zero1/runtime';
import { KidDialog, RoundButton, ToyButton, useToast } from '@zero1/ui';
import { useSaving } from '../../../app/saving.ts';
import { useSpeak } from '../../../app/sound.ts';
import { dateText } from '../../../parts/dates.ts';
import { printPaper } from '../../../parts/paper.ts';
import { K as ROOM, S as ROOM_INFO } from '../room/strings.ts';
import { asPng, useFileName } from './album.ts';
import { Framed } from './Framed.tsx';
import { useHanging } from './hanging.ts';
import { K } from './strings.ts';

/** A swipe goes at least this far, and more to the side than up or down. Pixels. */
const SWIPE = 56;

export interface LookProps {
  player: Profile;
  picture: AlbumPicture;
  name: LocalizedText;
  /** Its place in the album, from 1. */
  place: number;
  count: number;
  /** The pictures to both sides of it. */
  before: AlbumPicture | undefined;
  after: AlbumPicture | undefined;
  /** Who asks whether a picture should really go. */
  friend: string;
  onLook(picture: AlbumPicture): void;
}

/** One picture, as large as it gets, and everything that can be done with it. */
export function Look({ player, picture, name, place, count, before, after, friend, onLook }: LookProps) {
  const app = useApp();
  const library = useLibrary();
  const { t, n, lang, dir } = useLocale();
  const speak = useSpeak();
  const toast = useToast();
  const saving = useSaving();
  const effects = useCelebration();
  const fileName = useFileName();
  const { hang, takeDown } = useHanging(player);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState<'save' | 'hang' | null>(null);
  /** The side from which the picture comes in. */
  const [from, setFrom] = useState(0);
  const paper = useRef<HTMLElement>(null);
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const isUp = isHung(player, picture);

  /** `side` is that of the screen: -1 left, 1 right. In Arabic the next picture is on the left. */
  const step = (side: number) => {
    const next = side === (dir === 'rtl' ? -1 : 1) ? after : before;
    if (!next || asking) return;
    app.audio.sfx('flip');
    setFrom(side);
    onLook(next);
  };
  const stepNow = useRef(step);
  stepNow.current = step;
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      // With one of these it is a command of the browser, such as "back".
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') stepNow.current(event.key === 'ArrowLeft' ? -1 : 1);
    };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, []);

  // For somebody who plays with keys: the focus is at the picture, also when an arrow has come to its end.
  useEffect(() => {
    const now = document.activeElement;
    if (!now || now === document.body || now.matches(':disabled')) paper.current?.focus({ preventScroll: true });
  }, [picture.id]);

  /* ---------- swiping: the picture goes along with the finger ---------- */

  const follow = (dx: number) => {
    if (paper.current) paper.current.style.translate = dx === 0 ? '' : `${dx}px 0`;
  };
  const swipe = {
    onPointerDown: ({ currentTarget, pointerId, clientX, clientY, isPrimary, button }: PointerEvent) => {
      if (!isPrimary || button !== 0) return;
      currentTarget.setPointerCapture(pointerId);
      finger.current = { id: pointerId, x: clientX, y: clientY };
    },
    onPointerMove: ({ pointerId, clientX }: PointerEvent) => {
      const start = finger.current;
      if (start?.id !== pointerId) return;
      const dx = clientX - start.x;
      const isEnd = !(dx < 0 === (dir === 'rtl') ? before : after);
      // At the last picture it moves only a little, like something that is held.
      follow(isEnd ? dx / 5 : dx);
    },
    onPointerUp: ({ pointerId, clientX, clientY }: PointerEvent) => {
      const start = finger.current;
      if (start?.id !== pointerId) return;
      finger.current = null;
      follow(0);
      const [dx, dy] = [clientX - start.x, clientY - start.y];
      if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      finger.current = null;
      follow(0);
    },
  };

  /* ---------- what can be done with it ---------- */

  const save = async () => {
    setBusy('save');
    await saving.file({ name: fileName(name, picture), mime: 'image/png', bytes: async () => asPng(await library.fileUrl(pictureFile(picture)), picture) });
    setBusy(null);
  };
  const changeWall = async () => {
    setBusy('hang');
    try {
      const outcome = await (isUp ? takeDown(picture) : hang(picture));
      if (outcome === 'full') {
        toast.info(t(ROOM.full));
        void speak(ROOM.full);
      } else {
        app.audio.sfx(isUp ? 'whoosh' : 'drop');
        if (!isUp) effects.sparkle(paper.current, 24);
        void speak(isUp ? K.isDown : K.hangs);
      }
    } catch (error) {
      console.error('The room could not be changed.', error);
      toast.error(t(ROOM.notSaved), { message: t(ROOM_INFO.notSavedText) });
    }
    setBusy(null);
  };
  const ask = () => {
    setAsking(true);
    void speak(K.sure);
  };
  const throwAway = async () => {
    // The next picture takes this place at once, and nobody should be asked about that one.
    setAsking(false);
    setFrom(0);
    app.audio.sfx('whoosh');
    try {
      await app.pictures.remove(picture.id);
    } catch (error) {
      console.error('A picture could not be deleted.', error);
      toast.error(t(K.stays), { message: t(K.again) });
      void speak(K.stays);
    }
  };

  const [left, right] = dir === 'rtl' ? [after, before] : [before, after];
  const words = (side: number) => t(side === (dir === 'rtl' ? -1 : 1) ? K.after : K.before);
  const which = t(K.which, { name: t(name), n: n(place), count: n(count) });
  return (
    <>
      <div className="look-place" dir="ltr">
        <RoundButton icon="chevron-left" size="lg" color="white" className="look-step no-paper" label={words(-1)} disabled={!left} sound={null} onClick={() => step(-1)} data-side="left" />
        <figure ref={paper} tabIndex={-1} aria-label={which} className="look-paper paper" data-wide={picture.width >= picture.height || undefined} {...swipe}>
          <span key={picture.id} className="look-in" style={{ '--from': from } as CSSProperties}>
            <Framed picture={picture} />
          </span>
          <figcaption dir={dir}>
            {player.name && !player.guest && <b lang={langOf(player.name)}>{player.name}</b>}
            <span>{t(K.painted, { date: dateText(picture.at, lang, { dateStyle: 'long' }) })}</span>
          </figcaption>
        </figure>
        <RoundButton icon="chevron-right" size="lg" color="white" className="look-step no-paper" label={words(1)} disabled={!right} sound={null} onClick={() => step(1)} data-side="right" />
      </div>
      {/* The focus stays on the arrow, so this says to somebody who listens which picture has come. */}
      <p className="sr-only no-paper" aria-live="polite">
        {which}
      </p>
      <div className="look-actions no-paper">
        <ToyButton color="turquoise" icon="image" loading={busy === 'save'} onClick={() => void save()}>
          {t(K.save)}
        </ToyButton>
        {app.platform.kind !== 'mobile' && (
          <ToyButton color="yellow" icon="print" onClick={() => void printPaper(paper.current!)}>
            {t(K.print)}
          </ToyButton>
        )}
        <ToyButton color="leaf" icon="room" loading={busy === 'hang'} onClick={() => void changeWall()}>
          {t(isUp ? K.takeDown : K.hang)}
        </ToyButton>
        <RoundButton icon="trash" color="white" label={t(K.throwAway)} onClick={ask} />
      </div>
      <KidDialog
        open={asking}
        onClose={() => setAsking(false)}
        title={t(K.sure)}
        character={<CharacterView id={friend} expression="thinking" />}
        actions={
          <>
            <ToyButton color="white" icon="trash" onClick={() => void throwAway()}>
              {t(K.throwAway)}
            </ToyButton>
            <ToyButton color="leaf" icon="heart" data-autofocus onClick={() => setAsking(false)}>
              {t(K.keep)}
            </ToyButton>
          </>
        }
      >
        <div className="look-asked">
          <Framed picture={picture} alt={t(name)} />
        </div>
        <p>{t(K.gone)}</p>
      </KidDialog>
    </>
  );
}
