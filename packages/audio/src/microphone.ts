import { createSignal } from './signal.ts';

const changed = createSignal<boolean>();
let users = 0;

/** Whether somebody is recording. The engine keeps quiet meanwhile, so that only the voice ends up in the recording. */
export const microphone = {
  get active() {
    return users > 0;
  },
  onChange: changed.on,
  /** Returns the function that says the recording is over. */
  open(): () => void {
    users++;
    if (users === 1) changed.emit(true);
    let open = true;
    return () => {
      if (!open) return;
      open = false;
      users--;
      if (users === 0) changed.emit(false);
    };
  },
};
