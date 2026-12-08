# MC5lan.github.io

一个人的软件工作室主页。不是简历，也不是接单页——把做出来的东西摆出来，能下载、能反馈、能看记录。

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
  style.css                    ← tokens / 版式 / 组件 / 下载 / 反馈 / 移动端 / 打印
  site.js                      ← 交互：主题、顶栏、抽屉、进场、下载弹窗、反馈表单
  i18n.js                      ← 中英切换（字典 + 三种标记法）
  favicon.svg
data/
  projects.json                ← 作品数据的唯一来源（中英描述都在里面）
  releases.json                ← 下载页数据的唯一来源（版本、文件、SHA-256）
scripts/
  build.mjs                    ← 渲染首页的项目索引与下载区
  check.mjs                    ← 一致性自检（i18n 键、锚点、下载链接、版本号）
  shot.mjs                     ← 截图器（CDP 直连 Edge/Chrome，支持 --lang/--theme）
```

## 页面骨架

| 区块 | 锚点 | 内容 |
|---|---|---|
| 首屏 | — | 眉标（在跑 · 版本号）+ 一句话定位 + 三个 CTA + 元信息；右列终端面板 |
| 数据条 | — | 四格：在用工具数、公开仓库数（自动）、最低系统、第三方请求数 |
| 产品 | `#products` | 两件主线（WIN7Harness、HonestBoy-CLI）+ 四张产品小卡 |
| 下载 | `#download` | 版本号、架构切换（amd64 / 386）、三种形态（安装包 / 单文件 / 便携包）、SHA-256 折叠、国内镜像下载器、校验说明、环境要求 |
| 能力 | `#capability` | 六格能力 + 三段合作流程 |
| 项目 | `#index` | 仓库索引，含一个标「坟」的失败项目（自动生成） |
| 笔记 | `#notes` | 文章卡片，点进 `notes/` 下的详情页 |
| 现在 | `#now` | 正在推的事与排队中的事 |
| 关于 | `#about` | 为什么盯着旧机器、一个人干活的代价 |
| 反馈 | `#feedback` | 说明 + 表单（类型 / 版本 / 标题 / 详情 / 联系方式） |
| 联系 | `#contact` | 邮箱 + 链接 |

## 下载区怎么来的

`data/releases.json` 是唯一来源，`node scripts/build.mjs --sync` 会去 GitHub 拉 `MC5lan/WIN7Harness` 的最新 release：

- 自动认三种形态：`*-Setup.exe` → 安装包，`*-amd64.exe` / `*-386.exe` → 单文件，`*.zip` → 便携包
- 按文件名里的 `amd64` / `386` 分成两个架构页签
- `SHA256SUMS.txt` 会被下载解析，给每个文件填 `sha256`
- `WIN7Harness-Gitee-Downloader.exe` 单独归到「国内网络」那一栏
- 版本号、发布日期、release 页地址、校验值汇总链接一起更新

同步失败不会拦住整站构建：打印警告，继续用 `data/releases.json` 里的上一次数据。

`index.html` 里带 `data-release="tag|version|published"` 的 `<span>` 会被自动填上版本号，所以首屏眉标、产品卡、下载面板、反馈表单里的版本不会各写各的。

## 反馈区怎么工作

没有后端：表单在浏览器里拼成一段 issue 正文（带版本、联系方式、页面语言、UA），点「生成 issue 并提交」会在新标签页打开 GitHub 的 new-issue 页面，用户在那里按一次提交。另有「复制成文本」，走 `navigator.clipboard`，失败时退回 `textarea + execCommand`（老浏览器）。

表单只做本地校验（标题、详情必填），不发任何请求。

## 双语

`assets/i18n.js` 里两套字典，三种标记法：

- `data-i18n="key"` —— 文案走字典（值里可带 `<br>`）
- `data-i18n-ph="key"` —— 只换输入框的 placeholder
- `data-zh` / `data-en` —— 生成内容（项目行、下载文件说明）直接换

首次访问跟随浏览器语言，手动切过之后记在 `localStorage('mc5lan:lang')`。`<html lang>`、`<title>`、`meta description` 一起换。切语言时按钮显示的是「另一种语言」，反馈表单里的残留提示会一并清掉。

## 数据怎么来的

首页的项目索引和下载区**都不是手写的**：

```bash
node scripts/build.mjs          # 用现有 JSON 重新渲染
node scripts/build.mjs --sync   # 先拉 GitHub（仓库 + 最新 release），再渲染
node scripts/check.mjs          # 一致性自检，改动后建议跑
```

`--sync` 拉 `MC5lan` 名下全部公开仓库，自动：

