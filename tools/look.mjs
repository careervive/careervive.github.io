#!/usr/bin/env node
/*
 * The on-screen half of the gate:  node tools/look.mjs [--pages /,/programmes] [--shots DIR] [--only walked]
 *
 * tools/check.mjs reads the files. This opens every page in a real browser at phone, tablet and laptop width and
 * holds it to the rules of Aneal's "Website and app checker" that can only be judged on a screen. The rule's number
 * is in each message. It fails (exit 1) when, at any width:
 *
 *   1.2   on a phone, the page's main button is not on the first screen (Privacy and Terms are let off: they are
 *         there to be read, and sell nothing);
 *   4.9   a card's title runs past two lines;
 *   5.4   words that run to three lines or more are centred;
 *   8.3   one screen shows two filled buttons;
 *   9.3   a button's words wrap on to a second line;
 *   11.4  the page jumps as it loads;
 *   14.1  the page scrolls sideways;
 *   14.2  something to tap is smaller than 44 by 44 (a link inside a sentence is let off, as the standard allows);
 *   15.1  words have less contrast with what is behind them than 4.5 to 1 (3 to 1 for large words), measured from
 *         a picture of the page with its words taken out, so a photograph or a fade behind the words counts
 *         folded answers are opened and measured as well;
 *   15.2  the Tab key cannot reach a control, reaches one you cannot see, or shows no outline on it;
 *   15.5  with "reduce motion" on, anything still moves, or any words can only be seen by moving;
 *         words are underlined that are not a link or a button;
 *         with movement on, words come on to the screen and are never shown, however far the page is scrolled
 *         (the page is walked from top to bottom in small steps at phone and laptop width);
 *   16.1  the menu does not open, a picture or a font does not load, the page logs an error, or it asks another
 *         site for anything;
 *         and, with scripts switched off, any words are hidden or there is no main button.
 *
 * It needs Playwright and its Chromium. It serves the site itself, on this machine only, and sends nothing anywhere.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { sitePages } from './shell.mjs';
import { serve, CRM } from './serve.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.log('FAILED: Playwright is not installed here, so nothing was looked at.'); process.exit(1); }

const arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };
const urlOf = f => f === 'index.html' ? '/' : f.endsWith('/index.html') ? '/' + f.slice(0, -10) : '/' + f.replace(/\.html$/, '');
const PAGES = arg('pages') ? arg('pages').split(',') : sitePages().map(urlOf);
const SHOTS = arg('shots'); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const SIZES = [[360, 640], [768, 1024], [1440, 900]];
const { base, close } = await serve();

/* ---------- What runs inside the page ---------- */
const install = () => {
  const shown = e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return 0; let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { if (n.inert || n.hidden) return 0; const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; } return o; };
  const inView = (r, part) => { const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); return w > 0 && h > 0 && (w * h) / (r.width * r.height) >= part; };
  const onTop = (e, x, y) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, x === undefined ? r.left + r.width / 2 : x)), Math.min(innerHeight - 1, Math.max(0, y === undefined ? r.top + r.height / 2 : y))); return !!t && (t === e || e.contains(t) || t.contains(e)); };
  const label = e => (e.getAttribute('aria-label') || e.textContent || e.value || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 48);
  const lines = e => { const cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2, r = e.getBoundingClientRect(); return Math.round((r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / lh); };
  // The lines the words themselves run to. A title's box can be taller than its words (a card that lines its rows up with
  // its neighbour's stretches it), so the words are counted, not the box.
  const textLines = e => { const rg = document.createRange(); rg.selectNodeContents(e); const tops = [...rg.getClientRects()].filter(r => r.width > 1).map(r => r.top).sort((a, b) => a - b); let n = 0, last = -1e9; for (const t of tops) if (t - last > 8) { n++; last = t; } return n; };
  const CONTROLS = 'a[href],button,summary,select,textarea,input:not([type=hidden]),label.chip,label.chipr,[role=button]';
  const colour = s => { let m = /^rgba?\(([^)]+)\)/.exec(s); if (m) { const c = m[1].split(/[ ,/]+/).map(Number); return [c[0], c[1], c[2], c.length > 3 ? c[3] : 1]; } m = /^color\(srgb ([^)]+)\)/.exec(s); if (m) { const c = m[1].split(/[ /]+/).map(Number); return [c[0] * 255, c[1] * 255, c[2] * 255, c.length > 3 ? c[3] : 1]; } return [0, 0, 0, 1]; };
  window.__look = {
    probe() {
      const out = { wide: document.documentElement.scrollWidth - innerWidth, filled: [], small: [], wrapped: [], centred: [], cards: [] };
      for (const e of document.querySelectorAll('a.btn:not(.ghost),button.btn:not(.ghost)')) if (shown(e) > .5 && inView(e.getBoundingClientRect(), .6) && onTop(e)) out.filled.push(label(e));
      for (const e of document.querySelectorAll(CONTROLS)) {
        if (shown(e) < .5 || e.classList.contains('hp') || e.classList.contains('skip')) continue;
        if (e.matches('input[type=radio],input[type=checkbox]') && e.closest('label')) continue;
        const r = e.getBoundingClientRect(); if (!inView(r, .9) || !onTop(e)) continue;
        const p = e.parentElement;
        if (getComputedStyle(e).display === 'inline' && p && p.textContent.trim().length > e.textContent.trim().length + 12) continue;
        if (r.width < 43.5 || r.height < 43.5) out.small.push(label(e) + ' (' + Math.round(r.width) + ' by ' + Math.round(r.height) + ')');
      }
      for (const e of document.querySelectorAll('.btn')) {
        if (shown(e) < .5 || !inView(e.getBoundingClientRect(), .6)) continue;
        const rg = document.createRange(); rg.selectNodeContents(e); const tops = [...rg.getClientRects()].filter(r => r.width > 1).map(r => r.top);
        if (tops.length && Math.max(...tops) - Math.min(...tops) > 8) out.wrapped.push(label(e));
      }
      for (const e of document.querySelectorAll('p,li,dd,h1,h2,h3,figcaption')) {
        if (shown(e) < .5 || !inView(e.getBoundingClientRect(), .3)) continue;
        if (lines(e) >= 3 && getComputedStyle(e).textAlign === 'center') out.centred.push(label(e));
      }
      for (const e of document.querySelectorAll('.card h3')) if (shown(e) > .5 && textLines(e) > 2) out.cards.push(label(e));
      return out;
    },
    // Words on the page that cannot be seen as it stands (for the still version and the version with scripts off).
    unseen() {
      const out = [];
      for (const e of document.querySelectorAll('main *')) {
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) continue;
        if (e.closest('[aria-hidden="true"],[hidden],.sr,noscript,script,style,template')) continue;
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
        let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.visibility === 'hidden') { o = 0; break; } o *= +cs.opacity; }
        if (o < .5) out.push(label(e));
      }
      return out;
    },
    // While the page is walked with movement on: the words that have been on the screen, and those of them that showed.
    walk() {
      const st = window.__walk || (window.__walk = { met: new Set(), seen: new Set() });
      for (const e of document.querySelectorAll('main *')) {
        if (st.seen.has(e) || ![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) continue;
        if (e.closest('[aria-hidden="true"],[hidden],.sr,noscript,script,style,template')) continue;
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || !inView(r, .3)) continue;
        st.met.add(e); if (shown(e) >= .5) st.seen.add(e);
      }
    },
    never() { const st = window.__walk; return st ? [...st.met].filter(e => !st.seen.has(e)).map(label) : []; },
    // Words underlined that are not a link or a button: an underline is how this site says "you can press this".
    falseLinks() {
      const out = [];
      for (const e of document.querySelectorAll('body *')) {
        if (!getComputedStyle(e).textDecorationLine.includes('underline') || e.closest('a,button,summary,label,[aria-hidden="true"],[hidden]')) continue;
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || !e.textContent.trim()) continue;
        out.push(label(e));
      }
      return out;
    },
    // Every piece of text that is whole on the screen and not yet measured: where it is and its colour.
    texts() {
      const seen = window.__seen || (window.__seen = new WeakSet()), out = [];
      for (const e of document.querySelectorAll('body *')) {
        if (seen.has(e) || !e.firstChild) continue;
        const nodes = [...e.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim()); if (!nodes.length) continue;
        if (e.closest('[aria-hidden="true"],.sr,script,style,noscript,[disabled],select,option')) continue;
        if (e.closest('details:not([open])') && !e.closest('summary')) continue;   // an answer still folded away: it is measured where a page shows it open
        const o = shown(e); if (!o) continue;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const rg = document.createRange();
        for (const n of nodes) { rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (r.width < 1) continue; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); } }
        if (x1 - x0 < 3 || y1 - y0 < 3) continue;
        if ((y0 < 0 || y1 > innerHeight) && y1 - y0 <= innerHeight) continue;
        if (x0 < 0 || x1 > innerWidth) continue;
        if (!onTop(e, (x0 + x1) / 2, (y0 + y1) / 2)) continue;
        const cs = getComputedStyle(e), c = colour(cs.color);
        seen.add(e);
        out.push({ x: x0, y: Math.max(0, y0), w: x1 - x0, h: Math.min(innerHeight, y1) - Math.max(0, y0), rgb: c.slice(0, 3), a: c[3] * o, size: parseFloat(cs.fontSize), bold: +cs.fontWeight >= 700, text: nodes.map(n => n.nodeValue).join(' ').replace(/\s+/g, ' ').trim().slice(0, 44) });
      }
      return out;
    },
    tabbable() {
      let k = 0; const out = [], groups = new Set();
      for (const e of document.querySelectorAll('a[href],button:not([disabled]),summary,select,textarea,input:not([type=hidden]):not([disabled]),[tabindex]')) {
        if (e.tabIndex < 0 || e.classList.contains('hp') || !e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: false }) || e.closest('[inert]')) continue;
        if (e.type === 'radio') { if (groups.has(e.name)) continue; groups.add(e.name); }
        e.setAttribute('data-k', k); out.push({ k: String(k++), label: label(e) });
      }
      return out;
    },
    focused() {
      const at = document.activeElement; if (!at || at === document.body || at === document.documentElement) return null;
      const e = at.matches('input[type=radio],input[type=checkbox],input[type=file]') && (at.closest('label') || (at.id && document.querySelector('label[for="' + at.id + '"]'))) || at;   // a choice, or a file, is shown by its label
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || !!e.closest('.money');
      return { k: at.getAttribute('data-k'), label: label(e), ring, shown: shown(e), inView: inView(r, .5), group: at.type === 'radio' ? at.name : '', y: scrollY };
    },
  };
};
const HIDE = '*,*::before,*::after{-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}';

