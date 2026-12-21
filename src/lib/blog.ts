import { getCollection, type CollectionEntry } from 'astro:content'

export const title = "Rachel's Blog | Rachel030219"
export const author = 'Rachel030219'
export const description = 'Where dreams converge | 「让我成为他的光。」'
export const pageSize = 10

const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' })

function article(entry: CollectionEntry<'posts' | 'standalone'>) {
  const { id, data, body } = entry
  return {
    ...data,
    id,
    path: `/articles/${id}/`,
    day: calendar.format(data.date),
    body: body ?? '',
    listed: entry.collection === 'posts',
  }
}

export type Article = ReturnType<typeof article>

export async function posts() {
  const entries = await getCollection('posts')
  return entries.map(article).sort((a, b) => b.date.getTime() - a.date.getTime())
}

// Standalone pages have permanent URLs but never enter the index, search or feed.
export async function standalone() {
  return (await getCollection('standalone')).map(article)
}

// Keep original anchors and tag URLs, including Chinese punctuation and letter case.
export function slug(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'<>,.?/]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function tagPath(name: string) {
  return '/tags/' + slug(name) + '/'
}
