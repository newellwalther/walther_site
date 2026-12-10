// Text-Based Work page, featuring Andrew Newell Walther's Super-Feature Text Movie.
// Public tier: 90-second silent excerpts streamed as HLS (see build/film.mjs). A curator tier can reuse assets/film.js:
// any element with data-hls="<playlist url>" becomes a player, so a protected page only needs different URLs.
import fs from 'node:fs';
import path from 'node:path';
import { SITE, L, fmt, href, shell, write, esc, root } from './shell.mjs';

const FILM = 'Andrew Newell Walther’s Super-Feature Text Movie'.replace('’', "'");
const BASE = 'https://pub-1a24c863e9654cf59be6136420ba1770.r2.dev/film/excerpts';
const DAYS = [{ n: 1, yt: 'EgjbIcrp4og' }, { n: 2, yt: 'Ul3klpv4RTI' }, { n: 3, yt: '_vB0uJK5DA8' }];
const DOSSIER = '/Walther_Super-Feature_Text_Movie_dossier.pdf';

export function filmPage() {
  const F = L.film, day = n => fmt(F.day, { n });
  const channels = DAYS.map(d => `<figure class="ch"><div class="ch-frame" data-hls="${BASE}/day${d.n}/index.m3u8" data-label="${esc(day(d.n))}">
<img src="${BASE}/day${d.n}/poster.jpg" width="1280" height="720" alt="${esc(fmt(F.frameAlt, { n: d.n }))}" loading="${d.n === 1 ? 'eager' : 'lazy'}" decoding="async">
<button type="button" class="ch-play needs-js" aria-label="${esc(fmt(F.playDay, { n: d.n }))}">${esc(F.play)}</button></div>
<figcaption>${esc(day(d.n))}</figcaption></figure>`).join('\n');
  const clips = DAYS.map(d => `<figure class="yt-item"><a class="yt" href="https://www.youtube.com/watch?v=${d.yt}" data-yt="${d.yt}"><img src="https://i.ytimg.com/vi/${d.yt}/hqdefault.jpg" width="480" height="360" alt="" loading="lazy" decoding="async"><span class="yt-play">${esc(F.play)}</span></a><figcaption>${esc(fmt(F.clip, { n: d.n }))}</figcaption></figure>`).join('\n');
  const body = `<main id="main" class="page wide film-page">
<header><h1>${esc(L.nav.text)}</h1>
<p class="lede prose">${esc(F.lede)}</p></header>
<div id="text-artwork-header" class="textband" aria-hidden="true"></div>
<section class="film" aria-labelledby="film-title">
<h2 id="film-title" class="film-title">${esc(FILM)}</h2>
<div class="channels" role="group" aria-label="${esc(F.channels)}">
${channels}
</div>
<p class="chnote"><button type="button" class="btn needs-js" id="play-all">${esc(F.playAll)}</button> <span>${esc(F.chnote)}</span></p>
<div class="prose">
<dl class="facts">
<div><dt>${esc(F.format)}</dt><dd>${esc(F.formatV)}</dd></div>
<div><dt>${esc(F.fragments)}</dt><dd>${esc(F.fragmentsV)}</dd></div>
<div><dt>${esc(F.byHand)}</dt><dd>${esc(F.byHandV)}</dd></div>
<div><dt>${esc(F.version)}</dt><dd>${esc(F.versionV)}</dd></div>
<div><dt>${esc(F.editions)}</dt><dd>${esc(F.editionsV)}</dd></div>
</dl>
<p><a class="btn" href="${DOSSIER}" target="_blank" rel="noopener">${esc(F.dossier)}</a></p>
<p>${esc(F.p1)}</p>
<p>${esc(F.p2)}</p>
<p>${esc(F.p3)}</p>
</div>
<h2>${esc(F.longer)}</h2>
<p class="prose">${esc(F.longerNote)}</p>
<div class="clips">
${clips}
</div>
</section>
<div class="collage">
<img src="/images/collage-text-1.jpg" alt="${esc(F.collageAlt)}" loading="lazy" decoding="async" oncontextmenu="return false;">
<img src="/images/collage-text-2.jpg" alt="${esc(F.collageAlt)}" loading="lazy" decoding="async" oncontextmenu="return false;">
</div>
</main>`;
  const scripts = `<script>
(function(){fetch('/images/text-images/manifest.json').then(function(r){return r.json()}).then(function(d){
var f=d.images[Math.floor(Math.random()*d.images.length)],i=document.createElement('img');
i.src='/images/text-images/'+f;i.alt='';i.decoding='async';i.oncontextmenu=function(e){e.preventDefault();return false};
document.getElementById('text-artwork-header').appendChild(i)}).catch(function(){})})();
</script>
<script src="/assets/film.js" defer></script>
`;
  write('text.html', shell({
    title: `${L.nav.text} | ${L.siteName}`,
    desc: fmt(F.metaDesc, { film: FILM }),
    path: '/text.html', current: 'text', ogImage: `${BASE}/day1/poster.jpg`, ogWide: false, body, scripts
  }));
  console.log(L.siteName && 'page text (film)');
}
