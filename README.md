# 大肥鱼的占卜屋

一个纯静态的玩梗小站：每日鱼签、赛博许愿池、摸鱼理由生成器、摸鱼计时器，还有五处会接话的看板娘鲸鲸。

- 线上地址（2026-12-28 上线并开启强制 HTTPS；2026-12-29 已发布深蓝星夜换装版）：<https://xn--9pry2jk2bwuv.icu/>（中文域名 <https://吉林大学.icu>）
- 代码仓库：<https://github.com/Pandorablindbox/dafeiyu-divination>
- 视觉主题（2026-12-29 换装）：**深海军蓝星夜 × 香槟金 × 奶油白瓷**。夜空、星屑与月晕托着首屏，占卜屋是奶油白瓷卡和金色胶带，许愿池落到深蓝夜空，摸鱼工具回到奶油底；五处鲸鲸从手绘 SVG 换成了五张有各自姿态的 WebP 立绘。
- 文案全部在 `content.json`，页面只负责读取和展示。
- 主视觉是看板娘鲸鲸：点她（或手机轻点）会换表情、换台词；抽签、许愿、要摸鱼理由和计时的时候，另外四处鲸鲸也会跟着换姿态、换情绪和气泡。
- 没有后台、没有账号、没有统计脚本、没有第三方请求，也不收集任何数据。
- 签文、愿望、摸鱼计时及清零确认都只存在当前浏览器的 `localStorage` 里，键名以 `dfy_` 开头；换设备、换浏览器或清浏览器数据后不会跟过去。

## 文件说明

| 文件 | 用途 |
| --- | --- |
| `content.json` | 全站文案、签库、祝福语、摸鱼词池，以及五处鲸鲸的全部台词、无障碍描述和情绪配置。改字只动它。 |
| `index.html` | 页面骨架：星空、首屏、占卜屋、许愿池、摸鱼工具、页脚；内联了许愿池水面等装饰 SVG，鲸鲸立绘用 `<img>` 本地加载。 |
| `style.css` | 基础布局、组件结构与原有淡彩主题。 |
| `theme.css` | 当前生效的“星夜与奶油白瓷”主题层，加载顺序在 `style.css` 之后；颜色、字体、鲸鲸立绘与各板块换装都在这里，改外观优先动它。 |
| `script.js` | 抽签、许愿动画、摸鱼理由、计时、本地存储，以及鲸鲸互动（按 `oracle.*` 换台词与 `data-mood`）。 |
| `assets/mascots/hero.webp` | 首屏挥手迎客的鲸鲸（760 × 965）。 |
| `assets/mascots/fortune.webp` | 占卜屋举签牌的鲸鲸（680 × 736）。 |
| `assets/mascots/wish.webp` | 许愿池捧金币的鲸鲸（680 × 753）。 |
| `assets/mascots/reason.webp` | 摸鱼理由旁托腮举奶茶的鲸鲸（680 × 688）。 |
| `assets/mascots/timer.webp` | 计时器旁抱闹钟的鲸鲸（680 × 788）。 |
| `assets/favicon.svg` | 站点小图标。 |
| `art-prompts.md` | 本次换装五张立绘的生图提示词档案，不参与页面加载；改画风时可复用。 |
| `CNAME` | GitHub Pages 自定义域名绑定文件（`xn--9pry2jk2bwuv.icu`）。 |

> 五张立绘原图（工作区 `图片/` 目录）没有改动，也没有上传进仓库；仓库里只有压缩后的 WebP。原始图片若丢失，可照 `art-prompts.md` 的提示词重新生成相近风格。`.devtools/`、`node_modules/`、系统缓存等已被 `.gitignore` 排除，不会随 Pages 发布。

## 怎么改文案（三种方式，挑一种）

改之前先记住三条：

1. JSON 用英文双引号，条目之间用英文逗号，**最后一项后面不加逗号**，不支持注释；文件编码保持 UTF-8。
2. 不要改左边的键名（如 `"tickets"`、`"title"`、`"oracle"`），只改右边的值；花括号占位符（如 `{no}`、`{max}`、`{wish}`、`{current}`、`{tier}`、`{minutes}`）原样保留。
3. 签面诗句里的 `\n` 表示换行，想分成两行就保留它；签的 `tier` 只能填 `大吉 / 中吉 / 小吉 / 末吉 / 小凶` 之一，`hex` 是幸运色圆点的颜色值，签的条数增减都行。

