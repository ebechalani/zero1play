// Our pages forbid code that is made from text (Content-Security-Policy). zod would try it all the same
// before every start, and Firefox writes that down as an error. This has to come before all schemas.
import { config } from 'zod';

if (typeof document !== 'undefined') config({ jitless: true });
