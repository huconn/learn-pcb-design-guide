import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { TOPICS, CATEGORIES, PAGE_SEQUENCE, adjacentPages, topicHref } from '../src/lib/content/topics';
import { RELEASES, SITE_VERSION } from '../src/lib/version';

const pagesDir = path.resolve(__dirname, '../src/pages');
const pageFileFor = (href: string) => {
  const rel = href.replace(/^\/pcb\/?/, '');
  return ['.mdx', '.astro', '/index.mdx', '/index.astro']
    .map((ext) => path.join(pagesDir, rel + ext))
    .find((p) => fs.existsSync(p));
};

describe('topic registry', () => {
  it('slugs are unique', () => {
    const slugs = TOPICS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('every topic appears in exactly one sidebar category', () => {
    const inSidebar = CATEGORIES.flatMap((c) => c.topics.map((t) => t.slug)).sort();
    expect(inSidebar).toEqual(TOPICS.map((t) => t.slug).sort());
  });

  it('every published page href has a source file and carries the /pcb base', () => {
    for (const p of PAGE_SEQUENCE) {
      expect(p.href, p.href).toMatch(/^\/pcb\//);
      expect(pageFileFor(p.href), `no page file for ${p.href}`).toBeTruthy();
    }
  });

  it('subpage hrefs live under their topic slug', () => {
    for (const t of TOPICS) {
      for (const sp of t.subpages ?? []) {
        expect(sp.href.startsWith(`/pcb/${t.slug}`), sp.href).toBe(true);
      }
    }
  });

  it('topicHref points at the first subpage when there is one', () => {
    for (const t of TOPICS) {
      expect(topicHref(t)).toBe(t.subpages?.[0]?.href ?? `/pcb/${t.slug}`);
    }
  });
});

describe('prev / next navigation', () => {
  it('walks the whole sequence without gaps', () => {
    PAGE_SEQUENCE.forEach((p, i) => {
      const { prev, next } = adjacentPages(p.topicSlug, p.subSlug);
      expect(prev).toBe(PAGE_SEQUENCE[i - 1]);
      expect(next).toBe(PAGE_SEQUENCE[i + 1]);
    });
  });

  it('basics leads to the lab of the same topic', () => {
    const { next } = adjacentPages('decoupling-capacitor', 'basics');
    expect(next).toMatchObject({ topicSlug: 'decoupling-capacitor', subSlug: 'lab' });
  });

  it('unknown pages have no neighbours', () => {
    expect(adjacentPages('nope')).toEqual({});
  });
});

describe('versioning', () => {
  it('releases are newest-first with ISO dates', () => {
    const dates = RELEASES.map((r) => r.date);
    for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(SITE_VERSION).toBe(RELEASES[0].version);
  });

  it('CHANGELOG.md mirrors src/lib/version.ts', () => {
    const md = fs.readFileSync(path.resolve(__dirname, '../CHANGELOG.md'), 'utf8');
    const inMd = [...md.matchAll(/^## \[(\d+\.\d+\.\d+)\] — (\d{4}-\d{2}-\d{2})/gm)].map((m) => `${m[1]} ${m[2]}`);
    expect(inMd).toEqual(RELEASES.map((r) => `${r.version} ${r.date}`));
  });
});
