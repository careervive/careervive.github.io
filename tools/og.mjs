#!/usr/bin/env node
/*
 * The thumbnails: the picture shown when a page of the site is shared or listed (1200 by 630).  node tools/og.mjs
 *
 * Aneal, 23 December 2026: "Keep the text extremely simple on thumbnails. Just first principle SpaceX titles".
 * So a thumbnail is the page's own City photograph, darkened, the name CareerVive small at the top, and the name of
 * the thing in a few words: "Free CV score", "Job Search OS", "Coaching", "Rise". Nothing else is written on it: no
 * sentence, no tagline, no price, no web address. The home page's is the name itself.
 *
 * Which words, which photograph and which accent each page has is the table in tools/seo.mjs (PAGES): change it there,
 * then run this, then `node tools/seo.mjs`, which checks every thumbnail is there, 1200 by 630 and light enough.
 *
 * Some places show only the middle of the picture, as a square. So the words are sized to fit that middle square,
 * as large as they will go, and everything written sits inside it.
 *
 * Everything in it is the site's own: the photographs and the logo from img/, the fonts from assets/fonts/, the
 * colours of assets/site.css (yellow, pink for Reposition, deep red for Build). Nothing is loaded from another site.
 *
 *   node tools/og.mjs              draws every thumbnail into img/og/, and copies the home page's to img/og.jpg, the
 *                                  address the one sharing picture had before, so older links show the new one
 *   node tools/og.mjs <folder>     draws them into another folder, to look at them first
 */
import { createRequire } from 'node:module';
import { mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { root } from './shell.mjs';
import { serve } from './serve.mjs';
import { THUMBS, ACCENT, BRAND, OLD_THUMB } from './seo.mjs';

/* The middle square that every place shows, less a margin: the words fit this width, and this height */
const WIDE = 590, TALL = 330;
/* The largest and smallest the words are set, on one line; and on several lines when one line would be too small to read */
const ONE = { most: 136, least: 66 }, MANY = { most: 96, least: 44 };

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const card = t => `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Thumbnail</title><style>
@font-face{font-family:Cinzel;font-weight:600;src:url(/assets/fonts/cinzel-latin-600-normal.woff2) format("woff2")}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden;background:#05080D}
.og{position:relative;width:1200px;height:630px;overflow:hidden;color:#F5F3EE;background:#05080D;--accent:${t.accent || ACCENT}}
.city{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.tone{position:absolute;inset:0;background:#14304E;mix-blend-mode:color;opacity:.55}
.shade{position:absolute;inset:0;background:radial-gradient(ellipse 58% 72% at 50% 54%,rgb(5 8 13 / .62) 0,rgb(5 8 13 / .3) 62%,rgb(5 8 13 / 0) 100%),linear-gradient(180deg,rgb(8 18 34 / .6) 0,rgb(8 18 34 / .36) 46%,rgb(5 8 13 / .58) 100%)}
.name{position:absolute;left:0;right:0;top:52px;display:flex;justify-content:center;align-items:center;gap:14px;font:600 31px/1 Cinzel,serif;letter-spacing:.03em;text-shadow:0 1px 18px rgb(5 8 13 / .6)}
.name img{width:50px;height:50px;display:block}
.name i,.words i{font-style:normal;color:#A8C8D8}
.mid{position:absolute;left:0;right:0;top:${t.words === BRAND ? 0 : 44}px;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.mark{width:118px;height:118px;display:block;margin-bottom:26px}
.words{font:600 ${ONE.most}px/1.08 Cinzel,serif;letter-spacing:.01em;text-align:center;white-space:nowrap;text-shadow:0 2px 26px rgb(5 8 13 / .55)}
.words.many{white-space:normal;max-width:${WIDE}px;text-wrap:balance}
.rule{width:96px;height:8px;border-radius:4px;background:var(--accent);margin-top:34px;box-shadow:0 0 24px color-mix(in srgb,var(--accent) 60%,transparent)}
</style></head><body><div class="og">
<img class="city" src="/img/${t.photo}" alt=""><span class="tone"></span><span class="shade"></span>
${t.words === BRAND ? '' : '<p class="name"><img src="/img/cv-logo.png" alt=""><span>Career<i>Vive</i></span></p>'}
<div class="mid">
${t.words === BRAND ? '<img class="mark" src="/img/cv-logo.png" alt="">' : ''}
<h1 class="words" id="words">${t.words === BRAND ? 'Career<i>Vive</i>' : esc(t.words)}</h1>
<span class="rule"></span>
</div>
</div></body></html>`;

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.log('FAILED: Playwright is not installed here, so the thumbnails were not made.'); process.exit(1); }
const into = process.argv[2] ? resolve(process.argv[2]) : join(root, 'img');
const { base, close } = await serve();
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage();
  let html = '';
  // The card is given at an address of the local server, so its fonts and pictures are the site's own files. Nothing else is fetched.
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u === base + '/og-card') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
    return u.startsWith(base) ? r.continue() : r.abort();
  });
  for (const t of THUMBS) {
    html = card(t);
    await page.goto(base + '/og-card', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // The words as large as they go inside the middle square: on one line if that is large enough to read small, else on several
    const set = await page.evaluate(({ WIDE, TALL, ONE, MANY }) => {
      const w = document.getElementById('words');
      const fits = () => w.scrollWidth <= WIDE && w.getBoundingClientRect().width <= WIDE && w.getBoundingClientRect().height <= TALL;
      for (let s = ONE.most; s >= ONE.least; s -= 2) { w.style.fontSize = s + 'px'; if (fits()) return { size: s, lines: 1 }; }
      w.classList.add('many');
      for (let s = MANY.most; s >= MANY.least; s -= 2) { w.style.fontSize = s + 'px'; if (fits()) return { size: s, lines: Math.round(w.getBoundingClientRect().height / (s * 1.08)) }; }
      return null;
    }, { WIDE, TALL, ONE, MANY });
    const seen = await page.evaluate(() => { const i = document.querySelector('.city'); return i.complete && i.naturalWidth > 0; });
    if (!set || !seen) { console.log('FAILED: ' + t.thumb + (set ? ': its photograph did not load' : ': "' + t.words + '" is too long for a thumbnail. Use fewer words.')); process.exitCode = 1; continue; }
    const out = join(into, t.thumb);
    mkdirSync(dirname(out), { recursive: true });
    await page.screenshot({ path: out, type: 'jpeg', quality: 86 });
    console.log('written: ' + t.thumb + '  "' + t.words + '"  ' + set.size + 'px on ' + set.lines + (set.lines === 1 ? ' line' : ' lines'));
    if (t === THUMBS[0]) { copyFileSync(out, join(into, OLD_THUMB)); console.log('copied:  ' + OLD_THUMB + '  (the same picture, at the address older links carry)'); }
  }
} finally { await browser.close(); close(); }
