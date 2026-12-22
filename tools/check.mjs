#!/usr/bin/env node
/*
 * The gate every page passes before it is released:  node tools/check.mjs
 *
 * It fails (exit 1) when:
 *   - a page's shared head, top or foot is not the current partial;
 *   - a page lacks a title, a description, a canonical address, the social preview tags, lang="en-GB",
 *     <main id="main">, exactly one <h1>, or a known entry key on <body data-entry>;
 *   - a link or a file a page uses points nowhere, or a page loads a script, style, font or picture from another site;
 *   - the Privacy Notice's or the Terms' text is not, word for word, the text Aneal approved;
 *   - words a visitor reads break the voice rules: a banned word, a dash used as a dash, an exclamation mark,
 *     a straight quote, a dot between words, an arrow, an emoji, a heading that is a question, a button that
 *     says "Submit" or "Learn more".
 *
 * Words that are quoted exactly as someone else wrote them (reviews, the legal text, an article, words already
 * approved on the CV score page) are not held to the voice rules: they sit in <blockquote> or under an element
 * that carries data-verbatim.
 */
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { root, sitePages, htmlFiles, withShell } from './shell.mjs';

const LEGAL = {
  'privacy.html': '94572b12e766ac82b8ba7bc3452b0a5ee7864a2e5b523d2d3b6ee24d9aa78444',
  'terms.html': 'b552fd52af871f4243be16cb7a06b43fb77398f6c04a1503ad86cf78163b5735',
};
const ENTRIES = ['home', 'app', 'coaching', 'rise', 'reposition', 'build', 'one-to-one', 'training', 'programmes', 'cv-score', 'thanks', 'results', 'about', 'articles', 'legal', 'other'];
const HASH_OK = new Set(['/programmes#own']);           // read by the page's script, not an element on the page
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const BANNED = /\b(transform\w*|leverag\w*|unlock\w*|unleash\w*|empower\w*|elevat\w*|journey\w*|navigat\w*|seamless\w*|tailor\w*|bespoke|holistic\w*|synerg\w*|ecosystem\w*|maximi[sz]\w*|optimi[sz]\w*|actionable|game[- ]chang\w*|delv\w*|robust\w*|world[- ]class|best[- ]in[- ]class|quiet\w*|costs?|AI coach)\b/i;
const BAD_LABEL = /^(submit|learn more|get started|click here|ok|read more)$/i;

