/*
 * Programmes: choose a ready-made programme, or build your own around the amount you are comfortable investing.
 *
 * Every price comes from assets/offers.js. The two items sold in the app ("Your CV" and "Your CV and Career Pack")
 * follow the app's price list, including the day the lower price ends, so the steps of the calculator are put in
 * order of their totals each time the page runs. A programme that is only an app item is bought in the app, with
 * the app's own button. Any other programme is sent to Aneal: on WhatsApp, or (when enquiries are switched on) with
 * a first name and an email that go to the CRM.
 *
 * A card says its name, then what you get, then its price, each once. tools/builder.mjs reads the cards in a browser:
 * every card keeps a ".price" (its total), an ".items" list whose lines carry their prices, and one ".btn".
 */
document.addEventListener('DOMContentLoaded', () => {
  const CV = window.CV, O = window.CV_OFFERS; if (!CV || !O) return;
  const { $, $$, clamp } = CV, RM = !CV.FX, gbp = n => O.fmt(n);

  /* ---------- What can go in a programme ---------- */
  const LEVELS = { m: 'up-to-100k', d: '100k-plus' };
  // "holds" names something that comes inside a thing at no extra price: every coaching programme holds the AI training,
  // four weeks of it with one month of coaching and twelve with three (Aneal, 30 December 2026). "held" is the line that says so.
  const ITEMS = {
    cv:      { slug: 'your-cv', app: true, n: 'Your CV, written on the Job Search OS' },
    cvdir:   { slug: 'cv-career-pack', app: true, n: 'Your CV and Career Pack, on the Job Search OS', s: 'Your CV, and your career options for the future job market.' },
    session: { slug: 'single-session', n: 'One hour with me, on what matters most to you', m: 'One hour with Aneal, on what matters most to you' },
    cvli:    { slug: 'cv-linkedin', n: 'Your CV and LinkedIn, written with me', m: 'Your CV and LinkedIn, written with Aneal' },
    deep:    { slug: 'deep-dive', n: 'The Deep Dive with me', m: 'The Deep Dive with Aneal', s: 'Your direction and your stories, drawn out in conversation.' },
    m1:      { slug: 'coaching-1-month', holds: 'ai', held: () => `The four week AI training is included, worth ${gbp(price('ai'))}.`, n: 'Month one of coaching', m: 'Month one of coaching, with the four week AI training included', s: 'Four weekly one-hour sessions with me: your direction, stories, CV, LinkedIn and search strategy.' },
    c3:      { slug: 'coaching-3-months', holds: 'ai', held: () => 'The twelve week AI training is included.', n: 'Three months of coaching', m: 'Three months of coaching, with the twelve week AI training included', s: 'Month one: four weekly one-hour sessions with me on your direction, stories, CV, LinkedIn and search strategy. Months two and three: your search, cover letters, application questions and interview preparation.' },
    ai:      { slug: 'ai-training', n: 'AI training, four weeks', s: 'With online learning, tied to your own career and the level you’re going for.' }
  };
  const RUNGS = [
    { id: 'cv', items: ['cv'], covers: ['cv'] },
    { id: 'cvdir', items: ['cvdir'], covers: ['cv', 'direction'] },
    { id: 'cvdir-session', items: ['cvdir', 'session'], covers: ['cv', 'direction'] },
    { id: 'cvli', items: ['cvli'], covers: ['cv', 'linkedin'] },
    { id: 'deep', items: ['deep'], covers: ['direction', 'stories'] },
    { id: 'deep-cvli', items: ['deep', 'cvli'], covers: ['cv', 'linkedin', 'direction', 'stories'] },
    { id: 'm1', items: ['m1'], covers: ['cv', 'linkedin', 'direction', 'stories'] },
    { id: 'c3', items: ['c3'], covers: ['cv', 'linkedin', 'direction', 'stories', 'search', 'apps', 'interviews'] }
  ];
  const NEED = { direction: 'working out your direction', linkedin: 'your LinkedIn profile', stories: 'your stories, drawn out with me', search: 'finding the right roles', apps: 'cover letters and application questions', interviews: 'interview preparation' };
  // The ready-made programmes: the same prices as the calculator, put together in advance. Their cards are written in
  // the page itself (programmes.html, inside #sets), in this order, so the page does not jump as it loads; this list
  // says what is in each, and this file fills in the prices. "note" is the line under "Your programme" once one is chosen.
  const SETS = [
    { slug: 'set-first-step', items: ['cvdir'], note: 'You do this yourself on the Job Search OS, in your own time.' },
    { slug: 'set-written-with-aneal', mt: 'Your CV and LinkedIn, written with Aneal', items: ['cvli'], note: 'I write both with you.' },
    { slug: 'set-deep-dive', items: ['deep'], note: 'One to one with me.' },
    { slug: 'set-one-month', items: ['m1'], note: 'Four weeks, one to one with me.' },
    { slug: 'set-three-months', items: ['c3'], best: true, note: 'Three months, one to one with me.' }
  ];
  // A single session, chosen from its own card. The card is a proposal, in the page between its two marks; without it this is never used.
  // Its line already says it is one to one, so nothing is said under it.
  const SESSION = { slug: 'own', title: O.items['single-session'].name, items: ['session'], left: [], note: '' };
  // The AI training on its own, from its card under the coaching programmes.
  const TRAINING = { slug: 'own', title: 'AI training, four weeks', items: ['ai'], left: [], note: '' };
  const SINGLES = { session: SESSION, ai: TRAINING };
  const S = { level: 'm', budget: 500, clarity: 'options', pos: [], find: [] };
  const price = k => O.price(ITEMS[k].slug, LEVELS[S.level]);
  const total = items => items.reduce((a, k) => a + price(k), 0);
  const appItem = p => (p.items.length === 1 && ITEMS[p.items[0]].app) ? ITEMS[p.items[0]].slug : '';

  function build() {
    const needs = [...(S.clarity === 'options' ? ['direction'] : []), ...S.pos, ...S.find];
    const R = RUNGS.map(r => ({ ...r, t: total(r.items) })).sort((a, b) => a.t - b.t);     // in order of what each comes to today
    let b = 0; R.forEach((r, i) => { if (r.t <= S.budget) b = i; });
    // Someone who already knows where they're going is given the largest step within their amount with no Career Pack in it.
    if (S.clarity === 'know') while (b > 0 && R[b].items.includes('cvdir')) b -= 1;
    let m = R.length - 1;
    for (let i = b + 1; i < R.length; i++) { if (R[i].t >= R[b].t * 1.4) { m = i; break; } }
    const top = b === R.length - 1;
    const mk = (tag, title, r, extra, best) => { const items = [...R[r].items, ...extra]; return { slug: 'own', tag, title, items, t: total(items), best, left: needs.filter(n => !R[r].covers.includes(n)) }; };
    const out = [mk('Your amount', 'What you get today', b, [], false)];
    // What Aneal recommends always comes with the AI training. Every coaching programme holds it, so a step further that is
    // coaching is the recommendation itself, and nothing is added to it. A smaller step has the training added at its own
    // price, unless month one of coaching, which holds it, comes to the same or less: then that is what he recommends.
    const holds = r => R[r].items.some(k => ITEMS[k].holds === 'ai'), name = r => R[r].id === 'c3' ? 'More support for your search' : 'What you get with coaching';
    if (top) return [mk('What I’d recommend', name(b), b, [], true)];
    if (holds(m)) { out.push(mk('What I’d recommend', name(m), m, [], true)); return out; }
    out.push(mk('A step further', 'What you get with more', m, [], false));
    const month = R.findIndex(r => r.id === 'm1');
    out.push(R[month].t <= R[m].t + price('ai') ? mk('What I’d recommend', name(month), month, [], true) : mk('What I’d recommend', 'What you get with the AI training', m, ['ai'], true));
    return out;
  }
  // A thing in a list, with what it holds. Beside others, what is sold in the app says until when its price holds; on its own, the card says it.
  const named = (p, k) => { const rise = p.items.length > 1 && ITEMS[k].app ? O.rise(ITEMS[k].slug) : '';
    const held = ITEMS[k].held ? `<small class="held">${ITEMS[k].held()}</small>` : '';
    return `<span>${ITEMS[k].n}${ITEMS[k].s ? `<small>${ITEMS[k].s}</small>` : ''}${held}${rise ? `<small>${rise}</small>` : ''}</span>`; };
  // What is in a chosen programme, line by line. With one thing in it the price above is that thing's price, so the line does not say it again.
  const itemRows = p => p.items.map(k => `<li>${named(p, k)}${p.items.length > 1 ? `<b>${gbp(price(k))}</b>` : ''}</li>`).join('');
  const leftNote = p => p.left.length ? `Not in this one yet: ${p.left.map(n => NEED[n]).join(', ')}. You can add any of it later.` : 'This covers everything you chose.';

  let PK = [], FX = [], shown = [0, 0, 0], way = 'sets';
  const box = () => $(way === 'sets' ? '#sets' : '#pkgs');
  // The fixed bar's price: the lowest and the highest a visitor can read among the programmes, whichever way is open.
  function bar() {
    const seen = [...$$('#sets [data-price]').map(el => O.price(el.dataset.price, LEVELS[S.level])), ...FX.map(p => p.t)].filter(n => n > 0); if (!seen.length) return;
    const low = gbp(Math.min(...seen)); $('#barP').textContent = low + ' to ' + gbp(Math.max(...seen)); $('#barS').textContent = 'From ' + low;
  }
  function tween(el, from, to) { if (RM || from === to) { el.textContent = gbp(to); return; } const t0 = performance.now();
    (function f(t) { const k = clamp((t - t0) / 280), e = 1 - Math.pow(1 - k, 3); el.textContent = gbp(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); })(t0); }
  // A card of "Build my own". With one thing in it, that thing's price is the card's price, said once.
  const card = (p, i) => {
    const app = appItem(p), rise = app ? O.rise(app) : '', kind = p.best ? '' : ' ghost', one = p.items.length === 1;
    return `
    <article class="card pkg${p.best ? ' best' : ''}">
      ${p.tag ? `<p class="tag">${p.tag}</p>` : ''}<h3>${p.title}</h3>
      <ul class="items${one ? ' one' : ''}">${p.items.map(k => `<li>${named(p, k)}<b${one ? ' class="price"' : ''}>${gbp(price(k))}</b></li>`).join('')}</ul>
      ${one ? '' : `<p class="price">${gbp(p.t)}</p>`}
      ${rise ? `<p class="small">${rise}</p>` : ''}
      ${i === 0 && p.t > S.budget ? `<p class="small">This is a little over your amount. It’s the smallest step that makes a difference.</p>` : ''}
      <p class="small">${leftNote(p)}</p>
      ${app ? `<a class="btn${kind}" href="${O.items[app].url}">${O.items[app].button}</a>` : `<button class="btn${kind}" type="button" data-go="${i}">Choose this programme</button>`}
    </article>`;
  };
  // The ready-made cards are in the page. Each price there is marked for the price file; the level chosen goes on the
  // marks that depend on it, the price file writes them all, and a card with more than one thing in it gets its total.
  const setCards = $$('#sets .pkg');
  function fillSets() {
    FX = SETS.map((x, i) => ({ ...x, title: setCards[i] ? $('h3', setCards[i]).textContent : '', t: total(x.items), left: [] }));
    $$('#sets [data-price][data-level]').forEach(el => el.setAttribute('data-level', LEVELS[S.level]));
    O.fill($('#sets'));
    setCards.forEach((c, i) => {
      const sum = $('.price:not([data-price])', c); if (sum && FX[i]) sum.textContent = gbp(FX[i].t);
      const app = FX[i] ? appItem(FX[i]) : '', a = $('a.btn', c); if (app && a) { a.href = O.items[app].url; a.textContent = O.items[app].button; }
    });
  }
  function render() {
    PK = build();
    $('#pkgs').innerHTML = PK.map(card).join(''); $('#pkgs').classList.toggle('two', PK.length < 3);
    $$('#pkgs .pkg .price').forEach((el, i) => { tween(el, shown[i] || PK[i].t, PK[i].t); });
    shown = PK.map(p => p.t);
    fillSets();
    bar(); $('#go').hidden = true; $('#pkgs').hidden = false; $('#sets').hidden = false;
  }
  // The two ways: the ready-made programmes, or your own around your amount
  function showWay(w, focus) { way = w; const own = w === 'own', a = $('#tabSets'), b = $('#tabOwn');
    a.setAttribute('aria-selected', !own); b.setAttribute('aria-selected', own); a.tabIndex = own ? -1 : 0; b.tabIndex = own ? 0 : -1;
    $('#waySets').hidden = own; $('#wayOwn').hidden = !own; $('#go').hidden = true; $('#pkgs').hidden = false; $('#sets').hidden = false; bar();
    if (focus) (own ? b : a).focus({ preventScroll: true }); }
  $('.ways').addEventListener('click', e => { const t = e.target.closest('.way'); if (t) showWay(t.id === 'tabOwn' ? 'own' : 'sets'); });
  $('.ways').addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); showWay(way === 'sets' ? 'own' : 'sets', true); } });
  $$('.chips[data-key]').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return; const k = g.dataset.key;
    if (g.classList.contains('multi')) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); S[k] = $$('[aria-pressed="true"]', g).map(x => x.dataset.v); }
    else { S[k] = b.dataset.v; $$(`.chips[data-key="${k}"] .chip`).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === S[k])); }
    render();
  }));
  const bud = $('#budget'), bch = $('#bchips');
  // No button for an amount below the price of your CV, the smallest first step: £100 goes by itself when that price is £149.
  [100, 250, 500, 1000, 1500, 2500, 4000, 6500].filter(v => v >= price('cv')).forEach(v => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.textContent = gbp(v); c.dataset.v = v; bch.appendChild(c); });
  const tidy = () => { bud.value = S.budget ? S.budget.toLocaleString('en-GB') : ''; $('#berr').hidden = S.budget > 0; };
  function setBudget(v) { const t = String(v).replace(/,/g, ''), k = /\d\s*k\b/i.test(t) ? 1000 : 1; S.budget = Math.min(99999, Math.max(0, Math.round((parseFloat(t.replace(/[^0-9.]/g, '')) || 0) * k))); $$('.chip', bch).forEach(c => c.setAttribute('aria-pressed', +c.dataset.v === S.budget)); if (S.budget > 0) $('#berr').hidden = true; render(); }
  bud.addEventListener('input', () => setBudget(bud.value)); bud.addEventListener('blur', tidy);
  bch.addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; setBudget(c.dataset.v); tidy(); });

  /* ---------- The ending: the chosen programme, what happens next, and one way to send it ---------- */
  const steps = $$('#steps li'), form = $('#goForm'), wa = $('#wa'), copy = $('#copy');
  const stepAt = n => steps.forEach((s, k) => { s.classList.toggle('done', k < n); s.classList.toggle('cur', k === n); });
  let chosen = null;
  [$('#pkgs'), $('#sets')].forEach(c => c.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return; const fixed = c.id === 'sets';
    const one = SINGLES[b.dataset.go], p = one ? { ...one, t: total(one.items) } : (fixed ? FX : PK)[+b.dataset.go];
    // The salary question stands beside the coaching programmes, so its answer goes in the message only with one of those, or with Build my own.
    const asked = !fixed || p.items.some(k => k === 'm1' || k === 'c3');
    const msg = `Hi Aneal, I’d like to go ahead with this programme.\n\n${p.mt || p.title}: ${gbp(p.t)}\n${p.items.map(k => '- ' + (ITEMS[k].m || ITEMS[k].n) + ' (' + gbp(price(k)) + ')').join('\n')}${asked ? `\n\nThe role I’m going for pays: ${S.level === 'm' ? 'up to £100k' : '£100k or more'}` : ''}${fixed ? '' : '\nAmount I entered: ' + gbp(S.budget)}`;
    chosen = { choice: p.slug, level: LEVELS[S.level], amount: p.t, budget: fixed ? '' : S.budget, options: p.items.map(k => ITEMS[k].slug).join(',') };
    $('#goT').textContent = p.title; $('#goP').textContent = gbp(p.t); $('#goList').innerHTML = itemRows(p); const said = p.note === undefined ? leftNote(p) : p.note; $('#goLeft').textContent = said; $('#goLeft').hidden = !said; $('#goMsg').textContent = msg;
    wa.href = 'https://wa.me/447568916666?text=' + encodeURIComponent(msg);
    stepAt(1); $('#goDone').hidden = true; $('#goSent').hidden = true; $('#goFail').hidden = true; copy.textContent = 'Copy the message'; $('#goMsg').classList.add('sr');
    // With enquiries on, the form is the main way and WhatsApp the second. With them off, WhatsApp is the main way.
    form.hidden = !CV.enquiriesOn; wa.classList.toggle('ghost', CV.enquiriesOn); $('#goOr').hidden = !CV.enquiriesOn;
    c.hidden = true; const g = $('#go'); g.hidden = false; g.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); $('#goT').focus({ preventScroll: true });
    CV.count('choose-programme');
  }));
  const sent = () => { stepAt(2); $('#goDone').hidden = false; };
  wa.addEventListener('click', sent);
  copy.addEventListener('click', e => { const t = $('#goMsg').textContent;
    const old = () => new Promise((ok, no) => { const a = document.createElement('textarea'); a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(a); a.select(); let y = false; try { y = document.execCommand('copy'); } catch (x) {} a.remove(); y ? ok() : no(); });
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).catch(old) : old())
      .then(() => { e.target.textContent = 'Copied'; sent(); })
      .catch(() => { e.target.textContent = 'Copy the message below'; $('#goMsg').classList.remove('sr'); sent(); }); });
  $('#goBack').addEventListener('click', () => { $('#go').hidden = true; box().hidden = false; box().scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: way === 'sets' ? 'start' : 'center' }); });

  // "Send it to Aneal": a first name and an email, with the programme, the level and the total, to the CRM.
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, fn = form.elements.first_name, em = form.elements.email, send = $('button[type="submit"]', form);
  const say = (field, text) => { const id = field.id + '-err'; let p = document.getElementById(id);
    if (!text) { if (p) p.remove(); field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); return true; }
    if (!p) { p = document.createElement('p'); p.id = id; p.className = 'err'; field.after(p); } p.textContent = text; field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', id); return false; };
  const okName = () => say(fn, fn.value.trim() ? '' : 'Please add your first name.');
  const okEmail = () => { const v = em.value.trim(); return say(em, !v ? 'Please add your email address, so I can reply.' : (!EMAIL.test(v) ? 'That email address doesn’t look right. Please check it.' : '')); };
  fn.addEventListener('blur', () => { if (fn.value.trim()) okName(); }); em.addEventListener('blur', () => { if (em.value.trim()) okEmail(); });
  form.addEventListener('submit', e => {
    e.preventDefault(); if (!chosen) return;
    const a = okName(), b = okEmail(); if (!a || !b) { (a ? em : fn).focus(); return; }
    send.disabled = true; send.textContent = 'Sending'; CV.count('press-enquire');
    CV.enquire({ ...chosen, first_name: fn.value.trim(), email: em.value.trim(), website: form.elements.website.value }).then(code => {
      send.disabled = false; send.textContent = 'Send it to Aneal';
      if (code === 'check_email') { say(em, 'That email address doesn’t look right. Please check it.'); em.focus(); return; }
      if (code === 'saved') { form.hidden = true; $('#goOr').hidden = true; stepAt(2); const d = $('#goSent'); d.hidden = false; d.focus({ preventScroll: true }); return; }
      const f = $('#goFail'); f.hidden = false; wa.classList.remove('ghost'); wa.focus({ preventScroll: true });
    });
  });

  if (/director|executive/.test(location.hash)) { S.level = 'd'; $$('[data-key="level"] .chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 'd')); }
  setBudget(500);
  if (/own/.test(location.hash)) showWay('own');
  // Every button that leads to the programmes opens the way it names.
  $$('a[href="#build"],[data-way]').forEach(a => a.addEventListener('click', e => { e.preventDefault();
    if (a.dataset.way) showWay(a.dataset.way, a.tagName === 'BUTTON');
    $('#build').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }));
});
