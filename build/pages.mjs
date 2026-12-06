// Static text pages: build/pages/<name>.html (content only) -> /<name>.html, wrapped in the shared shell.
// Each fragment starts with <!--meta {...} --> (title, desc, og, path, current). An optional <name>.js beside it is
// inlined at the end of the page (used for the click-to-rotate title easter eggs on About and Contact; leave them alone).
import fs from 'node:fs';
import path from 'node:path';
import { SITE, shell, write, esc, root } from './shell.mjs';
import { filmPage } from './film-page.mjs';

const here = path.dirname(new URL(import.meta.url).pathname);
const PHOTO_OLD = 'https://pub-1a24c863e9654cf59be6136420ba1770.r2.dev/';
const PHOTO_NEW = 'https://pub-1a24c863e9654cf59be6136420ba1770.r2.dev/photos/';
const photoManifest = fs.existsSync(path.join(root, 'build/photos-manifest.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'build/photos-manifest.json'), 'utf8')) : {};
// Photo walls: <img src=old original> becomes <picture> with AVIF/WebP/JPEG derivatives (see build/photos.mjs).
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

for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) {
  const name = f.replace(/\.html$/, '');
  if (SKIP.has(name)) continue;
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = /^<!--meta (.*?) -->\n/s.exec(src); const meta = JSON.parse(m[1]); let body = src.slice(m[0].length);
  body = pageBody(body, meta);
  const js = path.join(dir, name + '.js');
  const scripts = fs.existsSync(js) ? `<script>\n${fs.readFileSync(js, 'utf8')}</script>\n` : '';
  const noDash = s => String(s || '').replace(/ \u2014 /g, ' | ');
  write(`${name}.html`, shell({ title: noDash(meta.title), desc: noDash(meta.desc), path: meta.path, ogImage: meta.og || SITE + '/images/portrait-bw.png', ogWide: false, current: meta.current || '', body, scripts }));
  console.log('page', name);
}

// Turn a fragment into <main id="main" class="page ...">: drop its own <main> tags, keep its class.
export function pageBody(body, meta = {}) {
  body = photoPictures(body);
  body = body.replace(/<iframe /g, '<iframe loading="lazy" ');
  let cls = 'page' + (meta.wide ? ' wide' : '');
  body = body.replace(/<main([^>]*)>/g, (_, a) => { const c = /class="([^"]*)"/.exec(a); if (c) cls += ' ' + c[1]; return ''; }).replace(/<\/main>/g, '');
  return `<main id="main" class="${cls}">\n${body.trim()}\n</main>`;
}

filmPage();

/* ---------- Press: rendered from press-data.json at build time ---------- */
{
  const SECTIONS = [['press', 'Press', 'newspapers & republications'], ['publication', 'Publications', 'comics & print'], ['exhibition', 'Exhibitions', 'records, booklets & catalogs'], ['profile', 'Profiles', 'institutional biographies']];
  const LANGN = { vi: 'Tiếng Việt', en: 'English', fr: 'Français' };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fd = d => { if (!d) return ''; const p = d.split('-'); return p.length === 1 ? p[0] : p.length === 2 ? `${MON[+p[1] - 1]} ${p[0]}` : `${+p[2]} ${MON[+p[1] - 1]} ${p[0]}`; };
  const dt = e => e.dateLabel ? esc(e.dateLabel) : e.dateEnd ? `${fd(e.date)} –<br>${fd(e.dateEnd)}` : fd(e.date);
  const data = JSON.parse(fs.readFileSync(path.join(root, 'press-data.json'), 'utf8'));
  const all = data.entries || [];
  const order = list => {
    const orig = list.filter(e => e.kind !== 'republication').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const re = list.filter(e => e.kind === 'republication'); const out = [];
    for (const o of orig) { out.push(o); for (const r of re.filter(r => r.republicationOf === o.publication)) { out.push(r); r._p = 1; } }
    return out.concat(re.filter(r => !r._p));
  };
  const item = e => {
    const lang = e.lang || e.language; const notes = [];
    if (e.kind === 'republication') notes.push('Republication' + (e.republicationOf ? ' · after ' + esc(e.republicationOf) : ''));
    if (e.status === 'listed') notes.push('link not checked');
    if (e.author) notes.push('by ' + esc(e.author));
    return `<li lang="${esc(lang)}"><div class="d">${dt(e)}</div><div><p class="pub">${esc(e.publication)}${lang && lang !== 'en' ? ` &middot; ${esc(LANGN[lang] || lang)}` : ''}</p>` +
      `<h3 class="t"><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a></h3>` +
      (e.translation ? `<p class="tr" lang="en">${esc(e.translation)}</p>` : '') +
      (e.description ? `<p class="ds" lang="en">${esc(e.description)}</p>` : '') +
      (notes.length ? `<p class="nt" lang="en">${notes.join(' · ')}</p>` : '') + '</div></li>';
  };
  let secs = '';
  for (const [k, label, note] of SECTIONS) {
    const items = order(all.filter(e => e.category === k && e.status !== 'unverified')); if (!items.length) continue;
    secs += `<section class="press-section"><h2>${label}<small>${note}</small></h2><ul class="press-list">${items.map(item).join('')}</ul></section>\n`;
  }
  const open = all.filter(e => e.status === 'unverified');
  if (open.length) secs += `<section class="press-section"><h2>Still being traced</h2><p class="lede">Reported or remembered, not yet confirmed.</p><ul>${open.map(e => `<li><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.publication)}</a>, ${esc(fd(e.date))}. ${esc(e.description)}</li>`).join('')}</ul></section>`;
  const frag = fs.readFileSync(path.join(dir, 'press.html'), 'utf8');
  const meta = JSON.parse(/^<!--meta (.*?) -->/s.exec(frag)[1]);
  const body = `<main id="main" class="page wide press"><header><h1>Press</h1></header>
<p class="lede prose">An accumulating record of appearances in print and on screen: newspapers, comics, catalogs, exhibition papers, and the occasional wedding.</p>
${secs}<p class="press-updated">Archive last updated November 2026</p></main>`;
  write('press.html', shell({ title: 'Press | Andrew Newell Walther', desc: String(meta.desc || '').replace(/ — /g, ' | '), path: '/press.html', current: 'press', ogImage: meta.og || SITE + '/images/portrait-bw.png', ogWide: false, body }));
  console.log('page press', all.length, 'entries');
}
