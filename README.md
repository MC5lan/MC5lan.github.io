# MC5lan.github.io

个人主页。纯静态：手写 HTML + 一个 CSS 文件 + 1 KB 的 JS，没有框架、没有打包、没有第三方请求。

## 结构

```
index.html               ← 全部内容；项目区由脚本生成
404.html
.nojekyll                ← 关掉 Jekyll，避免下划线目录被吞
assets/
  style.css              ← tokens / 版式 / 组件，一个文件
  app.js                 ← 只负责深浅色切换
  favicon.svg
data/
  projects.json          ← 项目数据的唯一来源
scripts/
  build.mjs              ← 零依赖构建器
```

## 日常操作

改项目内容只改 `data/projects.json`，然后：

```bash
node scripts/build.mjs          # 用本地数据重新渲染
node scripts/build.mjs --sync   # 顺便从 GitHub 拉一次星数/语言/推送时间
```

`--sync` 只更新 `stars` / `lang` / `pushed` 三个字段，文案不动。未认证的 GitHub API 每小时 60 次，够用；要更高就 `GITHUB_TOKEN=xxx node scripts/build.mjs --sync`。

渲染结果写回 `index.html` 里这两行标记之间，**不要手改那一段**：

```
<!-- projects:start -->
<!-- projects:end -->
```

## 发布

推到 `main` 分支即可：Settings → Pages → Deploy from a branch → `main` / `(root)`。

```bash
git init -b main
git add .
git commit -m "init site"
git remote add origin https://github.com/MC5lan/MC5lan.github.io.git
git push -u origin main
```

## 待填

- [ ] `index.html` 里 Hero 的三行 meta（最近推送、仓库数、主语言）
- [ ] 联系区的邮箱
- [ ] 「失败清单」里 EVEonline-LLM 的复盘一句话
- [ ] 自定义域名时：Settings → Pages → Custom domain，并在仓库根放 `CNAME`

## 约定

- 新增项目 = 往 `projects.json` 的 `projects` 里加一条，`track` 指向已有分线；要开新线就加到 `tracks`。
- 「失败清单」是编辑内容，直接写在 `index.html` 里，不走 JSON。
- 深色模式跟随系统；手动切过之后记在 `localStorage`。
- 打印样式会把页面还原成一份白纸档案，可以直接存档或发 PDF。
