#!/usr/bin/env node
/*
 * The Programmes page, used the way a visitor uses it:  node tools/builder.mjs
 *
 * /programmes shows prices and adds them up, so this opens it in a real browser and holds it to the price file
 * (assets/offers.js). It fails (exit 1) when:
 *
 *   - a ready-made programme does not come to the sum of what is in it, at either level, before or after the day
 *     the lower CV price ends;
 *   - the one programme sold in the app does not carry the app's button, or shows the date line when it should not;
 *   - the AI training is not said to be included, with its worth, in every programme with coaching in it, or is charged
 *     for beside coaching; or its own card does not choose it at its own price;
 *   - "build your own": for any amount from nothing to £7,000, at either level, a programme's total is not the sum
 *     of its lines, the first programme is over the amount when a smaller one exists, more than three are shown, or the
 *     one recommended costs as much as month one of coaching (which holds the AI training) and holds less;
 *   - a button offers an amount below the smallest first step, or someone who says they already know where they're
 *     going is given the Career Pack first, before or after the day the lower CV price ends;
 *   - choosing a programme does not show it back with its price, or the WhatsApp message does not carry the
 *     programme, each line with its price, and the level;
 *   - a programme that holds one of the app's CVs beside other things does not say until when that price holds;
 *   - while enquiries are switched off (as they ship), the form to the CRM is shown.
 *
 * It needs Playwright and its Chromium. Nothing leaves this machine.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { root } from './shell.mjs';
import { serve } from './serve.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.log('FAILED: Playwright is not installed here, so the page was not tried.'); process.exit(1); }

const fails = []; let checks = 0;
const ok = (yes, what, got) => { checks++; if (!yes && fails.length < 40) fails.push(what + (got === undefined ? '' : '  [got: ' + String(got).slice(0, 220) + ']')); };
const same = (got, want, what) => ok(JSON.stringify(got) === JSON.stringify(want), what, JSON.stringify(got));

const box = {}; vm.runInNewContext(readFileSync(join(root, 'assets/offers.js'), 'utf8'), box);
const O = box.CV_OFFERS, I = O.items, end = Date.parse(O.ends);
const BEFORE = new Date(end - 86400000).toISOString(), AFTER = O.ends;
const num = t => Number(String(t).replace(/[£,]/g, ''));

const { base, close } = await serve();
const browser = await chromium.launch();
async function open(now, w = 1280, h = 900) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('cv-cookie-choice', JSON.stringify({ choice: 'reject', at: Date.now() })); } catch (e) {} });
  await ctx.route(u => !u.href.startsWith(base) && !u.href.startsWith('data:'), r => { fails.push('the page asked another site for something: ' + new URL(r.request().url()).host); return r.abort(); });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/programmes?cvnow=' + encodeURIComponent(now), { waitUntil: 'load' }); await page.waitForTimeout(300);
  return { ctx, page, errors };
}
/* Every programme card in a list: its words, its total, its lines and its button. */
// One month of coaching holds four weeks of the AI training, with its worth; three months holds twelve, with none said.
const HELD = ['The four week AI training is included, worth ' + O.fmt(I['ai-training'].gbp) + '.', 'The twelve week AI training is included.'];
const holding = c => c.lines.some(l => l[0] === 'Month one of coaching') ? '1,0' : c.lines.some(l => l[0] === 'Three months of coaching') ? '0,1' : '0,0';
const coached = c => c.lines.some(l => /of coaching$/.test(l[0]));
const cards = (page, id) => page.evaluate(([i, HELD]) => [...document.querySelectorAll('#' + i + ' .pkg')].map(c => ({
  tag: (c.querySelector('.tag') || { textContent: '' }).textContent, title: c.querySelector('h3').textContent, total: c.querySelector('.price').textContent,
  lines: [...c.querySelectorAll('.items li')].map(li => [li.querySelector('span').firstChild.textContent, li.querySelector('b').textContent]),
  small: [...c.querySelectorAll('p.small')].map(p => p.textContent), holds: HELD.map(x => c.textContent.split(x).length - 1).join() + (c.textContent.split('AI training is included').length > 2 ? ' twice' : ''), best: c.classList.contains('best'),
  btn: (() => { const b = c.querySelector('.btn'); return [b.tagName, b.textContent, b.getAttribute('href') || '', b.classList.contains('ghost')]; })(),
})), [id, HELD]);
const level = async (page, v) => { await page.evaluate(x => document.querySelector('.chips[data-key="level"] .chip[data-v="' + x + '"]').click(), v); };

