#!/usr/bin/env node
/*
 * The price check:  node tools/prices.mjs
 *
 * Every price on this site comes from assets/offers.js. Two of its items, and the three plans, are sold in the
 * CareerVive app, whose own price list is the truth for them. This fails (exit 1) when:
 *
 *   - the app's price list is on this computer and the two disagree: the two CV prices, the instant the lower price
 *     ends, or a plan's monthly or three-monthly price. The list is looked for beside this repository
 *     (../CareerVive-CRM/src/lib/core/stripe-prices.json), or wherever APP_PRICES points. When it is not here, the
 *     check says so and carries on with the rest;
 *   - the one price of Aneal's own that the app types, in its CV score email, is not this file's (when the app is here);
 *   - the rule for the date is broken: a millisecond before the instant the lower price shows with the one line that
 *     may stand beside it ("until 11 January, then £149"), and from the instant on the regular price shows with no line;
 *   - a page marks a price this file does not hold, so nothing would be written there;
 *   - what a page shows before its scripts run is a price that can go out of date: a plan's price typed differently
 *     from this file, or the lower price of an app item typed into the page;
 *   - the prices a page gives to search engines are not this file's;
 *   - llms.txt, which AI assistants read, names a price this file does not hold, or leaves one out (Ready for the
 *     future of work among them, a sum of two); or still gives the lower CV price once it has ended.
 *
 * It reads files only. It asks nothing of Stripe, the app or the CRM.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { root, sitePages } from './shell.mjs';

const fails = []; let checks = 0;
const ok = (yes, what, got) => { checks++; if (!yes) fails.push(what + (got === undefined ? '' : '  [got: ' + String(got).slice(0, 160) + ']')); };

/* The price file, run on its own with no page behind it. */
const box = {}; vm.runInNewContext(readFileSync(join(root, 'assets/offers.js'), 'utf8'), box);
const O = box.CV_OFFERS;
ok(!!O && typeof O.price === 'function' && typeof O.fill === 'function', 'assets/offers.js gives the page CV_OFFERS');
const end = Date.parse(O.ends);
ok(Number.isFinite(end), 'the instant the lower price ends is a real instant', O.ends);

/* 1. Against the app's own list, when it is here. */
const appList = process.env.APP_PRICES || join(root, '..', 'CareerVive-CRM', 'src', 'lib', 'core', 'stripe-prices.json');
let compared = false;
const app = existsSync(appList) ? JSON.parse(readFileSync(appList, 'utf8')) : null;
if (app && !app.cv) console.log('The app\'s price list on this computer is an older copy with no CV prices in it (' + appList + ').');
if (app && app.cv) {
  compared = true;
  ok(Date.parse(app.cv.christmasEnds) === end, 'the lower price ends at the same instant on the site and in the app', O.ends + ' against ' + app.cv.christmasEnds);
  for (const [slug, tier] of [['your-cv', 'cv'], ['cv-career-pack', 'full']]) {
    ok(O.items[slug].gbp.lower === app.cv.tiers[tier].christmas.gbp, slug + ': the lower price is the app\'s', O.items[slug].gbp.lower + ' against ' + app.cv.tiers[tier].christmas.gbp);
    ok(O.items[slug].gbp.regular === app.cv.tiers[tier].regular.gbp, slug + ': the regular price is the app\'s', O.items[slug].gbp.regular + ' against ' + app.cv.tiers[tier].regular.gbp);
  }
  for (const key of Object.keys(app.plans)) {
    ok(!!O.plans[key], 'the plan "' + key + '" is in the site\'s price file');
    if (!O.plans[key]) continue;
    ok(O.plans[key].month === app.plans[key].monthly.gbp, key + ': the monthly price is the app\'s', O.plans[key].month + ' against ' + app.plans[key].monthly.gbp);
    ok(O.plans[key].quarter === app.plans[key].quarterly.gbp, key + ': the three-monthly price is the app\'s', O.plans[key].quarter + ' against ' + app.plans[key].quarterly.gbp);
  }
  ok(Object.keys(O.plans).every(k => app.plans[k]), 'the site names no plan the app does not sell', Object.keys(O.plans).join(', '));
  // The app's CV score email types one price of Aneal's own: the CV written one to one with him.
  const email = join(dirname(appList), 'score-email-words.ts');
  const own = existsSync(email) ? /SCORE_EMAIL_ONE_TO_ONE_GBP\s*=\s*(\d+)/.exec(readFileSync(email, 'utf8')) : null;
  if (own) ok(Number(own[1]) === O.items['cv-linkedin'].gbp, 'the app\'s CV score email says the same price for a CV written with Aneal', own[1] + ' against ' + O.items['cv-linkedin'].gbp);
}