### 方式一：直接在 GitHub 网页上改（改几个字最省事）

1. 打开仓库，点进 `content.json`，再点右上角的铅笔图标（Edit this file）。
2. 按 `Ctrl+F` 搜想改的那句话，直接改引号里的文字。
3. 点 **Commit changes…**，写一句提交说明（如 `改签文`），提交到 `main` 分支。
4. 等 1–2 分钟 GitHub Pages 自动重新发布，刷新网站并强制刷新（`Ctrl+F5`）即可看到。iOS Safari 可关掉标签页重开。

### 方式二：本地编辑后推送（改得多时推荐）

1. 用 VS Code / 记事本等打开 `content.json` 修改并保存。
2. 先在本地预览，确认满意再提交：

   ```bash
   cd dafeiyu-divination
   python -m http.server 8000
   ```

   浏览器打开 <http://localhost:8000>。不要直接双击 `index.html`（`file://` 下浏览器会拦截读取 `content.json`）。改完刷新页面即可。若想连同测试签名一起看，在浏览器控制台执行 `localStorage.removeItem('dfy_fortune_v1')` 后刷新（只会清掉这台电脑当前浏览器里的今日签）。
3. 检查 JSON 有没有写坏（需要 Node.js）：

   ```bash
   node -e "JSON.parse(require('fs').readFileSync('content.json','utf8')); console.log('JSON OK')"
   ```

4. 推送到 GitHub：

   ```bash
   git add content.json
   git commit -m "更新文案"
   git push
   ```

### 方式三：把文件丢给 AI 改

把 `content.json` 发给 AI，说明「只改 `content.json`，键名、占位符和其他字段不要动」，例如：

> 把 `fortune.tickets` 里所有签的 `good`、`bad` 改得更适合大学生，语气再欠一点，保持每条 4–10 个字，其他字段不要改。

改完按方式二第 3 步验证 JSON，再提交推送。

## 文案都放在哪

| 想改什么 | 在 `content.json` 的位置 |
| --- | --- |
| 浏览器标题、SEO 描述、主题色 | `meta.title`、`meta.description`、`meta.themeColor` |
| 首屏店招、副标题、三枚卖点标签、贴纸、往下看提示 | `hero.*`（`hero.chipsAria` 是标签组的无障碍总览） |
| 首屏鲸鲸头顶的金框小牌、招呼语、轻点提示、无障碍名称、点击后的四句轮播台词（每句含 `mood` 和 `text`） | `oracle.hero.tag`、`greeting`、`tapHint`、`tapAria`、`tapLines` |
| 五处鲸鲸各自的金框小牌和无障碍描述 | `oracle.<角色>.tag`、`oracle.<角色>.alt`；角色键为 `fortune / wish / reason / timer`，主视觉在 `oracle.hero` |
| 占卜屋、许愿池、摸鱼理由、计时器旁鲸鲸的待机、忙碌、出错、清空等气泡 | `oracle.fortune.*`、`oracle.wish.*`、`oracle.reason.*`、`oracle.timer.*` |
| 许愿成功后鲸鲸的随机回应（`mood` + `text` 可增删） | `oracle.wish.saved` |
| 要摸鱼理由后鲸鲸的随机点评（`mood` + `text` 可增删） | `oracle.reason.replies` |
| 四个板块的标题、副标题、按钮、提示、无障碍标签 | `fortune`、`wish`、`slack`、`footer` 各段；另有少量 `a11y` 文案 |
| 占卜屋 24 张签 | `fortune.tickets`：`tier` 签种、`poem` 诗句、`note` 鱼嘴欠批注、`good` 今日宜、`bad` 今日忌、`color`/`hex` 幸运色 |
| 五个签种的口头禅、图标、配色、抽中后鲸鲸的台词 | `fortune.tiers`：`tagline`、`icon`、`tone`（`gold/rose/mint/sky/violet` 五选一）、`mood`、`say` |
| 卡片上的编号、标签格式、印章 | `fortune.card.*`、`fortune.stamp` |
| 「替我许一个」的 16 条随机祝福 | `wish.blessings`（每条最多 28 字） |
| 许愿输入框字数上限、提示、按钮、空/超长/存储失败提示、成功字幕 | `wish.maxLength`（默认 40）、`wish.placeholder`、`wish.emptyWarn`、`wish.tooLongWarn`、`wish.savedToast`、`wish.savedLive` 等 |
| 许愿池的隐私说明、计数格式、偷看/清空按钮 | `wish.privacyNote`、`wish.countTemplate`、`wish.countNote`、`wish.peek*`、`wish.clear*` |
| 摸鱼理由词池（4 组，每组 10 项，共 10000 种拼法） | `slack.reason.openers` 开头、`subjects` 主语、`actions` 动作、`endings` 收尾；拼接顺序见 `slack.reason.template`，数量提示见 `slack.reason.poolCount` |
| 摸鱼计时器的按钮、各种状态提示、12 条到点吐槽 | `slack.timer.*`（`quips` 是吐槽数组，`startButton`/`pauseButton`、`runningNote`、`milestoneNote`、`hourNote` 等） |
| 页脚金句、版权、免责声明、回到顶部 | `footer.*` |

