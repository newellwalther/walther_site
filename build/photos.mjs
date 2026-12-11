// Photo walls (willow, childhood): download each original, make AVIF/WebP/JPEG derivatives,
// write build/photos-manifest.json, and with --upload push them to R2 site-general under photos/.
//   node photos.mjs            make derivatives in build/out-photos/
//   node photos.mjs --upload   also upload (skips keys already recorded in build/uploaded-photos.json)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import sharp from 'sharp';

const here = path.dirname(new URL(import.meta.url).pathname);
const OLD = 'https://pub-1a24c863e9654cf59be6136420ba1770.r2.dev/';
const BUCKET = 'site-general';
const outDir = path.join(here, 'out-photos');
const cache = path.join(here, 'cache', 'photos');
const manPath = path.join(here, 'photos-manifest.json');
const recPath = path.join(here, 'uploaded-photos.json');
const WIDTHS = [480, 960, 1600];
fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(cache, { recursive: true });

const srcs = new Set();
for (const p of ['willow', 'childhood']) {
  const html = fs.readFileSync(path.join(here, 'pages', `${p}.html`), 'utf8');
  for (const m of html.matchAll(/src="(https:\/\/pub-1a24c863e9654cf59be6136420ba1770\.r2\.dev\/(?:willow|childhood)\/[^"]+)"/g)) srcs.add(m[1]);
}
const manifest = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : {};
for (const url of srcs) {
  if (manifest[url]) continue;
  const rel = url.slice(OLD.length);
  const cp = path.join(cache, rel.replace(/\//g, '_'));
  if (!fs.existsSync(cp)) {
    const r = await fetch(url, { headers: { 'User-Agent': 'curl/8' } });
    if (!r.ok) { console.error('FAIL', url, r.status); continue; }
    fs.writeFileSync(cp, Buffer.from(await r.arrayBuffer()));
  }
  const buf = fs.readFileSync(cp);
  const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  const meta = await sharp(buf).rotate().metadata();
  const rotated = meta.orientation && meta.orientation >= 5;
  const w0 = rotated ? meta.height : meta.width, h0 = rotated ? meta.width : meta.height;
  const stem = rel.replace(/\.[a-z]+$/i, '');
  const widths = WIDTHS.filter(w => w < w0).concat([Math.min(w0, 1600)]).filter((v, i, a) => a.indexOf(v) === i);
  fs.mkdirSync(path.join(outDir, path.dirname(stem)), { recursive: true });
  for (const w of widths) {
    const base = sharp(buf).rotate().resize({ width: w, withoutEnlargement: true });
    const n = `${stem}-${w}-${hash}`;
    await base.clone().avif({ quality: 50, effort: 4 }).toFile(path.join(outDir, `${n}.avif`));
    await base.clone().webp({ quality: 74 }).toFile(path.join(outDir, `${n}.webp`));
    if (w === 960 || w === widths[widths.length - 1]) await base.clone().jpeg({ quality: 78, mozjpeg: true }).toFile(path.join(outDir, `${n}.jpg`));
  }
  manifest[url] = { stem, hash, w: w0, h: h0, widths };
  console.log('made', stem, `${w0}x${h0}`);
}
// Local originals (not on R2 yet): [manifest key, source file, stem under photos/]. Gallery-style widths, and a small blurred preview for the image viewer.
// The About painting is a flatbed scan with a white margin; CROP trims it to the painting (10px inside the edge), after rotation.
const LOCAL = [['local:about/anw-landscape-2004', path.join(here, 'incoming/anw-landscape-2004.jpg'), 'about/anw-landscape-2004', { left: 138, top: 118, width: 2310, height: 1856 }]];
for (const [key, file, stem, crop] of LOCAL) {
  if (manifest[key] || !fs.existsSync(file)) continue;
  const buf = fs.readFileSync(file);
  const hash = crypto.createHash('sha1').update(buf).update(JSON.stringify(crop || {})).digest('hex').slice(0, 8);
  const src = crop ? await sharp(buf).rotate().extract(crop).toBuffer() : await sharp(buf).rotate().toBuffer();
  const meta = await sharp(src).metadata();
  const w0 = meta.width, h0 = meta.height;
  const widths = [480, 960, 1600, 2400].filter(w => w < w0).concat([Math.min(w0, 2400)]).filter((v, i, a) => a.indexOf(v) === i);
  fs.mkdirSync(path.join(outDir, path.dirname(stem)), { recursive: true });
  for (const w of widths) {
    const base = sharp(src).resize({ width: w, withoutEnlargement: true });
    const n = `${stem}-${w}-${hash}`;
    await base.clone().avif({ quality: 50, effort: 4 }).toFile(path.join(outDir, `${n}.avif`));
    await base.clone().webp({ quality: 74 }).toFile(path.join(outDir, `${n}.webp`));
    if (w === 960 || w === 1600) await base.clone().jpeg({ quality: 78, mozjpeg: true }).toFile(path.join(outDir, `${n}.jpg`));
  }
  const lq = await sharp(src).resize({ width: 24 }).jpeg({ quality: 45 }).toBuffer();
  manifest[key] = { stem, hash, w: w0, h: h0, widths, lqip: 'data:image/jpeg;base64,' + lq.toString('base64') };
  console.log('made', stem, `${w0}x${h0}`, widths.join(','));
}
fs.writeFileSync(manPath, JSON.stringify(manifest, null, 1));

if (process.argv.includes('--upload')) {
  const uploaded = fs.existsSync(recPath) ? JSON.parse(fs.readFileSync(recPath, 'utf8')) : {};
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const TYPES = { avif: 'image/avif', webp: 'image/webp', jpg: 'image/jpeg' };
  const items = walk(outDir).map(f => ({ f, key: `photos/${path.relative(outDir, f)}` })).filter(i => !uploaded[i.key]);
  console.log(items.length, 'files to upload');
  const put = i => new Promise((res, rej) => {
    const p = spawn('npx', ['--yes', 'wrangler', 'r2', 'object', 'put', `${BUCKET}/${i.key}`, '--file', i.f, '--content-type', TYPES[i.f.split('.').pop()], '--cache-control', 'public, max-age=31536000, immutable', '--remote'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = ''; p.stderr.on('data', d => err += d); p.stdout.on('data', d => err += d);
    p.on('close', c => c === 0 ? res() : rej(new Error(i.key + ': ' + err.slice(-200))));
  });
  let n = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (items.length) { const i = items.shift(); try { await put(i); uploaded[i.key] = 1; fs.writeFileSync(recPath, JSON.stringify(uploaded)); process.stdout.write(`\r${++n} uploaded`); } catch (e) { console.error('\nFAILED', e.message); } }
  }));
  console.log('\ndone');
}
