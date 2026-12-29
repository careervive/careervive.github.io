#!/usr/bin/env node
/*
 * The CV score form, driven the way a person drives it:  node tools/form.mjs
 *
 * The form on /cv-score is the one place on the site where a visitor sends anything, and the CRM reads what it
 * sends by name. This opens the page in a real browser, answers for the CRM with stand-in replies (the CRM itself
 * is never reached and nothing leaves this machine), and holds the form to its contract:
 *
 *   - what a person sees on arrival, after choosing a file, and after each mistake, word for word;
 *   - exactly which fields are posted, to which address, for "Get my CV scored" and for "Email me the link";
 *   - what the page does with each reply the CRM can give;
 *   - on the page after it, that Meta's Lead is counted once, and only for someone the form has just sent there,
 *     and that the film plays in the page.
 *   - the cookie choice (consent.js, which the Privacy Notice describes): nothing is asked of Meta before Accept,
 *     Accept and Reject are the same size, the choice is kept, and the footer's Cookies link opens it again.
 *
 * It needs Playwright and its Chromium.
 */
import { createRequire } from 'node:module';
import { serve, CRM } from './serve.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.log('FAILED: Playwright is not installed here, so the form was not tried.'); process.exit(1); }

const fails = []; let checks = 0;
const ok = (yes, what, got) => { checks++; if (!yes) fails.push(what + (got === undefined ? '' : '  [got: ' + String(got).slice(0, 200) + ']')); };
const same = (got, want, what) => ok(JSON.stringify(got) === JSON.stringify(want), what, JSON.stringify(got));

const { base, close } = await serve();
const browser = await chromium.launch();
const PDF = { name: 'my-cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 a stand-in file, not a CV') };

/* Field names in a multipart body, in the order they were sent. */
const fieldsOf = req => [...(req.postData() || '').matchAll(/Content-Disposition: form-data; name="([^"]+)"/g)].map(m => m[1]);
const valueOf = (req, name) => { const m = (req.postData() || '').match(new RegExp('name="' + name + '"\\r\\n\\r\\n([^\\r]*)')); return m ? m[1] : null; };

/* A fresh page with the CRM stood in for. `reply` decides what the stand-in answers. */
async function open(path, reply, before) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('cv-cookie-choice', JSON.stringify({ choice: 'reject', at: Date.now() })); } catch (e) {} });
  if (before) await ctx.addInitScript(before);
  const posts = [];
  await ctx.route(u => !u.href.startsWith(base) && !u.href.startsWith('data:') && !u.href.startsWith('blob:'), r => {
    const req = r.request();
    if (!req.url().startsWith(CRM + '/')) { fails.push('the page asked another site for something: ' + new URL(req.url()).host); return r.abort(); }
    if (req.method() === 'POST') posts.push(req);
    const a = (reply && req.method() === 'POST') ? reply(req) : { status: 200, body: { ok: true, reads: 3 } };
    return r.fulfill({ status: a.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(a.body) });
  });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + path, { waitUntil: 'load' });
  return { ctx, page, posts, errors };
}
const shown = (page, id) => page.evaluate(i => { const e = document.getElementById(i); return !!e && !e.hidden && e.getClientRects().length > 0; }, id);
const text = (page, id) => page.evaluate(i => (document.getElementById(i) || {}).textContent || '', id);

