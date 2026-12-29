#!/usr/bin/env node
/*
 * What each page tells a search engine and a sharing site:  node tools/seo.mjs
 *
 * Aneal, 23 December 2026: "Launch the new site pls ensuring all SEO is set and SEO thumbnails. Keep the text
 * extremely simple on thumbnails. Just first principle SpaceX titles".
 *
 * A page's title and its description are written in the page itself, once. Everything that only repeats them is
 * written by this tool, so it cannot drift: the tags a sharing site reads (Open Graph and Twitter), the page's
 * thumbnail, the trail of pages above it (for search results), and the sitemap.
 *
 *   node tools/seo.mjs            checks every page and the site's files, and changes nothing (exit 1 on a fault)
 *   node tools/seo.mjs --write    writes those tags into every page, and the sitemap, then checks
 *
 * The sitemap gives each page the day its words last changed. --write keeps every day as it is (a page new to the
 * sitemap gets today). Say which pages' words changed, and the day is set for those:
 *   node tools/seo.mjs --write --changed index.html,rise.html     today, for those two
 *   node tools/seo.mjs --write --all-changed --day 2026-12-24     that day, for every page
 *
 * The table below is the one place that says, for each page, the few words on its thumbnail, the photograph behind
 * them and the pages above it. `node tools/og.mjs` draws the thumbnails from the same table.
 *
 * It fails when:
 *   - a page that is not in the table exists, or a page in the table does not;
 *   - a title is missing, longer than 60 characters or used twice; a description is missing, shorter than 50 or
 *     longer than 165 characters, or used twice; a page has no single main heading (h1);
 *   - a page's own address (canonical) is not its address on www.careervive.io;
 *   - the tags this tool writes are not exactly what it would write now (run it with --write);
 *   - a thumbnail is missing, is not 1200 by 630, or weighs more than 300 KB (some apps then show no picture);
 *   - a page that should stay out of search does not say noindex, or one that should be found does;
 *   - the sitemap does not list exactly the pages that should be found, or robots.txt does not name the sitemap;
 *   - a forwarding page does not forward at once, to an address that exists, saying noindex and where it moved to;
 *   - structured data on a page cannot be read.
 */
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root, sitePages } from './shell.mjs';

export const SITE = 'https://www.careervive.io';
export const BRAND = 'CareerVive';

/* The accents: yellow for the site and for Rise, pink for Reposition, deep red for Build (assets/site.css) */
const YELLOW = '#F5B841', PINK = '#EC5C9A', RED = '#C8102E';

/*
 * file    the page
 * thumb   its thumbnail, under img/og/. Each has an address of its own, new at the launch of 24 December 2026, because
 *         sharing sites keep a picture by its address: a new picture at an old address can go on showing the old one.
 *         img/og.jpg, the one address the site had before, is kept as a copy of the home page's for older links.
 * words   the words on the thumbnail: the name of the thing, and nothing else
 * photo   the photograph behind them, from img/ (the page's own opening photograph)
 * above   the pages above it, for the trail a search result shows: [name, address]
 * name    its own name in that trail
 * find    false for a page that stays out of search
 */
