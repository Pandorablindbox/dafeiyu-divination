# 大肥鱼的占卜屋

一个纯静态的玩梗小站：每日鱼签、赛博许愿池、摸鱼理由生成器、摸鱼计时器，还有常驻店里的原创看板娘鲸鲸。

- 线上地址（2026-12-28 已上线，强制 HTTPS）：<https://xn--9pry2jk2bwuv.icu/>（中文域名 <https://吉林大学.icu>）
- 代码仓库：<https://github.com/Pandorablindbox/dafeiyu-divination>
- 文案全部在 `content.json`，页面只负责读取和展示。
- 主视觉是看板娘鲸鲸：点她（或手机轻点）会换表情、换台词；抽签、许愿、要摸鱼理由和开始计时时，五处鲸鲸也会跟着换表情和气泡。
- 没有后台、没有账号、没有统计脚本、没有第三方请求，也不收集任何数据。
- 签文、愿望、摸鱼计时及清零确认都只存在当前浏览器的 `localStorage` 里，键名以 `dfy_` 开头；换设备、换浏览器或清浏览器数据后不会跟过去。

## 文件说明

| 文件 | 用途 |
| --- | --- |
| `content.json` | 全站文案、签库、祝福语、摸鱼词池、鲸鲸的全部台词与情绪配置。改字只动它。 |
| `index.html` | 页面骨架、鲸鲸 SVG 模板（五个岗位共用一份）、签牌与许愿池的原创内联 SVG。 |
| `style.css` | 淡彩色手绘风样式、鲸鲸表情/冒泡/摇尾动效、手机/桌面适配。 |
| `script.js` | 抽签、许愿动画、摸鱼生成、计时、本地存储与鲸鲸互动。 |
| `assets/favicon.svg` | 站点小图标。 |
| `CNAME` | GitHub Pages 自定义域名绑定文件。 |

## 怎么改文案（三种方式，挑一种）

改之前先记住三条：

1. JSON 用英文双引号，条目之间用英文逗号，**最后一项后面不加逗号**，不支持注释；文件编码保持 UTF-8。
2. 不要改左边的键名（如 `"tickets"`、`"title"`），只改右边的值；花括号占位符（如 `{no}`、`{max}`、`{wish}`、`{current}`、`{tier}`、`{minutes}`）原样保留。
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
| 首屏店招、副标题、卖点标签、贴纸、往下看提示 | `hero.*` |
| 主视觉鲸鲸的标签、招呼语、轻点提示、四句轮播台词（每句含 `mood` 和 `text`） | `oracle.hero.*`（`tapLines` 可增减，`mood` 见下方情绪表） |
| 鲸鲸在占卜屋、许愿池、理由和计时器旁的气泡（待机、忙碌、出错、清空等） | `oracle.fortune.*`、`oracle.wish.*`、`oracle.reason.idle`、`oracle.timer.*` |
| 许愿成功后鲸鲸的随机回应（`mood` + `text` 可增删） | `oracle.wish.saved` |
| 摸鱼理由生成后鲸鲸的随机点评（`mood` + `text` 可增删） | `oracle.reason.replies` |
| 三个板块的标题、副标题、按钮、提示、无障碍标签 | `hero`、`fortune`、`wish`、`slack` 各段及 `footer` |
| 占卜屋 24 张签 | `fortune.tickets`：`tier` 签种、`poem` 诗句、`note` 鱼嘴欠批注、`good` 今日宜、`bad` 今日忌、`color`/`hex` 幸运色 |
| 五个签种的口头禅、图标、配色、抽中后鲸鲸的台词 | `fortune.tiers`：`tagline`、`icon`、`tone`（`gold/rose/mint/sky/violet` 五选一）、`mood`、`say` |
| 卡片上的编号、标签格式 | `fortune.card.*` |
| 「替我许一个」的 16 条随机祝福 | `wish.blessings`（每条最多 28 字） |
| 许愿输入框字数上限、提示、按钮、空/超长/存储失败提示 | `wish.maxLength`（默认 40）、`wish.placeholder`、`wish.emptyWarn`、`wish.tooLongWarn`、`wish.savedToast` 等 |
| 许愿池的隐私说明、计数格式、偷看/清空按钮 | `wish.privacyNote`、`wish.countTemplate`、`wish.countNote`、`wish.peek*`、`wish.clear*` |
| 摸鱼理由词池（4 组，每组 10 项，共 10000 种拼法） | `slack.reason.openers` 开头、`subjects` 主语、`actions` 动作、`endings` 收尾；拼接顺序见 `slack.reason.template` |
| 摸鱼计时器的按钮、各种状态提示、12 条到点吐槽 | `slack.timer.*`（`quips` 是吐槽数组，`startButton`/`pauseButton`、`runningNote`、`milestoneNote`、`hourNote` 等） |
| 页脚金句、版权、免责声明、回到顶部 | `footer.*` |

**小提示**

- 签库条数、祝福条数、词池每组条数都可以增减，页面会按实际数组长度随机抽；`fortune.tickets` 里的编号是按顺序自动生成的，不用手写。
- `wish.maxLength` 改大改小后，输入框最大长度、字数计数和校验会一起生效。
- 改鲸鲸的 `mood`（表情）时只能从这九个里选：`happy` 眯眼笑、`wink` 眨眼、`star` 星星眼、`smile` 睁眼笑、`calm` 淡定、`worried` 担心、`sleepy` 困困、`cheer` 兴奋、`alert` 催你装忙。填别的会退回 `happy`。改 `text` 后记得每个气泡别写太长，手机上会换行。
- 许愿只保存在提交者的浏览器里，不会出现在别人的池子里；池底「偷看」也只显示本机自己投过的愿望。
- 改文案不需要动 `index.html` / `style.css` / `script.js`。如果新增了一种签种（例如「大凶」），还需要在 `fortune.tiers` 里加对应项并确保它的 `tone` 是已有配色之一。

