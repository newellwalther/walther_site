// Static page generator: JSON data + image-manifest.json -> HTML pages.
//   node build.mjs
// Writes /paintings/, /drawings/ (series index, series pages, work pages) and the two redirect stubs
// paintings.html and drawings.html. It never deletes files.
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(here, 'image-manifest.json'), 'utf8'));
const SITE = 'https://walther.website';
const L = JSON.parse(fs.readFileSync(path.join(here, 'locales/en.json'), 'utf8'));
const lang = { code: 'en', dir: 'ltr', prefix: '' };

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const write = (rel, html) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };

/* ---------- image helpers ---------- */
// LOCAL_IMAGES=1 points image URLs at build/out (served by a local web server from the repo root) for previewing
// images that are not uploaded yet. Never commit pages built this way.
function imgBase(kind) { const k = cfg.kinds[kind]; return process.env.LOCAL_IMAGES ? `/build/out/${kind}` : `${k.publicBase}/${k.prefix}`; }
function imgUrl(kind, series, work, im, w, ext) { return `${imgBase(kind)}/${series.slug}/${work.slug}/${im.name}-${w}-${im.hash}.${ext}`; }
function ogUrl(kind, series, work) { const im = manifest[`${kind}/${series.slug}/${work.slug}`][0]; return `${imgBase(kind)}/${series.slug}/${work.slug}/${im.name}-og-${im.hash}.jpg`; }
const srcset = (kind, series, work, im, ws, ext) => ws.map(w => `${imgUrl(kind, series, work, im, w, ext)} ${w}w`).join(', ');
function picture(kind, series, work, im, o) {
  const ws = o.max ? im.widths.filter(w => w <= o.max) : im.widths;
  const w2 = ws.length ? ws : [im.widths[0]];
  const jw = (o.max ? im.jpegWidths.filter(w => w <= o.max) : im.jpegWidths); const j2 = jw.length ? jw : [im.jpegWidths[0]];
  return `<picture><source type="image/avif" srcset="${srcset(kind, series, work, im, w2, 'avif')}" sizes="${o.sizes}">` +
    `<source type="image/webp" srcset="${srcset(kind, series, work, im, w2, 'webp')}" sizes="${o.sizes}">` +
    `<img src="${imgUrl(kind, series, work, im, j2[0], 'jpg')}" srcset="${srcset(kind, series, work, im, j2, 'jpg')}" sizes="${o.sizes}" ` +
    `width="${im.width}" height="${im.height}" alt="${esc(o.alt)}" ${o.eager ? (o.high ? 'fetchpriority="high"' : '') : 'loading="lazy" decoding="async"'}></picture>`;
}

/* ---------- page shell ---------- */
const NAV = [['paintings', '/paintings/'], ['drawings', '/drawings/'], ['text', '/text.html'], ['exhibitions', '/exhibitions.html'], ['video', '/video.html'], ['press', '/press.html'], ['about', '/about.html'], ['contact', '/contact.html']];
function shell({ title, desc, path: p, canonicalPath, ogImage, current, body, scripts = '' }) {
  const canon = SITE + (canonicalPath || p);
  const nav = NAV.map(([k, h]) => `<li><a href="${h}"${k === current ? ' aria-current="page"' : ''}>${esc(L.nav[k])}</a></li>`).join('');
  return `<!doctype html>
<html lang="${lang.code}" dir="${lang.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(L.siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE + p}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@newellwalther">
<meta name="twitter:image" content="${ogImage}">
<link rel="icon" type="image/png" href="/images/cheese-wedge.png">
<link rel="preload" href="/assets/fonts/source-serif-4-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/gallery.css">
<script>document.documentElement.classList.add('js')</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-6XGRYTSC23"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-6XGRYTSC23');</script>
</head>
<body>
<div id="page">
<a class="skip" href="#main">${esc(L.nav.skip)}</a>
<header class="site"><a class="name" href="/">${esc(L.siteName)}</a>
<button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav">${esc(L.nav.menu)}</button>
<nav id="site-nav" aria-label="${esc(L.nav.main)}"><ul>${nav}</ul></nav></header>
${body}
<footer class="site"><span>${esc(L.siteName)}, ${esc(L.footer.location)}</span><span><a href="https://19933.biz/manhattanartcomic.html" target="_blank" rel="noopener">${esc(L.footer.comic)}</a></span></footer>
</div>
<script src="/assets/site.js" defer></script>
${scripts}</body>
</html>
`;
}
const caption = w => [w.year, w.medium, w.dimensions].filter(Boolean).join(', ');
const availLabel = w => L.availability[w.availability] || '';
function marker(w, withViews) {
  const parts = [];
  if (w.availability) parts.push(`${w.availability === 'available' ? '&#9679; ' : ''}${esc(L.availability[w.availability].toLowerCase())}`);
  if (withViews && w.files.length > 1) parts.push(esc(fmt(L.nViews, { n: w.files.length })));
  if (!parts.length) return '';
  return `<span class="st${w.availability === 'available' ? ' st-available' : ''}">${parts.join(' &middot; ')}</span>`;
}
const viewLabel = (w, k) => w.files[k].label || fmt(L.work.viewN, { n: k + 1 });

