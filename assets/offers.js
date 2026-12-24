/*
 * The one price file for the CareerVive website.
 *
 * Every price a visitor reads on this site comes from this file. No page types a pound amount for these items by
 * hand: a page marks the place a price goes (see fill, at the foot of this file) and this file writes it in.
 *
 * READ THIS BEFORE YOU CHANGE A PRICE.
 *
 * Two of these items are sold in the CareerVive app, not here: "Your CV" (your-cv) and "Your CV and Career Pack"
 * (cv-career-pack). The app's own price list is the truth for them. Their two prices each, and the instant the lower
 * price ends ("ends" below), must always match that list. The list is in the app's repository (CareerVive-CRM), in
 * the file src/lib/core/stripe-prices.json, under "cv": "christmasEnds" is the instant, tier "cv" is Your CV and tier
 * "full" is Your CV and Career Pack, and for each tier "christmas" is the lower price and "regular" the price after
 * it. The three plans further down come from the same file, under "plans". Change the app's list first, then this
 * file straight after. `node tools/prices.mjs` (part of `npm test`) compares the two whenever the app's repository is
 * on the same computer.
 *
 * The rule for the date is the app's rule (cv-price-list.mjs in the same folder of the app): before the instant in
 * "ends" the lower price is shown, and from that instant on the regular price. While the lower price is on, the one
 * thing that may be said beside it is the day it ends, worked out from "ends" in London time: "until 11 January, then
 * £149". Never a "was" price, never a countdown. After the instant the line is gone by itself, with no new release.
 *
 * The other items are sold by Aneal directly. Each has one price, or one price for each of the two levels (the role
 * you are going for pays up to £100k, or £100k or more).
 *
 * A plain script with no dependencies. It touches nothing on the page until fill is called.
 */
