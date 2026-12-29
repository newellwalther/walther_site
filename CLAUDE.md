# walther.website — Claude Code Reference

## Where we stopped (languages, Phase 5; updated 2026-12-23)

The language work is **pushed**: 8 locales, the generated pages in all
languages, the sitemap and the language menu are on `origin/main`. Mr.
Walther approved the back-translations (`build/back-translations.md`);
ja, ko, ar, th and id are marked `reviewed`. vi, zh-hans and zh-hant stay
`draft` until a native speaker checks them. Remaining (not confirmed done):

1. Open a translated page and the English page on the live site and try the
   globe menu, `?lang=xx`, and a phone.
2. `img.walther.website` (R2 custom domain) once he confirms the Cloudflare
   zone is Active.

**After adding, renaming or removing any page, run `tools/make-stubs.sh`**
(`git add` a new page first) and commit what it changes. It writes the
`<name>/index.html` redirects that keep `/<name>/` from returning 404. Edit the
script, never the stubs.

**`lpt-sheets.html` and `dkct-sheets.html` are generated — never hand-edit them.**
Run `python3 tools/make-sheets.py` after changing `duong_thuy/questions.json` or
`duong_thuy/dkct-questions.json`, and commit what it changes. Every statistic on
those pages is computed from the banks, so editing the HTML by hand puts the
prose and the numbers out of step. Prose lives in the generator.

Not covered by the sitemap or translated: the ~150 individual gallery work pages
(not in the old sitemap either), hand-written pages (no language menu), and
press data entries.

> Read `ARCHITECTURE.md` in full before making any structural change
> (nav, hosting/deploy assumptions, the gallery system, TMAC). It documents
> the site as verified directly against the code and the live site, and
> corrects several wrong claims in the older docs in this repo.

## Voice & style — this is NOT the MoT+++ project, don't import its rules

This is Andrew's personal artist site, not an institutional one. Checked
actual page copy before assuming anything carried over from the
motplusplusplus.com project:

- **No em dashes anywhere in site text, English or translated** (updated by
  Mr. Walther; this replaces an older note that allowed them). That covers
  body copy, headings, page titles, meta descriptions, locale files and the
  generated pages. Use a comma, colon, period or " | " instead. Generated page
  titles already convert " — " in the source fragments to " | ", and the
  `build/pages/*.html` meta lines still contain " — " for that reason; do not
  put an em dash in anything that reaches a visible page. Existing
  hand-written pages that still contain one should be fixed when next edited.
- **Casing is conventional, not the MoT+++ all-lowercase convention** —
  page titles use Title Case, and headings are a genuine mix (some Title
  Case, some ALL CAPS, e.g. `EXHIBITIONS / CV`, `ABOUT A.N.WALTHER`). There
  is no single enforced casing rule to "fix" pages toward — match whatever
  the specific page already does, don't impose a sitewide standard that
  doesn't exist.
- **The studio is always spelled "a.Farm"** (lowercase a, period, capital F, no space), in every context and every language. Never "A. Farm", "A.Farm" or "a. farm".
- US spelling is used where it comes up, consistent with the artist being
  US-born (Alaska) — no evidence of a deliberate US-vs-UK spelling policy
  either way; just don't introduce inconsistency.

If in doubt about a specific page's voice, read a couple of neighboring
paragraphs on that exact page before writing new copy — this site's tone
varies more page-to-page (personal narrative pages like `alaska.html`,
`childhood.html` read very differently from the more functional
`exhibitions.html` or `contact.html`) than MoT+++'s does.

## Standing rule: never edit the nav menu in only one file

There is no shared template/include for the menu — every nav-bearing page
has its own hand-copied copy of the `<div class="menu">` markup (see
`ARCHITECTURE.md` §4). **Any nav change (add/remove/rename/reorder a link)
must be applied identically across every file in that section's checklist,
one at a time.** `update-menus.sh` exists but does nothing (its loop body
is empty) — don't rely on it. After editing, re-extract and diff the
`<ul class="dropdown">` content across all nav-bearing pages to confirm
they're still identical — this is exactly how last night's drift (3 files
missing a link) was found, and exactly how to confirm a fix took everywhere.

## Never confuse the paintings.html and drawings.html R2 buckets

These two galleries use **different Cloudflare R2 buckets** — this is
deliberate (`ARCHITECTURE.md` §5), confirmed with Andrew, not a bug or
migration leftover. `gallery.js`'s own default points at the paintings
bucket (`100-paintings`); `drawings.html` explicitly overrides
`window.GALLERY_R2` to the `site-general` bucket before `gallery.js` loads.

