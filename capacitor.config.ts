import type { CapacitorConfig } from '@capacitor/cli';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface GameConfig {
  appName: string;
  appId: string;
  backgroundColor?: string;
  splash?: {
    launchShowDuration?: number;
    launchAutoHide?: boolean;
    backgroundColor?: string;
  };
  ios?: {
    contentInset?: 'automatic' | 'scrollableAxes' | 'never' | 'always';
    backgroundColor?: string;
  };
  android?: {
    backgroundColor?: string;
    allowMixedContent?: boolean;
  };
}

const gameConfig: GameConfig = JSON.parse(
  readFileSync(resolve(process.cwd(), 'game.config.json'), 'utf8'),
);

const bg = gameConfig.backgroundColor ?? '#FFF6DC';

const config: CapacitorConfig = {
  appId: gameConfig.appId,
  appName: gameConfig.appName,
  webDir: 'www',
  backgroundColor: bg,
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  ios: {
    contentInset: gameConfig.ios?.contentInset ?? 'never',
    backgroundColor: gameConfig.ios?.backgroundColor ?? bg,
    allowsLinkPreview: false,
    scrollEnabled: false,
  },
  android: {
    backgroundColor: gameConfig.android?.backgroundColor ?? bg,
    allowMixedContent: gameConfig.android?.allowMixedContent ?? false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: gameConfig.splash?.launchShowDuration ?? 800,
      launchAutoHide: gameConfig.splash?.launchAutoHide ?? false,
      backgroundColor: gameConfig.splash?.backgroundColor ?? bg,
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: bg,
    },
  },
};

export default config;
