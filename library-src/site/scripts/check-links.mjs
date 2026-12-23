// Checks every internal link, asset and #anchor in dist/ under the host's base path.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = '/ai-ethics-course/library';
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const pages = walk(dist).filter((f) => f.endsWith('.html'));
const problems = new Set();
let checked = 0;

for (const page of pages) {
  const source = readFileSync(page, 'utf8');
  const json = source.match(/id="search-index">([\s\S]*?)<\/script>/);
  const html = source.replace(/<script type="application\/json"[\s\S]*?<\/script>/, '');
  const links = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  links.push(...[...html.matchAll(/url\((\/[^)'"]+)\)/g)].map((m) => m[1]));
  if (json) links.push(...JSON.parse(json[1]).map((e) => e.url));
  for (const link of links) {
    if (/^(https?:|mailto:|data:)/.test(link)) continue;
    checked++;
    const [path, hash] = link.split('#');
    let file = page;
    if (path) {
      if (!path.startsWith(`${base}/`)) { problems.add(`${relative(dist, page)}: outside base path: ${link}`); continue; }
      file = join(dist, decodeURIComponent(path.slice(base.length)));
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file)) { problems.add(`${relative(dist, page)}: missing ${link}`); continue; }
    }
    if (hash && file.endsWith('.html') && !readFileSync(file, 'utf8').includes(`id="${hash}"`)) problems.add(`${relative(dist, page)}: no anchor ${link}`);
  }
}
console.log(`${pages.length} pages, ${checked} internal links checked, ${problems.size} problems`);
if (problems.size) { console.log([...problems].join('\n')); process.exit(1); }
