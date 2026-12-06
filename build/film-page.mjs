// Text-Based Work page, featuring Andrew Newell Walther's Super-Feature Text Movie.
// Public tier: 90-second silent excerpts streamed as HLS (see build/film.mjs). A curator tier can reuse assets/film.js:
// any element with data-hls="<playlist url>" becomes a player, so a protected page only needs different URLs.
import fs from 'node:fs';
import path from 'node:path';
import { SITE, L, shell, write, esc, root } from './shell.mjs';

const FILM = 'Andrew Newell Walther’s Super-Feature Text Movie'.replace('’', "'");
const BASE = 'https://pub-1a24c863e9654cf59be6136420ba1770.r2.dev/film/excerpts';
const DAYS = [{ n: 1, yt: 'EgjbIcrp4og' }, { n: 2, yt: 'Ul3klpv4RTI' }, { n: 3, yt: '_vB0uJK5DA8' }];
const DOSSIER = '/Walther_Super-Feature_Text_Movie_dossier.pdf';

export function filmPage() {
  const channels = DAYS.map(d => `<figure class="ch"><div class="ch-frame" data-hls="${BASE}/day${d.n}/index.m3u8" data-label="Day ${d.n}">
<img src="${BASE}/day${d.n}/poster.jpg" width="1280" height="720" alt="Frame from the Day ${d.n} excerpt" loading="${d.n === 1 ? 'eager' : 'lazy'}" decoding="async">
<button type="button" class="ch-play needs-js" aria-label="Play the Day ${d.n} excerpt">Play</button></div>
<figcaption>Day ${d.n}</figcaption></figure>`).join('\n');
  const clips = DAYS.map(d => `<figure class="yt-item"><a class="yt" href="https://www.youtube.com/watch?v=${d.yt}" data-yt="${d.yt}"><img src="https://i.ytimg.com/vi/${d.yt}/hqdefault.jpg" width="480" height="360" alt="" loading="lazy" decoding="async"><span class="yt-play">Play</span></a><figcaption>Day ${d.n}, 24-minute excerpt on YouTube</figcaption></figure>`).join('\n');
  const body = `<main id="main" class="page wide film-page">
<header><h1>${esc(L.nav.text)}</h1>
<p class="lede prose">Works made from a personally developed dataset of tens of thousands of images of words and phrases in text. Each image is labeled by literal content in file name.</p></header>
<div id="text-artwork-header" class="textband" aria-hidden="true"></div>
<section class="film" aria-labelledby="film-title">
<h2 id="film-title" class="film-title">${esc(FILM)}</h2>
<div class="channels" role="group" aria-label="Three-channel mockup, one excerpt for each of the three days">
${channels}
</div>
<p class="chnote"><button type="button" class="btn needs-js" id="play-all">Play all three</button> <span>Excerpts of 90 seconds each, silent, at reduced resolution. Ideal presentation: all three days at once, side by side.</span></p>
<div class="prose">
<dl class="facts">
<div><dt>Format</dt><dd>Three silent 24-hour videos, 72 hours in total</dd></div>
<div><dt>Fragments</dt><dd>12,343 per day, about 37,000 in total, each held for seven seconds</dd></div>
<div><dt>Made by hand</dt><dd>Every fragment cut by hand and every image file labeled by hand, over more than ten years</dd></div>
<div><dt>Version</dt><dd>1.0, a closed portion of an ongoing collection</dd></div>
<div><dt>Editions</dt><dd>Each day in an edition of 5, and the complete set of all 3 days in an edition of 5, with 2 artist's proofs of each</dd></div>
</dl>
<p><a class="btn" href="${DOSSIER}" target="_blank" rel="noopener">Dossier (PDF)</a></p>
<p>Each is a 24-hour-long silent digital video rendered as a deterministic slideshow of images, each containing a single word or short phrase, for seven seconds each. This dataset was obtained over more than ten years of persistent work. Images are derived from legal, administrative, historical, political, and personal documents by isolating text fragments and saving each as an image file whose filename exactly matches the visible text; filenames function as internal metadata and are not exposed during playback in this form but the process of labeling each manually applied throughout its collection.</p>
<p>The dataset is closed and does not repeat over the course of the 3-day-long work. Image order is intentionally randomized and fixed, with uniform timing producing three 24-hour runtimes; if looped, identical content appears at identical time offsets. Each day includes approximately 12,343 images.</p>
<p>Source documents are not shown intact and identifying context has been removed to eliminate traceability and functional reuse. Any modification to sequence, timing, or content constitutes a different work or version. Full files are available on request.</p>
</div>
<h2>Longer excerpts</h2>
<p class="prose">One 24-minute excerpt of each day, at 1/60 of its full length.</p>
<div class="clips">
${clips}
</div>
</section>
<div class="collage">
<img src="/images/collage-text-1.jpg" alt="Text collage work by Andrew Newell Walther" loading="lazy" decoding="async" oncontextmenu="return false;">
<img src="/images/collage-text-2.jpg" alt="Text collage work by Andrew Newell Walther" loading="lazy" decoding="async" oncontextmenu="return false;">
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
    desc: `${FILM}: three silent 24-hour videos, 72 hours in total, made from about 37,000 text fragments cut and labeled by hand over more than ten years. By Andrew Newell Walther.`,
    path: '/text.html', current: 'text', ogImage: `${BASE}/day1/poster.jpg`, ogWide: false, body, scripts
  }));
  console.log('page text (film)');
}
