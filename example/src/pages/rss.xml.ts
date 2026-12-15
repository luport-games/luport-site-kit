import { getCollection } from 'astro:content';
import { getPosts } from '@luport/site-kit/devlog';
import { devlogFeed } from '@luport/site-kit/rss';

export async function GET(context) {
  return devlogFeed(context, getPosts(await getCollection('devlog'), 'en'), {
    title: 'Example Devlog', base: import.meta.env.BASE_URL, lang: 'en',
  });
}