**小提示**

- 签库条数、祝福条数、词池每组条数都可以增减，页面会按实际数组长度随机抽；`fortune.tickets` 里的编号是按顺序自动生成的，不用手写。
- `wish.maxLength` 改大改小后，输入框最大长度、字数计数和校验会一起生效。
- 鲸鲸的 `mood` 当前实际使用的值有 `happy`、`wink`、`star`、`calm`、`worried`、`cheer` 等，对应不同的小动作与气泡配色；填别的情绪名会按默认样式处理，建议从已有值里选。改 `text` 后记得每个气泡别写太长，手机上会换行。
- 许愿只保存在提交者的浏览器里，不会出现在别人的池子里；池底「偷看」也只显示本机自己投过的愿望。
- 只改文案不需要动 `index.html` / `style.css` / `theme.css` / `script.js`。如果新增了一种签种（例如「大凶」），还需要在 `fortune.tiers` 里加对应项并确保它的 `tone` 是已有配色之一。
- 页面里的 `data-text="a.b"` / `data-attr-aria-label="a.b"` 会从 `content.json` 的对应路径取值；删掉正在被引用的键会让该处空白或套用 `script.js` 的兜底提示，改键名时要全站一起搜。

## 想换外观时改哪

- 主题色、标题字体、月光、卡片、按钮和各板块换装都在 `theme.css` 顶部的 `:root` 变量与后面的分段覆盖里；它是叠在旧 `style.css` 之上的一层主题，两个文件都要保留且按现在的顺序引入。
- 五张鲸鲸图换图时，覆盖 `assets/mascots/` 下同名 WebP 即可（想压缩体积可在本地用转换工具导出有损 WebP，长边约 680–760 px）；同时改 `index.html` 里对应 `<img>` 的 `width`/`height` 为新的像素尺寸，避免首次加载抖动。换图后同步改 `content.json` 里 `oracle.<角色>.alt` 的文字描述。
- 想换主标题字体可在 `theme.css` 的 `--font-display` 改成本机已装的字体栈；站点没有外链字体、不会自动下载网络字体，能保证离线可看。

## 本地预览与检查

```bash
python -m http.server 8000      # 打开 http://localhost:8000
```

页面功能自测清单：

- 鱼签每天第一次点击抽一张，记住结果；刷新后仍是同一张；设置「再摇一次」会再抽一张彩蛋签，今日正签不变。
- 许愿输入文字后点「投币许愿」，池面出现金币、涟漪/星星，池底「偷看」能看到；换一个浏览器或隐身窗口打开，看不到之前的愿望，计数也从 0 开始。
- 「生成摸鱼理由」每次换一句；计时器开始/暂停/清零正常，关掉页面再回来如果没暂停会继续计时。
- 点首屏鲸鲸能轮播说话；抽到签、写完愿望、生成理由、计时器开始/暂停/到点时，旁边鲸鲸的图片/情绪和台词跟状态一致。
- 全程无报错，无外部字体/统计/接口请求。
- 手机（320–430 px）到平板、桌面（最高 1920 px）都无横向滚动条、无文字或按钮被裁切。

