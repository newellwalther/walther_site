// Shared page shell: header, nav, footer, head tags. Used by every generated page, so the nav exists in one place only.
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
export const root = path.resolve(here, '..');
export const SITE = 'https://walther.website';
export const L = JSON.parse(fs.readFileSync(path.join(here, 'locales/en.json'), 'utf8'));
export const lang = { code: 'en', dir: 'ltr', prefix: '' };

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
export const write = (rel, html) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };

// Main navigation. Home is the site name. Order and labels live here and in locales/*.json, nowhere else.
export const NAV = [['paintings', '/paintings/'], ['drawings', '/drawings/'], ['text', '/text.html'], ['exhibitions', '/exhibitions.html'], ['video', '/video.html'], ['press', '/press.html'], ['about', '/about.html'], ['contact', '/contact.html']];

const SYM = 'font-variant-emoji:text;font-family:\'Segoe UI Symbol\',\'Apple Symbols\',\'DejaVu Sans\',sans-serif';

export function shell({ title, desc, path: p, canonicalPath, ogImage, ogWide = true, current, body, scripts = '', headExtra = '', bodyClass = '', mainOnly = false }) {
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
${ogWide ? '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n' : ''}<meta name="twitter:card" content="${ogWide ? 'summary_large_image' : 'summary'}">
<meta name="twitter:site" content="@newellwalther">
<meta name="twitter:image" content="${ogImage}">
<link rel="icon" type="image/png" href="/images/cheese-wedge.png">
<link rel="preload" href="/assets/fonts/source-serif-4-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/gallery.css">
<link rel="stylesheet" href="/assets/pages.css">
<script>document.documentElement.classList.add('js')</script>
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
<div class="foot-links"><a href="/contact.html#newsletter">${esc(L.footer.newsletter)}</a> <a href="https://19933.biz/manhattanartcomic.html" target="_blank" rel="noopener">${esc(L.footer.comic)}</a></div>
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