// Inside a blank page: the lightest and darkest of what is behind each piece of text, and the contrast at the worse of the two.
const measure = async ({ b64, items }) => {
  const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
  const g = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
  const lum = (r, gg, b) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(gg) + .0722 * f(b); };
  return items.map(it => {
    const x = Math.max(0, Math.floor(it.x)), y = Math.max(0, Math.floor(it.y)), w = Math.min(bmp.width - x, Math.ceil(it.w)), h = Math.min(bmp.height - y, Math.ceil(it.h));
    if (w < 2 || h < 2) return null;
    const d = g.getImageData(x, y, w, h).data, px = [], step = Math.max(1, Math.floor(Math.sqrt(w * h / 5000)));
    for (let j = 0; j < h; j += step) for (let i = 0; i < w; i += step) { const k = (j * w + i) * 4; px.push([lum(d[k], d[k + 1], d[k + 2]), d[k], d[k + 1], d[k + 2]]); }
    px.sort((a, b) => a[0] - b[0]);
    let worst = 99, at = null;
    for (const bg of [px[Math.floor(px.length * .03)], px[Math.min(px.length - 1, Math.floor(px.length * .97))]]) {
      const mix = i => it.rgb[i] * it.a + bg[i + 1] * (1 - it.a), L = lum(mix(0), mix(1), mix(2)), ratio = (Math.max(L, bg[0]) + .05) / (Math.min(L, bg[0]) + .05);
      if (ratio < worst) { worst = ratio; at = 'rgb(' + [mix(0), mix(1), mix(2)].map(Math.round).join(' ') + ') on rgb(' + bg.slice(1).join(' ') + ')'; }
    }
    return { ratio: worst, at };
  });
};

