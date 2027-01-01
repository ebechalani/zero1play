import type { CSSProperties } from 'react';
import { defineStrings, useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import './new-sign.css';

const K = defineStrings('player.new', {
  sign: { en: 'New', fr: 'Nouveau', ar: 'جَدِيد' },
});

interface SignProps {
  className?: string;
  style?: CSSProperties;
}

/** A sticker on a game that came lately. Who cannot read knows it by its colour: nothing else on the islands has it. */
export function NewSign({ className, style }: SignProps) {
  const { t } = useLocale();
  return (
    <span className={cx('z1-new', className)} style={style}>
      {t(K.sign)}
    </span>
  );
}

/**
 * The same colour on whatever leads to new games, with their number. The button around it or below it says what it means.
 * So the style sheet writes the number: the text of an island stays its name, for whoever says what they want to open.
 */
export function NewBall({ count, className, style }: SignProps & { count: number }) {
  const { n } = useLocale();
  return <span className={cx('z1-new-ball', className)} style={style} data-count={n(count)} aria-hidden />;
}
