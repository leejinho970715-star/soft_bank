import fs from 'node:fs/promises';

// Shared by apply-seo.mjs and build-redirects.mjs: where the site is published and how each
// address of the live Classic ASP site maps onto a page of the static site.
export const origin = 'https://www.duzon119.co.kr';

const inventory = JSON.parse(await fs.readFile('reference/inventory.json', 'utf8')).filter(page => page.status === 200);
const articles = JSON.parse(await fs.readFile('reference/board-details/index.json', 'utf8'));
// The legal documents are shown in a footer dialog now and have no page of their own.
const withoutPage = new Set(['/company/privacy.asp', '/company/clause.asp']);

/** Live pages that have a static counterpart: {oldPath, file (reference capture), page (new path)}. */
export const pages = inventory.filter(page => !withoutPage.has(page.path)).map(page => ({
  oldPath: page.path,
  file: 'reference/pages/' + page.file,
  page: 'subpages/' + page.path.slice(1).replace(/\.asp$/, '.html'),
}));

/** Board posts: {oldPath (list page), idx, page (new path)}. */
export const posts = articles.map(article => ({
  oldPath: article.path,
  idx: String(article.idx),
  page: `subpages/articles/${article.key}.html`,
}));

/** Old addresses without a capture of their own, pointed at the closest static page. */
export const aliases = new Map([
  ['/', ''],
  ['/Index.asp', ''],
  ['/company/privacy.asp', ''],
  ['/company/clause.asp', ''],
  ['/product/', 'subpages/product/amaranth10/brand.html'],
  ['/product/amaranth10.asp', 'subpages/product/amaranth10/brand.html'],
  ['/customer/', 'subpages/customer/faq.html'],
]);

const byOldPath = new Map(pages.map(entry => [entry.oldPath, entry.page]));

/** New site-relative path ('' is the home page) for an old path, or undefined when unknown. */
export function newPath(oldPath) {
  return byOldPath.get(oldPath) ?? aliases.get(oldPath);
}