/* 1. On arrival */
{
  const { ctx, page, errors } = await open('/cv-score');
  const card = await page.evaluate(() => { const c = document.getElementById('cvs-card'); return c && [c.dataset.service, c.dataset.path, c.dataset.later, c.dataset.thanks, c.dataset.preview || '']; });
  same(card, [CRM, '/public/send-cv', '/public/send-later', '/cv-score-introduction', ''], 'the card names the CRM, its two addresses and the page that follows, and is not in mock mode');
  ok(await shown(page, 'cvs-drop'), 'on arrival the "Add your CV" box shows');
  same([await text(page, 'cvs-drop-main'), await text(page, 'cvs-drop-sub')], ['Add your CV', 'Word or PDF, up to six pages'], 'the box says "Add your CV" and "Word or PDF, up to six pages"');
  ok(!(await shown(page, 'cvs-rest')), 'on arrival the job box, the tick box and the button are hidden');
  ok(await shown(page, 'cvs-next') && (await text(page, 'cvs-next')) === 'After that, I only need the job you want.', 'on arrival: "After that, I only need the job you want."');
  ok(await shown(page, 'cvs-later-open'), 'on arrival "Send it later" is offered');
  ok(await page.evaluate(() => !!document.getElementById('score')), 'the page has the #score anchor every button on the site points at');

  /* 2. A file that is not a Word or PDF file */
  await page.setInputFiles('#cvs-file', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  same([await shown(page, 'cvs-file-error'), await text(page, 'cvs-file-error')], [true, 'Please add your CV as a Word or PDF file.'], 'a text file is refused in the page\'s own words');
  ok(!(await shown(page, 'cvs-rest')), 'a refused file does not open the rest of the form');
  await page.setInputFiles('#cvs-file', { name: 'big.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) });
  same(await text(page, 'cvs-file-error'), 'That file is over 10 MB. Please send a smaller copy.', 'a file over 10 MB is refused in the page\'s own words');

  /* 3. A good file */
  await page.setInputFiles('#cvs-file', PDF);
  ok(await shown(page, 'cvs-rest'), 'a PDF opens the rest of the form');
  same([await text(page, 'cvs-drop-main'), await text(page, 'cvs-drop-sub')], ['my-cv.pdf', 'Choose a different file'], 'the box shows the file\'s name and "Choose a different file"');
  ok(!(await shown(page, 'cvs-next')) && !(await shown(page, 'cvs-later')), 'the "After that" line and "Send it later" go once a file is chosen');
  ok(!(await shown(page, 'cvs-file-error')), 'the file message clears');
  const labels = await page.evaluate(() => [...document.querySelectorAll('#cv-send-form label.cvs-l')].map(l => l.textContent.trim()));
  same(labels, ['The job you want', 'What is it that you actually want solving? (optional)', "Your email, if it's not the one on your CV", 'A second role (optional)', 'Your industry (optional)'], 'the five labels, word for word');
  // Since 29 Dec 2026 "Tell me more" is always open (Aneal: "I dont think this should be a drop down ... Then we get more
  // data"): it was folded away until then, with the question about what they want solving last inside it.
  ok(!(await page.$('#cv-send-form details, #cv-send-form summary')) && (await text(page, 'cvs-more-label')) === 'Tell me more (optional)', '"Tell me more (optional)" is a heading, with nothing to open');
  same(await page.evaluate(() => ['cvs-brief', 'cvs-email', 'cvs-role2', 'cvs-industry'].map(id => { const e = document.getElementById(id); return e.getClientRects().length > 0 && e.checkVisibility() && !e.required; })), [true, true, true, true], 'the four boxes under it show as soon as a CV is added, and none has to be filled in');
  const small = await page.evaluate(() => [...document.querySelectorAll('#cvs-rest > p.cvs-small:not(.cvs-err)')].map(p => p.textContent.trim()));
  same(small, ["Your score, your report and the text of your CV go into your own space on the CareerVive platform. You'll get an email with a link to open it, and one reminder a day later. The link lasts 7 days. If you don't open it, it's all deleted after 30 days. Once you open it, it stays in your account until you delete it. Read the privacy notice."], 'the words under the button about where the CV goes, word for word');
  ok(await page.evaluate(() => { const b = document.getElementById('cvs-submit'), r = b.getBoundingClientRect(); return b.textContent === 'Get my CV scored' && r.height >= 44 && r.width > 100; }), 'the button reads "Get my CV scored" and is big enough to tap');

  /* 4. Mistakes, each in the page's own words, with nothing sent */
  await page.click('#cvs-submit');
  same(await text(page, 'cvs-error'), 'Please type the job you want, or tick the box if you are not sure.', 'no job and no tick: the page asks for one');
  await page.fill('#cvs-role1', 'See https://example.com/job/123');
  await page.click('#cvs-submit');
  same(await text(page, 'cvs-error'), "Please paste the advert's words rather than its link, or type the job title.", 'a link in the job box is refused');
  await page.fill('#cvs-role1', 'Head of Operations');
  await page.fill('#cvs-email', 'not-an-email');
  await page.click('#cvs-submit');
  same(await text(page, 'cvs-error'), 'Please check your email address.', 'an email that is not one is refused');
  same(errors, [], 'the page logs no error');
  await ctx.close();
}

/* 5. A new CV: what is posted, and where the person goes next */
{
  const { ctx, page, posts } = await open('/cv-score', () => ({ status: 200, body: { ok: true, run_id: 'r1' } }));
  await page.setInputFiles('#cvs-file', PDF);
  await page.fill('#cvs-role1', 'Head of Operations');
  await page.fill('#cvs-brief', 'A move up, and I keep stopping at interview.');
  await Promise.all([page.waitForURL(base + '/cv-score-introduction'), page.click('#cvs-submit')]);
  same(posts.length, 1, 'one post for one press');
  same(posts[0] && posts[0].url(), CRM + '/public/send-cv', 'the CV goes to /public/send-cv on the CRM');
  ok(/^multipart\/form-data/.test((posts[0] && posts[0].headers()['content-type']) || ''), 'it is posted as a form with a file');
  same(posts[0] && fieldsOf(posts[0]), ['file', 'target_role_1', 'brief', 'email', 'target_role_2', 'industry', 'website'], 'exactly the seven fields the CRM reads, by name, and no other');
  same(posts[0] && [valueOf(posts[0], 'target_role_1'), valueOf(posts[0], 'website')], ['Head of Operations', ''], 'the job as typed, and the robot trap left empty');
  same(posts[0] && valueOf(posts[0], 'brief'), 'A move up, and I keep stopping at interview.', 'what they want solving is sent as they wrote it, so the CRM shows it on their record');
  const kept = await page.evaluate(() => [sessionStorage.getItem('cvs-score-page'), /^\d{13}$/.test(sessionStorage.getItem('cvs-sent') || '')]);
  same(kept, ['/cv-score', true], 'the page after the form is told a CV has just been sent');
  await ctx.close();
}

/* 6. "I'm not sure what I want next" */
{
  const { ctx, page, posts } = await open('/cv-score', () => ({ status: 200, body: { ok: true, run_id: 'r2' } }));
  await page.setInputFiles('#cvs-file', PDF);
  await page.check('#cvs-notsure');
  await Promise.all([page.waitForURL(base + '/cv-score-introduction'), page.click('#cvs-submit')]);
  same(posts[0] && fieldsOf(posts[0]), ['file', 'target_role_1', 'not_sure', 'brief', 'email', 'target_role_2', 'industry', 'website'], 'ticked, not_sure is sent and no job is asked for');
  same(posts[0] && valueOf(posts[0], 'not_sure'), '1', 'not_sure is sent as 1');
  await ctx.close();
}

/* 7. Someone who already has a score */
{
  const { ctx, page } = await open('/cv-score', () => ({ status: 200, body: { ok: true, run_id: '', already_analysed: true, score_state: 'ready', detail: 'x' } }));
  await page.setInputFiles('#cvs-file', PDF); await page.fill('#cvs-role1', 'Head of Operations'); await page.click('#cvs-submit');
  await page.waitForFunction(() => !document.getElementById('cvs-done').hidden);
  ok(await shown(page, 'cvs-done-again') && !(await shown(page, 'cvs-done-new')) && !(await shown(page, 'cvs-done-later')), 'they are shown the "already have your score" panel and no other');
  same(await page.evaluate(() => [...document.querySelectorAll('#cvs-done-again > *')].map(e => e.textContent.trim())), ['You already have your score.', 'I do one CV Score per person. You can get your scores at app.careervive.io.', 'Go to app.careervive.io'], 'its words, word for word');
  same(await page.evaluate(() => document.getElementById('cvs-app').href), 'https://app.careervive.io/', 'its button goes to app.careervive.io');
  ok(page.url() === base + '/cv-score', 'they stay on the page');
  await ctx.close();
}

/* 8. A CV with no email on it */
{
  const { ctx, page } = await open('/cv-score', () => ({ status: 422, body: { ok: false, need_email: true, detail: "Your CV doesn't show an email address. Please add yours, so I can send you your report." } }));
  await page.setInputFiles('#cvs-file', PDF); await page.fill('#cvs-role1', 'Head of Operations'); await page.click('#cvs-submit');
  await page.waitForFunction(() => !document.getElementById('cvs-error').hidden);
  same([await shown(page, 'cvs-email'), await text(page, 'cvs-error')], [true, "Your CV doesn't show an email address. Please add yours, so I can send you your report."], 'the email box and the CRM\'s own words show');
  same(await page.evaluate(() => [document.activeElement.id, document.getElementById('cvs-submit').disabled, document.getElementById('cvs-submit').textContent]), ['cvs-email', false, 'Get my CV scored'], 'the email box is ready to type in and the button is back');
  await ctx.close();
}

/* 9. The CRM refuses, with and without words of its own */
for (const [body, want] of [[{ detail: 'That file is over 10 MB. Please send a smaller copy.' }, 'That file is over 10 MB. Please send a smaller copy.'], [{}, 'Your CV could not be sent. Please try again in a moment.']]) {
  const { ctx, page } = await open('/cv-score', () => ({ status: 502, body }));
  await page.setInputFiles('#cvs-file', PDF); await page.fill('#cvs-role1', 'Head of Operations'); await page.click('#cvs-submit');
  await page.waitForFunction(() => !document.getElementById('cvs-error').hidden);
  same([await text(page, 'cvs-error'), await page.evaluate(() => document.getElementById('cvs-submit').disabled)], [want, false], 'a refusal shows ' + (body.detail ? "the CRM's words" : 'the page\'s own words') + ' and gives the button back');
  ok(page.url() === base + '/cv-score', 'a refusal keeps them on the page');
  await ctx.close();
}

/* 10. Send it later */
{
  const { ctx, page, posts } = await open('/cv-score', () => ({ status: 200, body: { ok: true } }));
  await page.click('#cvs-later-open');
  same(await page.evaluate(() => [document.getElementById('cvs-later-open').getAttribute('aria-expanded'), !document.getElementById('cv-later-form').hidden, document.activeElement.id]), ['true', true, 'cvl-first'], 'the small form opens with the first box ready');
  same(await page.evaluate(() => [...document.querySelectorAll('#cv-later-form > p:not(.cvs-err), #cv-later-form > label')].map(e => e.textContent.trim())), ["I'll email you the link, so you can send your CV when it suits you.", 'Your first name', 'Your email', "You'll get the link now, and one reminder if I haven't had your CV after a day."], 'its words, word for word');
  await page.click('#cvl-submit');
  same([await text(page, 'cvl-error'), posts.length], ['Please add your email, so I can send you the link.', 0], 'no email: the page asks for it and sends nothing');
  await page.fill('#cvl-first', 'Sam'); await page.fill('#cvl-email', 'sam@example.com'); await page.click('#cvl-submit');
  await page.waitForFunction(() => !document.getElementById('cvs-done').hidden);
  same(posts[0] && posts[0].url(), CRM + '/public/send-later', 'it goes to /public/send-later on the CRM');
  same(posts[0] && fieldsOf(posts[0]), ['first_name', 'email', 'website'], 'exactly the three fields the CRM reads');
  same(await page.evaluate(() => [...document.querySelectorAll('#cvs-done-later > *')].map(e => e.textContent.trim())), ["It's in your inbox.", "I've emailed you the link. Check your junk folder if you can't see it. You can send your CV when it suits you."], 'then "It\'s in your inbox." and its line');
  ok(await shown(page, 'cvs-done-later') && !(await shown(page, 'cvs-done-again')), 'and only that panel');
  await ctx.close();
}
{
  const { ctx, page } = await open('/cv-score', () => ({ status: 502, body: {} }));
  await page.click('#cvs-later-open'); await page.fill('#cvl-email', 'sam@example.com'); await page.click('#cvl-submit');
  await page.waitForFunction(() => !document.getElementById('cvl-error').hidden);
  same([await text(page, 'cvl-error'), await text(page, 'cvl-submit')], ['The link could not be sent. Please try again in a moment.', 'Email me the link'], 'a link that could not be sent says so and gives the button back');
  await ctx.close();
}

/* 11. A phone: the form fits and its parts are big enough to tap */
{
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('cv-cookie-choice', JSON.stringify({ choice: 'reject', at: Date.now() })); } catch (e) {} });
  await ctx.route(u => !u.href.startsWith(base) && !u.href.startsWith('data:'), r => r.abort());
  const page = await ctx.newPage(); await page.goto(base + '/cv-score', { waitUntil: 'load' });
  // Until 22 Dec 2026 this asked for the "Add your CV" box on the first screen. The page now opens on two ways to
  // start, and on a phone the form is the second (Aneal: "the customer chooses their path"), so the first screen has
  // to name the form with a link, and that link has to bring the box on to the screen. Changed by design.
  // Since 23 Dec 2026 the two ways are two cards side by side at the top, and the first card's button is that link.
  const toForm = '#top .door:nth-child(1) a.btn[href="#send"]';
  ok(await page.evaluate(s => { const a = document.querySelector(s); if (!a) return false; const r = a.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, toForm), 'on a 360 by 640 phone the first screen has the link to the form');
  await page.click(toForm);
  ok(await page.waitForFunction(() => { const r = document.getElementById('cvs-drop').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, null, { timeout: 4000 }).then(() => true, () => false), 'on a 360 by 640 phone that link brings the "Add your CV" box on to the screen');
  await page.setInputFiles('#cvs-file', PDF);
  const small = await page.evaluate(() => [...document.querySelectorAll('#cvs-card textarea, #cvs-card input:not(.cvs-hp):not(.cvs-file):not([type=checkbox]), #cvs-card button, #cvs-card label.cvs-check, #cvs-drop')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [e.id || e.className, Math.round(r.width), Math.round(r.height)]; }).filter(x => x[1] < 44 || x[2] < 44));
  same(small, [], 'every box and button in the form is at least 44 by 44');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'the open form does not make the page scroll sideways');
  same(await page.evaluate(() => [...document.querySelectorAll('#cvs-card textarea, #cvs-card input[type=text], #cvs-card input[type=email]')].map(e => parseFloat(getComputedStyle(e).fontSize)).filter(s => s < 16)), [], 'the boxes are set in 16px or more, so an iPhone does not zoom in on them');
  await ctx.close();
}