## 部署到 GitHub Pages + 自定义域名

仓库：<https://github.com/Pandorablindbox/dafeiyu-divination>。站点已按下面的流程上线；这段留作以后重建或迁移时参考，日常只改文案不用重复操作。

### 1. 推到 GitHub

在 GitHub 新建一个 **Public** 空仓库 `dafeiyu-divination`（不要初始化 README、`.gitignore`、License），然后在本目录执行：

```bash
git init -b main
git add .
git status                 # 确认只有站点源文件与 README，没有 .devtools
git commit -m "上线大肥鱼的占卜屋"
git remote add origin https://github.com/Pandorablindbox/dafeiyu-divination.git
git push -u origin main
```

如果 GitHub 账号还没配置 Git 身份，先补上邮箱和昵称（用 GitHub 的 no-reply 邮箱也可以）：

```bash
git config user.name "Pandorablindbox"
git config user.email "你的GitHub邮箱"
```

### 2. 打开 Pages

1. 仓库 → **Settings** → **Pages**。
2. **Build and deployment**：`Source` 选 `Deploy from a branch`，`Branch` 选 `main`，目录选 `/ (root)`，点 **Save**。
3. 等 1–3 分钟，Pages 页面顶部出现 `Your site is live at https://pandorablindbox.github.io/dafeiyu-divination/`（说明 GitHub 已开始发布；离最终域名还差 DNS）。

### 3. 在阿里云解析加 CNAME

登录阿里云控制台 → **云解析 DNS** → 找到 `吉林大学.icu` → **解析设置** → **添加记录**：

| 字段 | 填什么 |
| --- | --- |
| 记录类型 | `CNAME` |
| 主机记录 | `@`（代表裸域 `吉林大学.icu`；如果控制台提示根域名不允许 CNAME，改用下面的 A 记录方案） |
| 记录值 | `pandorablindbox.github.io` |
| 解析线路 | 默认 |
| TTL | 10 分钟 |

如果还想支持 `www.吉林大学.icu`，可另加一条记录：主机记录 `www`，类型 `CNAME`，记录值同样是 `pandorablindbox.github.io`。主域名仍是 Pages 里绑定的裸域，访问 `www` 时会由 GitHub 处理跳转。

**备用方案（根域名 CNAME 不生效时）**：删掉 `@` 的 CNAME，改加四条 `A` 记录，主机记录都填 `@`，记录值分别为：

```text
185.199.108.153
185.199.109.153
185.199.110.153
185.199.111.153
```

（这四条是 GitHub Pages 的官方地址；`www` 仍可单独加 `CNAME → pandorablindbox.github.io`。）

> 本域名本次采用的是 `@ → CNAME → pandorablindbox.github.io`，已在阿里云解析生效；其他平台迁移 DNS 时按同一个目标配置即可。

### 4. 在 GitHub 填写自定义域名

1. 仓库 → **Settings** → **Pages** → **Custom domain**，填 `xn--9pry2jk2bwuv.icu`（或直接填 `吉林大学.icu`），点 **Save**。
2. 等 DNS 生效（几分钟到几小时不等，可 `nslookup 吉林大学.icu` 或 `nslookup xn--9pry2jk2bwuv.icu` 检查），回到同一页等 `DNS check successful`。
3. 勾选 **Enforce HTTPS**。若暂时灰着不可勾，说明证书还在签发，通常几分钟到半小时后再刷新；千万别在此时删掉 CNAME 或重新建库。
4. 浏览器打开 <https://xn--9pry2jk2bwuv.icu>（即 <https://吉林大学.icu>），无痕窗口也确认一次。

如果 GitHub 提示需要验证域名所有权，按它给的提示到阿里云加一条 `TXT` 记录（主机记录一般形如 `_github-pages-challenge-Pandorablindbox`，值以 GitHub 页面显示的为准），验证后再继续。

> 国内访问 `*.github.io` 有时不稳定；绑定自己的 `.icu` 域名后，访客访问走的是你的域名到 GitHub Pages IP。如果正式域名依然偶发打不开，可再换 Cloudflare Pages / Netlify 等纯静态托管（源文件无需改动，仍保留 `CNAME` 文件即可）。

### 5. 上线后怎么更新文案