export const PAGES = [
  { file: 'index.html', thumb: 'og/careervive.jpg', words: BRAND, photo: 'cv-bridge.jpg' },
  { file: 'cv-score.html', thumb: 'og/cv-score.jpg', words: 'Free CV score', photo: 'cv-roof.jpg', name: 'Free CV score' },
  { file: 'job-search-os.html', thumb: 'og/job-search-os.jpg', words: 'Job Search OS', photo: 'cv-city.jpg', name: 'Job Search OS' },
  { file: 'programmes.html', thumb: 'og/programmes.jpg', words: 'Programmes', photo: 'cv-river.jpg', name: 'Programmes' },
  { file: 'coaching.html', thumb: 'og/coaching.jpg', words: 'Coaching', photo: 'cv-dusk.jpg', name: 'Coaching' },
  { file: 'rise.html', thumb: 'og/rise.jpg', words: 'Rise', photo: 'cv-up.jpg', accent: YELLOW, name: 'Rise', above: [['Coaching', '/coaching']] },
  { file: 'reposition.html', thumb: 'og/reposition.jpg', words: 'Reposition', photo: 'cv-river.jpg', accent: PINK, name: 'Reposition', above: [['Coaching', '/coaching']] },
  { file: 'build.html', thumb: 'og/build.jpg', words: 'Build', photo: 'cv-grid.jpg', accent: RED, name: 'Build', above: [['Coaching', '/coaching']] },
  { file: 'one-to-one.html', thumb: 'og/one-to-one.jpg', words: 'One to one', photo: 'cv-roof.jpg', name: 'One to one' },
  { file: 'training.html', thumb: 'og/training.jpg', words: 'Training', photo: 'cv-glass.jpg', name: 'Training' },
  { file: 'results.html', thumb: 'og/results.jpg', words: 'Results', photo: 'cv-glass.jpg', name: 'Results' },
  { file: 'about.html', thumb: 'og/about.jpg', words: 'About', photo: 'cv-dusk.jpg', name: 'About' },
  { file: 'articles/index.html', thumb: 'og/articles.jpg', words: 'Articles', photo: 'cv-river.jpg', name: 'Articles' },
  { file: 'articles/human-intelligence-is-about-to-evolve.html', thumb: 'og/human-intelligence.jpg', words: 'Human intelligence is about to evolve', photo: 'cv-grid.jpg', name: 'Human intelligence is about to evolve', above: [['Articles', '/articles/']] },
  { file: 'privacy.html', thumb: 'og/privacy.jpg', words: 'Privacy', photo: 'cv-bridge.jpg', name: 'Privacy' },
  { file: 'terms.html', thumb: 'og/terms.jpg', words: 'Terms', photo: 'cv-bridge.jpg', name: 'Terms' },
  { file: 'cv-score-introduction.html', thumb: 'og/careervive.jpg', words: BRAND, find: false },
  { file: 'start.html', thumb: 'og/careervive.jpg', words: BRAND, find: false },
  { file: '404.html', thumb: 'og/careervive.jpg', words: BRAND, find: false },
];
export const ACCENT = YELLOW;
/* The address the one sharing picture had before the launch: kept, as a copy of the home page's thumbnail */
export const OLD_THUMB = 'og.jpg';
/* The thumbnails to draw: one for each different picture */
export const THUMBS = PAGES.filter((p, i) => p.photo && PAGES.findIndex(q => q.thumb === p.thumb) === i);

/* "/about" for about.html, "/" for index.html, "/articles/" for articles/index.html */
export const address = f => '/' + f.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
const one = (s, re) => (re.exec(s) || [])[1];
const attr = s => s.replace(/&(?!amp;|quot;|lt;|gt;|#\d+;|nbsp;)/g, '&amp;').replace(/"/g, '&quot;');
const START = '<meta property="og:type"', END = '<!-- shell:head -->';
const CRUMBS = /<script type="application\/ld\+json" data-seo="trail">[\s\S]*?<\/script>\n?/;

/* The part of a page's head this tool writes, worked out from the page's own title and description */
export function tagsFor(page, html) {
  const head = html.slice(0, html.indexOf('</head>'));
  const title = one(head, /<title>([^<]*)<\/title>/) || '', desc = one(head, /<meta name="description" content="([^"]*)"/) || '';
  const type = one(head, /<meta property="og:type" content="([^"]*)"/) || 'website';
  const url = SITE + address(page.file), img = SITE + '/img/' + page.thumb;
  const shown = title.replace(new RegExp('\\s*\\|\\s*' + BRAND + '$'), '');   // the site's name is given once, as og:site_name
  const alt = attr(page.words === BRAND ? BRAND : page.words + ', ' + BRAND);
  const here = page.file !== '404.html';                                       // a page that is not found has no address of its own
  return [
    page.find === false ? null : '<meta name="robots" content="max-image-preview:large">',
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${shown}">`,
    `<meta property="og:description" content="${desc}">`,
    here ? `<meta property="og:url" content="${url}">` : null,
    `<meta property="og:image" content="${img}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${alt}">`,
    `<meta name="twitter:title" content="${shown}">`,
    `<meta name="twitter:description" content="${desc}">`,
    `<meta name="twitter:image" content="${img}">`,
    `<meta name="twitter:image:alt" content="${alt}">`,
  ].filter(Boolean).join('\n') + '\n';
}
/* The trail of pages above this one, as a search engine reads it. The home page and the pages kept out of search have none. */
export function trailFor(page) {
  if (!page.name || page.find === false) return '';
  const steps = [['Home', '/'], ...(page.above || []), [page.name, address(page.file)]];
  const data = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: steps.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + to })) };
  return '<script type="application/ld+json" data-seo="trail">' + JSON.stringify(data) + '</script>\n';
}
/* A page with this tool's tags in place */
export function withSeo(page, html) {
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a < 0 || b < 0 || a > b) throw new Error(page.file + ': the sharing tags or the shared block are not where they are expected');
  const lead = html.slice(0, a).replace(/<meta name="robots" content="max-image-preview:large">\n/, '');
  let out = lead + tagsFor(page, html) + html.slice(b);
  out = out.replace(CRUMBS, '');
  const end = out.indexOf('</head>');
  return out.slice(0, end) + trailFor(page) + out.slice(end);
}
/* The sitemap: every page that should be found, each with the day it last changed (kept from the sitemap as it stands) */
export function sitemapFor(old, changed, today) {
  const was = Object.fromEntries([...old.matchAll(/<loc>([^<]*)<\/loc>\s*<lastmod>([^<]*)<\/lastmod>/g)].map(m => [m[1], m[2]]));
  const rows = PAGES.filter(p => p.find !== false).map(p => { const loc = SITE + address(p.file); return `  <url><loc>${loc}</loc><lastmod>${changed.has(p.file) || !was[loc] ? today : was[loc]}</lastmod></url>`; });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows.join('\n') + '\n</urlset>\n';
}

