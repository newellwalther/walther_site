// Checks that the translated-page templates reproduce the English pages when given the English strings.
//   node verify-i18n.mjs
// If this reports a difference, a template in i18n-pages.mjs has drifted from build/pages/<name>.html.
import fs from 'node:fs';
import path from 'node:path';
import { setLang } from './shell.mjs';
import { localizedBody } from './i18n-pages.mjs';

setLang('en');
const here = path.dirname(new URL(import.meta.url).pathname);
const norm = h => h.replace(/^<!--meta .*? -->\n/s, '').replace(/<!--.*?-->/gs, '').replace(/<\/?main[^>]*>/g, '').replace(/<br\s*\/?>/g, '<br>')
  .replace(/(src|href)="(?!https?:|\/|#|mailto:)/g, '$1="/').replace(/ \/>/g, '>').replace(/\s+/g, ' ').replace(/> </g, '><').replace(/> /g, '>').replace(/ </g, '<').trim();
let bad = 0;
for (const name of ['about', 'contact', 'exhibitions', 'video', 'store', 'alaska', 'vietnam', 'hitchhiking', 'writing', 'willow', 'childhood']) {
  const src = fs.readFileSync(path.join(here, 'pages', name + '.html'), 'utf8');
  const a = norm(src), b = norm(localizedBody(name, src.replace(/^<!--meta .*? -->\n/s, '')));
  if (a === b) { console.log('same     ', name); continue; }
  bad++; let i = 0; while (a[i] === b[i]) i++;
  console.log('DIFFERENT', name, '\n  fragment:', a.slice(Math.max(0, i - 60), i + 90), '\n  template:', b.slice(Math.max(0, i - 60), i + 90));
}
process.exit(bad ? 1 : 0);
