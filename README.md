# Rachel’s Blog

这是使用 Astro 静态生成的博客。保留了 Toki 的布局、深色模式、旧文章路径、按年月归档、标签、站内搜索、Atom 订阅和站点地图。

## 开发

使用 Node.js 24，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

发布前运行检查。测试会读取构建后的 `dist/`，验证站内链接、图片、索引范围和字体。

```sh
npm run check
npm run build
npm test
npm run preview
```

## 写文章

- 文章存放在 `src/content/posts/<slug>.md`，网址为 `/articles/<slug>/`。文件名大小写会保留。
- 文章图片等文件放在 `public/articles/<slug>/`，在 Markdown 中用 `![说明](./photo.webp)` 引用。
- 日期默认使用上海时间。用 `<!-- more -->` 标记首页摘要的结束位置。
- `src/content/standalone/` 中的页面仍可通过网址访问，不进入首页、归档、标签、搜索和订阅。设置 `sitemap: false` 会额外排除站点地图并声明 `noindex`。这类页面是公开的。

```markdown
---
title: 文章标题
date: 2026-01-01 10:00:00
tags: [随笔]
---

首页摘要。

<!-- more -->

正文。
```

## 字体

站名沿用 UnifrakturMaguntia，导航沿用 Coustard。文章大标题沿用 Gentium Book Basic 和 Noto Serif 系列，字重 900。只有正文和摘要采用 Newsreader 和屏显臻宋，字重 400。代码块保留等宽字体。

`scripts/fonts.mjs` 在构建时根据每页实际文字分别裁剪中文字体，按内容生成带哈希的 WOFF2 文件。搜索结果另用一份按需加载的标题字集。站名和导航使用原字体预先裁剪的 WOFF2。更换站名时需重新生成对应字集。开发服务器直接提供源字体，查看实际体积请用 `npm run preview`。

字体授权见 [OFL](public/font/OFL.txt)，Toki 主题版权见 [LICENSE](src/styles/LICENSE)。图标来自 [Font Awesome Free 7.2.0](https://fontawesome.com/license/free)，采用 CC BY 4.0 许可。

## 部署

Netlify 读取 `netlify.toml`，运行 `npm run build` 并发布 `dist/`。GitHub Pages 工作流只在推送到 `master` 时运行。

规范网址和订阅仍指向 `https://blog.rachelt.one`。Netlify 的文章页链接到原站评论区，不在静态页面中写入 Gitalk 密钥。如果将主域名迁到 Astro，需同步调整评论入口。