## 本地预览与检查

```bash
python -m http.server 8000      # 打开 http://localhost:8000
```

页面功能自测清单：

- 鱼签每天第一次点击抽一张，记住结果；刷新后仍是同一张；设置「再摇一次」会再抽一张彩蛋签，今日正签不变。
- 许愿输入文字后点「投币许愿」，池面出现金币、涟漪/星星，池底「偷看」能看到；换一个浏览器或隐身窗口打开，看不到之前的愿望，计数也从 0 开始。
- 「生成摸鱼理由」每次换一句；计时器开始/暂停/清零正常，关掉页面再回来如果没暂停会继续计时。
- 点首屏鲸鲸能轮播说话；抽到签、写完愿望、生成理由、计时器开始/暂停/到点时，旁边鲸鲸的表情和台词跟状态一致。
- 全程无报错，无外部字体/统计/接口请求。
- 手机（可把浏览器缩窄或用开发者工具切手机）和桌面都无横向滚动条。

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

### 4. 在 GitHub 填写自定义域名

1. 仓库 → **Settings** → **Pages** → **Custom domain**，填 `xn--9pry2jk2bwuv.icu`（或直接填 `吉林大学.icu`），点 **Save**。
2. 等 DNS 生效（几分钟到几小时不等，可 `nslookup 吉林大学.icu` 或 `nslookup xn--9pry2jk2bwuv.icu` 检查），回到同一页等 `DNS check successful`。
3. 勾选 **Enforce HTTPS**。若暂时灰着不可勾，说明证书还在签发，通常几分钟到半小时后再刷新；千万别在此时删掉 CNAME 或重新建库。
4. 浏览器打开 <https://xn--9pry2jk2bwuv.icu>（即 <https://吉林大学.icu>），无痕窗口也确认一次。

如果 GitHub 提示需要验证域名所有权，按它给的提示到阿里云加一条 `TXT` 记录（主机记录一般形如 `_github-pages-challenge-Pandorablindbox`，值以 GitHub 页面显示的为准），验证后再继续。

> 国内访问 `*.github.io` 有时不稳定；绑定自己的 `.icu` 域名后，访客访问走的是你的域名到 GitHub Pages IP。如果正式域名依然偶发打不开，可再换 Cloudflare Pages / Netlify 等纯静态托管（源文件无需改动，仍保留 `CNAME` 文件即可）。

### 5. 上线后怎么更新文案

按上面「怎么改文案」任选一种方式改 `content.json`，提交到 `main`。GitHub Pages 会在 1–2 分钟内自动重新发布，不需要重新配置域名或 HTTPS。更新后如果手机端仍看到旧文案，多半是浏览器缓存，刷新或等几分钟再试。

## 浏览器与隐私说明

- 支持近几年的 Chrome、Edge、Safari、Firefox 桌面与手机浏览器；不依赖构建工具、npm 或外部 CDN。
- 使用 `localStorage` 的键：`dfy_fortune_v1`（今日正签）、`dfy_wishes_v1`（本机许愿记录）、`dfy_slack_timer_v1`（摸鱼计时状态）。
- 正签按浏览器本地日期（`YYYY-MM-DD`）保存，过了当地 0 点自动视为新的一天；彩蛋签不覆盖正签。
- 隐私说明与「仅供娱乐」提示在页面上明示，签文和摸鱼理由都是娱乐，不构成任何建议。
- 页脚只署名「大肥鱼」，不展示学校、真实姓名或其他个人信息；站点没有统计或埋点，不会知道你改了什么文案、抽到了什么签。

## 测试记录（供维护参考）

- 2026-12-29 鲸鲸看板娘版：本地 jsdom 逻辑测试 **17/17 组通过**；在原有功能上新增两组，覆盖五个岗位各挂载一次模板、主视觉点击循环全部台词与情绪、单击不写本地存储，以及占卜/许愿/理由/计时关键状态（含到点催装忙）与鲸鲸表情、台词的同步。真实 Edge（Chromium 159）桌面 1440×900、手机 390×844、窄屏 320×640：`RESULT ALL OK`，无控制台报错、无页面异常、无失败请求、无外部资源、无横向溢出；新增断言检查五处鲸鲸尺寸与挂载、初始表情和开场白、点击后的第一句台词与表情，以及各业务状态切换后的鲸鲸回应，并逐张目检截图。
- 2026-12-28 首版：本地 jsdom 逻辑测试 15 组全部通过，覆盖首次抽签、24 张签的展示、正签仅每日一次、刷新保持、跨天/跨时区、跨天不补抽、再摇一次只出彩蛋、许愿增删计数、随机祝福、空值/超长/存储异常提示、理由 10000 种组合覆盖无缺失、计时精度/暂停/持久化/整点与每 30 分钟提醒、损坏数据与文案加载失败降级等。
- 2026-12-28 线上验收：正式域名 `https://xn--9pry2jk2bwuv.icu/` 已开启强制 HTTPS（GitHub Pages 状态 `built`、`https_enforced=true`，证书由 Let's Encrypt 签发，有效期至 2027-03-28，由 GitHub 自动续签）。用真实 Edge 159 直接走线上源复跑桌面 1440×900、手机 390×844 全部交互，以及窄屏 320×640 布局检查：全部通过，无报错、无失败请求、无外部资源、无横向溢出。

## 可选清理

本地开发用的 `.devtools/`（仅测试脚本、依赖、Edge 临时配置、截图）不在站点内，已被 `.gitignore` 忽略，不会上传到 GitHub。上线确认无误后可整个删除；删前建议确认里面没有想留的截图。
