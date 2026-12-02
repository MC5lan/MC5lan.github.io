/* ==========================================================================
   i18n —— 中英切换，零依赖
   两种标记法：
     data-i18n="key"            → 用字典里的整段（值里可以带 <br>，按 HTML 写入）
     data-zh / data-en          → 生成内容（项目行、文章正文）直接换文本
   首次访问跟随浏览器语言，手动切过之后记在 localStorage。
   ========================================================================== */
(() => {
  'use strict';

  const DICT = {
    zh: {
      'meta.title': 'MC5lan — 旧机器还转着，我给它写软件',
      'meta.desc': '个人开发者。做跑在 Windows 7、4GB 显存和断网机房里的工具，也写关于完成权、验证器证据和旧系统兼容的东西。',
      'skip': '跳到内容',

      'nav.featured': '精选',
      'nav.index': '项目',
      'nav.notes': '笔记',
      'nav.about': '关于',

      'hero.title': '旧机器还转着，<br>我给它写软件。',
      'hero.lede': '我是 MC5lan，一个人写东西。做的是那种没人愿意接的软件：跑在 Windows 7 上、只认一个 exe、断网也能干活。不是怀旧，是那些机器上面真的还有人每天在用它干活——系统没人维护了，活还在。',
      'hero.cta1': '看东西',
      'hero.meta1k': '公开仓库',
      'hero.meta1u': '个',
      'hero.meta2k': '平时在写',
      'hero.meta3k': '最近提交',

      'term.l2': '单个二进制 9.4 MB，双击就跑',
      'term.l3': 'Windows 7 SP1 实机启动通过',
      'term.l4': '断网状态下完成一次完整回合',
      'term.l5': 'gate: 需要验证器证据才能标记 done',
      'term.l6': '等待验证器回执',
      'term.ready': '已就绪',

      'chip1': '9.4 MB，一个文件',
      'chip2': 'Win7 SP1 实机跑过',
      'chip3': '断网照样用',

      'feat.kicker': '精选 / Featured',
      'feat.title': '两件目前最想拿出来看的。',
      'feat.lead': '一件在没人管的系统上跑智能体，一件把「说完成了」这件事变成模型没有权限做的事。',
      'feat.repo': '仓库 →',

      'feat1.desc': 'Windows 7 SP1 上跑得起来的本地 AI 编程智能体。纯 Go 写的单个 exe，解压双击就能开工；断网、内网、气隙机房，功能一样全。会读写代码、跑构建和测试，会话只存在本机。',
      'feat1.f1k': '体积',
      'feat1.f1v': '9.4 MB，一个文件',
      'feat1.f2k': '环境',
      'feat1.f3k': '语言',

      'receipt.title': '验证回执',
      'receipt.k1': '构建',
      'receipt.k2': '运行',
      'receipt.k3': '验收',
      'receipt.ok': '通过',

      'feat2.desc': '本地 AI 编程 Agent，但它没有「宣布完成」的权限。模型只能提议完成，真正写 done 的是 Gate——只有跑过、通过、且能被验证器接地的证据才允许。没有证据的「我修好了」，退出码 4。',
      'feat2.f1k': '真值',
      'feat2.f1v': '只来自验证器输出',
      'feat2.f2k': '判定',
      'feat2.f2v': '纯函数，可离线回放',
      'feat2.f3k': '回执',
      'feat2.f3v': '哈希链，可逐条校验',
      'gate.foot': 'done 只能由 Gate 写入，模型没有这个权限',

      'idx.kicker': '项目 / Index',
      'idx.title': '六个仓库，五个还能用，一个是坟。',
      'idx.lead': '写坏的也留着。删掉就当没发生过。',
      'idx.all': '全部仓库',
      'state.live': '在跑',
      'state.stopped': '停了',
      'state.fail': '坟',
      'badge.fail': '失败',

      'notes.kicker': '笔记 / Notes',
      'notes.title': '想不清楚的时候，就写下来。',
      'notes.lead': '关于验证、失败和旧系统兼容的记录。目前只有一篇，写得比较长。',
      'note.tag': 'HonestBoy CLI · 设计记录',
      'note.read': '约 15 分钟',
      'note.title': '模型可以继续说谎，但谎话没有写 done 的权限',
      'note.excerpt': '给一个本地 AI 编程 Agent 做「完成权」改造的过程：为什么提示词拦不住虚报、Gate 怎么用六项证据判定完成、三态探针怎么不用密钥就能验证门禁不是摆设，以及我们改过的验收标准和没做到的事。',
      'note.read2': '读全文 →',
      'note.pageTitle': '模型可以继续说谎，但谎话没有写 done 的权限 — MC5lan',
      'note.pageDesc': '给一个本地 AI 编程 Agent 做完成权改造的记录：真值分离、完成权外置、三态证据与门禁设计。',
      'paper.pageTitle': '构造性坦荡：面向本地编程智能体的信息溯源隔离与完成门禁 — MC5lan',
      'paper.pageDesc': '论文：把完成权从模型手里拿走——真值分离、完成权外置、形态一致性三条命题，与四项机制、六项指标、四项测试流程。',
      'note2.tag': '论文 · HonestBoy CLI',
      'note2.read': '约 40 分钟',
      'note2.title': '构造性坦荡：面向本地编程智能体的信息溯源隔离与完成门禁',
      'note2.excerpt': '把「未经核实即宣称完成」当作结构性失效处理：三条命题、四项机制（溯源标记、分级验证器、完成闸门、失败账本）、三个形态观测量，以及一份内容稳定而形态全部漂移的案例记录。',
      'notes.title': '想不清楚的时候，就写下来。',
      'notes.lead': '一篇论文和一篇改造记录，都是关于同一件事：怎么让「完成」这句话不再由模型说了算。',

      'now.kicker': '现在 / Now',
      'now.title': '手头正在推的事。',
      'now.when': '2026 年 12 月',
      'now.desc': 'v1.0.0-rc.1 已经能跑：Gate、回执哈希链、三态探针、计划模式都通了。现在在收拾的是长任务那一摊——断线续跑、上下文压缩、Windows 下的进程树清理。',
      'now.i1': '把真实模型跑出来的 bug 一条条补掉<em>真实模型比单元测试更会找接线问题</em>',
      'now.i2': '给 Windows Defender 那类环境补验收标准<em>性能不达标就改标准，不把 25.7s 写成 3s</em>',
      'now.i3': '把已知限制写进 release notes<em>没做到的事也写清楚</em>',
      'now.wait': '排队中',
      'now.q1t': 'WIN7Harness 的自检',
      'now.q1d': '把「这台机器到底能不能跑」变成一条命令能回答的事：显存、可用内存、系统补丁、有没有网，一次报清楚。',
      'now.wait2': '也一直没停',
      'now.q2t': '军团那边的小工具',
      'now.q2d': '语音桥和 SRP 计算器都还在用，坏一次就有人半夜在语音里骂，所以修得比谁都快。',

      'about.kicker': '关于 / About',
      'about.title': '为什么老盯着那些没人要的机器。',
      'about.p1': '因为我见过太多次同一种场景：一台机器上装着一套跑了好多年的工作流程，硬件没坏、人还在用，只是软件先不支持了。升级系统要换硬件，换硬件要走预算，预算批下来之前，活还得干。这时候缺的不是新技术，是一个肯为旧东西写代码的人。',
      'about.p2': '所以我的东西都往一个方向做：能静态链接就静态链接，能用标准库就不引框架，能在本地算完就不发请求，能一个文件解决就绝不给你一个目录。不是不喜欢新东西，是那些机器装不下新东西，而那些活又必须照常干。',
      'about.p3': '一个人做东西的代价是很实在的：没有人帮你 review，没有人接你半夜的锅，写坏的只能自己认。好处也很实在——不用开会决定要不要做一个按钮。我写的每一样东西，基本都先因为我自己要用，或者被朋友缠着要。',
      'about.p4': '剩下时间在 EVE 里待着，偶尔给军团写点基建。',
      'about.quote': '没有证据的「我修好了」，不算完成。',
      'about.cite': '写这些东西时唯一的规矩',

      'contact.kicker': '联系 / Contact',
      'contact.title': '这里是展示，不是接单。',
      'contact.lead': '但技术问题随便问——旧机器、离线部署、完成权与验证器、EVE 军团基建，这几样我能聊很久。想拆哪个仓库，直接开 issue 也行。',
      'contact.top': '回到顶部',

      'foot.tagline': '旧机器还在转，<br>就还有人得给它写软件。',
      'foot.page': '页面',
      'foot.repos': '仓库',
      'foot.contact': '联系',
      'foot.mail': '邮件',
      'foot.legal': '手写 HTML · 无统计 · 无第三方请求',
    },

    en: {
      'meta.title': 'MC5lan — old machines still turn, so I write software',
      'meta.desc': 'A solo developer building local tools that run on Windows 7, 4 GB of VRAM, and networks that do not exist.',
      'skip': 'Skip to content',

      'nav.featured': 'Featured',
      'nav.index': 'Index',
      'nav.notes': 'Notes',
      'nav.about': 'About',

      'hero.title': 'Old machines still turn.<br>I write the software.',
      'hero.lede': "I'm MC5lan, working alone. I build the kind of software nobody else wants to touch: runs on Windows 7, ships as a single exe, works with the network unplugged. That's not nostalgia — those machines are still doing real work every day. The OS lost its support; the work didn't.",
      'hero.cta1': 'See the work',
      'hero.meta1k': 'Public repos',
      'hero.meta1u': 'repos',
      'hero.meta2k': 'Mostly writing',
      'hero.meta3k': 'Last commit',

      'term.l2': 'single binary, 9.4 MB — double-click and go',
      'term.l3': 'booted on a real Windows 7 SP1 box',
      'term.l4': 'finished a full turn with the network off',
      'term.l5': 'gate: verifier evidence required to mark done',
      'term.l6': 'waiting for verifier receipt',
      'term.ready': 'ready',

      'chip1': '9.4 MB, one file',
      'chip2': 'ran on Win7 SP1',
      'chip3': 'works offline',

      'feat.kicker': 'Featured',
      'feat.title': 'Two things I most want you to see.',
      'feat.lead': 'One runs an agent on an OS nobody patches. One takes away a model’s permission to declare itself finished.',
      'feat.repo': 'Repository →',

      'feat1.desc': "A local AI coding agent that runs on Windows 7 SP1. One statically linked Go binary: unzip, double-click, start working. Offline, intranet, air-gapped — same features. It reads and writes code, runs builds and tests, and keeps every session on the machine.",
      'feat1.f1k': 'Size',
      'feat1.f1v': '9.4 MB, one file',
      'feat1.f2k': 'Target',
      'feat1.f3k': 'Language',

      'receipt.title': 'Verification receipt',
      'receipt.k1': 'build',
      'receipt.k2': 'run',
      'receipt.k3': 'accept',
      'receipt.ok': 'pass',

      'feat2.desc': "A local AI coding agent that is not allowed to declare itself done. The model can propose completion; the Gate writes done, and only when evidence actually ran, passed, and can be grounded by a verifier. “I fixed it” with no evidence exits with code 4.",
      'feat2.f1k': 'Truth',
      'feat2.f1v': 'verifier output only',
      'feat2.f2k': 'Decision',
      'feat2.f2v': 'pure function, replayable offline',
      'feat2.f3k': 'Receipt',
      'feat2.f3v': 'hash-chained, auditable',
      'gate.foot': 'Only the Gate can write done. The model has no such permission.',

      'idx.kicker': 'Index',
      'idx.title': 'Six repos. Five still work. One is a grave.',
      'idx.lead': 'I keep the broken ones. Deleting them is how you pretend it never happened.',
      'idx.all': 'All repositories',
      'state.live': 'running',
      'state.stopped': 'paused',
      'state.fail': 'dead',
      'badge.fail': 'failed',

      'notes.kicker': 'Notes',
      'notes.title': 'When I cannot think straight, I write it down.',
      'notes.lead': 'Notes on verification, failure, and keeping old systems alive. One so far, and it is long.',
      'note.tag': 'HonestBoy CLI · design note',
      'note.read': '15 min read',
      'note.title': 'The model can keep lying. It just cannot write done.',
      'note.excerpt': 'How I rebuilt a local AI coding agent so it cannot claim completion: why prompts do not stop false reporting, how the Gate grounds completion in six evidence checks, how a keyless probe proves the gate is not theatre — plus the acceptance criteria I had to rewrite and the things I did not finish.',
      'note.read2': 'Read it →',
      'note.pageTitle': 'The model can keep lying. It just cannot write done. — MC5lan',
      'note.pageDesc': 'How completion rights were removed from a local AI coding agent: truth separation, externalised completion, three-state evidence, and gate design.',
      'paper.pageTitle': 'Constructive Candor: Provenance Isolation and a Completion Gate for Local Coding Agents — MC5lan',
      'paper.pageDesc': 'A paper on taking completion authority away from the model: three propositions, four mechanisms, six metrics, four test protocols.',
      'note2.tag': 'Paper · HonestBoy CLI',
      'note2.read': '40 min read',
      'note2.title': 'Constructive Candor: Provenance Isolation and a Completion Gate for Local Coding Agents',
      'note2.excerpt': 'Treating “claimed done without verification” as a structural failure: three propositions, four mechanisms (provenance tags, graded verifiers, a completion gate, a failure ledger), three shape observables — plus a case where content stayed stable while every shape signal drifted.',
      'notes.title': 'When I cannot think straight, I write it down.',
      'notes.lead': 'One paper and one engineering note, both about the same thing: making the word “done” something the model does not get to decide.',

      'now.kicker': 'Now',
      'now.title': 'What I am pushing on right now.',
      'now.when': 'December 2026',
      'now.desc': 'v1.0.0-rc.1 runs: gate, hash-chained receipts, the three-state probe, plan mode. What I am cleaning up now is the long-task side — resuming after disconnects, context compression, killing the process tree on Windows.',
      'now.i1': 'Work through the bugs real models exposed<em>real models find wiring problems unit tests never will</em>',
      'now.i2': 'Define acceptance criteria for Defender-class machines<em>when the target is missed, rewrite the target — don’t write 25.7s as 3s</em>',
      'now.i3': 'Write the known limits into the release notes<em>including what I did not do</em>',
      'now.wait': 'Queued',
      'now.q1t': 'A self-check for WIN7Harness',
      'now.q1d': 'Turn “can this machine run it?” into a single command: VRAM, free memory, patch level, network — reported in one pass.',
      'now.wait2': 'Never stopped',
      'now.q2t': 'Small tools for the corp',
      'now.q2d': 'The voice bridge and the SRP calculator are still in use. When they break, someone is yelling on voice at 2am — so they get fixed faster than anything else.',

      'about.kicker': 'About',
      'about.title': 'Why I keep staring at machines nobody wants.',
      'about.p1': 'Because I have seen the same scene too many times: a machine running a workflow that is years old. Nothing is broken, someone still uses it daily — the software simply stopped supporting it. Upgrading means new hardware, new hardware means a budget, and until the budget clears the work still has to happen. What is missing there is not new technology. It is someone willing to write code for old things.',
      'about.p2': 'So everything I build leans one way: static linking over dynamic, standard library over frameworks, local computation over requests, one file over a directory. Not because I dislike new tools — those machines cannot hold them, and the work still has to get done.',
      'about.p3': 'Working alone has a real cost: nobody reviews your code, nobody takes the 2am page, and if you break it you own it. It has a real benefit too — no meeting about whether to add a button. Almost everything I have built started because I needed it, or because a friend would not stop asking.',
      'about.p4': 'The rest of the time I am in EVE, occasionally writing infrastructure for the corp.',
      'about.quote': '“I fixed it” without evidence is not done.',
      'about.cite': 'The only rule I write by',

      'contact.kicker': 'Contact',
      'contact.title': 'This is a showcase, not a shop.',
      'contact.lead': 'But technical questions are welcome — old machines, offline deployment, completion rights and verifiers, EVE corp infrastructure. I can talk about those for hours. Filing an issue on any repo works too.',
      'contact.top': 'Back to top',

      'foot.tagline': 'As long as old machines keep turning,<br>someone has to keep writing software for them.',
      'foot.page': 'Pages',
      'foot.repos': 'Repositories',
      'foot.contact': 'Contact',
      'foot.mail': 'Email',
      'foot.legal': 'Hand-written HTML · no analytics · no third-party requests',
    },
  };

  const KEY = 'mc5lan:lang';
  const root = document.documentElement;

  const norm = (value) => (/^zh\b/i.test(String(value || '')) ? 'zh' : 'en');

  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch (_) { /* 隐私模式 */ }

  let lang = stored === 'zh' || stored === 'en' ? stored : norm(navigator.language);

  const apply = (l) => {
    const dict = DICT[l];

    root.lang = l === 'zh' ? 'zh-CN' : 'en';
    root.dataset.lang = l;

    for (const el of document.querySelectorAll('[data-i18n]')) {
      const value = dict[el.dataset.i18n];
      if (value != null) el.innerHTML = value;
    }
    for (const el of document.querySelectorAll('[data-zh][data-en]')) {
      const value = l === 'zh' ? el.dataset.zh : el.dataset.en;
      if (value != null) el.innerHTML = value;
    }
    for (const el of document.querySelectorAll('[data-i18n-attr]')) {
      /* 形如 data-i18n-attr="aria-label:i18n.key" */
      const [attr, key] = el.dataset.i18nAttr.split(':');
      const value = dict[key];
      if (attr && value) el.setAttribute(attr, value);
    }

    /* 页面自己的 <title> 若带 data-i18n，就交给上面那轮循环，不在这里覆盖 */
    const ownTitle = document.querySelector('title[data-i18n]');
    if (!ownTitle && dict['meta.title']) document.title = dict['meta.title'];
    const desc = document.querySelector('meta[name="description"]');
    if (desc && dict['meta.desc']) desc.setAttribute('content', dict['meta.desc']);

    for (const el of document.querySelectorAll('[data-lang-label]')) {
      el.textContent = l === 'zh' ? 'EN' : '中';
    }

    document.dispatchEvent(new CustomEvent('langchange', { detail: l }));
  };

  const setLang = (l) => {
    lang = l === 'zh' ? 'zh' : 'en';
    try { localStorage.setItem(KEY, lang); } catch (_) { /* 忽略 */ }
    apply(lang);
  };

  apply(lang);

  const toggle = document.querySelector('[data-lang-toggle]');
  toggle?.addEventListener('click', () => setLang(lang === 'zh' ? 'en' : 'zh'));

  window.MC5lanI18N = {
    get lang() { return lang; },
    set: setLang,
    t: (key) => (DICT[lang] && DICT[lang][key]) || (DICT.zh[key] ?? key),
  };
})();