/* ---------- The checks ---------- */
const fails = new Map();                                 // "page: rule: detail" -> the widths it was seen at
const fail = (page, w, rule, detail) => { const k = page + ': ' + rule + (detail ? ': ' + String(detail).replace(/\s+/g, ' ').slice(0, 130) : ''); if (!fails.has(k)) fails.set(k, new Set()); fails.get(k).add(w); };
const browser = await chromium.launch();
const lab = await (await browser.newContext()).newPage();

async function open(url, w, h, opts) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...opts });
  await ctx.route(u => !u.href.startsWith(base) && !u.href.startsWith('data:') && !u.href.startsWith('blob:'), r => {
    if (r.request().url().startsWith(CRM + '/')) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true,"reads":12}' });   // a stand-in: the CRM itself is never reached
    fail(url, w, '16.1 the page asks another site for something', new URL(r.request().url()).host); return r.abort();
  });
  if (opts.javaScriptEnabled !== false) await ctx.addInitScript(() => {
    try { localStorage.setItem('cv-cookie-choice', JSON.stringify({ choice: 'reject', at: Date.now() })); } catch (e) {}
    window.__cls = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
  });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_ABORTED/.test(m.text())) fail(url, w, '16.1 the page logs an error', m.text()); });
  page.on('pageerror', e => fail(url, w, '16.1 the page logs an error', e.message));
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base) && !(url === '/404' && r.url() === base + url)) fail(url, w, '16.1 a file the page uses is missing', r.url().slice(base.length)); });
  await page.goto(base + url, { waitUntil: 'load' });
  await page.evaluate(install);
  return { ctx, page };
}
const stops = async (page, h) => { const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight); const ys = []; for (let y = 0; y < max; y += Math.round(h * .8)) ys.push(y); ys.push(Math.max(0, max)); return ys; };
const settle = async page => page.waitForTimeout(await page.evaluate(() => !!document.querySelector('canvas#hc,.cutw')) ? 5400 : 1500);

