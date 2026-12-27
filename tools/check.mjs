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
 *     says "Submit" or "Learn more";
 *   - a page breaks one of the rules of Aneal's "Website and app checker" that can be read from the files (the rule's
 *     number is in each message): a picture with no width and height (11.4), a field with no label of its own (10.4),
 *     one word of a heading set apart in italics or bold (2.10), no favicon (16.2);
 *   - the shared styles break one: a sixth text size (5.2), anything animated but position and fade (13.5), anything
 *     that moves for ever other than the strip of reviews Aneal asked for (section 13), a size taken from 100vh (14.3),
 *     something that grows from nothing (13.1), a gradient on a button (2.3), a coloured bar down the side of a quote
 *     (2.12), a monospace font (2.14), an outline switched off (15.2).
 * What can only be judged on a screen (contrast, sideways scroll, tap sizes, the keyboard, less movement) is checked
 * by  node tools/look.mjs.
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
  'terms.html': '4a0d708da34b5c736886af2e15a256b675ae5128751219d49c516f2a2cf62252',
};
/* Blocks carried over from the live site as they are, each held to its fingerprint. The CRM reads the CV form's fields
   by name and the form's script decides what a visitor is told, so neither changes without Aneal's yes; the script on
   the page after it counts the one Meta Lead and plays his film. In the page each block sits between
   <!-- kept:NAME --> and <!-- /kept:NAME -->. tools/form.mjs proves the same thing by driving the form in a browser. */
const KEPT = {
  'cv-score.html': { form: '469590c2a86a539d174795d1b22bdabf6ffd7d0ad3082ee2ad6dc78ec53fb542', 'form-script': '08e150be89aeedce8689a7877084101474e3660ba1debb339b8e48459e09d904' },
  'cv-score-introduction.html': { 'after-script': '6c353afc5921200408222b436d9f1acbfc4e53d4ac7bcd882d7a466e3c9c9c7b' },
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
  if (/\bthe AI\b(?! (training|skills|tools))/i.test(t)) fail(f, '"the AI" ' + where, t);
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
    if (['script', 'img', 'source', 'video', 'audio', 'iframe', 'track'].includes(e.tag)) loads.push(attr(e.attrs, 'src'), attr(e.attrs, 'srcset'), attr(e.attrs, 'poster'));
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
    if (e.tag === 'img' && (!attr(e.attrs, 'width') || !attr(e.attrs, 'height'))) fail(f, '11.4 a picture with no width and height, so the page jumps as it loads', attr(e.attrs, 'src'));
    if (['input', 'select', 'textarea'].includes(e.tag) && !/^(hidden|radio|checkbox|submit|button)$/.test(attr(e.attrs, 'type') || '') && attr(e.attrs, 'aria-hidden') !== 'true') {
      const id = attr(e.attrs, 'id'); if (!id || !els.some(l => l.tag === 'label' && attr(l.attrs, 'for') === id)) fail(f, '10.4 a field with no label of its own', id || attr(e.attrs, 'name'));
    }
  }
  if (!find('link', a => /\bicon\b/.test(attr(a, 'rel') || '')).length) fail(f, '16.2 no favicon');
  for (const h of html.matchAll(/<(h[1-3])\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const inner = h[2].replace(/<span><i>([\s\S]*?)<\/i><\/span>/g, '$1');      // the line wrappers of an opening headline
    if (/<(em|i|b|strong|mark)\b|style="[^"]*color/.test(inner)) fail(f, '2.10 a heading with one part in another style', h[2].replace(/<[^>]+>/g, ''));
  }
  for (const t of texts) if (/^\s*0?\d\s*[.)]?\s*$/.test(t.text) && /^(span|b|i|small|p|div|em|strong)$/.test(t.inTag)) warns.push(f + ': 2.9 a number on its own: keep it only where the order matters: "' + t.text.trim() + '"');
  for (const t of texts) if (!t.verbatim) { const m = /(?:^|[.] )([A-Z][^.?]{2,26}[.]) ([A-Z][^.?]{2,26}[.])(?: |$)/.exec(t.text.replace(/\s+/g, ' ')); if (m && m[1].split(' ').length <= 4 && m[2].split(' ').length <= 4) warns.push(f + ': 7.3 two clipped sentences in a row: ' + m[0].trim()); }
  for (const t of texts) if (!t.verbatim) voice(f, 'in the words on the page', t.text);

  for (const [name, want] of Object.entries(KEPT[f] || {})) {
    const m = new RegExp('<!-- kept:' + name + ' -->([\\s\\S]*?)<!-- /kept:' + name + ' -->').exec(html);
    if (!m) { fail(f, 'the block kept from the live site was not found: ' + name); continue; }
    const inner = m[1].trim().replace(/^<script>/, '').replace(/<\/script>$/, ''), sum = createHash('sha256').update(inner).digest('hex');
    if (sum !== want) fail(f, 'a block that must stay as it is on the live site has changed (' + name + ')', sum);
  }
  if (LEGAL[f]) {
    const m = /<div[^>]*\bdata-legal\b[^>]*>[\s\S]*?<!-- \/legal -->/.exec(html);
    if (!m) fail(f, 'the legal text block (data-legal ... <!-- /legal -->) was not found');
    else { const text = m[0].replace(/<!-- \/legal -->$/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), sum = createHash('sha256').update(text).digest('hex'); if (sum !== LEGAL[f]) fail(f, 'the legal text is not word for word the approved text', sum); }
  }
}

