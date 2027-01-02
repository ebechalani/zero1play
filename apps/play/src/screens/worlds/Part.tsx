import type { ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { useLocale, type Translatable } from '@zero1/i18n';
import type { ToyColor } from '@zero1/ui';
import { useSpeak } from '../../app/sound.ts';
import { K } from './strings.ts';

/** So many cards of a part are drawn at most before somebody asks for all of them. The style sheet shows as many as fit side by side. */
export const SHORT = 8;
/** So many always find room, even beside the largest letters. */
const ROOM = 3;

export interface PartName {
  name: Translatable;
  sign: ReactNode;
}

/** The round sign of a group of games. */
export const PartSign = ({ icon, color }: { icon: IconName; color: ToyColor }) => (
  <span className="browse-part-sign z1-paint" data-paint={color}>
    <Icon name={icon} />
  </span>
);

interface PartProps extends PartName {
  id: string;
  /** So many cards it has in all. */
  count: number;
  onAll(origin: Element): void;
  /** The first of them. */
  children: ReactNode;
}

/** A row of cards under their name. The name leads to all of them. */
export function Part({ id, name, sign, count, onAll, children }: PartProps) {
  const { t, n } = useLocale();
  const speak = useSpeak();
  const title = (
    <>
      {sign}
      <span>{t(name)}</span>
    </>
  );
  return (
    <section className="browse-part" data-part={id}>
      <h2>
        {count > ROOM ? (
          <button
            type="button"
            onClick={(event) => {
              void speak(name);
              onAll(event.currentTarget);
            }}
          >
            {title}
            <span className="browse-part-all">
              <span>{t(K.showAll, { count: n(count) })}</span>
              <Icon name="next" />
            </span>
          </button>
        ) : (
          title
        )}
      </h2>
      <ul>{children}</ul>
    </section>
  );
}

/** The name over a whole part. */
export function PartHead({ name, sign }: PartName) {
  const { t } = useLocale();
  return (
    <h2 className="browse-part-head">
      {sign}
      {t(name)}
    </h2>
  );
}
