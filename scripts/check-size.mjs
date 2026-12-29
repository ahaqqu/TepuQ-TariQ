import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const root = process.cwd();
const wwwDir = resolve(root, 'www');
const gameConfig = JSON.parse(readFileSync(resolve(root, 'game.config.json'), 'utf8'));
const budgetMB = Number(gameConfig.sizeBudgetMB ?? 180);

if (!existsSync(wwwDir)) {
  console.error('[size] www/ does not exist. Run `npm run import -- <zip>` first.');
  process.exit(1);
}

const byExt = new Map();
let totalBytes = 0;
let fileCount = 0;

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full);
    } else {
      fileCount += 1;
      totalBytes += st.size;
      const ext = (extname(entry) || '(none)').toLowerCase();
      const prev = byExt.get(ext) ?? { count: 0, bytes: 0 };
      prev.count += 1;
      prev.bytes += st.size;
      byExt.set(ext, prev);
    }
  }
}

walk(wwwDir);

const totalMB = totalBytes / (1024 * 1024);
console.log(`[size] www/ total: ${totalMB.toFixed(1)} MB across ${fileCount} files (budget: ${budgetMB} MB)`);

const sorted = [...byExt.entries()].sort((a, b) => b[1].bytes - a[1].bytes).slice(0, 8);
for (const [ext, info] of sorted) {
  const mb = info.bytes / (1024 * 1024);
  console.log(`       ${ext.padEnd(8)} ${String(info.count).padStart(4)} files  ${mb.toFixed(2).padStart(7)} MB`);
}

if (totalMB > budgetMB) {
  console.warn(
    `[size] WARNING: Bundle exceeds ${budgetMB} MB budget (Google Play base AAB limit is 200 MB). ` +
      'Consider compressing PNGs/WAVs or enabling Play Asset Delivery.',
  );
}