按上面「怎么改文案」任选一种方式改 `content.json`，提交到 `main`。GitHub Pages 会在 1–2 分钟内自动重新发布，不需要重新配置域名或 HTTPS。更新后如果手机端仍看到旧文案，多半是浏览器缓存，刷新或等几分钟再试。改完文案记得在本地过一遍页面功能自测清单；涉及 JS、HTML 或 CSS 的改动还需要验证抽签、许愿、理由、计时和四种宽度（如手机 390、平板 768、桌面 1440）。

## 浏览器与隐私说明

- 支持近几年的 Chrome、Edge、Safari、Firefox 桌面与手机浏览器；不依赖构建工具、npm 或外部 CDN。主题使用常见的系统字体回退（Windows 上优先华文楷体 / 楷体，正文为微软雅黑等），不同系统字形略有差异。
- 使用 `localStorage` 的键：`dfy_fortune_v1`（今日正签）、`dfy_wishes_v1`（本机许愿记录）、`dfy_slack_timer_v1`（摸鱼计时状态）。
- 正签按浏览器本地日期（`YYYY-MM-DD`）保存，过了当地 0 点自动视为新的一天；彩蛋签不覆盖正签。
- 隐私说明与「仅供娱乐」提示在页面上明示，签文和摸鱼理由都是娱乐，不构成任何建议。
- 页脚只署名「大肥鱼」，不展示学校、真实姓名或其他个人信息；站点没有统计或埋点，不会知道你改了什么文案、抽到了什么签。

## 测试记录（供维护参考）

- 2026-12-29 深蓝星夜 · 奶油白瓷换装版：本地真浏览器（无头 Edge 159）新写的 E2E 回归 **75 项全过**，覆盖静态文案绑定、五张立绘加载与尺寸/可访问名称、鲸鲸点击轮播、抽签/彩蛋/跨天与存储容错、许愿（空值拦截、字数上限、计数、提交与动画忙碌态、随机祝福、偷看、两步清空、重载恢复）、摸鱼理由 12 连抽不重复且句式合规、计时器启停/重载续跑/清零/累计 30 分钟里程碑吐槽，以及无控制台报错、无失败请求、全程同源。另用 Edge 实测 **320 / 360 / 390 / 430 / 768 / 820 / 1024 / 1280 / 1440 / 1920** 共十个宽度：页面 `scrollWidth === innerWidth`，无文字、按钮或鲸鲸越界；已逐张目视首屏、三块主体与页脚截图。换装后未做新的 jSDOM 脚本测试，以真浏览器回归为准。
- 2026-12-29 线上复验：Pages 构建完成并指向提交 `0223253`；线上自定义域名首页 HTML 的 SHA-256 与本地换装版一致。直接在 `https://xn--9pry2jk2bwuv.icu/` 上用真实 Edge 重跑同一套 E2E **75 项全过**，并在 320–1920 共十个宽度复验 **10/10 通过**（无横向滚动、无越界、无控制台错误或失败请求）。本次复验记录由维护者追加在发布之后，不改变线上页面产物。
- 2026-12-28 鲸鲸看板娘版（首版手绘 SVG）：本地 jsdom 逻辑测试 17/17 组通过；真实 Edge 159 在 1440×900、390×844、320×640 下全部通过，线上 `https://xn--9pry2jk2bwuv.icu/` 强制 HTTPS 正常，Pages `built`、`https_enforced=true`，证书由 Let's Encrypt 签发并自动续签。
- 2026-12-28 首版：本地 jsdom 逻辑测试 15 组全部通过，覆盖首次抽签、24 张签的展示、正签仅每日一次、刷新保持、跨天/跨时区、跨天不补抽、再摇一次只出彩蛋、许愿增删计数、随机祝福、空值/超长/存储异常提示、理由 10000 种组合覆盖无缺失、计时精度/暂停/持久化/整点与每 30 分钟提醒、损坏数据与文案加载失败降级等。

## 可选清理

本地开发用的 `.devtools/`（仅测试脚本、依赖、Edge 截图产物）不在站点内，已被 `.gitignore` 忽略，不会上传到 GitHub。上线确认无误后可整个删除；删前建议确认里面没有想留的截图。原始参考图在工作区 `图片/`，没有纳入此仓库。
