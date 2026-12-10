# walther.website — Claude Code Reference

## Where we stopped (languages, Phase 5; updated 2026-12-10)

Committed locally on `main`, **not pushed**. All 8 locale drafts exist
(`id.json` included), the full build runs clean (no `dataText` warnings, no em
dashes, `verify-i18n.mjs` all "same"), and `build/sitemap.mjs` writes the
sitemap. Waiting on Mr. Walther:

1. **Approve the back-translations** in `build/back-translations.md` (About,
   Contact, film text, all languages). Then set `review.status` to `"reviewed"`
   in each locale file. Leave `nativeReview` as `"pending"` for vi and
   zh-hans/zh-hant until a native speaker has actually checked them.
2. **Commit the generated output, by name, only after step 1**: the 8 language
   folders (`ar/ id/ ja/ ko/ th/ vi/ zh-hans/ zh-hant/`), the regenerated English
   pages (`about.html`, `paintings/`, `drawings/` and so on) and `sitemap.xml`
   (run `node sitemap.mjs` from `build/` first; it fails if any language page is
   missing). They are deliberately **not** committed yet: the English pages now
   carry the redirect script and `hreflang` links, and the sitemap lists
   translated URLs, so none of it may go live before the translated pages do.
3. **Heads-up, then push**, only when he says so.
4. Still waiting: `img.walther.website` (R2 custom domain) once he confirms
   the Cloudflare zone is Active.

Not covered by the sitemap or translated: the ~150 individual gallery work pages
(not in the old sitemap either), hand-written pages, and press data entries.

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
older docs in this repo (including the untracked `README.md`) say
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
  `EASTER-EGG-COMPLETE-HISTORY.md` (untracked — exists locally but isn't
  pushed to GitHub, unlike the code itself in `easter-egg.js`, which is
  fully git-tracked with all 10 tuning commits preserved). Read that file
  before touching anything here, even for an "obviously safe" change.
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
- **`a-lát-xca.html`** specifically — it's untracked but currently *live*
  (see `ARCHITECTURE.md` §3/§10 issue #2). Don't edit it assuming a push
  will deploy the change (it won't, since it's not tracked) and don't
  delete the local file assuming the live version will also disappear (it
  won't, until GitHub Pages' served content changes via some other deploy).
  Flag this discrepancy rather than acting on either assumption.

## Working pattern

Same as the MoT+++ project: **report findings before writing code.** If an
asset, a content choice, or which of two similar files is "the real one"
is ambiguous (e.g. `duong-thuy.html` vs `lpt.html`, or whether
`a-lát-xca.html` should be re-tracked or taken down), surface it and ask
rather than guessing. Verify against the live site and/or DNS directly
where it matters (see the hosting correction above as the canonical example
of why) rather than trusting an existing doc, including this one and
`ARCHITECTURE.md`, without spot-checking anything that looks stale.

## Translations

The site is published in English plus **zh-Hans, zh-Hant, ja, ko, ar, vi, th, id**.
English lives at the site root; every other language is a full copy of the
generated pages under `/<lang>/` (`/zh-hans/`, `/zh-hant/`, `/ja/`, `/ko/`,
`/ar/`, `/vi/`, `/th/`, `/id/`), with `hreflang` tags on every page and a
sitemap entry for every language version. There is no language toggle: an
inline script in the `<head>` of every English generated page reads
`navigator.languages` and redirects once. `?lang=en` stores an English
preference and stops the redirect. The hand-written pages (`index.html`,
`tieng-viet.html`, `lpt.html` and the like) are not generated and stay English.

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
