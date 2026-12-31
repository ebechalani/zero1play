import type { ReactNode } from 'react';
import { Avatar, Drawing, RewardArt } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { useLocale, type Translatable } from '@zero1/i18n';
import { PictureFrame } from '@zero1/player';
import { usePictures } from '@zero1/runtime';
import { Plate, ToyButton } from '@zero1/ui';
import { useGo } from '../../../app/navigation.ts';
import { paths } from '../../../app/paths.ts';
import { useSpeak } from '../../../app/sound.ts';
import { useNear } from '../../home/guide.ts';
import { Framed } from '../pictures/Framed.tsx';
import { glassSvg, mirrorSvg, passportSvg } from './chest-art.ts';
import { K } from './strings.ts';

export interface ChestProps {
  avatar: Profile['avatar'];
  /** Whose room it is. */
  title: string;
  /** The companion talks at the moment. */
  quiet: boolean;
  onOpen(): void;
}

/** The closed chest of drawers in front of the room. What stands on it leads further: a mirror, a cup, a framed picture and a passport. */
export function Chest({ avatar, title, quiet, onOpen }: ChestProps) {
  const { t } = useLocale();
  const doors = [
    {
      to: paths.avatar,
      name: K.look,
      picture: (
        <span className="chest-mirror">
          <Drawing svg={mirrorSvg} />
          <Avatar {...avatar} className="chest-face" />
          <Drawing svg={glassSvg} />
        </span>
      ),
    },
    { to: paths.trophies, name: K.trophies, picture: <RewardArt id="trophy-gold" /> },
    { to: paths.pictures(), name: K.album, picture: <Newest /> },
    { to: paths.progress, name: K.passport, picture: <Drawing svg={passportSvg} /> },
  ];
  return (
    <div className="chest">
      <nav className="chest-doors">
        {doors.map((door) => (
          <Door key={door.to} {...door} quiet={quiet} />
        ))}
      </nav>
      <Plate level={1} size="md" color="white" className="chest-title">
        {title}
      </Plate>
      <ToyButton size="lg" color="yellow" icon="theme" className="chest-open" onClick={onOpen}>
        {t(K.decorate)}
      </ToyButton>
    </div>
  );
}

/** The newest painting of the child. Before the first one, the frame is empty. */
function Newest() {
  const newest = usePictures((state) => state.pictures[0]);
  return <span className="chest-frame">{newest ? <Framed picture={newest} /> : <PictureFrame width={4} height={3} />}</span>;
}

/** Whoever stays at it for a moment hears its name. */
function Door({ to, name, picture, quiet }: { to: string; name: Translatable; picture: ReactNode; quiet: boolean }) {
  const { t } = useLocale();
  const go = useGo();
  const speak = useSpeak();
  const { leave, handlers } = useNear(name, quiet);
  return (
    <button
      type="button"
      className="chest-door"
      {...handlers}
      onClick={(event) => {
        leave();
        void speak(name);
        void go(to, { origin: event });
      }}
    >
      <span className="chest-picture">{picture}</span>
      <span className="chest-name">{t(name)}</span>
    </button>
  );
}