(function (root) {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
    'November', 'December'];
  var HOUR = 3600000;
  /* One instant written in full, with Z or an offset: the shape the app asks of its own end instant. */
  var INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

  function instantMs(text) {
    var raw = String(text == null ? '' : text).replace(/^\s+|\s+$/g, '');
    return INSTANT.test(raw) ? Date.parse(raw) : NaN;
  }

  /* A moment as milliseconds: a Date, a number of milliseconds or an instant in words. Anything else is not a time. */
  function ms(at) {
    if (at instanceof Date) return at.getTime();
    if (typeof at === 'number') return at;
    if (typeof at === 'string') return instantMs(at);
    return NaN;
  }

  /* 01:00 UTC on the last Sunday of a month: when the clocks change in the United Kingdom. */
  function clocksChange(year, month) {
    var last = new Date(Date.UTC(year, month + 1, 0));
    return Date.UTC(year, month, last.getUTCDate() - last.getUTCDay()) + HOUR;
  }

  /* The day in London at a moment, in words: "11 January". London is on UTC in winter and an hour ahead in summer. */
  function londonDay(at) {
    var year = new Date(at).getUTCFullYear();
    var summer = at >= clocksChange(year, 2) && at < clocksChange(year, 9);
    var london = new Date(at + (summer ? HOUR : 0));
    return london.getUTCDate() + ' ' + MONTHS[london.getUTCMonth()];
  }

  function own(object, key) {
    return !!object && Object.prototype.hasOwnProperty.call(object, key);
  }

  var OFFERS = {
    /* The instant the lower price of the two app items ends: midnight in London at the end of Monday 11 January 2027. */
    ends: '2027-01-12T00:00:00Z',

    /* The two levels, in the order the page offers them. The first is the one a price is worked out for when none is given. */
    levels: ['up-to-100k', '100k-plus'],

    items: {
      /* Sold in the app. These two must match the app's price list (see the top of this file). */
      'your-cv': {
        name: 'Your CV',
        gbp: { lower: 99, regular: 149 },
        url: 'https://app.careervive.io/cv',
        button: 'Get my CV done'
      },
      'cv-career-pack': {
        name: 'Your CV and Career Pack',
        gbp: { lower: 199, regular: 249 },
        url: 'https://app.careervive.io/cv?tier=full',
        button: 'Get my CV and Career Pack'
      },

      /* Sold by Aneal directly. */
      'single-session': { name: 'A single session', gbp: 195 },
      'cv-linkedin': { name: 'Your CV and LinkedIn, written with Aneal', gbp: 399 },
      'deep-dive': { name: 'The Deep Dive', gbp: 595 },
      'coaching-1-month': { name: 'One month of coaching', gbp: { 'up-to-100k': 1500, '100k-plus': 2500 } },
      'coaching-3-months': { name: 'Three months of coaching', gbp: { 'up-to-100k': 3000, '100k-plus': 5500 } },
      'ai-training': { name: 'The AI training, four weeks', gbp: 1000 }
    },

    /* The app's three plans, from the same price list as the two app items. */
    plans: {
      member: { name: 'Membership', month: 49, quarter: 119 },
      premium: { name: 'Premium', month: 69, quarter: 149 },
      plus: { name: 'Premium+', month: 99, quarter: 249 }
    },

    /*
     * The moment every price is decided at: the visitor's own clock. For testing only, a page opened on localhost or
     * 127.0.0.1 with ?cvnow=2027-01-12T00:00:00Z in its address uses that instant instead. On the real site the
     * address is never read.
     */
    now: function () {
      try {
        var place = root.location;
        if (place && (place.hostname === 'localhost' || place.hostname === '127.0.0.1')) {
          var found = /[?&]cvnow=([^&#]*)/.exec(String(place.search || ''));
          var asked = found ? instantMs(decodeURIComponent(found[1])) : NaN;
          if (isFinite(asked)) return asked;
        }
      } catch (e) { /* An address that cannot be read is no test clock. */ }
      return Date.now();
    },

    /* Whether the lower price of the two app items is on at a moment (now when none is given). */
    lowerOn: function (now) {
      var at = now === undefined || now === null ? OFFERS.now() : ms(now);
      var end = instantMs(OFFERS.ends);
      return isFinite(end) && isFinite(at) && at < end;
    },

    /*
     * The pounds for an item, as a number, or null when there is no such item.
     * An app item gives its lower price before "ends" and its regular price from then on.
     * A coaching item gives the price for the level asked for, and for the first level when none is given.
     */
    price: function (slug, level, now) {
      if (!own(OFFERS.items, slug)) return null;
      var gbp = OFFERS.items[slug].gbp;
      if (typeof gbp === 'number') return gbp;
      if (own(gbp, 'lower') && own(gbp, 'regular')) return OFFERS.lowerOn(now) ? gbp.lower : gbp.regular;
      if (own(gbp, level)) return gbp[level];
      return own(gbp, OFFERS.levels[0]) ? gbp[OFFERS.levels[0]] : null;
    },

    /* Pounds as a visitor reads them: 1500 is "£1,500". Whole pounds. Anything that is not a number is "". */
    fmt: function (n) {
      if (typeof n !== 'number' || !isFinite(n)) return '';
      var whole = String(Math.round(Math.abs(n)));
      var out = '';
      while (whole.length > 3) {
        out = ',' + whole.slice(-3) + out;
        whole = whole.slice(0, -3);
      }
      return (n < 0 && Math.round(Math.abs(n)) > 0 ? '-' : '') + '\u00A3' + whole + out;
    },

    /*
     * The line that may stand beside the lower price of an app item: "until 11 January, then £149".
     * It is "" for every other item, and for the app items once the lower price has ended.
     */
    rise: function (slug, now) {
      if (!own(OFFERS.items, slug)) return '';
      var gbp = OFFERS.items[slug].gbp;
      if (typeof gbp !== 'object' || !own(gbp, 'lower') || !own(gbp, 'regular')) return '';
      if (!OFFERS.lowerOn(now)) return '';
      return 'until ' + londonDay(instantMs(OFFERS.ends) - 1) + ', then ' + OFFERS.fmt(gbp.regular);
    },

    /*
     * Writes today's prices into the page. Under root (the whole page when none is given) it fills every element
     * that carries one of these:
     *
     *   data-price="SLUG"                    the item's price. data-level="up-to-100k" or "100k-plus" picks the level.
     *   data-rise="SLUG"                     the date line. When there is nothing to say the element is hidden.
     *   data-plan="member|premium|plus"      a plan's price. data-period="month" or "quarter" (month when left out).
     *
     * An element that names something this file does not hold is left exactly as it was.
     * Every element is filled for the same moment. Returns how many elements it filled.
     */
    fill: function (within, now) {
      var top = within || root.document;
      if (!top || typeof top.querySelectorAll !== 'function') return 0;
      var at = now === undefined || now === null ? OFFERS.now() : ms(now);
      var filled = 0;

      function each(attribute, write) {
        var list = Array.prototype.slice.call(top.querySelectorAll('[' + attribute + ']'));
        if (typeof top.hasAttribute === 'function' && top.hasAttribute(attribute)) list.unshift(top);
        for (var i = 0; i < list.length; i += 1) {
          if (write(list[i], list[i].getAttribute(attribute))) filled += 1;
        }
      }

      each('data-price', function (el, slug) {
        var pounds = OFFERS.price(slug, el.getAttribute('data-level'), at);
        if (pounds === null) return false;
        el.textContent = OFFERS.fmt(pounds);
        return true;
      });

      each('data-rise', function (el, slug) {
        if (!own(OFFERS.items, slug)) return false;
        var line = OFFERS.rise(slug, at);
        el.textContent = line;
        if (line) el.removeAttribute('hidden');
        else el.setAttribute('hidden', '');
        return true;
      });

      each('data-plan', function (el, key) {
        var period = el.getAttribute('data-period') || 'month';
        if (!own(OFFERS.plans, key) || (period !== 'month' && period !== 'quarter')) return false;
        el.textContent = OFFERS.fmt(OFFERS.plans[key][period]);
        return true;
      });

      return filled;
    }
  };

  root.CV_OFFERS = OFFERS;
})(typeof window !== 'undefined' ? window : this);
