// Shared page shell: header, nav, footer, head tags. Used by every generated page, so the nav exists in one place only.
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
export const root = path.resolve(here, '..');
export const SITE = 'https://walther.website';

// Languages. English lives at the site root; every other language is a full copy of the generated pages under /<code>/.
// The visitor's language is detected in the browser (see DETECT below); there is no language toggle.
export const LANGS = [
  { code: 'zh-hans', tag: 'zh-Hans', dir: 'ltr' }, { code: 'zh-hant', tag: 'zh-Hant', dir: 'ltr' },
  { code: 'ja', tag: 'ja', dir: 'ltr' }, { code: 'ko', tag: 'ko', dir: 'ltr' }, { code: 'ar', tag: 'ar', dir: 'rtl' },
  { code: 'vi', tag: 'vi', dir: 'ltr' }, { code: 'th', tag: 'th', dir: 'ltr' }, { code: 'id', tag: 'id', dir: 'ltr' }
];
const readLocale = code => JSON.parse(fs.readFileSync(path.join(here, `locales/${code}.json`), 'utf8'));
// Locale files are merged over English, so a missing string falls back to English instead of breaking the build.
const merge = (a, b) => { if (Array.isArray(b) || typeof b !== 'object' || b === null) return b; const o = { ...a }; for (const k of Object.keys(b)) o[k] = k in a ? merge(a[k], b[k]) : b[k]; return o; };
const EN = readLocale('en');
export let L = EN;
export let lang = { code: 'en', tag: 'en', dir: 'ltr', prefix: '' };
// Switch the language used by every generator. Importers see the new values (ES module live bindings).
export function setLang(code) {
  if (code === 'en') { L = EN; lang = { code: 'en', tag: 'en', dir: 'ltr', prefix: '' }; return; }
  const def = LANGS.find(l => l.code === code); if (!def) throw new Error('unknown language ' + code);
  L = merge(EN, readLocale(code)); lang = { code, tag: def.tag, dir: def.dir, prefix: '/' + code };
}
// Substitute an English source string with its translation (medium, subtitle, series text). Falls back to the English.
export const missing = new Set(); // English data strings that a non-English build had to leave untranslated
export const tr = s => { if (!s) return s; const t = L.dataText && L.dataText[s]; if (t) return t; if (lang.code !== 'en') missing.add(s); return s; };
// Internal link: prefix with the current language folder.
export const href = p => lang.prefix + p;

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
export const write = (rel, html) => { const f = path.join(root, lang.prefix.slice(1), rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };

// Main navigation. Home is the site name. Order and labels live here and in locales/*.json, nowhere else.
export const NAV = [['paintings', '/paintings/'], ['drawings', '/drawings/'], ['text', '/text.html'], ['exhibitions', '/exhibitions.html'], ['video', '/video.html'], ['press', '/press.html'], ['about', '/about.html'], ['contact', '/contact.html']];

// Language detection, English pages only. Runs before first paint. Sends the visitor to the same page under /<code>/ when
// their browser's most-preferred supported language is one of ours. English as the first choice never redirects.
// ?lang=en is the way back: it stores that choice and the redirect stops for this browser.
const DETECT = `<script>(function(){try{var l=location,s=l.search;if(/[?&]lang=en(&|$)/.test(s)){localStorage.setItem('lang','en');return}if(localStorage.getItem('lang')==='en')return;var M={ja:'ja',ko:'ko',ar:'ar',vi:'vi',th:'th',id:'id','in':'id'},ls=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||''];for(var i=0;i<ls.length;i++){var t=String(ls[i]).toLowerCase(),b=t.split('-')[0],c;if(b==='en')return;if(b==='zh')c=/^zh-(tw|hk|mo)|hant/.test(t)?'zh-hant':'zh-hans';else c=M[b];if(c){l.replace('/'+c+l.pathname+s+l.hash);return}}}catch(e){}})()</script>
`;

const SYM = 'font-variant-emoji:text;font-family:\'Segoe UI Symbol\',\'Apple Symbols\',\'DejaVu Sans\',sans-serif';

export function shell({ title, desc, path: p, canonicalPath, ogImage, ogWide = true, current, body, scripts = '', headExtra = '', bodyClass = '', mainOnly = false }) {
  const canon = SITE + lang.prefix + (canonicalPath || p);
  const alts = `<link rel="alternate" hreflang="en" href="${SITE + p}">\n` + LANGS.map(l => `<link rel="alternate" hreflang="${l.tag}" href="${SITE}/${l.code}${p}">\n`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE + p}">\n`;
  const nav = NAV.map(([k, h]) => `<li><a href="${href(h)}"${k === current ? ' aria-current="page"' : ''}>${esc(L.nav[k])}</a></li>`).join('');
  return `<!doctype html>
<html lang="${lang.tag}" dir="${lang.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${lang.code === 'en' ? DETECT : ''}<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
${alts}<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(L.siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE + lang.prefix + p}">
<meta property="og:image" content="${ogImage}">
${ogWide ? '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n' : ''}<meta name="twitter:card" content="${ogWide ? 'summary_large_image' : 'summary'}">
<meta name="twitter:site" content="@newellwalther">
<meta name="twitter:image" content="${ogImage}">
<link rel="icon" type="image/png" href="/images/cheese-wedge.png">
<link rel="preload" href="/assets/fonts/source-serif-4-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/gallery.css">
<link rel="stylesheet" href="/assets/pages.css">
${lang.code === 'en' ? '' : '<link rel="stylesheet" href="/assets/i18n.css">\n'}<script>document.documentElement.classList.add('js')</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-6XGRYTSC23"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-6XGRYTSC23');</script>
${headExtra}</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<div id="page">
<a class="skip" href="#main">${esc(L.nav.skip)}</a>
<header class="site"><a class="name" href="/">${esc(L.siteName)}</a>
<button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav">${esc(L.nav.menu)}</button>
<nav id="site-nav" aria-label="${esc(L.nav.main)}"><ul>${nav}</ul></nav></header>
${body}
<footer class="site">
<div class="foot-social"><a href="https://instagram.com/newellwalther" target="_blank" rel="noopener" aria-label="Instagram" title="Instagram"><span style="${SYM}">&#x26C7;</span></a>
<a href="https://twitter.com/newellwalther" target="_blank" rel="noopener" aria-label="Twitter" title="Twitter">&#x13142;</a>
<a href="https://wa.me/84339441925" target="_blank" rel="noopener" aria-label="WhatsApp" title="WhatsApp"><span style="${SYM}">&#x260F;</span></a></div>
<div class="foot-links"><a href="${href('/contact.html')}#newsletter">${esc(L.footer.newsletter)}</a> <a href="https://19933.biz/manhattanartcomic.html" target="_blank" rel="noopener">${esc(L.footer.comic)}</a></div>
<p class="foot-copy">&copy; 2025&ndash;2026 ${esc(L.siteName)}. ${esc(L.footer.rights)} <span id="site-visits" class="visitor-counter"></span></p>
</footer>
</div>
<script src="/assets/site.js" defer></script>
<script src="/menu.js" defer></script>
<script src="/counter.js" defer></script>
${scripts}</body>
</html>
`;
}
