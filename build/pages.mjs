// Static text pages: build/pages/<name>.html (content only) -> /<name>.html, wrapped in the shared shell.
// Each fragment starts with <!--meta {...} --> (title, desc, og, path, current). An optional <name>.js beside it is
// inlined at the end of the page (used for the click-to-rotate title easter eggs on About and Contact; leave them alone).
import fs from 'node:fs';
import path from 'node:path';
import { SITE, L, lang, LANGS, setLang, fmt, shell, write, esc, root } from './shell.mjs';
import { localizedBody } from './i18n-pages.mjs';
import { filmPage } from './film-page.mjs';

const here = path.dirname(new URL(import.meta.url).pathname);
const PHOTO_OLD = 'https://pub-1a24c863e9654cf59be6136420ba1770.r2.dev/';
const PHOTO_NEW = 'https://pub-1a24c863e9654cf59be6136420ba1770.r2.dev/photos/';
const photoManifest = fs.existsSync(path.join(root, 'build/photos-manifest.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'build/photos-manifest.json'), 'utf8')) : {};
// Photo walls: <img src=old original> becomes <picture> with AVIF/WebP/JPEG derivatives (see build/photos.mjs).
// About page photo (build/incoming/anw-landscape-2004.jpg, see build/photos.mjs): picture + caption + data for the image viewer.
const ABOUT_PHOTO = photoManifest['local:about/anw-landscape-2004'];
const aboutPhotoUrl = (w, ext) => `${PHOTO_NEW}${ABOUT_PHOTO.stem}-${w}-${ABOUT_PHOTO.hash}.${ext}`;
// schema.org Person for the About page (same data in every language; only the page url differs).
function personLd(url) {
  const ld = {
    '@context': 'https://schema.org', '@type': 'Person', '@id': SITE + '/about.html#person', url,
    name: 'Andrew Newell Walther', alternateName: ['Newell Walther', 'newell', 'A.N. Walther', 'A. Newell Walther'],
    disambiguatingDescription: 'Artist Andrew Newell Walther (A. Newell Walther), born 1993. Not the Wasilla, Alaska dentist Dr. Newell A. Walther, DDS, who is his father.',
    parent: { '@type': 'Person', name: 'Newell A. Walther', jobTitle: 'Dentist' },
    birthDate: '1993', birthPlace: { '@type': 'Place', name: 'Alaska' },
    nationality: { '@type': 'Country', name: 'US' },
    homeLocation: { '@type': 'Place', name: 'Ho Chi Minh City' },
    jobTitle: 'artist',
    sameAs: ['https://www.instagram.com/newellwalther', 'https://soundcloud.com/newell', 'https://www.discogs.com/label/718824-Psalmus-Diuersae', 'https://motplusplusplus.com/profiles/andrew-newell-walther/', 'https://manhattanartreview.com/manhattanartreview.html'],
  };
  return `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n`;
}
function aboutFigure() {
  const m = ABOUT_PHOTO, cap = L.pages.about.photoCaption, set = ext => m.widths.map(w => `${aboutPhotoUrl(w, ext)} ${w}w`).join(', '), sizes = '(max-width:760px) 92vw, 700px';
  return `<figure class="about-figure"><a href="${aboutPhotoUrl(1600, 'jpg')}" data-vw="0" aria-label="${esc(cap)}"><picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${aboutPhotoUrl(960, 'jpg')}" srcset="${aboutPhotoUrl(960, 'jpg')} 960w, ${aboutPhotoUrl(1600, 'jpg')} 1600w" sizes="${sizes}" width="${m.w}" height="${m.h}" alt="${esc(cap)}" loading="lazy" decoding="async"></picture></a><figcaption>${esc(cap)}</figcaption></figure>`;
}
function aboutViewerScripts() {
  const m = ABOUT_PHOTO, data = { mode: 'photo', base: '', s: L.viewer, works: [{ slug: 'about', title: '', cap: L.pages.about.photoCaption, avail: '', url: '', images: [{ n: '', h: m.hash, w: m.w, hh: m.h, ws: m.widths, lq: m.lqip, l: '', u: aboutPhotoUrl('{w}', 'webp') }] }] };
  return `<script type="application/json" id="viewer-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n<script src="/assets/viewer.js" defer></script>\n`;
}
function photoPictures(body) {
  return body.replace(/<img src="(https:\/\/pub-1a24c863e9654cf59be6136420ba1770\.r2\.dev\/(?:willow|childhood)\/[^"]+)"([^>]*)>/g, (all, url, rest) => {
    const m = photoManifest[url]; if (!m) return all;
    const set = ext => m.widths.map(w => `${PHOTO_NEW}${m.stem}-${w}-${m.hash}.${ext} ${w}w`).join(', ');
    const sizes = '(max-width:480px) 100vw, (max-width:768px) 50vw, 33vw';
    const jw = m.widths.includes(960) ? 960 : m.widths[m.widths.length - 1];
    const alt = (/alt="([^"]*)"/.exec(rest) || [, ''])[1];
    return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${PHOTO_NEW}${m.stem}-${jw}-${m.hash}.jpg" width="${m.w}" height="${m.h}" alt="${alt}" loading="lazy" decoding="async"></picture>`;
  });
}

