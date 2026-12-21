import { escapeXml, sitemap } from '../lib/xml'

export async function GET() {
  const urls = (await sitemap()).map(url => `<url><loc>${escapeXml(url)}</loc></url>`)
  return new Response(`<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml' } })
}
