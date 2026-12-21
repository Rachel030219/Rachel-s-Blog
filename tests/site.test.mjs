import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseFrontmatter } from 'astro/markdown'
import { DomUtils, parseDocument } from 'htmlparser2'

const read = path => readFileSync(path, 'utf8')
const pages = globSync('**/*.html', { cwd: 'dist' })
const index = JSON.parse(read('dist/content.json'))
const posts = new Map()
const inSitemap = new Set(['/'])

for (const collection of ['posts', 'standalone']) {
  const dir = join('src/content', collection)
  for (const name of readdirSync(dir).filter(file => file.endsWith('.md'))) {
    const { frontmatter } = parseFrontmatter(read(join(dir, name)))
    const path = 'articles/' + name.slice(0, -3) + '/'
    if (collection === 'posts') posts.set(path, frontmatter.title)
    if (frontmatter.sitemap !== false) {
      inSitemap.add('/' + path + (collection === 'posts' ? '' : 'index.html'))
    }
    assert.ok(pages.includes(path + 'index.html'), path)
  }
}

test('search and Atom only list public posts, newest first', () => {
  assert.equal(index.length, posts.size)
  assert.deepEqual(new Map(index.map(post => [post.path, post.title])), posts)
  for (let i = 1; i < index.length; i++) assert.ok(index[i - 1].date >= index[i].date)
  const feed = parseDocument(read('dist/atom.xml'), { xmlMode: true })
  const entries = DomUtils.getElementsByTagName('entry', feed)
  const paths = entries.map(entry => {
    const id = DomUtils.getElementsByTagName('id', entry)[0]
    return decodeURI(new URL(DomUtils.textContent(id)).pathname)
  })
  assert.deepEqual(paths, index.slice(0, 20).map(post => '/' + post.path))
})

test('both sitemaps respect the standalone pages’ indexing preferences', () => {
  const doc = parseDocument(read('dist/sitemap.xml'), { xmlMode: true })
  const urls = DomUtils.getElementsByTagName('loc', doc).map(node => DomUtils.textContent(node))
  assert.deepEqual(urls, read('dist/sitemap.txt').trim().split('\n'))
  assert.deepEqual(new Set(urls.map(url => decodeURI(new URL(url).pathname))), inSitemap)
  assert.equal(globSync('dist/**/*.md').length, 0)
})

test('every local link, article image and font resolves', () => {
  for (const path of pages) {
    const html = read(join('dist', path))
    const doc = parseDocument(html)
    const links = DomUtils.findAll(n => n.attribs.src || n.attribs.href, doc.children)
    const urls = links.map(n => n.attribs.src || n.attribs.href)
    for (const match of html.matchAll(/url\("([^"]+\.woff2)"\)/g)) urls.push(match[1])
    for (const url of urls) {
      const dest = new URL(url, 'https://blog.test/' + path)
      if (dest.origin !== 'https://blog.test') continue
      const file = decodeURIComponent(dest.pathname)
      assert.ok(existsSync(join('dist', file, file.endsWith('/') ? 'index.html' : '')), path + ' → ' + file)
    }
  }
})

test('only articles and excerpts receive the reading fonts', () => {
  for (const path of pages) {
    const html = read(join('dist', path))
    assert.match(html, /\/font\/rachel\.woff2/)
    assert.doesNotMatch(html, /\/font\/dev-|\.ttf"|fonts\.googleapis/)
    if (path.startsWith('archives/') || path.startsWith('tags/')) {
      assert.doesNotMatch(html, /\/font\/(text|news)-/)
    } else {
      assert.match(html, /class="content"/)
      assert.match(html, /font-family:"Newsreader";src:[^;]+;font-weight:400/)
      if (/[\u4e00-\u9fff]/.test(DomUtils.innerText(DomUtils.findAll(n =>
        n.attribs.class === 'content', parseDocument(html).children)))) {
        assert.match(html, /font-family:"Clear Han Serif";src:[^;]+;font-weight:400/)
      }
    }
  }
})
