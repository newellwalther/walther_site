// Image pipeline: sources -> resized AVIF / WebP / JPEG derivatives in build/out/, plus image-manifest.json.
//
// Where a work's source image comes from (first match wins):
//   1. masters/<kind>/<series>/<work-slug>.<ext>              (full view)
//      masters/<kind>/<series>/<work-slug>-<role>-<n>.<ext>   (n-th shot with that role, e.g. jackpot-detail-1.jpg, jackpot-view-1.jpg)
//   2. the existing file on R2 (the "file" name in the JSON), cached in build/cache/
// To swap in new photos: drop them into masters/ named by slug, then run `npm run images`.
//
// Usage: node images.mjs [--only <series-slug>] [--force]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const force = args.includes('--force');
const EXT = ['jpg', 'jpeg', 'png', 'tif', 'tiff', 'webp'];
const manifestPath = path.join(here, 'image-manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

function widthsFor(srcW, list) {
  const w = list.filter(x => x <= srcW);
  if (!w.length) return [srcW];
  const top = w[w.length - 1];
  if (srcW > top * 1.15 && srcW < list[list.length - 1] && list === cfg.widths) w.push(srcW);
  return w;
}

async function sourceFor(kind, series, work, entry, detailIdx) {
  const stem = entry.role === 'full' ? work.slug : `${work.slug}-${entry.role}-${detailIdx}`;
  const dir = path.join(root, 'masters', kind, series.slug);
  for (const e of EXT) for (const E of [e, e.toUpperCase()]) {
    const p = path.join(dir, `${stem}.${E}`);
    if (fs.existsSync(p)) return { path: p, stem, from: 'masters' };
  }
  const cache = path.join(here, 'cache', kind, entry.file);
  if (!fs.existsSync(cache)) {
    const url = cfg.kinds[kind].legacyBase + encodeURI(entry.file);
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`download failed ${res.status}: ${url}`);
    fs.mkdirSync(path.dirname(cache), { recursive: true });
    fs.writeFileSync(cache, Buffer.from(await res.arrayBuffer()));
  }
  return { path: cache, stem, from: 'r2-cache' };
}

async function processEntry(kind, series, work, entry, detailIdx) {
  const src = await sourceFor(kind, series, work, entry, detailIdx);
  const buf = fs.readFileSync(src.path);
  const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  const meta = await sharp(buf).rotate().metadata();
  const rotated = (meta.orientation || 1) >= 5;
  const W = rotated ? meta.height : meta.width, H = rotated ? meta.width : meta.height;
  const rel = `${series.slug}/${work.slug}`;
  const outDir = path.join(here, 'out', kind, rel);
  fs.mkdirSync(outDir, { recursive: true });
  const widths = widthsFor(W, cfg.widths);
  const jpegWidths = widthsFor(W, cfg.jpegWidths);
  const jobs = [];
  for (const w of widths) for (const f of ['avif', 'webp']) jobs.push([w, f]);
  for (const w of jpegWidths) jobs.push([w, 'jpg']);
  for (const [w, f] of jobs) {
    const out = path.join(outDir, `${src.stem}-${w}-${hash}.${f}`);
    if (fs.existsSync(out) && !force) continue;
    let p = sharp(buf).rotate().resize({ width: w, withoutEnlargement: true });
    if (f === 'avif') p = p.avif({ quality: 50, effort: 4 });
    else if (f === 'webp') p = p.webp({ quality: 78 });
    else p = p.jpeg({ quality: 80, mozjpeg: true });
    await p.toFile(out);
  }
  // Link-preview image (Open Graph): 1200x630, artwork on white, never cropped.
  const ogOut = path.join(outDir, `${src.stem}-og-${hash}.jpg`);
  if (!fs.existsSync(ogOut) || force) {
    await sharp(buf).rotate().resize({ width: 1100, height: 560, fit: 'contain', background: '#ffffff' })
      .extend({ top: 35, bottom: 35, left: 50, right: 50, background: '#ffffff' })
      .flatten({ background: '#ffffff' }).jpeg({ quality: 82, mozjpeg: true }).toFile(ogOut);
  }
  const lq = await sharp(buf).rotate().resize({ width: 24 }).jpeg({ quality: 45 }).toBuffer();
  return { name: src.stem, role: entry.role, hash, width: W, height: H, widths, jpegWidths,
    og: true, lqip: 'data:image/jpeg;base64,' + lq.toString('base64'), source: src.from };
}

async function pool(tasks, n) {
  let i = 0; const res = [];
  await Promise.all(Array.from({ length: n }, async () => { while (i < tasks.length) { const k = i++; res[k] = await tasks[k](); } }));
  return res;
}

let done = 0, total = 0;
const tasks = [];
for (const [kind, k] of Object.entries(cfg.kinds)) {
  const data = JSON.parse(fs.readFileSync(path.resolve(here, k.data), 'utf8'));
  for (const series of data.series) {
    if (only && series.slug !== only) continue;
    for (const work of series.works) {
      total++;
      tasks.push(async () => {
        const n = {}; const images = [];
        for (const entry of work.files) { n[entry.role] = (n[entry.role] || 0) + 1; images.push(await processEntry(kind, series, work, entry, n[entry.role])); }
        manifest[`${kind}/${series.slug}/${work.slug}`] = images;
        process.stdout.write(`\r${++done}/${total} ${series.slug}/${work.slug}                    `);
      });
    }
  }
}
await pool(tasks, 3);
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(manifestPath, JSON.stringify(sorted, null, 1) + '\n');
console.log(`\nDone: ${done} works. Manifest: ${path.relative(root, manifestPath)}`);