**Before flagging any gallery image as broken, confirm which page/bucket
you're actually checking.** A past session checked all 91 painting+drawing
filenames against the paintings bucket and reported 59 "broken" images —
they were all drawings, checked against the wrong bucket. Real bug count:
zero.

## Deploy behavior

**Confirmed via DNS, not assumption:** this site is hosted on **GitHub
Pages** (A records match GitHub's documented IP range exactly), not
Cloudflare Pages — see `ARCHITECTURE.md` §2 for the full correction; the
older docs in this repo (including `README.md`) say
Cloudflare Pages and are wrong.

**Trigger: a push to `main` deploys immediately** (live within ~1-2
minutes), with no staging, no preview, no CI gate of any kind. Treat every
`git push origin main` here as equivalent to a production deploy on
MoT+++ — **give Andrew a heads-up before pushing**, matching his stated
preference on the MoT+++ project of being told when a deploy is about to
trigger automatically, rather than assuming a quiet commit is low-stakes.

## Do not touch without being explicitly asked

- **`game.html`, `valentine.html`** — intentionally have no nav menu (a
  fullscreen minigame, and a personal one-off page). Don't add nav to
  these, don't "fix" the missing menu.
- **`404.html`, `links.html`** — also intentionally nav-less (see
  `ARCHITECTURE.md` §3/§9). Same rule.
- **The WhatsApp link interception in `menu.js`** — deliberate, not a bug.
  Don't "fix" it so `wa.me` links navigate normally.
- **The site's easter eggs** — there are at least three (`ARCHITECTURE.md`
  §6): the elaborate homepage title-letter physics animation
  (`easter-egg.js`), and simpler 180°-letter-flip click handlers on
  `about.html`'s and `contact.html`'s own page titles (inline `<script>`
  tags, not in any shared JS file). Two of the three aren't even labeled
  as easter eggs in a comment — if you find an odd inline script at the
  bottom of a page that flips/rotates a heading on click, it's one of
  these. Leave it alone.
  **`easter-egg.js` specifically took real, iterative work to get right —
  10 separate commits over time ("Comprehensive easter egg physics
  overhaul", "Fix physics: double bounce, 45° freefall, better spacing,
  word splitting", "Fix mobile home page layout and animation landing
  zone", etc.). Every detail of the current physics/timing/spacing is the
  result of deliberate tuning, not an accident or a rough draft. Do not
  refactor, "clean up", or rewrite any part of it — including things that
  might look like dead code, redundant logic, or an odd magic number — for
  any reason other than a bug Andrew has explicitly asked to be fixed. If
  you think something in here looks wrong, ask before touching it; don't
  assume and "improve" it.** The full design/tuning history is in
  `EASTER-EGG-COMPLETE-HISTORY.md`, but **that file is no longer present in
  this repo** (verified 2026-12-23 — it is not tracked and not on disk). Don't
  go looking for it. The code itself in `easter-egg.js` is fully
  git-tracked with all 10 tuning commits preserved, so `git log --follow
  easter-egg.js` is the surviving record. Read that history before
  touching anything here, even for an "obviously safe" change.
- **`drawings.html`'s different R2 bucket** — deliberate, see above. Don't
  "fix" it to match `paintings.html`.
- **The in-progress Vietnamese language-test feature** — `lpt.html`,
  `tieng-viet.html`, the entire `duong_thuy/` directory (scanned PDF,
  `.docx` files, a build script), and `package.json`'s `docx` dependency.
  This is real, active, in-progress work with its own substantial recent
  commit history — not orphaned cruft to clean up. Leave all of it alone
  unless explicitly asked to work on it.
- **Any other untracked file or directory** found in this repo (check
  `git status` first) — there is consistently a meaningful amount of
  in-progress local work here that hasn't been committed yet. Don't sweep
  it into an unrelated commit, don't delete it, don't assume it's safe to
  ignore just because it's untracked.
- **`a-lát-xca.html`** — **resolved 2026-12-23: this file is now git-tracked and
  deploys normally.** It was previously untracked while live, which older
  notes in `ARCHITECTURE.md` §3/§10 still describe. Treat it like any other
  page. As of 2026-12-23 the repo has **no untracked files at all**.

## Working pattern

Same as the MoT+++ project: **report findings before writing code.** If an
asset, a content choice, or which of two similar files is "the real one"
is ambiguous, surface it and ask rather than guessing. Verify against the live site and/or DNS directly
where it matters (see the hosting correction above as the canonical example
of why) rather than trusting an existing doc, including this one and
`ARCHITECTURE.md`, without spot-checking anything that looks stale.

## Translations

The site is published in English plus **zh-Hans, zh-Hant, ja, ko, ar, vi, th, id**.
English lives at the site root; every other language is a full copy of the
generated pages under `/<lang>/` (`/zh-hans/`, `/zh-hant/`, `/ja/`, `/ko/`,
`/ar/`, `/vi/`, `/th/`, `/id/`), with `hreflang` tags on every page and a
sitemap entry for every language version. Every generated page has a small
globe menu at the top right of the header (`switcher()` in `build/shell.mjs`,
styles in `assets/site.css`, behavior at the end of `assets/site.js`) listing
the 9 languages in their own scripts as plain links to the same page. Choosing
one stores `localStorage.lang`; `?lang=xx` (any of the 9 codes) does the same
and goes to that language. An inline script (`LANG_SCRIPT`, in the `<head>` of
every generated page) applies it: on an English page a stored choice wins,
otherwise `navigator.languages` is used once and never stored; a translated
page opened by address is never redirected. The menu label ("Language") is
`nav.language` in every locale file. The hand-written pages (`index.html`,
`tieng-viet.html`, `lpt.html` and the like) are not generated, have no menu,
and stay English.

**Rules**

- Any change to visible English text (pages, nav, labels, series or work
  descriptions, meta descriptions) must update **all 8 locale files in the same
  commit**. Never ship English-only changes.
- New pages get all 8 language versions generated at the same time.
- Before committing changed **About, Contact or film** text, show Mr. Walther
  English back-translations of every language and wait. Mark the locales
  reviewed (`review.status` in each locale file) only after he approves. Native
  review of Vietnamese and Chinese is still pending; do not claim it happened.
- Never translate "Andrew Newell Walther's Super-Feature Text Movie", painting
  or drawing titles, series titles, or exhibition names. Wherever the film is
  described, say every fragment was cut and labeled by hand.
- **No em dashes in any language**, in locale text and in the output of the
  generated pages (see "Voice & style").

- **Placeholder pages** (`alaska`, `vietnam`, `store`, `hitchhiking`, `writing`, `childhood`) are generated in all 9 languages but carry `noindex`, have no `hreflang`, and are not in `sitemap.xml`. The list is `NOINDEX` in `build/pages.mjs` (plus the list in `build/sitemap.mjs`). When one gets real content, remove it from both, rebuild, and run `node sitemap.mjs`. `paintings.html` and `drawings.html` are English-only redirect stubs (meta refresh, canonical, `noindex`) and are not in the sitemap.

**Where the translations live**

- `build/locales/en.json` is the source of truth for every string. Each of
  `build/locales/<code>.json` has the same shape and is merged over English, so
  a missing key falls back to English instead of breaking the build.
- Keys: UI labels (`nav`, `footer`, `kinds`, `work`, `viewer`, `availability`),
  `dataText` (English medium, series subtitle, years and series description
  strings from `paintings-data.json` / `drawings-data.json`, matched exactly),
  `date`, `press`, `film`, and `pages.<name>` for the text pages.
- Page structure for About, Contact and Exhibitions is in
  `build/i18n-pages.mjs`. The small pages (video, store, alaska, vietnam,
  hitchhiking, writing, willow, childhood) swap exact English strings in the
  English fragment under `build/pages/`; the build stops if one is not found
  exactly once. The film page strings are in `build/film-page.mjs`.
- Language list, detection script, `hreflang` and the nav live in
  `build/shell.mjs`. Fonts and right-to-left rules for translated pages are in
  `assets/i18n.css`.

**Rebuild** (run from `build/`; it never deletes files)

    node build.mjs                      gallery pages, all languages
    node pages.mjs                      text pages, film and press, all languages
    node verify-i18n.mjs                checks templates still match the English pages
    node sitemap.mjs                    rewrites ../sitemap.xml with all language versions
    BUILD_LANGS=en node build.mjs       one language only (comma list allowed)

`build.mjs` prints any `dataText` string a language is missing. After
rebuilding, `git status` must show only files you expect; English output should
change only when English text changed.

## Deploy rules

- Never `git add .` and never run `deploy.sh`. Stage files by name only.
- Do not delete files on the live site, including `duong_thuy/images`.
- Show the changes and wait for approval before any push (a push to `main`
  deploys immediately; see "Deploy behavior").
