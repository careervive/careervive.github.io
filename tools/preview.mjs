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
 * The two films of 22 December 2026 are copied (their web copies, about 35 MB together), so they play in a preview.
 * Aneal's own film on the thank-you page is not copied (27 MB): there its play button leads to a short note.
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
mkdirSync(join(out, 'media'), { recursive: true });
for (const f of readdirSync(join(root, 'media'))) if (/^careervive-.*\.mp4$/.test(f)) copyFileSync(join(root, 'media', f), join(out, 'media', f));
// While the site is being built, a link to a page that is not in the preview yet goes to a short note instead of an error.
const built = t => { const f = t.replace(/[?#].*$/, ''); return pages.includes(f) || existsSync(join(out, f)); };
writeFileSync(join(out, 'soon.html'), '<!doctype html><html lang="en-GB" data-preview="1"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not in the preview yet</title><link rel="stylesheet" href="assets/site.css"></head><body><main class="in" style="padding-block:96px"><div class="stack s3"><h1>This page isn\u2019t in the preview yet</h1><p class="lead">It is still being rebuilt. The pages that are ready are in the list at the top of the preview.</p><div><a class="btn ghost" href="index.html">Back to the home page</a></div></div></main></body></html>');

for (const f of pages) {
  const up = '../'.repeat(f.split('/').length - 1);
  let html = readFileSync(join(root, f), 'utf8');
  html = html.replace(/<html\b/, '<html data-preview="1"');
  html = html.replace(/<script src="\/consent\.js" defer><\/script>\n?/, '');
  html = html.replace(/\b(href|src|srcset|poster|action)="(\/[^"]*)"/g, (all, a, u) => { const t = target(u); if (!t) return all; return a + '="' + up + (built(t) ? t : 'soon.html') + '"'; });
  html = html.replace(/url\((['"]?)\/(?!\/)/g, 'url($1' + up);
  html = html.replace(/<a\b([^>]*\bhref="https?:\/\/[^"]*"[^>]*)>/g, (all, a) => /\btarget=/.test(a) ? all : '<a' + a + ' target="_blank" rel="noopener">');
  html = html.split('https://cvcrm-production.up.railway.app').join('https://preview.invalid');
  mkdirSync(dirname(join(out, f)), { recursive: true });
  writeFileSync(join(out, f), html);
}
console.log('Preview written to ' + out + ': ' + pages.length + ' pages. Open index.html.');
console.log(pages.join('\n'));
