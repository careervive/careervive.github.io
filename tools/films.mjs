#!/usr/bin/env node
/*
 * The films, and the two ways to start on the CV score page:  node tools/films.mjs
 *
 * Aneal, 22 December 2026: "can we embed them into my website", and of /cv-score: "embed the video of the app and try
 * to upsell the £99 deal straight away. Or if they want to talk more coaching and direction they can send in their CV
 * ... This means the customer chooses their path."
 *
 * This reads the files, then opens the pages in a real browser on this machine. It fails (exit 1) when:
 *
 *   The films
 *   - a page that should carry a film does not, or carries it differently from the shared block: a plain
 *     <video controls preload="none" playsinline> with a poster, its phone copy first (marked for narrow screens) and
 *     its laptop copy second, one play button, and a line under it;
 *   - a film file is missing, is too large to be a web copy (a master committed by mistake), or cannot start playing
 *     before all of it has arrived; or a poster is missing or heavy;
 *   - any part of a film is fetched before it is played; a phone is not given the phone copy, or a laptop the laptop
 *     copy; pressing play does not put the browser's controls on the film and take the play button away; or, where
 *     this browser can play the format, the film does not start;
 *   - with scripts off the film has no controls of its own.
 *
 *   The two ways to start (/cv-score), as the page has stood since 23 December 2026
 *   - the page does not open on two cards side by side: the free score, with the outlined button to the form, and
 *     the written CV, with the price file's price and the one filled button to the app's CV page;
 *   - under them the written CV does not come first, with its button, and then, after "or", the free score with the
 *     form in it, and the film of the app further down (23 December 2026: test readers who came for the free score
 *     lost interest at a film above the form, so it moved below; it used to stand beside the £99 button);
 *   - a button's address or a price is not the price file's, or the date rule is not kept: the lower price with the
 *     one line beside it before the instant it ends, the regular price and no line from then on;
 *   - a "free CV score" button from elsewhere (/cv-score#score) does not land on the top of the page, where both ways
 *     can be seen; or a button on this page that means the form does not bring the form on to the screen;
 *   - on a phone (390 by 844, and 360 by 640) or a laptop (1280 by 720) either card's button is not whole on the
 *     first screen.
 *
 * It needs Playwright and its Chromium. Nothing is sent anywhere: every address but this machine's is refused.
 */
