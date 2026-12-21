import { posts, standalone } from './blog'

export function escapeXml(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export async function sitemap() {
  const site = new URL(import.meta.env.SITE)
  const items = [...await posts(), ...await standalone()]
  return [site.href, ...items.filter(post => post.sitemap)
    .map(post => new URL(post.path + (post.listed ? '' : 'index.html'), site).href)]
}
