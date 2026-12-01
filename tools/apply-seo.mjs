import fs from 'node:fs/promises';
import path from 'node:path';
import {load} from 'cheerio';
import {origin, pages, newPath} from './site-map.mjs';

// Carries the search-engine elements of the live site over to the static pages: title, description,
// keywords, robots, canonical, Open Graph/Twitter cards, site verification, structured data and the
// analytics loader. Each page takes its values from the capture of its live counterpart in
// reference/, with every address rewritten to the page's new location. Also writes robots.txt and
// sitemap.xml. The block it manages sits between the seo:start and seo:end comments, so it can be
// re-run safely.
const shareImage = {url: `${origin}/assets/og-image.jpg`, width: 1200, height: 630};
const logo = `${origin}/assets/logo.png`;
const maxKeywords = 5; // long keyword lists read as stuffing and carry no ranking weight
const preview = 'subpages/index.html'; // internal overview of the renewed pages
const start = '<!--seo:start-->';
const end = '<!--seo:end-->';

const attribute = value => String(value).replace(/&(?![a-z#0-9]+;)/gi, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pageUrl = page => `${origin}/${page}`;
const headOf = html => html.slice(0, html.search(/<\/head>/i));
function meta(head, name) {
  const tag = head.match(new RegExp(`<meta\\b[^>]*(?:name|property)=["']${name}["'][^>]*>`, 'i'))?.[0];
  return tag?.match(/content="([^"]*)"/i)?.[1] ?? tag?.match(/content='([^']*)'/i)?.[1];
}
const titleOf = head => head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].trim();

// Addresses inside the live structured data point at the old site; move them to the new one.
function liveUrl(url) {
  const {pathname, search} = new URL(url);
  if (pathname === '/images/og_images.jpg') return shareImage.url;
  if (pathname.startsWith('/images/logo')) return logo;
  const target = newPath(pathname);
  if (target === undefined) throw new Error(`No static page for live address ${pathname}${search}`);
  return pageUrl(target);
}
function relocate(value) {
  if (typeof value === 'string') return /^https?:\/\/(?:www\.)?duzon119\.co\.kr(?:\/|$)/.test(value) ? liveUrl(value) : value;
  if (Array.isArray(value)) return value.map(relocate);
  if (value && typeof value === 'object') {
    // The static site has no search page for the WebSite SearchAction to call.
    return Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'potentialAction').map(([key, item]) => [key, relocate(item)]));
  }
  return value;
}
function liveSeo(html) {
  const head = headOf(html);
  const structured = [...head.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map(match => relocate(JSON.parse(match[1])));
  return {
    title: titleOf(head),
    description: meta(head, 'description'),
    keywords: meta(head, 'keywords'),
    robots: meta(head, 'robots'),
    structured,
    site: Object.fromEntries(['theme-color', 'format-detection', 'apple-mobile-web-app-capable', 'apple-mobile-web-app-status-bar-style', 'apple-mobile-web-app-title', 'naver-site-verification', 'google-site-verification'].map(name => [name, meta(head, name)])),
  };
}

const home = liveSeo(await fs.readFile('reference/home.html', 'utf8'));
const company = home.structured.filter(item => ['Organization', 'WebSite'].includes(item['@type']));
const captures = new Map(await Promise.all(pages.map(async entry => [entry.page, liveSeo(await fs.readFile(entry.file, 'utf8'))])));
captures.set('index.html', home);

function seoFor(page, html) {
  const live = captures.get(page);
  if (live) return {...live, type: 'website'};
  const head = headOf(html);
  const own = {title: titleOf(head), robots: home.robots, structured: company, type: 'website'};
  if (page === preview) return {...own, description: home.description, robots: 'noindex, follow'};
  if (page.startsWith('subpages/member/')) return {...captures.get('subpages/member/login.html'), type: 'website'};
  if (page.startsWith('subpages/articles/')) {
    const text = load(html)('#bo_v_con').text().replace(/\s+/g, ' ').trim();
    const plainTitle = own.title.replace(/\s*\|\s*아이원소프트뱅크$/, '');
    const description = text.length > 40 ? text.slice(0, 150).trim() + (text.length > 150 ? '…' : '') : `${plainTitle} — 아이원소프트뱅크 공지 및 자료.`;
    return {...own, description, type: 'article'};
  }
  // Pages added in the renewal (no live counterpart) keep the title and description they were built with.
  return {...own, description: meta(head, 'description') ?? home.description, keywords: meta(head, 'keywords')};
}

function block(page, seo) {
  const canonical = page === 'index.html' ? `${origin}/` : pageUrl(page);
  const root = '../'.repeat(page.split('/').length - 1);
  const keywords = seo.keywords?.split(',').map(word => word.trim()).filter(Boolean).slice(0, maxKeywords).join(',');
  const tags = [
    `<title>${seo.title}</title>`,
    `<meta name="description" content="${attribute(seo.description)}">`,
    keywords ? `<meta name="keywords" content="${attribute(keywords)}">` : '',
    `<meta name="robots" content="${attribute(seo.robots)}">`,
    `<link rel="canonical" href="${canonical}">`,
    `<meta property="og:type" content="${seo.type}">`,
    '<meta property="og:site_name" content="아이원소프트뱅크(주)">',
    '<meta property="og:locale" content="ko_KR">',
    `<meta property="og:title" content="${attribute(seo.title)}">`,
    `<meta property="og:description" content="${attribute(seo.description)}">`,
    `<meta property="og:url" content="${canonical}">`,
    `<meta property="og:image" content="${shareImage.url}">`,
    `<meta property="og:image:width" content="${shareImage.width}">`,
    `<meta property="og:image:height" content="${shareImage.height}">`,
    '<meta property="og:image:alt" content="아이원소프트뱅크 업무환경 구축 서비스">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${attribute(seo.title)}">`,
    `<meta name="twitter:description" content="${attribute(seo.description)}">`,
    `<meta name="twitter:image" content="${shareImage.url}">`,
    ...Object.entries(home.site).filter(([, value]) => value).map(([name, value]) => `<meta name="${name}" content="${attribute(value)}">`),
    `<link rel="manifest" href="${root}site.webmanifest">`,
    ...seo.structured.map(item => `<script type="application/ld+json">${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`),
    `<script src="${root}assets/analytics.js" async></script>`,
  ];
  return start + tags.filter(Boolean).join('') + end;
}

const managed = [
  new RegExp(`${start}[\\s\\S]*?${end}`, 'g'),
  /<title[^>]*>[\s\S]*?<\/title>/gi,
  /<meta\b[^>]*(?:name|property)=["'](?:description|keywords|robots|theme-color|format-detection|naver-site-verification|google-site-verification|apple-mobile-web-app-[a-z-]+|og:[a-z:_]+|twitter:[a-z:_]+)["'][^>]*>/gi,
  /<link\b[^>]*rel=["'](?:canonical|manifest)["'][^>]*>/gi,
];
async function htmlFiles(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, {withFileTypes: true})) {
    const file = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(file));
    else if (entry.name.endsWith('.html')) files.push(file);
  }
  return files;
}