/* 1. The ready-made programmes, at both levels, before and after the lower CV price ends. */
for (const [now, when, lower] of [[BEFORE, 'before the lower price ends', true], [AFTER, 'once the lower price has ended', false]]) {
  const { ctx, page, errors } = await open(now);
  for (const [lv, key, name] of [['m', 'up-to-100k', 'up to £100k'], ['d', '100k-plus', '£100k or more']]) {
    await level(page, lv);
    const C = await cards(page, 'sets'), pack = lower ? I['cv-career-pack'].gbp.lower : I['cv-career-pack'].gbp.regular;
    const want = [pack, I['cv-linkedin'].gbp, I['deep-dive'].gbp, I['coaching-1-month'].gbp[key], I['coaching-3-months'].gbp[key]];
    same(C.map(c => num(c.total)), want, 'the five ready-made programmes come to the price file\'s prices (' + name + ', ' + when + ')');
    ok(C.every(c => num(c.total) === c.lines.reduce((a, l) => a + num(l[1]), 0)), 'each comes to the sum of its lines (' + name + ', ' + when + ')');
    same(C.map(c => c.holds), ['0,0', '0,0', '0,0', '1,0', '0,1'], 'one month of coaching says the four week AI training is included and what it is worth, three months says the twelve week one, each once, and no other does (' + name + ', ' + when + ')');
    ok(C.every(c => /^£[\d,]+$/.test(c.total) && c.lines.every(l => /^£[\d,]+$/.test(l[1]))), 'every price is written as pounds (' + name + ', ' + when + ')');
    same(C[0].btn.slice(0, 3), ['A', I['cv-career-pack'].button, I['cv-career-pack'].url], 'the one sold in the app carries the app\'s own button (' + when + ')');
    same(C[0].small.filter(s => /^until /.test(s)), lower ? ['until 11 January, then ' + O.fmt(I['cv-career-pack'].gbp.regular)] : [], 'its date line shows only while the lower price is on (' + when + ')');
    ok(C.slice(1).every(c => c.btn[0] === 'BUTTON' && c.btn[1] === 'Choose this programme'), 'every other one is chosen here and sent to Aneal (' + when + ')');
    same(C.map(c => c.btn[3]), [true, true, true, true, false], 'one filled button among them: the one Aneal recommends (' + when + ')');
  }
  same(errors, [], 'the page logs no error (' + when + ')');
  await ctx.close();
}

