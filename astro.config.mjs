import { defineConfig } from 'astro/config'
import { blogFonts } from './scripts/fonts.mjs'

export default defineConfig({
  site: 'https://blog.rachelt.one',
  output: 'static',
  trailingSlash: 'always',
  integrations: [blogFonts()],
})
