# Infinity Life & Code

这是 [Infinity Life & Code](https://larrystd.github.io) 的源码仓库。站点基于 [Amytis](https://github.com/hutusi/amytis) 和 Next.js 构建，文章使用 Markdown/MDX 保存，最终导出为纯静态网站。

线上静态文件发布到 [`larrystd/larrystd.github.io`](https://github.com/larrystd/larrystd.github.io)。不要直接修改静态仓库中的 HTML、CSS 或 JavaScript；它们都是本仓库的构建产物。

## 开发环境

需要 Git 和 [Bun](https://bun.sh/)。首次克隆后安装锁定依赖：

```bash
bun install --frozen-lockfile
```

启动本地开发服务器：

```bash
bun run dev
```

默认访问 <http://localhost:3000>。修改文章、样式或 `site.config.ts` 后页面会自动刷新。

## 项目结构

```text
tech-blog/
├── content/
│   ├── posts/                 # 已发布文章和草稿
│   ├── flows/                 # 短随笔
│   ├── series/                # 专题
│   ├── notes/                 # 知识笔记
│   ├── about.mdx              # 关于页面
│   └── legacy-redirects.json  # Hexo 旧网址到新网址的映射
├── public/images/             # 公共图片
├── scripts/                   # 创建、迁移和构建辅助脚本
├── src/                       # Amytis 页面与组件
├── site.config.ts             # 站点名称、导航、功能与作者配置
└── out/                       # 静态构建结果，不提交
```

## 编写文章

创建新文章：

```bash
bun run new "文章标题"
```

也可以直接在 `content/posts/` 新建 `.md` 或 `.mdx` 文件。推荐的 frontmatter：

```yaml
---
title: 文章标题
date: '2026-08-23'
excerpt: 一两句话概括文章内容。
category: 存储
tags:
  - storage
  - raft
authors:
  - Larry
toc: true
draft: false
featured: false
---
```

草稿设置为 `draft: true`，完成后再改为 `false`。公共图片放入 `public/images/`，在文章中用绝对路径引用：

```markdown
![Raft 写入流程](/images/raft-write-path.png)
```

## 编写随笔

创建当天的随笔：

```bash
bun run new-flow
```

随笔按日期保存，脚本会自动创建对应目录和文件：

```text
content/flows/2026/08/23.md
```

它对应的页面地址是：

```text
/flows/2026/08/23/
```

随笔可以使用简单的 frontmatter：

```yaml
---
title: 近况，以及接下来
tags:
  - 近况
  - 写作
---
```

文章与随笔采用不同的目录约定：文章以标题或 slug 作为身份，因此直接放在 `content/posts/`，发布日期写在 frontmatter 中；随笔属于按天记录的内容流，日期本身就是它的身份，所以使用 `content/flows/YYYY/MM/DD.md`。年、月归档、日历导航和随笔 URL 都由这段路径直接生成。

当前约定是一天一个随笔文件。同一天需要继续记录时，直接追加到当天文件，不要再次运行创建命令。

## 检查与构建

提交前执行：

```bash
bun run validate
```

它会检查代码并完成一次快速静态构建。正式发布使用：

```bash
bun run clean
bun run build
```

结果位于 `out/`。完整构建还会生成图片优化结果、Pagefind 搜索索引、`.nojekyll`，以及 28 个 Hexo 历史网址的跳转页。

## 发布

发布工作流位于 `.github/workflows/deploy.yml`，默认只允许手动触发，避免合并或推送代码时意外更新线上网站。

首次使用前，在 `tech-blog` 仓库的 GitHub Actions secrets 中添加 `PAGES_TOKEN`。该 token 需要能够向 `larrystd/larrystd.github.io` 写入内容。之后打开 **Actions → Deploy website → Run workflow**；工作流会构建本站并将 `out/` 同步到静态仓库。

## Hexo 迁移工具

已迁移内容不需要重复执行。将来需要重新从旧 Hexo 目录导入时，可运行：

```bash
bun run migrate:hexo -- /path/to/hexo-source /path/to/deployed-site
```

该命令会重建 `content/posts/`、公共图片和 `content/legacy-redirects.json`，执行前应先确认 Git 工作区或创建备份。

## 常用命令

| 命令 | 作用 |
|---|---|
| `bun run dev` | 启动开发服务器 |
| `bun run new "标题"` | 创建文章 |
| `bun run new-flow` | 创建短随笔 |
| `bun run new-series` | 创建专题 |
| `bun run lint` | 检查 TypeScript/React 代码 |
| `bun run validate` | 检查并进行快速静态构建 |
| `bun run build` | 生成正式静态网站到 `out/` |
| `bun run clean` | 清理构建缓存与生成文件 |