/* 2. The rule for the date. */
for (const slug of ['your-cv', 'cv-career-pack']) {
  const g = O.items[slug].gbp;
  ok(g.lower < g.regular, slug + ': the lower price is lower');
  ok(O.price(slug, null, end - 1) === g.lower, slug + ': a millisecond before the instant the lower price shows', O.price(slug, null, end - 1));
  ok(O.price(slug, null, end) === g.regular, slug + ': at the instant the regular price shows', O.price(slug, null, end));
  ok(O.price(slug, null, end + 86400000 * 400) === g.regular, slug + ': a year on it is still the regular price');
  ok(O.rise(slug, end - 1) === 'until 11 January, then ' + O.fmt(g.regular), slug + ': the one line beside the lower price', O.rise(slug, end - 1));
  ok(O.rise(slug, end) === '', slug + ': no line once the lower price has ended', O.rise(slug, end));
  ok(/^https:\/\/app\.careervive\.io\/cv(\?tier=full)?$/.test(O.items[slug].url), slug + ': its button goes to the app\'s CV page', O.items[slug].url);
}
ok(O.rise('deep-dive', end - 1) === '' && O.rise('nothing', end - 1) === '', 'no date line for anything but the two app items');
ok(O.fmt(1500) === '£1,500' && O.fmt(99) === '£99' && O.fmt('x') === '', 'pounds are written as a visitor reads them');
ok(O.price('coaching-1-month', '100k-plus') === O.items['coaching-1-month'].gbp['100k-plus'] && O.price('coaching-1-month') === O.items['coaching-1-month'].gbp['up-to-100k'], 'a coaching price follows the level, and the first level when none is given');
ok(O.price('nothing') === null, 'an item the file does not hold has no price');

/* 3. What each page marks, and what it shows before its scripts run. */
let marks = 0;
for (const f of sitePages()) {
  const html = readFileSync(join(root, f), 'utf8');
  for (const m of html.matchAll(/<[a-z0-9]+\b[^>]*\bdata-(price|rise)="([^"]*)"[^>]*>([^<]*)</g)) {
    marks++;
    const [, kind, slug, shown] = m;
    ok(!!O.items[slug], f + ': data-' + kind + ' names an item the price file holds', slug);
    if (!O.items[slug]) continue;
    const g = O.items[slug].gbp, app = typeof g === 'object' && 'lower' in g;
    if (kind === 'rise') { ok(shown.trim() === '' && / hidden[ >]/.test(m[0]), f + ': the date line for ' + slug + ' starts empty and hidden, so it never shows by mistake', shown); continue; }
    const typed = (shown.match(/£[\d,]+/g) || []).map(x => Number(x.replace(/[£,]/g, '')));
    const allowed = app ? [g.regular] : typeof g === 'number' ? [g] : Object.values(g);
    ok(typed.every(n => allowed.includes(n)), f + ': the price shown for ' + slug + ' before scripts run is one that cannot go out of date', shown);
  }
  for (const m of html.matchAll(/<[a-z0-9]+\b[^>]*\bdata-plan="([^"]*)"(?:[^>]*\bdata-period="([^"]*)")?[^>]*>([^<]*)</g)) {
    marks++;
    const [, key, period = 'month', shown] = m;
    ok(!!O.plans[key] && (period === 'month' || period === 'quarter'), f + ': data-plan names a plan and a period the price file holds', key + ' ' + period);
    if (O.plans[key]) ok(shown.trim() === O.fmt(O.plans[key][period]), f + ': the ' + key + ' price shown before scripts run is the file\'s', shown);
  }
  /* The prices a page gives to search engines. */
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data; try { data = JSON.parse(m[1]); } catch (e) { ok(false, f + ': its structured data is not readable'); continue; }
    const offers = []; (function walk(x) { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x['@type'] === 'Offer') offers.push(x); Object.values(x).forEach(walk); } })(data);
    for (const o of offers) {
      const name = String(o.name || ''), plan = Object.values(O.plans).find(p => p.name === name);
      ok(o.priceCurrency === 'GBP', f + ': a price given to search engines is in pounds', name);
      if (plan) ok(Number(o.price) === plan.month, f + ': the ' + name + ' price given to search engines is the file\'s monthly price', o.price);
      else ok(Number(o.price) === 0, f + ': a price given to search engines that is not a plan is the free CV score', name + ' ' + o.price);
    }
  }
}
ok(marks > 0, 'the pages mark their prices for the price file to fill');

