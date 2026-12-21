const { createHash } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { text } = require('node:stream/consumers')
const { parseDocument, DomUtils } = require('htmlparser2')
const subsetFont = require('subset-font')

const han = readFileSync(require.resolve('@fontpkg/clear-han-serif/屏显臻宋.ttf'))
const newsreader = readFileSync(require.resolve('@fontsource/newsreader/files/newsreader-latin-400-normal.woff2'))

// Reuse identical subsets across pages and incremental Hexo builds.
const subsets = new Map()
async function hanFont(content) {
  const chars = [...new Set(content.replace(/[\u0000-\u00ff\ufe0f]/g, ''))].sort().join('')
  if (!chars) return

  if (!subsets.has(chars)) {
    const data = await subsetFont(han, chars, {
      targetFormat: 'woff2',
      preserveNameIds: [0, 13, 14],
      keepFeatures: [],
      noHinting: true
    })
    const hash = createHash('sha256').update(data).digest('hex').slice(0, 16)
    subsets.set(chars, { path: 'font/clear-han-' + hash + '.woff2', data })
  }
  const { path, data } = subsets.get(chars)
  hexo.route.set(path, data)
  return '/' + path
}

function face(name, url) {
  return url ? `@font-face{font-family:"${name}";src:url("${url}") format("woff2");font-weight:400;font-display:swap}` : ''
}

hexo.extend.filter.register('after_generate', async () => {
  const { route } = hexo
  route.set('font/newsreader-latin-400.woff2', newsreader)

  // Search results are inserted later by tokinew.js. Only fetch their font on use.
  const titles = hexo.locals.get('posts').map(post => post.title).join('')
  const searchFace = face('Clear Han Titles', await hanFont(titles))

  // Render each route once, including navigation and excerpts, before Hexo writes it.
  for (const path of route.list().filter(path => path.endsWith('.html'))) {
    const html = await text(route.get(path))
    const body = DomUtils.findOne(node => node.name === 'body', parseDocument(html).children)
    if (!body) continue

    const url = await hanFont(DomUtils.innerText(body))
    const preload = url ? `<link rel="preload" as="font" type="font/woff2" href="${url}" crossorigin>` : ''
    const css = face('Clear Han Serif', url) + searchFace
    route.set(path, html.replace('</head>', `${preload}<style>${css}</style></head>`))
  }
})
