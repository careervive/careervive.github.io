#!/usr/bin/env node
/*
 * The shared blocks of every page: what goes in the <head>, the top of the page and the foot of the page.
 * Each lives once, in partials/, and is copied into every page between its markers:
 *
 *   <!-- shell:head -->   ...   <!-- /shell:head -->
 *   <!-- shell:header --> ...   <!-- /shell:header -->
 *   <!-- shell:footer --> ...   <!-- /shell:footer -->
 *
 *   node tools/shell.mjs           copy the partials into every page that has the markers
 *   node tools/shell.mjs --check   change nothing; exit 1 if any page is out of date
 *
 * Never edit a shared block inside a page: edit the partial and run this. Pages without markers (the small
 * forwarding pages) are left alone.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PARTS = ['head', 'header', 'footer'];
const marker = p => new RegExp('(<!-- shell:' + p + ' -->)[\\s\\S]*?(<!-- /shell:' + p + ' -->)');

export function htmlFiles() {
  const out = [];
  for (const dir of ['', 'articles']) for (const f of readdirSync(join(root, dir))) if (f.endsWith('.html')) out.push(dir ? dir + '/' + f : f);
  return out.sort();
}
export const isSitePage = html => PARTS.every(p => marker(p).test(html));
export function sitePages() { return htmlFiles().filter(f => isSitePage(readFileSync(join(root, f), 'utf8'))); }
export function withShell(html) {
  let out = html;
  for (const p of PARTS) { const part = readFileSync(join(root, 'partials', p + '.html'), 'utf8').trim(); out = out.replace(marker(p), (_, a, b) => a + '\n' + part + '\n' + b); }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check'); let stale = 0, done = 0;
  for (const f of sitePages()) {
    const path = join(root, f), html = readFileSync(path, 'utf8'), next = withShell(html);
    if (next === html) continue;
    if (check) { console.log('out of date: ' + f); stale++; } else { writeFileSync(path, next); console.log('updated: ' + f); done++; }
  }
  if (check && stale) { console.log(stale + ' page(s) need: node tools/shell.mjs'); process.exit(1); }
  console.log(check ? 'Every page has the current shared blocks.' : (done ? done + ' page(s) updated.' : 'Nothing to update.'));
}
