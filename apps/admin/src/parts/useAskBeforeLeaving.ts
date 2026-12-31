import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { useLocale } from '@zero1/i18n';
import { useConfirm, type ConfirmOptions } from '@zero1/ui';
import { S } from './strings.ts';

/** Asks before somebody follows a link to another page, as long as `isNeeded` says so at that moment. `onLeave` is for what they leave behind. */
export function useAskBeforeLeaving(isNeeded: (to: string) => boolean, question: ConfirmOptions, onLeave?: () => void) {
  const { t } = useLocale();
  const confirm = useConfirm();
  const blocker = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname && isNeeded(nextLocation.pathname));
  // One question for every link. Somebody may follow the next one while the last question is still closing.
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    let isLatest = true;
    void confirm({ confirmLabel: t(S.leave), cancelLabel: t(S.stay), ...question }).then((leave) => {
      if (!isLatest) return;
      if (leave) onLeave?.();
      (leave ? blocker.proceed : blocker.reset)();
    });
    return () => {
      isLatest = false;
    };
  }, [blocker.state, blocker.location]);
}
