import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const resourcesDir = resolve(root, 'resources');
const iconPath = resolve(resourcesDir, 'icon.png');
const splashPath = resolve(resourcesDir, 'splash.png');

if (existsSync(iconPath) && existsSync(splashPath)) {
  console.log('[assets] resources/icon.png and resources/splash.png already exist — skipping defaults');
  process.exit(0);
}

const cfg = JSON.parse(readFileSync(resolve(root, 'game.config.json'), 'utf8'));
const bgHex = cfg.backgroundColor ?? '#FFF6DC';

// Resolve sharp from @capacitor/assets dependency tree
const { default: sharp } = await import('sharp');

mkdirSync(resourcesDir, { recursive: true });

const mascotCandidates = [
  resolve(root, 'www/assets/sprites/mascot_idle.png'),
  resolve(root, 'www/assets/sprites/tarsi_senang.png'),
  resolve(root, 'www/assets/sprites/menu_card_bentuk.png'),
];
const mascotPath = mascotCandidates.find((p) => existsSync(p));

if (!existsSync(iconPath)) {
  if (mascotPath) {
    const mascot = await sharp(mascotPath).resize(780, 780, { fit: 'inside' }).png().toBuffer();
    await sharp({
      create: { width: 1024, height: 1024, channels: 4, background: bgHex },
    })
      .composite([{ input: mascot, gravity: 'center' }])
      .png()
      .toFile(iconPath);
  } else {
    await sharp({
      create: { width: 1024, height: 1024, channels: 4, background: bgHex },
    })
      .png()
      .toFile(iconPath);
  }
  console.log('[assets] Generated default resources/icon.png (1024x1024)');
}

if (!existsSync(splashPath)) {
  if (mascotPath) {
    const mascot = await sharp(mascotPath).resize(960, 960, { fit: 'inside' }).png().toBuffer();
    await sharp({
      create: { width: 2732, height: 2732, channels: 4, background: bgHex },
    })
      .composite([{ input: mascot, gravity: 'center' }])
      .png()
      .toFile(splashPath);
  } else {
    await sharp({
      create: { width: 2732, height: 2732, channels: 4, background: bgHex },
    })
      .png()
      .toFile(splashPath);
  }
  console.log('[assets] Generated default resources/splash.png (2732x2732)');
}
