import { z } from 'astro/zod';
import type { Lang } from './i18n.ts';

/** Frontmatter schema for devlog posts (use as `schema` of a content collection). */
export const devlogSchema = z.object({
  title: z.string(),
  date: z.coerce.date(),
  summary: z.string(),
  /** file name inside public/media/devlog/<slug>/ - no path, no URL */
  cover: z.string().regex(/^[^/\\:]+$/, 'cover must be a bare file name (no "/" and no ":")').refine((v) => !v.startsWith('..'), 'invalid file name').optional(),
  coverAlt: z.string().optional(),
  draft: z.boolean().default(false),
  wip: z.boolean().default(false),
});

export type DevlogData = z.infer<typeof devlogSchema>;

/** Minimal shape of a content-collection entry: id is "<lang>/<slug>". */
export interface DevlogEntry {
  id: string;
  data: DevlogData;
}

export interface Post {
  slug: string;
  /** language of the content actually shown (differs from the requested one on fallback) */
  lang: Lang;
  /** true when a DE page shows the English text because no published DE post exists */
  fallback: boolean;
  id: string;
  data: DevlogData;
  entry: DevlogEntry;
}

function split(id: string): { lang: Lang; slug: string } | null {
  const i = id.indexOf('/');
  if (i < 0) return null;
  const lang = id.slice(0, i);
  if (lang !== 'en' && lang !== 'de') return null;
  return { lang, slug: id.slice(i + 1).replace(/\.(md|mdx)$/, '') };
}

/**
 * Published posts for a language, newest first. Drafts never appear: `draft: true` in any
 * language file hides the whole slug in all languages.
 * For 'de', a missing German post falls back to the English one, `fallback: true`.
 */
export function getPosts(entries: DevlogEntry[], lang: Lang): Post[] {
  const published = new Map<string, Post>();
  const bySlug = new Map<string, Partial<Record<Lang, Post>>>();
  // a draft in ANY language hides the slug in every language
  const draftSlugs = new Set<string>();
  for (const entry of entries) {
    const parts = split(entry.id);
    if (parts && entry.data.draft) draftSlugs.add(parts.slug);
  }
  for (const entry of entries) {
    const parts = split(entry.id);
    if (!parts || draftSlugs.has(parts.slug)) continue;
    const slot = bySlug.get(parts.slug) ?? {};
    slot[parts.lang] = { slug: parts.slug, lang: parts.lang, fallback: false, id: entry.id, data: entry.data, entry };
    bySlug.set(parts.slug, slot);
  }
  for (const [slug, slot] of bySlug) {
    const own = slot[lang];
    if (own) published.set(slug, own);
    else if (lang === 'de' && slot.en) published.set(slug, { ...slot.en, fallback: true });
  }
  return [...published.values()].sort(
    (a, b) => +b.data.date - +a.data.date || a.slug.localeCompare(b.slug),
  );
}