/* 12. The page after the form: one Lead for someone just sent here, none for anyone else, and the film */
{
  const fake = () => { window.__fb = []; window.fbq = function () { window.__fb.push([].slice.call(arguments)); }; };
  let { ctx, page } = await open('/cv-score-introduction', null, () => { try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('cvs-sent', String(Date.now())); } } catch (e) {} });
  await page.evaluate(fake); await page.waitForTimeout(1300);
  same(await page.evaluate(() => [window.__fb.filter(c => c[0] === 'track' && c[1] === 'Lead').length, sessionStorage.getItem('cvs-sent')]), [1, null], 'someone the form has just sent here is counted as one Lead, and the mark is cleared');
  await page.reload({ waitUntil: 'load' }); await page.evaluate(fake); await page.waitForTimeout(1300);
  same(await page.evaluate(() => window.__fb.length), 0, 'loading the page again counts nothing');
  await ctx.close();
  ({ ctx, page } = await open('/cv-score-introduction'));
  await page.evaluate(fake); await page.waitForTimeout(1300);
  same(await page.evaluate(() => window.__fb.length), 0, 'someone who opens the page directly is not counted');
  same(await page.evaluate(() => document.getElementById('cvs-video').getAttribute('data-video')), '/media/how-your-score-works.mp4', 'the film is the same file');
  await page.click('.cvs-play');
  same(await page.evaluate(() => { const v = document.querySelector('#cvs-video video'); return v && [new URL(v.src).pathname, v.controls, v.playsInline]; }), ['/media/how-your-score-works.mp4', true, true], 'pressing play puts the film in the page with its controls');
  ok(await page.evaluate(() => (document.querySelector('meta[name=robots]') || {}).content === 'noindex'), 'the page still asks search engines not to list it');
  await ctx.close();
}

