// The clock of the game on the screen. It stands still while a menu is open, also for a promise, which belongs to no
// component, such as the one of `heard`. Whatever a component does a little later goes through `useLater`.
interface Alarm {
  /** Milliseconds that are left. */
  rest: number;
  since: number;
  timer?: ReturnType<typeof setTimeout>;
  ring(): void;
}

const alarms = new Set<Alarm>();
let menus = 0;

function start(alarm: Alarm) {
  alarm.since = performance.now();
  alarm.timer = setTimeout(() => {
    alarms.delete(alarm);
    alarm.ring();
  }, alarm.rest);
}
function stop(alarm: Alarm) {
  clearTimeout(alarm.timer);
  alarm.rest = Math.max(0, alarm.rest - (performance.now() - alarm.since));
}

/** Resolves after so many milliseconds of the game. The time behind a menu does not count. */
export const pass = (ms: number) =>
  new Promise<void>((ring) => {
    const alarm: Alarm = { rest: ms, since: 0, ring };
    alarms.add(alarm);
    if (menus === 0) start(alarm);
  });

/** A menu opens, and the clock stands still until the function that this returns is called. For whoever runs the game. */
export function holdClock(): () => void {
  let isOpen = true;
  if (menus++ === 0) alarms.forEach(stop);
  return () => {
    if (!isOpen) return;
    isOpen = false;
    if (--menus === 0) alarms.forEach(start);
  };
}
