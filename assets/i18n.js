/* ==========================================================================
   i18n —— 中英切换，零依赖
   三种标记法：
     data-i18n="key"            → 用字典里的整段（值里可以带 <br>，按 HTML 写入）
     data-i18n-ph="key"         → 只换输入框的 placeholder
     data-zh / data-en          → 生成内容（项目行、下载文件名说明）直接换文本
   首次访问跟随浏览器语言，手动切过之后记在 localStorage。
   ========================================================================== */
(() => {
  'use strict';

  const DICT = {
    zh: {
      'meta.title': 'MC5lan — 旧机器还在干活，我们给它写软件',
      'meta.desc': '一个小型软件工作室。做跑在 Windows 7、内网和断网环境里的工具：本地 AI 编程智能体、离线课件转换、档案扫描件还原。单文件交付，验收标准写清楚。',
      'skip': '跳到内容',

      'nav.products': '产品',
      'nav.download': '下载',
      'nav.capability': '能力',
      'nav.index': '项目',
      'nav.notes': '笔记',
      'nav.feedback': '反馈',
      'nav.featured': '精选',
      'nav.about': '关于',
      'nav.dlCta': '下载',
      'drawer.note': '单文件交付 · 断网可用 · 验收标准写清楚',

      'hero.eyebrow': '在跑 · 最新版本',
      'hero.title': '旧机器还在干活，<br>我们给它写软件。',
      'hero.lede': 'MC5lan 是一个人的软件工作室。接的多半是没人愿意接的活：Windows 7 上跑的本地 AI 编程智能体、把课件压成单个离线 HTML、把装订档案的扫描件还原成标准 A4。交付物是一个文件，断网能用，验收标准写在明面上。',
      'hero.cta1': '下载 WIN7Harness',
      'hero.cta1tag': '18.4 MB',
      'hero.cta2': '看全部产品',
      'hero.cta3': '有问题？反馈',
      'hero.meta1k': '最新版本',
      'hero.meta2k': '交付形态',
      'hero.meta2v': '单文件 · 安装包 · 便携包',
      'hero.meta3k': '跑在',
      'hero.meta3v': 'Win7 SP1 至 Win11',

      'term.l2': '单个二进制 18.4 MB，双击就跑',
      'term.l3': 'Windows 7 SP1 实机启动通过',
      'term.l4': '断网状态下完成一次完整回合',
      'term.l5': 'gate: 需要验证器证据才能标记 done',
      'term.l6': '等待验证器回执',
      'term.ready': '已就绪',

      'chip1': '一个文件，不用装环境',
      'chip2': 'Win7 SP1 实机跑过',
      'chip3': '断网照样用',

      'stat1': '件自己做的工具',
      'stat2': '个公开仓库，坏的也留着',
      'stat3': '最低支持到 SP1',
      'stat4': '个第三方请求',

      'prod.kicker': '产品 / Products',
      'prod.title': '六件东西，两件还在推。',
      'prod.lead': '共同点：拿走就能用，不需要先配一堆环境。上面两件是眼下主力，下面四件按需维护——用得少，但一坏就有人当天交不了差。',
      'prod.badge1': '主线 · 可下载',
      'prod.badge2': '主线 · 开发中',
      'prod.dl': '下载',
      'prod.readnote': '改造记录 →',
      'prod.repo': '仓库 →',
      'prod.cf': '把 PowerPoint、希沃白板课件转成单个 HTML 文件：矢量不失真，断网也能在班班通上放。',
      'prod.rs': '装订档案的平面扫描件，离线还原成方向端正的 A4 归档页。原件一个字节不动，只动副本。',
      'prod.private': '仓库未公开',
      'prod.srp': '军团补损官算 SRP 用的计算器。一艘船炸了，赔多少、谁签的字，一页算清。',
      'prod.km': 'KOOK 与 Mumble 之间的双向语音桥，带 AI 降噪和多人帧对齐混音。',

      'feat.repo': '仓库 →',
      'feat1.desc': 'Windows 7 SP1 上跑得起来的本地 AI 编程智能体。纯 Go 写的单个 exe，解压双击就能开工；断网、内网、气隙机房，功能一样全。会读写代码、跑构建和测试，会话只存在本机。',
      'feat1.f1k': '体积',
      'feat1.f1v': '18.4 MB，一个文件',
      'feat1.f2k': '环境',
      'feat1.f3k': '更新',
      'feat2.desc': '本地 AI 编程 Agent，但它没有「宣布完成」的权限。模型只能提议完成，真正写 done 的是 Gate——只有跑过、通过、且能被验证器接地的证据才允许。没有证据的「我修好了」，退出码 4。',
      'feat2.f1k': '真值',
      'feat2.f1v': '只来自验证器输出',
      'feat2.f2k': '判定',
      'feat2.f2v': '纯函数，可离线回放',
      'feat2.f3k': '回执',
      'feat2.f3v': '哈希链，可逐条校验',
      'gate.foot': 'done 只能由 Gate 写入，模型没有这个权限',

      'receipt.title': '验证回执',
      'receipt.k1': '构建',
      'receipt.k2': '运行',
      'receipt.k3': '验收',
      'receipt.ok': '通过',

      'dl.kicker': '下载 / Download',
      'dl.title': '拿走一个文件，不用装任何东西。',
      'dl.lead': '同一个版本三种形态：安装包、单文件 exe、便携包。按机器选架构，装之前先看 SHA-256。',
      'dl.get': '下载',
      'dl.sha': 'SHA-256 校验值',
      'dl.extraK': '国内网络',
      'dl.extraD': 'GitHub 拉不动的时候，用下载器从 Gitee 镜像取同一个包。',
      'dl.verify': '下载完先验一下：Windows 上可用 <code>certutil -hashfile 文件 SHA256</code>，结果要和上面的值一致。',
      'dl.sums': '全部校验值 →',
      'dl.notes': '版本说明 →',
      'dl.req1k': '系统',
      'dl.req2k': '架构',
      'dl.req3k': '网络',
      'dl.req3v': '断网可用，只有下载这一步需要联网',
      'dl.req4k': '数据',
      'dl.req4v': '会话和配置只落在本机',
      'dl.modalKicker': '下载 WIN7Harness',
      'dl.modalFoot': '装完如果起不来，把系统版本和报错发到反馈里，我会回。',

      'cap.kicker': '能力 / Capability',
      'cap.title': '能接的活，和接得住的原因。',
      'cap.lead': '不是什么都接。下面这些是真做过、有交付物、能拿给你看的。',
      'cap.g1t': '旧系统兼容',
      'cap.g1d': 'Windows 7 SP1 / 32 位 / 4 GB 内存上限下把功能做全：运行时探测 API，缺什么降级什么，不用「请先升级系统」顶回去。',
      'cap.g2t': '离线与内网部署',
      'cap.g2d': '不依赖 CDN、不回调外网、不埋统计。气隙机器上拷进去就能跑，日志和会话只落在本机。',
      'cap.g3t': '单文件分发',
      'cap.g3d': '静态链接的 Go、自解包归档、外加一份 SHA-256。发一个 exe 出去，比教对方配环境省事。',
      'cap.g4t': '课件与文档',
      'cap.g4d': 'PPT、希沃白板、Word、Excel 的读写与转换；能把复杂排版压成单页 HTML 或 PDF，保留矢量。',
      'cap.g5t': '本地 AI 与工具链',
      'cap.g5d': '本地模型的接入、上下文管理、断线续跑；给 Agent 加可验证的完成门禁，而不是靠提示词自觉。',
      'cap.g6t': '验收标准',
      'cap.g6d': '开工前先写清「什么样算做完」，交付时附上跑过的证据。做不到的写进说明，不拿话术补。',

      'pr.s1t': '说清场景',
      'pr.s1d': '机器型号、系统、网络条件、现在靠什么干活。越具体越省时间。',
      'pr.s2t': '先跑一遍',
      'pr.s2d': '拿现有产品在你机器上试，能覆盖就不必新写；不能覆盖的，先给验收标准。',
      'pr.s3t': '交付单文件',
      'pr.s3d': '一个 exe 或一个包，附校验值和说明；后续改动走版本号，能回退。',
      'pr.kicker': '怎么开始 / How it starts',

      'idx.kicker': '项目 / Index',
      'idx.lead': '写坏的也留着。删掉就当没发生过。',
      'idx.all': '全部仓库',
      'state.live': '在跑',
      'state.stopped': '停了',
      'state.fail': '坟',
      'badge.fail': '失败',

      'notes.kicker': '笔记 / Notes',
      'notes.title': '想不清楚的时候，就写下来。',
      'notes.lead': '一篇论文和一篇改造记录，都是关于同一件事：怎么让「完成」这句话不再由模型说了算。',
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

      'now.kicker': '现在 / Now',
      'now.title': '手头正在推的事。',
      'now.when': '2026 年 12 月',
      'now.desc': '已经能跑：会话、工具调用、构建与测试、离线模型接入。现在在收拾的是长任务那一摊——断线续跑、上下文压缩、Windows 下的进程树清理。',
      'now.i1': '把真实模型跑出来的 bug 一条条补掉<em>真实模型比单元测试更会找接线问题</em>',
      'now.i2': '给 Windows Defender 那类环境补验收标准<em>性能不达标就改标准，不把 25.7s 写成 3s</em>',
      'now.i3': '把已知限制写进 release notes<em>没做到的事也写清楚</em>',
      'now.wait': '排队中',
      'now.q1t': 'WIN7Harness 的自检',
      'now.q1d': '把「这台机器到底能不能跑」变成一条命令能回答的事：显存、可用内存、系统补丁、有没有网，一次报清楚。',
      'now.wait2': '也一直没停',
      'now.q2t': '课件与档案那两条线',
      'now.q2d': 'CoursewareForge 在跟着希沃的格式变化修解析；restoria 在处理更歪的装订边。用得少，但一坏就是有人当天交不了差。',

      'about.kicker': '关于 / About',
      'about.title': '为什么老盯着那些没人要的机器。',
      'about.p1': '因为我见过太多次同一种场景：一台机器上装着一套跑了好多年的工作流程，硬件没坏、人还在用，只是软件先不支持了。升级系统要换硬件，换硬件要走预算，预算批下来之前，活还得干。这时候缺的不是新技术，是一个肯为旧东西写代码的人。',
      'about.p2': '所以东西都往一个方向做：能静态链接就静态链接，能用标准库就不引框架，能在本地算完就不发请求，能一个文件解决就绝不给你一个目录。不是不喜欢新东西，是那些机器装不下新东西，而那些活又必须照常干。',
      'about.p3': '一个人做东西的代价很实在：没有人帮你 review，没有人接你半夜的锅，写坏的只能自己认。好处也很实在——不用开会决定要不要做一个按钮。',
      'about.p4': '剩下时间在 EVE 里待着，偶尔给军团写点基建。',
      'about.quote': '没有证据的「我修好了」，不算完成。',
      'about.cite': '写这些东西时唯一的规矩',

      'fb.kicker': '反馈 / Feedback',
      'fb.title': '用了出问题，或者有想加的东西。',
      'fb.lead': '这个站没有后端，也没有统计。表单填完会在本机拼成一条 GitHub issue，你确认后才发出去；不想用 GitHub，也可以直接发邮件。',
      'fb.p1k': '报问题',
      'fb.p1v': '带上版本号、系统版本、报错原文。能复现的最快修。',
      'fb.p2k': '提需求',
      'fb.p2v': '写清现在怎么干、卡在哪一步。不一定都做，但都会回。',
      'fb.p3k': '合作',
      'fb.p3v': '内网部署、旧机器适配、课件批量转换，这几类可以谈。',
      'fb.mail': '改用邮件',
      'fb.issue': '直接开 issue',
      'fb.f1': '类型',
      'fb.f2': '版本',
      'fb.f3': '一句话标题',
      'fb.f4': '详细说明',
      'fb.f5': '怎么联系你（可选）',
      'fb.k1': '问题报告',
      'fb.k2': '功能建议',
      'fb.k3': '合作咨询',
      'fb.k4': '其他',
      'fb.ph1': '例如：Win7 上装完双击没反应',
      'fb.ph2': '系统版本、机器配置、你做了什么、看到了什么。能贴报错原文最好。',
      'fb.ph3': '邮箱 / QQ / GitHub 用户名',
      'fb.hint': '内容只用于拼一条 issue，不会上传到别的地方。点下面按钮后，会打开 GitHub 的提交页，你在那里点一次提交。',
      'fb.submit': '生成 issue 并提交',
      'fb.copy': '复制成文本',
      'fb.msgOk': '已在新标签页打开 GitHub，确认后用「Submit new issue」提交。若被浏览器拦截，请允许弹出窗口，或用「复制成文本」。',
      'fb.msgCopied': '已复制到剪贴板，可以直接粘到邮件或 issue 里。',
      'fb.msgBad': '标题和详细说明都得填。',
      'fb.msgFail': '复制没成功，请手动全选下面的文本。',

      'contact.kicker': '联系 / Contact',
      'contact.title': '先把东西给你用，再谈别的。',
      'contact.lead': '旧机器、离线部署、完成权与验证器、课件转换，这几样我能聊很久。想拆哪个仓库，直接开 issue 也行。',
      'contact.top': '回到顶部',

      'foot.tagline': '旧机器还在转，<br>就还有人得给它写软件。',
      'foot.products': '产品',
      'foot.page': '页面',
      'foot.contact': '联系',
      'foot.mail': '邮件',
      'foot.legal': '手写 HTML · 无统计 · 无第三方请求',
    },

    en: {
      'meta.title': 'MC5lan — old machines still work, so we write software for them',
      'meta.desc': 'A one-person software studio building tools for Windows 7, intranets and offline machines: a local AI coding agent, offline courseware conversion, scan restoration. Single-file delivery, acceptance criteria written down.',
      'skip': 'Skip to content',

      'nav.products': 'Products',
      'nav.download': 'Download',
      'nav.capability': 'Capability',
      'nav.index': 'Index',
      'nav.notes': 'Notes',
      'nav.feedback': 'Feedback',
      'nav.featured': 'Featured',
      'nav.about': 'About',
      'nav.dlCta': 'Download',
      'drawer.note': 'One file · works offline · criteria written down',

      'hero.eyebrow': 'Shipping · latest',
      'hero.title': 'Old machines still work.<br>We write the software.',
      'hero.lede': 'MC5lan is a studio of one. Most of the work is what nobody else wants: a local AI coding agent that runs on Windows 7, courseware flattened into a single offline HTML file, flatbed scans of bound archives restored to standard A4. The deliverable is one file, it works with the network unplugged, and the acceptance criteria are written where you can read them.',
      'hero.cta1': 'Download WIN7Harness',
      'hero.cta1tag': '18.4 MB',
      'hero.cta2': 'See all products',
      'hero.cta3': 'Something broken? Tell me',
      'hero.meta1k': 'Latest',
      'hero.meta2k': 'Ships as',
      'hero.meta2v': 'single exe · installer · portable zip',
      'hero.meta3k': 'Runs on',
      'hero.meta3v': 'Win7 SP1 through Win11',

      'term.l2': 'single binary, 18.4 MB — double-click and go',
      'term.l3': 'booted on a real Windows 7 SP1 box',
      'term.l4': 'finished a full turn with the network off',
      'term.l5': 'gate: verifier evidence required to mark done',
      'term.l6': 'waiting for verifier receipt',
      'term.ready': 'ready',

      'chip1': 'one file, no environment to set up',
      'chip2': 'ran on Win7 SP1',
      'chip3': 'works offline',

      'stat1': 'tools I built',
      'stat2': 'public repos, broken ones kept',
      'stat3': 'lowest supported is SP1',
      'stat4': 'third-party requests',

      'prod.kicker': 'Products',
      'prod.title': 'Six things. Two still being pushed.',
      'prod.lead': 'Common thread: you can take it and use it, no environment to configure first. The top two are the focus right now; the four below are maintained as needed — rarely used, but when they break someone cannot finish the day’s work.',
      'prod.badge1': 'Main line · downloadable',
      'prod.badge2': 'Main line · in progress',
      'prod.dl': 'Download',
      'prod.readnote': 'How it was built →',
      'prod.repo': 'Repository →',
      'prod.cf': 'Turns PowerPoint and Seewo whiteboard decks into one HTML file: vectors stay sharp, and it plays on a classroom panel with no network.',
      'prod.rs': 'Flatbed scans of bound archives, restored offline into upright A4 pages. The original file is untouched, byte for byte — only the copy changes.',
      'prod.private': 'Repository not public',
      'prod.srp': "A calculator for the corp's reimbursement officer. A ship dies; how much is paid, and who signed off — one page.",
      'prod.km': 'A two-way voice bridge between KOOK and Mumble, with AI denoise and multi-person frame-aligned mixing.',

      'feat.repo': 'Repository →',
      'feat1.desc': 'A local AI coding agent that runs on Windows 7 SP1. One statically linked Go binary: unzip, double-click, start working. Offline, intranet, air-gapped — same features. It reads and writes code, runs builds and tests, and keeps every session on the machine.',
      'feat1.f1k': 'Size',
      'feat1.f1v': '18.4 MB, one file',
      'feat1.f2k': 'Target',
      'feat1.f3k': 'Updated',
      'feat2.desc': "A local AI coding agent that is not allowed to declare itself done. The model can propose completion; the Gate writes done, and only when evidence actually ran, passed, and can be grounded by a verifier. “I fixed it” with no evidence exits with code 4.",
      'feat2.f1k': 'Truth',
      'feat2.f1v': 'verifier output only',
      'feat2.f2k': 'Decision',
      'feat2.f2v': 'pure function, replayable offline',
      'feat2.f3k': 'Receipt',
      'feat2.f3v': 'hash-chained, auditable',
      'gate.foot': 'Only the Gate can write done. The model has no such permission.',

      'receipt.title': 'Verification receipt',
      'receipt.k1': 'build',
      'receipt.k2': 'run',
      'receipt.k3': 'accept',
      'receipt.ok': 'pass',

      'dl.kicker': 'Download',
      'dl.title': 'Take one file. Install nothing.',
      'dl.lead': 'The same release in three shapes: installer, single exe, portable zip. Pick the architecture that matches the machine, and check the SHA-256 before you run it.',
      'dl.get': 'Download',
      'dl.sha': 'SHA-256 checksum',
      'dl.extraK': 'Mainland network',
      'dl.extraD': 'When GitHub will not load, this helper pulls the same package from a Gitee mirror.',
      'dl.verify': 'Verify before you run: on Windows use <code>certutil -hashfile FILE SHA256</code> and compare it with the value above.',
      'dl.sums': 'All checksums →',
      'dl.notes': 'Release notes →',
      'dl.req1k': 'System',
      'dl.req2k': 'Arch',
      'dl.req3k': 'Network',
      'dl.req3v': 'Works offline; only the download needs a connection',
      'dl.req4k': 'Data',
      'dl.req4v': 'Sessions and settings stay on this machine',
      'dl.modalKicker': 'Download WIN7Harness',
      'dl.modalFoot': 'If it will not start, send the OS version and the error through the feedback form. I answer.',

      'cap.kicker': 'Capability',
      'cap.title': 'What I take on, and why it holds up.',
      'cap.lead': 'Not everything. These are things actually built, with deliverables you can look at.',
      'cap.g1t': 'Old-system compatibility',
      'cap.g1d': 'Full features under Windows 7 SP1, 32-bit, and a 4 GB memory ceiling: probe for APIs at runtime, degrade what is missing instead of answering “please upgrade first”.',
      'cap.g2t': 'Offline and intranet deployment',
      'cap.g2d': 'No CDN, no outbound callbacks, no analytics. Copy it onto an air-gapped box and run; logs and sessions stay local.',
      'cap.g3t': 'Single-file distribution',
      'cap.g3d': 'Statically linked Go, a self-extracting archive, plus a SHA-256. Sending one exe beats teaching someone to set up a toolchain.',
      'cap.g4t': 'Decks and documents',
      'cap.g4d': 'Read and write PowerPoint, Seewo whiteboard, Word and Excel; flatten complex layouts into a single HTML page or PDF with vectors intact.',
      'cap.g5t': 'Local AI and tooling',
      'cap.g5d': 'Local model integration, context management, resume after a dropped connection; verifiable completion gates instead of hoping the prompt is followed.',
      'cap.g6t': 'Acceptance criteria',
      'cap.g6d': 'Define what “done” means before starting, and ship the evidence that it ran. What did not get done goes in the notes, without spin.',

      'pr.s1t': 'Describe the scene',
      'pr.s1d': 'Machine, OS, network conditions, what people use today. The more concrete, the less time it takes.',
      'pr.s2t': 'Try it first',
      'pr.s2d': 'Run the existing product on your machine. If it covers the work, nothing needs writing; if it does not, we agree the criteria first.',
      'pr.s3t': 'Ship one file',
      'pr.s3d': 'An exe or a package with checksums and notes; later changes go through version numbers and can be rolled back.',
      'pr.kicker': 'How it starts',

      'idx.kicker': 'Index',
      'idx.lead': 'I keep the broken ones. Deleting them is how you pretend it never happened.',
      'idx.all': 'All repositories',
      'state.live': 'running',
      'state.stopped': 'paused',
      'state.fail': 'dead',
      'badge.fail': 'failed',

      'notes.kicker': 'Notes',
      'notes.title': 'When I cannot think straight, I write it down.',
      'notes.lead': 'One paper and one engineering note, both about the same thing: making the word “done” something the model does not get to decide.',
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

      'now.kicker': 'Now',
      'now.title': 'What I am pushing on right now.',
      'now.when': 'December 2026',
      'now.desc': 'Sessions, tool calls, builds and tests, offline model wiring all work. What I am cleaning up now is the long-task side — resuming after disconnects, context compression, killing the process tree on Windows.',
      'now.i1': 'Work through the bugs real models exposed<em>real models find wiring problems unit tests never will</em>',
      'now.i2': 'Define acceptance criteria for Defender-class machines<em>when the target is missed, rewrite the target — don’t write 25.7s as 3s</em>',
      'now.i3': 'Write the known limits into the release notes<em>including what I did not do</em>',
      'now.wait': 'Queued',
      'now.q1t': 'A self-check for WIN7Harness',
      'now.q1d': 'Turn “can this machine run it?” into a single command: VRAM, free memory, patch level, network — reported in one pass.',
      'now.wait2': 'Never stopped',
      'now.q2t': 'The courseware and archive lines',
      'now.q2d': 'CoursewareForge keeps chasing Seewo format changes; restoria is handling more badly skewed bindings. Rarely used, but when they break someone cannot finish the day’s work.',

      'about.kicker': 'About',
      'about.title': 'Why I keep staring at machines nobody wants.',
      'about.p1': 'Because I have seen the same scene too many times: a machine running a workflow that is years old. Nothing is broken, someone still uses it daily — the software simply stopped supporting it. Upgrading means new hardware, new hardware means a budget, and until the budget clears the work still has to happen. What is missing there is not new technology. It is someone willing to write code for old things.',
      'about.p2': 'So everything I build leans one way: static linking over dynamic, standard library over frameworks, local computation over requests, one file over a directory. Not because I dislike new tools — those machines cannot hold them, and the work still has to get done.',
      'about.p3': 'Working alone has a real cost: nobody reviews your code, nobody takes the 2am page, and if you break it you own it. It has a real benefit too — no meeting about whether to add a button.',
      'about.p4': 'The rest of the time I am in EVE, occasionally writing infrastructure for the corp.',
      'about.quote': '“I fixed it” without evidence is not done.',
      'about.cite': 'The only rule I write by',

      'fb.kicker': 'Feedback',
      'fb.title': 'Something broke, or something is missing.',
      'fb.lead': 'This site has no backend and no analytics. The form assembles a GitHub issue in your browser; nothing leaves until you confirm it. If you would rather not use GitHub, email works.',
      'fb.p1k': 'Bug',
      'fb.p1v': 'Version, OS build, the error text as it appeared. Reproducible ones get fixed first.',
      'fb.p2k': 'Request',
      'fb.p2v': 'What you do today, and where it stops. Not everything gets built, but everything gets an answer.',
      'fb.p3k': 'Work',
      'fb.p3v': 'Intranet deployment, old-machine ports, batch courseware conversion — those are open for discussion.',
      'fb.mail': 'Use email instead',
      'fb.issue': 'Open an issue directly',
      'fb.f1': 'Kind',
      'fb.f2': 'Version',
      'fb.f3': 'One-line title',
      'fb.f4': 'Details',
      'fb.f5': 'How to reach you (optional)',
      'fb.k1': 'Bug report',
      'fb.k2': 'Feature request',
      'fb.k3': 'Work enquiry',
      'fb.k4': 'Other',
      'fb.ph1': 'e.g. installed on Win7, double-click does nothing',
      'fb.ph2': 'OS build, machine specs, what you did, what you saw. Paste the raw error if you have it.',
      'fb.ph3': 'Email / GitHub handle',
      'fb.hint': 'The text is only used to build an issue; nothing is uploaded anywhere. The button opens GitHub’s new-issue page, where you press submit once.',
      'fb.submit': 'Build issue and open GitHub',
      'fb.copy': 'Copy as text',
      'fb.msgOk': 'GitHub opened in a new tab — press “Submit new issue” there. If the browser blocked it, allow pop-ups or use “Copy as text”.',
      'fb.msgCopied': 'Copied to the clipboard. Paste it into an email or an issue.',
      'fb.msgBad': 'Both the title and the details are required.',
      'fb.msgFail': 'Copy failed — select the text below and copy it manually.',

      'contact.kicker': 'Contact',
      'contact.title': 'Get the software in your hands first.',
      'contact.lead': 'Old machines, offline deployment, completion rights and verifiers, courseware conversion — I can talk about those for hours. Filing an issue on any repo works too.',
      'contact.top': 'Back to top',

      'foot.tagline': 'As long as old machines keep turning,<br>someone has to keep writing software for them.',
      'foot.products': 'Products',
      'foot.page': 'Pages',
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
    for (const el of document.querySelectorAll('[data-i18n-ph]')) {
      const value = dict[el.dataset.i18nPh];
      if (value != null) el.setAttribute('placeholder', value);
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
