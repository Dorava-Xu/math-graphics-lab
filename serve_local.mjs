// Local Secure-Context HTTP Server for Real Microphone & Webcam Testing (http://localhost:4173)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || '4173', 10);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

const srv = http.createServer((req, res) => {
  const clean = (req.url || '/').split('?')[0];
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
  const full = path.join(ROOT, rel);
  if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(full)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'Permissions-Policy': 'microphone=(self), camera=(self)'
  });
  fs.createReadStream(full).pipe(res);
});

srv.listen(PORT, '127.0.0.1', () => {
  console.log(`MPY_LOCAL_SERVER_READY http://localhost:${PORT}/index.html?mode=mic&style=fourier`);
});