const dir = path.join(here, 'pages');
const SKIP = new Set(['press', 'text']); // built by their own code below
// Placeholder pages: kept, but hidden from search (noindex, no hreflang, not in sitemap.xml) until they have content. Remove a name here to bring it back.
const NOINDEX = new Set(['alaska', 'vietnam', 'store', 'hitchhiking', 'writing', 'childhood']);

function staticPages() {
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) {
    const name = f.replace(/\.html$/, '');
    if (SKIP.has(name)) continue;
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = /^<!--meta (.*?) -->\n/s.exec(src); const meta = JSON.parse(m[1]); let body = src.slice(m[0].length);
    const noDash = s => String(s || '').replace(/ \u2014 /g, ' | ');
    let title = noDash(meta.title), desc = noDash(meta.desc), js = path.join(dir, name + '.js');
    let scripts = fs.existsSync(js) ? `<script>\n${fs.readFileSync(js, 'utf8')}</script>\n` : '';
    if (lang.code !== 'en') {
      // Translated page: same meta (path, current, og, wide), translated title/description/body.
      const T = L.pages[name];
      title = T.title; desc = T.desc || '';
      body = localizedBody(name, body);
      if (name === 'contact') scripts = localizeContactJs(scripts);
    }
    if (name === 'about') { body = body.replace('<!--about-photo-->', aboutFigure()); scripts += aboutViewerScripts(); }
    body = pageBody(body, meta);
    const headExtra = name === 'about' ? personLd(SITE + lang.prefix + meta.path) : '';
    write(`${name}.html`, shell({ title, desc, path: meta.path, ogImage: meta.og || SITE + '/images/portrait-bw.png', ogWide: false, current: meta.current || '', body, scripts, headExtra, noindex: NOINDEX.has(name) }));
    console.log(lang.code, 'page', name);
  }
}

// contact.js shows two messages on screen. Swap those two literals (and nothing else: the title easter egg in the same
// file is left exactly as it is). The email subject/body stay English because they are written to the artist.
function localizeContactJs(scripts) {
  const C = L.pages.contact, one = (a, b) => { if (scripts.split(a).length !== 2) throw new Error('i18n: contact.js string not found once: ' + a); scripts = scripts.replace(a, () => b); };
  one("'Got it, you\\'ll be added.'", JSON.stringify(C.subscribed));
  one("'Opening your email client...'", JSON.stringify(C.opening));
  return scripts;
}

// Turn a fragment into <main id="main" class="page ...">: drop its own <main> tags, keep its class.
export function pageBody(body, meta = {}) {
  body = photoPictures(body);
  body = body.replace(/<iframe /g, '<iframe loading="lazy" ');
  let cls = 'page' + (meta.wide ? ' wide' : '');
  body = body.replace(/<main([^>]*)>/g, (_, a) => { const c = /class="([^"]*)"/.exec(a); if (c) cls += ' ' + c[1]; return ''; }).replace(/<\/main>/g, '');
  return `<main id="main" class="${cls}">\n${body.trim()}\n</main>`;
}