/* 13. The cookie choice, on a phone and a laptop. Meta is stood in for: nothing reaches it from here. */
for (const [w, h] of [[360, 640], [1280, 900]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const meta = [];
  await ctx.route(u => !u.href.startsWith(base) && !u.href.startsWith('data:'), r => {
    const u = r.request().url();
    if (/^https:\/\/connect\.facebook\.net\//.test(u)) { meta.push(u); return r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }); }
    if (u.startsWith(CRM + '/')) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' });
    fails.push('the page asked another site for something: ' + new URL(u).host); return r.abort();
  });
  const page = await ctx.newPage(); await page.goto(base + '/', { waitUntil: 'load' }); await page.waitForTimeout(400);
  const at = ' (at ' + w + ' wide)';
  const first = await page.evaluate(() => { const b = document.querySelector('.cv-cookie'); if (!b) return null; const r = b.getBoundingClientRect(), k = [...b.querySelectorAll('button')].map(x => { const q = x.getBoundingClientRect(); return [x.textContent, Math.round(q.width), Math.round(q.height), getComputedStyle(x).backgroundColor]; }); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { text: b.querySelector('p').textContent, link: b.querySelector('a').getAttribute('href'), k, inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.top >= 0, onTop: !!top && b.contains(top), fbq: typeof window.fbq }; });
  ok(!!first, 'on a first visit the cookie choice is shown' + at);
  if (first) {
    same([first.text, first.link], ['We use cookies to see how our adverts are doing. You can read more in our Privacy Notice', '/privacy'], 'its words and its link to the Privacy Notice' + at);
    same(first.k.map(x => x[0]), ['Accept', 'Reject'], 'it offers Accept and Reject' + at);
    ok(first.k.length === 2 && first.k[0][1] === first.k[1][1] && first.k[0][2] === first.k[1][2] && first.k[0][3] === first.k[1][3] && first.k[0][2] >= 44, 'the two buttons are the same size and colour, and big enough to tap' + at, JSON.stringify(first.k));
    ok(first.inside && first.onTop, 'it sits inside the screen, on top of everything else' + at);
    same([first.fbq, meta.length], ['undefined', 0], 'before a choice nothing of Meta\'s is loaded' + at);
  }
  await page.click('.cv-cookie button:nth-of-type(2)'); await page.waitForTimeout(300);
  same(await page.evaluate(() => [!!document.querySelector('.cv-cookie'), (JSON.parse(localStorage.getItem('cv-cookie-choice') || '{}')).choice, typeof window.fbq]), [false, 'reject', 'undefined'], 'Reject closes it, is remembered, and loads nothing' + at);
  await page.goto(base + '/about', { waitUntil: 'load' }); await page.waitForTimeout(400);
  same([await page.evaluate(() => !!document.querySelector('.cv-cookie')), meta.length], [false, 0], 'on the next page it is not asked again, and still nothing of Meta\'s is loaded' + at);
  const link = await page.evaluate(() => { const a = document.querySelector('.cv-flegal [data-cookie-choice]'); if (!a) return null; a.scrollIntoView({ block: 'center' }); const r = a.getBoundingClientRect(); return [a.textContent, Math.round(r.height) >= 44]; });
  same(link, ['Cookies', true], 'the foot of the page has a Cookies link, big enough to tap' + at);
  await page.click('.cv-flegal [data-cookie-choice]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => !!document.querySelector('.cv-cookie')), 'the Cookies link opens the choice again' + at);
  await page.click('.cv-cookie button:nth-of-type(1)'); await page.waitForTimeout(500);
  same(await page.evaluate(() => [!!document.querySelector('.cv-cookie'), (JSON.parse(localStorage.getItem('cv-cookie-choice') || '{}')).choice, typeof window.fbq]), [false, 'accept', 'function'], 'Accept closes it, is remembered, and only then is the pixel loaded' + at);
  same(meta.length, 1, 'Accept asks Meta for its script once' + at);
  await ctx.close();
}

await browser.close(); close();
if (fails.length) { console.log('FAILED (' + fails.length + ' of ' + checks + '):'); for (const f of fails) console.log('  ' + f); process.exit(1); }
console.log('RESULT: ALL PASS (' + checks + ' checks on the CV score form, the page after it and the cookie choice)');