const fails = [], warns = [];
const fail = (f, rule, text) => fails.push(f + ': ' + rule + (text ? ': ' + String(text).replace(/\s+/g, ' ').trim().slice(0, 110) : ''));
const attr = (attrs, name) => { const m = new RegExp('(?:^|\\s)' + name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i').exec(attrs); return m ? (m[2] !== undefined ? m[2] : m[3]) : (new RegExp('(?:^|\\s)' + name + '(?:\\s|$)', 'i').test(attrs) ? '' : null); };
const decode = s => s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// A small reader of our own, tidy HTML: every piece of text with whether it is quoted word for word, and every element.
function read(html) {
  const texts = [], els = [], stack = [];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(script|style)\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/\1>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+)/gi;
  let m;
  while ((m = re.exec(html))) {
    if (m[1]) { els.push({ tag: m[1].toLowerCase(), attrs: m[2] || '', text: '', body: m[3] }); continue; }
    if (m[7] !== undefined) {
      const t = decode(m[7]); if (!t.trim()) continue;
      const verbatim = stack.some(s => s.verbatim), hidden = stack.some(s => s.tag === 'noscript' && false);
      texts.push({ text: t, verbatim, hidden, inTag: stack.length ? stack[stack.length - 1].tag : '' });
      for (const s of stack) s.el.text += t;
      continue;
    }
    if (!m[5]) continue;
    const tag = m[5].toLowerCase(), attrs = m[6] || '';
    if (m[4]) { for (let i = stack.length - 1; i >= 0; i--) if (stack[i].tag === tag) { stack.length = i; break; } continue; }
    const el = { tag, attrs, text: '' }; els.push(el);
    const verbatim = tag === 'blockquote' || tag === 'q' || attr(attrs, 'data-verbatim') !== null;
    if (!VOID.has(tag) && !/\/\s*$/.test(attrs)) stack.push({ tag, el, verbatim });
  }
  return { texts, els };
}

function voice(f, where, text) {
  const t = text.replace(/\s+/g, ' ').trim(); if (!t) return;
  const b = BANNED.exec(t); if (b) fail(f, 'a word the voice guide does not use ("' + b[0] + '") ' + where, t);
  if (/[\u2014\u2013]/.test(t) || /\s-\s/.test(t)) fail(f, 'a dash used as a dash ' + where, t);
  if (/!/.test(t)) fail(f, 'an exclamation mark ' + where, t);
  if (/['"]/.test(t)) fail(f, 'a straight quote or apostrophe ' + where, t);
  if (/\u00b7|\u2022/.test(t)) fail(f, 'a dot between words ' + where, t);
  if (/[\u2190-\u21ff\u203a\u00bb\u27a1\u2794]/.test(t)) fail(f, 'an arrow ' + where, t);
  if (/\p{Extended_Pictographic}/u.test(t.replace(/[\u00a9\u00ae\u2122]/g, ''))) fail(f, 'an emoji ' + where, t);
  if (/\bSTAR\b/.test(t)) fail(f, '"STAR" ' + where, t);
  if (/\bthe AI\b(?! training)/i.test(t)) fail(f, '"the AI" ' + where, t);
  if (/\breal\b/i.test(t)) warns.push(f + ': "real" ' + where + ': check it is not there for effect: ' + t.slice(0, 90));
}

const idsOf = new Map();
function ids(file) {
  if (!idsOf.has(file)) { const set = new Set(); if (existsSync(join(root, file))) for (const e of read(readFileSync(join(root, file), 'utf8')).els) { const id = attr(e.attrs, 'id'); if (id) set.add(id); } idsOf.set(file, set); }
  return idsOf.get(file);
}
function fileFor(url) {                               // "/about" -> "about.html"; "/articles/" -> "articles/index.html"
  const p = url.replace(/[?#].*$/, '').replace(/^\//, '');
  const tries = p === '' || p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html'];
  for (const t of tries) if (existsSync(join(root, t)) && statSync(join(root, t)).isFile()) return t;
  return null;
}

const pages = sitePages();
for (const f of pages) {
  const html = readFileSync(join(root, f), 'utf8'), { texts, els } = read(html);
  if (withShell(html) !== html) fail(f, 'a shared block is out of date: run node tools/shell.mjs');
  const find = (tag, test) => els.filter(e => e.tag === tag && (!test || test(e.attrs)));
  const htmlEl = find('html')[0], body = find('body')[0], noindex = find('meta', a => attr(a, 'name') === 'robots' && /noindex/.test(attr(a, 'content') || '')).length > 0;
  if (!htmlEl || attr(htmlEl.attrs, 'lang') !== 'en-GB') fail(f, '<html lang="en-GB"> is missing');
  if (!find('title')[0] || !find('title')[0].text.trim()) fail(f, 'no <title>');
  if (!find('meta', a => attr(a, 'name') === 'description' && (attr(a, 'content') || '').length > 20).length) fail(f, 'no description');
  if (!noindex && !find('link', a => attr(a, 'rel') === 'canonical' && /^https:\/\/www\.careervive\.io\//.test(attr(a, 'href') || '')).length) fail(f, 'no canonical address');
  if (!noindex) for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) if (!find('meta', a => attr(a, 'property') === p && attr(a, 'content')).length) fail(f, 'no ' + p);
  if (!find('main', a => attr(a, 'id') === 'main').length) fail(f, 'no <main id="main">');
  if (find('h1').length !== 1) fail(f, 'needs exactly one <h1>, has ' + find('h1').length);
  if (!body || !ENTRIES.includes(attr(body.attrs, 'data-entry'))) fail(f, '<body data-entry> is missing or not a known entry key');

  for (const e of els) {
    // Nothing is loaded from another site, and everything a page uses exists.
    const loads = [];
    if (['script', 'img', 'source', 'video', 'audio', 'iframe', 'track'].includes(e.tag)) loads.push(attr(e.attrs, 'src'), attr(e.attrs, 'poster'));
    if (e.tag === 'link' && /stylesheet|preload|icon|manifest|modulepreload/.test(attr(e.attrs, 'rel') || '')) loads.push(attr(e.attrs, 'href'));
    for (const u of loads.filter(Boolean)) {
      if (/^(https?:)?\/\//.test(u)) fail(f, 'loads from another site', u);
      else if (u.startsWith('/') && !fileFor(u)) fail(f, 'a file that does not exist', u);
      else if (!u.startsWith('/') && !u.startsWith('data:')) fail(f, 'a file address that does not start with "/"', u);
    }
    if (e.tag === 'a') {
      const h = attr(e.attrs, 'href');
      if (h === null) continue;
      if (h.startsWith('#')) { if (h.length > 1 && !ids(f).has(h.slice(1))) fail(f, 'a link to a place that is not on the page', h); }
      else if (h.startsWith('/')) {
        const file = fileFor(h); if (!file) { fail(f, 'a link that points nowhere', h); continue; }
        const at = h.indexOf('#'); if (at > 0 && !HASH_OK.has(h.replace(/\?[^#]*/, '')) && file.endsWith('.html') && !ids(file).has(h.slice(at + 1))) fail(f, 'a link to a place that is not on that page', h);
      } else if (!/^(https:\/\/|mailto:|tel:)/.test(h)) fail(f, 'a link that is neither on the site nor https', h);
      if (/^https:\/\/(www\.)?careervive\.io\//.test(h)) fail(f, 'a link to this site written with the full address', h);
    }
    if ((e.tag === 'a' || e.tag === 'button') && BAD_LABEL.test(e.text.replace(/\s+/g, ' ').trim())) fail(f, 'a button or link that does not say what happens next', e.text);
    if (/^h[1-3]$/.test(e.tag) && /\?\s*$/.test(e.text) ) fail(f, 'a heading that is a question', e.text);
    if (e.tag === 'style' && /@import|url\(\s*['"]?(https?:)?\/\//.test(e.body || '')) fail(f, 'a style that loads from another site');
    for (const a of ['alt', 'aria-label', 'placeholder', 'title']) { const v = attr(e.attrs, a); if (v) voice(f, 'in ' + a, decode(v).replace(/'/g, '\u2019')); }
    if (e.tag === 'meta' && ['description', 'og:description', 'og:title'].includes(attr(e.attrs, 'name') || attr(e.attrs, 'property') || '')) voice(f, 'in the page description', decode(attr(e.attrs, 'content') || ''));
    if (e.tag === 'img' && attr(e.attrs, 'alt') === null) fail(f, 'a picture with no alt text', attr(e.attrs, 'src'));
  }
  for (const t of texts) if (!t.verbatim) voice(f, 'in the words on the page', t.text);

  if (LEGAL[f]) {
    const m = /<div[^>]*\bdata-legal\b[^>]*>[\s\S]*?<!-- \/legal -->/.exec(html);
    if (!m) fail(f, 'the legal text block (data-legal ... <!-- /legal -->) was not found');
    else { const text = m[0].replace(/<!-- \/legal -->$/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), sum = createHash('sha256').update(text).digest('hex'); if (sum !== LEGAL[f]) fail(f, 'the legal text is not word for word the approved text', sum); }
  }
}

// Styles and scripts the pages share must not reach for another site either.
const walk = d => readdirSync(join(root, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
for (const f of walk('assets')) {
  if (f.endsWith('.css')) { const css = readFileSync(join(root, f), 'utf8'); if (/@import|url\(\s*['"]?(https?:)?\/\//.test(css)) fail(f, 'a style that loads from another site'); for (const u of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) { const target = join(root, f, '..', u[1].replace(/[?#].*$/, '')); if (!u[1].startsWith('data:') && !existsSync(target)) fail(f, 'a file that does not exist', u[1]); } }
}
// Every full page is in the site map, and nothing in the site map is missing.
if (existsSync(join(root, 'sitemap.xml'))) {
  const map = readFileSync(join(root, 'sitemap.xml'), 'utf8'), locs = [...map.matchAll(/<loc>https:\/\/www\.careervive\.io(\/[^<]*)<\/loc>/g)].map(m => m[1]);
  for (const l of locs) if (!fileFor(l)) fail('sitemap.xml', 'an address with no page', l);
  for (const f of pages) { const html = readFileSync(join(root, f), 'utf8'); if (/name="robots" content="noindex/.test(html)) continue; const c = /rel="canonical" href="https:\/\/www\.careervive\.io(\/[^"]*)"/.exec(html); if (c && !locs.includes(c[1])) fail('sitemap.xml', 'a page that is not listed', c[1]); }
}

if (warns.length) { console.log('To look at (' + warns.length + '):'); for (const w of warns) console.log('  ' + w); }
if (fails.length) { console.log('FAILED (' + fails.length + '):'); for (const x of fails) console.log('  ' + x); process.exit(1); }
console.log('RESULT: ALL PASS (' + pages.length + ' pages, ' + (htmlFiles().length - pages.length) + ' forwarding pages left alone)');
