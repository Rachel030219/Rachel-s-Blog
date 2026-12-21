import serialize from 'dom-serializer'
import { Marked } from 'marked'
import { DomUtils, parseDocument } from 'htmlparser2'
import { slug, type Article } from './blog'

const more = /<!--\s*more\s*-->/i
const cache = new WeakMap<Article, ReturnType<typeof renderMarkdown>>()

// Marked preserves these articles' original hard breaks, embedded HTML and GFM.
function renderMarkdown(post: Article) {
  const ids = new Map<string, number>()
  const md = new Marked({
    breaks: true,
    renderer: {
      heading({ depth, tokens }) {
        const text = this.parser.parseInline(tokens)
        const base = slug(DomUtils.textContent(parseDocument(text)))
        const count = ids.get(base) ?? 0
        ids.set(base, count + 1)
        const id = count ? base + '-' + count : base
        return `<h${depth} id="${id}"><a class="headerlink" href="#${id}" aria-label="章节链接"></a>${text}</h${depth}>\n`
      },
    },
  })
  const doc = parseDocument(md.parse(post.body, { async: false }))
  const links = DomUtils.findAll(node => ['a', 'img', 'source', 'video'].includes(node.name), doc.children)
  for (const node of links) {
    const attrs = node.attribs
    if (node.name === 'img') {
      attrs.loading ??= 'lazy'
      attrs.decoding = 'async'
    }
    // Excerpts live on a different URL from their original relative images.
    for (const key of ['href', 'src', 'poster']) {
      const value = attrs[key]
      if (!value || /^(?:[a-z]+:|\/|#)/i.test(value)) continue
      attrs[key] = post.path + value.replace(/^\.\//, '')
    }
    if (node.name === 'a' && /^https?:\/\//i.test(attrs.href)) {
      attrs.target = '_blank'
      attrs.rel = 'noopener'
    }
  }
  const html = serialize(doc.children, { encodeEntities: 'utf8' })
  const excerpt = html.split(more, 1)[0]
  return {
    html: html.replace(more, '<span id="more"></span>'),
    excerpt,
    summary: DomUtils.innerText(parseDocument(excerpt).children).trim().replace(/\s+/g, ' ').slice(0, 120),
    text: DomUtils.innerText(doc.children).trim(),
  }
}

export function markdown(post: Article) {
  const result = cache.get(post) ?? renderMarkdown(post)
  cache.set(post, result)
  return result
}
