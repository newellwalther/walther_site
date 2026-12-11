// Localized bodies for the static text pages. The English pages are still built from build/pages/*.html untouched;
// this module is used for every other language, and (as a check) for English by build/verify-i18n.mjs.
//
// About, Exhibitions and Contact are rebuilt from strings in locales/<code>.json (L.pages.*).
// The small pages (video, store, alaska, vietnam, hitchhiking, writing, willow, childhood) take the English fragment and swap
// exact English strings for the locale's; if an English string is not found exactly once the build stops, so a change
// to an English page cannot silently leave a translated page behind.
import { L, lang, esc, fmt } from './shell.mjs';

const P = () => L.pages;
const p = path => lang.prefix + path;

function roads() {
  const R = P().roads, c = R.countries;
  return `Bethel Palmer Knik Whittier: AK<br>
I-5 》 I-70 》 I-80 》 I-90 》 I-15 》 I-40 》 I-95 》 I-75 》 … (${esc(c.usa)})<br>
Yukon 1 》 Dease Hwy 》 BC-37 》 BC-16 》 "Carribou Connector" … (${esc(c.canada)})<br>
县道/X151 》 552乡道/Y552 》 321国道/G321 … (${esc(c.china)})<br>
A13 》 A-4 》 A17 (${esc(c.germany)})<br>
D1 》 E50 》 E65 … (${esc(c.czech)})<br>
Schüttelstraße 》 B227 》 A23 (${esc(c.austria)})`;
}
const perf = () => { const R = P().roads; return `<em>I-5 S / I-5 N</em><br>\n${R.i5}<br>\n${esc(R.i5dates)}`; };

function about() {
  const A = P().about, R = P().roads, pr = s => s.replace(/\{p\}/g, lang.prefix);
  return `<header class="page-header">
<h1 id="about-title" style="cursor: pointer; transition: transform 0.2s ease;">${esc(A.h1)}</h1>
</header>
<main>
<section class="about-container">
<div class="about-photo"><img src="/images/portrait-bw.png" alt="${esc(A.photoAlt)}"></div>
<div class="about-text">
<p>${pr(A.p1)}</p>
<p>${pr(A.p2)}</p>
<p>${pr(A.p3)}</p>
<p>${pr(A.p4)}</p>
<p>${pr(A.p5)}</p>
<div class="bio-symbols">🐓 ♐</div>
</div>
<!--about-photo-->
<div class="cv-section">
<h2>${esc(A.cv)}</h2>
<h3>☞ ${esc(R.selected)}</h3>
<p>${roads()}</p>
<h3>☞ ${esc(R.route)}</h3>
<h3>☞ ${esc(R.performance)}</h3>
<p>${perf()}</p>
<a href="${p('/contact.html')}" class="contact-btn">${esc(A.contact)}</a>
</div>
</section>
</main>`;
}

