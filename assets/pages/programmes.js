/*
 * Programmes: choose a ready-made programme, or build your own around the amount you are comfortable investing.
 *
 * Every price comes from assets/offers.js. The two items sold in the app ("Your CV" and "Your CV and Career Pack")
 * follow the app's price list, including the day the lower price ends, so the steps of the calculator are put in
 * order of their totals each time the page runs. A programme that is only an app item is bought in the app, with
 * the app's own button. Any other programme is sent to Aneal: on WhatsApp, or (when enquiries are switched on) with
 * a first name and an email that go to the CRM.
 */
document.addEventListener('DOMContentLoaded', () => {
  const CV = window.CV, O = window.CV_OFFERS; if (!CV || !O) return;
  const { $, $$, clamp } = CV, RM = !CV.FX, gbp = n => O.fmt(n);

  /* ---------- What can go in a programme ---------- */
  const LEVELS = { m: 'up-to-100k', d: '100k-plus' };
  const ITEMS = {
    cv:      { slug: 'your-cv', app: true, n: 'Your CV, written on the CareerVive app' },
    cvdir:   { slug: 'cv-career-pack', app: true, n: 'Your CV and Career Pack, on the CareerVive app', s: 'Your CV and your career options for the future market.' },
    session: { slug: 'single-session', n: 'One hour with Aneal, on what matters most to you' },
    cvli:    { slug: 'cv-linkedin', n: 'Your CV and LinkedIn, written with Aneal' },
    deep:    { slug: 'deep-dive', n: 'The Deep Dive with Aneal', s: 'Your direction and your stories, drawn out in conversation.' },
    m1:      { slug: 'coaching-1-month', n: 'Month one of coaching', s: 'Four weekly one-hour sessions with Aneal: your direction, stories, CV, LinkedIn and search strategy.' },
    c3:      { slug: 'coaching-3-months', n: 'Three months of coaching', s: 'Month one: four weekly one-hour sessions with Aneal on your direction, stories, CV, LinkedIn and search strategy. Months two and three: your search, cover letters, application questions and interview preparation.' },
    ai:      { slug: 'ai-training', n: 'AI training, four weeks', s: 'With online learning, tied to your own career and the level you are going for.' }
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
  const NEED = { direction: 'working out your direction', linkedin: 'your LinkedIn profile', stories: 'your stories, drawn out with Aneal', search: 'finding the right roles', apps: 'cover letters and application questions', interviews: 'interview preparation' };
  // The ready-made programmes: the same prices as the calculator, put together in advance
  const SETS = [
    { slug: 'set-first-step', tag: 'A first step', title: 'A CV written for where you’re going', items: ['cvdir'], note: 'You do this yourself on the CareerVive app, in your own time.' },
    { slug: 'set-written-with-aneal', tag: 'Written with Aneal', title: 'A CV and LinkedIn profile that show what you can do', items: ['cvli'], note: 'Aneal writes both with you.' },
    { slug: 'set-deep-dive', tag: 'The Deep Dive', title: 'Know your direction and the stories that prove it', items: ['deep'], note: 'One to one with Aneal.' },
    { slug: 'set-one-month', tag: 'One month of coaching', title: 'Your future career path, worked out together', items: ['m1'], note: 'Four weeks, one to one with Aneal.' },
    { slug: 'set-three-months', tag: 'Three months of coaching', title: 'Coaching from your direction through to your interviews', items: ['c3'], note: 'Three months, one to one with Aneal.' },
    { slug: 'set-future', tag: 'What I’d recommend', title: 'Ready for the future of work', items: ['c3', 'ai'], best: true, note: 'Three months, one to one with Aneal, with the AI training.' }
  ];
  const S = { level: 'm', budget: 500, clarity: 'options', pos: [], find: [] };
  const price = k => O.price(ITEMS[k].slug, LEVELS[S.level]);
  const total = items => items.reduce((a, k) => a + price(k), 0);
  const appItem = p => (p.items.length === 1 && ITEMS[p.items[0]].app) ? ITEMS[p.items[0]].slug : '';

  function build() {
    const needs = [...(S.clarity === 'options' ? ['direction'] : []), ...S.pos, ...S.find];
    const R = RUNGS.map(r => ({ ...r, t: total(r.items) })).sort((a, b) => a.t - b.t);     // in order of what each comes to today
    let b = 0; R.forEach((r, i) => { if (r.t <= S.budget) b = i; });
    if (R[b].id === 'cvdir' && S.clarity === 'know') b = R.findIndex(r => r.id === 'cv');
    let m = R.length - 1;
    for (let i = b + 1; i < R.length; i++) { if (R[i].t >= R[b].t * 1.4) { m = i; break; } }
    const top = b === R.length - 1;
    const mk = (tag, title, r, extra, best) => { const items = [...R[r].items, ...extra]; return { slug: 'own', tag, title, items, t: total(items), best, left: needs.filter(n => !R[r].covers.includes(n)) }; };
    const out = [mk('Your amount', 'What you get today', b, [], false)];
    if (!top) out.push(mk('A step further', 'More support for your search', m, [], false));
    out.push(mk('What I’d recommend', 'Ready for the future of work', top ? b : m, ['ai'], true));
    return out;
  }
  const itemRows = p => p.items.map(k => `<li><span>${ITEMS[k].n}${ITEMS[k].s ? `<small>${ITEMS[k].s}</small>` : ''}</span><b>${gbp(price(k))}</b></li>`).join('');
  const leftNote = p => p.left.length ? `Not in this one yet: ${p.left.map(n => NEED[n]).join(', ')}. You can add any of it later.` : 'This covers everything you chose.';

  let PK = [], FX = [], shown = [0, 0, 0], shownF = [], way = 'sets';
  const box = () => $(way === 'sets' ? '#sets' : '#pkgs');
  function bar() { const L = way === 'sets' ? FX : PK; if (!L.length) return; $('#barP').textContent = gbp(L[0].t) + ' to ' + gbp(L[L.length - 1].t); $('#barS').textContent = 'From ' + gbp(L[0].t); }
  function tween(el, from, to) { if (RM || from === to) { el.textContent = gbp(to); return; } const t0 = performance.now();
    (function f(t) { const k = clamp((t - t0) / 280), e = 1 - Math.pow(1 - k, 3); el.textContent = gbp(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); })(t0); }
  const card = (p, i) => {
    const app = appItem(p), rise = app ? O.rise(app) : '', kind = p.best ? '' : ' ghost';
    return `
    <article class="pkg${p.best ? ' best' : ''}">
      <div class="tag">${p.tag}</div><h3>${p.title}</h3>
      <div class="price" data-i="${i}">${gbp(p.t)}</div>
      ${rise ? `<p class="small">${rise}</p>` : ''}
      ${!p.note && i === 0 && p.t > S.budget ? `<p class="small">This is a little over your amount. It’s the smallest step that makes a difference.</p>` : ''}
      <ul class="items">${itemRows(p)}</ul>
      <p class="small">${p.note || leftNote(p)}</p>
      ${app ? `<a class="btn${kind}" href="${O.items[app].url}">${O.items[app].button}</a>` : `<button class="btn${kind}" data-go="${i}">Choose this programme</button>`}
    </article>`;
  };
  function render() {
    PK = build();
    $('#pkgs').innerHTML = PK.map(card).join('');
    $$('#pkgs .price').forEach((el, i) => { tween(el, shown[i] || PK[i].t, PK[i].t); });
    shown = PK.map(p => p.t);
    FX = SETS.map(x => ({ ...x, t: total(x.items), left: [] }));
    $('#sets').innerHTML = FX.map((p, i) => (i % 3 ? '' : `<h3 class="grp">${i ? 'Coaching programmes' : 'First steps'}</h3>`) + card(p, i)).join('');
    $$('#sets .price').forEach((el, i) => { tween(el, shownF[i] || FX[i].t, FX[i].t); });
    shownF = FX.map(p => p.t);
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
  [100, 250, 500, 1000, 1500, 2500, 4000, 6500].forEach(v => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.textContent = gbp(v); c.dataset.v = v; bch.appendChild(c); });
  const tidy = () => { bud.value = S.budget ? S.budget.toLocaleString('en-GB') : ''; $('#berr').hidden = S.budget > 0; };
  function setBudget(v) { const t = String(v).replace(/,/g, ''), k = /\d\s*k\b/i.test(t) ? 1000 : 1; S.budget = Math.min(99999, Math.max(0, Math.round((parseFloat(t.replace(/[^0-9.]/g, '')) || 0) * k))); $$('.chip', bch).forEach(c => c.setAttribute('aria-pressed', +c.dataset.v === S.budget)); if (S.budget > 0) $('#berr').hidden = true; render(); }
  bud.addEventListener('input', () => setBudget(bud.value)); bud.addEventListener('blur', tidy);
  bch.addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; setBudget(c.dataset.v); tidy(); });

  /* ---------- The ending: the chosen programme, what happens next, and one way to send it ---------- */
  const steps = $$('#steps li'), form = $('#goForm'), wa = $('#wa'), copy = $('#copy');
  const stepAt = n => steps.forEach((s, k) => { s.classList.toggle('done', k < n); s.classList.toggle('cur', k === n); });
  let chosen = null;
  [$('#pkgs'), $('#sets')].forEach(c => c.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return; const fixed = c.id === 'sets', p = (fixed ? FX : PK)[+b.dataset.go];
    const msg = `Hi Aneal, I’d like to go ahead with this programme.\n\n${p.title}: ${gbp(p.t)}\n${p.items.map(k => '- ' + ITEMS[k].n + ' (' + gbp(price(k)) + ')').join('\n')}\n\nThe role I’m going for pays: ${S.level === 'm' ? 'up to £100k' : '£100k or more'}${fixed ? '' : '\nAmount I entered: ' + gbp(S.budget)}`;
    chosen = { choice: p.slug, level: LEVELS[S.level], amount: p.t, budget: fixed ? '' : S.budget, options: p.items.map(k => ITEMS[k].slug).join(',') };
    $('#goT').textContent = p.title; $('#goP').textContent = gbp(p.t); $('#goList').innerHTML = itemRows(p); $('#goLeft').textContent = p.note || leftNote(p); $('#goMsg').textContent = msg;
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
  $('#goBack').addEventListener('click', () => { $('#go').hidden = true; box().hidden = false; box().scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); });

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
  // Every button that leads to the programmes opens the way it names. "Add it to my programme" goes to the programme with the AI training in it.
  const go2 = el => el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: el.id === 'build' ? 'start' : 'center' });
  $$('a[href="#build"],[data-way]').forEach(a => a.addEventListener('click', e => { e.preventDefault();
    if (a.dataset.way) showWay(a.dataset.way, a.tagName === 'BUTTON');
    if (a.id !== 'addai') { go2($('#build')); return; }
    $('#go').hidden = true; box().hidden = false; const b = $('.pkg.best', box()); go2(b); const f = $('[data-go]', b); if (f) f.focus({ preventScroll: true }); }));

  /* ---------- The opening ---------- */
  // The name behind Aneal is sized to run the full width of the screen
  const word = $('#word');
  if (word) { const fit = () => { word.style.fontSize = '100px'; const n = word.firstElementChild.getBoundingClientRect().width; if (n) word.style.fontSize = (100 * document.documentElement.clientWidth * .95 / n) + 'px'; };
    fit(); addEventListener('resize', fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); }
  // Points of light leave the name and settle into Aneal, once. Then the photo takes over.
  CV.opening({ box: $('#cutw'), img: $('#me0'), canvas: $('#hc'), from: word, inside: false });
});
