/** Milliseconds. So long there is time to look, and so long a sentence may take. */
const MOMENT = 1300;
const PATIENCE = 11000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Resolves when a sentence was heard and, where there is no voice, when there was time to read it. */
export async function told(saying: Promise<unknown>, speed: number, moment = MOMENT): Promise<void> {
  await Promise.race([Promise.all([saying, wait(moment / speed)]), wait(PATIENCE)]);
}
