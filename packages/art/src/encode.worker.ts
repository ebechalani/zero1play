// Turns bitmaps into files away from the screen. Its first word says that it is there.
import { write, type Answer, type Question } from './encode.ts';

const answer = (message: Answer) => postMessage(message);

addEventListener('message', ({ data: { key, bitmap } }: MessageEvent<Question>) => {
  write(bitmap).then(
    (file) => answer({ key, file }),
    // Nobody hears about an error in here, so say at least that there was one.
    () => answer({ key, file: null }),
  );
});
answer({ key: 0, file: null });
