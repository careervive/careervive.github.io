/*
 * CareerVive: what every page does (December 2026).
 *
 * The menu, the fixed bar, "Find where to start", the films, the form that goes to Aneal, and the anonymous
 * counts that tell the CRM which way in people use. Each page's own script (assets/pages/<page>.js) builds on the
 * small toolkit this file leaves on window.CV.
 *
 * Since the launch build (23 December 2026) nothing pins, slides or counts: the head of every page sets "js rm" and
 * never "fx", so FX below is always false and the scroll scenes (pins, story, paths, drift, who, opening) do
 * nothing. They stay only until every page that still carries their markup has been rebuilt.
 *
 * What does move is what moved on the site before (Aneal, 23 Dec 2026: "with the lights, with the moving orb, with
 * the nice scroll, all the things that are in my current site I love"): the lights on the flight lines of an opening,
 * the thread down the left edge, a light that runs once round a glass card, and blocks that rise into place as they
 * are reached. The head sets "mv" on <html> only when the visitor has not asked for less movement (MV below).
 *
 * What reaches the CRM, and when:
 *   - a count (POST /public/site-count: the page's entry key and one event name, nothing about the person) only
 *     when <meta name="cv-counts"> says "on";
 *   - an enquiry (POST /public/enquiry: first name, email and what they chose) only when <meta name="cv-enquiries">
 *     says "on". While it is off, people are offered WhatsApp and email instead of the form.
 * Both metas are in partials/head.html and ship "off": the CRM's own switches come first (see README).
 * Nothing is sent from a preview, from localhost, or (for counts) when the browser asks not to be tracked.
 * Every call fails silently: a page never shows an error because the CRM did not answer.
 */