/* The size of a JPEG, read from the file itself */
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xFF) return null;
    const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const write = process.argv.includes('--write');
  const faults = []; let checks = 0;
  const ok = (cond, what) => { checks++; if (!cond) faults.push(what); };
  const real = sitePages();

  if (write) {
    const changed = new Set();
    for (const p of PAGES) {
      const path = join(root, p.file); if (!existsSync(path)) continue;
      const html = readFileSync(path, 'utf8'), next = withSeo(p, html);
      if (next !== html) { writeFileSync(path, next); changed.add(p.file); console.log('updated: ' + p.file); }
    }
    const arg = name => { const i = process.argv.indexOf(name); return i < 0 ? '' : process.argv[i + 1] || ''; };
    const today = /^\d{4}-\d{2}-\d{2}$/.test(arg('--day')) ? arg('--day') : new Date().toISOString().slice(0, 10);
    const named = arg('--changed').split(',').map(x => x.trim()).filter(Boolean);
    for (const f of named) if (!PAGES.some(p => p.file === f)) { console.log('FAILED: --changed names ' + f + ', which is not a page in the table'); process.exit(1); }
    const touched = new Set(process.argv.includes('--all-changed') ? PAGES.map(p => p.file) : named);
    const mapPath = join(root, 'sitemap.xml'), old = existsSync(mapPath) ? readFileSync(mapPath, 'utf8') : '', map = sitemapFor(old, touched, today);
    if (map !== old) { writeFileSync(mapPath, map); console.log('updated: sitemap.xml'); }
  }

  // The table and the pages are the same list
  for (const f of real) ok(PAGES.some(p => p.file === f), f + ': this page is not in the table in tools/seo.mjs');
  for (const p of PAGES) ok(real.includes(p.file), p.file + ': in the table, but there is no such page');

  const titles = new Map(), descs = new Map();
  for (const p of PAGES) {
    const path = join(root, p.file); if (!existsSync(path)) continue;
    const html = readFileSync(path, 'utf8'), head = html.slice(0, html.indexOf('</head>')), f = p.file;
    const title = one(head, /<title>([^<]*)<\/title>/), desc = one(head, /<meta name="description" content="([^"]*)"/);
    const plain = s => (s || '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"');
    ok(Boolean(title), f + ': no title');
    ok(plain(title).length <= 60, f + ': the title is longer than 60 characters (' + plain(title).length + '): ' + title);
    ok(!titles.has(title), f + ': the same title as ' + titles.get(title)); titles.set(title, f);
    ok(Boolean(desc), f + ': no description');
    if (p.find !== false) ok(plain(desc).length >= 50 && plain(desc).length <= 165, f + ': the description should be 50 to 165 characters (' + plain(desc).length + ')');
    ok(!descs.has(desc), f + ': the same description as ' + descs.get(desc)); descs.set(desc, f);
    ok(/<html[^>]*\slang="en-GB"/.test(html), f + ': the page does not say it is in British English');
    ok((html.match(/<h1[\s>]/g) || []).length === 1, f + ': a page has one main heading (h1), this has ' + (html.match(/<h1[\s>]/g) || []).length);
    const canon = one(head, /<link rel="canonical" href="([^"]*)"/);
    if (f === '404.html') ok(!canon, f + ': a page that is not found has no address of its own');
    else ok(canon === SITE + address(f), f + ': its own address should be ' + SITE + address(f) + ', it says ' + canon);
    const robots = [...head.matchAll(/<meta name="robots" content="([^"]*)"/g)].map(m => m[1]);
    ok(robots.length === 1, f + ': one line for search engines (robots), this has ' + robots.length);
    if (p.find === false) ok(robots[0] === 'noindex', f + ': this page stays out of search, so it says noindex');
    else ok(robots[0] === 'max-image-preview:large', f + ': this page should be found, with its large picture');
    let same = false; try { same = withSeo(p, html) === html; } catch (e) { faults.push(e.message); }
    ok(same, f + ': the sharing tags are not what this tool writes: run node tools/seo.mjs --write');
    ok(/<meta property="og:site_name" content="CareerVive">/.test(head) && /<meta property="og:locale" content="en_GB">/.test(head) && /<meta name="twitter:card" content="summary_large_image">/.test(head), f + ': the shared block should name the site, British English and the large picture card');
    for (const m of head.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) { let good = true; try { JSON.parse(m[1]); } catch (e) { good = false; } ok(good, f + ': structured data that cannot be read'); }
    const pic = join(root, 'img', p.thumb);
    ok(existsSync(pic), f + ': its thumbnail is missing: img/' + p.thumb + ' (node tools/og.mjs draws it)');
    if (existsSync(pic)) {
      const buf = readFileSync(pic), size = jpegSize(buf);
      ok(size && size.w === 1200 && size.h === 630, 'img/' + p.thumb + ': a thumbnail is 1200 by 630');
      ok(statSync(pic).size <= 300 * 1024, 'img/' + p.thumb + ': a thumbnail weighs 300 KB at most (' + Math.round(statSync(pic).size / 1024) + ' KB)');
    }
  }

  const oldPic = join(root, 'img', OLD_THUMB), homePic = join(root, 'img', PAGES[0].thumb);
  ok(existsSync(oldPic) && existsSync(homePic) && readFileSync(oldPic).equals(readFileSync(homePic)), 'img/' + OLD_THUMB + ' is kept for older links, as a copy of the home page\'s thumbnail (node tools/og.mjs writes both)');

  // The sitemap and robots.txt
  const map = existsSync(join(root, 'sitemap.xml')) ? readFileSync(join(root, 'sitemap.xml'), 'utf8') : '';
  const listed = [...map.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]).sort(), wanted = PAGES.filter(p => p.find !== false).map(p => SITE + address(p.file)).sort();
  ok(JSON.stringify(listed) === JSON.stringify(wanted), 'sitemap.xml should list exactly the pages that should be found (run node tools/seo.mjs --write)');
  ok([...map.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].every(m => /^\d{4}-\d{2}-\d{2}$/.test(m[1])) && (map.match(/<lastmod>/g) || []).length === wanted.length, 'sitemap.xml: every page has the day it last changed');
  const robots = existsSync(join(root, 'robots.txt')) ? readFileSync(join(root, 'robots.txt'), 'utf8') : '';
  ok(robots.includes('Sitemap: ' + SITE + '/sitemap.xml'), 'robots.txt should name the sitemap');
  ok(/^Allow: \/$/m.test(robots) && !/^Disallow: \/$/m.test(robots), 'robots.txt should let search engines in');
  ok(existsSync(join(root, 'CNAME')) && readFileSync(join(root, 'CNAME'), 'utf8').trim() === 'www.careervive.io', 'the CNAME file should say www.careervive.io');

  // The forwarding pages: old addresses that must keep working
  const walk = d => readdirSync(join(root, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (['.git', 'node_modules', 'assets', 'img', 'media', 'partials', 'tools'].includes(e.name) ? [] : walk(join(d, e.name))) : (e.name.endsWith('.html') ? [join(d, e.name)] : []));
  const moved = walk('').filter(f => !real.includes(f));
  for (const f of moved) {
    const html = readFileSync(join(root, f), 'utf8');
    const to = one(html, /<meta http-equiv="refresh" content="0; ?url=([^"]+)"/i);
    ok(Boolean(to), f + ': a forwarding page forwards at once');
    ok(/<meta name="robots" content="noindex">/.test(html), f + ': a forwarding page says noindex');
    if (to && to.startsWith('/')) {
      const t = to.replace(/[?#].*$/, ''), file = t === '/' || t.endsWith('/') ? t.slice(1) + 'index.html' : t.slice(1) + '.html';
      ok(real.includes(file), f + ': it forwards to ' + to + ', which is not a page');
      ok(one(html, /<link rel="canonical" href="([^"]*)"/) === SITE + t, f + ': it should say it moved to ' + SITE + t);
    } else if (to) ok(/^https:\/\//.test(to), f + ': it forwards to another site, which should be an https address');
  }

  if (faults.length) { console.log('Faults (' + faults.length + '):'); for (const x of faults) console.log('  ' + x); console.log('RESULT: FAILED (' + faults.length + ' of ' + checks + ' checks on what search engines and sharing sites are told)'); process.exit(1); }
  console.log('RESULT: ALL PASS (' + checks + ' checks on what search engines and sharing sites are told: ' + PAGES.length + ' pages, ' + moved.length + ' forwarding pages, ' + THUMBS.length + ' thumbnails)');
}
