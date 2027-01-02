# TepuQ & TariQ — Pillowfort → Android & iOS Mobile Shell

Reusable Capacitor 9 wrapper that turns any **Pillowfort Standard** `.zip` export into native **Android** (`.aab` / `.apk`) and **iOS** (`.ipa` / TestFlight) apps while keeping your native configs, icons, splash screens, mobile lifecycle bridge, and CI/CD completely separated from Pillowfort exports.

---

## Daily Update Loop (After Editing in Pillowfort)

1. Download the updated `.zip` from Pillowfort.
2. Run the 1-command importer:
   ```bash
   ./scripts/import-pillowfort.sh ~/Downloads/tepuq-tariq-new.zip
   ```
   This extracts the runtime bundle into `www/`, archives `src/` into `upstream-src/` (for clean `git diff` history, excluded from the app binary), compiles and injects `mobile-bridge.js`, checks the store size budget, syncs Android & iOS, and reapplies `game.config.json`.
3. Preview locally in your browser:
   ```bash
   npm run preview
   ```
4. Update the Play release notes (CI uploads them to the store automatically):
   plain text, ≤ 500 chars, in `store-assets/whatsnew/whatsnew-id` (Indonesian)
   and `store-assets/whatsnew/whatsnew-en-US` (English).
5. Commit the imported content + release notes (the release script refuses a dirty tree):
   ```bash
   git add -A && git commit -m "feat: import game content"
   ```
6. Release in one command (never bump anything by hand):
   ```bash
   npm run release -- 1.0.2
   ```
   `scripts/release.sh` bumps `version` in `game.config.json`, auto-increments `versionCode`, runs `apply-config`, **verifies** `build.gradle` and `project.pbxproj` actually picked the values up, commits, tags, and pushes. Pushing the tag triggers the GitHub Actions store builds (Android on `ubuntu-latest`, iOS on `macos-latest`). The script refuses to run on a dirty tree, with an already-used tag, on a non-increasing version, or when local `main` is behind `origin/main` — so the tag always matches the artifact.

---

## Creating a New Game From This Repo (Multi-Game Workflow)

1. Clone or use this repo as a GitHub template for your new game.
2. Edit `game.config.json` (`appName`, `appId`, `slug`, `orientation`, `backgroundColor`, `version`).
3. Replace `resources/icon.png` (1024×1024) and `resources/splash.png` (2732×2732) — or delete them and run `node scripts/generate-default-assets.mjs` after importing.
4. Import your new Pillowfort Standard `.zip` and regenerate native icons/splashes:
   ```bash
   npm install
   ./scripts/import-pillowfort.sh ~/Downloads/my-new-game.zip
   npx capacitor-assets generate --assetPath resources --android --ios
   npm run apply-config
   ```

> **Note for future Pillowfort Godot games:** If you build a 3D or action game with Pillowfort's Godot engine, use Godot's native headless exporter (`godot --headless --export-release "Android"` / `"iOS"`) instead of this Capacitor shell. `scripts/import-pillowfort.mjs` detects `project.godot` and will warn you automatically.

---

## What `mobile-bridge/bridge.ts` Handles Automatically

Injected before `dist/bundle.js` on every import (never overwritten by Pillowfort exports):

- **Background / foreground audio & game pause:** Tracks all `AudioContext` instances and media elements so audio suspends cleanly on phone calls / app switching and resumes on return.
- **Android hardware Back button:** Closes open settings dialogs → returns to home menu (respecting toddler Kiosk Mode so accidental taps don't exit mid-game) → minimizes app from the home screen.
- **Full-bleed gameplay:** Hides the system status bar, keeps the screen awake (`KeepAwake`), and fades out the native splash screen smoothly after the first frame paints.

---

## One-Time GitHub Secrets Setup (For Signed Store Builds)

Without secrets, GitHub Actions still runs verification, builds a sideloadable **Android Debug APK**, and verifies the **iOS Simulator** build compiles on macOS.

### Android (Google Play Store)

1. Generate a release keystore once (keep a backup offline!):
   ```bash
   keytool -genkey -v -keystore tepuq-release.keystore -alias tepuq -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 tepuq-release.keystore
   ```
2. Add these secrets in **GitHub → Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64` — base64 output above
   - `ANDROID_KEYSTORE_PASSWORD` — keystore password
   - `ANDROID_KEY_ALIAS` — e.g. `tepuq`
   - `ANDROID_KEY_PASSWORD` — key password
   - *(Optional, for auto-upload to Play Internal Track)* `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` — Play Console API service account JSON

### iOS (App Store Connect / TestFlight — Built on `macos-latest`)

1. In [Apple Developer Portal](https://developer.apple.com/account):
   - Register App ID `com.wniseries.tepuq`.
   - Create an **Apple Distribution** certificate and export as `.p12`.
   - Create an **App Store** provisioning profile for `com.wniseries.tepuq` (`.mobileprovision`).
   - Encode both:
     ```bash
     base64 -w0 dist-cert.p12
     base64 -w0 tepuq-appstore.mobileprovision
     ```
2. In [App Store Connect → Users and Access → Integrations → App Store Connect API](https://appstoreconnect.apple.com/access/integrations/api):
   - Generate an API Key (App Manager role) and download `AuthKey_<KEY_ID>.p8`.
3. Add these GitHub Secrets:
   - `APPLE_TEAM_ID` — 10-character Apple Developer Team ID
   - `APPLE_CERT_P12_BASE64` — base64 `.p12` certificate
   - `APPLE_CERT_PASSWORD` — `.p12` export password
   - `APPLE_PROVISIONING_PROFILE_BASE64` — base64 `.mobileprovision`
   - *(Optional, for auto-upload to TestFlight)* `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_PRIVATE_KEY` (contents of `.p8`)

---

## Kids App Store Checklist (TepuQ & TariQ)

- **Zero tracking/ad SDKs:** This shell ships offline with no third-party analytics or ad SDKs.
- **Parental gate:** Built-in 1.5s hold-to-unlock kiosk gate protects parent settings.
- **Export compliance:** `ITSAppUsesNonExemptEncryption = false` is already set in `ios/App/App/Info.plist`.
- **Size budget:** Currently **115.8 MB** (under Google Play's 200 MB base AAB limit). Run `npm run check:size` anytime to monitor growth.
