import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { glob, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { DomUtils, parseDocument } from 'htmlparser2'
import subsetFont from 'subset-font'

const require = createRequire(import.meta.url)
const noto = style => require.resolve(`@expo-google-fonts/noto-serif-sc/${style}/NotoSerifSC_${style}.ttf`)
const gentium = weight => require.resolve(`@fontsource/gentium-book-basic/files/gentium-book-basic-latin-${weight}-normal.woff2`)
const fonts = {
  text: ['Clear Han Serif', 400, require.resolve('@fontpkg/clear-han-serif/屏显臻宋.ttf')],
  news: ['Newsreader', 400, require.resolve('@fontsource/newsreader/files/newsreader-latin-400-normal.woff2')],
  ui: ['Noto Serif SC', 400, noto('400Regular')],
  title: ['Noto Serif SC', 900, noto('900Black')],
  pager: ['Noto Serif SC', 700, noto('700Bold')],
  search: ['Noto Search', 400, noto('400Regular')],
  latin: ['Gentium Book Basic', 400, gentium(400)],
  bold: ['Gentium Book Basic', 700, gentium(700)],
}

function face(key, url) {
  const [family, weight] = fonts[key]
  return `@font-face{font-family:"${family}";src:url("${url}");font-weight:${weight};font-display:swap}`
}

// Collect text from the actual rendered nodes, keeping article text out of the UI subsets.
function pageText(html) {
  const body = DomUtils.findOne(node => node.name === 'body', parseDocument(html).children)
  function take(parent, name) {
    const nodes = DomUtils.findAll(node => node.attribs.class?.split(' ').includes(name), parent.children)
    nodes.forEach(DomUtils.removeElement)
    return DomUtils.innerText(nodes)
  }
  take(body, 'header')
  DomUtils.findAll(node => ['code', 'pre'].includes(node.name), body.children).forEach(DomUtils.removeElement)
  const text = take(body, 'content')
  const pageNav = take(body, 'page-nav')
  const cards = DomUtils.findAll(node => node.name === 'article', body.children)
  const titles = cards.map(card => take(card, 'title')).join('')
  return { text, titles, pageNav, ui: DomUtils.innerText(body) }
}

async function buildFonts(dir) {
  const sources = new Map()
  const files = new Map()
  async function add(key, content) {
    if (content === '') return ''
    const chars = [...new Set(content)].sort().join('')
    const source = fonts[key][2]
    if (!sources.has(source)) sources.set(source, await readFile(source))
    const id = key + ':' + chars
    if (!files.has(id)) {
      const original = sources.get(source)
      const buffer = content === undefined ? original : await subsetFont(original, chars, {
        targetFormat: 'woff2', preserveNameIds: [0, 13, 14], noHinting: true,
        ...(key === 'latin' || key === 'bold' ? {} : { keepFeatures: [] }),
      })
      const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 12)
      const url = `/font/${key}-${hash}.woff2`
      await writeFile(join(dir, url), buffer)
      files.set(id, face(key, url))
    }
    return files.get(id)
  }

  const cjk = text => text.replace(/[\u0000-\u00ff\ufe0f]/g, '')
  const search = JSON.parse(await readFile(join(dir, 'content.json'), 'utf8'))
  const results = search.map(post => post.title).join('') + '搜索中…没有找到相关文章。加载失败，请重试。'
  const latin = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~©«»·—…'
  const common = await add('latin', latin) + await add('search', cjk(results))
  const bold = await add('bold', latin)
  const news = await add('news')

  for await (const path of glob('**/*.html', { cwd: dir })) {
    const file = join(dir, path)
    const html = await readFile(file, 'utf8')
    const { text, titles, pageNav, ui } = pageText(html)
    let css = common + await add('ui', cjk(ui))
    if (titles || pageNav) css += bold
    if (titles) css += await add('title', cjk(titles))
    if (pageNav) css += await add('pager', cjk(pageNav))
    if (text) css += news + await add('text', cjk(text))
    await writeFile(file, html.replace('</head>', `<style>${css}</style></head>`))
  }
}

// Serve source fonts only on the local development server. Production receives WOFF2 subsets.
function serveFonts({ server }) {
  server.middlewares.use('/font', async (request, response, next) => {
    const path = request.url?.split('?')[0]
    if (path === '/development.css') {
      response.setHeader('Content-Type', 'text/css')
      return response.end(Object.keys(fonts).map(key => face(key, '/font/dev-' + key)).join(''))
    }
    const key = path?.match(/^\/dev-(\w+)$/)?.[1]
    if (!Object.hasOwn(fonts, key)) return next()
    const source = fonts[key][2]
    response.setHeader('Content-Type', source.endsWith('.ttf') ? 'font/ttf' : 'font/woff2')
    response.end(await readFile(source))
  })
}

export function blogFonts() {
  return {
    name: 'blog-fonts',
    hooks: {
      'astro:server:setup': serveFonts,
      'astro:build:done': ({ dir }) => buildFonts(fileURLToPath(dir)),
    },
  }
}
