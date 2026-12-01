# MC5lan.github.io

个人主页，按公司官网的结构做：固定细导航、三段式首屏、能力栅格、作品卡片、流程、数字、关于、CTA、四栏页脚。纯静态——手写 HTML + 一个 CSS 文件 + 一个 JS 文件，没有框架、没有打包、没有第三方请求。

## 结构

```
index.html               ← 全部内容；作品卡片由脚本生成
404.html                 ← 沿用同一套壳（导航 + 页脚）
.nojekyll                ← 关掉 Jekyll
assets/
  style.css              ← tokens / 版式 / 组件 / 响应式 / 打印，一个文件
  site.js                ← 交互层：主题、顶栏滚动态、移动抽屉、滚动进场
  favicon.svg
data/
  projects.json          ← 作品数据的唯一来源
scripts/
  build.mjs              ← 零依赖构建器：渲染作品卡片
  shot.mjs               ← 零依赖截图器（CDP 直连 Edge/Chrome）
```

## 页面骨架

| 区块 | 锚点 | 作用 |
|---|---|---|
| 顶栏 | — | 品牌 / 四项导航 / GitHub / 主 CTA / 主题切换，滚动后加毛玻璃底 |
| 首屏 | — | 主张 + 说明 + 双 CTA + 元信息；右列终端面板与验证回执当"产品界面" |
| 场景条 | — | ~~已移除~~ |
| 规矩 | `#rules` | 四条开工前就说清的硬约束，2×2 栅格 |
| 作品 | `#work` | 六张卡片，由 `projects.json` 生成，含一件标"失败"的 |
| 流程 | `#method` | 四步，每步带产出物 |
| 数字 | — | 07 / 00 / 01 / 60 四个指标 |
| 关于 | `#about` | 自述 + 引述卡 |
| 联系 | `#contact` | 品牌红整块铺底，邮箱 + 双按钮 |
| 页脚 | — | 四栏 + 法务行 |

## 日常操作

改作品只改 `data/projects.json`，然后：

```bash
node scripts/build.mjs          # 用本地数据重新渲染
node scripts/build.mjs --sync   # 顺便从 GitHub 拉一次星数/语言/推送时间
```

`--sync` 只更新 `stars` / `lang` / `pushed` 三个字段，文案不动。未认证的 GitHub API 每小时 60 次，够用；要更高就 `GITHUB_TOKEN=xxx node scripts/build.mjs --sync`。

配色可以逐条写，也可以不写。`bg` / `fg` 是卡片色，不写就按 `build.mjs` 里的 `PALETTE` 顺序领一个，六条以内不会撞色：

```json
{ "repo": "WIN7Harness", "bg": "#2233E6", "fg": "#F6F4EF" }
```

只写 `bg` 会得到一条构建警告——浅字压在没验过的底上要靠人眼复核，别让它悄悄溜进线上。带 `"status": "失败"` 的条目会在卡片上盖一枚「失败」印，状态点也变红。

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
node scripts/shot.mjs --out _shots/hero.png --viewport                # 只拍首屏
node scripts/shot.mjs --url https://mc5lan.github.io/ --out _shots/live.png   # 拍线上
```

默认强制 `prefers-reduced-motion: reduce`，动画落到终态再拍。产物落在 `_shots/`，已忽略。

## 交互清单

全部原生实现，且在 `prefers-reduced-motion` 下自动降级：

- 顶栏：滚动超过 8px 加毛玻璃底；命令式 `rAF` 节流，不做逐帧重排
- 移动端抽屉：`aria-expanded` 同步、点链接自动收起、`Esc` 关闭、转屏到桌面宽度自动复位、打开时锁 `body` 滚动
- 主题切换走 View Transition API，不支持就直接切；首帧前从 `localStorage` 回填，避免闪白
- 滚动进场：IntersectionObserver，同批元素阶梯延迟；首屏元素直接放行
- 卡片悬停：上浮 + 描边染色 + 箭头位移，聚焦与悬停同规则（`:hover, :focus-visible`）

## 配色与可读性

- 正文与次要文字都过 WCAG AA：`--muted` 在两种主题下分别 5.1:1 / 5.4:1，11px 的小字也站得住
- 品牌红带（`.cta`）用单独的 `--band`，两种主题都铺同一支 `#C4281C`——跟随 `--accent` 变浅会把浅字压到 3.4:1
- 彩色卡片上的字由 `bg` / `fg` 一对决定，浅字一律 `#F6F4EF`，黄底才用墨字

## 发布

推到 `main` 分支即可：Settings → Pages → Deploy from a branch → `main` / `(root)`。

```bash
git add .
git commit -m "update"
git push
```

## 约定

- 新增作品 = 往 `projects.json` 的 `projects` 里加一条；编号按数组顺序自动生成。
- 锚点只有四个：#rules / #work / #method / #about，外加 #contact。改区块 id 记得同步导航与页脚。
- 文案原则：写具体的数字和动作，不写"赋能""一站式""零依赖"这类标签。首屏那句"旧机器还转着，是软件先放弃它了"就是这条线的基准——有立场、可验证、不像宣传语。
- 打印样式会把页面还原成白纸档案：隐藏导航与终端面板，红带退成黑线，卡片去阴影。
