/** Milliseconds of work before the screen gets its turn, and the pause after it. */
const PORTION = 3;
const PAUSE = 6;

/** Completes a job at once. */
export function finish<T>(job: Generator<void, T>): T {
  for (;;) {
    const step = job.next();
    if (step.done) return step.value;
  }
}

export interface Task {
  /** Completes the rest right now, because somebody is waiting for it. */
  hurry(): void;
  cancel(): void;
}

/** Completes a job in small portions between other work, so that animations stay smooth. */
export function inBackground<T>(job: Generator<void, T>, done: (result: T) => void): Task {
  let timer = setTimeout(work, 0);
  let open = true;

  function work(): void {
    const start = performance.now();
    do {
      const step = job.next();
      if (step.done) {
        open = false;
        return done(step.value);
      }
    } while (performance.now() - start < PORTION);
    timer = setTimeout(work, PAUSE);
  }

  return {
    hurry() {
      if (!open) return;
      open = false;
      clearTimeout(timer);
      done(finish(job));
    },
    cancel() {
      open = false;
      clearTimeout(timer);
    },
  };
}
