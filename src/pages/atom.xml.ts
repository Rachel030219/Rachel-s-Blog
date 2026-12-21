import { author, posts, title, tagPath } from '../lib/blog'
import { markdown } from '../lib/markdown'
import { escapeXml as xml } from '../lib/xml'

export async function GET() {
  const site = new URL(import.meta.env.SITE)
  const items = (await posts()).slice(0, 20)
  const entries = items.map(post => {
    const url = new URL(post.path, site).href
    const { html, summary } = markdown(post)
    return `<entry>
    <title>${xml(post.title)}</title><id>${xml(url)}</id>
    <link rel="alternate" href="${xml(url)}"/>
    <published>${post.date.toISOString()}</published><updated>${post.date.toISOString()}</updated>
    ${post.tags.map(tag => `<category term="${xml(tag)}" scheme="${new URL(tagPath(tag),site).href}"/>`).join('')}
    <summary>${xml(summary)}</summary>
    <content type="html" xml:base="${xml(url)}">${xml(html)}</content>
  </entry>`
  })
  return new Response(`<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${xml(title)}</title><subtitle>Where dreams converge</subtitle>
  <author><name>${author}</name></author><id>${site.href}</id>
  <link href="${site.href}" rel="alternate"/><link href="${site.href}atom.xml" rel="self"/>
  <updated>${items[0].date.toISOString()}</updated>
  ${entries.join('\n')}
</feed>`, { headers: { 'Content-Type': 'application/atom+xml' } })
}
