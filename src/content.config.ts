import { defineCollection } from 'astro:content'
import { parseFrontmatter } from 'astro/markdown'
import { readdir, readFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'astro/zod'

// The original posts use wall-clock dates in Shanghai without a UTC offset.
const date = z.union([z.string(), z.date()]).transform(value => {
  const raw = value instanceof Date ? value.toISOString().slice(0, 19) : value.trim()
  const iso = raw.replace(' ', 'T')
  return new Date(/(Z|[+-]\d\d:\d\d)$/.test(iso) ? iso : iso + '+08:00')
}).pipe(z.date())

function articles(base: string) {
  return defineCollection({
    // Images live in public/articles/<id>/, not beside the Markdown source.
    // Read the original body without importing relative URLs as Vite modules.
    loader: {
      name: 'article-markdown',
      async load({ store, config, watcher, parseData }) {
        const directory = resolve(fileURLToPath(config.root), base)
        async function sync(file: string) {
          if (dirname(file) !== directory || !file.endsWith('.md')) return
          const id = basename(file, '.md')
          const { frontmatter, content } = parseFrontmatter(await readFile(file, 'utf8'))
          const data = await parseData({ id, data: frontmatter, filePath: file })
          store.set({ id, data, body: content, filePath: relative(fileURLToPath(config.root), file) })
        }
        store.clear()
        for (const file of await readdir(directory)) await sync(join(directory, file))
        watcher?.add(directory)
        watcher?.on('add', sync).on('change', sync).on('unlink', file => {
          if (dirname(file) === directory && file.endsWith('.md')) store.delete(basename(file, '.md'))
        })
      },
    },
    schema: z.object({
      title: z.string(),
      date,
      tags: z.union([z.string(), z.array(z.string())]).default([]).transform(tags => [tags].flat()),
      sitemap: z.boolean().default(true),
    }),
  })
}

export const collections = {
  posts: articles('./src/content/posts'),
  standalone: articles('./src/content/standalone'),
}
