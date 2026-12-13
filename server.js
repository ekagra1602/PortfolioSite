// Production server: serves the built site from dist/ and the chat API at /api/chat.
// Run with `npm start` after `npm run build`. Needs GROQ_API_KEY in the server environment.
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleChat, handleHealth } from './server/chat.js';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const PORT = Number(process.env.PORT) || 3000;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.gltf': 'model/gltf+json',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const sendFile = (res, file, status = 200) => {
  const ext = path.extname(file).toLowerCase();
  const immutable = file.includes(`${path.sep}assets${path.sep}`);
  res.writeHead(status, {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  createReadStream(file).pipe(res);
};

const isFile = async (p) => {
  try { return (await stat(p)).isFile(); } catch { return false; }
};

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');

  if (pathname === '/api/chat') return handleChat(req, res);
  if (pathname === '/api/health') return handleHealth(req, res);

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }

  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { res.writeHead(400); return res.end(); }

  const file = path.normalize(path.join(DIST, decoded));
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }

  if (await isFile(file)) return sendFile(res, file);
  if (await isFile(path.join(file, 'index.html'))) return sendFile(res, path.join(file, 'index.html'));

  // Unknown asset paths get a real 404; everything else is a client-side route
  if (path.extname(decoded)) { res.writeHead(404); return res.end('Not found'); }
  return sendFile(res, path.join(DIST, 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Listening on ${PORT}${process.env.GROQ_API_KEY ? '' : ' (GROQ_API_KEY not set, chat will use fallback replies)'}`);
});
