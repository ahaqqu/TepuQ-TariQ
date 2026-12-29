import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const positional = args.filter((a) => !a.startsWith('--'));

if (positional.length === 0) {
  console.error('Usage: npm run import -- <path-to-pillowfort.zip> [--no-sync] [--no-upstream-src]');
  process.exit(1);
}

const zipPath = resolve(positional[0]);
if (!existsSync(zipPath)) {
  console.error(`[import] File not found: ${zipPath}`);
  process.exit(1);
}

const root = process.cwd();
const wwwDir = resolve(root, 'www');
const upstreamSrcDir = resolve(root, 'upstream-src');
const skipSync = flags.has('--no-sync');
const skipUpstreamSrc = flags.has('--no-upstream-src');

const tempDir = mkdtempSync(join(tmpdir(), 'pillowfort-import-'));

try {
  console.log(`[import] Extracting ${basename(zipPath)}...`);
  const unzipResult = spawnSync('unzip', ['-q', zipPath, '-d', tempDir], { stdio: 'inherit' });
  if (unzipResult.status !== 0) {
    throw new Error(`unzip exited with code ${unzipResult.status}`);
  }

  // Handle zips that wrap everything inside a single top-level folder
  let payloadRoot = tempDir;
  const topEntries = readdirSync(tempDir).filter((e) => e !== '__MACOSX' && e !== '.DS_Store');
  if (topEntries.length === 1) {
    const candidate = join(tempDir, topEntries[0]);
    if (statSync(candidate).isDirectory() && !existsSync(join(tempDir, 'index.html'))) {
      payloadRoot = candidate;
    }
  }

  if (existsSync(join(payloadRoot, 'project.godot'))) {
    throw new Error(
      'This archive looks like a Pillowfort Godot export (contains project.godot). ' +
        'Use the Godot export workflow instead of the Capacitor Standard shell.',
    );
  }

  if (!existsSync(join(payloadRoot, 'index.html'))) {
    throw new Error('Invalid Pillowfort Standard archive: missing index.html');
  }

  // 1. Clean www/ and copy runtime files (exclude src/ so TS source stays out of the binary)
  rmSync(wwwDir, { recursive: true, force: true });
  mkdirSync(wwwDir, { recursive: true });

  const entries = readdirSync(payloadRoot);
  for (const entry of entries) {
    if (entry === '__MACOSX' || entry === '.DS_Store') continue;
    const from = join(payloadRoot, entry);
    if (entry === 'src') {
      if (!skipUpstreamSrc) {
        rmSync(upstreamSrcDir, { recursive: true, force: true });
        cpSync(from, upstreamSrcDir, { recursive: true });
        console.log('[import] Synced TypeScript source to upstream-src/ (excluded from app binary)');
      }
      continue;
    }
    cpSync(from, join(wwwDir, entry), { recursive: true });
  }

  // 2. Build mobile-bridge.js into www/
  execFileSync(process.execPath, [resolve(root, 'scripts/build-bridge.mjs')], {
    cwd: root,
    stdio: 'inherit',
  });

  // 3. Inject mobile-bridge.js right before dist/bundle.js (or </body>) in www/index.html
  const indexPath = join(wwwDir, 'index.html');
  let html = readFileSync(indexPath, 'utf8');
  const bridgeTag = '<script src="mobile-bridge.js"></script>';

  if (!html.includes('mobile-bridge.js')) {
    const bundleScriptRe = /(<script\s+[^>]*src=["']\.?\/?dist\/bundle\.js["'][^>]*><\/script>)/i;
    if (bundleScriptRe.test(html)) {
      html = html.replace(bundleScriptRe, `${bridgeTag}\n  $1`);
    } else if (html.includes('</body>')) {
      html = html.replace('</body>', `  ${bridgeTag}\n</body>`);
    } else {
      html += `\n${bridgeTag}\n`;
    }
    writeFileSync(indexPath, html, 'utf8');
    console.log('[import] Injected mobile-bridge.js into www/index.html');
  }

  // 4. Record import metadata
  const metadata = {
    sourceZip: basename(zipPath),
    importedAt: new Date().toISOString(),
  };
  writeFileSync(join(wwwDir, '.pillowfort-import.json'), `${JSON.stringify(metadata, null, 2)}\n`);

  // 5. Run size check
  execFileSync(process.execPath, [resolve(root, 'scripts/check-size.mjs')], {
    cwd: root,
    stdio: 'inherit',
  });

  // 6. Sync Capacitor native projects if present
  const hasNative = existsSync(resolve(root, 'android')) || existsSync(resolve(root, 'ios'));
  if (!skipSync && hasNative) {
    console.log('[import] Syncing Capacitor native projects...');
    execFileSync('npx', ['cap', 'sync'], { cwd: root, stdio: 'inherit' });
    execFileSync(process.execPath, [resolve(root, 'scripts/apply-config.mjs')], {
      cwd: root,
      stdio: 'inherit',
    });
  } else if (!hasNative) {
    console.log('[import] Skipping cap sync (android/ and ios/ not added yet)');
  }

  console.log('[import] Done!');
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