function exhibitions() {
  const E = P().exhibitions, R = P().roads, D = E.dates, PL = E.places;
  const t = (href, title) => `<strong><a href="/${href}" class="exhibition-title-link">${title}</a></strong>`;
  const v = (name, url) => url ? `<a href="${url}" target="_blank" class="exhibition-link">${name}</a>` : name;
  const entry = (href, title, pre, venue, url, place, date) =>
    `<div class="exhibition">\n${t(href, title)}\n${pre.map(l => l + '<br>\n').join('')}${venue ? v(venue, url) + (place ? ', ' + esc(place) : '') + (date ? '<br>\n' : '') : ''}${date ? esc(date) : ''}\n</div>`;
  const hcmc = PL.hcmc;
  return `<header>
<h1>${esc(E.h1)}</h1>
</header>
<main>
<h2>${esc(E.solo)}</h2>
${entry('thy-dross.html', 'Thy Dross to Consume, &amp; Thy Gold to Refine', [], 'ON PURPOSE GALLERY', 'https://19933.biz/newell.html', PL.sanRafael, D.d1)}
${entry('wash-and-be-washd.html', "Wash &amp; Be Wash'd &amp; With Oil Anointed", [], 'PIPSQUEAK', 'https://www.instagram.com/pipsqueak.seattle/', PL.seattle, D.d2)}
<h2>${esc(E.two)}</h2>
${entry('show-off.html', 'Show OFF', [esc(fmt(E.and, { a: 'Andrew Newell Walther', b: 'Cam Xanh' }))], 'Mot+++', 'https://motplusplusplus.com/', hcmc, D.d3)}
${entry('the-tower.html', 'the Tower', [esc(fmt(E.and, { a: 'Andrew Newell Walther', b: 'Sandrine Llouquet' })), esc(fmt(E.curated, { name: 'David Willis' }))], 'CuLao Lab', 'https://www.instagram.com/culaolab/', hcmc, D.d4)}
${entry('p-spot.html', 'P Spot', [], 'ON PURPOSE', 'https://19933.biz/pspot.html', PL.sanRafael, D.d5)}
<h2>${esc(E.group)}</h2>
${entry('all-animals-are-equal.html', 'All animals are equal', [], 'a.Farm', 'https://motplusplusplus.com/2018/06/17/all-animals-are-equal-1/', hcmc, D.d6)}
${entry('opening-show.html', 'opening show', [], 'permanently closed', 'https://permanentlyclosed.gallery/', hcmc, D.d7)}
${entry('furpile.html', 'FURPILE', [], 'whose', 'https://whose.neocities.org/', '', '')}
${entry('cool-sun-on-display.html', 'Cool Sun On Display', [], 'PARLIAMENT', '', PL.portland, D.d8)}
<h2>${esc(R.title)}</h2>
<div class="roads-section">
<p>${roads()}</p>
<h3>☞ ${esc(R.route)}</h3>
<h3>☞ ${esc(R.performance)}</h3>
<p>${perf()}</p>
</div>
</main>`;
}

function contact() {
  const C = P().contact, ys = "font-variant-emoji:text;font-family:'Segoe UI Symbol','Apple Symbols','DejaVu Sans',sans-serif;";
  const sym = 'font-variant-emoji:text;';
  const input = (id, name, type, req) => `<input type="${type}" id="${id}" name="${name}"${req ? ' required' : ''} placeholder=" ">`;
  const group = (id, name, type, label, req) => `<div class="form-group">
<label for="${id}">${label}</label>
<div class="input-wrap">
${input(id, name, type, req)}
<span class="pencil-icon">&#x2710;</span>
</div>
</div>`;
  return `<header>
<h1 id="contact-title" style="cursor: pointer; transition: transform 0.2s ease;">${esc(C.h1)}</h1>
</header>
<main>
<div class="contact-wrap">
<div class="contact-socials">
<a class="social-btn" href="https://instagram.com/newellwalther" target="_blank" rel="noopener">
<span class="social-sym" aria-hidden="true" style="${ys}">⛇</span> Instagram
</a>
<a class="social-btn" href="https://twitter.com/newellwalther" target="_blank" rel="noopener">
<span class="sym">&#x13170;</span> Twitter
</a>
<a class="social-btn" href="https://wa.me/84339441925" target="_blank" rel="noopener">
<span class="social-sym" aria-hidden="true" style="${ys}">☏</span> WhatsApp
</a>
</div>
<section class="contact-section" id="newsletter">
<h2><span class="sym" style="${sym}">&#x1F5DE;</span> ${esc(C.newsletter)} <span class="sym" style="${sym}">&#x1F5DE;</span></h2>
<form id="newsletterForm">
${group('newsletter-name', 'name', 'text', `${esc(C.name)} <span style="font-weight:normal; text-transform:none;">${esc(C.optional)}</span>`, false)}
${group('newsletter-email', 'email', 'email', `${esc(C.email)} *`, true)}
<button type="submit" class="form-submit">${esc(C.subscribe)}</button>
<div id="newsletterMessage" class="form-message"></div>
</form>
</section>
<section class="contact-section">
<h2><span class="sym" style="${sym}">&#x270D;</span> ${esc(C.message)} <span class="sym" style="${sym}">&#x270D;</span></h2>
<form id="contactForm">
${group('name', 'name', 'text', `${esc(C.name)} *`, true)}
${group('email', 'email', 'email', `${esc(C.email)} *`, true)}
<div class="form-group">
<label for="message">${esc(C.messageLabel)} *</label>
<div class="input-wrap textarea-wrap">
<textarea id="message" name="message" required placeholder=" "></textarea>
<span class="pencil-icon">&#x2710;</span>
</div>
</div>
<button type="submit" class="form-submit">${esc(C.send)}</button>
<div id="formMessage" class="form-message"></div>
</form>
</section>
</div>
</main>`;
}

