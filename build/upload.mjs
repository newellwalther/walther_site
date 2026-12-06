// Upload build/out/ to R2 with wrangler. Dry run by default: prints what it would send.
//   node upload.mjs            dry run (lists keys, bucket, totals)
//   node upload.mjs --go       upload files not yet recorded in build/uploaded.json
// Derivative names contain a content hash, so a key is never overwritten with different bytes:
// new photos get new keys and old ones stay valid for any cached page.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const here = path.dirname(new URL(import.meta.url).pathname);
const cfg = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));
const go = process.argv.includes('--go');
const recPath = path.join(here, 'uploaded.json');
const uploaded = fs.existsSync(recPath) ? JSON.parse(fs.readFileSync(recPath, 'utf8')) : {};
const TYPES = { avif: 'image/avif', webp: 'image/webp', jpg: 'image/jpeg' };

function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]); }
const items = [];
for (const [kind, k] of Object.entries(cfg.kinds)) {
  const base = path.join(here, 'out', kind);
  if (!fs.existsSync(base)) continue;
  for (const f of walk(base)) {
    const key = `${k.prefix}/${path.relative(base, f)}`;
    const id = `${k.bucket}/${key}`;
    if (!uploaded[id]) items.push({ f, key, bucket: k.bucket, id, size: fs.statSync(f).size });
  }
}
const mb = items.reduce((a, b) => a + b.size, 0) / 1e6;
console.log(`${items.length} files to upload, ${mb.toFixed(1)} MB (${Object.keys(uploaded).length} already done)`);
const byBucket = {}; for (const i of items) byBucket[i.bucket] = (byBucket[i.bucket] || 0) + 1;
console.log('per bucket:', byBucket);
if (!go) { items.slice(0, 15).forEach(i => console.log('  would put', i.id)); console.log('  ...\nDry run only. Re-run with --go to upload.'); process.exit(0); }

function put(i) {
  return new Promise((res, rej) => {
    const ext = i.f.split('.').pop();
    const p = spawn('npx', ['--yes', 'wrangler', 'r2', 'object', 'put', i.id, '--file', i.f, '--content-type', TYPES[ext],
      '--cache-control', 'public, max-age=31536000, immutable', '--remote'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = ''; p.stderr.on('data', d => err += d); p.stdout.on('data', d => err += d);
    p.on('close', c => c === 0 ? res() : rej(new Error(`${i.id}: ${err.slice(-300)}`)));
  });
}
let n = 0, fail = 0;
async function worker() {
  while (items.length) {
    const i = items.shift();
    try { await put(i); uploaded[i.id] = i.size; fs.writeFileSync(recPath, JSON.stringify(uploaded)); process.stdout.write(`\r${++n} uploaded`); }
    catch (e) { fail++; console.error('\nFAILED', e.message); }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
console.log(`\nDone. ${n} uploaded, ${fail} failed.`);
