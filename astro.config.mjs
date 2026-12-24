import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'

// Served from GitHub Pages at https://lakshyakumar.github.io/lakshyakumar/
export default defineConfig({
  site: 'https://lakshyakumar.github.io',
  base: '/lakshyakumar',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    shikiConfig: { theme: 'github-light' },
  },
})
