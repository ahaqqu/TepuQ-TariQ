import { build } from 'esbuild';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const gameConfig = JSON.parse(readFileSync(resolve(root, 'game.config.json'), 'utf8'));

mkdirSync(resolve(root, 'www'), { recursive: true });

await build({
  entryPoints: [resolve(root, 'mobile-bridge/bridge.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2020', 'safari15', 'chrome90'],
  minify: true,
  outfile: resolve(root, 'www/mobile-bridge.js'),
  define: {
    __MOBILE_BRIDGE_CONFIG__: JSON.stringify(
      gameConfig.mobileBridge ?? {
        keepAwake: true,
        hideStatusBar: true,
        handleBackButton: true,
        pauseAudioOnBackground: true,
        respectKioskModeOnBack: true,
      },
    ),
  },
});

console.log('[bridge] Built www/mobile-bridge.js');
