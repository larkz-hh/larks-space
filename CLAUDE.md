# CLAUDE.md — larkzhh_blog

## 项目概述

个人博客，基于 **Hexo 8.x** 静态博客框架，使用**安知鱼 (Anzhiyu)** 主题。这是一个功能丰富、视觉华丽的中文博客主题，支持音乐播放、弹幕、朋友圈、相册等多种页面类型。

## 技术栈

- **框架**: Hexo 8.1.2（Node.js 静态站点生成器）
- **主题**: 安知鱼 (anzhiyu)，通过 `themes/anzhiyu/` 下 git 仓库引入
- **模板引擎**: Pug（`.pug` 文件）
- **CSS 预处理器**: Stylus（`.styl` 文件）
- **Markdown 渲染**: hexo-renderer-marked
- **代码高亮**: highlight.js（主题自带多种主题）

## 常用命令

```bash
# 本地预览（默认 http://localhost:4000）
npm run server       # 或 hexo server / hexo s

# 生成静态文件
npm run build        # 或 hexo generate / hexo g

# 清理缓存+重新生成（遇到奇怪问题时先跑这个）
hexo clean && hexo generate

# 新建文章
hexo new post "文章标题"        # 在 source/_posts/ 下创建 .md
hexo new page "页面名称"        # 在 source/ 下创建新页面

# 部署
npm run deploy       # 或 hexo deploy / hexo d
```

## 目录结构

```
larkzhh_blog/
├── _config.yml              # Hexo 主配置（站点信息、URL、部署等）
├── _config.anzhiyu.yml      # ★ 安知鱼主题配置（从 themes/anzhiyu/_config.yml 覆盖）
├── source/
│   ├── _posts/              # 博客文章（Markdown）
│   ├── about/               # 关于页面（如有）
│   └── ...
├── themes/
│   └── anzhiyu/             # 安知鱼主题（git 子模块形式）
│       ├── _config.yml      # 主题默认配置（不要直接改）
│       ├── layout/          # 布局模板（Pug）
│       ├── source/          # 主题静态资源（CSS/JS/图片）
│       └── languages/       # 多语言文件
├── scaffolds/               # 文章模板（post.md, page.md, draft.md）
├── public/                  # 生成的静态站点（hexo generate 输出）
├── node_modules/            # 依赖包
└── package.json
```

## 配置机制（重要）

安知鱼主题采用**配置文件分离**模式：
- `themes/anzhiyu/_config.yml` — 主题默认配置，**不要直接修改**
- `_config.anzhiyu.yml`（项目根目录）— 用于覆盖主题配置，Hexo 会自动合并

这个机制让你可以在不修改主题源文件的情况下自定义配置，方便主题升级。

## 安知鱼主题核心功能

主题内置了大量开箱即用的功能模块，通过 `_config.anzhiyu.yml` 控制开关：

| 功能 | 配置键 | 说明 |
|------|--------|------|
| 顶部导航 | `nav` | 可配置多级菜单、日期、时钟 |
| 社交图标 | `social` | 页脚社交链接 |
| 代码高亮 | `highlight_theme` | 6 种主题 + 复制按钮 + 代码语言显示 |
| 复制版权 | `copy` | 复制内容时追加版权信息 |
| 头部特效 | `header` | 头部背景特效 |
| 音乐播放器 | `music` / `aplayer` | 全局音乐播放 |
| 弹幕 | `barrage` | 评论弹幕展示 |
| 加载动画 | `loading` | 全页加载 / Pace.js 加载条 |
| 右键菜单 | `rightmenu` | 自定义右键菜单 |
| 哀悼模式 | `mourn` | 指定日期网站变灰 |
| 作者卡片 | `author_status` | 侧边栏作者状态 |
| 相册 | `album` | 图片相册页面 |
| 朋友圈 | `fcircle` | 友链朋友圈聚合 |
| 追番 | `bangumi` | B站追番展示 |
| PWA | `pwa` | PWA 离线支持 |

## 网页美化相关

主题的美化主要通过以下方式实现：

1. **CSS 自定义** — 在 `source/css/` 下添加自定义 `.styl` 或 `.css` 文件，然后在主题配置中引入
2. **主题配置调整** — 通过 `_config.anzhiyu.yml` 开关和参数调节各种视觉效果
3. **模板覆盖** — 在项目根目录 `layout/` 下创建与主题同路径的 `.pug` 文件来覆盖主题模板
4. **自定义 JS** — 在 `source/js/` 下添加脚本，通过主题配置引入

## 部署说明

`_config.yml` 中的 `deploy` 配置目前为空。常见的部署方式：
- **GitHub Pages**: 使用 `hexo-deployer-git` 插件
- **VPS/云服务器**: 通过 rsync / scp 或 `hexo-deployer-rsync`
- **Vercel / Netlify**: 连接 Git 仓库，自动构建部署

## 我的职责

在本项目中，我会帮助你完成以下博客相关任务：
- **部署配置**: 协助配置部署方式（GitHub Pages、VPS 等）
- **网页美化**: 调整主题配置、添加自定义 CSS/JS、优化视觉效果
- **功能定制**: 开关和配置主题内置功能模块
- **内容管理**: 新建文章、页面模板调整、Front-matter 配置
- **性能优化**: 图片优化、加载速度、SEO 配置
- **问题排查**: 构建错误、样式问题、插件冲突等

## 注意事项

- 修改 `_config.yml`、`_config.anzhiyu.yml` 或主题模板/CSS 后，建议先 `hexo clean` 清缓存再 `hexo server`，否则可能因缓存导致改动不生效
- 主题更新时用 `git pull` 在 `themes/anzhiyu/` 下操作，覆盖的主题模板需要手动合并
- `public/` 目录是自动生成的，不要手动编辑
- 文章中引用图片放在 `source/images/` 或使用图床外链
- 安知鱼主题使用双许可（GPL + 附加条款），请注意保留版权信息
