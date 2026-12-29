import { once } from 'node:events';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const types = {
  '.html': 'text/html',
  '.txt': 'text/plain; charset=utf-8',
  '': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2'
};

// Each run gets a new origin. Retain even closed sockets so a reconnect cannot
// erase traffic. The server reads what the browser sent and writes what it got.
export async function serve(
  files,
  encoding,
  api,
  { cacheAssets = false } = {}
) {
  const sockets = new Set();
  const requests = [];
  const compress =
    encoding === 'br'
      ? data =>
          brotliCompressSync(data, {
            params: { [constants.BROTLI_PARAM_QUALITY]: 6 }
          })
      : data => gzipSync(data, { level: 6 });
  const assets = new Map();
  for (const [url, contents] of files) {
    assets.set(
      url,
      typeof contents === 'function'
        ? path => compress(contents(path))
        : compress(contents)
    );
  }

  const server = createServer((request, response) => {
    const { method, url } = request;
    const rootForm =
      url.startsWith('/?') && typeof assets.get('/') === 'function';
    const asset = assets.get(rootForm ? '/' : url);
    const json =
      asset === undefined && method === 'GET' ? api?.(url) : undefined;
    const body =
      json !== undefined
        ? compress(json)
        : typeof asset === 'function'
          ? asset(url)
          : asset;
    requests.push({ method, url, [encoding]: body?.length });
    if (method !== 'GET' || !body) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Cache-Control':
        cacheAssets && /\.(?:js|css)$/.test(url)
          ? 'private, max-age=600'
          : 'no-store',
      'Content-Encoding': encoding,
      'Content-Length': body.length,
      'Content-Type':
        json !== undefined
          ? 'application/json'
          : types[extname(rootForm ? '/' : url)]
    });
    response.end(body);
  });
  server.on('connection', socket => sockets.add(socket));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  return {
    url: 'http://127.0.0.1:' + server.address().port,
    requests,
    snapshot() {
      let sent = 0;
      let received = 0;
      for (const socket of sockets) {
        sent += socket.bytesRead;
        received += socket.bytesWritten;
      }
      return {
        requests: requests.length,
        sent,
        received,
        total: sent + received
      };
    },
    close: () => server.close()
  };
}