// The page as most people get it: scripts on, movement on.
async function moving(url, [w, h]) {
  const { ctx, page } = await open(url, w, h, { hasTouch: w < 800 });
  await settle(page);
  if (SHOTS) await page.screenshot({ path: join(SHOTS, (url === '/' ? 'home' : url.replace(/^\/|\/$/g, '').replace(/\//g, '-')) + '-' + w + '.png') });
  const top = await page.evaluate(() => ({ reads: document.body.dataset.entry === 'legal', cls: window.__cls, fonts: ['600 16px "Cinzel"', '16px "Lato"'].filter(f => !document.fonts.check(f)).map(f => f.replace(/^.*"(.+)"$/, '$1')), main: [...document.querySelectorAll('a.btn:not(.ghost),button.btn:not(.ghost),.cvs-drop,.cvs-play')].some(e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert],[hidden]'); }) }));
  if (top.cls > .05) fail(url, w, '11.4 the page jumps as it loads', 'a shift of ' + top.cls.toFixed(3));
  if (top.fonts.length) fail(url, w, '16.1 a font did not load', top.fonts.join(', '));
  if (w < 500 && !top.main && !top.reads) fail(url, w, '1.2 on a phone the main button is not on the first screen');
  for (const y of await stops(page, h)) {
    await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(380);
    const p = await page.evaluate(() => __look.probe());
    if (p.wide > 1) fail(url, w, '14.1 the page scrolls sideways', 'by ' + p.wide + 'px');
    if (p.filled.length > 1) fail(url, w, '8.3 one screen shows two filled buttons', p.filled.join(' | '));
    for (const s of p.small) fail(url, w, '14.2 something to tap is smaller than 44 by 44', s);
    for (const s of p.wrapped) fail(url, w, '9.3 a button whose words wrap', s);
    for (const s of p.centred) fail(url, w, '5.4 three lines or more, centred', s);
    for (const s of p.cards) fail(url, w, '4.9 a card title longer than two lines', s);
  }
  const broken = await page.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.getAttribute('src')));
  for (const s of broken) fail(url, w, '16.1 a picture did not load', s);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  const sum = page.locator('details.menu > summary');
  if (await sum.isVisible()) {
    await sum.click(); await page.waitForTimeout(450);
    const bad = await page.evaluate(() => { const s = document.querySelector('.sheet'); if (!s) return 'there is no menu'; const r = s.getBoundingClientRect(), b = s.querySelector('.btn'); return r.width >= innerWidth - 2 && r.height > 200 && b && b.getBoundingClientRect().height >= 44 ? '' : 'the menu did not open'; });
    if (bad) fail(url, w, '16.1 ' + bad); else { const p = await page.evaluate(() => __look.probe()); if (p.wide > 1) fail(url, w, '14.1 the menu scrolls sideways'); for (const s of p.small) fail(url, w, '14.2 something to tap in the menu is smaller than 44 by 44', s); }
    await sum.click();
  } else {
    const what = page.locator('details.nav-what > summary');
    if (await what.isVisible()) { await what.click(); await page.waitForTimeout(350); if (!(await page.locator('.nav-panel a').first().isVisible())) fail(url, w, '16.1 "What we do" did not open'); await page.keyboard.press('Escape'); }
  }
  await ctx.close();
}

// The page walked slowly with movement on: words that come on to the screen must, at some point, be shown. A scene may
// keep its words back until the visitor reaches them, so no single moment can judge this; the whole walk can.
async function walked(url, [w, h]) {
  const { ctx, page } = await open(url, w, h, { hasTouch: w < 800 });
  await settle(page);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; y < max; y += Math.round(h / 10)) { await page.evaluate(v => { scrollTo({ top: v, behavior: 'instant' }); }, y); await page.waitForTimeout(70); await page.evaluate(() => __look.walk()); }
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(600); await page.evaluate(() => __look.walk());
  for (const t of await page.evaluate(() => __look.never())) fail(url, w, 'with movement on, words that never show however far the page is scrolled', t);
  await ctx.close();
}

// The Tab key: every control is reached, can be seen when it is, and shows its outline.
async function keys(url, [w, h]) {
  const { ctx, page } = await open(url, w, h, {});
  await settle(page);
  const want = await page.evaluate(() => __look.tabbable()), got = new Set(), groups = new Set();
  for (let i = 0, none = 0; i < want.length + 40; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(70);
    let f = await page.evaluate(() => __look.focused());
    if (!f) { if (++none > 2) break; continue; }
    if (f.k !== null && got.has(f.k)) break;
    // The page glides to whatever takes the focus, and scenes fade in: wait until both have come to rest.
    for (let n = 0, y = -1; n < 40 && (f.y !== y || f.shown < .5 || !f.inView); n++) { y = f.y; await page.waitForTimeout(120); f = await page.evaluate(() => __look.focused()) || f; if (f.y === y && n > 8) break; }
    if (f.k !== null) got.add(f.k); if (f.group) groups.add(f.group);
    if (!f.ring) fail(url, w, '15.2 the keyboard shows no outline on', f.label);
    if (f.shown < .5 || !f.inView) fail(url, w, '15.2 the keyboard reaches something you cannot see', f.label);
  }
  for (const t of want) if (!got.has(t.k)) fail(url, w, '15.2 the keyboard cannot reach', t.label);
  await ctx.close();
}

// The still version (for people who ask for less movement), where the contrast of every word is measured.
async function still(url, [w, h]) {
  const { ctx, page } = await open(url, w, h, { reducedMotion: 'reduce' });
  await page.waitForTimeout(1300);
  const s = await page.evaluate(() => ({ rm: document.documentElement.classList.contains('rm') && !document.documentElement.classList.contains('fx'), moving: document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || a.transitionProperty || 'something').slice(0, 4) }));
  if (!s.rm) fail(url, w, '15.5 the page does not notice "reduce motion"');
  if (s.moving.length) fail(url, w, '15.5 with "reduce motion" on, something still moves', s.moving.join(', '));
  const ys = await stops(page, h);
  for (const y of ys) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(40); }   // so every picture has loaded
  await page.evaluate(() => Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))));
  for (const t of await page.evaluate(() => __look.unseen())) fail(url, w, '15.5 with "reduce motion" on, words that cannot be seen', t);
  for (const t of await page.evaluate(() => __look.falseLinks())) fail(url, w, 'words are underlined that cannot be pressed', t);
  // The top bar and the fixed bar lie over the page, so the page is measured with them out of the way, and they are
  // measured after it, at the last stop.
  // The page is measured as it stands first; then every folded answer is opened and what was inside them is measured too.
  const over = await page.addStyleTag({ content: '#hd,#bar{visibility:hidden!important}' }), ys2 = await stops(page, h);
  for (const y of [...ys2, 'unfold', -1]) {
    if (y === 'unfold') { if (!await page.evaluate(() => { const f = [...document.querySelectorAll('main details:not([open])')]; for (const d of f) d.open = true; return f.length; })) continue; for (const v of await stops(page, h)) await look(v); continue; }
    await look(y);
  }
  async function look(y) {
    if (y < 0) { await over.evaluate(e => e.remove()); await page.evaluate(v => scrollTo(0, v), Math.round(ys2[ys2.length - 1] / 2)); await page.waitForTimeout(300); }
    else { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(120); }
    // Contrast is measured at rest: anything still on its way in (the bar at the foot of the screen) has arrived first.
    await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0))));
    const p = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, items: __look.texts() }));
    if (p.wide > 1) fail(url, w, '14.1 the still page scrolls sideways', 'by ' + p.wide + 'px');
    if (!p.items.length) return;
    const tag = await page.addStyleTag({ content: HIDE });
    const b64 = (await page.screenshot()).toString('base64');
    await tag.evaluate(e => e.remove());
    const res = await lab.evaluate(measure, { b64, items: p.items });
    res.forEach((r, i) => { const it = p.items[i]; if (!r) return; const need = it.size >= 24 || (it.size >= 18.66 && it.bold) ? 3 : 4.5; if (r.ratio < need - .02) fail(url, w, '15.1 contrast of ' + r.ratio.toFixed(1) + ' to 1 where ' + need + ' is needed', '"' + it.text + '" ' + r.at); });
  }
  await ctx.close();
}

