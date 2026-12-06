// Dependency-free local static preview. Run: node preview.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
const root = fileURLToPath(new URL('.', import.meta.url));
const siteRoot = resolve(root);
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT) || 4173;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
createServer(async (request, response) => {
  try {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(siteRoot, '.' + (pathname === '/' ? '/index.html' : pathname));
    const publicFiles = ['index.html', 'styles.css', 'script.js'].map(name => resolve(siteRoot, name));
    if (!publicFiles.includes(file) && !file.startsWith(resolve(siteRoot, 'assets') + sep)) { response.writeHead(404).end('Not found'); return; }
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(request.method === 'HEAD' ? undefined : content);
  } catch { response.writeHead(404).end('Not found'); }
}).listen(port, host, () => {
  console.log(`Local:   http://127.0.0.1:${port}`);
  if (host === '0.0.0.0' || host === '::') {
    for (const iface of Object.values(networkInterfaces())) {
      for (const addr of iface || []) {
        if (addr.family === 'IPv4' && !addr.internal) console.log(`Network: http://${addr.address}:${port}`);
      }
    }
  }
});
