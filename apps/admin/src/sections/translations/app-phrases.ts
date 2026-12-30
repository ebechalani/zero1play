// Every text of the app, about two hundred kilobytes. Load it only where it is needed. In the browser
// a finished list stands here instead: see `phrases()` in the tools.
import { readPhrases } from '../../../../../tools/lib/phrases.ts';

export default readPhrases().phrases;
