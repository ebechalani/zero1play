import { cloneElement, type ComponentProps, type ReactElement } from 'react';

/** Any element that behaves like a button: `<Button>`, `<IconButton>`, `<ToyButton>`, `<button>`. */
export type Trigger = ReactElement<ComponentProps<'button'>>;

/** Adds props to an element that belongs to the caller. Its own event handlers keep working and run first. */
export function extend(element: Trigger, extra: ComponentProps<'button'>): Trigger {
  const own = element.props as Record<string, unknown>;
  const merged = Object.entries(extra).map(([key, added]) => {
    const existing = own[key];
    if (!key.startsWith('on') || typeof existing !== 'function' || typeof added !== 'function') return [key, added];
    return [
      key,
      (event: unknown) => {
        existing(event);
        added(event);
      },
    ];
  });
  return cloneElement(element, Object.fromEntries(merged));
}
