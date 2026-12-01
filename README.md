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
  shot.mjs               ← 零依赖整页截图器（走 CDP，Edge/Chrome 均可）
```

## 日常操作

改项目内容只改 `data/projects.json`，然后：

```bash
node scripts/build.mjs          # 用本地数据重新渲染
node scripts/build.mjs --sync   # 顺便从 GitHub 拉一次星数/语言/推送时间
```

`--sync` 只更新 `stars` / `lang` / `pushed` 三个字段，文案不动。未认证的 GitHub API 每小时 60 次，够用；要更高就 `GITHUB_TOKEN=xxx node scripts/build.mjs --sync`。

配色可以逐条写，也可以不写。`bg` / `fg` 是行内 CSS 变量，不写就按 `build.mjs` 里的 `PALETTE` 顺序领一个，六条以内不会撞色：

```json
{ "repo": "WIN7Harness", "bg": "#2233E6", "fg": "#F6F4EF" }
```

只写 `bg` 会得到一条构建警告——浅字压在没验过的底上要靠人眼复核，别让它悄悄溜进线上。

渲染结果写回 `index.html` 里这两行标记之间，**不要手改那一段**：

```
<!-- projects:start -->
<!-- projects:end -->
```

## 截图

```bash
node scripts/shot.mjs --out _shots/desktop.png                        # 整页，浅色
node scripts/shot.mjs --out _shots/dark.png --theme dark              # 深色
node scripts/shot.mjs --out _shots/mobile.png --width 390 --mobile    # 移动端
node scripts/shot.mjs --out _shots/hover.png --motion --scroll '.work-row' \
                      --hover '.work-row' --viewport                  # 悬停态 + 预览卡
```

默认强制 `prefers-reduced-motion: reduce`，动画落到终态再拍；要拍光标、预览卡这类只在动效开时才存在的东西，加 `--motion` 并配 `--viewport`（整页截图时下方未进场的元素还是透明的）。产物落在 `_shots/`，已忽略。

## 交互清单

全部原生实现，且在 `prefers-reduced-motion` 下自动关闭或降级：

- 载入计数 → 幕布上滑，首屏标题逐行升起
- 自定义光标：实心点即时跟随，圆环带阻尼；悬停可点元素时放大并染色
- 项目行：悬停整行用该行自己的撞色擦除填充（压深 20% 保证浅字 4.5:1）、标题右移、箭头外推，并浮出反相的跟随光标元数据卡
- 滚动进场：IntersectionObserver，同批元素阶梯延迟；首屏元素直接放行，不依赖回调时机
- 顶栏：下滚隐藏、上滚出现；顶部 2px 进度条
- 左侧章节标签随滚动切换
- 品牌与页脚链接的磁吸位移
- 主题切换走 View Transition API，不支持则直接切换
- 邮件地址悬停时从下往上填充反白

配色约定：撞色色板在 `style.css` 的 `--c1..--c6`，彩底上的浅字用 `--on`、黄底上的墨字用 `--on-ink`，两者不随主题变；小节序号、行序号这类小字一律 `color-mix` 往当前 `--ink` 里掺 34%，深浅两种主题各自达标，不用写两份。键盘聚焦与悬停共用同一套规则（`:hover, :focus-visible`），别只写 `:hover`——填充铺上来而文字不变色，就是深底深字。

## 发布

推到 `main` 分支即可：Settings → Pages → Deploy from a branch → `main` / `(root)`。

```bash
git add .
git commit -m "update"
git push
```

## 约定

- 新增项目 = 往 `projects.json` 的 `projects` 里加一条；编号按数组顺序自动生成。
- 新增项目想指定颜色就带 `bg` + `fg`，两个都写；只写一个构建器会警告。
- 「失败清单」是编辑内容，直接写在 `index.html` 里，不走 JSON。
- 深色模式跟随系统，手动切过之后记在 `localStorage`。
- 打印样式会把页面还原成一份白纸档案（撞色块、悬停填充、描边反白全部退掉），可以直接存档或发 PDF。
