# Build tooling

Everything here runs on your computer. The live site never loads any of it.

    cd build && npm install        (once)
    npm run images                 make derivatives in build/out/ and update image-manifest.json
    node upload.mjs                dry run: show what would be sent to R2
    node upload.mjs --go           upload (needs `npx wrangler login` first)
    node missing-dimensions.mjs    refresh ../dimensions-needed.md

## Editing works (paintings-data.json, drawings-data.json)

Each series has `slug`, `title`, `years`, `subtitle`, `description`, `cover` (the slug of the cover work) and `works`.
Each work looks like this:

    {
      "slug": "jackpot",                 URL: /paintings/the-100/jackpot/ (lowercase, no spaces; never change once shared)
      "title": "Jackpot",                shown as written; never translated
      "year": "2023",
      "medium": "Oil on canvas",
      "dimensions": "60 x 80cm",         empty string if unknown
      "availability": "",                "available", "sold", "private collection", "not for sale", or "" (shows nothing)
      "files": [
        { "file": "jackpot.jpg", "role": "full" },
        { "file": "jackpot-detail-1.jpg", "role": "detail", "label": "Detail, lower left" },
        { "file": "jackpot-view-1.jpg", "role": "view", "label": "Side view" }
      ]
    }

Prices are never stored or shown.

## Swapping in new photos (for example after the December 13 shoot)

1. Put the photos in `masters/<paintings or drawings>/<series-slug>/`, named by slug:
   `masters/paintings/the-100/jackpot.jpg` for the main view, then `jackpot-detail-1.jpg`, `jackpot-detail-2.jpg`
   for detail shots and `jackpot-view-1.jpg` for other angles (the number counts per role).
2. Add a line for each extra shot to that work's `files`, with `role` "detail" or "view" and an optional `label`
   (shown in the caption). The first entry is always the main image; its role is "full". Views are numbered in the
   order listed, and each gets its own shareable page, e.g. /paintings/the-100/jackpot/2/.
3. `npm run images`, then `node upload.mjs --go`.

Masters take priority over the old R2 files. Output file names contain a hash of the source, so new photos get new
URLs and nothing cached is ever stale. `masters/` is not committed to git (it is large); keep your own backup.

## Sizes

Widths 480, 960, 1600, 2400 in AVIF and WebP; JPEG fallback at 960 and 1600. A size is never made larger than its
source (small sources get their own width as the top size). Settings are in `config.json` and `images.mjs`.
