// Writes ../sitemap.xml. Run from build/:  node sitemap.mjs
// English entries keep their original priority/changefreq. Every generated page also lists
// its 8 language versions (xhtml:link alternates) and gets one <url> per language.
// Hand-written pages (home) are English only. Gallery work pages are not in the sitemap.
import fs from 'fs';
import path from 'path';
import { LANGS } from './shell.mjs';

const SITE = 'https://walther.website';
const ROOT = path.resolve(import.meta.dirname, '..');
// [path, priority, changefreq, generated in every language?]
const PAGES = [
  ['/', 1, 'monthly', false],
  ['/paintings.html', 0.9, 'weekly', false],   // redirect stub, kept as before
  ['/drawings.html', 0.9, 'weekly', false],    // redirect stub, kept as before
  ['/paintings/', 0.9, 'weekly', true],
  ['/drawings/', 0.9, 'weekly', true],
  ['/exhibitions.html', 0.9, 'monthly', true],
  ['/press.html', 0.9, 'monthly', true],
  ['/about.html', 0.8, 'monthly', true],
  ['/video.html', 0.8, 'monthly', true],
  ['/text.html', 0.8, 'monthly', true],
  ['/writing.html', 0.7, 'monthly', true],
  ['/alaska.html', 0.7, 'monthly', true],
  ['/vietnam.html', 0.7, 'monthly', true],
  ['/childhood.html', 0.7, 'monthly', true],
  ['/hitchhiking.html', 0.7, 'monthly', true],
  ['/willow.html', 0.7, 'monthly', true],
  ['/store.html', 0.7, 'monthly', true],
  ['/contact.html', 0.6, 'monthly', true],
];
const file = (pre, p) => path.join(ROOT, pre.slice(1), p.endsWith('/') ? p + 'index.html' : p);
const entry = (loc, pri, freq, alts) => `  <url>
    <loc>${SITE}${loc}</loc>
${alts.map(a => `    <xhtml:link rel="alternate" hreflang="${a[0]}" href="${SITE}${a[1]}"/>`).join('\n')}${alts.length ? '\n' : ''}    <priority>${pri}</priority>
    <changefreq>${freq}</changefreq>
  </url>`;
const out = [];
for (const [p, pri, freq, multi] of PAGES) {
  if (!fs.existsSync(file('/', p))) throw new Error('missing page ' + p);
  if (!multi) { out.push(entry(p, pri, freq, [])); continue; }
  for (const l of LANGS) if (!fs.existsSync(file('/' + l.code, p))) throw new Error(`missing /${l.code}${p}`);
  const alts = [['en', p], ...LANGS.map(l => [l.tag, '/' + l.code + p]), ['x-default', p]];
  out.push(entry(p, pri, freq, alts));
  for (const l of LANGS) out.push(entry('/' + l.code + p, pri, freq, alts));
}
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${out.join('\n')}\n</urlset>\n`);
console.log('sitemap.xml:', out.length, 'urls');
