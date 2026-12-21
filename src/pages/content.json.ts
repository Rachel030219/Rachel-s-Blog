import { posts, tagPath, slug } from '../lib/blog'
import { markdown } from '../lib/markdown'

export async function GET() {
  return Response.json((await posts()).map(post => ({
    title: post.title,
    path: post.path.slice(1),
    date: post.date,
    text: markdown(post).text,
    tags: post.tags.map(name => ({
      name, slug: slug(name), permalink: new URL(tagPath(name), import.meta.env.SITE).href,
    })),
  })))
}
