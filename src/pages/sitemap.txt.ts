import { sitemap } from '../lib/xml'

export async function GET() {
  return new Response((await sitemap()).join('\n') + '\n')
}
