# CareerVive website

The CareerVive website as static pages. There is nothing to build. The host only has to serve this folder.

## Run it

```
npm install
npm start
```

It serves on the port in `PORT`, or 3000 if none is set. `serve.json` turns on clean web addresses, so `cv-score.html` answers at `/cv-score`, and `404.html` is shown for any address that does not exist.

## Where it lives

This repository is `careervive/careervive.github.io`, served by GitHub Pages from the `main` branch at
www.careervive.io (the `CNAME` file). **Every push to `main` is a release.** The `.nojekyll` file tells GitHub to
serve the files as they are. `package.json` and `serve.json` are for running it on your own computer and are not
used by GitHub Pages.

## How the site is put together (22 December 2026)

Aneal, 21 December 2026: "People have a number of entry points with CareerVive ... Most people who land on the
CareerVive website have NO idea what we do ... we need to redesign the entire website". The whole site was rebuilt
around one idea: one method (Clarity, your direction; Positioning, your STORY; Strategy, the how), four ways to use it,
and one free first step.

**On 23 December 2026 every page was rebuilt again**, so that a stranger can tell in a few seconds what CareerVive is,
and has far less to read. What that means for anyone working on the site:

- **The product is called the Job Search OS** (Aneal, 23 December 2026: "it's called the Job Search OS, which is
  standing for Operating System, because it is the full operating system of finding a job in this market"). No page
  calls it "the app". Home says "Career coaching and the Job Search OS": the free CV score is the first step everywhere,
  the Job Search OS is where you do the work yourself, and coaching with Aneal (Rise, Reposition, Build) is for anyone
  who wants a person. Write "the Job Search OS" in a sentence and "Job Search OS" as a label. In a heading keep the
  three words on one line (`Job&nbsp;Search&nbsp;OS`), and in a sentence keep "OS" with "Search" (`Job Search&nbsp;OS`).
  The Coach is the guided conversation inside it: in his words, it helps extract your full potential, so that you can
  represent it in the market. Its chat box is headed "Speak to Aneal", and the site sells the Coach as his mirror (see
  "The Coach is sold as his mirror").
- **One job and one main button to a page.** Before adding a section, take one away. Nothing is said twice on a page.
- **The look is the one the site wore before the rebuild** (Aneal, 23 December 2026, after seeing the rebuilt pages in a
  dark blue with a yellow button: "I actually prefer the branding that I've got already on my existing ... website. I
  don't think we should change it ... reshape the site to that branding with the lights, with the moving orb, with the
  nice scroll ... I think that the new design in terms of the way it's laid out is better."). So the layout and the words
  are the rebuilt site's, and the look is the earlier one: a page opens on a photograph of the City at night
  (`#05080D`) with the flight lines over it, then cream sheets with round corners (`#F5F3EE`) take turns with the night,
  with one band over a photograph for the proof and a card in his blue (`#2D5380`) to close on. Titles are Cinzel, words
  are Lato, and "Vive" in the name is pale blue. Three cards side by side are blue, white and night, as Rise, Reposition
  and Build were.
- **One accent, yellow, and a colour for each coaching path** (Aneal, 23 December 2026: "Please introduce the yellow
  accent to this brand", and of the paths: Build "a deep red", Reposition "a pink", and "the normal rise is going to be
  the yellow accent"). The yellow (`#F5B841`) is the main button, the lights that travel the flight lines, the light at
  the head of the thread and the mark for where you are. It is never the colour of words. On Reposition's own page all
  of that is pink (`#EC5C9A`), and on Build's it is deep red (`#C8102E`). Wherever a path is named in a link it has a
  small light of its colour before its name, and its card has a line of its colour where the photograph ends. A page says
  which path it is with `data-entry` on `<body>`; a card or a link that stands for a path says so with
  `data-path="rise"`, `"reposition"` or `"build"`. The yellow and the pink are the two highlighters his CV scoring marks
  a CV with, made deeper for the night; the score report's own four colours (blue, orange, violet, teal) are not used
  on the site.
  `tools/PATTERNS.md` says which colour does which job and shows every piece a page is built from, with its markup. A page
  file only places those pieces: it never sets a colour or a text size.
- **Four things move, as they did before the rebuild**: the flight lines and the four lights that travel along them in
  every opening, the thread down the left edge that fills as you scroll, each block rising into place as it is reached,
  and a light that runs once round a glass card. They are in `assets/site.js` and `assets/site.css` for every page at
  once, and none of them moves for someone who has asked their device for less movement. The held scenes, the sliding
  strips and the dots of the first rebuild are still gone from the pages. Their old styles are still in
  `assets/site.css`, unused, and can be taken out in a clean-up of their own.
- **Four parts began as proposals**, each between its own markers so that it comes off in one piece:
  `proposal:cv-offer` on `/cv-score-introduction` (the CV offer under the thank-you), `proposal:your-cv` and
  `proposal:single-session` on `/programmes` (the CV and the single session as first steps), and
  `proposal:no-guarantee` on `/results` (the line that no job is guaranteed). This file said they stay proposals until
  Aneal says yes. On 23 December 2026 he said "Launch the new site pls", having seen them on the preview, so they
  went live with the site as he saw it, and were named to him in the launch report. Each sells something already sold
  elsewhere on the site at the same price, read from `assets/offers.js`. If he says one should go, delete from its
  opening marker to its closing one and follow the note inside it.

| Address | File | What it is | Entry key |
| --- | --- | --- | --- |
| `/` | `index.html` | What CareerVive solves, and where to start (see "Fewer words, and what we solve first") | `home` |
| `/job-search-os` | `job-search-os.html` | Way in 1, the Job Search OS: what it is, what it does, the two CV packages and the three plans | `app` |
| `/coaching` | `coaching.html` | Way in 2, coaching with Aneal for one month or three, with the coaching film | `coaching` |
| `/rise`, `/reposition`, `/build` | | The three coaching paths | `rise`, `reposition`, `build` |
| `/one-to-one` | `one-to-one.html` | Way in 3, single sessions with Aneal | `one-to-one` |
| `/training` | `training.html` | Way in 4, leadership and AI training | `training` |
| `/programmes` | `programmes.html` | Every programme with its price, and "build your own" around a budget | `programmes` |
| `/cv-score` | `cv-score.html` | Where the adverts land: a free score, or your CV written for you (see "The films, and the two ways to start") | `cv-score` |
| `/cv-score-introduction` | `cv-score-introduction.html` | Where a person lands once their CV has gone through | `thanks` |
| `/start` | `start.html` | One link for a newsletter's button or a profile: coaching, learn AI, or read the article, then three reviews and the 1-2-1 call. Not listed by search engines | `other` |
| `/results`, `/about` | | Reviews, and Aneal's story | `results`, `about` |
| `/articles/` | `articles/index.html` | The list of articles, newest first | `articles` |
| `/articles/human-intelligence-is-about-to-evolve` | in `articles/` | The article, 20 December 2026, updated 29 December 2026 | `articles` |
| `/privacy`, `/terms` | | The legal pages | `legal` |
| any address that is not there | `404.html` | "This page has moved on", with "Find where to start" | `other` |

Every page ends at the free CV score or at its own next step. Prices are shown on `/programmes` and `/job-search-os`,
and since 22 December 2026 the price of Your CV is on `/cv-score` too, on its "Get your CV done" buttons (Aneal: "Get
your CV doen for £99"). It is also in the proposed offer on `/cv-score-introduction`. No other page shows a price.

The other `.html` files are small forwarding pages for old or likely addresses (`/platform`, `/app`, `/packages`,
`/pricing`, `/vision-call` and so on). Leave them as they are. To add one, copy `platform.html` and change the
address it names in four places.

### The shared parts

- **`partials/`** holds the three blocks every page shares: `head.html` (what goes in the `<head>`), `header.html`
  (the top of the page and the menu) and `footer.html`. Each page carries a copy between markers such as
  `<!-- shell:header -->` and `<!-- /shell:header -->`. **Never edit a shared block inside a page.** Edit the partial,
  then run `node tools/shell.mjs`, which copies it into every page.
- **`assets/site.css`** is the one stylesheet: the colours, the five text sizes, the spacing and every shared
  component. **`assets/site.js`** is the one script: the menu, the bar at the foot of a phone, the films, the forms.
  A page with something of its own has a small file in `assets/pages/`.
- **`assets/offers.js`** is the one price file. No page types a price by hand: it marks the place
  (`data-price="your-cv"`, `data-rise="your-cv"`, `data-plan="member"`) and the file writes it in. The two CV
  packages and the three plans are sold in the app, whose own price list is the truth for them; read the top of
  `offers.js` before changing a price. `llms.txt`, which AI assistants read, has no script to fill a price in, so its
  prices are typed: `node tools/prices.mjs` fails until each of them is one `offers.js` holds. From 12 January 2027 it also
  fails until the ended £99 and £199 are taken out of `llms.txt`. Aneal's client records keep
  the same list for what he sells himself (`packages.py` there), and its own test compares it with `offers.js`.
- **`assets/fonts/`** holds the fonts. Nothing on the site is loaded from another website.
- **`img/`** holds the photographs. The files in `img/og/` are the thumbnails, the picture shown
  when a page is shared or listed (1200 by 630): the page's own City photograph, the name CareerVive and the name of
  the thing in a few words, and nothing else (see "Search engines, sharing and the thumbnails"). `node tools/og.mjs`
  draws them from the site's own photographs, fonts and colours. The colours are in `assets/site.css` alone: his
  blues, the yellow accent, and pink and deep red for two of the paths (see above).
- **`tools/PATTERNS.md`** is the pattern sheet for the pages.

### What must not change without Aneal's yes

- **The CV score form.** Its markup and its script on `/cv-score`, and the script on the page after it, are carried
  over from the earlier site byte for byte, because the CRM reads the form's fields by name. Each sits between
  `<!-- kept:... -->` markers and `tools/check.mjs` holds it to a fingerprint.
- **The words under the form** about where the CV goes and how long it is kept.
- **The Privacy Notice and the Terms.** Aneal's own text, word for word, held to a fingerprint.
- **An article's words** (the `ar-col` block), and the reviews and messages, which are quoted as they were written.
- **`consent.js`**, the cookie choice and the Meta pixel, which loads only after Accept. The Privacy Notice
  describes exactly what it does.

## The checks

Run all seven before anything goes to `main`. Each ends with a line that starts `RESULT: ALL PASS` or `FAILED`.

```
node tools/check.mjs     # the files: shared blocks, links, the kept form, the legal words, the voice rules, the style rules
node tools/seo.mjs       # what search engines and sharing sites are told: titles, descriptions, each page's own address,
                         # the sharing tags, the thumbnails, the sitemap, robots.txt and the forwarding pages
node tools/prices.mjs    # the prices: the price file against the app's own list, and the rule for the date
node tools/form.mjs      # the CV score form and the cookie choice, driven in a browser against a stand-in for the CRM
node tools/builder.mjs   # the Programmes page: every programme and every amount adds up, and the message to Aneal is right
node tools/films.mjs     # the films (nothing fetched until played, the right copy for a phone, and they start), and the
                         # two ways to start on the CV score page
node tools/look.mjs      # every page on a phone, a tablet and a laptop: contrast, tap sizes, the keyboard, less movement,
                         # and a slow walk down each page with movement on, for words that never show
```

`npm test` runs the seven in that order. `form.mjs`, `builder.mjs`, `films.mjs` and `look.mjs` need Playwright and its Chromium. They serve the
site on your own computer and answer for the CRM themselves, so nothing is sent anywhere. `look.mjs` takes about a
minute a page; `node tools/look.mjs --pages /,/programmes` looks at only those.

The rules the checks hold are Aneal's "Website tidy-up and upgrade rules" and his "Website and app checker"; the
rule's number is in each message.

`node tools/preview.mjs <folder>` writes a click-through copy of the site that can be opened from any folder. In it
no form can send anything and the cookie script is left out.

## How the CV form talks to the CRM

It is the same contract as the Kajabi page it first replaced, so the CRM needs no change to its endpoints.

- The card with id `cvs-card` in `cv-score.html` carries the settings: `data-service` (the CRM, `https://cvcrm-production.up.railway.app`), `data-path` (`/public/send-cv`), `data-later` (`/public/send-later`) and `data-thanks` (`/cv-score-introduction`).
- "Get my CV scored" sends a `multipart/form-data` POST to `data-service + data-path` with these fields: `file`, `target_role_1`, `not_sure`, `email`, `target_role_2`, `industry`, `brief`, and `website` (a hidden box that stays empty for real people).
- "Send it later" sends a POST to `data-service + data-later` with `first_name`, `email` and `website`.
- Replies the page understands:
  - any 2xx reply: the person goes on to `/cv-score-introduction`;
  - a 2xx reply with `already_analysed: true`: the card says they already have their score and links to app.careervive.io;
  - a failed reply with `need_email: true`: the email box is ready to type in and shows the reply's `detail`;
  - any other failed reply: the card shows `detail`, or "Your CV could not be sent. Please try again in a moment."
- Before moving on, the page stores `cvs-score-page` and `cvs-sent` in the tab's session storage. The next page uses `cvs-sent` to count one Meta Lead, and only if the Meta pixel (`fbq`) is on the page.
- The CRM answers only the web addresses on its allowed list (`CVA_CORS_ORIGINS`). A copy of the site on any other address cannot send a CV or show a reader count.

`node tools/form.mjs` proves all of this in a browser, and the cookie choice with it (85 checks). No CV is ever sent to the real CRM by a check.

## Fewer words, and what we solve first (23 December 2026)

Aneal, 23 December 2026: "I still think the text / language used on this website is too much. It can be simpler first
principles. And we should be selling what we SOLVE." His Voice and Message Guide says the same of the website:
"Problems first, with the service as the answer."

The rules every page is now held to, and a new page should follow:

1. A page opens on the person's situation and what we do about it: the headline, one sentence, one filled button. No
   small line over the headline that names a product.
2. A block holds one idea: a heading, one sentence at most, then the thing itself (cards, steps, a film, reviews).
3. His own lines come first. A line that is already approved is kept or cut, and reworded only when it must be.
4. Nothing is said twice on a page.
5. A product is explained on its own page. The home page names the Job Search OS in two sentences and shows its film;
   the four steps and the plans are on `/job-search-os`.
6. What must be said stays: every price and its terms, every "example" label, that the Coach is built on AI, that
   names are kept private, the reviews word for word, the CV score form, the Privacy Notice and the Terms.

**The home page** runs: the opening (since 24 December 2026 "Making you ready for the future job market", one sentence and
two buttons: see "The opening says what we are making"; before, "Your job title has boxed you in"), the
example CV, **"What we solve"**, the proof, the Job Search OS with its film, Aneal, the questions, the close. "What we
solve" is six situations in a visitor's words, each a card that leads to the service that answers it: the free CV score,
the Job Search OS, coaching, and the three paths in their own colours. `404.html` shows the same six cards under "Find
where to start". The words a visitor reads fell from 746 to about 530 on the home page (its opening from 138 to 58).
Every new line is a draft until Aneal says yes.

## The Coach is sold as his mirror (23 December 2026)

Aneal, 23 December 2026: "Read the other chat in the coach, it's Aneal, me, mirror image. That's how we sell it.", and
"the questions asked on our marketing needs to be a bit more profound and a bit more unique... not just can we add
metics". The other chat is the one in which the app's own chat box was changed: since 22 December 2026 it is headed
"Speak to Aneal", with his drawn picture, his name over each reply and one line under the heading, "Aneal built this
conversation to mirror him. His questions draw out your higher potential." His words for it there: "more like Aneal has
built this conversatin to reflect him like a mirror, giving you access to the best process and questonsto exctract your
higher potential that will land best in the market".

- **The words.** Where the site says what the Coach is, it says his sentence, in the first person: "I built this
  conversation to reflect me like a mirror, giving you access to the best process and questions to extract your higher
  potential that will land best in the market." (`/job-search-os`, "What the Job Search OS is"). The home page's line
  under the chat is "An example. I built this conversation, with AI, to reflect me like a mirror.", and `/cv-score`
  answers "Who is the Coach?" the same way. In a sentence the name is still "the Coach", as it is in the app everywhere
  outside its chat box; "Speak to Aneal" is the name of its chat. A page that shows the chat says once that it is built
  with AI (rule 6 of "Fewer words, and what we solve first"), because the picture carries his name and his face.
- **The pictures of the chat** are the app's own chat box, photographed from the app as it stands on its `main`, with an
  invented client: `img/coach-aneal.webp` (the whole chat box, 760 by 1510: the home page's opening on a laptop),
  `img/coach-aneal-top.webp` (the same picture ending after the conversation, 760 by 934: a phone and a tablet) and
  `img/coach-aneal-next.webp` (760 by 934: `/job-search-os`). When the app's chat box changes, take them again from the
  app. Never draw one. "His own line in the example chat" below says how they are taken, and which two numbers in
  `assets/pages/home.css` follow the first picture's shape.
- **The questions shown** are questions the Coach asks, each a line Aneal approved in the app, word for word: "Was
  there a moment when it nearly didn't happen, and what was behind that?", "Looking back across all the roles we've
  talked about, what did you love most, and what would you have changed?" and "What have you taken from those roles
  that you'd want to bring into your next one?". One line is his own and is not in the app: since 23 December 2026 the
  second thing he says in the home page's example is "This is the perfect chance to write your story and set yourself
  apart. Tell me how you overcame this.", in place of "Why did this one matter to you?" (see "His own line in the
  example chat"). Otherwise show questions like these: never one the Coach does not ask unless Aneal gives the line
  himself, never a draft line of the app's, and never the question about adding numbers as the example. The client's
  answers are examples written for an invented person, and the line under each picture says "example".
- **The picture shown when a page is shared** (`img/og.jpg`) showed a small drawn card of this chat until the launch
  of 24 December 2026. Since then a thumbnail carries only the name of the thing, by Aneal's instruction (see "Search
  engines, sharing and the thumbnails"), so no thumbnail shows the chat. **The picture on the film on `/cv-score`**
  (`img/film-cv.webp`) is a frame of the film, so it still shows "Why did this one matter to you?", as the film does.
- **The film of the app** shows the same chat box. Its scene with the Coach (0:18 to 0:29) was filmed again on 23
  December 2026 from the app as it stands: "Speak to Aneal", "Why did this one matter to you?", her answer, the STORY
  read back ("Have I got that right, and is there anything you'd change?"), and the STORY saved. Its two lines on
  screen there are "Then you speak to Aneal." and "Aneal built this conversation to mirror him."; every other second of
  the film is as it was. That scene still asks "Why did this one matter to you?": it was filmed before his new line,
  and it changes only when the scene is filmed again, with a read-back written to fit the new answer and his yes to
  those words.

## The promise is what the person gets (23 December 2026)

Aneal, 23 December 2026, on the home page's line "We work out who you are and what you solve, so employers can see
it.": "So employers can see it?? They're not bothered that employers can see their application. People want careers.
People want to get their lives on track. People want to be purposeful, have purpose in the future, and actually have
growing careers that don't mean they have to sit behind a desk forever. And I don't know, like, there's just so much to
work that's changed, and the outcomes are different. So, where's the bag?", and "Maybe there's research out there that
you can align with my work. Maybe you can look at the World Economic Forum." His Voice Guide says the same: "The
byproduct of it is a job. We talk about the moment far more than the process."

- **The promise** under the home page's headline said what the person gets, then what we do: "You want a career that
  has purpose and keeps growing. We work out who you are and what you solve, then how you get there.", and the page's
  description said the same. On 24 December 2026 Aneal gave the opening its own headline and sentence (see "The
  opening says what we are making"), so that line is no longer on the page. The rule under it stands. A page's opening promise is the person's
  outcome (purpose, a career that keeps growing, their life on track), never the step before it (an employer seeing
  their CV). A line lower down that says how a step works may still name an employer.
- **The proof of the money** is beside it: "250+ people into new jobs, with a 30% average pay rise", from the Voice
  Guide's "Proof we can use", which says to keep the records. The site never promises a job, a salary or a timescale;
  what people were paid afterwards is shown as proof (this line, and the moves on the home page and `/results`).
- **"More jobs are coming, and they're different jobs"** (`#work`, straight after the opening) is the heading of his
  own article over three of its figures: 89 million more jobs expected to be created than displaced by 2032, 44% of the
  jobs most similar to the ones in decline in decline too, and seven of the report's top ten skills not technical.
  Every figure there is one his article already uses, checked against the World Economic Forum's own press release for
  its Future of Jobs Report 2027 when the article was published; the line under them names the report as the article
  does and links to the article. Add a figure there only once it has been read on its source's own page, and name the
  source. Nothing on the site says or suggests the World Economic Forum works with CareerVive or backs it.
- **Left as they were**, on purpose: Rise's opening ("You're already working at the next level. Our work is getting
  employers to see you at that level.") is his own line from the Voice Guide ("The work is getting the market to read
  you that way."), and the Coaching page's Positioning step says what that step is for.
- **The research behind it** (what people now want from work, read on 23 December 2026) is not on the site: it was read
  through web search of each source's own website, not on the pages themselves, so none of its figures is published
  here. Aneal has the note.

## His own line in the example chat (23 December 2026)

Aneal, 23 December 2026, of the chat pictured at the top of the home page: "Instead of why did this one matter to you?
Change it to this is the perfect chance to write your story and set yourself apart. Tell me how you overcame this or
something?"

- **What changed.** In the home page's example the client has just said that two sponsors wanted to pull the funding
  and she had a week to change their minds. He now answers "This is the perfect chance to write your story and set
  yourself apart. Tell me how you overcame this.", and the answer she is typing is "I asked each sponsor what worried
  them most, then rebuilt the plan around it." Both pictures of the chat on the home page and the words a screen reader
  is given for them carry the new line. (The sharing picture carried it too for a few hours, until thumbnails became
  the name of the thing alone: see "Search engines, sharing and the thumbnails".)
- **What this file said, and what it says now.** It said the pictures show only questions the Coach asks, each a line
  he approved in the app. This line is his own, given for the website, and the Coach in the app does not say it. His
  words come first, so the rule is now: a question the Coach asks, or a line Aneal gives himself. If he wants the Coach
  to say it too, that is a change to the Coach's words in the app's own repository, and it needs his yes there.
- **The answer is an example** for an invented person, written to fit his line. It states no figure.
- **Still showing the old question:** the film of the app in its scene with the Coach, and `img/film-cv.webp`, the
  frame of that film on `/cv-score`.
- **How the pictures of the chat are taken.** The app is run on this machine from its `main`, with an in-memory
  database and its own stand-in for the model, and an invented client is signed up with a confirmed CV and two STORYs,
  on the app's switches for the orb and its newer look. A browser 1280 wide at twice the sharpness opens `/app/coach`,
  and the one request the chat makes for its stored conversation is answered with the example lines, so the app draws
  every part of the chat itself. The answer is typed into the box and never sent. The top row (Close and Sound off) is
  hidden where it stands, and the picture is the chat box alone, 380 across on the screen (760 in the file), from 22
  above the heading "Speak to Aneal" down to just under the answer box. The window is made tall enough that the whole
  conversation shows without scrolling. The phone's picture is taken in a taller window and ends 17 under the last line
  of the conversation.
- **Two numbers follow the first picture's shape.** In `assets/pages/home.css` the opening's picture is given
  `aspect-ratio:760/1510`, and its width on a laptop is worked out from the window's height with `.5033`, which is 760
  divided by 1510. A picture of another height needs both changed, and `aspect-ratio:760/934` for the phone's.

## The opening says what we are making (24 December 2026)

Aneal, 24 December 2026, as the site was launched: "the only thing we need to change whilst you launch this is the
headline of the page. The first thing they see is like your job title boxed you in. That doesn't really mean anything,
to be honest. It's got to be something more about making you know, like how SpaceX has got making life
multiplanetary. I love that, because making means it's happening. Life is the target market, which is everybody, and
multiplanetary is the vision. ... Career Vibe, making your future. We help you rise, reposition, or build for the
future job market using the skills that you have. And the things that come naturally to you, or something around
that. You know, really human, simple language is what I'm looking for here." Then: "if you think making your future
is too vague ... the premise I want to have is that I want to make sure that people are positioned for the future job
market." And of the buttons: "the buttons should be get your free CV score and get your CV done, brackets £99 or
something, or however you think it should be."

- **The headline is "Making you ready for the future job market".** It follows his reading of SpaceX's line: "Making"
  (it is happening), "you" (who it is for), "ready for the future job market" (the vision, his premise). "Making your
  future", his first thought, is three words shorter and says less: it names no vision, so it could be any company's
  line. He left that judgment open, and it is a one-line change back if he prefers it.
- **The sentence under it is his**, tidied: "We help you rise, reposition or build, using the skills you have and the
  things that come naturally to you." "For the future job market" is in the headline, so it is not said twice.
- **Two buttons**: "Get your free CV score" (the filled one, to the form) and "Get your CV done for £99" (to the app's
  own page for it). The price is read from `assets/offers.js` like every other, so it says £149 from 12 January 2027
  with no release. This file's rule was that an opening has one filled button and that the home page shows no price;
  the opening still has one filled button, and this button is his exception on the price. "See what we solve" is no
  longer a link in the opening: that block is two screens down.
- **This file said** the home page opens on "Your job title has boxed you in". That line is his own and stays where he
  wrote it, in his article and on the About page.
- **The page's title for search** is "CareerVive | Career coaching for the future job market", and its description
  opens "CareerVive is making you ready for the future job market." The home page's thumbnail is the name CareerVive.
- **The other pages' headlines** are to follow the same approach (his words: "if you can do that across all the
  titles, this approach, it would be really powerful"). Each new headline is a draft until he says yes.

## Search engines, sharing and the thumbnails (23 December 2026)

Aneal, 23 December 2026: "Launch the new site pls ensuring all SEO is set and SEO thumbnails. Keep the text extremely
simple on thumbnails. Just first principle SpaceX titles".

- **What this file said, and what it says now.** It said the one sharing picture, `img/og.jpg`, is a drawn card with
  the home page's headline, the tagline and a small example of the chat. He asked for the opposite: a thumbnail for
  each page with almost no words. So a thumbnail is now the page's own City photograph, darkened and toned navy, the
  name CareerVive small at the top, and the name of the thing in a few words with the accent rule under it: "Free CV
  score", "Job Search OS", "Coaching", "Rise", "Reposition", "Build", "One to one", "Training", "Programmes",
  "Results", "About", "Articles", "Privacy", "Terms". The home page's is the name CareerVive itself, and the article's
  is its own title. No sentence, tagline, price or web address is written on a thumbnail. Reposition's rule is pink
  and Build's deep red, as on their pages.
- **Each thumbnail has an address of its own, new on the day,** in `img/og/`. Sharing sites keep a picture by its
  address, so a new picture put at an old address can go on showing the old one. `img/og.jpg`, the one address the
  site had before, is kept as a copy of the home page's thumbnail, so an older link shows the new picture too.
- **Some places show only the middle of the picture, as a square,** so the words are sized to fit that middle square
  and are set as large as they will go, on one line where that is large enough to read small.
- **One table says it all.** `PAGES` at the top of `tools/seo.mjs` holds, for each page, the words on its thumbnail,
  the photograph behind them, the accent, the pages above it and whether it should be found in search.
  `node tools/og.mjs` draws the thumbnails from it (`node tools/og.mjs <folder>` draws them somewhere else, to look
  first). A new page needs a row there, or the check fails.
- **A page's title and its description are written in the page, once.** Everything that repeats them is written by
  `node tools/seo.mjs --write`, so it cannot drift: the tags a sharing site reads (the title without "| CareerVive",
  the description, the page's address, its thumbnail with its size and a line of words for it, and the same for
  Twitter), the line that lets a search engine show the large picture, the trail of pages above it (Home, then
  Coaching, then Rise) as structured data, and `sitemap.xml`. The sitemap gives each page the day its words last changed, and `--write`
  keeps every day as it is: say which pages' words changed (`--write --changed index.html,rise.html`, or
  `--all-changed`, with `--day 2026-12-24` for a day other than today) and the day is set for those. Never edit those
  tags by hand: change the title or the description, then run it.
- **What the check holds** (`node tools/seo.mjs`, one of the seven): a title of 60 characters at most and a
  description of 50 to 165, neither used twice; one main heading a page; each page naming its own address on
  www.careervive.io; the tags exactly as the tool writes them; a thumbnail for every page, 1200 by 630 and 300 KB at
  most; the thank-you page and the not-found page kept out of search and every other page found; the sitemap listing
  exactly the pages that should be found; `robots.txt` naming the sitemap; the `CNAME` file; and every forwarding
  page forwarding at once to a page that exists, saying where it moved to. The older addresses all still answer:
  nothing that was on the site before the launch was taken away.
- **Titles name the thing first**, then say what it is for in plain words, then "| CareerVive". Six were shortened
  on the day so that a search result shows them whole.
- **Not changed:** the pictures on the films (`img/film-*.webp`), which are frames of the films themselves; the
  words on any page; `consent.js`; the CV score form.
- **After a release,** the sitemap is at `https://www.careervive.io/sitemap.xml`. Giving that address to Google
  Search Console once (Sitemaps, Add a new sitemap) asks Google to read the new pages sooner; it finds them without
  it too.

## The films, and the two ways to start (22 December 2026)

Aneal, 22 December 2026: "can we embed them into my website and launch the new site? ... on the cv-score page, I think
we should embed the video of the app and try to upsell the £99 deal straight away. Or if they want to talk more coaching
and direction they can send in their CV to book. A call. This means the customer chooses their path."

**The three films.** Each is 60 seconds, with music and no speech, and each is kept in `media/` as two web copies: one
for a laptop (`-1080.mp4`) and a smaller one for a phone (`-720.mp4`). The masters are not in this repository.

| Film | Files | Where it is shown | Poster |
| --- | --- | --- | --- |
| How CareerVive works, with Aneal's drawn picture | `media/careervive-story-film-*.mp4` | `/about` | `img/film-story.webp` |
| The app's own screens | `media/careervive-app-film-*.mp4` | `/`, `/job-search-os` and `/cv-score` | `img/film-app.webp`, `img/film-cv.webp` |
| Coaching with Aneal: the first conversation, the three paths, the stories, the roles | `media/careervive-coaching-film-*.mp4` | `/coaching` | `img/film-coaching.webp` |

A film is the shared block `<figure class="film" data-film>` (styles in `assets/site.css`, the play button in
`assets/site.js`): a plain `<video controls preload="none" playsinline>` with a poster, the phone copy first. Nothing of
a film is fetched until it is played. With scripts on there is one cream play button over the poster, and with scripts
off the browser's own controls. To change a film, replace both copies under the same names, and make the poster again
from a frame of it. The person and the figures on the app's screens are invented, and the line under each film says so.
The coaching film went up on 23 December 2026 (Aneal: "Let's get that last video up for the coaching.... it doesss need
some edits tho"): it is the cut of that morning, and the edited cut replaces both copies under the same names. The
client in it is an invented, drawn person, the two reviews in it are from Trustpilot, word for word, and it shows no
price and no promised result.

**The two ways to start.** `/cv-score` opens on two cards, side by side on a phone as well as on a laptop, so that the
customer chooses their path on the first screen:

1. **A free score for your CV.** The button goes to the form lower on the page, which is as it was. This is also where
   coaching begins. The page says the Vision Call is by invitation ("If it's a fit, I'll invite you to a Vision Call"),
   as the rest of the site does.
2. **Your CV, written for the job you want.** The button goes to the app's CV page, with the price from
   `assets/offers.js`. How the CV is written, with a before-and-after example, is straight below. The film of the app is further down: it stood beside the
   £99 button until the test readers of 23 December 2026 lost interest at a film above the form.

The bar at the foot of a phone carries the same two buttons.

Every "free CV score" button on the site still points at `/cv-score#score`. That anchor is inside the form, which must
not change, so `assets/pages/score.css` places it far above the form: those buttons land on the top of the page, where
both ways can be seen. The buttons on the page that mean the form itself point at `#send`.
`tools/form.mjs` used to ask for the "Add your CV" box on a phone's first screen; it now asks for the button to the
form there, and that the button brings the box on to the screen (changed by design). `node tools/films.mjs` holds the
rest (126 checks).

## Counting where people come in (switched off)

Every page says which way in it is (`<body data-entry="...">`), and the shared script is ready to tell the CRM, with
no cookie and nothing kept on the visitor's device, which page was opened and which button was pressed, and to send
the enquiry forms on Coaching, One to one, Training and Programmes into the CRM. **Both are switched off**, in
`partials/head.html`:

```
<meta name="cv-counts" content="off">
<meta name="cv-enquiries" content="off">
```

They stay off until the CRM has the two addresses that receive them (`/public/site-count` and `/public/enquiry`)
and the Privacy Notice says so. With them off nothing new is sent anywhere: in place of each enquiry form the page
offers WhatsApp and email to Aneal, and on Programmes the WhatsApp message carries the programme the visitor chose.
When they are switched on, release the CRM first and the website second. Nothing is ever sent from a preview or from
a copy on your own computer.

## Articles

To add an article:

1. Copy `articles/human-intelligence-is-about-to-evolve.html` to a new file name in `articles/`.
2. In its `<head>`, change the title, the description, the addresses and the date, here and in the block of
   structured data.
3. At the top of the page change the heading and the line with the date and reading time, and give the `ar-reads`
   element the new file's name as its `data-slug`.
4. Replace the words in the `ar-col` block. The classes it uses are in `assets/pages/article.css`: `ar-lead` for the
   opening paragraph, `ar-nums` for a row of figures, `ar-pull` for a line set large, `ar-box` for a panel,
   `ar-steps` for a numbered list, `ar-cta` for the invitation to the CV score, `ar-end`, `ar-by` and `ar-src`.
5. Add a card for it at the top of the list in `articles/index.html`, and a line in `sitemap.xml` and `llms.txt`.
6. Run the checks.

The article of 20 December 2026 is Aneal's own text. Its figures were checked against the World Economic Forum's
press release for the Future of Jobs Report 2027. Six edits he agreed are in the text: "the days between Christmas
and January" for "two or three weeks", "displaced" for "lost" (the report's word), and four cuts (a question, a
saying, one clause that claimed the report's support, and the last line of the washing machine paragraph), with "I
think" added to one line of his own reasoning. On 29 December 2026 it was updated for the new year at his request: the
old and the new job market, the ten skills of the report as a table (`ar-table`), knowing how to use AI as the bare
minimum, and four sources named and linked at its foot. Its title, its address and its first date stayed. The same day
he asked for readers to be able to book a 1-2-1 chat with him from it, clearly and easily: a link at its opening, a
button after the three stories, one in its closing card and the bar at the foot of a phone all open his 20-minute
Vision Call in Calendly. Everywhere else on the site that call is still by invitation, after a CV. Its first address,
`/articles/where-the-jobs-are-going-in-2027`, forwards to it.

### The reader count on an article

Aneal asked for a readers counter that actually works. The site is static, so the number is kept by the CRM
(`/public/article-reads`, the same service the CV form uses). The article page asks for the number when it loads, and
once the article has been open and in view for 15 seconds it tells the CRM it was read. One reader counts once a day.
No cookie is set and nothing is stored on the reader's device. If the CRM cannot be reached, no count is shown. The
count is the `ar-reads` element beside the date; a new article gets it by keeping that element with its own
`data-slug`. Changing a slug starts that article's count again from nothing.

## Earlier notes

- 29 December 2026: Aneal asked for the button at the top right of every page to say "Work with me" and open `/start`,
  the page with the ways to work with him. It said "Free CV score" before. The score is still first in "Start here" at
  the foot of every page, in the "What we do" menu, and on its own buttons across the site.
- 29 December 2026: Aneal decided that the AI training (four weeks, £1,000) is part of every coaching programme, and of
  nothing else. So "Ready for the future of work", which was three months of coaching with the training for £1,000 more,
  came off `/programmes`; three months of coaching is the one he recommends; the training has its own card there, for
  anyone who wants it alone; and "Build my own" never charges for it beside coaching. `holds` in
  `assets/pages/programmes.js` says so, and `tools/builder.mjs` checks it.
- 30 December 2026: the training is four weeks with one month of coaching and twelve weeks with three ("the AI training is 4
  weeks, unless they go for a 3month packagem then its 12 eeks"), as the CRM's emails already say. The site said four weeks
  for both. "Worth £1,000" is said of the four weeks alone, which is what that price buys on its own; there is no price for
  the twelve. `held` in `assets/pages/programmes.js` is each programme's line, and `tools/builder.mjs` checks both.
- 30 December 2026: the Privacy Notice says that Grok drafts "the personal note, follow-up emails and replies", where it said
  "the personal note and follow-up emails". Aneal approved it that day, because Grok is to draft his answer when someone writes
  back to him. The app's own notice changes by the same words, and the CRM does it only once both are live.
- 22 November 2026: the site moved from Kajabi to this repository. `privacy.html` and `terms.html` hold Aneal's own
  text from the Kajabi pages, word for word (the Privacy Notice last updated 22 November 2026, the Terms 26 July
  2026). On 24 December 2026 two old prices came out of the Terms, £300 for the hour and £39.99 for the CV Engine, and
  nothing else in them changed but their date: they already say that prices are as stated on this site. The webinar page is gone (Aneal: "no more webinar"); its address forwards. The film on
  `/cv-score-introduction` is `media/how-your-score-works.mp4` (2 minutes 36 seconds, 28 MB, Aneal's own film).
- The logo, `img/cv-logo.png`, is a 228 pixel image. Swap in the original artwork when it is available.
- Nothing here changes what the CRM does with a CV, the consent words or anything a client is charged. If a change
  would touch any of those, propose it and wait for Aneal's yes.
