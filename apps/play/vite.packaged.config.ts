// Builds the files inside the Windows, macOS, Linux and tablet apps. They are on the
// device already, so they need no service worker, and the native shell sets the policy.
import { playConfig } from './vite.config.ts';

export default playConfig(true);
