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

## 数据怎么来的

首页的项目索引**不是手写的**，是从 GitHub 仓库自动生成的：

```bash
node scripts/build.mjs          # 用 data/projects.json 里现有数据重新渲染
node scripts/build.mjs --sync   # 先拉一遍 GitHub，再渲染
```

`--sync` 会拉 `MC5lan` 名下全部公开仓库，自动：

- 跳过 fork、归档仓库，以及 `exclude` 里列出的（默认排除仓库本身的 `MC5lan.github.io`）
- 更新语言、星数、最近推送日期、年份
- **新仓库自动进列表**，描述取该仓库在 GitHub 上的 Description
- **已删除/改名的仓库自动移除**
- 状态自动算：60 天内有推送 = 「在跑」，否则「停了」；标了 `"status": "失败"` 的固定为「坟」，且永远排在最后
- 首屏的「公开仓库 N 个」和「最近提交日期」也跟着更新
- 索引标题自动改成「六个仓库，五个还能用，一个是坟。」这样的实际数字

你在 `data/projects.json` 里手写的东西**不会被覆盖**：`desc`（中文描述）、`desc_en`（英文描述）、`status`、`order`（手动排序，越小越前）都保留。

```json
{
  "repo": "EVEonline-LLM",
  "status": "失败",
  "desc": "……",
  "desc_en": "……"
}
```

新仓库第一次同步后会自动进来，但只有中文描述（取 GitHub 上的 Description）；跑一次同步会打印 `! xxx: 缺 desc_en` 提醒你补英文。**不写中文描述的仓库，网站会显示 GitHub 上那段描述。**

描述跟着谁走，由你自己决定：

- 你在 `data/projects.json` 写了 `desc` / `desc_en` —— 那是你的文案，同步永远不覆盖。
- 删掉 `desc` / `desc_en` —— 下次同步自动用 GitHub 的描述，并且**持续跟着它变**（仓库描述改一个字，网站跟着改）。GitHub 的描述如果是「中文 / English」这么写的，会被自动拆成中英两条，卡片上只取第一句。
- 想让全部仓库都强制改回跟 GitHub 走：`node --use-system-ca scripts/build.mjs --sync --follow-github`。之后你再手写，就会重新变成「你的文案」。`

本机跑 `--sync` 如果报 `unable to verify the first certificate`（公司/系统代理换了证书），加 `--use-system-ca`：

```bash
node --use-system-ca scripts/build.mjs --sync
```

## 自动更新

`.github/workflows/sync.yml` 里挂了三种触发：

- 每天 UTC 03:17（北京时间 11:17）定时同步
- 手动触发（Actions 页面 → sync-projects → Run workflow）
- 改了 `scripts/build.mjs` 或 `data/projects.json` 并推到 `main` 时

有变化就自动提交并推送，GitHub Pages 跟着重新发布——也就是说：**你只管往仓库里推代码、写描述，网站自己会变。** 机器人自己的提交不会再触发一次（`if: github.actor != 'github-actions[bot]'`）。

想立刻生效，去 Actions 里点一次 Run workflow，等半分钟。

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

- 新增项目 = 在 GitHub 上建仓库、写 Description；下次同步自动进列表。想改文案就在 `data/projects.json` 里加同名条目写 `desc` / `desc_en`。
- `index.html` 里 `<!-- projects:start -->` 与 `<!-- projects:end -->` 之间由脚本生成，**不要手改**（含那一节的标题）。
- 想永久隐藏某个仓库：把名字加进 `data/projects.json` 的 `exclude`。
- 想收录 fork：把名字加进 `includeForks`。
- 锚点：`#featured` / `#index` / `#notes` / `#now` / `#about` / `#contact`，改 id 记得同步导航与页脚。
- 文案原则：写具体的数字和动作，不写「赋能」「一站式」「零依赖」这类标签。
- 「精选」「笔记」「现在」这三节是编辑内容，仍然手写——它们需要判断，不适合自动生成。
