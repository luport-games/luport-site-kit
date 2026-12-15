import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { devlogSchema } from '@luport/site-kit/devlog';

export const collections = {
  devlog: defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/devlog' }),
    schema: devlogSchema,
  }),
};
