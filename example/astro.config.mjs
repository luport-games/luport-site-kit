import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://example.test',
  base: '/example',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
