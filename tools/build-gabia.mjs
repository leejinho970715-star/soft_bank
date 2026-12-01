import fs from 'node:fs/promises';
import path from 'node:path';

// Gabia hosting has a disk quota and FTP uploads are slow, so this prepares an upload folder
// that holds only the files the published pages actually reference, not the whole assets/ tree.
const output = 'gabia';
const siteRoots = ['assets/', 'renewal/', 'subpages/'];
const rootFiles = new Set(['index.html', 'styles.css', 'app.js', 'intro.js', 'robots.txt', 'sitemap.xml', 'site.webmanifest']);
// Referenced by absolute URL (share previews) or fetched at runtime, so no page links to them.
const always = ['index.html', 'robots.txt', 'sitemap.xml', 'site.webmanifest', 'assets/og-image.jpg', 'assets/logo.png', 'assets/favicon.ico', 'renewal/privacy.html', 'renewal/terms.html'];
const textTypes = new Set(['.html', '.css', '.js', '.svg']);
const external = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

async function exists(file) {
  try { return (await fs.stat(file)).isFile(); } catch { return false; }
}
async function htmlFiles(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, {withFileTypes: true})) {
    const file = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(file));
    else if (entry.name.endsWith('.html')) files.push(file);
  }
  return files;
}
const inSite = file => rootFiles.has(file) || siteRoots.some(root => file.startsWith(root));

// Returns [reference, strict]. Strict references are ones a browser loads for certain, so a missing
// target is reported; other attribute values (data-*) are followed only when they resolve to a file.
function references(file, text) {
  const found = [];
  const extension = path.posix.extname(file);
  const loaded = new Set(['src', 'href', 'poster', 'srcset']);
  if (extension === '.html' || extension === '.svg') {
    for (const match of text.matchAll(/([a-z][a-z0-9:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      const strict = extension === '.html' && loaded.has(match[1].toLowerCase());
      const value = match[2] ?? match[3];
      for (const part of value.split(',')) found.push([part.trim().split(/\s+/)[0], strict]);
    }
  }
  if (extension !== '.js') {
    for (const match of text.matchAll(/url\(\s*['"]?([^)'"]+)/g)) found.push([match[1], extension !== '.svg']);
    for (const match of text.matchAll(/@import\s+(?:url\()?['"]([^'"]+)/g)) found.push([match[1], true]);
  } else {
    for (const match of text.matchAll(/['"`]([^'"`\s$]+\.[a-z0-9]{2,5})['"`]/gi)) found.push([match[1], false]);
  }
  return found;
}

const needed = new Set();
const missing = new Set();
const queue = [...always, ...await htmlFiles('subpages')];
while (queue.length) {
  const file = queue.pop();
  if (needed.has(file)) continue;
  if (!await exists(file)) throw new Error('Missing site file: ' + file);
  needed.add(file);
  if (!textTypes.has(path.posix.extname(file))) continue;
  const text = await fs.readFile(file, 'utf8');
  for (const [raw, strict] of references(file, text)) {
    if (!raw || external.test(raw) || !/[./]/.test(raw)) continue;
    let reference = raw.split(/[?#]/)[0];
    try { reference = decodeURI(reference); } catch { /* not a URL-encoded path; use it as written */ }
    if (!reference || reference.startsWith('/')) continue;
    // Script paths are resolved against the page at runtime; the scripts only name site-root paths.
    const base = file.endsWith('.js') ? '.' : path.posix.dirname(file);
    let target = path.posix.normalize(path.posix.join(base, file.endsWith('.js') ? reference.replace(/^(?:\.\.\/)+/, '') : reference));
    if (target.endsWith('/')) target += 'index.html';
    if (target.startsWith('..') || !inSite(target)) continue;
    if (await exists(target)) queue.push(target);
    else if (strict && /\.[a-z0-9]{2,5}$/i.test(target)) missing.add(`${target} (from ${file})`);
  }
}

await fs.rm(output, {recursive: true, force: true});
let bytes = 0;
for (const file of needed) {
  const destination = path.posix.join(output, file);
  await fs.mkdir(path.posix.dirname(destination), {recursive: true});
  await fs.copyFile(file, destination);
  bytes += (await fs.stat(file)).size;
}
if (missing.size) {
  console.warn(`Warning: ${missing.size} referenced files do not exist:`);
  for (const entry of [...missing].sort()) console.warn('  ' + entry);
}
console.log(`Gabia upload folder prepared in ${output}/: ${needed.size} files, ${(bytes / 1024 / 1024).toFixed(1)} MB.`);
