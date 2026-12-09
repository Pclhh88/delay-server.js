import { existsSync } from 'node:fs';
const local = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
/** Vorhandenen Headless-Browser nutzen, sonst lädt Remotion seinen eigenen. */
export const browserExecutable = existsSync(local) ? local : null;
