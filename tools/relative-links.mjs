import fs from 'node:fs/promises';
import path from 'node:path';

// Root-absolute links (/subpages/..., /assets/...) only resolve when the site is served from a
// domain root. Rewrite them relative to each page so every page stays connected when the site
// is opened from a sub-path (GitHub Pages project sites) or straight from disk (file://).
const roots = ['subpages', 'assets', 'renewal'];
const pattern = new RegExp(`\\b(href|src|poster)="/((?:${roots.join('|')})/[^"]*)"`, 'g');

async function htmlFiles(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, {withFileTypes: true})) {
    const file = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(file));
    else if (entry.name.endsWith('.html')) files.push(file);
  }
  return files;
}

let updated = 0;
let links = 0;
for (const file of ['index.html', ...await htmlFiles('subpages')]) {
  const source = await fs.readFile(file, 'utf8');
  const html = source.replace(pattern, (match, attribute, target) => {
    links++;
    return `${attribute}="${path.posix.relative(path.posix.dirname(file), target)}"`;
  });
  if (html !== source) {
    await fs.writeFile(file, html);
    updated++;
  }
}

// The home page (site root) is the only consumer of the news data.
const newsFile = 'assets/news-data.js';
const news = await fs.readFile(newsFile, 'utf8');
const relativeNews = news.replace(new RegExp(`"/((?:${roots.join('|')})/)`, 'g'), '"$1');
if (relativeNews !== news) await fs.writeFile(newsFile, relativeNews);

const remaining = [];
for (const file of ['index.html', ...await htmlFiles('subpages')]) {
  if (pattern.test(await fs.readFile(file, 'utf8'))) remaining.push(file);
  pattern.lastIndex = 0;
}
if (remaining.length) throw new Error('Root-absolute links remain: ' + remaining.join(', '));
console.log(`Relative links: ${links} links rewritten in ${updated} pages.`);
