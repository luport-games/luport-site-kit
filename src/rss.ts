import rss from '@astrojs/rss';
import type { Post } from './devlog.ts';
import { ui, withBase, langPath, type Lang } from './i18n.ts';

export interface FeedOptions {
  title: string;
  /** Astro `base` of the site, e.g. "/slow-giant" (links in the feed include it) */
  base: string;
  /** feed language; required so German feeds never silently fall back to English */
  lang: Lang;
  description?: string;
}

/** Build the RSS Response for a devlog. `context` is the Astro APIContext (needs `site`). */
export function devlogFeed(context: { site?: URL | string }, posts: Post[], opts: FeedOptions) {
  const lang = opts.lang;
  if (lang !== 'en' && lang !== 'de') throw new Error("devlogFeed: option 'lang' is required ('en' | 'de')");
  return rss({
    title: opts.title,
    description: opts.description ?? opts.title,
    // @astrojs/rss uses `site` as the channel <link>, so pass the devlog page of this
    // site/language; item links are root-relative paths and resolve against its origin.
    site: new URL(withBase(opts.base, langPath(lang, '/devlog/')), context.site as URL | string).href,
    customData: `<language>${lang}</language>`,
    items: posts
      .filter((p) => !p.data.draft)
      .map((p) => ({
        title: p.fallback ? `${p.data.title} ${ui.en.english}` : p.data.title,
        pubDate: p.data.date,
        description: p.data.summary,
        link: withBase(opts.base, langPath(lang, `/devlog/${p.slug}/`)),
      })),
  });
}
