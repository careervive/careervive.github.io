/*
 * Serves the site on this machine only, with the clean addresses the real host uses ("/about" is about.html), for
 * the checks that open pages in a browser (tools/look.mjs, tools/form.mjs). It sends nothing anywhere.
 */
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { root as here } from './shell.mjs';

/* CV_ROOT serves another copy of the site, for trying a check on the live pages beside the new ones. */
const root = process.env.CV_ROOT || here;

/* The CRM the pages post to. The checks answer for it with stand-in replies and never reach it. */
export const CRM = 'https://cvcrm-production.up.railway.app';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.pdf': 'application/pdf' };

export async function serve() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    for (const t of p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html']) {
      const f = join(root, t);
      if (f.startsWith(root) && existsSync(f) && statSync(f).isFile()) { res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); return res.end(readFileSync(f)); }
    }
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); res.end(existsSync(join(root, '404.html')) ? readFileSync(join(root, '404.html')) : 'Not found');
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { base: 'http://127.0.0.1:' + server.address().port, close: () => server.close() };
}
