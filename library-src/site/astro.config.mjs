import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://saiharshilk.github.io',
  base: '/ai-ethics-course/library',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