/* ---------- pages ---------- */
function seriesPath(kind, s) { return `/${kind}/${s.slug}/`; }
function workPath(kind, s, w) { return `/${kind}/${s.slug}/${w.slug}/`; }

function indexPage(kind, data) {
  const K = L.kinds[kind];
  const items = data.series.map(s => {
    const cover = s.works.find(w => w.slug === s.cover) || s.works[0];
    const im = manifest[`${kind}/${s.slug}/${cover.slug}`][0];
    return `<li><a href="${seriesPath(kind, s)}"><span class="cover">${picture(kind, s, cover, im, { sizes: '(min-width:900px) 200px, 22vw', max: 960, alt: '', eager: true })}</span>` +
      `<span><h2>${esc(s.title)}</h2><p>${esc(s.years)} &middot; ${esc(fmt(L.shown, { n: s.works.length }))}</p>${s.subtitle ? `<p>${esc(s.subtitle)}</p>` : ''}</span></a></li>`;
  }).join('\n');
  const first = data.series[0], fw = first.works.find(w => w.slug === first.cover) || first.works[0];
  write(`${kind}/index.html`, shell({
    title: `${K.title} | ${L.siteName}`, desc: K.desc, path: `/${kind}/`, current: kind, ogImage: ogUrl(kind, first, fw),
    body: `<main id="main" class="wrap"><h1>${esc(K.title)}</h1><ul class="toc">\n${items}\n</ul></main>`
  }));
}

function viewerData(kind, s, works, mode) {
  return JSON.stringify({
    mode, base: imgBase(kind) + '/' + s.slug, s: L.viewer,
    works: works.map(w => ({
      slug: w.slug, title: w.title, cap: caption(w), avail: availLabel(w), url: workPath(kind, s, w),
      images: manifest[`${kind}/${s.slug}/${w.slug}`].map((im, k) => ({ n: im.name, h: im.hash, w: im.width, hh: im.height, ws: im.widths, lq: im.lqip, l: w.files[k].label || '' }))
    }))
  }).replace(/</g, '\\u003c');
}

function seriesPage(kind, s) {
  const K = L.kinds[kind];
  const cells = s.works.map((w, i) => {
    const im = manifest[`${kind}/${s.slug}/${w.slug}`][0];
    return `<li><a href="${workPath(kind, s, w)}" data-vw="${i}" data-i="${i}"><span class="mat">${picture(kind, s, w, im, { sizes: '(min-width:900px) 22vw, (min-width:560px) 30vw, 46vw', max: 960, alt: `${w.title}, ${w.year}`, eager: i < 4, high: i < 2 })}</span>` +
      `<span class="cap"><em>${esc(w.title)}</em><br>${esc(caption(w))}${marker(w, true)}</span></a></li>`;
  }).join('\n');
  const cover = s.works.find(w => w.slug === s.cover) || s.works[0];
  const intro = s.description ? `<p class="intro">${esc(s.description)}</p>` : '';
  write(`${kind}${'/' + s.slug}/index.html`, shell({
    title: `${s.title} | ${K.title} | ${L.siteName}`, desc: s.description || `${s.title}, ${s.subtitle || K.title}. ${L.siteName}.`,
    path: seriesPath(kind, s), current: kind, ogImage: ogUrl(kind, s, cover),
    body: `<main id="main" class="wrap"><p class="crumb"><a href="/${kind}/">${esc(K.title)}</a> / ${esc(s.title)}</p>
<h1>${esc(s.title)}</h1><p class="meta">${esc(s.years)}${s.subtitle ? ' &middot; ' + esc(s.subtitle) : ''} &middot; ${esc(fmt(L.shown, { n: s.works.length }))}</p>
${intro}<ul class="grid">\n${cells}\n</ul></main>`,
    scripts: `<script type="application/json" id="viewer-data">${viewerData(kind, s, s.works, 'series')}</script>\n<script src="/assets/viewer.js" defer></script>\n`
  }));
}

