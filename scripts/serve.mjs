// Serves the built front end and the API from one Node process, for local use.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nodeHandler } from '../backend/app.js';

const root = fileURLToPath(new URL('../frontend/dist', import.meta.url));
const port = Number(process.env.PORT) || 4141;
process.env.PGLITE_DIR ??= fileURLToPath(new URL('../.data', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.woff': 'font/woff' };

createServer(async (req, res) => {
  if (req.url.startsWith('/api/')) return nodeHandler(req, res);
  try {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\]|\.\.)+/, '');
    const file = extname(path) ? join(root, path) : join(root, 'index.html');
    const data = await readFile(file);
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(data);
  } catch {
    res.statusCode = 404;
    res.end('Not found');
  }
}).listen(port, () => console.log(`Smart Zakat on http://localhost:${port}`));
