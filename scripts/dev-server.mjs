import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(new URL('..', import.meta.url))));
const port = Number(process.env.PORT || 4173);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

const server = createServer((req, res) => {
  const urlPath = req.url === '/' ? '/examples/demo.html' : req.url || '/examples/demo.html';
  const target = normalize(join(root, urlPath));

  if (!target.startsWith(root) || !existsSync(target)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const resolved = statSync(target).isDirectory() ? join(target, 'index.html') : target;
  const type = mimeTypes[extname(resolved)] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': type });
  createReadStream(resolved).pipe(res);
});

server.listen(port, () => {
  console.log(`TraceLab demo running at http://localhost:${port}/examples/demo.html`);
});
