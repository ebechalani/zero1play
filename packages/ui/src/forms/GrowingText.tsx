import type { ComponentProps } from 'react';

/**
 * Where several lines are written. As high as its text, or as its hint while it is empty: an invisible copy of
 * the words keeps the room. Without it, older browsers show a scrollbar, and Safari cuts off a long hint.
 */
export function GrowingText(props: ComponentProps<'textarea'>) {
  const { lang, dir, value, placeholder } = props;
  return (
    <span className="z1-growing" lang={lang} dir={dir} data-words={String(value || placeholder || '')}>
      <textarea {...props} />
    </span>
  );
}