// Styles and scripts the pages share must not reach for another site either.
const walk = d => readdirSync(join(root, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const HUGE = /^(\.logo|\.word|\.mq\.big \.t|\.story \.t|\.card3 b|details\.(f|more) summary::after)$/;   // the logo's lettering, the giant lines of the look, and the plus sign
const MOVES = /^(transform|opacity|filter|translate|scale|rotate)$/;
for (const f of walk('assets')) {
  if (!f.endsWith('.css')) continue;
  const css = readFileSync(join(root, f), 'utf8'), flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  if (/@import|url\(\s*['"]?(https?:)?\/\//.test(css)) fail(f, 'a style that loads from another site');
  for (const u of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) { const target = join(root, f, '..', u[1].replace(/[?#].*$/, '')); if (!u[1].startsWith('data:') && !existsSync(target)) fail(f, 'a file that does not exist', u[1]); }
  if (/\b100vh\b/.test(flat)) fail(f, '14.3 a size taken from 100vh: use 100svh');
  if (/scale\(0\)/.test(flat)) fail(f, '13.1 something that grows from nothing: scale(0)');
  for (const r of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = r[1].trim().replace(/\s+/g, ' '), body = r[2];
    if (sel.startsWith('@')) continue;
    for (const d of body.matchAll(/(?:^|;)\s*(font|font-size)\s*:\s*([^;]+)/g)) if (!/var\(--t-(display|title|head|body|label|small)\)/.test(d[2]) && d[2].trim() !== 'inherit' && !sel.split(',').every(x => HUGE.test(x.trim()))) fail(f, '5.2 a text size outside the five styles', sel + ' { ' + d[1] + ':' + d[2].trim() + ' }');
    for (const d of body.matchAll(/(?:^|;)\s*transition\s*:\s*([^;]+)/g)) for (const part of d[1].split(/,(?![^(]*\))/)) { const prop = part.trim().split(/\s+/)[0]; if (prop !== 'none' && !MOVES.test(prop)) fail(f, '13.5 something animated other than position and fade', sel + ' { transition:' + part.trim() + ' }'); }
    if (/animation[^;]*\binfinite\b/.test(body) && !/\.strip\b/.test(sel)) fail(f, 'section 13: something that moves for ever', sel);
    if (/\.btn\b/.test(sel) && /gradient\(/.test(body)) fail(f, '2.3 a gradient on a button', sel);
    // A heading that a script moves the focus to is not a control, and the money box shows its outline on the box around it.
    if (/outline\s*:\s*(none|0)\b/.test(body) && !/^(h[1-6]:focus)(,h[1-6]:focus)*$/.test(sel) && sel !== '.money input') fail(f, '15.2 an outline switched off', sel);
    if (/border-(left|inline-start)(-width)?\s*:\s*([2-9]|\d\d)/.test(body)) fail(f, '2.12 a coloured bar down the side of a box', sel);
    if (/monospace/.test(body) && !/\b(code|pre|kbd|samp)\b/.test(sel)) fail(f, '2.14 a monospace font on something that is not code', sel);
  }
}
{ const css = readFileSync(join(root, 'assets/site.css'), 'utf8'), sizes = new Set([...css.matchAll(/--t-(?:display|title|head|body|label|small):\d+ ([^/]+)\//g)].map(m => m[1]));
  if (sizes.size > 5) fail('assets/site.css', '5.2 more than five text sizes', [...sizes].join(' | '));
  if (!/\.bar\{[^}]*env\(safe-area-inset-bottom/.test(css)) fail('assets/site.css', '14.4 the fixed bar does not keep clear of the home bar');
  if (!/text-underline-offset/.test(css)) fail('assets/site.css', '5.10 link underlines are not moved clear of the letters');
  if (!/h1\{[^}]*text-wrap:balance/.test(css) || !/(^|[},])p\{[^}]*text-wrap:pretty/m.test(css)) fail('assets/site.css', '5.3 headings and paragraphs are not kept from leaving one word alone');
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
