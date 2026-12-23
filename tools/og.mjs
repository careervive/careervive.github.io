#!/usr/bin/env node
/*
 * The picture shown when a page of the site is shared (img/og.jpg, 1200 by 630):  node tools/og.mjs
 *
 * It draws one small card and photographs it: the City at night, the name, "Career coaching and the Job Search OS",
 * the home page's headline, the tagline, and a small example of the chat, headed "Speak to Aneal". A shared picture is
 * seen very small, so this is a drawn card and never a photograph of the app's chat box (README, "The Coach is sold as
 * his mirror"). Everything in it is the site's own: the photograph and the logo from img/, the fonts from
 * assets/fonts/, the colours of assets/site.css, and his drawn picture taken from the chat picture the home page shows
 * (img/coach-aneal.webp), so the two always carry the same one.
 *
 * The words of the chat are the two lines below. They are the home page's example, word for word: change them there
 * and here together, then run this again. Nothing is loaded from another site.
 *
 *   node tools/og.mjs            writes img/og.jpg
 *   node tools/og.mjs <file>     writes the picture somewhere else, to look at it first
 */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { root } from './shell.mjs';
import { serve } from './serve.mjs';

/* The example, as the home page's picture of the chat shows it */
const SAYS = 'This is the perfect chance to write your story and set yourself apart. Tell me how you overcame this.';
const ANSWER = 'I asked each sponsor what worried them most, then rebuilt the plan around it.';

/* Where his drawn picture sits in img/coach-aneal.webp (a circle 100 across, in a picture 760 wide) */
const FACE = { x: 38, y: 54, size: 100, of: 760 };

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const face = 60, k = face / FACE.size;
const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>The sharing picture</title><style>
@font-face{font-family:Cinzel;font-weight:600;src:url(/assets/fonts/cinzel-latin-600-normal.woff2) format("woff2")}
@font-face{font-family:Lato;font-weight:400;src:url(/assets/fonts/lato-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:Lato;font-weight:700;src:url(/assets/fonts/lato-latin-700-normal.woff2) format("woff2")}
@font-face{font-family:"PT Serif";font-style:italic;font-weight:400;src:url(/assets/fonts/pt-serif-latin-400-italic.woff2) format("woff2")}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden;background:#05080D}
.og{position:relative;width:1200px;height:630px;overflow:hidden;color:#F5F3EE;font:400 22px/1.32 Lato,sans-serif;background:#05080D}
.city{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:grayscale(.6)}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgb(5 8 13 / .86) 0,rgb(5 8 13 / .8) 55%,rgb(5 8 13 / .74) 100%)}
svg.lines{position:absolute;inset:0;width:100%;height:100%}
svg.lines path{fill:none;stroke:rgb(158 199 224 / .4);stroke-width:1.2}
.light{position:absolute;left:666px;top:388px;width:22px;height:22px;border-radius:50%;border:1.5px solid rgb(245 184 65 / .55);display:grid;place-items:center}
.light::after{content:"";width:9px;height:9px;border-radius:50%;background:#F5B841;box-shadow:0 0 8px rgb(245 184 65 / .9)}
.name{position:absolute;left:65px;top:54px;display:flex;align-items:center;gap:14px;font:600 31px/1 Cinzel,serif;letter-spacing:.03em}
.name img{width:52px;height:52px;display:block}
.name i{font-style:normal;color:#A8C8D8}
.what{position:absolute;left:65px;top:302px;font:700 24px/1.25 Lato,sans-serif;color:#C9E2F2}
h1{position:absolute;left:65px;top:344px;width:620px;font:600 57px/1.14 Cinzel,serif;letter-spacing:.005em}
.rule{position:absolute;left:65px;top:510px;width:76px;height:6px;border-radius:3px;background:#F5B841}
.tag{position:absolute;left:65px;top:542px;font:italic 400 28px/1.3 "PT Serif",Georgia,serif}
.chat{position:absolute;right:60px;top:50%;transform:translateY(-50%);width:430px;padding:22px 26px 26px;border-radius:28px;border:1px solid rgb(168 200 216 / .36);background:rgb(16 30 50 / .78);box-shadow:0 30px 60px -30px rgb(0 0 0 / .8)}
.who{display:flex;align-items:center;gap:13px;font:700 23px/1.2 Lato,sans-serif}
.face{flex:none;width:${face}px;height:${face}px;border-radius:50%;box-shadow:0 0 0 2px rgb(201 226 242 / .75);background:url(/img/coach-aneal.webp) -${FACE.x * k}px -${FACE.y * k}px / ${FACE.of * k}px auto no-repeat}
.says,.me{border-radius:18px;padding:15px 22px 17px}
.says{margin-top:17px;margin-right:34px;background:#F5F3EE;color:#14304E}
.says b{display:block;font:700 16px/1.3 Lato,sans-serif;color:#2D6A94;margin-bottom:5px}
.me{margin-top:19px;margin-left:30px;background:#2D5380;border:1px solid rgb(201 226 242 / .3);text-wrap:balance}
</style></head><body><div class="og">
<img class="city" src="/img/cv-city.jpg" alt=""><span class="shade"></span>
<svg class="lines" viewBox="0 0 1200 630" aria-hidden="true"><path d="M-20 560 C 300 520, 520 470, 677 399 S 1010 230, 1220 160"/><path d="M-20 520 C 260 540, 520 536, 720 510 S 1080 400, 1220 330"/></svg>
<span class="light"></span>
<p class="name"><img src="/img/cv-logo.png" alt=""><span>Career<i>Vive</i></span></p>
<p class="what">Career coaching and the Job Search OS</p>
<h1>Your job title has boxed you in</h1>
<span class="rule"></span>
<p class="tag">We make your career fly.</p>
<div class="chat">
<p class="who"><span class="face"></span>Speak to Aneal</p>
<p class="says"><b>Aneal</b>${esc(SAYS)}</p>
<p class="me">${esc(ANSWER)}</p>
</div>
</div></body></html>`;

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.log('FAILED: Playwright is not installed here, so the picture was not made.'); process.exit(1); }
const out = process.argv[2] || join(root, 'img', 'og.jpg');
const { base, close } = await serve();
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage();
  // The card is given at an address of the local server, so its fonts and pictures are the site's own files. Nothing else is fetched.
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u === base + '/og-card') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
    return u.startsWith(base) ? r.continue() : r.abort();
  });
  await page.goto(base + '/og-card', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const fits = await page.evaluate(() => { const c = document.querySelector('.chat').getBoundingClientRect(); return c.top >= 24 && c.bottom <= 606; });
  if (!fits) { console.log('FAILED: the chat is too tall for the picture. Shorten its two lines.'); process.exitCode = 1; }
  else { await page.screenshot({ path: out, type: 'jpeg', quality: 88 }); console.log('written: ' + out + ' (1200 by 630)'); }
} finally { await browser.close(); close(); }