// With scripts switched off the page is still whole.
async function plain(url, [w, h]) {
  const { ctx, page } = await open(url, w, h, { javaScriptEnabled: false });
  await page.waitForTimeout(500);
  const p = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, unseen: __look.unseen(), h1: !!document.querySelector('h1') && document.querySelector('h1').getBoundingClientRect().height > 10, reads: document.body.dataset.entry === 'legal', btn: [...document.querySelectorAll('a.btn:not(.ghost)')].some(e => e.getBoundingClientRect().height >= 44) }));
  if (p.wide > 1) fail(url, w, '14.1 with scripts off the page scrolls sideways', 'by ' + p.wide + 'px');
  for (const t of p.unseen) fail(url, w, 'with scripts off, words that cannot be seen', t);
  if (!p.h1) fail(url, w, 'with scripts off there is no headline');
  if (!p.btn && !p.reads) fail(url, w, 'with scripts off there is no main button');
  await ctx.close();
}

const guard = (url, w, what, run) => run.catch(e => fail(url, w, 'the check itself stopped (' + what + ')', e.message.split('\n')[0]));
const ONLY = arg('only');                                // one pass by name, while working on it: never the whole gate
const PASSES = [
  ...SIZES.map(s => ['moving', s, moving]), ...SIZES.map(s => ['still', s, still]),
  ['keys', SIZES[2], keys], ['keys', SIZES[0], keys], ['plain', SIZES[2], plain], ['plain', SIZES[0], plain],
  ['walked', SIZES[2], walked], ['walked', SIZES[0], walked],
].filter(p => !ONLY || p[0] === ONLY);
for (const url of PAGES) {
  await Promise.all(PASSES.map(([name, size, run]) => guard(url, size[0], name, run(url, size))));
  console.log('looked at ' + url);
}
await browser.close(); close();
if (fails.size) { console.log('FAILED (' + fails.size + '):'); for (const [k, ws] of [...fails].sort()) console.log('  ' + k + '  [at ' + [...ws].sort((a, b) => a - b).join(', ') + ']'); process.exit(1); }
if (ONLY) { console.log('Nothing failed in the one pass that ran (' + ONLY + '). This is not the whole check: run it without --only.'); process.exit(0); }
console.log('RESULT: ALL PASS (' + PAGES.length + ' pages at ' + SIZES.map(s => s[0]).join(', ') + ' wide)');
