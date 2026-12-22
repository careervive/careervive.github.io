#!/usr/bin/env node
/*
 * A click-through copy of the site for a preview:  node tools/preview.mjs <folder to write into>
 *
 * The live site uses addresses that start at the top of the domain ("/about", "/assets/site.css"). A preview is
 * opened from some other folder, so this writes a copy in which every one of those is a relative path, and:
 *   - <html data-preview="1"> is set, so the shared script sends nothing to the CRM;
 *   - the cookie script is left out, so no advert tracking can load from a preview;
 *   - the CRM's address is replaced with one that does not exist, so no form in a preview can send a CV or a message;
 *   - links to other sites open in a new tab.
 * The film on the thank-you page is not copied (27 MB).
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { root, sitePages } from './shell.mjs';

const out = process.argv[2];
if (!out) { console.error('Say where to write the preview: node tools/preview.mjs <folder>'); process.exit(1); }
if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });

const pages = sitePages();
const target = url => {                                // "/about#x" -> "about.html#x"; "/" -> "index.html"; "/articles/" -> "articles/index.html"
  const m = /^\/([^?#]*)([?#].*)?$/.exec(url); if (!m) return null;
  let p = m[1]; const rest = m[2] || '';
  if (p === '' || p.endsWith('/')) p += 'index.html';
  else if (!/\.[a-z0-9]+$/i.test(p)) p += '.html';
  return p + rest;
};
const copyDir = d => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const rel = d + '/' + e.name; if (e.isDirectory()) copyDir(rel); else { mkdirSync(dirname(join(out, rel)), { recursive: true }); copyFileSync(join(root, rel), join(out, rel)); } } };
copyDir('assets'); copyDir('img');

for (const f of pages) {
  const up = '../'.repeat(f.split('/').length - 1);
  let html = readFileSync(join(root, f), 'utf8');
  html = html.replace(/<html\b/, '<html data-preview="1"');
  html = html.replace(/<script src="\/consent\.js" defer><\/script>\n?/, '');
  html = html.replace(/\b(href|src|poster|action)="(\/[^"]*)"/g, (all, a, u) => { const t = target(u); return t ? a + '="' + up + t + '"' : all; });
  html = html.replace(/url\((['"]?)\/(?!\/)/g, 'url($1' + up);
  html = html.replace(/<a\b([^>]*\bhref="https?:\/\/[^"]*"[^>]*)>/g, (all, a) => /\btarget=/.test(a) ? all : '<a' + a + ' target="_blank" rel="noopener">');
  html = html.split('https://cvcrm-production.up.railway.app').join('https://preview.invalid');
  mkdirSync(dirname(join(out, f)), { recursive: true });
  writeFileSync(join(out, f), html);
}
console.log('Preview written to ' + out + ': ' + pages.length + ' pages. Open index.html.');
console.log(pages.join('\n'));
