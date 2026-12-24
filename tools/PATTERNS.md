# The pattern sheet: what every page is built from

Everything here is in `assets/site.css` and `assets/site.js` already. The finished reference is `index.html` (look at
it at 390 and 1440 first). Copy the snippets; change the words, not the class names. A page file only places these
pieces: no colours, text sizes or new shapes in it.

## 1. Grounds: the tones, and the look switch

Every block names its ground with `data-z` and everything inside takes its colours from that tone.

| `data-z` | Ground | Use it for |
| --- | --- | --- |
| `1` | the night `#05080D` under a City photograph that fades out at its foot, with the flight lines and their lights over it | the opening of every page, and the footer (already set) |
| `3` | the band: the night over a photograph, cream words, glass review cards, gold stars | the proof, ONE to a page: the moves people have made and what they say |
| `5` | a cream sheet `#F5F3EE` with round corners, set in from the edges of the screen; white cards, navy words | reading sections |
| `6` | the night, glass cards, cream words | reading sections, alternating with 5 |
| `2`, `4` | navy, slate | old pages only. Do not use on a rebuilt page |

Order on a page: `1`, then `5` and `6` alternating to the end, with one `3` where the proof is. Two neighbours on the
same tone are fine when the second is the `.close` card (it then brings no top padding of its own, so the gap is one
section's). A cream sheet's corners are round all the way round, and two sheets one after the other join into one;
`site.css` paints that, so a page does nothing for it. The closing section is always on the night, whatever tone its
tag names, so its blue card stands on the dark as it does on the site before.

**The colours (Aneal, 23 December 2026, after he had seen the site in a dark blue with a yellow button: "I actually
prefer the branding that I've got already on my existing ... website. I don't think we should change it ... reshape the
site to that branding with the lights, with the moving orb, with the nice scroll, all the things that are in my current
site I love. I think that the new design in terms of the way it's laid out is better.").** So the layout and the words
are the rebuilt site's and the look is the one the site wore before: the night, cream, his blues, Cinzel titles.
Never type a colour. Use the tokens, which every tone sets: `--bg` ground, `--card` a card on it, `--fg` words,
`--title` the title of a card or a step, `--muted` captions/dates/sources only, `--mark` small labels, `--star` review
stars (gold on the night, a darker gold on cream, pale gold on a blue card), `--dot` small solid shapes with `--on-dot`
written in them, `--line` hairlines, `--edge` a control's border, `--inv` words on a fill of `--fg`, `--field` a form
field, `--ring` focus outline, `--lift` a card's shadow, and for the main button `--btn`, `--on-btn` and `--glow`.
The main button is the accent: yellow (`#F5B841`) with night words on every ground, with a thin darker edge
(`--accent-edge`) on a cream sheet and a white card. `--accent` also means "you are here" (the current page in the
menu, the step you have reached), and it is the colour of the lights on the flight lines and of the light at the head
of the thread. **It is never the colour of words.** A label that needs it gets a small light before it.

**Each coaching path has its own accent:** Rise is yellow, Reposition is pink (`#EC5C9A`, night words on it) and Build
is deep red (`#C8102E`, cream words on it). Aneal, 23 December 2026: "I think maybe the rise, reposition and build
should have a different color accent." There are two ways a page says so, and neither is a colour typed in a page:

- `<body data-entry="reposition">` (or `"build"`) turns that whole page's accent to the path's colour: the main button,
  the lights, the light on the thread and the numbered discs on the night. Rise's page is yellow, like every other page.
- `data-path="rise"`, `"reposition"` or `"build"` on a `.card` gives it a line of the path's colour where its photograph
  ends and underlines its link in it; on a link (`a.link`, `a.tl`, `a.rw`) it puts the path's small light before the
  words. Use it wherever a path is named as something to go to.

The page that shows all three paths (`/coaching`) has a light of each colour on its flight lines. The yellow and the
pink are the two highlighters his CV scoring marks a CV with, made deeper for the night; the deep red is his own choice
for Build. A card on the night is glass
(`--glass`): a see-through blue with a thin pale edge.

**Cards that say something by their colour** (add the class to the card; each one brings its own words' colours):

| Class | Looks | Use it for |
| --- | --- | --- |
| `is-blue` | the blue card of the site before (lighter at one corner, `#2D5380` in the middle), cream words, the accent button | the one to look at first in its group, and the closing card. One to a group |
| `is-white` | white to cream, navy words, the accent button with its darker edge | a card that must be white wherever it stands (the price card on the opening of `/cv-score`) |
| `is-night` | near black, cream words, a pale edge | a piece of the Job Search OS itself (the example score), or the third of three |
| `tint2`, `tint3` | pale blue-grey, a deeper one (on a cream sheet) | a row that builds: each card comes later, or holds more, than the last (the four steps, the plans) |

Three things to choose between are blue, white and night, in that order (Rise, Reposition, Build), as they were on the
site before. `.card.best` is blue by itself, a film or a screen of the Job Search OS in a `.shot` is near black by itself on a
cream sheet, and a review on the band is glass.

**The switch.** The head partial sets `<html data-look="day">`. Without it (`?look=night` on any address) the cream
sheets are the night too. It is there to compare, and no visitor sees it.

**What moves (the movement of the site before, brought back).** Four things, all in `site.js` and `site.css`, none in a
page file:
- The flight lines draw themselves across every opening once, and four small lights in the accent travel along them
  (`lights()` draws them to the opening's own size, so a light stays round on a phone). On a page where Aneal stands in the
  opening they stop short of him.
- The thread: a thin pale blue line down the left edge that fills as the page is scrolled, with a glowing dot in the
  accent at its head (`thread()`).
- A block rises a little and fades in as it is reached (`reveal()`). Only a block that is below the screen when the
  page loads is held back, it is let go as soon as it is reached by scrolling or by the keyboard, and the marks (`rz`,
  `up`) are then taken off again, so nothing can stay hidden. Never write those two classes, or `sw` and `lit`, in a
  page file.
- A light runs once round the edge of a glass card when it is first seen (`sw`, `lit`).

Someone who has asked their device for less movement gets none of it: the head adds `mv` to `<html>` only when movement
is welcome, and every rule above sits behind `.mv`. The lines are still drawn for them, without the lights. With no
scripts at all the page is whole and still. `look.mjs` holds all three (its passes "moving", "still" and "plain").

## 2. Type

| What | How | Size |
| --- | --- | --- |
| Page title | `<h1>` | 28px phone to 52px, Cinzel, at most 20ch wide, two lines on a laptop |
| Section title | `<h2>` (or `.t2`) | 24px to 34px, Cinzel |
| Card or step title | `<h3 class="t3">` (`.card h3`, `.door h3`, `.nsteps h3`, `.rw>h3` have it already) | 17px to 19px, Cinzel |
| Standfirst | `<p class="lead">` one sentence under a title | the card-title size in Lato, regular weight; body size on a phone and a tablet |
| Body | `<p>` | 17px, full strength, never dimmed |
| Small label above a title | `<p class="eyebrow">` | 15px bold, secondary colour (full strength in the opening) |
| Caption, source, date | `<p class="small">` | 15px, secondary colour |

Titles are Cinzel, in small capitals by the font's own design, so they are wider than they look: keep a card title
short enough to hold to two lines in a narrow card (check 4.9). Words to read are Lato. A quotation is PT Serif italic.
Five sizes, no more (check 5.2); there is no `--t-lead`. A bare `<h3>` is still the old 15px label: give a title
`class="t3"`. Headings are plain statements, never questions, 8 words or fewer; no `<em>`, `<b>` or colour in one
(check 2.10). Where a title breaks badly, join two words with `&nbsp;` ("with&nbsp;me, Aneal&nbsp;Birdi").

## 3. Buttons and links

```html
<div class="row"><a class="btn" href="/cv-score#score">Get your free CV score</a><a class="link" href="#app">See what the Job Search&nbsp;OS does</a></div>
<a class="btn ghost" href="/programmes">See the programmes and prices</a>
```
- `.btn` is the filled blue button with a soft glow under it: ONE per screen (check 8.3 fails on two; the fixed bar
  already steps aside). On a cream sheet it is navy by itself, and on a blue card it is cream.
- `.btn ghost` is the outlined button (cream on dark, ink on light). `.link` is a bold underlined text link, 44px
  tall. `.tl` is a link inside a sentence.
- A button's words never wrap (check 9.3). On a phone a `.row` puts the button full width and the link under it.

## 4. Layout helpers

`.in` the 1080px column (always inside a section). `.stack` a column with 16px gaps (`.s3` 24px, `.s4` 48px, 24px on
a phone). `.row` things side by side that wrap. `.cols2`, `.cols3` equal columns (one column on a phone).
`.g12 split` two columns on the 12-column grid: children `.a`+`.b` (5 and 6 columns), `.a5`+`.b7`, `.a7`+`.b5`,
`.a4`+`.b8`, `.a3`+`.b9`; add `.mid` to centre them vertically. On a phone every `.g12` child is full width.
`.card` a card (`.card.best` the chosen one). Section padding is 96px (48px on a phone): do not add more.

## 5. The opening of a page (night, words first)

Home (a real picture beside the words; `.byline` is the phone's small photograph row, the big one hides there):
```html
<section class="open" id="top" data-z="1">
  <div class="in open-in">
    <div class="open-t">
      <p class="byline"><img src="/img/cv-aneal-s.jpg" alt="" width="240" height="240"><span><b>Aneal Birdi</b>Career coach, founder of CareerVive</span></p>
      <p class="eyebrow">Career coaching and the Job Search&nbsp;OS</p>
      <h1>Making you ready for the future job market</h1>
      <p class="lead">One or two sentences that say what this is.</p>
      <div class="row"><a class="btn" href="/cv-score#score">Get your free CV score</a><a class="link" href="#app">See what the Job Search&nbsp;OS does</a></div>
      <p class="small">One small line under the buttons.</p>
      <ul class="trust"><li><span class="stars" aria-hidden="true">★★★★★</span>Rated Excellent on Trustpilot</li><li>2,000+ career conversations since 2019, every one of them with me.</li></ul>
    </div>
    <figure class="open-pic"><picture><source media="(max-width: 860px)" srcset="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="><img src="/img/cv-aneal.jpg" alt="Aneal Birdi, founder of CareerVive" width="849" height="1061" fetchpriority="high"></picture><figcaption>A caption.</figcaption></figure>
  </div>
</section>
```
An inner page about the Job Search OS or the first step (`/cv-score`, `/job-search-os`, `/programmes`, `/results`, `/about`,
articles): the same, with a real picture in `.open-pic` (a `.shot`, a `.paper`, his photograph) or with no
`.open-pic` at all, in which case use `<div class="in">` in place of `<div class="in open-in">`.

**The City photographs.** Every opening has one behind its words, every band (`data-z="3"`) has one, and so does every
closing card, as on the site before. A page never shows the same photograph twice, and pages that people read one after
another (Rise, Reposition, Build, Results) each have their own set. The dark blue is laid over a photograph only where the
words are; `site.css` does it, so a page only places the picture, first thing inside the block. A phone gets the square
`-s` cut, with the tops of the buildings just under the header, and a clear strip of it before the words. How deep that
strip is (`--room`) comes from the height the phone really shows: an iPhone in Safari shows about 660 pixels, not 844, so
look at 390 by 664 as well as 390 by 844. In an opening the class is `open-bg` with `fetchpriority="high"`; in a band it is
`band-bg` and in a closing card `card-bg`, both with `loading="lazy"`. `card-top` is a photograph across the top of a card
that opens another page (the three paths on `/coaching`).
On `/coaching` and `/programmes` the opening also has the class `me` and Aneal in front of the City (`open-me`,
`aneal-city.webp`); his small round picture steps aside there. On a phone that shows 570 pixels or less the City stands alone.

A page about working with Aneal (`/coaching`, `/rise`, `/reposition`, `/build`, `/one-to-one`, `/training`) has no picture
beside its words, so it adds the class `city`: a taller opening, with the photograph clear at the right.
```html
<section class="open city" id="top" data-z="1">
  <picture class="city-ph"><source media="(max-width:860px)" srcset="/img/cv-river-s.webp" width="900" height="900"><img class="open-bg" src="/img/cv-river.webp" alt="" width="1600" height="900" fetchpriority="high"></picture>
  <div class="in"><div class="open-t">
    <p class="eyebrow">Coaching with Aneal</p>
    <h1>Go higher where you already are</h1>
    <p class="lead">One sentence.</p>
    <div class="row"><a class="btn" href="/programmes">See the programmes</a><a class="link" href="#how">See how it works</a></div>
  </div></div>
</section>
```
The first `<section>` in `<main>` is what the fixed bar treats as the opening. On a phone the label, title,
standfirst and the filled button must all be on the first screen of 360 by 640 (check 1.2) and of 390 by 844 with
the cookie box up: keep the standfirst to about 50 words (home's is the longest that fits), 25 on a `.city` page.
With a `.trust` row and a `.small` line both in the opening, put the proof first on a phone, as home does, in your page
file: `@media (max-width:860px){#top .trust{order:1}#top .small{order:2}}`. In a browser inside an app (about 390 by
660) the cookie box still covers what follows the buttons: put nothing vital there.

## 6. The shared pieces (each works on every tone, in both looks)

**The app shown: `.shot`** (a real screen in a card; the film block goes inside unchanged, `tools/films.mjs` checks it)
```html
<div class="shot">
  <figure class="film" data-film>
    <div class="film-box">
      <video controls preload="none" playsinline poster="/img/film-app.webp" width="1280" height="720" aria-label="The Job Search OS in 60 seconds">
        <source src="/media/careervive-app-film-720.mp4" type="video/mp4" media="(max-width: 700px)">
        <source src="/media/careervive-app-film-1080.mp4" type="video/mp4">
      </video>
      <button type="button" class="film-play" aria-label="Play the film of the Job Search OS" hidden><span><svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"></path></svg></span></button>
    </div>
    <figcaption>The app in 60 seconds, with music and no speech. Maya is an invented person, and every figure in the film is an example.</figcaption>
  </figure>
</div>
<figure class="shot"><!-- or a still screen --><img src="/img/film-cv.webp" alt="What the picture shows" width="1280" height="720" loading="lazy"><figcaption class="small">A caption.</figcaption></figure>
```

**Numbered steps: `.nsteps`** (only where the order is real; four in a row, `.nsteps three` for three; stacked on a phone)
```html
<ol class="nsteps">
  <li><h3>Your CV goes in</h3><p>One line.</p></li><li><h3>The Coach draws out your STORY™</h3><p>One line.</p></li>
</ol>
```

**A CV example: `.paper`** (white paper and ink words in both looks)
```html
<div class="paper" role="group" aria-label="An example CV, before and after">
  <p class="paper-h">An example CV, before and after</p>
  <ul>
    <li><s><span class="sr">Before: </span>Responsible for monthly reporting</s><b><span class="sr">After: </span>Cut the monthly close from nine days to four</b></li>
  </ul>
</div>
```

**The moves: `.moveslist`** (three columns, one on a phone; six is a good number)
```html
<ul class="moveslist">
  <li>£85k to £128k, into a global asset manager</li><li>AVP to VP at a global bank</li>
</ul>
```

**Three reviews standing still: `.revs3`** (quote each review exactly as the page has it today, with its date line)
```html
<p class="eyebrow">Rated Excellent on Trustpilot, in their own words</p>
<div class="revs3">
  <blockquote class="rev"><div class="stars" role="img" aria-label="Five stars">★★★★★</div><p>“He didn’t just look at my past experience; he saw who I could become.”</p><footer>Trustpilot review, March 2026</footer></blockquote>
  <blockquote class="rev">…</blockquote><blockquote class="rev">…</blockquote>
</div>
```
A longer wall of reviews (Results) can still use `.wall`. Never `.strip`.

**Rows: `.rows`** (a bold line and where it leads, or a title with a line and a link)
```html
<!-- a row that is one link: statement, then where it leads -->
<ul class="rows">
  <li><a class="rw" href="/cv-score#score" data-count="start-cv"><b>My CV isn’t getting me interviews</b><span>Start with your free CV score</span></a></li>
</ul>
<!-- a row with a title, a line and a link -->
<ul class="rows">
  <li><div class="rw"><h3>Single sessions</h3><div><p>Interview training, The Deep Dive, or your CV and LinkedIn written with me.</p><a class="link" href="/one-to-one">See one to one</a></div></div></li>
</ul>
```
(`data-count` on the home page's "What we solve" keeps the CRM's counts: `start-cv`, `start-direction` and `start-level`
on their cards, and `start-interviews` on the link in the sentence under them. `start-future` was the training card,
which left the home page on 23 December 2026; the name stays in `assets/site.js` so a later card can use it.)

**Aneal beside words: `.person`** (natural colour only: not `aneal-fx.webp`, no tint, no slant, no dots)
```html
<div class="in person">
  <img src="/img/cv-aneal.jpg" alt="Aneal Birdi, founder of CareerVive" width="849" height="1061" loading="lazy">
  <div><h2>You work with&nbsp;me, Aneal&nbsp;Birdi</h2><p>The paragraph.</p><a class="link" href="/about">Read my story</a></div>
</div>
```

**Two doors: `.doors`** (two cards side by side, on a phone too; the title says what you get)
```html
<div class="doors">
  <div class="door is-white"><h3>Your CV, written for the job you want</h3><p>One or two short lines.</p><a class="btn" href="…">Get my CV done</a></div>
  <div class="door"><h3>Your CV scored out of 100, free</h3><p>One short line.</p><a class="btn ghost" href="#send">Score my CV</a></div>
</div>
```
Only one of the two buttons is filled, and that card is the white one. On a 360 phone each card is about 160px wide: a button holds about 14
characters there (a price written by `data-price` counts), a title about 30. Longer words go in the line above.

**Questions: `.faq`** (closed rows; the page's FAQPage data must say the same words)
```html
<div class="faq"><details class="f"><summary>What is CareerVive?</summary><p>The answer.</p></details></div>
```
The summary is not a heading, so it may be a question. It is the body size in bold, the size of its answer.

**The closing section: `.close`** (a blue card on the night; the page's last section. Leave out `is-blue` when the card holds the form to Aneal)
```html
<section class="close" data-z="5">
  <div class="in"><div class="card is-blue">
    <h2>Start with your free CV score</h2>
    <p class="lead">One or two sentences.</p>
    <div class="row"><a class="btn" href="/cv-score#score">Get your free CV score</a><a class="link" href="/job-search-os">See the Job Search&nbsp;OS</a></div>
  </div></div>
</section>
```
No picture in a close, no building, and nothing after it but the bar and the footer.

Still fine to use from the old sheet, with the markup the page has today: `.card`, `.ticklist`, `.price`, `.tag`,
`.chips`/`.chip`/`.chipr`, `.field`, `.q`, `.enq` (the form to Aneal), `.wall` (a long wall of reviews), `.note` (his
small round photograph beside a line), `.prose`, the film block. They follow the tone now. Questions people ask are
always `.faq`; `.qa` (`<dl>`) is only for a short list of terms and what each means, never for questions.

### Figures from a report (`.figs.three`)

Three figures across, each a large number over one short line, on the cream sheet (`data-z="5"`), with the report they
come from named in a `<p class="small">` under them. The home page has the one use (`#work`, "More jobs are coming, and
they're different jobs"). Every figure must already be in one of Aneal's own articles, where it was checked against its
source, and the line under them names that source in the words the article uses and links to the article. A number
counts up once as it comes on screen (`data-countup`, with `data-suf` for what follows it); with motion switched off it
is simply there.

```html
<ul class="figs three" role="list">
  <li class="fig"><b data-countup="44" data-suf="%">44%</b><span>of the jobs most similar to the ones in decline are in decline too</span></li>
</ul>
<p class="small">Every figure here comes from the World Economic Forum, Future of Jobs Report 2027. <a class="tl" href="/articles/human-intelligence-is-about-to-evolve">Read my article on what it means for you</a></p>
```

## 7. The fixed bar on a phone

Straight after `</main>`, before the footer. Keep `id="bar"`, `hide` and `inert` exactly:
```html
<div class="bar hide" id="bar" inert><div><div><b>Free CV score</b><small>For today’s job market and the future one</small></div><a class="btn" href="/cv-score#score">Get your free CV score</a></div></div>
```
`site.js` shows it only on a phone, only once the page's first section has scrolled away, never while any filled
button in `<main>` is on screen, and never while the cookie choice is up. So you need no `data-main` marks; one
on a block still hides the bar while that block is on screen (the CV score page uses it). One bar a page, with the
page's own main action. On phones under 480px only its button shows.

## 8. Do not use any more

- Held scenes and scroll effects: `.pin`, `data-pin`, `.hold`, `.steps`/`.step`, `.ticks`, `.stations`, `.story`,
  `.who`, `.horizon`, `.arc`, `data-stars`, `data-countup`, `.frame`, `.cvx`, `.pipe`, `.fanw`. Anything under `.fx`.
- Sliding strips: `.strip`, `.mq`, `.moves`, `data-moves`, `data-mq`, `.mq.big`.
- The dots and the cut-out: `assets/points.js`, `canvas#hc`, `.cutw`, `.stage`, `.hero`, `.jbox`, `aneal-fx.webp`.
- Slanted pictures and picture closes: `.phero`, `.phero-bg`, `.end`, `.end.pic`, `.end-bg`, `.way-pic`, `.sib`,
  `.way4`, `.ways4`. The tap chooser `data-start` / `.start` (use `.rows`).
- `.op`, `.o`, `.o2`, `.o3` and the `<span><i>` wrappers inside an `<h1>`. Tones 2 and 4 on a rebuilt page.
  `var(--cream)` or `rgb(245 243 238 / …)` in a page file (use `--fg`, `--line`).
- Every other old class not named in sections 4 to 7 (`.paths`, `.path`, `.path3`, `.sibs`, `.proof`, `.stages`, `.trio`,
  `.order`, `.colsh`, `.pk` …): build the block from the pieces here. Their rules are still in `site.css`, unused. Three cards and prices: section 10 below.

## 9. Before you call a page finished

- `node tools/shell.mjs --check` (it only reports), `node tools/check.mjs`, then
  `node tools/look.mjs --pages /your-page`, one page at a time.
- Read section 10 below too (what every page keeps, where the page's stylesheet goes). Look at 390 by 844
  and 1440 by 900 in both looks (`?look=night`). Count the phone screens.

## 10. Cards, prices, stylesheets and pictures

**Three cards a person chooses between** (the three paths, the programmes). His name first, what you get straight
after; one line; a link. `.card.best` only for the one card the page recommends, and at most one a page.
```html
<div class="cols3">
  <div class="card is-blue" data-path="rise"><h3>Rise: a more senior role in your field</h3><p>Go higher where you already are.</p><a class="link" href="/rise">See Rise</a></div>
  <div class="card is-white" data-path="reposition"><h3>Reposition: a change of direction</h3><p>Change direction without starting over.</p><a class="link" href="/reposition">See Reposition</a></div>
  <div class="card is-night" data-path="build"><h3>Build: a business of your own</h3><p>Turn what you know into something that earns.</p><a class="link" href="/build">See Build</a></div>
</div>
```
(Use the page's own words for each card; the words above only show the shape.)

**A price** is never typed. The price file writes it into the mark, and writes the date line beside it while the
lower price is on. Copy the marks exactly as the page has them today:
```html
<p class="price"><span data-price="your-cv">£149</span><small data-rise="your-cv" hidden></small></p>
<p class="price"><span data-plan="member" data-period="month">£49</span><small>a month, or <span data-plan="member" data-period="quarter">£119</span> every 3 months</small></p>
```
The pound amount inside the mark is only what shows before the script runs: leave it as the page has it.
`tools/prices.mjs` checks every mark.

**Any old class not named in section 6 as a shared piece or as "still fine to use" is retired.** That includes
`.paths`, `.path`, `.path3`, `.sibs`, `.proof`, `.stages`, `.trio`, `.order`, `.colsh`, `.pk` and the rest of the old
page furniture. Rebuild that block from the pieces in section 6 and the layout helpers in section 4. A quoted review
or client message stays a `<blockquote>` (or sits under `data-verbatim`), so the voice check leaves its words alone.

**Keep on every page**: `<body data-entry="...">` as it is; `<main id="main">`; exactly one `<h1>`; the page's
`<title>`, description, canonical address and social tags (make them true of the page as it now is); every `id` that
another page links to (`tools/check.mjs` fails on a link that points nowhere, and tells you which).

**A page's own stylesheet** is linked straight after the `<!-- /shell:head -->` marker:
`<link rel="stylesheet" href="/assets/pages/<name>.css">`. It only places shared pieces: no colours, no font sizes.

**Pictures** carry their real `width` and `height` (the City pictures are 1600 by 900, except `cv-coach.jpg` and
`cv-teach.jpg`, which are 1600 by 1075; check with `file img/<name>`), `loading="lazy"` unless they are in the
opening, and an empty `alt` when they are only atmosphere. The pictures of the app's chat (`img/coach-aneal*.webp`,
760 wide) are the app's own chat box, photographed: the README says how they are kept true ("The Coach is sold as his
mirror").

**The shared blocks** are edited in `partials/`, then copied into every page by `node tools/shell.mjs`.
`node tools/shell.mjs --check` only reports.

**Text sizes**: five, by name: `--t-display` (the page title), `--t-title` (a section title), `--t-head` (a card or
step title, and the standfirst `.lead`, which is that size in the body font; in a page's first section on a phone the
standfirst is body size), `--t-body`, and the 15px pair `--t-label` / `--t-small`. There is no `--t-lead`. A page
file never sets a `font-size`.

**A standfirst that is too long for a phone's first screen**: put what a phone can do without in
`<span class="lap"> ...</span>` inside the `.lead` of the opening. It shows from 861px wide and is left out on a
phone, so the title, the first sentence, the button and the proof stay clear of the cookie choice (which is 100px
tall at the foot of the screen until it is answered). Aim: on a phone 390 wide and 664 tall, with the cookie choice
up, the filled button is fully visible.
