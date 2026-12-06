// Film excerpts: cut short silent 720p excerpts from the masters, burn in a faint corner mark, write HLS to film-out/.
//   node film.mjs            encode all three days
//   node film.mjs --upload   upload film-out/ to R2 (site-general, under film/excerpts/)
// Masters are never copied anywhere. Only these 90-second excerpts are ever published.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync, spawn } from 'node:child_process';
import sharp from 'sharp';

const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here, 'film-out');
const DBX = path.join(os.homedir(), "Dropbox/Andrew Newell Walther's Super-Feature Text Movie/day 2 video original");
const DAYS = [
  { day: 1, src: path.join(os.homedir(), 'Downloads/day1anw.mp4'), start: 3600 },
  // Day 2: the full file is online-only in Dropbox, so the 24-minute cut is used for now.
  { day: 2, src: path.join(DBX, 'TEXT DAY 2_24 minutes_20260125.mp4'), start: 120 },
  { day: 3, src: path.join(os.homedir(), 'Downloads/day3anw.mp4'), start: 3600 },
];
const LEN = 90;

if (process.argv.includes('--upload')) {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const files = walk(out).filter(f => /\.(m3u8|ts|jpg)$/.test(f));
  const T = { m3u8: 'application/vnd.apple.mpegurl', ts: 'video/mp2t', jpg: 'image/jpeg' };
  let n = 0;
  const q = [...files];
  const worker = async () => { while (q.length) { const f = q.shift(); const key = `site-general/film/excerpts/${path.relative(out, f)}`; const ext = f.split('.').pop();
    await new Promise((res, rej) => spawn('npx', ['--yes', 'wrangler', 'r2', 'object', 'put', key, '--file', f, '--content-type', T[ext], '--cache-control', ext === 'm3u8' ? 'public, max-age=3600' : 'public, max-age=31536000, immutable', '--remote'], { stdio: 'ignore' }).on('close', c => c ? rej(new Error(key)) : res()));
    process.stdout.write(`\r${++n}/${files.length}`); } };
  await Promise.all([worker(), worker(), worker(), worker()]); console.log('\nuploaded'); process.exit(0);
}

// faint corner mark as a transparent PNG (this ffmpeg build has no text filter)
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><text x="1256" y="700" text-anchor="end" font-family="Georgia, serif" font-size="22" fill="#ffffff" fill-opacity="0.38">Andrew Newell Walther</text></svg>`;
fs.mkdirSync(out, { recursive: true });
const wm = path.join(out, 'mark.png'); await sharp(Buffer.from(svg)).png().toFile(wm);

for (const d of DAYS) {
  const dir = path.join(out, `day${d.day}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const fc = '[0:v]scale=1280:720,format=yuv420p[v];[v][1:v]overlay=0:0[o]';
  let r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(d.start), '-t', String(LEN), '-i', d.src, '-i', wm, '-filter_complex', fc, '-map', '[o]', '-an',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-r', '25', '-g', '100', '-keyint_min', '100', '-sc_threshold', '0', '-movflags', '+faststart',
    '-f', 'hls', '-hls_time', '4', '-hls_playlist_type', 'vod', '-hls_segment_filename', path.join(dir, 'seg_%03d.ts'), path.join(dir, 'index.m3u8')], { stdio: 'inherit' });
  if (r.status) throw new Error('encode failed day ' + d.day);
  r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(d.start + 10), '-i', d.src, '-i', wm, '-filter_complex', '[0:v]scale=1280:720,format=yuv420p[v];[v][1:v]overlay=0:0', '-frames:v', '1', '-q:v', '3', path.join(dir, 'poster.jpg')], { stdio: 'inherit' });
  const size = fs.readdirSync(dir).reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0);
  console.log(`day ${d.day}: ${(size / 1e6).toFixed(2)} MB`);
}