// Exact-string swaps on the English fragment. `pairs` is [english, translated]; each english string must occur once.
function swap(src, pairs, name) {
  let out = src;
  for (const [a, b] of pairs) {
    const n = out.split(a).length - 1;
    if (n !== 1) throw new Error(`i18n: "${a}" occurs ${n} times in page ${name} (expected 1)`);
    out = out.replace(a, () => b);
  }
  return out;
}

export function localizedBody(name, englishFragment) {
  const T = P()[name];
  switch (name) {
    case 'about': return about();
    case 'contact': return contact();
    case 'exhibitions': return exhibitions();
    case 'video': return swap(englishFragment, [['<h1>Video</h1>', `<h1>${esc(T.h1)}</h1>`], ['<button>YouTube</button>', `<button>${esc(T.youtube)}</button>`]], name);
    case 'store': case 'alaska': case 'vietnam':
      return swap(englishFragment, [[`<h1>${{ store: 'Store', alaska: 'Alaska', vietnam: 'Vietnam' }[name]}</h1>`, `<h1>${esc(T.h1)}</h1>`], [`<p>${{ store: 'Experimental merch store.', alaska: 'Featuring beautiful pictures of Alaska.', vietnam: 'Featuring pictures of Vietnam.' }[name]}</p>`, `<p>${esc(T.p1)}</p>`], ['<p>Coming soon...</p>', `<p>${esc(T.p2)}</p>`]], name);
    case 'hitchhiking':
      return swap(englishFragment, [['<h1>Hitchhiking</h1>', `<h1>${esc(T.h1)}</h1>`], ['<p>Featuring a map of where I hitchhiked across the USA.</p>', `<p>${esc(T.p1)}</p>`], ['<p>Perhaps some writing.</p>', `<p>${esc(T.p2)}</p>`], ['<p>Coming soon...</p>', `<p>${esc(T.p3)}</p>`]], name);
    case 'writing':
      return swap(englishFragment, [['<h1>Writing</h1>', `<h1>${esc(T.h1)}</h1>`], ['<p>Lorem ipsum dolor sit amet, consectetur adipisicing elit, sed do eiusmod tempor.</p>', `<p>${esc(T.p1)}</p>`], ['<img src="wip.png" alt="Work in progress illustration" />', `<img src="/wip.png" alt="${esc(T.wipAlt)}" />`], ['<div class="wip-text">WORK IN PROGRESS</div>', `<div class="wip-text">${esc(T.wip)}</div>`]], name);
    case 'willow':
      return swap(englishFragment, [['<h1>In Memory of Willow</h1>', `<h1>${esc(T.h1)}</h1>`], ['<p>Willow Walther was the most special of cats. She loved people, especially me. I was very sorry to see her go. This page is in memory of her. I love you Willow! -ANW</p>', `<p>${esc(T.p1)}</p>`]], name);
    case 'childhood':
      return swap(englishFragment, [['<h1>Childhood</h1>', `<h1>${esc(T.h1)}</h1>`], ['<p>Photos of my childhood.</p>', `<p>${esc(T.p1)}</p>`]], name).replace(/alt="Childhood"/g, `alt="${esc(T.alt)}"`);
  }
  throw new Error('no localized template for ' + name);
}
