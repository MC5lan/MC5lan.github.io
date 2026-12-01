# MC5lan.github.io

个人展示页。不是接单页，也不是求职简历——就是把做出来的东西摆出来，给同行看。

纯静态：手写 HTML + 一个 CSS 文件 + 两个 JS 文件（交互 + 双语），没有框架、没有打包、没有第三方请求。

## 结构

```
index.html                     ← 首页
404.html
.nojekyll
notes/
  constructive-candor.html     ← 论文：构造性坦荡（全文 + 表格 + 参考文献）
  honestboy-gate.html          ← 笔记：完成权改造记录
assets/
  style.css                    ← tokens / 版式 / 组件 / 论文排版 / 移动端 / 打印
  site.js                      ← 交互：主题、顶栏滚动态、移动抽屉、滚动进场
  i18n.js                      ← 中英切换（字典 + 两种标记法）
  favicon.svg
data/
  projects.json                ← 作品数据的唯一来源（中英描述都在里面）
scripts/
  build.mjs                    ← 渲染首页的项目索引
  shot.mjs                     ← 截图器（CDP 直连 Edge/Chrome，支持 --lang/--theme）
```

## 页面骨架

| 区块 | 锚点 | 内容 |
|---|---|---|
| 首屏 | — | 一句话定位 + 自述 + 元信息；右列终端面板 |
| 精选 | `#featured` | WIN7Harness（验证回执）与 HonestBoy-CLI（Gate 六项判定）|
| 项目 | `#index` | 六行索引，含一个标「坟」的失败项目 |
| 笔记 | `#notes` | 文章卡片，点进 `notes/` 下的详情页 |
| 现在 | `#now` | 正在推的事（HonestBoy-CLI）与排队中的事 |
| 关于 | `#about` | 为什么盯着旧机器、一个人干活的代价 |
| 联系 | `#contact` | 邮箱 + 链接，明确写「展示不是接单」 |

## 笔记

两篇，都是关于同一件事——怎么让「完成」这句话不再由模型说了算：

- `notes/constructive-candor.html`：论文《构造性坦荡》，24 页 PDF 排成网页，含 8 张表格、28 条参考文献。中文全文 + 英文摘要与分节小结，切换语言在两种正文之间换，不靠字典。
- `notes/honestboy-gate.html`：工程侧改造记录，段落用 `data-zh` / `data-en` 成对写。

论文页的语言切换用容器分栏：`.only-zh` / `.only-en`，靠 `html[data-lang]` 控制显示，整块中文正文不会进 DOM 两次。

## 双语

`assets/i18n.js` 里两套字典，两种标记法：

- `data-i18n="key"` —— 文案走字典（值里可带 `<br>`）
- `data-zh` / `data-en` —— 生成内容（项目行、文章段落）直接换

首次访问跟随浏览器语言，手动切过之后记在 `localStorage('mc5lan:lang')`。`<html lang>`、`<title>`、`meta description` 一起换。切语言时按钮显示的是「另一种语言」。

## 日常操作

改作品只改 `data/projects.json`，中英描述都要写（`desc` / `desc_en`），然后：

```bash
node scripts/build.mjs          # 重新渲染首页项目索引
node scripts/build.mjs --sync   # 顺便从 GitHub 拉星数/语言/推送时间
```

带 `"status": "失败"` 的条目会在索引里标记为「坟 / dead」，并盖一枚「失败 / failed」印。渲染结果写回 `index.html` 里 `<!-- projects:start -->` 与 `<!-- projects:end -->` 之间，**不要手改那一段**。

## 截图

```bash
node scripts/shot.mjs --out _shots/desktop.png                 # 整页，浅色，中文
node scripts/shot.mjs --out _shots/dark.png --theme dark       # 深色
node scripts/shot.mjs --out _shots/en.png --lang en            # 英文版
node scripts/shot.mjs --out _shots/mobile.png --width 390 --mobile
```

默认强制 `prefers-reduced-motion: reduce`，动画落到终态再拍。产物落在 `_shots/`，已忽略。

## 交互

- 顶栏滚动 8px 后加毛玻璃底，`rAF` 节流
- 移动抽屉：`aria-expanded` 同步、点链接收起、`Esc` 关闭、转屏到桌面宽度自动复位、打开时锁 `body` 滚动
- 主题切换走 View Transition API，不支持就直接切；首帧前从 `localStorage` 回填，避免闪白
- 滚动进场：IntersectionObserver，首屏元素直接放行

## 可读性约定

- 正文与次要文字过 WCAG AA：`--muted` 浅色 5.1:1、深色 5.4:1
- 彩色块上的字由 `bg` / `fg` 一对决定，浅字一律 `#F6F4EF`，黄底才用墨字
- 所有交互元素都有 `:focus-visible` 焦点环

## 发布

推到 `main`：Settings → Pages → Deploy from a branch → `main` / `(root)`。

## 约定

- 新增项目 = 往 `projects.json` 加一条，`desc` 和 `desc_en` 都要写。
- 新增笔记 = 复制 `notes/honestboy-gate.html` 的结构，正文用 `data-zh` / `data-en` 成对写。
- 锚点：`#featured` / `#index` / `#notes` / `#now` / `#about` / `#contact`，改 id 记得同步导航与页脚。
- 文案原则：写具体的数字和动作，不写「赋能」「一站式」「零依赖」这类标签。
