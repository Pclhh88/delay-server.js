import { Config } from '@remotion/cli/config';

// Filme liegen außerhalb des Studios in ../films/<slug>/ (Assets, Audio, Rechte).
Config.setPublicDir('../films');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
// Lokale Browser-Installation der Umgebung (kein Download nötig). Wenn nicht vorhanden,
// lädt Remotion seinen eigenen Headless-Browser.
import { existsSync } from 'node:fs';
const local = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
if (existsSync(local)) Config.setBrowserExecutable(local);