function workPage(kind, s, w, i, view = 0) {
  const K = L.kinds[kind], ims = manifest[`${kind}/${s.slug}/${w.slug}`];
  const prev = s.works[(i - 1 + s.works.length) % s.works.length], next = s.works[(i + 1) % s.works.length];
  const big = im => imgUrl(kind, s, w, im, im.jpegWidths[im.jpegWidths.length - 1], 'jpg');
  const hero = ims[view], viewPath = workPath(kind, s, w) + (view ? `${view + 1}/` : '');
  const others = ims.map((im, k) => k).filter(k => k !== view);
  const views = others.map(k => `<figure><a href="${workPath(kind, s, w)}${k ? `${k + 1}/` : ''}" data-vw="${k}">${picture(kind, s, w, ims[k], { sizes: '(min-width:1200px) 1200px, 100vw', alt: `${w.title}, ${viewLabel(w, k)}` })}</a><figcaption>${esc(viewLabel(w, k))}</figcaption></figure>`).join('\n');
  const subject = encodeURIComponent(fmt(L.work.inquirySubject, { title: w.title, year: w.year }));
  const dims = w.dimensions ? ', ' + w.dimensions : '';
  const desc = fmt(L.work.descTemplate, { title: w.title, year: w.year, medium: w.medium, dims, series: s.title });
  const lines = [w.year, w.medium, w.dimensions].filter(Boolean).map(esc).join('<br>');
  const heroLabel = ims.length > 1 ? `<figcaption class="hl">${w.files[view].label ? esc(w.files[view].label) + ' &middot; ' : ''}${view + 1} / ${ims.length}</figcaption>` : '';
  write(viewPath.slice(1) + 'index.html', shell({
    title: `${w.title}, ${w.year}${view ? ` (${viewLabel(w, view)})` : ''} | ${s.title} | ${L.siteName}`, desc, path: viewPath, canonicalPath: workPath(kind, s, w), current: kind,
    ogImage: view ? `${imgBase(kind)}/${s.slug}/${w.slug}/${hero.name}-og-${hero.hash}.jpg` : ogUrl(kind, s, w),
    body: `<main id="main" class="work"><p class="crumb"><a href="/${kind}/">${esc(K.title)}</a> / <a href="${seriesPath(kind, s)}">${esc(s.title)}</a> / ${view ? `<a href="${workPath(kind, s, w)}">${esc(w.title)}</a>` : esc(w.title)}</p>
<figure class="hero"><a href="${big(hero)}" data-vw="${view}">${picture(kind, s, w, hero, { sizes: '(min-width:1200px) 1200px, 100vw', alt: `${w.title}, ${w.year}`, eager: true, high: true })}</a>${heroLabel}</figure>
<div class="info"><h1>${esc(w.title)}</h1>
<p class="cap2">${lines}<br>${esc(L.work.fromSeries)} <a href="${seriesPath(kind, s)}">${esc(s.title)}</a></p>
${w.availability ? `<p class="avail">${marker(w)}</p>` : ''}
<p class="actions"><a href="mailto:andrewnewellwalther@gmail.com?subject=${subject}">${esc(L.work.inquire)}</a> <button type="button" class="needs-js" data-share>${esc(L.work.share)}</button> <button type="button" class="needs-js" data-copy>${esc(L.work.copy)}</button></p></div>
${views ? `<section class="views" aria-label="${esc(L.work.views)}"><h2>${esc(L.work.views)}</h2>\n${views}</section>` : ''}
<nav class="pn" aria-label="${esc(L.work.seriesNav)}"><a href="${workPath(kind, s, prev)}" rel="prev">&larr; ${esc(prev.title)}</a><a href="${seriesPath(kind, s)}">${esc(s.title)}</a><a href="${workPath(kind, s, next)}" rel="next">${esc(next.title)} &rarr;</a></nav></main>`,
    scripts: `<script type="application/json" id="viewer-data">${viewerData(kind, s, [w], 'work')}</script>\n<script src="/assets/viewer.js" defer></script>\n`
  }));
}

function stub(kind) {
  const to = `/${kind}/`;
  write(`${kind}.html`, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(L.kinds[kind].title)} | ${esc(L.siteName)}</title>
<link rel="canonical" href="${SITE}${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<meta name="robots" content="noindex">
<link rel="stylesheet" href="/assets/site.css">
</head><body><p style="padding:2rem">${esc(L.redirect.moved)} <a href="${to}">${SITE}${to}</a></p></body></html>
`);
}

let nPages = 0;
for (const [kind, k] of Object.entries(cfg.kinds)) {
  const data = JSON.parse(fs.readFileSync(path.resolve(here, k.data), 'utf8'));
  indexPage(kind, data); nPages++;
  for (const s of data.series) {
    seriesPage(kind, s); nPages++;
    s.works.forEach((w, i) => { if (!manifest[`${kind}/${s.slug}/${w.slug}`]) throw new Error('no images in manifest for ' + w.slug); workPage(kind, s, w, i); nPages++; for (let v = 1; v < w.files.length; v++) { workPage(kind, s, w, i, v); nPages++; } });
  }
  stub(kind);
}
console.log(`Built ${nPages} pages + 2 redirect stubs.`);
