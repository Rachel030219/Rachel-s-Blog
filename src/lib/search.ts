type SearchPost = { title: string, path: string, date: string, text: string, tags: { name: string }[] }

const button = document.querySelector<HTMLButtonElement>('.search')!
const field = document.querySelector<HTMLInputElement>('.search-input')!
const main = document.querySelector('main')!
const results = document.querySelector<HTMLElement>('#results')!
const date = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai' })
let entries: SearchPost[] | undefined
let loading = false

function showMatches() {
  const query = field.value.trim().toLowerCase()
  main.hidden = !!query
  results.hidden = !query
  results.replaceChildren()
  button.setAttribute('aria-expanded', String(!field.hidden))
  if (!query) return
  if (!entries) {
    results.textContent = loading ? '搜索中…' : '加载失败，请重试。'
    return
  }
  for (const post of entries) {
    if (![post.title, ...post.tags.map(tag => tag.name), post.text].some(value => value.toLowerCase().includes(query))) continue
    const row = document.createElement('div')
    row.className = 'post-item'
    const time = document.createElement('time')
    time.textContent = date.format(new Date(post.date))
    const link = document.createElement('a')
    link.className = 'title'
    link.href = '/' + post.path
    link.textContent = post.title
    row.append(time, link)
    results.append(row)
  }
  if (!results.childElementCount) results.textContent = '没有找到相关文章。'
}

button.addEventListener('click', async () => {
  button.hidden = true
  field.hidden = false
  field.focus()
  button.setAttribute('aria-expanded', 'true')
  if (entries || loading) return
  loading = true
  try {
    const response = await fetch('/content.json')
    if (response.ok) entries = await response.json()
  } catch {
    // Keep the search control available for a retry after a network failure.
    entries = undefined
  } finally {
    loading = false
    showMatches()
  }
})
field.addEventListener('input', showMatches)
field.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  field.value = ''
  field.blur()
  button.focus()
})
field.addEventListener('blur', () => {
  if (field.value.trim()) return
  field.hidden = true
  button.hidden = false
  showMatches()
})

document.addEventListener('dblclick', event => {
  if (!(event.target instanceof Element)) return
  const pre = event.target.closest('pre')
  if (pre) window.getSelection()?.selectAllChildren(pre)
})
