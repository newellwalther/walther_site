// Generates the translated home pages (/<lang>/index.html) from the hand-written English ../index.html.
// index.html stays the single source of truth: edit it, then run  node home.mjs  (from build/).
// Everything it changes is listed below; each replacement must match exactly the expected number of times or the build stops.
// easter-egg.js and the other scripts are shared, untouched, and loaded by absolute path.
import fs from 'node:fs';
import path from 'node:path';
import { LANGS, SITE, LANG_SCRIPT, LANG_NAMES, setLang, L, lang } from './shell.mjs';

const root = path.resolve(import.meta.dirname, '..');
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!src.includes(LANG_SCRIPT.trim())) throw new Error('index.html must contain the current LANG_SCRIPT from shell.mjs');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PAGES = new Set(['paintings/', 'drawings/', 'text.html', 'video.html', 'press.html', 'exhibitions.html', 'about.html', 'contact.html', 'contact.html#newsletter']);

for (const def of LANGS) {
  setLang(def.code);
  const code = def.code, H = L.pages.home;
  let s = src;
  const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error(`${code}: expected ${n} of ${a.slice(0, 70)}, found ${c}`); s = s.split(a).join(b); };

  // document language and direction. Arabic: the button layouts keep their geometry (direction:ltr); only the labels read right to left.
  rep('<html lang="en">', `<html lang="${def.tag}"${def.dir === 'rtl' ? ' dir="rtl"' : ''}>`);
  // meta description (also used for og:description), canonical, og:url, hreflang
  rep('Andrew Newell Walther | multidisciplinary artist from Alaska, based in Ho Chi Minh City. Paintings, drawings, comics, video, and text-based work.', esc(H.desc), 2);
  rep('<meta property="og:url" content="https://walther.website/">', `<meta property="og:url" content="${SITE}/${code}/">`);
  const alts = `<link rel="alternate" hreflang="en" href="${SITE}/">\n` + LANGS.map(l => `  <link rel="alternate" hreflang="${l.tag}" href="${SITE}/${l.code}/">\n`).join('') + `  <link rel="alternate" hreflang="x-default" href="${SITE}/">`;
  rep('<link rel="canonical" href="https://walther.website/">', `<link rel="canonical" href="${SITE}/${code}/">\n  ${alts}`);
  // relative addresses: pages go to this language, everything else (assets, English-only links.html) by absolute path
  s = s.replace(/(href|src)="([^"#:][^"]*?)"/g, (m, attr, v) => /^(\/|[a-z][a-z0-9+.-]*:)/i.test(v) ? m : `${attr}="${PAGES.has(v) ? `/${code}/${v}` : '/' + v}"`);
  // visible text
  const N = L.nav;
  rep('class="nav-btn">Paintings</a>', `class="nav-btn">${esc(N.paintings)}</a>`, 2);
  rep('class="nav-btn">Drawings</a>', `class="nav-btn">${esc(N.drawings)}</a>`, 2);
  rep('text-align: center;">Text-Based Work</a>', `text-align: center;">${esc(N.text)}</a>`, 2);
  rep('class="nav-btn">Video</a>', `class="nav-btn">${esc(N.video)}</a>`, 2);
  rep('class="nav-btn">Press</a>', `class="nav-btn">${esc(N.press)}</a>`, 2);
  rep('class="nav-btn">Exhibitions / CV</a>', `class="nav-btn">${esc(N.exhibitions)}</a>`, 2);
  rep('class="nav-btn">About</a>', `class="nav-btn">${esc(N.about)}</a>`, 2);
  rep('class="nav-btn">Contact</a>', `class="nav-btn">${esc(N.contact)}</a>`, 2);
  rep('<div class="links-label">LINKS</div>', `<div class="links-label">${esc(H.links)}</div>`, 2);
  rep('aria-label="Links"', `aria-label="${esc(H.links)}"`, 2);
  rep('alt="Globe"', `alt="${esc(H.globe)}"`, 2);
  rep('<span class="sym">🗞️</span> Newsletter <span class="sym">🗞️</span>', `<span class="sym">🗞️</span> ${esc(L.footer.newsletter)} <span class="sym">🗞️</span>`);
  rep('© 2025–<span class="cy">2026</span> Andrew Newell Walther. All rights reserved.', `© 2025–<span class="cy">2026</span> Andrew Newell Walther. ${esc(L.footer.rights)}`);
  // language menu: label, and which language is current
  rep('aria-label="Language" title="Language"', `aria-label="${esc(N.language)}" title="${esc(N.language)}"`);
  rep(' aria-current="true">English</a>', '>English</a>');
  rep(`data-lang="${code}">`, `data-lang="${code}" aria-current="true">`);
  // Arabic: keep the button geometry left-to-right, labels right-to-left
  if (def.dir === 'rtl') rep('</head>', '  <style>header, #main-title, .desktop-layout, .mobile-layout, .homepage-social, footer { direction: ltr; } .nav-btn, .links-label { direction: rtl; }</style>\n</head>');
  fs.mkdirSync(path.join(root, code), { recursive: true });
  fs.writeFileSync(path.join(root, code, 'index.html'), s);
  console.log(code, 'home', s.length, 'bytes');
}
