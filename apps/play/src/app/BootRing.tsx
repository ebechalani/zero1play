import { useState, type Ref } from 'react';

/** The ring of index.html. It is there until the first screen has been drawn, and never again. */
export const bootRing = () => document.querySelector('#boot > div');

/** The same ring once React has taken over. It takes the place of the one before it in the middle of a jump. */
export function BootRing({ ref }: { ref?: Ref<HTMLDivElement> }) {
  const [phase] = useState(() => Number(bootRing()?.getAnimations?.()[0]?.currentTime ?? 0));
  return (
    <div id="boot" role="status" aria-label="Zero1 Play">
      <div ref={ref} style={{ animationDelay: `${-phase}ms` }} />
    </div>
  );
}
