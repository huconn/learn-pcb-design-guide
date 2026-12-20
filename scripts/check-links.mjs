#!/usr/bin/env node
// Post-build link check: every internal href/src in the built HTML must carry
// the base path and resolve to a file in dist, and every #fragment must match
// an id on the target page. Run after `npm run build`.
//
//   BASE_PATH=/pcb node scripts/check-links.mjs
import fs from 'node:fs';
import path from 'node:path';

const base = process.env.BASE_PATH ?? '/pcb';
const root = path.join('dist', base.replace(/^\//, ''));

if (!fs.existsSync(root)) {
  console.error(`[check-links] ${root} not found — run \`npm run build\` first.`);
  process.exit(2);
}

const SKIP_DIRS = new Set(['pagefind', '_astro']);
const pages = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(p);
    } else if (p.endsWith('.html')) {
      pages.push(p);
    }
  }
})(root);

// Scripts and inline SVG text can contain attribute-looking strings; only real markup counts.
const stripScripts = (html) => html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
const html = new Map(pages.map((p) => [p, stripScripts(fs.readFileSync(p, 'utf8'))]));
const ids = new Map(
  [...html].map(([p, h]) => [p, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]),
);

function resolve(urlPath) {
  const rel = decodeURI(urlPath.slice(base.length));
  return [path.join(root, rel), path.join(root, rel, 'index.html'), `${path.join(root, rel)}.html`]
    .find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
}

const problems = [];
for (const [page, h] of html) {
  const where = path.relative(root, page);
  for (const [, url] of h.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) continue; // external / mailto / data
    const [urlPath, hash] = url.split('#');
    let target = page;
    if (urlPath) {
      if (!urlPath.startsWith('/')) continue; // relative asset emitted by the bundler
      if (urlPath !== base && !urlPath.startsWith(`${base}/`)) {
        problems.push(`${where}: "${url}" is missing the ${base} base path`);
        continue;
      }
      target = resolve(urlPath);
      if (!target) {
        problems.push(`${where}: "${url}" does not resolve to a file`);
        continue;
      }
    }
    if (hash && target.endsWith('.html') && !ids.get(target)?.has(decodeURIComponent(hash))) {
      problems.push(`${where}: "${url}" — no element with id "${hash}" on the target page`);
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n[check-links] ${problems.length} broken link(s) across ${pages.length} pages.`);
  process.exit(1);
}
console.log(`[check-links] OK — ${pages.length} pages, no broken internal links.`);