- 跳过 fork、归档仓库，以及 `exclude` 里列出的（默认排除仓库本身的 `MC5lan.github.io`）
- 更新语言、星数、最近推送日期、年份
- **新仓库自动进列表**，描述取该仓库在 GitHub 上的 Description
- **已删除/改名的仓库自动移除**
- 状态自动算：60 天内有推送 = 「在跑」，否则「停了」；标了 `"status": "失败"` 的固定为「坟」，且永远排在最后
- 索引标题自动改成「六个仓库，五个还能用，一个是坟。」这样的实际数字

你在 `data/projects.json` 里手写的东西**不会被覆盖**：`desc`、`desc_en`、`status`、`order` 都保留。

```json
{
  "repo": "EVEonline-LLM",
  "status": "失败",
  "desc": "……",
  "desc_en": "……"
}
```

描述跟着谁走：

- 写了 `desc` / `desc_en` —— 那是你的文案，同步永远不覆盖
- 删掉 —— 下次同步自动用 GitHub 的描述，并持续跟着它变（GitHub 描述写成「中文 / English」会被自动拆成两条）
- 想全部强制改回跟 GitHub 走：`node --use-system-ca scripts/build.mjs --sync --follow-github`

本机跑 `--sync` 如果报 `unable to verify the first certificate`，加 `--use-system-ca`。

新版本发布后想让下载页立刻更新：去 Actions 点一次 **sync-projects → Run workflow**，等半分钟。

## 自动更新

`.github/workflows/sync.yml` 挂了四种触发：

- 每天 UTC 22:00（北京时间次日 06:00）定时同步
- 手动触发（Actions → sync-projects → Run workflow）
- 改了 `scripts/build.mjs` / `data/projects.json` / `data/releases.json` 并推到 `main`
- 同步完自动跑 `scripts/check.mjs`，自检不过就不提交

有变化才提交，GitHub Pages 跟着重新发布。机器人自己的提交不会再触发一次（`if: github.actor != 'github-actions[bot]'`）。

## 截图

```bash
node scripts/shot.mjs --out _shots/desktop.png                 # 整页，浅色，中文
node scripts/shot.mjs --out _shots/dark.png --theme dark       # 深色
node scripts/shot.mjs --out _shots/en.png --lang en            # 英文版
node scripts/shot.mjs --out _shots/mobile.png --width 390 --mobile
node scripts/shot.mjs --out _shots/dl.png --scroll "#download" --viewport   # 只看下载区
```

默认强制 `prefers-reduced-motion: reduce`，动画落到终态再拍。产物落在 `_shots/`，已忽略。

## 交互

- 顶栏滚动 8px 后加毛玻璃底，`rAF` 节流
- 桌面导航在 1080px 以上才出现，更窄走抽屉
- 移动抽屉：`aria-expanded` 同步、点链接收起、`Esc` 关闭、转屏到桌面宽度自动复位、打开时锁 `body` 滚动
- 首屏「下载」按钮直接开下载弹窗（`Esc` / 点遮罩关闭，焦点落回原按钮）；没有 JS 时退化成跳到 `#download`
- 下载区架构页签与弹窗里的页签共享同一个选择
- 主题切换走 View Transition API，不支持就直接切；首帧前从 `localStorage` 回填，避免闪白
- 滚动进场：IntersectionObserver，首屏元素直接放行

## 可读性约定

- 正文与次要文字过 WCAG AA：`--muted` 浅色 5.1:1、深色 5.4:1
- 彩色块上的字由 `bg` / `fg` 一对决定，浅字一律 `#F6F4EF`，黄底才用墨字
- 所有交互元素都有 `:focus-visible` 焦点环；弹窗卡片本身不画环（避免开窗时闪现整块红框）

## 发布

推到 `main`：Settings → Pages → Deploy from a branch → `main` / `(root)`。

## 约定

- 新增项目 = 在 GitHub 上建仓库、写 Description；下次同步自动进列表。想改文案就在 `data/projects.json` 加同名条目写 `desc` / `desc_en`。
- 新产品卡（`#products` 里的 `.prod-card`）是编辑内容，手写。
- `index.html` 里三对标记之间由脚本生成，**不要手改**：
  - `<!-- projects:start -->` / `<!-- projects:end -->`（项目索引）
  - `<!-- downloads:start -->` / `<!-- downloads:end -->`（下载面板）
  - `<!-- release-data:start -->` / `<!-- release-data:end -->`（内嵌的版本数据 JSON）
- 想永久隐藏某个仓库：把名字加进 `data/projects.json` 的 `exclude`。
- 想收录 fork：把名字加进 `includeForks`。
- 锚点：`#products` / `#download` / `#capability` / `#index` / `#notes` / `#now` / `#about` / `#feedback` / `#contact`，改 id 记得同步导航、页脚、404 和 `notes/` 里的导航。
- 改完文案或数据跑一遍 `node scripts/build.mjs && node scripts/check.mjs`。
- 文案原则：写具体的数字和动作，不写「赋能」「一站式」「零依赖」这类标签。
- 「产品」「能力」「现在」「反馈」这几节是编辑内容，仍然手写——它们需要判断，不适合自动生成。