(function () {
  'use strict';
  const W = window, doc = document, html = doc.documentElement;
  const FX = html.classList.contains('fx');
  const MV = html.classList.contains('mv');
  const PREVIEW = html.getAttribute('data-preview') === '1';
  const $ = (s, r = doc) => r.querySelector(s);
  const $$ = (s, r = doc) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const meta = n => { const m = $('meta[name="' + n + '"]'); return m ? (m.getAttribute('content') || '') : ''; };

  const ENTRIES = ['home', 'app', 'coaching', 'rise', 'reposition', 'build', 'one-to-one', 'training', 'programmes', 'cv-score', 'thanks', 'results', 'about', 'articles', 'legal', 'other'];
  const EVENTS = ['view', 'press-score', 'press-buy-cv', 'press-app', 'press-programmes', 'press-enquire', 'press-whatsapp', 'press-call', 'choose-programme', 'start-cv', 'start-direction', 'start-interviews', 'start-level', 'start-future'];
  const ENTRY = ENTRIES.includes(doc.body.getAttribute('data-entry')) ? doc.body.getAttribute('data-entry') : 'other';

  /* ---------- Talking to the CRM ---------- */
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  const TEST = LOCAL && /[?&]cvtest=1\b/.test(location.search);            // the site's own tests, on localhost only
  const DNT = navigator.doNotTrack === '1' || W.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  const CRM = meta('cv-crm').replace(/\/+$/, '');
  const canCall = !!CRM && !PREVIEW && (!LOCAL || TEST);
  const countsOn = canCall && !DNT && meta('cv-counts') === 'on';
  const enquiriesOn = canCall && meta('cv-enquiries') === 'on';

  function count(event) {
    if (!countsOn || !EVENTS.includes(event)) return;
    try {
      fetch(CRM + '/public/site-count', { method: 'POST', body: new URLSearchParams({ entry: ENTRY, event }), keepalive: true, credentials: 'omit', mode: 'cors' }).catch(() => {});
    } catch (e) { /* never the visitor's problem */ }
  }

  // An enquiry. Resolves with one of the CRM's codes ("saved", "check_email", "busy", "refused", "off") or "failed".
  function enquire(data) {
    if (!enquiriesOn) return Promise.resolve('off');
    const body = new URLSearchParams();
    const put = (k, v) => { if (v !== undefined && v !== null && String(v) !== '') body.set(k, String(v)); };
    ['email', 'first_name', 'choice', 'level', 'amount', 'budget', 'options', 'website'].forEach(k => put(k, data[k]));
    body.set('entry', ENTRY); body.set('page', location.pathname);
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
    return fetch(CRM + '/public/enquiry', { method: 'POST', body, credentials: 'omit', mode: 'cors', signal: stop.signal })
      .then(r => r.json().catch(() => ({})))
      .then(j => (j && j.ok && j.code === 'saved') ? 'saved' : ((j && typeof j.code === 'string' && ['check_email', 'busy', 'refused', 'off'].includes(j.code)) ? j.code : 'failed'))
      .catch(() => 'failed')
      .finally(() => clearTimeout(timer));
  }

  // Which event a link counts as. A data-count on the element wins; otherwise it is read from where the link goes.
  function eventFor(a) {
    const own = a.getAttribute('data-count'); if (own) return own;
    const h = a.getAttribute('href') || '';
    if (/^\/cv-score(?:[?#]|$)/.test(h)) return 'press-score';
    if (/^\/programmes(?:[?#]|$)/.test(h)) return 'press-programmes';
    if (/^https:\/\/app\.careervive\.io\/cv(?:[?#]|$)/.test(h)) return 'press-buy-cv';
    if (/^https:\/\/app\.careervive\.io\//.test(h)) return 'press-app';
    if (/^https:\/\/wa\.me\//.test(h)) return 'press-whatsapp';
    if (/^https:\/\/calendly\.com\//.test(h)) return 'press-call';
    return '';
  }
  doc.addEventListener('click', e => {
    const a = e.target.closest ? e.target.closest('a[href],button[data-count]') : null; if (!a) return;
    const h = a.getAttribute('href') || '';
    // A link to the CV score says which page it came from, so the CRM knows which way in a CV arrived by.
    if (!PREVIEW && ENTRY !== 'cv-score' && /^\/cv-score(?:[?#]|$)/.test(h) && !/[?&]from=/.test(h)) {
      const at = h.indexOf('#'), path = at < 0 ? h : h.slice(0, at), hash = at < 0 ? '' : h.slice(at);
      a.setAttribute('href', path + (path.includes('?') ? '&' : '?') + 'from=' + ENTRY + hash);
    }
    const ev = eventFor(a); if (ev) count(ev);
  }, true);

  /* ---------- One loop for everything the scroll moves ---------- */
  const frames = []; let ticking = false;
  const onFrame = fn => { frames.push(fn); };
  const run = () => { ticking = false; for (const f of frames) f(); };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
  const through = el => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height)); };                           // 0 as it enters, 1 as it leaves
  const pinned = el => { const r = el.getBoundingClientRect(), h = el.firstElementChild.offsetHeight; return clamp(-r.top / Math.max(1, r.height - h)); };  // 0 to 1 while held
  const near = el => { const r = el.getBoundingClientRect(); return r.bottom > -200 && r.top < innerHeight + 200; };
  const hooks = new WeakMap();
  const pinHook = (el, fn) => { hooks.set(el, fn); };

  /* ---------- The top of the page ---------- */
  function header() {
    $$('[data-year]').forEach(el => { el.textContent = String(new Date().getFullYear()); });
    const here = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');
    $$('.nav a[href^="/"], .sheet a[href^="/"]').forEach(a => { const p = a.getAttribute('href').replace(/[?#].*$/, '').replace(/(.)\/$/, '$1'); if (p === here) a.setAttribute('aria-current', 'page'); });
    // On the CV score page itself, the free-score links in the menu and the footer go to the form. The full address would
    // load the page again and lose a CV already added.
    if (ENTRY === 'cv-score') $$('.hd a[href^="/cv-score"], .ft a[href^="/cv-score"]').forEach(a => { a.dataset.count = 'press-score'; a.setAttribute('href', '#send'); });
    const hd = $('#hd'), what = $('.nav-what'), menu = $('.menu'); if (!hd) return;
    const shut = (d, focus) => { if (d && d.open) { d.open = false; if (focus) $('summary', d).focus(); } };
    doc.addEventListener('click', e => { if (what && what.open && !what.contains(e.target)) shut(what); });
    doc.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (what && what.open) shut(what, true); if (menu && menu.open) shut(menu, true); });
    if (what) what.addEventListener('focusout', e => { if (e.relatedTarget && !what.contains(e.relatedTarget)) shut(what); });
    if (menu) {
      menu.addEventListener('toggle', () => { html.classList.toggle('menu-open', menu.open); hd.classList.remove('away'); });
      $$('a', menu).forEach(a => a.addEventListener('click', () => { menu.open = false; }));
      addEventListener('resize', () => { if (innerWidth > 980) shut(menu); });
    }
    // On a phone the top bar steps out of the way while you read down, and comes back the moment you scroll up.
    let last = scrollY; const sb = $('#sb');
    onFrame(() => {
      const y = scrollY;
      if (sb) sb.style.transform = 'scaleX(' + clamp(y / Math.max(1, html.scrollHeight - innerHeight)) + ')';
      if ((menu && menu.open) || hd.contains(doc.activeElement)) { last = y; return; }
      if (y > last + 6 && y > 160) hd.classList.add('away'); else if (y < last - 6 || y < 80) hd.classList.remove('away');
      last = y;
    });
  }

  /* ---------- The fixed bar on a phone: the page's main button, kept in reach ---------- */
  // It shows only once the page's opening section has scrolled away, never while a filled button of the page's own
  // is on screen (so one screen never holds two), and never while the cookie choice (consent.js: .cv-cookie) is up.
  function fixedBar() {
    const bar = $('#bar'); if (!bar) return;
    doc.body.classList.add('has-bar');
    const seen = new Set(), watched = [...new Set([$('main > section'), ...$$('main .btn:not(.ghost), main [data-main]')])].filter(Boolean);
    const show = () => { const on = !seen.size && !$('.cv-cookie'); bar.classList.toggle('hide', !on); bar.inert = !on; };
    if (!('IntersectionObserver' in W)) { show(); return; }
    const o = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); show(); }, { threshold: .02 });
    watched.forEach(el => o.observe(el));
    if ('MutationObserver' in W) new MutationObserver(show).observe(doc.body, { childList: true });
  }

  /* ---------- Scenes ---------- */
  // A section held on screen while its steps change. Marks inside a step ([data-at="0.4"]) light as the step goes on.
  const small = matchMedia('(max-width:860px)');
  function pins() {
    if (!FX) return;
    // On a phone a scene is held only if all of it fits on the screen above the bar at the foot. One that does not fit
    // is "flat": its steps are set out one under the other, and each lights as it comes up the screen. This is decided
    // when the page loads and when its width changes, never when a phone's toolbar slides away and the height changes.
    const flatOnes = $$('.pin[data-pin]:not(.who)');
    let wide = -1;
    const fit = () => {
      if (innerWidth === wide) return; wide = innerWidth;
      flatOnes.forEach(pin => { const hold = $('.hold', pin); if (!hold) return; pin.classList.toggle('flat', false); pin.classList.toggle('flat', small.matches && hold.scrollHeight > innerHeight - 64); });
    };
    fit(); addEventListener('resize', fit);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { wide = -1; fit(); });
    $$('.pin[data-pin]').forEach(pin => {
      const steps = $$('.step', pin), ticks = $$('.ticks i', pin), stations = $$('.stations li', pin), n = steps.length; if (!n) return;
      const marks = steps.map(s => $$('[data-at]', s).map(m => [m, +m.getAttribute('data-at')]));
      let last = -1;
      onFrame(() => {
        if (pin.classList.contains('flat')) {
          if (last !== -2) {
            steps.forEach(s => s.classList.add('on')); ticks.forEach(t => t.classList.add('on')); stations.forEach(t => t.classList.add('on'));
            pin.style.setProperty('--p', '1'); pin.style.setProperty('--t', '1');
            const done = hooks.get(pin); if (done) done(1, n - 1, 1);
            last = -2;
          }
          if (!near(pin)) return;
          steps.forEach((s, k) => { const l = clamp((innerHeight * .9 - s.getBoundingClientRect().top) / (innerHeight * .45)); s.style.setProperty('--l', l.toFixed(3)); marks[k].forEach(m => m[0].classList.toggle('hl', l >= m[1])); });
          return;
        }
        if (last === -2) last = -1;
        if (!near(pin)) return;
        const p = pinned(pin), i = Math.min(n - 1, Math.floor(p * n)), local = clamp(p * n - i);
        pin.style.setProperty('--p', p.toFixed(4));
        pin.style.setProperty('--t', clamp(n > 1 ? (p * n) / (n - 1) : 1).toFixed(4));
        if (i !== last) {
          steps.forEach((s, k) => s.classList.toggle('on', k === i));
          ticks.forEach((t, k) => t.classList.toggle('on', k <= i));
          stations.forEach((t, k) => t.classList.toggle('on', k <= i));
          last = i;
        }
        // On a phone a step is half as long, so its marks light in the first part of it and nothing is left unlit by a quick scroll
        const early = small.matches ? .55 : 1;
        steps.forEach((s, k) => { const l = k < i ? 1 : (k > i ? 0 : local); s.style.setProperty('--l', l.toFixed(3)); marks[k].forEach(m => m[0].classList.toggle('hl', k === i && l >= m[1] * early)); });
        const hook = hooks.get(pin); if (hook) hook(p, i, local);
      });
    });
  }

  // STORY: held in place, one part at a time, starting on the Situation.
  function story() {
    if (!FX) return;
    $$('.pin.story').forEach(el => {
      const t = $('.t', el), words = $$('.t span', el), letters = $$('.card3 i', el), card = $('.card3', el), desc = $$('.sdesc p', el); if (!t || !words.length) return;
      onFrame(() => {
        if (!near(el)) return;
        const p = pinned(el), i = Math.min(words.length - 1, Math.floor(p * words.length)), w = words[i];
        t.style.transform = 'translateX(' + (innerWidth / 2 - (w.offsetLeft - t.offsetLeft) - w.offsetWidth / 2) + 'px)';
        words.forEach((x, k) => x.classList.toggle('hl', k === i)); letters.forEach((l, k) => l.classList.toggle('hl', k <= i)); desc.forEach((d, k) => d.classList.toggle('on', k === i));
        if (card) card.style.transform = 'perspective(900px) rotateX(' + ((1 - p) * 26 - 8) + 'deg) rotateY(' + ((p - .5) * 26) + 'deg)';
      });
    });
  }

  // The three paths: the one nearest the middle of the screen is the bright one.
  function paths() {
    if (!FX) return;
    $$('.paths[data-lit]').forEach(box => {
      const cards = $$('.path', box);
      onFrame(() => {
        if (!near(box)) return;
        if (innerWidth > 860) { const pp = through(box); cards.forEach((c, k) => c.classList.toggle('on', Math.min(2, Math.floor(clamp((pp - .28) / .34) * 3)) === k && pp > .2)); }
        else cards.forEach(c => { const r = c.getBoundingClientRect(); c.classList.toggle('on', Math.abs(r.top + r.height / 2 - innerHeight / 2) < r.height * .7); });
      });
    });
  }

  // Lines that drift with the scroll, the reviews that loop, the figure that counts up once, and the night sky.
  function drift() {
    $$('[data-moves]').forEach(box => {
      const rows = $$('.mq .t', box), items = $$('span', rows[0]).map(s => s.textContent); if (!FX || !items.length) return;
      const list = doc.createElement('ul'); list.className = 'sr'; list.innerHTML = items.map(m => '<li>' + m + '</li>').join(''); box.prepend(list);
      rows.forEach((t, r) => { const n = items.length, turned = items.map((_, k) => items[(k + r * 4) % n]); t.parentNode.setAttribute('aria-hidden', 'true'); t.innerHTML = [...turned, ...turned, ...turned].map(m => '<span>' + m + '</span>').join(''); });
    });
    if (FX) $$('.mq').forEach(m => {
      const t = m.firstElementChild, dir = +m.getAttribute('data-mq') || -1, big = m.classList.contains('big');
      onFrame(() => {
        const r = m.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        const p = through(m);
        if (big) { const over = Math.max(0, t.scrollWidth - innerWidth) + innerWidth * .3; t.style.transform = 'translateX(' + (innerWidth * .25 - p * over) + 'px)'; return; }
        const travel = Math.min(innerWidth * .7, Math.max(0, t.scrollWidth - innerWidth));   // slow enough to read
        t.style.transform = 'translateX(' + (dir < 0 ? -p * travel : -travel + p * travel) + 'px)';
      });
    });
    if (FX) $$('.strip .t').forEach(t => { $$('.rev', t).forEach(c => { const d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); t.appendChild(d); }); });
    if (FX && 'IntersectionObserver' in W) $$('[data-countup]').forEach(c => {
      const o = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; o.disconnect(); const to = +c.getAttribute('data-countup'), suf = c.getAttribute('data-suf') || '', t0 = performance.now();
        (function f(t) { const k = clamp((t - t0) / 1200); c.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('en-GB') + suf; if (k < 1) requestAnimationFrame(f); })(t0); }, { threshold: .6 });
      o.observe(c);
    });
    $$('.horizon[data-stars]').forEach(hz => {
      for (let i = 0; i < 46; i++) { const s = doc.createElement('i'); s.className = 'star'; s.style.cssText = 'left:' + (Math.random() * 100) + '%;top:' + (Math.random() * 70) + '%;opacity:' + (.25 + Math.random() * .5).toFixed(2); hz.prepend(s); }
    });
  }

  // The accent as "r,g,b", read from the page's styles so a canvas draws in the same colour as everything else.
  const accent = () => { const m = /^#([0-9a-f]{6})$/i.exec(getComputedStyle(html).getPropertyValue('--accent').trim()); if (!m) return '158,199,224'; const n = parseInt(m[1], 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); };

  /* ---------- Aneal, as points of light ---------- */
  const PT = () => W.CV_PT || null;
  // One point in seven is an orb in the accent, a little larger and brighter than the cream points around it.
  const CREAM = '#F5F3EE', GOLD = 'rgb(' + accent() + ')', isGold = n => n % 7 === 2;
  const dot = (c, x, y, b, d, gold, k) => {
    if (!gold) { const z = (1.2 + b * 1.4) * d; c.globalAlpha = (.2 + b * .8) * k; c.fillRect(x, y, z, z); return; }
    c.globalAlpha = (.55 + b * .45) * k; c.beginPath(); c.arc(x, y, (1.1 + b * 1.2) * d, 0, 6.2832); c.fill();
  };
  const SEED = n => Float32Array.from({ length: n * 2 }, (_, k) => { const x = Math.sin(k * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); });

  // The opening: points of light leave `from` (the name behind him, or the box) and settle into the photo, once.
  // o = { box: the photo's wrapper (gets "lit"), img, canvas, from, inside: start inside `from` (true) or across the whole width (false), hold: ms before they move }
  function opening(o) {
    const pt = PT(), box = o.box, img = o.img, hc = o.canvas; if (!box || !img) return;
    let done = false, t0 = 0;
    const show = () => { if (done) return; done = true; box.classList.add('lit'); if (hc) hc.remove(); if (o.done) o.done(); };
    if (!FX || !pt || !hc || !o.from || scrollY > innerHeight * .5) { show(); return; }
    const c = hc.getContext('2d'), D = 2400, HOLD = o.hold || 0, PN = pt.length / 3, seed = SEED(PN);
    const safety = setTimeout(() => { if (!t0) show(); }, 3000);   // a slow picture never leaves the space empty
    function f(t) {
      if (done) return; if (!t0) t0 = t;
      const a = clamp((t - t0 - HOLD) / D), r = hc.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (hc.width !== w || hc.height !== h) { hc.width = w; hc.height = h; }
      c.clearRect(0, 0, w, h);
      const q = img.getBoundingClientRect(), s = o.from.getBoundingClientRect(), ox = (q.left - r.left) * d, oy = (q.top - r.top) * d, iw = q.width * d, ih = q.height * d;
      const sx = (s.left - r.left) * d, sy = (s.top - r.top) * d, sw = s.width * d, sh = s.height * d, fade = 1 - clamp((a - .8) / .2), step = w < 900 ? 2 : 1, born = clamp((t - t0) / 260);
      for (let gold = 0; gold < 2; gold++) {   // cream points first, then the orbs in the accent over them
        c.fillStyle = gold ? GOLD : CREAM;
        for (let n = 0; n < PN; n += step) {
          if (isGold(n) !== !!gold) continue;
          const tx = ox + pt[n * 3] / 255 * iw, ty = oy + pt[n * 3 + 1] / 255 * ih, b = pt[n * 3 + 2] / 9, s1 = seed[n * 2], s2 = seed[n * 2 + 1];
          const l = clamp((a - s2 * .4) / .5), e = 1 - Math.pow(1 - l, 3), fr = (s1 * 7.13 + s2 * 3.7) % 1;
          const x0 = o.inside ? sx + s1 * sw : s1 * w, y0 = o.inside ? sy + fr * sh : sy + sh * (.2 + .6 * fr);
          dot(c, x0 + (tx - x0) * e, y0 + (ty - y0) * e, b, d, gold, fade * born);
        }
      }
      if (a > 0 && o.start) { o.start(); o.start = null; }
      if (a > .7) box.classList.add('lit');
      if (a < 1) requestAnimationFrame(f); else { clearTimeout(safety); show(); }
    }
    (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => requestAnimationFrame(f));
  }

  // Your coach: flight paths behind Aneal, moved by time and by the scroll, and the points that ride in on them.
  function who() {
    if (!FX) return;
    $$('.pin.who').forEach(el => {
      const cv = $('canvas.rib', el), cv2 = $('canvas.pts', el), me = $('img[data-me]', el), pt = PT(); if (!cv || !cv2 || !me) return;
      const cx = cv.getContext('2d'), c2 = cv2.getContext('2d'), PN = pt ? pt.length / 3 : 0, seed = SEED(PN);
      let ribP = 0, asm = 0, dirty = false, cw = 0, ch = 0, live = false;
      const lineY = (u, k, ph, h) => { const amp = h * (.1 + k * .022); return h * (.2 + k * .1) + Math.sin(u * 5 + ph) * amp + Math.sin(u * 11 - ph * 1.6) * amp * .25; };
      onFrame(() => { if (!near(el)) return; const r = el.getBoundingClientRect(); asm = pt ? clamp((innerHeight * .95 - r.top) / (innerHeight * 1.15)) : 1; me.style.opacity = clamp((asm - .72) / .28); ribP = pinned(el); });
      function points(t, r, w, h, d) {
        if (dirty) { c2.clearRect(0, 0, w, h); dirty = false; } if (!pt || asm <= 0 || asm >= 1) return; dirty = true; const step = w < 900 ? 2 : 1;
        const q = me.getBoundingClientRect(), ox = (q.left - r.left) * d, oy = (q.top - r.top) * d, iw = q.width * d, ih = q.height * d, fade = 1 - clamp((asm - .8) / .2);
        // The points that ride in on the yellow flight path (k === 2, the same one in seven) are the orbs in the accent.
        for (let gold = 0; gold < 2; gold++) { c2.fillStyle = gold ? GOLD : CREAM;
          for (let n = 0; n < PN; n += step) { if (isGold(n) !== !!gold) continue;
            const tx = ox + pt[n * 3] / 255 * iw, ty = oy + pt[n * 3 + 1] / 255 * ih, b = pt[n * 3 + 2] / 9, s1 = seed[n * 2], s2 = seed[n * 2 + 1];
            const l = clamp((asm - s2 * .35) / .5), e = 1 - Math.pow(1 - l, 3), k = n % 7, u = s1 * 1.3 - .15, x0 = u * w, y0 = lineY(u, k, t * .00035 + ribP * 5 + k * .55, h) + (s2 - .5) * 10 * d;
            dot(c2, x0 + (tx - x0) * e, y0 + (ty - y0) * e, b, d, gold, fade * clamp(asm * 6)); } }
      }
      function ribbon(t) {
        if (!live) return;
        const r = cv.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
        if (w !== cw || h !== ch) { cv.width = cv2.width = cw = w; cv.height = cv2.height = ch = h; }
        cx.clearRect(0, 0, w, h); cx.lineCap = 'round';
        for (let k = 0; k < 7; k++) { const ph = t * .00035 + ribP * 5 + k * .55, main = k === 2; cx.beginPath();
          for (let x = -20; x <= w + 20; x += 14) { const y = lineY(x / w, k, ph, h); x < 0 ? cx.moveTo(x, y) : cx.lineTo(x, y); }
          // Plain cream lines, the middle one a little stronger. No glow under them: the look is flat.
          cx.strokeStyle = 'rgba(245,243,238,' + (main ? .7 : .3 - k * .025) + ')';
          cx.globalAlpha = 1; cx.lineWidth = (main ? 2.4 : 1.4) * d; cx.stroke(); }
        points(t, r, w, h, d);
        requestAnimationFrame(ribbon);
      }
      // The canvas only draws while the scene is on screen.
      if ('IntersectionObserver' in W) new IntersectionObserver(es => { const on = es[0].isIntersecting; if (on && !live) { live = true; requestAnimationFrame(ribbon); } else if (!on) live = false; }).observe(el);
      else { live = true; requestAnimationFrame(ribbon); }
    });
  }

  /* ---------- Find where to start ---------- */
  function start() {
    $$('[data-start]').forEach(box => {
      const outs = $$('[data-start-for]', box), hint = $('[data-start-hint]', box);
      outs.forEach(o => { o.hidden = true; }); if (hint) hint.hidden = false;
      box.addEventListener('change', e => {
        const v = e.target.value; if (!v) return;
        outs.forEach(o => { const on = o.getAttribute('data-start-for') === v; o.hidden = !on; o.classList.toggle('show', on); });
        if (hint) hint.hidden = true;
        $$('.chipr', box).forEach(l => l.classList.toggle('sel', l.contains(e.target)));
        count(v);
      });
    });
  }

  /* ---------- The form that goes to Aneal ---------- */
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function forms() {
    $$('[data-enq]').forEach(box => {
      const f = $('form', box), done = $('.enq-done', box), fail = $('.enq-fail', box), off = $('.enq-off', box); if (!f) return;
      if (!enquiriesOn) return;                       // WhatsApp and email stay on the page in the form's place
      f.hidden = false; if (off) off.hidden = true;
      const btn = $('button[type="submit"]', f), label = btn.textContent, email = f.elements.email, name = f.elements.first_name;
      const say = (field, text) => { const id = field.id + '-err'; let p = doc.getElementById(id);
        if (!text) { if (p) p.remove(); field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); return true; }
        if (!p) { p = doc.createElement('p'); p.id = id; p.className = 'err'; field.after(p); } p.textContent = text; field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', id); return false; };
      const okEmail = () => { const v = email.value.trim(); return say(email, !v ? 'Please add your email address, so I can reply.' : (!EMAIL.test(v) ? 'That email address doesn’t look right. Please check it.' : '')); };
      const okName = () => say(name, name.value.trim() ? '' : 'Please add your first name.');
      email.addEventListener('blur', () => { if (email.value.trim()) okEmail(); }); name.addEventListener('blur', () => { if (name.value.trim()) okName(); });
      $$('.chipr input', f).forEach(i => i.addEventListener('change', () => $$('.chipr', f).forEach(l => l.classList.toggle('sel', $('input', l).checked))));
      f.addEventListener('submit', e => {
        e.preventDefault();
        const a = okName(), b = okEmail(); if (!a || !b) { (a ? email : name).focus(); return; }
        btn.disabled = true; btn.textContent = 'Sending'; count('press-enquire');
        const picked = $('input[name="choice"]:checked', f);
        enquire({ email: email.value.trim(), first_name: name.value.trim(), choice: picked ? picked.value : (box.getAttribute('data-choice') || 'question'), level: box.getAttribute('data-level') || '', amount: box.getAttribute('data-amount') || '', budget: box.getAttribute('data-budget') || '', options: box.getAttribute('data-options') || '', website: f.elements.website ? f.elements.website.value : '' })
          .then(code => {
            btn.disabled = false; btn.textContent = label;
            if (code === 'check_email') { say(email, 'That email address doesn’t look right. Please check it.'); email.focus(); return; }
            const next = code === 'saved' ? done : fail; f.hidden = true; if (next) { next.hidden = false; next.focus({ preventScroll: true }); next.scrollIntoView({ behavior: FX ? 'smooth' : 'auto', block: 'nearest' }); }
          });
      });
    });
  }

  /* ---------- Films: a poster and one play button. The film itself is fetched only when it is played ---------- */
  // The page carries a plain <video controls preload="none">, so a film plays with scripts off. With scripts on, the
  // browser's controls step aside for one large play button until the film is started.
  function films() {
    $$('[data-film]').forEach(box => {
      const v = $('video', box), b = $('.film-play', box); if (!v || !b) return;
      v.removeAttribute('controls'); b.hidden = false;
      b.addEventListener('click', () => {
        b.hidden = true; v.setAttribute('controls', '');
        try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* the controls are there to press */ }
        v.focus({ preventScroll: true });
      });
    });
  }

  /* ---------- What moves, as on the site before: the lights, the thread, blocks that rise into place ---------- */
  // The four flight lines across an opening: where each starts, its two handles and where it ends, on a sheet of 1440
  // by 700, then how many seconds its light takes to cross and when it sets off. The lines are drawn to the opening's
  // own size, so a light stays round on a phone. With less movement asked for the lines are there and no light is.
  const LINES = [[-40, 600, 300, 540, 720, 190, 1480, 110, 9, 2.6], [-40, 650, 380, 630, 840, 310, 1480, 215, 12, 4], [-40, 545, 260, 450, 640, 95, 1480, 35, 10, 3.2], [-40, 690, 480, 700, 960, 440, 1480, 335, 14, 5.5]];
  function lights() {
    $$('main>.open').forEach(box => {
      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'flight'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); svg.setAttribute('preserveAspectRatio', 'none');
      let size = '';
      const draw = () => {
        const w = box.clientWidth, h = box.clientHeight; if (!w || !h || size === w + ' ' + h) return;
        size = w + ' ' + h; svg.setAttribute('viewBox', '0 0 ' + size);
        const x = v => Math.round(v * w / 1440), y = v => Math.round(v * h / 700);
        const ds = LINES.map(l => 'M' + x(l[0]) + ' ' + y(l[1]) + ' C ' + x(l[2]) + ' ' + y(l[3]) + ' ' + x(l[4]) + ' ' + y(l[5]) + ' ' + x(l[6]) + ' ' + y(l[7]));
        svg.innerHTML = ds.map(d => '<path d="' + d + '"></path>').join('') + (MV ? ds.map((d, k) => '<circle r="3" opacity="0"><animateMotion dur="' + LINES[k][8] + 's" begin="' + LINES[k][9] + 's" repeatCount="indefinite" path="' + d + '"></animateMotion><set attributeName="opacity" to="1" begin="' + LINES[k][9] + 's" fill="freeze"></set></circle>').join('') : '');
      };
      draw(); box.insertBefore(svg, $('.in', box));
      let wait = 0; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(draw, 200); });
    });
  }

  // The thread: a hairline down the left edge that fills as the page is read, with a small light at its end.
  function thread() {
    const t = doc.createElement('div'); t.className = 'thread'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = '<i></i><b></b>'; doc.body.appendChild(t);
    onFrame(() => { const m = html.scrollHeight - innerHeight; t.style.setProperty('--p', (m > 0 ? clamp(scrollY / m) * 100 : 0).toFixed(2) + '%'); });
  }

  // Blocks rise into place as they are reached, and a light runs once round a glass card. Only blocks that are still
  // below the screen when the page opens are held back, and each is let go for good once it has arrived, so nothing
  // is ever kept from someone who jumps to it, tabs to it or prints the page.
  function reveal() {
    if (!MV || !('IntersectionObserver' in W)) return;
    const WHOLE = '.card,.rev,.door,.paper,.shot,.film,.enq,.start,.person>img,form,details,blockquote,figure,table,p,h2,h3,li>a,a.rw';
    const SKIP = 'script,style,template,picture,svg,[hidden],.sr,.hp';
    const vh = innerHeight, held = [];
    const inRow = el => { if (!/grid|flex/.test(getComputedStyle(el).display)) return 0; const k = [...el.children].filter(c => c.getBoundingClientRect().height > 1); if (k.length < 2) return 0; const top = k[0].getBoundingClientRect().top; return k.filter(c => Math.abs(c.getBoundingClientRect().top - top) < 4).length; };
    const walk = (el, depth) => {
      const cols = depth < 4 ? inRow(el) : 0;
      [...el.children].forEach((c, k) => {
        if (c.matches(SKIP)) return;
        const r = c.getBoundingClientRect(); if (r.height < 2 || r.width < 2) return;
        if (depth < 4 && c.children.length && !c.matches(WHOLE) && (r.height > vh * .6 || inRow(c) > 1)) { walk(c, depth + 1); return; }
        if (r.top > vh * .94) { if (cols > 1) c.style.setProperty('--i', String(Math.min(2, k % cols))); held.push(c); }
      });
    };
    $$('main>[data-z]').forEach((sec, n) => { if (n || !sec.classList.contains('open')) walk($('.in', sec) || sec, 0); });
    const letGo = el => { el.classList.remove('rz', 'up'); el.style.removeProperty('--i'); };
    const show = el => { if (!el.classList.contains('rz') || el.classList.contains('up')) return; el.classList.add('up'); setTimeout(() => letGo(el), 1200); };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && (e.intersectionRatio >= .06 || e.boundingClientRect.height > innerHeight)) { io.unobserve(e.target); show(e.target); } }), { rootMargin: '0px 0px -4% 0px', threshold: [0, .06] });
    held.forEach(el => { el.classList.add('rz'); io.observe(el); });
    doc.addEventListener('focusin', e => { for (let n = e.target; n && n.nodeType === 1; n = n.parentElement) if (n.classList.contains('rz')) { io.unobserve(n); show(n); } });
    addEventListener('beforeprint', () => held.forEach(letGo));
    // The light round a glass card: cards that stand on the night, outside an opening.
    const lit = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { lit.unobserve(e.target); e.target.classList.add('lit'); } }), { threshold: .35 });
    $$('main>[data-z]:not(.open) :is(.card,.rev,.door,.start,.enq)').forEach(c => {
      if (c.closest('.is-blue,.is-white,.is-night,.paper,[hidden]') || getComputedStyle(c).colorScheme !== 'dark') return;
      c.classList.add('sw'); lit.observe(c);
    });
  }

  W.CV = { $, $$, clamp, FX, MV, PREVIEW, ENTRY, onFrame, req, through, pinned, near, pinHook, count, enquire, enquiriesOn, opening };

  doc.addEventListener('DOMContentLoaded', () => {
    header(); fixedBar(); pins(); story(); paths(); drift(); who(); start(); forms(); films(); lights(); thread(); reveal();
    if (W.CV_OFFERS && W.CV_OFFERS.fill) W.CV_OFFERS.fill(doc);
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
    req(); count('view');
  });
})();
