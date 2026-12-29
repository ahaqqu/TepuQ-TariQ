import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = process.cwd();
const wwwDir = resolve(root, 'www');
const requestedPort = Number(process.env.PORT || 4321);
const strictPort = Boolean(process.env.PORT && process.env.PORT.trim() !== '');
const host = process.env.HOST ?? '127.0.0.1';

if (!existsSync(join(wwwDir, 'index.html'))) {
  console.error('[preview] www/index.html not found. Run `npm run import -- <zip>` first.');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const relPath = normalize(urlPath === '/' ? '/index.html' : urlPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = join(wwwDir, relPath);

  if (!filePath.startsWith(wwwDir) || !existsSync(filePath) || statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  createReadStream(filePath).pipe(res);
});

let currentPort = requestedPort;
const maxAttempts = 20;
let attempts = 0;

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE' && !strictPort && attempts < maxAttempts) {
    attempts += 1;
    const prev = currentPort;
    currentPort += 1;
    console.warn(`[preview] Port ${prev} is in use, trying ${currentPort}...`);
    server.listen(currentPort, host);
    return;
  }
  console.error(`[preview] Failed to start server on ${host}:${currentPort}:`, err.message);
  process.exit(1);
});

server.on('listening', () => {
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : currentPort;
  console.log(`[preview] Serving www/ at http://${host}:${actualPort}`);
});

server.listen(currentPort, host);