/* 4. llms.txt, the page AI assistants read, has no script to fill a price in: every figure typed there is held to the file.
   While the lower CV price is on it says both prices and the day between them. From the moment that price ends it must say
   the regular one alone, so from then this check fails until someone takes the ended price out. */
{
  const text = readFileSync(join(root, 'llms.txt'), 'utf8'), day = O.rise('your-cv', end - 1).replace(/^until (.*), then .*$/, '$1') + ' ' + new Date(end - 1).getUTCFullYear();
  // Ready for the future of work is three months of coaching with the AI training, so its two prices are sums.
  const sums = O.levels.map(l => O.price('coaching-3-months', l) + O.price('ai-training'));
  const faults = (words, at) => {
    const lower = O.lowerOn(at), nums = x => (typeof x === 'number' ? [x] : !lower && 'lower' in x ? [x.regular] : Object.values(x)), out = [];
    const held = new Set([...Object.values(O.items).flatMap(i => nums(i.gbp)), ...Object.values(O.plans).flatMap(p => [p.month, p.quarter]), ...sums]);
    const typed = (words.match(/£\d[\d,]*(?![\d,k])/g) || []).map(x => Number(x.replace(/[£,]/g, '')));
    const strange = typed.filter(n => !held.has(n)), missing = [...held].filter(n => !typed.includes(n));
    if (!typed.length || strange.length) out.push('a price the price file does not hold: ' + strange.join(', '));
    if (missing.length) out.push('a price in the file is not there: ' + missing.join(', '));
    for (const slug of ['your-cv', 'cv-career-pack']) {
      const g = O.items[slug].gbp, line = lower ? O.fmt(g.lower) + ' until ' + day + ', then ' + O.fmt(g.regular) : O.fmt(g.regular);
      if (!words.includes(O.items[slug].name) || !words.includes(line)) out.push(O.items[slug].name + ' does not say ' + line);
    }
    if (!lower && words.includes(' until ' + day)) out.push('it still gives the CV prices that ended with ' + day + ': write the regular price alone');
    return out;
  };
  const now = faults(text, Date.now()), tidied = text.replace(new RegExp('£\\d+ until ' + day + ', then (£\\d+)', 'g'), '$1');
  ok(now.length === 0, 'llms.txt: every price in it is right today, and every price is there', now.join('; '));
  const both = O.lowerOn(Date.now()) ? text : null;      // the pair: read a moment before the end, and at it
  if (both) {
    ok(faults(both, end - 1).length === 0 && faults(both, end).length > 0, 'llms.txt: from the moment the lower price ends, this check asks for the ended price to be taken out', faults(both, end).join('; '));
    ok(faults(tidied, end).length === 0 && faults(tidied, end - 1).length > 0 && tidied !== both, 'llms.txt: with the regular prices alone it is right from that moment, and not before', faults(tidied, end).join('; '));
  }
}

if (fails.length) { console.log('FAILED (' + fails.length + ' of ' + checks + '):'); for (const x of fails) console.log('  ' + x); process.exit(1); }
console.log((compared ? '' : 'The app\'s price list was not compared with this one.\n') + 'RESULT: ALL PASS (' + checks + ' checks on the prices' + (compared ? ', compared with the app\'s own list' : '') + ')');
