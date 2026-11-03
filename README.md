# Lark's Space — 基于安知鱼主题的个人博客

个人博客源码仓库，基于 Hexo 与 hexo-theme-anzhiyu 主题，自定义了目录抽屉、文章页左侧目录栏、全文搜索入口、单列文章列表与样式等。本仓库只包含站点配置和自定义代码，不含主题源码，需配合原主题使用。

<p align="center">
  <a title="Hexo" target="_blank" href="https://hexo.io/zh-cn/"><img alt="Hexo Version" src="https://img.shields.io/badge/Hexo-8.x-orange?style=flat&logo=hexo"></a>
  <a title="Theme" target="_blank" href="https://github.com/anzhiyu-c/hexo-theme-anzhiyu"><img alt="Theme" src="https://img.shields.io/badge/Theme-anzhiyu-2E67D3?style=flat"></a>
  <a title="License" target="_blank" href="./LICENSE"><img alt="License" src="https://img.shields.io/badge/License-GPL--3.0-blue?style=flat"></a>
  <a title="Language" target="_blank" href="https://github.com/anzhiyu-c/hexo-theme-anzhiyu"><img alt="Language" src="https://img.shields.io/badge/Language-中文-blue?style=flat"></a>
</p>

<p align="center">
  <a title="GitHub Watchers" target="_blank" href="https://github.com/larkz-hh/larks-space/watchers"><img alt="Watchers" src="https://img.shields.io/github/watchers/larkz-hh/larks-space?style=social"></a>
  <a title="GitHub Stars" target="_blank" href="https://github.com/larkz-hh/larks-space/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/larkz-hh/larks-space?style=social"></a>
  <a title="GitHub Forks" target="_blank" href="https://github.com/larkz-hh/larks-space/network/members"><img alt="Forks" src="https://img.shields.io/github/forks/larkz-hh/larks-space?style=social"></a>
</p>

> 说明：本仓库不含主题源码与个人文章、图片。构建站点前需自行准备——主题在 `themes/anzhiyu/` 下执行 `git clone https://github.com/anzhiyu-c/hexo-theme-anzhiyu.git .`（或解压主题到该目录）；文章与图片放在 `source/_posts/`、`source/img/`。

## 技术栈

- 框架：Hexo 8.x
- 主题：hexo-theme-anzhiyu，GPL-3.0
- 模板：Pug / Stylus

## 常用命令

```bash
hexo clean && hexo generate   # 重新生成静态站点
hexo server                   # 本地预览 http://localhost:4000
```

## 部署

复制 `deploy.ps1.example` 为 `deploy.ps1`，将 `user@your-server:/var/www/blog/` 改为服务器地址后运行；也可使用 GitHub Pages、Vercel、Netlify 等。

### 写完即发布（本地 watch 自动部署，推荐日常使用）

写文章时双击运行 `auto-publish.bat`（或 `powershell -ExecutionPolicy Bypass -File auto-publish.ps1`），脚本常驻后台，之后**保存文章即自动发布**，无需再手动跑命令：

- 监视 `source/`、`scripts/` 与根目录 `_config*.yml`，文件保存稳定约 2 秒后自动 `hexo generate` + `scp -r public/*` 上传（目标服务器与 `deploy.ps1` 一致，可在脚本开头参数调整）；
- 草稿放 `source/_drafts/`（`hexo new draft "标题"`），保存**不会**触发发布；把文件移入 `source/_posts/` 即自动上线；
- 发布日志实时写入 `auto-publish.log`；停止方式：在该窗口按 `Ctrl+C`，或双击 `stop-auto-publish.bat` 一键停止（它按锁文件里的 PID 精确结束该实例，不会影响其它窗口）；
- 若已配置 SSH 免密可完全无人值守；否则发布时会弹出一次密码输入。

首次使用建议先配置 **SSH 免密**（一次性，之后发布不再输密码）：双击 `setup-ssh-key.bat`。该脚本会为博客生成一把**专用部署密钥** `~/.ssh/id_ed25519_larkzhh_blog`——**不会读取、修改或上传你用于 GitHub 的 `id_ed25519`**。安装时按提示输入一次服务器 root 密码即可，密码不会被保存到任何文件，仅用于本次安装公钥。`auto-publish.ps1` 通过 `-i` + `IdentitiesOnly=yes` 只使用这把专用密钥，绝不会误用 GitHub 密钥。撤销方式：登录服务器删除 `/root/.ssh/authorized_keys` 中该公钥所在行。

需要"清缓存后全量发布"时仍可用 `deploy.ps1` / `deploy.bat`。

## 目录结构

```
_config.yml             # Hexo 主配置
_config.anzhiyu.yml     # 主题覆盖配置
scaffolds/              # 新建文章模板
scripts/
  generator/post_tree.js        # 按 _posts 文件夹生成 posttree.json
  helpers/fix-related-posts.js  # 相关文章无封面适配
source/
  css/  custom.css / post-tree.css
  js/   post-tree.js
  _posts/   # 文章
  img/      # 图片
themes/anzhiyu/   # 主题源码，另存于本机
```

## 文章目录树功能

- 构建时 `scripts/generator/post_tree.js` 按 `source/_posts` 的文件夹层级生成 `posttree.json`；
- 页面脚本渲染左上角目录抽屉与文章页左侧目录栏，可折叠；
- 目录搜索复用主题的全文搜索；
- 在 `source/_posts` 下建子文件夹写文章，重新生成后目录自动更新。

## 致谢

本站主题采用 [hexo-theme-anzhiyu](https://github.com/anzhiyu-c/hexo-theme-anzhiyu)（GPL-3.0），感谢作者 [anzhiyu-c](https://github.com/anzhiyu-c) 及其贡献者。

## 版权与许可

1. 主题版权归原作者 anzhiyu-c，GPL-3.0；本仓库不含主题源码，使用时保留其版权与许可信息。
2. 本仓库代码：`scripts/`、`source/js/`、`source/css/` 等，Copyright (c) 2026 larkz-hh，GPL-3.0-or-later。完整文本见 [LICENSE](./LICENSE)。
3. 文章内容：CC BY-NC-SA 4.0。
4. 个人图片：不公开。