/* 2. Build your own: every amount, both levels. */
{
  const { ctx, page } = await open(BEFORE);
  await page.click('#tabOwn');
  same(await page.evaluate(() => [document.getElementById('wayOwn').hidden, document.getElementById('waySets').hidden, document.getElementById('tabOwn').getAttribute('aria-selected')]), [false, true, 'true'], '"Build your own" opens in place of the ready-made programmes');
  const smallest = I['your-cv'].gbp.lower;
  for (const lv of ['m', 'd']) {
    await level(page, lv);
    let bad = [], last = 0;
    for (let amount = 0; amount <= 7000; amount += 50) {
      await page.fill('#budget', String(amount)); await page.dispatchEvent('#budget', 'input');
      const C = await cards(page, 'pkgs');
      if (amount === 0) {   // the page asks once the box is left, never while someone is still typing
        ok(await page.evaluate(() => document.getElementById('berr').hidden), 'while an amount is being typed the page does not complain (' + lv + ')');
        await page.dispatchEvent('#budget', 'blur');
        same(await page.evaluate(() => { const e = document.getElementById('berr'); return [e.hidden, e.textContent]; }), [false, 'Type an amount in pounds, or choose one below.'], 'left with no amount, the page asks for one in plain words (' + lv + ')');
        continue;
      }
      if (C.length < 1 || C.length > 3) bad.push(amount + ': ' + C.length + ' programmes');
      for (const c of C) { if (num(c.total) !== c.lines.reduce((a, l) => a + num(l[1]), 0)) bad.push(amount + ': ' + c.tag + ' is not the sum of its lines'); if (!/^£[\d,]+$/.test(c.total)) bad.push(amount + ': ' + c.total); }
      const first = num(C[0].total);
      if (first > amount && first !== smallest) bad.push(amount + ': the first programme is ' + first);
      if (first < last) bad.push(amount + ': a larger amount gives a smaller programme');
      if (C.length === 3 && !(num(C[1].total) > first)) bad.push(amount + ': the step further is not further');
      const rec = C[C.length - 1], month = I['coaching-1-month'].gbp[lv === 'm' ? 'up-to-100k' : '100k-plus'], added = c => c.lines.some(l => /^AI training/.test(l[0]));
      if (!rec.best || C.filter(c => c.best).length !== 1) bad.push(amount + ': the last programme, and only that one, is the recommended one');
      if (!added(rec) && !coached(rec)) bad.push(amount + ': the recommended programme has no AI training');
      if (!coached(rec) && num(rec.total) >= month) bad.push(amount + ': the recommended programme costs as much as a month of coaching and holds less');
      for (const c of C) { if (coached(c) && added(c)) bad.push(amount + ': the AI training is charged for beside coaching that holds it'); if (c.holds !== holding(c)) bad.push(amount + ': ' + c.tag + ' says ' + c.holds + ' of the AI training it holds, not ' + holding(c)); }
      last = first;
    }
    same(bad.slice(0, 5), [], 'every amount from £50 to £7,000 gives programmes that add up (' + (lv === 'm' ? 'up to £100k' : '£100k or more') + ')');
  }
  await level(page, 'm');
  await page.fill('#budget', '100'); await page.dispatchEvent('#budget', 'input');
  let C = await cards(page, 'pkgs');
  same([num(C[0].total), C[0].btn[1], C[0].btn[2]], [smallest, I['your-cv'].button, I['your-cv'].url], '£100 leads to Your CV on the app, with the app\'s button');
  await page.fill('#budget', '50'); await page.dispatchEvent('#budget', 'input');
  C = await cards(page, 'pkgs');
  ok(C[0].small.some(s => s === 'This is a little over your amount. It’s the smallest step that makes a difference.'), 'an amount under the smallest step says so plainly');
  await page.fill('#budget', '2.5k'); await page.dispatchEvent('#budget', 'input');
  C = await cards(page, 'pkgs');
  same(num(C[0].total), I['coaching-1-month'].gbp['up-to-100k'], '"2.5k" is read as £2,500');

  /* 3. Choosing a programme */
  await page.click('#pkgs [data-go="0"]'); await page.waitForTimeout(200);
  const go = await page.evaluate(() => ({ open: !document.getElementById('go').hidden, list: document.getElementById('pkgs').hidden, t: document.getElementById('goT').textContent, p: document.getElementById('goP').textContent, n: document.querySelectorAll('#goList li').length, wa: document.getElementById('wa').href, form: document.getElementById('goForm').hidden, ghost: document.getElementById('wa').classList.contains('ghost'), or: document.getElementById('goOr').hidden }));
  same([go.open, go.list, go.p, go.n], [true, true, O.fmt(I['coaching-1-month'].gbp['up-to-100k']), 1], 'choosing a programme shows it back with its price and what is in it');
  const msg = decodeURIComponent(go.wa.replace('https://wa.me/447568916666?text=', ''));
  ok(go.wa.startsWith('https://wa.me/447568916666?text='), 'the message goes to Aneal\'s WhatsApp');
  same(msg.split('\n'), ['Hi Aneal, I’d like to go ahead with this programme.', '', go.t + ': £1,500', '- Month one of coaching, with the four week AI training included (£1,500)', '', 'The role I’m going for pays: up to £100k', 'Amount I entered: £2,500'], 'the message carries the programme, each line with its price, the level and the amount');
  same([go.form, go.ghost, go.or], [true, false, true], 'with enquiries switched off, WhatsApp is the one way to send it and no form to the CRM is shown');
  await page.click('#goBack'); await page.waitForTimeout(100);
  same(await page.evaluate(() => [document.getElementById('go').hidden, document.getElementById('pkgs').hidden]), [true, false], '"Back" returns to the programmes');
  await ctx.close();
}

