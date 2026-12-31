import { Icon } from '@zero1/art';

/** `lit`: somebody plays it. `hint`: look here. `right` and `retry`: the answer to a touch. */
export type KeyState = 'lit' | 'hint' | 'right' | 'retry';

const BADGES = { hint: 'hint', right: 'check', retry: 'restart' } as const;

/** The small sign on a key or bar, so that nobody needs to tell colours apart. */
export const KeyBadge = ({ state }: { state: KeyState | undefined }) => (state && state !== 'lit' ? <Icon key={state} name={BADGES[state]} className="mk-badge" /> : null);
