import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { KeepAwake } from '@capacitor-community/keep-awake';

interface MobileBridgeConfig {
  keepAwake: boolean;
  hideStatusBar: boolean;
  handleBackButton: boolean;
  pauseAudioOnBackground: boolean;
  respectKioskModeOnBack: boolean;
}

interface PillowfortGameHandle {
  state?: {
    phase?: string;
    kioskMode?: boolean;
    settingsOpen?: boolean;
    [key: string]: unknown;
  };
  pause?: () => void;
  resume?: () => void;
  goHome?: () => void;
  closeSettings?: () => void;
}

declare global {
  const __MOBILE_BRIDGE_CONFIG__: MobileBridgeConfig;
  interface Window {
    game?: PillowfortGameHandle;
    webkitAudioContext?: typeof AudioContext;
    __PILLOWFORT_MOBILE_BRIDGE__?: {
      isNative: boolean;
      platform: string;
      pauseAll: () => Promise<void>;
      resumeAll: () => Promise<void>;
    };
  }
}

const config: MobileBridgeConfig =
  typeof __MOBILE_BRIDGE_CONFIG__ !== 'undefined'
    ? __MOBILE_BRIDGE_CONFIG__
    : {
        keepAwake: true,
        hideStatusBar: true,
        handleBackButton: true,
        pauseAudioOnBackground: true,
        respectKioskModeOnBack: true,
      };

// 1. Track all Web Audio contexts created after this script loads so any
//    Pillowfort Standard game (Canvas, Phaser, Three.js, web-kit) pauses cleanly.
const trackedContexts = new Set<AudioContext>();
const suspendedByBridge = new Set<AudioContext>();
const pausedMediaElements = new Set<HTMLMediaElement>();

function patchAudioContextConstructor(key: 'AudioContext' | 'webkitAudioContext'): void {
  const NativeCtor = window[key];
  if (!NativeCtor) return;

  const WrappedCtor = function (
    this: AudioContext,
    ...args: ConstructorParameters<typeof AudioContext>
  ) {
    const ctx = new NativeCtor(...args);
    trackedContexts.add(ctx);
    ctx.addEventListener?.('statechange', () => {
      if (ctx.state === 'closed') {
        trackedContexts.delete(ctx);
        suspendedByBridge.delete(ctx);
      }
    });
    return ctx;
  } as unknown as typeof AudioContext;

  WrappedCtor.prototype = NativeCtor.prototype;
  Object.setPrototypeOf(WrappedCtor, NativeCtor);
  window[key] = WrappedCtor;
}

if (config.pauseAudioOnBackground && typeof window !== 'undefined') {
  patchAudioContextConstructor('AudioContext');
  if (window.webkitAudioContext && window.webkitAudioContext !== window.AudioContext) {
    patchAudioContextConstructor('webkitAudioContext');
  }
}

async function pauseAll(): Promise<void> {
  try {
    window.game?.pause?.();
  } catch {
    // Ignore game-specific pause errors
  }

  if (!config.pauseAudioOnBackground) return;

  for (const ctx of trackedContexts) {
    if (ctx.state === 'running') {
      try {
        await ctx.suspend();
        suspendedByBridge.add(ctx);
      } catch {
        // Ignore suspend errors
      }
    }
  }

  const mediaEls = document.querySelectorAll<HTMLMediaElement>('audio, video');
  for (const el of mediaEls) {
    if (!el.paused && !el.ended) {
      el.pause();
      pausedMediaElements.add(el);
    }
  }

  try {
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
  } catch {
    // Ignore speechSynthesis errors in WebView
  }
}

async function resumeAll(): Promise<void> {
  if (config.pauseAudioOnBackground) {
    for (const ctx of suspendedByBridge) {
      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Ignore resume errors (may require user gesture on web)
        }
      }
    }
    suspendedByBridge.clear();

    for (const el of pausedMediaElements) {
      try {
        await el.play();
      } catch {
        // Ignore autoplay restrictions
      }
    }
    pausedMediaElements.clear();

    try {
      if ('speechSynthesis' in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // Ignore speechSynthesis errors
    }
  }

  try {
    window.game?.resume?.();
  } catch {
    // Ignore game-specific resume errors
  }
}

function isKioskModeActive(): boolean {
  if (window.game?.state?.kioskMode === true) return true;
  if (document.getElementById('main-menu-overlay')?.classList.contains('kiosk-mode')) {
    return true;
  }
  try {
    const raw = window.localStorage?.getItem('tepuq_kiosk_mode');
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

function isSettingsDialogOpen(): boolean {
  if (window.game?.state?.settingsOpen === true) return true;
  return Boolean(
    document.querySelector('#parent-settings-backdrop.open, #minigame-settings-backdrop.open'),
  );
}

function isCurrentlyInGame(): boolean {
  if (document.documentElement.classList.contains('in-game')) return true;
  const phase = window.game?.state?.phase;
  return typeof phase === 'string' && phase !== 'title' && phase !== 'menu';
}

async function initNativeBridge(): Promise<void> {
  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  window.__PILLOWFORT_MOBILE_BRIDGE__ = {
    isNative,
    platform,
    pauseAll,
    resumeAll,
  };

  // Fallback lifecycle for both web preview and native WebViews
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      void pauseAll();
    } else {
      void resumeAll();
    }
  });

  if (!isNative) return;

  // Hide system status bar for full-bleed gameplay
  if (config.hideStatusBar) {
    try {
      await StatusBar.hide();
    } catch {
      // StatusBar plugin unavailable
    }
  }

  // Keep screen awake during play sessions
  if (config.keepAwake) {
    try {
      await KeepAwake.keepAwake();
    } catch {
      // KeepAwake unavailable
    }
  }

  // Native background/foreground pause & resume
  await App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      void resumeAll();
      if (config.hideStatusBar) {
        void StatusBar.hide().catch(() => {});
      }
      if (config.keepAwake) {
        void KeepAwake.keepAwake().catch(() => {});
      }
    } else {
      void pauseAll();
    }
  });

  // Android hardware Back button behavior
  if (config.handleBackButton && platform === 'android') {
    await App.addListener('backButton', () => {
      if (isSettingsDialogOpen() && window.game?.closeSettings) {
        window.game.closeSettings();
        return;
      }

      if (isCurrentlyInGame()) {
        if (config.respectKioskModeOnBack && isKioskModeActive()) {
          // Protect toddler kiosk mode from accidental hardware back presses
          return;
        }
        if (window.game?.goHome) {
          window.game.goHome();
          return;
        }
      }

      // From home screen, minimize cleanly instead of killing the process
      void App.minimizeApp();
    });
  }

  // Hide splash screen smoothly once first frame is painted
  const hideSplash = () => {
    void SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {});
  };

  const safetyTimer = window.setTimeout(hideSplash, 2500);
  const onReady = () => {
    window.clearTimeout(safetyTimer);
    requestAnimationFrame(() => requestAnimationFrame(hideSplash));
  };

  if (document.readyState === 'complete') {
    onReady();
  } else {
    window.addEventListener('load', onReady, { once: true });
  }
}

void initNativeBridge();
