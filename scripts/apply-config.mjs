import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const cfg = JSON.parse(readFileSync(resolve(root, 'game.config.json'), 'utf8'));

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function applyAndroid() {
  const androidDir = resolve(root, 'android');
  if (!existsSync(androidDir)) return;

  // 1. strings.xml
  const stringsPath = resolve(androidDir, 'app/src/main/res/values/strings.xml');
  if (existsSync(stringsPath)) {
    let xml = readFileSync(stringsPath, 'utf8');
    const safeName = escapeXml(cfg.appName);
    const safeId = escapeXml(cfg.appId);
    xml = xml.replace(/(<string name="app_name">)[^<]*(<\/string>)/, `$1${safeName}$2`);
    xml = xml.replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/, `$1${safeName}$2`);
    xml = xml.replace(/(<string name="package_name">)[^<]*(<\/string>)/, `$1${safeId}$2`);
    xml = xml.replace(/(<string name="custom_url_scheme">)[^<]*(<\/string>)/, `$1${safeId}$2`);
    writeFileSync(stringsPath, xml, 'utf8');
  }

  // 2. AndroidManifest.xml orientation
  const manifestPath = resolve(androidDir, 'app/src/main/AndroidManifest.xml');
  if (existsSync(manifestPath)) {
    let manifest = readFileSync(manifestPath, 'utf8');
    const orientationMap = {
      any: 'unspecified',
      landscape: 'sensorLandscape',
      portrait: 'sensorPortrait',
    };
    const androidOrientation = orientationMap[cfg.orientation ?? 'any'] ?? 'unspecified';

    if (/android:screenOrientation="[^"]*"/.test(manifest)) {
      manifest = manifest.replace(
        /android:screenOrientation="[^"]*"/,
        `android:screenOrientation="${androidOrientation}"`,
      );
    } else {
      manifest = manifest.replace(
        /(<activity[\s\S]*?android:name="\.MainActivity")/,
        `$1\n            android:screenOrientation="${androidOrientation}"`,
      );
    }
    writeFileSync(manifestPath, manifest, 'utf8');
  }

  // 3. app/build.gradle version + CI env-driven release signing
  const gradlePath = resolve(androidDir, 'app/build.gradle');
  if (existsSync(gradlePath)) {
    let gradle = readFileSync(gradlePath, 'utf8');
    gradle = gradle.replace(/applicationId\s+"[^"]+"/, `applicationId "${cfg.appId}"`);
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${Number(cfg.versionCode ?? 1)}`);
    gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${cfg.version ?? '1.0.0'}"`);

    const signingMarker = '// PILLOWFORT_ENV_SIGNING';
    if (!gradle.includes(signingMarker)) {
      const signingBlock = `    ${signingMarker}
    signingConfigs {
        release {
            def ksPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (ksPath != null && !ksPath.isEmpty()) {
                storeFile file(ksPath)
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }
    buildTypes {`;

      gradle = gradle.replace(/    buildTypes\s*\{/, signingBlock);
      gradle = gradle.replace(
        /(release\s*\{[\s\S]*?minifyEnabled[^\n]*\n)/,
        `$1            if (System.getenv("ANDROID_KEYSTORE_PATH")) {\n                signingConfig signingConfigs.release\n            }\n`,
      );
    }

    writeFileSync(gradlePath, gradle, 'utf8');
  }

  console.log(`[config] Applied Android settings (${cfg.appId} v${cfg.version} [${cfg.versionCode}], orientation=${cfg.orientation})`);
}

function setPlistKey(plist, key, valueXml) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const keyRe = new RegExp(
    `(<key>${escapedKey}<\\/key>\\s*)(<[^>]+\\/>|<([a-z]+)>[\\s\\S]*?<\\/\\3>)`,
    'm',
  );
  if (keyRe.test(plist)) {
    return plist.replace(keyRe, `$1${valueXml}`);
  }
  return plist.replace(/(\s*<\/dict>\s*<\/plist>)/, `\n\t<key>${key}</key>\n\t${valueXml}$1`);
}

function applyIos() {
  const iosDir = resolve(root, 'ios');
  if (!existsSync(iosDir)) return;

  // 1. Info.plist
  const plistPath = resolve(iosDir, 'App/App/Info.plist');
  if (existsSync(plistPath)) {
    let plist = readFileSync(plistPath, 'utf8');
    plist = setPlistKey(plist, 'CFBundleDisplayName', `<string>${escapeXml(cfg.appName)}</string>`);
    plist = setPlistKey(plist, 'ITSAppUsesNonExemptEncryption', '<false/>');

    if (cfg.mobileBridge?.hideStatusBar !== false) {
      plist = setPlistKey(plist, 'UIStatusBarHidden', '<true/>');
      plist = setPlistKey(plist, 'UIViewControllerBasedStatusBarAppearance', '<true/>');
    }

    // Kids app: no iPad Split View / Slide Over so the game always owns the screen.
    plist = setPlistKey(plist, 'UIRequiresFullScreen', '<true/>');

    const orientation = cfg.orientation ?? 'any';
    let iphoneOrientations;
    let ipadOrientations;

    if (orientation === 'landscape') {
      iphoneOrientations = ['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'];
      ipadOrientations = ['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'];
    } else if (orientation === 'portrait') {
      iphoneOrientations = ['UIInterfaceOrientationPortrait'];
      ipadOrientations = ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationPortraitUpsideDown'];
    } else {
      iphoneOrientations = [
        'UIInterfaceOrientationPortrait',
        'UIInterfaceOrientationLandscapeLeft',
        'UIInterfaceOrientationLandscapeRight',
      ];
      ipadOrientations = [
        'UIInterfaceOrientationPortrait',
        'UIInterfaceOrientationPortraitUpsideDown',
        'UIInterfaceOrientationLandscapeLeft',
        'UIInterfaceOrientationLandscapeRight',
      ];
    }

    const arrayXml = (items) =>
      `<array>\n${items.map((o) => `\t\t<string>${o}</string>`).join('\n')}\n\t</array>`;

    plist = setPlistKey(plist, 'UISupportedInterfaceOrientations', arrayXml(iphoneOrientations));
    plist = setPlistKey(plist, 'UISupportedInterfaceOrientations~ipad', arrayXml(ipadOrientations));

    writeFileSync(plistPath, plist, 'utf8');
  }

  // 2. project.pbxproj bundle ID + versions
  const pbxPath = resolve(iosDir, 'App/App.xcodeproj/project.pbxproj');
  if (existsSync(pbxPath)) {
    let pbx = readFileSync(pbxPath, 'utf8');
    pbx = pbx.replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${cfg.appId};`);
    pbx = pbx.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${cfg.version ?? '1.0.0'};`);
    pbx = pbx.replace(
      /CURRENT_PROJECT_VERSION = [^;]+;/g,
      `CURRENT_PROJECT_VERSION = ${Number(cfg.versionCode ?? 1)};`,
    );
    writeFileSync(pbxPath, pbx, 'utf8');
  }

  console.log(`[config] Applied iOS settings (${cfg.appId} v${cfg.version} [${cfg.versionCode}], orientation=${cfg.orientation})`);
}

applyAndroid();
applyIos();
