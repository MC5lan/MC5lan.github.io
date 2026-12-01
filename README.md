# MC5lan.github.io

个人主页。纯静态：手写 HTML + 一个 CSS 文件 + 一个 JS 文件，没有框架、没有打包、没有第三方请求。

## 结构

```
index.html               ← 全部内容；项目列表由脚本生成
404.html
.nojekyll                ← 关掉 Jekyll
assets/
  style.css              ← tokens / 版式 / 组件 / 动效，一个文件
  site.js                ← 交互层：光标、进场、磁吸、主题切换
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

## 交互清单

全部原生实现，且在 `prefers-reduced-motion` 下自动关闭或降级：

- 载入计数 → 幕布上滑，首屏标题逐行升起
- 自定义光标：实心点即时跟随，圆环带阻尼；悬停可点元素时放大并染色
- 项目行：悬停整行红色擦除填充、标题右移、箭头外推，并浮出跟随光标的元数据卡
- 滚动进场：IntersectionObserver，同批元素阶梯延迟；首屏元素直接放行，不依赖回调时机
- 顶栏：下滚隐藏、上滚出现；顶部 2px 进度条
- 左侧章节标签随滚动切换
- 品牌与页脚链接的磁吸位移
- 主题切换走 View Transition API，不支持则直接切换
- 邮件地址悬停时从下往上填充反白

## 发布

推到 `main` 分支即可：Settings → Pages → Deploy from a branch → `main` / `(root)`。

```bash
git add .
git commit -m "update"
git push
```

## 约定

- 新增项目 = 往 `projects.json` 的 `projects` 里加一条；编号按数组顺序自动生成。
- 「失败清单」是编辑内容，直接写在 `index.html` 里，不走 JSON。
- 深色模式跟随系统，手动切过之后记在 `localStorage`。
- 打印样式会把页面还原成一份白纸档案，可以直接存档或发 PDF。