/* The AI training on its own, from its card under the coaching programmes */
{
  const { ctx, page, errors } = await open(BEFORE);
  await page.click('#sets [data-go="ai"]'); await page.waitForTimeout(150);
  const got = await page.evaluate(() => [document.getElementById('goT').textContent, document.getElementById('goP').textContent, decodeURIComponent(document.getElementById('wa').href.split('?text=')[1]).split('\n')]);
  same(got, ['AI training, four weeks', O.fmt(I['ai-training'].gbp), ['Hi Aneal, I’d like to go ahead with this programme.', '', 'AI training, four weeks: £1,000', '- AI training, four weeks (£1,000)']], 'the AI training can be chosen on its own, at its own price');
  same(errors, [], 'and choosing it logs no error');
  await ctx.close();
}

/* 4. The amounts offered as buttons, and what someone who knows where they're going is given: before the lower price ends and after. */
for (const [now, when, lowest] of [[BEFORE, 'before the lower price ends', I['your-cv'].gbp.lower], [AFTER, 'once the lower price has ended', I['your-cv'].gbp.regular]]) {
  const { ctx, page } = await open(now);
  await page.click('#tabOwn');
  const amounts = await page.evaluate(() => [...document.querySelectorAll('#bchips .chip')].map(c => c.textContent));
  same(amounts, [100, 250, 500, 1000, 1500, 2500, 4000, 6500].filter(n => n >= lowest).map(n => O.fmt(n)), 'no button is for less than the smallest first step (' + when + ')');
  ok(!(await page.evaluate(() => document.getElementById('wayOwn').textContent)).includes('from ' + O.fmt(lowest === I['your-cv'].gbp.lower ? I['your-cv'].gbp.regular : I['your-cv'].gbp.lower)), 'the line under the amount names today\'s smallest price (' + when + ')');
  await page.evaluate(() => document.querySelector('.chips[data-key="clarity"] .chip[data-v="know"]').click());
  const pack = [], over = [];
  for (let amount = lowest; amount <= 1000; amount += 25) {
    await page.fill('#budget', String(amount)); await page.dispatchEvent('#budget', 'input');
    const first = (await cards(page, 'pkgs'))[0];
    if (first.lines.some(l => /Career Pack/.test(l[0]))) pack.push(amount);
    if (num(first.total) > amount) over.push(amount);
  }
  same([pack, over], [[], []], 'someone who already knows where they\'re going is never given the Career Pack first, nor anything over their amount (' + when + ')');
  await page.fill('#budget', '500'); await page.dispatchEvent('#budget', 'input');
  same(num((await cards(page, 'pkgs'))[0].total), I['cv-linkedin'].gbp, 'at £500 they are given the CV and LinkedIn written with Aneal (' + when + ')');
  await ctx.close();
}