const indexable = [];
let updated = 0;
for (const page of ['index.html', ...(await htmlFiles('subpages')).sort()]) {
  const source = await fs.readFile(page, 'utf8');
  const seo = seoFor(page, source);
  if (!seo.title || !seo.description) throw new Error('Missing title or description: ' + page);
  const split = source.search(/<\/head>/i);
  let head = source.slice(0, split);
  for (const pattern of managed) head = head.replace(pattern, '');
  const viewport = head.match(/<meta\b[^>]*name=["']viewport["'][^>]*>/i);
  if (!viewport) throw new Error('No viewport meta to anchor the SEO block: ' + page);
  const at = viewport.index + viewport[0].length;
  const html = head.slice(0, at) + block(page, seo) + head.slice(at) + source.slice(split);
  if (html !== source) {
    await fs.writeFile(page, html);
    updated++;
  }
  if (!/noindex/.test(seo.robots) && !page.startsWith('subpages/member/')) indexable.push(page === 'index.html' ? `${origin}/` : pageUrl(page));
}

await fs.writeFile('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + indexable.map(url => `  <url><loc>${url}</loc></url>`).join('\n') + '\n</urlset>\n');
await fs.writeFile('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`SEO: ${updated} pages updated; sitemap lists ${indexable.length} pages for ${origin}.`);