/* ---------- Press: rendered from press-data.json at build time ---------- */
function pressPage() {
  const X = L.press;
  const LANGN = X.langNames, MON = L.date.months;
  const fd = d => { if (!d) return ''; const p = d.split('-'); return p.length === 1 ? p[0] : p.length === 2 ? fmt(L.date.my, { m: MON[+p[1] - 1], y: p[0] }) : fmt(L.date.dmy, { d: +p[2], m: MON[+p[1] - 1], y: p[0] }); };
  const dt = e => e.dateLabel ? esc(e.dateLabel) : e.dateEnd ? `${fd(e.date)} –<br>${fd(e.dateEnd)}` : fd(e.date);
  const data = JSON.parse(fs.readFileSync(path.join(root, 'press-data.json'), 'utf8'));
  const all = data.entries || [];
  const order = list => {
    const orig = list.filter(e => e.kind !== 'republication').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const re = list.filter(e => e.kind === 'republication'); const out = [];
    for (const o of orig) { out.push(o); for (const r of re.filter(r => r.republicationOf === o.publication)) { out.push(r); r._p = 1; } }
    return out.concat(re.filter(r => !r._p));
  };
  // Each entry is year, outlet, linked title. No captions.
  const item = e => {
    const lang = e.lang || e.language;
    const yr = (e.date || '').slice(0, 4);
    return `<li lang="${esc(lang || 'en')}"><div class="d">${esc(yr)}</div><div><p class="pub">${esc(e.publication)}</p>` +
      `<h3 class="t">${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a>` : esc(e.title)}</h3></div></li>`;
  };
  const pick = (sec, sorted) => { const l = all.filter(e => e.section === sec && e.status !== 'unverified'); return sorted ? order(l) : l; };
  const list = (sec, sorted) => { const l = pick(sec, sorted); return l.length ? `<ul class="press-list">${l.map(item).join('')}</ul>` : ''; };
  const S = X.sections;
  const sub = (label, inner, open) => `<details class="press-sub"${open ? ' open' : ''}><summary>${esc(label)}</summary>${inner}</details>`;
  const profiles = pick('profile', false).filter(e => e.url).map(e => `<a href="${esc(e.url)}" target="_blank" rel="noopener" lang="en">${esc(e.label || e.publication)}</a>`).join(' &middot; ');
  const artInner = list('art', true) + sub(S.covers, list('cover', false)) + sub('Psalmus Diuersae', list('psalmus', false)) +
    `<p class="press-profiles"><strong>${esc(S.profiles)}:</strong> ${profiles}</p>`;
  const otherInner = list('other', true) + sub(S.karaoke, list('karaoke', true)) + sub(S.crash, list('crash', false));
  const secs = `<section class="press-section"><details class="press-top" open><summary><h2>${esc(S.art)}</h2></summary>${artInner}</details></section>\n` +
    `<section class="press-section"><details class="press-top"><summary><h2>${esc(S.other)}</h2></summary>${otherInner}</details></section>\n`;
  const frag = fs.readFileSync(path.join(dir, 'press.html'), 'utf8');
  const meta = JSON.parse(/^<!--meta (.*?) -->/s.exec(frag)[1]);
  const body = `<main id="main" class="page wide press"><header><h1>${esc(X.h1)}</h1></header>
${secs}<p class="press-updated">${esc(X.updated)}</p></main>`;
  write('press.html', shell({ title: X.title, desc: X.desc, path: '/press.html', current: 'press', ogImage: meta.og || SITE + '/images/portrait-bw.png', ogWide: false, body }));
  console.log(lang.code, 'page press', all.length, 'entries');
}

// BUILD_LANGS=en (or a comma list) limits the run while a translation is unfinished.
const only = process.env.BUILD_LANGS ? process.env.BUILD_LANGS.split(',') : null;
for (const code of ['en', ...LANGS.map(l => l.code)].filter(c => !only || only.includes(c))) {
  setLang(code);
  staticPages();
  filmPage();
  pressPage();
}