/* 5. A programme made of more than one thing says until when the app's price in it holds, once, and only while it does. */
for (const [now, when, lower] of [[BEFORE, 'before the lower price ends', true], [AFTER, 'once the lower price has ended', false]]) {
  const { ctx, page } = await open(now);
  await page.click('#tabOwn');
  const said = { 'your-cv': 'until 11 January, then ' + O.fmt(I['your-cv'].gbp.regular), 'cv-career-pack': 'until 11 January, then ' + O.fmt(I['cv-career-pack'].gbp.regular) };
  const seen = { 'your-cv': 0, 'cv-career-pack': 0 }, wrong = []; let mix = 0, choose = null;
  for (let amount = 50; amount <= 7000; amount += 50) {
    await page.fill('#budget', String(amount)); await page.dispatchEvent('#budget', 'input');
    const C = await page.evaluate(() => [...document.querySelectorAll('#pkgs .pkg')].map((c, i) => ({ i, own: Boolean(c.querySelector('[data-go]')), all: c.textContent, lines: [...c.querySelectorAll('.items li')].map(li => [li.querySelector('span').firstChild.textContent, [...li.querySelectorAll('small')].map(s => s.textContent)]) })));
    for (const c of C) {
      const app = c.lines.filter(l => /on the Job Search OS$/.test(l[0])), slug = app.length && /Career Pack/.test(app[0][0]) ? 'cv-career-pack' : 'your-cv';
      const times = (c.all.match(/until \d+ [A-Z][a-z]+, then £\d+/g) || []);
      if (JSON.stringify(times) !== JSON.stringify(lower && app.length ? [said[slug]] : [])) wrong.push(amount + ': ' + c.lines.map(l => l[0]).join(' + ') + ' says ' + JSON.stringify(times));
      if (app.length) { seen[slug]++; if (c.lines.length > 1) { mix++; if (lower && !app[0][1].includes(said[slug])) wrong.push(amount + ': not beside its own line'); if (!choose && c.own && slug === 'cv-career-pack') choose = { amount, i: c.i }; } }
    }
  }
  same(wrong.slice(0, 5), [], 'every programme with the app\'s CV in it says until when that price holds, once, and only while it does (' + when + ')');
  ok(seen['your-cv'] > 0 && seen['cv-career-pack'] > 0 && mix > 3 && choose, 'and both of the app\'s prices, and programmes that mix them with others, were read (' + when + ')', JSON.stringify({ seen, mix, choose }));
  await page.fill('#budget', String(choose.amount)); await page.dispatchEvent('#budget', 'input');
  await page.click('#pkgs [data-go="' + choose.i + '"]'); await page.waitForTimeout(100);
  same(await page.evaluate(() => [...document.querySelectorAll('#goList li')].flatMap(li => [...li.querySelectorAll('small')].map(s => s.textContent)).filter(t => /^until /.test(t))), lower ? [said['cv-career-pack']] : [], 'the programme shown back once it is chosen says it too (' + when + ')');
  await ctx.close();
}

/* 6. On a phone the calculator fits */
{
  const { ctx, page } = await open(BEFORE, 360, 640);
  await page.click('#tabOwn'); await page.fill('#budget', '1500'); await page.dispatchEvent('#budget', 'input');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'on a 360 wide phone the calculator does not scroll sideways');
  same((await cards(page, 'pkgs')).map(c => num(c.total)), [I['coaching-1-month'].gbp['up-to-100k'], I['coaching-3-months'].gbp['up-to-100k']], 'and for £1,500 it shows both coaching programmes, with nothing added to either');
  await ctx.close();
}

await browser.close(); close();
if (fails.length) { console.log('FAILED (' + fails.length + ' of ' + checks + '):'); for (const f of fails) console.log('  ' + f); process.exit(1); }
console.log('RESULT: ALL PASS (' + checks + ' checks on the Programmes page and its calculator)');