import { readFileSync, existsSync, statSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { root } from './shell.mjs';
import { serve } from './serve.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.log('FAILED: Playwright is not installed here, so the films were not tried.'); process.exit(1); }

const fails = []; let checks = 0; const notes = [];
const ok = (yes, what, got) => { checks++; if (!yes) fails.push(what + (got === undefined ? '' : '  [got: ' + String(got).slice(0, 200) + ']')); };
const same = (got, want, what) => ok(JSON.stringify(got) === JSON.stringify(want), what, JSON.stringify(got));

/* Which page carries which film, and the picture it shows before it is played. */
const FILMS = [
  { page: 'index.html', url: '/', film: 'careervive-app-film', poster: '/img/film-app.webp' },          // the app's film since 23 Dec 2026: the home page leads with the app
  { page: 'job-search-os.html', url: '/job-search-os', film: 'careervive-app-film', poster: '/img/film-app.webp' },
  { page: 'cv-score.html', url: '/cv-score', film: 'careervive-app-film', poster: '/img/film-cv.webp' },
  { page: 'about.html', url: '/about', film: 'careervive-story-film', poster: '/img/film-story.webp' },  // the film with the drawn Aneal moved here from the home page on 23 Dec 2026
  { page: 'coaching.html', url: '/coaching', film: 'careervive-coaching-film', poster: '/img/film-coaching.webp' },  // the coaching film (Aneal, 23 Dec 2026: "Let's get that last video up for the coaching")
];
const PHONE_MOST = 10 * 1024 * 1024, LAPTOP_MOST = 16 * 1024 * 1024, POSTER_MOST = 200 * 1024;

/* The top-level boxes of an MP4 file, in order. A file whose "moov" comes before its "mdat" starts playing at once. */
function boxes(file) {
  const fd = openSync(file, 'r'), size = statSync(file).size, out = [], head = Buffer.alloc(16);
  try {
    for (let at = 0; at + 8 <= size && out.length < 12;) {
      readSync(fd, head, 0, 16, at);
      let len = head.readUInt32BE(0); const type = head.toString('latin1', 4, 8);
      if (len === 1) len = Number(head.readBigUInt64BE(8));
      out.push(type); if (len < 8) break; at += len;
    }
  } finally { closeSync(fd); }
  return out;
}
const attr = (tag, name) => { const m = new RegExp('\\s' + name + '(?:="([^"]*)")?(?=[\\s>])').exec(tag); return m ? (m[1] === undefined ? '' : m[1]) : null; };

/* ---------- 1. The files ---------- */
for (const f of FILMS) {
  const html = readFileSync(join(root, f.page), 'utf8');
  const blocks = [...html.matchAll(/<figure class="film" data-film>([\s\S]*?)<\/figure>/g)].map(m => m[1]);
  same(blocks.length, 1, f.page + ' carries one film');
  const b = blocks[0] || '';
  const video = (/<video\b[^>]*>/.exec(b) || [''])[0], sources = [...b.matchAll(/<source\b[^>]*>/g)].map(m => m[0]);
  same([attr(video, 'controls'), attr(video, 'preload'), attr(video, 'playsinline'), attr(video, 'poster'), attr(video, 'autoplay'), attr(video, 'width'), attr(video, 'height')], ['', 'none', '', f.poster, null, '1280', '720'],
    f.page + ': a plain film with its own controls, nothing fetched ahead, played in the page, its poster, never started by itself, and its shape given');
  ok(!!attr(video, 'aria-label'), f.page + ': the film says what it is to a screen reader');
  same(sources.map(s => [attr(s, 'src'), attr(s, 'type'), attr(s, 'media')]), [['/media/' + f.film + '-720.mp4', 'video/mp4', '(max-width: 700px)'], ['/media/' + f.film + '-1080.mp4', 'video/mp4', null]],
    f.page + ': the phone copy first, for narrow screens, then the laptop copy');
  const play = (/<button\b[^>]*class="film-play"[^>]*>/.exec(b) || [''])[0];
  ok(attr(play, 'type') === 'button' && attr(play, 'hidden') === '' && !!attr(play, 'aria-label'), f.page + ': one play button, named, and hidden until the script shows it', play);
  ok(/<figcaption>[^<]{20,}<\/figcaption>/.test(b), f.page + ': a line under the film');
  ok(/music and no speech/.test(b), f.page + ': the line says the film has music and no speech');
  for (const [name, most] of [[f.film + '-720.mp4', PHONE_MOST], [f.film + '-1080.mp4', LAPTOP_MOST]]) {
    const file = join(root, 'media', name);
    if (!existsSync(file)) { ok(false, 'the film file is missing: media/' + name); continue; }
    const size = statSync(file).size, order = boxes(file);
    ok(size > 1024 * 1024 && size <= most, 'media/' + name + ' is a web copy, not a master (' + Math.round(most / 1048576) + ' MB at most)', (size / 1048576).toFixed(1) + ' MB');
    ok(order.includes('moov') && order.includes('mdat') && order.indexOf('moov') < order.indexOf('mdat'), 'media/' + name + ' can start playing before all of it has arrived', order.join(' '));
  }
  const poster = join(root, f.poster);
  ok(existsSync(poster) && statSync(poster).size <= POSTER_MOST, f.poster + ' is there and light', existsSync(poster) ? statSync(poster).size : 'missing');
}
{ const css = readFileSync(join(root, 'assets/site.css'), 'utf8');
  ok(/\.film-play span\{[^}]*background:var\(--cream\)/.test(css), 'the play button is cream, so on a card it is never taken for the main button');
  ok(/\.film-play:focus-visible\{[^}]*outline:2px solid/.test(css) && /\.film video:focus-visible\{[^}]*outline:2px solid/.test(css), 'the play button and the film each show an outline for the keyboard'); }

/* ---------- 2. In a browser ---------- */
const { base, close } = await serve();
const browser = await chromium.launch();
async function open(url, w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, ...opts });
  if (opts.javaScriptEnabled !== false) await ctx.addInitScript(() => { try { localStorage.setItem('cv-cookie-choice', JSON.stringify({ choice: 'reject', at: Date.now() })); } catch (e) {} });
  const asked = [], errors = [];
  await ctx.route(u => !u.href.startsWith(base) && !u.href.startsWith('data:') && !u.href.startsWith('blob:'), r => { fails.push(url + ' asked another site for something: ' + new URL(r.request().url()).host); return r.abort(); });
  const page = await ctx.newPage();
  page.on('request', r => { if (/\.mp4(\?|$)/.test(r.url())) asked.push(new URL(r.url()).pathname); });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + url, { waitUntil: 'load' });
  return { ctx, page, asked, errors };
}
const onScreen = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }, sel);

