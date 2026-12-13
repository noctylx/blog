# noctyl 的博客

[主页](https://www.noctylx.top/) · [博客](https://blog.noctylx.top/) · [文章归档](https://blog.noctylx.top/archive) · [Atom 订阅](https://blog.noctylx.top/feed.xml)

这是 noctyl 的个人博客。用 Astro 将中文 Markdown 生成静态网页，使用「信标」设计语言。正文、归档和订阅都由同一份文章生成。全文搜索在打开搜索框时加载站内索引。

## 本地运行

使用 Node.js 22.12 或以上和 `package.json` 指定的 pnpm 版本。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## 写作

```sh
pnpm new first-post "第一篇文章"
```

这会新建 `src/content/posts/first-post.md`，默认是草稿。同名文件会保留。也可以直接在该目录添加 Markdown 文件。

```markdown
---
title: 第一篇文章
date: 2026-12-13T09:00:00+08:00
category: 开发
tags: [TypeScript, Agent]
draft: true
---

在这里写正文。
```

- `title` 和 `date` 必填。日期按上海时区展示。文件名用小写英文、数字或中文，单词间用连字符。文章地址由文件名生成，如 `/posts/first-post`。已发布的开篇保留 `/preface`。
- `category` 默认为随笔。可加 `description` 和 `tags`。文章有三个及以上二级标题时会生成目录。
- 开发模式可预览 `draft: true` 的草稿。设成 `false` 或移除 `draft` 后进入下一次构建。日期用于排序，未来日期也会发布。下划线开头的文件始终跳过。
- 首页列出最近六篇，归档按年份排列，多个分类时可以筛选。`⌘ K` 或 `Ctrl K` 可搜索标题、标签和正文。订阅提供最近二十篇全文。

## 构建与预览

```sh
pnpm check
pnpm build
pnpm preview
```

将 `dist/` 作为静态站点的发布目录。站点地址、作者和联系方式在 `site.config.ts`。旧 `/note`、`/jotting` 与英日文页面通过 `astro.config.ts` 跳转，原 `/en/feed.xml` 与 `/ja/feed.xml` 提供同一份中文订阅。

## 设计与来源

`public/signal/` 使用 `design` 仓库的信标 v0.1 样式与动效快照。更新设计时保留博客专用的 `fonts.css`。站点专属布局在 `src/styles/blog.css`，字体许可在 `public/signal/fonts/`。

`pnpm build` 会根据实际发布的 HTML，从本地 `@fontsource-variable/noto-serif-sc` 自动生成中文可变字体分片。首页用字单独切片，正文按相同的 Unicode 范围共享其余分片。写文章只需修改 Markdown。开发模式直接使用 Fontsource，检查加载性能请用 `pnpm build` 和 `pnpm preview`。

进入页面时优先加载首屏字体，空闲时按站内链接分批预取，省流量模式和慢速网络跳过预取。Astro 的 `ClientRouter` 复用已加载的字体。切换页面时，缺少的分片最多等待 160 毫秒，超时后这一页使用系统衬线字体。

本仓库最初基于 [TuyuriTio 的 ThoughtLite](https://github.com/tuyuritio/astro-theme-thought-lite)，现已重写页面和发布流程。代码沿用 [GPL-3.0](LICENSE)，原创文章采用 [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/)。
