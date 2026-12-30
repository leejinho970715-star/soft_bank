import fs from 'node:fs/promises';
import path from 'node:path';
import {origin, serverAddress} from './site-map.mjs';

// Gabia hosting has a disk quota and FTP uploads are slow, so this prepares an upload folder
// that holds only the files the published pages actually reference, not the whole assets/ tree.
//
// Boards, FAQ and member pages stay on the Classic ASP server (see keptOnServer in site-map.mjs):
// their static copies are left out and every link to them is pointed at the server's address.
// Only the copies in the upload folder are rewritten; the source pages keep their own links.
//
//   node tools/build-gabia.mjs          files for the web root
//   node tools/build-gabia.mjs --test   files for a test folder: hidden from search, no statistics
const test = process.argv.includes('--test');
const output = 'gabia';
const siteRoots = ['assets/', 'renewal/', 'subpages/'];
const rootFiles = new Set(['index.html', 'styles.css', 'app.js', 'intro.js', 'robots.txt', 'sitemap.xml', 'site.webmanifest']);
// Referenced by absolute URL (share previews) or fetched at runtime, so no page links to them.
// robots.txt, sitemap.xml and site.webmanifest already exist on the server with their own crawler
// rules, so they are never uploaded over it; a test folder needs its own manifest.
const always = ['index.html', ...(test ? ['site.webmanifest'] : []), 'assets/og-image.jpg', 'assets/logo.png', 'assets/logo-footer.png', 'assets/favicon.ico', 'renewal/privacy.html', 'renewal/terms.html'];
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
// The page list is a preview aid, and the sign-up form only works behind the ASP agreement page.
const neverUploaded = new Set(['subpages/index.html', 'subpages/member/join.html']);
const serverOwned = new Set(['robots.txt', 'sitemap.xml', ...(test ? [] : ['site.webmanifest'])]);

// Points links at the ASP server where the page stays there, and adjusts pages for a test folder.
function prepare(file, text) {
  const extension = path.posix.extname(file);
  if (test && file === 'assets/analytics.js') return '// Visitor statistics are off in the test folder.\n';
  if (extension === '.html') {
    const toServer = (reference, base) => {
      const [, address, hash = ''] = reference.match(/^([^?#]*)(?:\?[^#]*)?(#.*)?$/s);
      const target = serverAddress.get(path.posix.normalize(path.posix.join(base, address)));
      return target && target.replaceAll('&', '&amp;') + hash;
    };
    text = text.replace(/(\shref=)"([^"]+)"/g, (match, name, value) => {
      if (external.test(value) || value.startsWith('/')) return match;
      const target = toServer(value, path.posix.dirname(file));
      return target ? `${name}"${target}"` : match;
    });
    if (test) {
      text = text.replace(/\s*<meta name="robots"[^>]*>/gi, '').replace(/<head([^>]*)>/i, '<head$1><meta name="robots" content="noindex,nofollow">');
    }
  } else if (extension === '.js') {
    text = text.replace(/(['"`])(subpages\/[^'"`\s]+\.html)\1/g, (match, quote, page) => serverAddress.has(page) ? quote + serverAddress.get(page) + quote : match);
  }
  // Structured data and share previews name pages by their full address.
  return text.replace(/https:\/\/www\.duzon119\.co\.kr\/(subpages\/[^"'\s<>?#]+\.html)/g, (match, page) => serverAddress.has(page) ? origin + serverAddress.get(page) : match);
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

const needed = new Map();
const missing = new Set();
const leftOut = file => serverAddress.has(file) || neverUploaded.has(file) || serverOwned.has(file);
const queue = [...always, ...(await htmlFiles('subpages')).filter(file => !leftOut(file))];
while (queue.length) {
  const file = queue.pop();
  if (needed.has(file)) continue;
  if (!await exists(file)) throw new Error('Missing site file: ' + file);
  needed.set(file, null);
  if (!textTypes.has(path.posix.extname(file))) continue;
  const source = await fs.readFile(file, 'utf8');
  const text = prepare(file, source);
  if (text !== source) needed.set(file, text);
  for (const [raw, strict] of references(file, text)) {
    if (!raw || external.test(raw) || !/[./]/.test(raw)) continue;
    let reference = raw.split(/[?#]/)[0];
    try { reference = decodeURI(reference); } catch { /* not a URL-encoded path; use it as written */ }
    if (!reference || reference.startsWith('/')) continue;
    // Script paths are resolved against the page at runtime; the scripts only name site-root paths.
    const base = file.endsWith('.js') ? '.' : path.posix.dirname(file);
    let target = path.posix.normalize(path.posix.join(base, file.endsWith('.js') ? reference.replace(/^(?:\.\.\/)+/, '') : reference));
    if (target.endsWith('/')) target += 'index.html';
    if (target.startsWith('..') || !inSite(target) || serverOwned.has(target)) continue;
    if (leftOut(target)) throw new Error(`${file} still links to ${target}, which is not uploaded`);
    if (await exists(target)) queue.push(target);
    else if (strict && /\.[a-z0-9]{2,5}$/i.test(target)) missing.add(`${target} (from ${file})`);
  }
}

await fs.rm(output, {recursive: true, force: true});
let bytes = 0;
for (const [file, text] of needed) {
  const destination = path.posix.join(output, file);
  await fs.mkdir(path.posix.dirname(destination), {recursive: true});
  if (text === null) await fs.copyFile(file, destination);
  else await fs.writeFile(destination, text);
  bytes += (await fs.stat(destination)).size;
}
if (missing.size) {
  console.warn(`Warning: ${missing.size} referenced files do not exist:`);
  for (const entry of [...missing].sort()) console.warn('  ' + entry);
}
console.log(`Gabia upload folder (${test ? 'test' : 'live'}) prepared in ${output}/: ${needed.size} files, ${(bytes / 1024 / 1024).toFixed(1)} MB.`);