for (const f of FILMS) {
  for (const [w, h, copy] of [[1280, 800, '1080'], [390, 844, '720']]) {
    const at = f.url + ' at ' + w + ' wide';
    const { ctx, page, asked, errors } = await open(f.url, w, h);
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('.film').scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(700);
    same(asked, [], at + ': nothing of the film is fetched before it is played');
    const before = await page.evaluate(() => { const v = document.querySelector('.film video'), b = document.querySelector('.film-play'), r = b.getBoundingClientRect(); return [v.controls, b.hidden, r.width >= 44 && r.height >= 44, v.paused, v.canPlayType('video/mp4; codecs="avc1.640029, mp4a.40.2"') !== '']; });
    same(before.slice(0, 4), [false, false, true, true], at + ': the poster with one play button big enough to tap, and the film waiting');
    await page.click('.film-play'); await page.waitForTimeout(400);
    same(await page.evaluate(() => { const v = document.querySelector('.film video'), b = document.querySelector('.film-play'); return [v.controls, b.hidden, document.activeElement === v]; }), [true, true, true], at + ': pressing play puts the browser\'s controls on the film, takes the button away and moves the keyboard to the film');
    await page.waitForFunction(() => !!document.querySelector('.film video').currentSrc, null, { timeout: 4000 }).catch(() => {});
    same(await page.evaluate(() => { const s = document.querySelector('.film video').currentSrc; return s ? new URL(s).pathname : ''; }), '/media/' + f.film + '-' + copy + '.mp4', at + ': the ' + (copy === '720' ? 'phone' : 'laptop') + ' copy is the one played');
    if (before[4]) {
      const playing = await page.waitForFunction(() => { const v = document.querySelector('.film video'); return v.currentTime > 0.2 && !v.paused && !v.error; }, null, { timeout: 15000 }).then(() => true, () => false);
      ok(playing, at + ': the film starts', await page.evaluate(() => { const v = document.querySelector('.film video'); return [v.currentTime, v.paused, v.readyState, v.error && v.error.code]; }));
      same([...new Set(asked)], ['/media/' + f.film + '-' + copy + '.mp4'], at + ': one copy of the film is fetched, and only once it is played');
    } else if (!notes.length) notes.push('This browser cannot play H.264, so whether the films start was not tried.');
    same(errors, [], at + ': the page logs no error');
    await ctx.close();
  }
  { const { ctx, page } = await open(f.url, 1280, 800, { javaScriptEnabled: false });
    same(await page.evaluate(() => { const v = document.querySelector('.film video'), b = document.querySelector('.film-play'); return [v.controls, b.getClientRects().length]; }), [true, 0], f.url + ' with scripts off: the film has the browser\'s own controls, and no play button that would do nothing');
    await ctx.close(); }
}

/* ---------- 3. The two ways to start on /cv-score ---------- */
const box = {}; vm.runInNewContext(readFileSync(join(root, 'assets/offers.js'), 'utf8'), box);
const O = box.CV_OFFERS, END = Date.parse(O.ends), item = O.items['your-cv'];
{
  const { ctx, page, errors } = await open('/cv-score', 1280, 720);
  await page.waitForTimeout(500);
  const shape = await page.evaluate(() => {
    const top = document.getElementById('top'), doors = top ? [...top.querySelectorAll('.doors > .door')] : [], all = [...document.querySelectorAll('main *')], at = e => (e ? all.indexOf(e) : -1);
    const btn = d => d && d.querySelector('a.btn'), href = b => (b ? b.getAttribute('href') : null), filled = b => !!b && !b.classList.contains('ghost');
    const written = document.getElementById('written'), send = document.getElementById('send'), card = document.getElementById('cvs-card'), or = document.querySelector('.fk-or'), film = document.querySelector('main .film video'), buy = written && written.querySelector('a.btn');
    return { film: !!film && at(film) > at(send), doors: doors.length, left: [href(btn(doors[0])), filled(btn(doors[0]))], right: [href(btn(doors[1])), filled(btn(doors[1]))], priceIn: doors.map(d => d.querySelectorAll('[data-price="your-cv"]').length),
      filledAtTop: top ? [...top.querySelectorAll('a.btn:not(.ghost),button.btn:not(.ghost)')].length : -1, buy: [href(buy), filled(buy)], or: or && or.textContent.trim(),
      order: !!(written && or && send && card) && at(top) < at(written) && at(written) < at(or) && at(or) < at(send) && send.contains(card), forms: document.querySelectorAll('#cvs-card').length, h1: document.querySelectorAll('h1').length,
      main: !!top && top.hasAttribute('data-main'), formMain: !!(send && send.closest('[data-main]')) };
  });
  same([shape.doors, shape.left, shape.right, shape.priceIn, shape.filledAtTop], [2, ['#send', false], [item.url, true], [0, 1], 1], 'the page opens on two cards: the free score with an outlined button to the form, then the written CV with its price and the one filled button, to the app\'s CV page');
  same([shape.film, shape.buy, shape.or, shape.order, shape.forms, shape.h1], [true, [item.url, true], 'or', true, 1, 1], 'under them the written CV comes first, with its button, then "or", then the free score with the form in it (#send), and the film of the app further down');
  ok(shape.main && shape.formMain, 'the fixed bar keeps out of the way while the two cards, or the form, are on screen');
  const inPage = await page.evaluate(() => [...document.querySelectorAll('main a[href^="#"], #bar a[href^="#"]')].filter(a => /CV scored|free score|Send my CV/i.test(a.textContent)).map(a => a.getAttribute('href')));
  ok(inPage.length >= 3 && inPage.every(h => h === '#send'), 'every button on the page that means the form points at #send', inPage.join(' '));
  same(errors, [], 'the CV score page logs no error');
  await ctx.close();
}
for (const [when, want, line] of [[new Date(END - 1000).toISOString(), item.gbp.lower, true], [new Date(END).toISOString(), item.gbp.regular, false]]) {
  const { ctx, page } = await open('/cv-score?cvnow=' + encodeURIComponent(when), 1280, 720);
  await page.waitForTimeout(400);
  const got = await page.evaluate(() => { const seen = (box) => { const r = box && box.querySelector('[data-rise="your-cv"]'), p = box && box.querySelector('[data-price="your-cv"]'); return [p && p.textContent, r && r.hidden, r && r.textContent]; }; const b = document.querySelector('#written a.btn');
    return [seen(document.querySelectorAll('#top .door')[1]), seen(document.querySelector('#written .buy')), b && b.textContent.replace(/\s+/g, ' ').trim()]; });
  const each = [O.fmt(want), !line, line ? O.rise('your-cv', when) : ''];
  same(got, [each, each, 'Get your CV done for ' + O.fmt(want)], (line ? 'a second before the lower price ends' : 'from the instant the lower price ends') + ', the price on the card, the price on the button and the line beside each are the price file\'s');
  await ctx.close();
}
for (const [w, h] of [[1280, 720], [390, 844], [360, 640]]) {
  const { ctx, page } = await open('/cv-score#score', w, h);
  await page.waitForTimeout(900);
  same(await page.evaluate(() => Math.round(scrollY)), 0, 'a "free CV score" button from elsewhere lands on the top of the page, where both ways can be seen (' + w + ' wide)');
  ok(await onScreen(page, '#top .door:nth-child(1) a.btn') && await onScreen(page, '#top .door:nth-child(2) a.btn'), 'both cards\' buttons are whole on the first screen (' + w + ' by ' + h + ')');
  await page.click('#top .door:nth-child(1) a.btn');
  const there = await page.waitForFunction(() => { const e = document.getElementById('cvs-drop'); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, null, { timeout: 4000 }).then(() => true, () => false);
  ok(there, 'the free score\'s button brings the "Add your CV" box on to the screen (' + w + ' by ' + h + ')');
  await ctx.close();
}

await browser.close(); close();
for (const n of notes) console.log('Note: ' + n);
if (fails.length) { console.log('FAILED (' + fails.length + ' of ' + checks + '):'); for (const x of fails) console.log('  ' + x); process.exit(1); }
console.log('RESULT: ALL PASS (' + checks + '/' + checks + ')');
