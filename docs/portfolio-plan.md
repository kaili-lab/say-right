# 作品化改造计划

> 建立日期：2026-12-13。每个新会话先读「进度」表，做完一项就更新它。
> 本计划取代已删除的 `tasks/hono-migration-tasks/` 里的 HONO-014 ~ HONO-026（原 `app.ts` 拆分任务包）。

## 目标

把 Say Right 整理成可以放进求职材料的作品。读者是海外招聘方和技术面试官，他们会做两件事：花一分钟试用线上版本，然后点开代码看。

目标岗位里，这个项目负责证明三件事：Web 全栈、后端工程质量、AI 应用。金融 / 支付方向不由它承担，不为此硬加功能。

一条贯穿所有任务的原则：**README 和主页上写的每一句功能描述，都必须有对应的代码和测试。** 目前不满足的地方列在 P6 的核对表里。

## 进度

每一行是一个步骤：一次会话做一步，做完跑门禁、更新这张表。设计细节在下面对应的 P 小节里。状态只有三种：未开始、进行中、已完成（带日期）。

**计划的完成度（2026-12-13）**：P1 ~ P3 的设计已经可以开工，P7 已按入库的设计文档拆成步骤。还没落地的部分、各自由谁来补，列在下面的「开工前的准备」里。

| 步骤 | 做什么 | 完成标准 | 前置 | 状态 |
|---|---|---|---|---|
| 0 | 清理旧目录、重写 AGENTS.md、主页稿入库 | - | - | 已完成（2026-12-13） |
| 0.1 | 修好本机门禁；CI 的 Node 和 pnpm 版本对齐到本机 | 两侧的门禁命令、`pnpm dev`、`wrangler deploy --dry-run` 在本机都能跑完；CI 配置改为 Node 24、pnpm 11 | 待确认第 5 条 | 已完成（2026-12-13）。两侧门禁、`pnpm dev`、`deploy --dry-run`、从零按锁文件安装都通过。CI 配置已改，但推送到 `main` 后才会真正运行 |
| **P1** | **换成真正的 FSRS** | | | |
| 1.1 | 探针：`ts-fsrs` 能否在 Workers 上打包并运行 | 最小测试通过；在 `wrangler dev` 下真实调用一次调度并拿到结果；`wrangler deploy --dry-run` 通过；写明用 6.x 还是退到 5.2.3，以及 `Reschedule.replay()` 的实际签名 | 0.1 | 已完成（2026-12-13）。用 6.0.1，不需要退到 5.2.3；最小测试、打包、`wrangler dev` 真实运行都通过。签名见 P1「旧数据怎么办」 |
| 1.2 | `domain/scheduling.ts` 三个纯函数和测试，不碰数据库和接口 | P1「测试」里除数据库往返以外的各条通过 | 1.1 | 未开始 |
| 1.3 | 数据库迁移；评分接口和新卡创建改用新调度；修改旧断言；流水线在部署前执行线上迁移（见「线上数据库迁移」） | `scheduleNextFsrsState` 已删除；状态存取往返测试通过 | 1.2、准备清单 A2 | 未开始 |
| 1.4 | 重放脚本，在本地 D1 上演练 | 演练输出附在会话里；线上应用由 Kai Li 执行 | 1.3 | 未开始 |
| 1.5 | 会话接口返回四种评分各自的下次时间；新契约文件；前端评分按钮显示真实间隔 | 按钮文字来自接口 | 1.3 | 未开始 |
| **P2** | **复习相关的数据正确性** | | | |
| 2.1 | 评分原子化、`request_id` 防重复、防并发覆盖（含前端发送 `request_id`） | 重复提交只产生一条日志；并发时一个成功一个 409 | 1.3 | 未开始 |
| 2.2 | 待复习数量改为读取时计算，删除三列和 `refreshDeckCounts` | 「不写入、只拨时钟」的测试通过 | 1.3 | 未开始 |
| 2.3 | 会话批量插入；首页汇总改 SQL 聚合；`ensureDomainUser` 减少写入 | 各有先失败后通过的测试 | 2.1 | 未开始 |
| **P3** | **`app.ts` 分层拆分** | | | |
| 3.1 | 抽出 `http/` 和 `data/` | 测试断言除导入路径外不改 | 2.3 | 未开始 |
| 3.2 | decks / cards / records / speech / auth 路由 | 同上 | 3.1 | 未开始 |
| 3.3 | review / dashboard 路由；收口 `app.ts`；加 lint 规则 | `app.ts` 不超过 150 行；故意违规的例子会报错 | 3.2 | 未开始 |
| 3.4 | 清理提交：`core-repositories.ts`、`any` 类型、缺少登录密钥时的默认值 | 每项单独提交 | 3.3 | 未开始 |
| **P4** | **免登录试用和用量上限** | | | |
| 4.1 | 用量表；登录后三个模型接口的每日上限；全站总上限 | 超限返回 429 且模型没有被调用 | 3.3 | 未开始 |
| 4.2 | `POST /public/generate` 和访客上限 | P4「测试」各条通过 | 4.1 | 未开始 |
| 4.3 | 主页的试用按钮接上接口 | 自定义句子得到真实生成；超限或失败时显示引导文字 | 4.2、7.3 | 未开始 |
| **P5** | **评测集** | | | |
| 5.1 | 提示词抽到 `src/llm/prompts.ts` 并带版本号；评级改由代码从分数换算 | 线上行为不变，测试通过 | - | 未开始 |
| 5.2 | 评测脚本、代码检查、结果汇总，及其单元测试 | `pnpm eval` 能用桩数据跑通 | 5.1 | 未开始 |
| 5.3 | 两份数据集 | 需要 Kai Li 提供卡片，并手工标注 15 条 | 5.2 | 未开始 |
| 5.4 | 跑基线和模型对比，出报告，README 加 Evaluation 小节 | 报告入库 | 5.3 | 未开始 |
| **P6** | README 重写和宣称核对 | 核对表每一行都有处理结果 | P1 ~ P5 | 未开始 |
| **P7** | **界面改版** | | | |
| 7.1 | 设计变量和基础：`index.html` 的标题、图标、字体；`src/index.css` 的变量和 Tailwind `@theme`；退役旧的视觉对照并删除 `mock-ui/` 里的 6 个 HTML | 变量可用；门禁通过；被删的旧断言逐条列出 | - | 未开始 |
| 7.2 | 公共部件：`AppShell`、`SpeechEnabledTextarea`、按钮 / 输入框 / 弹窗的样式 | 1440×900 和 390×844 两张截图附在会话里；门禁通过 | 7.1 | 未开始 |
| 7.3 | 主页按参照稿实现，接上登录状态和语言切换；加一条对照参照稿的视觉测试 | 同上；视觉测试通过 | 7.2 | 未开始 |
| 7.4 | 登录后的页面，一次会话做一到两屏：`/record` → `/review` 和复习会话 → `/app` → `/decks` → 登录注册和 `/me` | 每屏两张截图；门禁通过 | 7.2 | 未开始 |
| 7.5 | 收尾：加「不得出现 `orange-` / `amber-` 类名」的检查 | 检查在故意违规时会报错 | 7.3、7.4 | 未开始 |
| **P8** | **MCP 接入** | | | |
| 8.1 | 探针：`/mcp` 挂进现有应用；密钥插件和现有登录的兼容性；OMP 的接入方式 | 一个最小工具能被 Claude Code 调通；三件事各有结论 | -（在临时分支上做，不依赖 P3 的拆分） | 已完成（2026-12-13）。三件事都走通：`createMcpHandler` 可用，密钥插件 1.5.3 兼容，OMP 能直接连；结论见 P8「形态」「身份」。代码在本地分支 `spike/mcp`（`88a313a`），只作参考，不合并 |
| 8.2 | 个人 API 密钥：插件、数据库迁移、「我的」页面的创建和吊销 | 密钥在 `/mcp` 以外的接口上无效 | 8.1、3.3 | 未开始 |
| 8.3 | 三个工具和测试 | P8「测试」各条通过 | 8.2、4.1 | 未开始 |
| 8.4 | 用真实客户端验证两种用法；README 加接入说明 | 会话输出附上 | 8.3 | 未开始 |

顺序的理由：P1、P2 会改变接口行为，先做并用测试钉住；P3 只搬代码不改行为，放在后面才不会把即将删除的旧逻辑也搬一遍。P1 新写的代码直接放进 P3 规定的目录，P3 只需要搬剩下的部分。P5 的 5.1、5.2 不依赖别的任务，可以随时插进来做。P7 的 7.1 ~ 7.3 只改 `frontend/`，可以和 P1 ~ P3（只改 `backend-hono/`）同时进行；7.4 和 1.5、2.1（都改 `ReviewSessionPage.tsx`）、8.2（改 `MePage.tsx`）不要同时做。

## 开工前的准备（2026-12-13）

计划里还有三类东西没落地：没验证过的依赖和模型、没确认的线上现状、没拍板的取舍。按「谁能做」分成三组。A 组和 B 组互不依赖，可以同时进行。

### A 组：只有 Kai Li 能做

不用开会话，看一眼后台或回答一句话。A1 ~ A3 的结果会改变计划的写法；A4、A5 只决定对应步骤什么时候能开工。

| 编号 | 做什么 | 结果用在哪 |
|---|---|---|
| A1 | Cloudflare 后台 → `say-right-hono` → 设置 → 变量和机密：`BETTER_AUTH_SECRET`、`LLM_MODE`、`LLM_API_KEY`、`LLM_MODEL` 这四个各自有没有、类型是明文还是机密，以及 `LLM_MODE` 的值。只报名字、类型和这一个值，不报密钥 | `LLM_MODE` 的值直接回答待确认第 1 条。`BETTER_AUTH_SECRET` 如果不存在，线上用的就是源码里那个公开的默认值，步骤 3.4 不能简单改成「缺失即报错」（一改所有人的密码都失效），要另行设计。**已完成（2026-12-13）**：四个变量都有配置，`LLM_MODE` 是 `provider`。所以 3.4 可以按「缺失即报错」做 |
| A2 | 在 D1 后台的控制台里对 `say-right` 库执行两条查询。第一条：`SELECT name FROM d1_migrations;`。第二条：`SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM cards) AS cards, (SELECT count(*) FROM review_logs) AS review_logs;`。另外确认 GitHub 里的 `CLOUDFLARE_API_TOKEN` 有没有 D1 的编辑权限 | 第一条应当返回 `drizzle/` 目录里的两个文件名；返回别的内容，或者报「没有这张表」，也是一个答案，说明流水线自动迁移不能直接开（见「线上数据库迁移」）。第二条决定 1.4 重放旧数据要多谨慎：只有你自己的数据和有别人的数据，做法不同。**已完成（2026-12-13）**：迁移记录是 `0000_wooden_power_man.sql` 和 `0001_windy_mad_thinker.sql`，和 `drizzle/` 一致；令牌有 D1 编辑权限，自动迁移的两个前提都满足。线上有 3 个用户、11 张卡、16 条复习日志。**还差一问**：3 个用户是否都是 Kai Li 自己的账号（影响 1.4） |
| A3 | 回答待确认第 2、3、4、5 条 | 3.4 的清理范围；B1 是否按「CI 对齐到本机」执行。**已完成（2026-12-13），四条都已定** |
| A4 | 在 AIHubMix 新建线上专用密钥并设额度，放进 Cloudflare 的机密 | P4 上线前完成即可 |
| A5 | 导出自己的卡片，手工标注 15 条 | 步骤 5.3。两件事时间不同：卡片是评测 A 的中文原句来源；15 条打分要等 5.2 的评分标准做好、译文生成之后才能做。线上一共只有 11 张卡（2026-12-13），不够评测 A 要的 40 ~ 60 条，不足的要另外补写 |

### B 组：交给执行会话

两个会话，先 B1 后 B2。两个都会改 `backend-hono` 的依赖和锁文件，不要在同一个目录里同时跑。两个都在主目录里跑，不要用单独的工作树：`.dev.vars`、本地数据库和两个还没提交的 `pnpm-workspace.yaml` 都只在主目录里。两个会话都**不推送**：任何改到 `frontend/` 或 `backend-hono/` 的推送都会触发线上部署，推送由 Kai Li 决定。安装依赖和提交需要 Kai Li 在发起会话的提示词里明确授权，本文件不构成授权。

**B1：门禁、CI 对齐、`ts-fsrs` 探针（步骤 0.1 + 1.1）**

合并的理由：两件事都要改 CI 配置和锁文件。从 `main` 新建分支 `chore/toolchain-fsrs-spike`，成果留在这个分支上，等 Kai Li 决定合并和推送。两个 `pnpm-workspace.yaml` 目前是未跟踪文件，在这个分支上提交。

1. 确认两个 `pnpm-workspace.yaml`（不运行 esbuild、sharp、workerd 的构建脚本）不影响本地开发：`backend-hono` 的 `pnpm dev` 能启动并响应一次请求，`pnpm exec wrangler deploy --dry-run` 通过，`frontend` 的 `pnpm dev` 和 `pnpm build` 正常。目前只验证过门禁命令。
2. `.github/workflows/cloudflare-deploy.yml` 三个任务里的 Node 从 22 改为 24，pnpm 从 10 改为 11。理由：`ts-fsrs` 6 要求 Node 24；本机和 CI 的 pnpm 大版本不同是门禁问题的来源，本机 pnpm 11 写出的锁文件 CI 的 pnpm 10 是否接受也没验证，对齐后这两个问题一起消失。
3. 安装 `ts-fsrs@6.0.1`。写一个最小测试：建新卡、评一次分，断言下次到期时间在未来。
4. 在 Workers 运行时里真实执行一次：单独写一个临时入口文件，用 `wrangler dev` 跑起来请求一次，不要改 `app.ts`；验证完删除临时文件。`deploy --dry-run` 只能证明能打包，不能证明能运行。
5. 从安装后的类型定义里读出 `Reschedule.replay()` 的实际签名，记进 P1「旧数据怎么办」。
6. 6.x 走不通时换 `ts-fsrs@5.2.3` 重做第 3、4 步，并写明失败的现象。
7. 两侧门禁全过，按锁文件重新安装一次（`pnpm install --frozen-lockfile`）也通过。
8. 更新进度表的 0.1、1.1 两行和待确认第 5 条。

没法在这个会话里验证的一点：改过的 CI 配置只有推送到 `main` 才会运行。预检失败时流水线停在部署之前；但预检通过后，前端部署那一步是在仓库根目录执行 `pnpm dlx wrangler@4.71.0 pages deploy`，根目录没有 `pnpm-workspace.yaml`，它排在 Worker 部署之后，失败会造成后端已更新、前端没更新。所以本机先在仓库根目录用 pnpm 11 跑一次 `pnpm dlx wrangler@4.71.0 --version`，确认这条命令不会被构建脚本的限制拦住。

**B2：MCP 探针（步骤 8.1）+ 候选模型探测**

合并的理由：两件事都只留结论、不留代码。从 B1 的分支（B1 已合并的话从 `main`）新建 `spike/mcp`，探针代码提交在上面留作参考，不合并；结论写进本文件时先切回出发的分支。结束时按锁文件重新安装，把依赖恢复原状。

MCP 部分，三个问题各要一个结论：

1. `/mcp` 能否挂进现有的 Hono 应用，并且不需要 Durable Object。首选 `agents` 包的 `createMcpHandler` 配 `@modelcontextprotocol/server`；走不通时试 `@hono/mcp`。完成标准：本机 `wrangler dev` 下，Claude Code 用 `claude mcp add --transport http` 连上并调通一个只返回固定文字的工具；验证完用 `claude mcp remove` 删掉这条配置。
2. `@better-auth/api-key` 和项目现用的 better-auth 版本、D1、现有的密码哈希是否兼容；密钥能否做到只在 `/mcp` 上有效、在其他接口上无效。插件需要的表不生成迁移文件，并且建在单独的本地数据目录里（`wrangler dev --persist-to` 指向一个临时目录），不要建进平时用的本地库，否则会和 8.2 的正式迁移冲突。
3. OMP 怎么接远程 HTTP 的 MCP 服务，能不能带自定义请求头。本机装有 `omp`，查它的文档并实际连一次。

结论写进 P8 的「形态」「身份」两节和进度表 8.1。

候选模型部分，回答「模型提供方」一节里标着没验证的三件事：

- 四个模型（`gpt-4o-mini`、`claude-haiku-5-5`、`gemini-3.5-flash-lite`、`qwen3.7-flash`）各自是否接受 `temperature: 0.1`，以及 Claude 能否走 `/v1/chat/completions`。
- 带上 `response_format: { type: 'json_schema' }` 时是否生效，响应头里有没有 `X-Structured-Output-Degraded`。
- 实际延迟：每个模型用 `adapter.ts` 里现有的生成提示词和打分提示词各调 5 次，记中位数和最大值。

做法：写一个一次性脚本直接请求 AIHubMix，用 `node --env-file=.dev.vars` 让进程自己加载密钥，不读取、不打印密钥。总共约 50 次短调用，按上面的价格估算花费不到 0.05 美元。结果做成一张表写进「候选模型」，不通过的模型从 5.4 的对比名单里去掉。脚本不入库。**只记录状态码、那个响应头和耗时，不要把响应原文或报错原文写进任何文件**：AIHubMix 的报错信息里带密钥的末 6 位，而这个仓库是公开的。

### C 组：回到设计会话

这些是设计判断，等 A、B 的结果回来后做，不交给执行会话。

- B1 的结论 → 修订 P1（版本、重放的写法）。
- B2 的结论 → 修订 P8；决定 5.1 是否改用结构化输出。
- A1 的结果 → 定 3.4 里登录密钥默认值的处理办法。
- A2 的结果 → 定「线上数据库迁移」是否按现在的写法开启。

## 已定的事（2026-12-13，Kai Li 确认）

- 实现真正的 FSRS，不改成「间隔复习」的文案。
- 加评测集；不为了贴 Agent 标签加 Agent。
- 主页提供免登录的真实生成，带限额。
- 删除 `backend/`（FastAPI）、`learn/`、`mock-ui/` 里的旧暖橙色稿。前两项已删。`mock-ui/` 的 6 个 HTML 暂时保留：`frontend/tests/visual/visual-regression.spec.ts` 把它们当作截图基线，在步骤 7.1 和这些对照一起删。
- 不再使用 `tasks/` 那套任务卡和审阅包流程。
- 对外内容（README、代码注释、提交信息、评测报告）用英文；给自己和 AI 看的文档用中文。
- 模型提供方继续用 AIHubMix（2026-12-13 定，曾考虑 OpenRouter，已放弃）。每个应用单独一个密钥，见下面的「模型提供方：AIHubMix」。
- 增加 MCP 接入（P8）。

## 待 Kai Li 确认

1. ~~线上演示接的是真实模型还是固定桩数据~~ **已确认（2026-12-13）**：Cloudflare 后台的 `LLM_MODE` 是 `provider`，接的是真实模型。
2. ~~Postgres → D1 的一次性迁移工具还留不留~~ **已定：删除（2026-12-13）**。脚本、`snapshot.ts`、对应的测试、`package.json` 里三条 `migration:*` 脚本和 HONO-009、HONO-010 两份手册都已删除。`@libsql/client` 其他测试还在用，保留。剩一处：`backend-hono/.env.example` 里只给它用的 `POSTGRES_DATABASE_URL`，由 Kai Li 删。
3. ~~旧流程文档是否移到 `docs/archive/`~~ **已定：直接删除（2026-12-13）**。`tasks/` 全部和 `docs/` 下 10 份旧文档已删，需要时从 git 历史找。保留讲现有语音功能的 `docs/语音功能实现思路与问题复盘-2026-04-04.md`。
4. ~~是否删除 `POST /records/save-with-agent`~~ **已定：删除（2026-12-13）**。接口、`decideDeckName`、前端的 `saveRecordWithAgent`、契约 v0.4 和 README Roadmap 里的对应一行都已删除。
5. 本机的 pnpm 是 11.6，CI 固定用 10。pnpm 11 要求逐个决定依赖的构建脚本能否运行，没决定时门禁命令会中止。2026-12-13 中午 `frontend/` 和 `backend-hono/` 下各出现了一个 `pnpm-workspace.yaml`（把 esbuild、sharp、workerd 的构建脚本设为不运行），之后本机的 `pnpm lint` 和 `pnpm check` 都能跑完。建议把这两个文件提交，并把 CI 对齐到本机的 Node 24 和 pnpm 11（理由见准备清单 B1 第 2 条）。B1 默认按这个建议执行；不同意的话在发起 B1 之前说。**已按建议执行（2026-12-13）**：两个文件和 CI 改动已提交在 `chore/toolchain-fsrs-spike` 分支上，未推送。

## 模型提供方：AIHubMix

以下来自 AIHubMix 官方文档（2026-12-13 核实）。

- **不用改代码。** 项目的适配器走 OpenAI 兼容接口，地址是 `https://aihubmix.com/v1`。语音转写走同一个地址的 `/v1/audio/transcriptions`，文档列出的模型有 `whisper-large-v3`、`whisper-1` 等。
- **给 Say Right 单独建一个密钥。** 文档原话是建议「为不同的应用分别创建密钥，以便分别统计用量、单独停用」。在控制台的 API keys 页面创建，可以起名字，可以设置可用模型范围、额度和过期时间。请求日志能按密钥筛选，出错信息里会带密钥的末 6 位，据此可以分辨每次调用用的是哪个密钥。
- **密钥额度是花费的硬上限。** 给这个密钥设一个额度，P4 把它作为最后一道防线。额度能否按天或按月自动重置，文档把它放在企业版的「预算与限额」页面，这次没有核实；不能自动重置的话，额度就是一个总量，用完需要手动加。
- **余额不足时返回 403**，错误标识是 `insufficient_user_quota`。密钥自己的额度用完时返回什么，文档没写明，接入时实测一次。代码里把这两种情况都按「额度用完」处理。
- **可以要求模型按固定结构输出**，但有一个坑。支持 `response_format: { type: 'json_schema' }` 的模型有 GPT-4o / GPT-5 系列、Claude 4.5 以上、Gemini 系列。模型不支持时网关**不报错**，而是悄悄去掉结构要求，只在响应头 `X-Structured-Output-Degraded` 里标记。所以改用结构化输出后，代码仍然要校验返回内容，并检查这个响应头。
- **一个密钥能调多家模型**，P5 的评测可以把「换模型」作为一个对比维度，评审模型也可以选一个和生成模型不同的。

密钥分两个，值都不经过 AI，也不写进任何受版本管理的文件：

- **本地开发密钥**：小额度，放在 `backend-hono/.dev.vars`（已被 `.gitignore` 忽略）。Kai Li 已于 2026-12-13 建好。评测（P5）也用它。
- **线上密钥**：只放在 Cloudflare，类型选 Secret，本机不保存。步骤：在 AIHubMix 控制台新建并设额度 → 在 Cloudflare 后台或用 `wrangler secret put LLM_API_KEY` 写入 → 验证线上生成和语音转写都正常 → 停用旧密钥（先确认其他应用已各自换成自己的密钥）。

语音转写复用同一个 `LLM_API_KEY`，不需要另配。语音转写不看 `LLM_MODE`：只要有密钥且 `STT_FEATURE_ENABLED=true`，本地的语音转写就会真实调用 AIHubMix。

`BETTER_AUTH_SECRET` 同时被用作密码哈希的附加密钥（见 `auth-password.ts`）。**线上的这个值一旦更换，所有已注册用户的密码都会失效**，不要当作普通配置随手轮换。另外代码在这个变量缺失时会退回到一个写在源码里的默认值（`app.ts` 的 `createRuntimeAuth`），仓库是公开的，这个默认值等于没有密钥；步骤 3.4 把它改成缺失即报错。

### 候选模型

价格取自 AIHubMix 各模型页面（2026-12-13），单位是美元 / 百万 token，改 `LLM_MODEL` 前以模型页面为准。

| 模型 | 输入 | 输出 | 页面显示的响应延迟 | 结构化输出 |
|---|---|---|---|---|
| `claude-haiku-5-5` | 0.10 | 0.50 | 0.6 ~ 2.3 秒 | 支持 |
| `gemini-3.5-flash-lite` | 0.30 | 2.50 | 0.7 ~ 1.3 秒 | 支持 |
| `gpt-4.1-mini` | 0.40 | 1.60 | 0.7 ~ 0.8 秒 | 支持 |
| `qwen3.7-flash` | 0.028 | 0.113 | 0.7 秒 | 支持 |
| `gpt-4o-mini`（现用） | 0.15 | 0.60 | 未查 | 能力列表里没有列出，实测可用 |
| `gpt-5-mini` | 0.25 | 2.00 | 2.7 ~ 8.4 秒 | 支持 |

实测（2026-12-13，步骤 B2，共 50 次调用）。用 `adapter.ts` 现有的生成和打分提示词各调 5 次，温度 0.1，都走 `/v1/chat/completions`。延迟是在本机测的，不代表 Workers 上的延迟。

| 模型 | 接受温度 0.1 | 生成：中位数 / 最大 | 打分：中位数 / 最大 | 超过 10 秒 | `json_schema` 生效 | `X-Structured-Output-Degraded` |
|---|---|---|---|---|---|---|
| `gpt-4o-mini` | 是 | 1.3 / 1.7 秒 | 1.3 / 1.3 秒 | 0/10 | 2/2 | 没有出现 |
| `claude-haiku-5-5` | 是 | 0.6 / 0.8 秒 | 1.8 / 3.0 秒 | 0/10 | 2/2 | 没有出现 |
| `gemini-3.5-flash-lite` | 是 | 0.8 / 0.9 秒 | 1.2 / 1.5 秒 | 0/10 | 2/2 | 没有出现 |
| `qwen3.7-flash` | 是 | 10.8 / 18.0 秒 | 12.4 / 18.2 秒 | 7/10 | 2/2 | 没有出现 |

- 40 次生成和打分的返回内容都能按适配器的规则解析。
- `qwen3.7-flash` 慢，是因为默认开着思考模式。加上 `enable_thinking: false` 后，2 次生成分别是 1.2 秒和 1.4 秒；打分和结构化输出在这个模式下没有测。

怎么选：

- **价格不是决定因素。** 一次生成按 150 个输入 token、60 个输出 token 估算，表里最贵的一行也不到 0.02 美分一次。按免登录每天 200 次算，一个月在 0.07 ~ 1.2 美元之间。
- **真正区分它们的是三件事**：英文是否自然（要靠 P5 的评测，目前没有数据）；延迟（适配器的超时是 10 秒，`gpt-5-mini` 页面显示的延迟已经接近它，不适合）；是否支持结构化输出（现用的 `gpt-4o-mini` 没有列出）。
- **所以不在这里指定赢家。** 步骤 5.4 用同一份数据集对比 `claude-haiku-5-5` 和 `gemini-3.5-flash-lite`，以 `gpt-4o-mini` 作为现状基线，再定 `LLM_MODEL`。`qwen3.7-flash` 按现在的适配器有七成调用会超过 10 秒超时，已从名单里去掉；如果适配器以后支持传 `enable_thinking: false`，可以加回来。
- 适配器把温度写死为 0.1，上面四个模型都接受（已实测）。
- 评审模型选一个更强、且和被评模型不同厂商的模型，在 5.4 时到模型页面查价后定。
- 语音转写保持 `whisper-large-v3`（0.111 美元 / 小时），它是查到的在售转写模型里最便宜的；`whisper-1` 是 0.006 美元 / 分钟。

---

## 线上数据库迁移

现状：部署流水线里没有迁移这一步，AGENTS.md 里的命令只应用到本地库。P1 要加列，P2 要删列，而推送到 `main` 会自动部署。手动迁移和自动部署之间没有先后保证：新代码先上线而列还没加，线上就会报错。

做法（步骤 1.3 落地）：

- 流水线在部署 Worker 之前、「Inject D1 Database ID」那一步之后执行 `pnpm exec wrangler d1 migrations apply say-right --remote`（它要用到注入后的数据库编号）。没有待应用的迁移时它什么也不做；失败时流水线停在部署之前，线上代码不变。CI 里是否需要额外参数跳过确认提示，落地时查 Wrangler 文档。
- 迁移先于新代码生效，中间有一小段时间是旧代码跑在新表结构上，所以：新加的列必须有默认值或允许为空；**删**列的迁移（2.2 删三列）不和停用这些列的代码放在同一次推送里，等那份代码上线之后，下一次推送再带上。
- 开启前先确认两件事（准备清单 A2）：线上库的迁移记录和仓库的 `drizzle/` 目录一致，否则这条命令会把已有的建表语句重跑一遍并失败；CI 用的 Cloudflare 令牌有 D1 的编辑权限。

## P1 换成真正的 FSRS

### 现状

[app.ts](../backend-hono/src/app.ts) 里的 `scheduleNextFsrsState` 是固定阶梯：again 10 分钟、hard 1 天、good 3 天、easy 7 天。`stability`（记忆稳定度）和 `difficulty`（难度）被存下来，但不参与计算下次时间。README、主页文案 4 处、新主页稿都写着 FSRS。

### 方案

用官方实现 `ts-fsrs`，不自己重写公式。理由：自称 FSRS 就应当和参考实现的结果一致，手写公式最大的风险是悄悄算错。体现工程能力的地方放在它周围：数据迁移、从日志重建状态、写入的原子性。

已核实的事实（2026-12-13，来自 npm 和官方文档）：

- 最新版 `ts-fsrs@6.0.1`，MIT 许可，声明需要 Node >= 24。CI 目前用 Node 22，要一并升到 24；本机是 24。
- 6.x 默认算法是 FSRS-7，也支持 FSRS-6。5.x 用的也是 FSRS-6。
- 6.x 的写法是 `scheduler.newCard({ now, cardId })`、`scheduler.review({ card, grade, now })`（返回 `{ card, revlog }`，不修改传入的卡片）、`scheduler.preview({ card, now })`（一次给出四种评分各自的结果）。
- FSRS-6 的卡片字段：`cardId, stability, difficulty, dueAt, lastReviewAt, reps, learningStep, scheduledDays, lapses, state, scheduleStatus`。时间是 `Date`。
- `DefaultScheduler()` 返回 Promise；`defineScheduler(...).create(...)` 是同步的。`domain/scheduling.ts` 的三个函数是同步的，所以要么在模块顶层 `await DefaultScheduler({ version: 'FSRS-6', ... })`（探针用这种写法，打包通过），要么用 `defineScheduler` 自己组装各项策略。
- 6.0.1 会给没传 `cardId` 的新卡随机生成一个，比较两张卡是否相等时要传入固定的 `cardId` 或排除这个字段。
- 卡片的 `state` 是数字 0 ~ 3（新卡、学习、复习、重学），不是下面 `SchedulingState` 里的字符串，`domain/scheduling.ts` 内部要做一次转换。
- 按本节的参数，新卡四种评分的下次时间实测是 1 分钟、5.5 分钟、10 分钟、8 天。

**算法版本显式写死为 FSRS-6**，不依赖默认值。理由：FSRS-7 的卡片多一个 `stabilityFast` 字段，并使用另一套参数，它的完整字段表这次没有核实到。先用字段已确认的版本，以后升级是一次有意识的迁移。

没有核实到的事，所以第一步是探针。**结论（2026-12-13，步骤 1.1）**：6.0.1 能在 Workers 运行时里执行。在 `wrangler dev` 下给新卡评一次 good，到期时间是 10 分钟后；`reschedule()` 重放得到相同的到期时间。以下是探针前的原始记录：

- 官方没有说明 6.x 能否在 Cloudflare Workers 上运行，也没有解释为什么要求 Node 24。
- 探针内容：装上依赖，写一个最小测试（新卡 → 连续评分四次），然后跑 `pnpm test` 和 `pnpm exec wrangler deploy --dry-run`（只打包不发布）。
- 探针失败时的退路：改用 `ts-fsrs@5.2.3`（无运行时依赖，Node >= 18，同样是 FSRS-6，只是写法不同）。两条路对外的说法一致。

### 代码怎么放

新建 `backend-hono/src/domain/scheduling.ts`，它是全项目唯一导入 `ts-fsrs` 的文件。对外只暴露三个纯函数，时间一律用毫秒数字，`Date` 的转换留在文件内部：

```ts
type SchedulingState = {
  dueAt: number;            // ms
  stability: number;
  difficulty: number;
  state: 'new' | 'learning' | 'review' | 'relearning';
  learningStep: number;
  scheduledDays: number;
  lastReviewAt: number | null;
  reps: number;
  lapses: number;
};

newCardState(now: number): SchedulingState
rate(state: SchedulingState, rating: Rating, now: number): SchedulingState
previewDueAt(state: SchedulingState, now: number): Record<Rating, number>
```

参数全部显式写出，不依赖库的默认值（6.x 的默认值没有全部核实到）：

- `version: 'FSRS-6'`。
- `desiredRetention: 0.9`（期望记忆率）。
- `enableFuzz: false`。Fuzz 是给间隔加随机抖动；关掉后同样的输入永远得到同样的结果，便于测试和重放。
- `enableShortTerm: true`，学习步长 `['1m', '10m']`、重学步长 `['10m']`。效果是新卡和答错的卡先在分钟级别重复，新主页稿里「卡壳了 → 10 分钟后」对应的就是它。

开启短期步长带来一个产品上的后果：现在的复习页（`ReviewSessionPage.tsx`）是一份固定的卡片列表，答错的卡不会在本次会话里再次出现，要等下次开始会话时才被取到。本任务不做会话内重排。如果希望所有评分都按天排期，把 `enableShortTerm` 设为 `false` 即可，这是 Kai Li 可以随时翻转的选择。

### 数据库

新增一次 Drizzle 迁移，给 `cards` 表加四列：`state`、`learning_step`、`scheduled_days`、`last_review_at`。原有的 `due_at / stability / difficulty / reps / lapses` 沿用。`review_logs.fsrs_snapshot` 的 JSON 里加一个 `algorithm: 'FSRS-6'` 字段，日后换算法时能分辨每条记录是哪一版算出来的。

### 旧数据怎么办

已经复习过的卡片，库里的 `stability / difficulty` 是旧阶梯算出来的，没有意义。但 `review_logs` 里保存了每张卡每次的评分和时间，所以可以**按时间顺序把日志重新喂给真正的调度器**，重建出正确的状态。

- 库在 `ts-fsrs/reschedule` 子路径下自带重放功能。6.0.1 类型定义里的实际签名（2026-12-13 核实）：

  ```ts
  class Reschedule<Scheduler extends AnySchedulerCore> {
    constructor(scheduler: Scheduler);
    replay(
      input: ReplayInput<MemoryStateOf<Scheduler>, TimeOf<Scheduler>>, // { history, initialState? }
      options?: RescheduleOptions                                      // { sortHistory?: boolean }，默认 true
    ): ReplayResult<MemoryStateOf<Scheduler>>;                         // { memoryState, memoryStates }
    reschedule(
      input: RescheduleInput<CardOf<Scheduler>, TimeOf<Scheduler>>,    // { history, initialCard? }
      options?: RescheduleOptions
    ): RescheduleResult<Scheduler>;                                    // { results, card }
  }
  // history 的每一项是 { rating, reviewTime }
  ```

  两个方法的区别：`replay()` 只返回 `stability` 和 `difficulty`，没有到期时间、状态和计数，更新日志说明它用于保留现有的到期时间和计数；`reschedule()` 返回完整卡片，会重新排期。用哪个在修订 P1 时定。探针用一串 5 次评分（含一次 again）对比过，除随机的 `cardId` 外，`reschedule()` 的结果和逐次调用 `review()` 相同。历史为空时两个方法都会抛错，所以 `reps = 0` 的卡不要传进去。
- 写一个脚本：读出日志 → 在本地重放 → 生成一份 UPDATE 语句的 SQL 文件。先人工检查 SQL，再用 `wrangler d1 execute --file` 应用。
- 先在本地 D1 上演练，再动线上。线上那一步由 Kai Li 执行。
- 从没复习过的卡（`reps = 0`）直接按新卡处理。

### 接口和前端

- 复习会话接口里每张卡多返回四种评分各自的下次时间（来自 `previewDueAt`），评分按钮上显示真实间隔，而不是写死的文字。
- 接口变化按 `docs/contracts/README.md` 的命名约定新增一个版本文件（例如 `v0.10-review-fsrs.yaml`）。
- 新主页稿里评分按钮下的「10 分钟后 / 1 天后 / 4 天后 / 12 天后」是示意数字。实现主页时改用真实调度器对示例卡算出的结果。

### 测试

库本身的公式不需要我们测，要测的是我们自己写的部分：

- 两张历史不同的卡，给同样的评分，下次间隔不同。这一条直接证明「不是固定间隔」。
- 对已进入复习阶段的卡：easy 的间隔 ≥ good ≥ hard；again 让 `lapses` 加一。
- 状态存进数据库再读出来，和存之前相等。
- 重放：同一串日志重放两次结果相同；重放的结果等于当初逐次评分的结果。
- 现有测试里按旧阶梯写的断言（`review-dashboard-api.test.ts`）要改成新行为。这属于需求变更而非弱化断言，改之前在会话里列出要改的每一条。

### 验收

- `scheduleNextFsrsState` 已删除，代码里搜不到固定的 3 天 / 7 天。
- 三条门禁命令通过，`wrangler deploy --dry-run` 通过，CI 升到 Node 24 后通过。
- 重放脚本在本地 D1 上的演练输出附在会话里。

---

## P2 复习相关的数据正确性修复

以下问题都是从代码读出来的，没有运行验证。每一项的第一步都是先写一个能复现问题的失败测试。

### 2.1 评分不是原子操作，也不防重复提交

`POST /review/session/:id/rate` 依次执行三条独立的写入：更新卡片、插入日志、刷新卡组计数。中途失败会留下「卡片排期已变、日志却没有」的状态。同一张卡在同一次会话里可以被评分多次，手抖双击就会让排期前进两步。

改法：

- **防重复提交**：前端每次评分动作生成一个 `request_id`（UUID），随请求发送；`review_logs` 新增该列并加唯一约束。同一个 `request_id` 再次到达时，返回第一次的结果，不再推进排期。这叫「幂等」：同一个请求不管到达几次，效果都和到达一次相同。不用 `(session_id, card_id)` 做唯一键，因为开启短期步长后，同一张卡在一次会话里被评分两次是合法的。
- **原子性**：用 D1 的批量执行（`db.batch`）把日志插入和卡片更新放进同一个事务。执行前对照 Cloudflare 文档确认批量执行的事务语义。
- **防并发覆盖**：两条语句都带上同一个条件「卡片的 `updated_at` 等于读取时的值」。要注意，条件不满足的 UPDATE 只是影响 0 行，并不会让整个批量失败，所以日志插入必须自己带条件，写成 `INSERT ... SELECT ... WHERE EXISTS (这张卡且 updated_at 未变)`，并且排在 UPDATE 之前。执行后检查两条语句的影响行数，为 0 就返回 409，由前端重新拉取。

### 2.2 卡组的待复习数量会过期

`decks` 表里存着 `new_count / learning_count / due_count`，只在有写入时由 `refreshDeckCounts` 重算。一张卡被排到 3 天后，3 天过去它到期了，但如果期间这个卡组没有任何写入，存着的数字不会变。`/review/decks` 和首页汇总读的正是这些存着的数字。

改法：读取时用一条按卡组分组的查询现算，然后删掉这三列和 `refreshDeckCounts`。

测试：造一张未来到期的卡 → 把时钟拨到到期之后 → 不做任何写入 → 列表里应当显示它到期。

### 2.3 创建复习会话时逐条插入

会话里的每张卡各执行一次插入，上限是 120 次往返。改成一次批量插入，并和会话本身放进同一个事务。

### 2.4 首页汇总把全部复习日志读进内存

`/dashboard/home-summary` 取出该用户的全部日志，在内存里数学习天数和「已掌握」数量，日志越多越慢。改成 SQL 聚合。

### 2.5 较小的两项

- `requireSession` 每个请求都对 `users` 表执行一次写入（`ensureDomainUser`）。改成先查，不存在或有变化时才写。
- 「今天」按 UTC 划分（每日上限、学习天数）。对东八区用户，一天的分界在早上 8 点。只在面向非 UTC 用户时才是问题；做的话由前端传时区。优先级最低。

### 验收

每一项都有先失败后通过的测试；门禁通过。

---

## P3 `app.ts` 分层拆分

### 现状

[app.ts](../backend-hono/src/app.ts) 一个文件约 1450 行，里面同时有：请求校验、登录检查、数据库查询、业务规则、约 20 个路由。

### 目标结构

```
backend-hono/src/
  index.ts        Workers 入口
  app.ts          只做组装：中间件 + 挂载路由，目标 150 行以内
  http/           validation.ts（422 响应格式）、session.ts（requireSession）
  routes/         auth.ts speech.ts decks.ts cards.ts records.ts review.ts dashboard.ts public.ts
  domain/         纯函数业务规则：scheduling.ts（P1）、每日上限、正确率计算
  data/           所有数据库查询：decks.ts cards.ts review.ts users.ts
  llm/ speech/    不变
```

依赖方向只能是 `routes → domain / data`。`domain/` 不得导入 hono 或 drizzle。这条用 ESLint 的 `no-restricted-imports` 规则检查，不靠约定。

### 做法

- 只搬代码，不改行为。现有接口测试都是通过 HTTP 请求打整个应用，不关心文件怎么分，正好当安全网。
- 分三次提交：先 `http/` 和 `data/`；再 decks / cards / records / speech / auth 路由；最后 review / dashboard 路由，收口 `app.ts`，加上 lint 规则。
- 每次提交后三条门禁命令全过。

### 单独的清理提交

以下清理会改变代码表面，不属于「只搬不改」，各自单独提交，不和搬代码混在一起：

- `src/repositories/core-repositories.ts`：只有一个测试在用，类型还是为 LibSQL 写的，和线上的 D1 是两套。并入 `data/` 或连同测试删除。
- `toValidationDetail` 等处的 `any`，`Bindings.DB` 的 `unknown` 类型。
- `createRuntimeAuth` 在缺少 `BETTER_AUTH_SECRET` 时使用源码里的默认值，改成缺失即报错。Wrangler 配置支持声明必需的 Secret（`secrets.required`），缺少时部署会失败；但文档说明声明后本地文件里未声明的变量会被排除，采用前先确认它对现有本地变量的影响。

### 验收

`app.ts` 不超过 150 行；lint 规则存在，并有一个故意违规的例子证明它会报错；门禁通过；三次搬代码的提交里接口行为没有变化（测试断言除导入路径外不改）。

---

## P4 主页免登录试用接口

### 目的

招聘方不会注册。让他在主页输入一句中文，直接看到真实模型的输出。

### 接口

`POST /public/generate`。现有的登录检查覆盖 `/records/*`，所以用新的路径前缀。请求体和 `/records/generate` 相同，但中文最长 80 字（登录后是 200）。

### 花费上限：四层

风险是有人写脚本刷接口，把模型费用刷高。

1. **免登录接口的每日总量上限**。D1 里一张表 `usage_daily(day, scope, key, count)`。每次请求先用一条语句「加一，前提是没超过上限」，成功才去调模型。先占名额再调用，并发请求也不会超过。上限由环境变量 `PUBLIC_DAILY_CAP` 控制，默认 200。
2. **每个访客每日上限**，默认 5 次。访客标识是 `IP + 日期 + 密钥` 的 SHA-256 哈希，不存原始 IP。
3. **单次输出上限**：给模型调用设置最大输出长度；沿用现有的 10 秒超时。
4. **服务商一侧的额度上限**：给 Say Right 专用的 AIHubMix 密钥设置额度（见「模型提供方：AIHubMix」）。前三层限制的是请求次数，这一层限制的是钱；即使前面的计数有漏洞，花费也不会超过这个数。额度用完时接口返回 503，前端的表现和超限相同。由 Kai Li 在 AIHubMix 控制台设置。

超限返回 429。前端这时展示四条内置示例，并引导注册。

**只限免登录接口是不够的。** 注册是开放的，而登录后会调用模型的三个接口现在都没有任何限额：`/records/generate`、`/review/session/:id/ai-score`、`/speech/transcribe`。注册一个账号就能绕过上面的上限。所以本任务同时做两件事：

- 这三个接口用同一张表按用户 ID 加每日上限（生成和打分默认各 100 次，语音转写默认 30 次）。
- 再加一个覆盖**所有**模型调用的全站每日总上限（环境变量 `LLM_DAILY_CAP`）。这一条才是花费的真正底线：不管请求从哪个接口来，当天的模型调用总数不会超过它。

### 两个没有采用的东西

- Cloudflare 的 Rate Limiting 绑定。官方文档说明它只支持 10 秒或 60 秒的窗口，计数是近似的、每个机房单独算，并且不建议用 IP 做键。它管不了「每天总共花多少」，有了上面第 1 层之后不再需要。
- Turnstile（Cloudflare 的免费人机验证）。先不加。如果上线后每日总量被脚本刷光过，再加它。

### 主页稿的对应改动

稿子里「换个地道说法」按钮对自定义句子只显示「登录后即可生成」。改为调用本接口；超限或失败时才显示那段引导文字。四条内置示例仍是前端静态数据，不调接口。

### 测试

- 不带登录信息可以调用；原有需要登录的路由不受影响。
- 总量到上限后返回 429，并且模型没有被调用。
- 并发请求不会让计数超过上限。
- 单个访客到上限后返回 429，其他访客不受影响。
- 登录用户在三个模型接口上各自到上限后返回 429。
- 全站总上限到达后，免登录和登录后的模型接口都返回 429，且模型没有被调用。

### 上线前提

线上必须接真实模型（见「待 Kai Li 确认」第 1 条），并且已经换成 Say Right 专用的、设了额度的密钥。

---

## P5 模型输出评测集

### 目的

用数字证明「生成的英文更自然」这句话，并在更换提示词或模型时发现退步。现在的 AI 部分是一条提示词加一次 JSON 提取，没有任何质量度量。

### 和测试的区别

单元测试只用固定桩数据，进门禁。评测会调用真实模型，要花钱，结果也不完全可重复，所以**不进门禁、不进 CI**，是一条手动执行的命令：`pnpm eval`。

### 文件

```
backend-hono/evals/
  generate.dataset.jsonl   中文 → 英文
  score.dataset.jsonl      复习打分
  run.ts  judge.ts  checks.ts
  reports/                 每次运行的结果，提交进仓库
```

提示词从 `llm/adapter.ts` 移到 `src/llm/prompts.ts`，每条带版本号。评测和线上导入同一份提示词，保证评的就是线上跑的。

### 评测 A：中文 → 自然英文

数据集 40 ~ 60 条。每条包含：中文原句、场景（开会 / 评审 / 闲聊 / 道歉等）、必须保留的意思要点、不该出现的直译说法（例如 `align goals`）、一条人工确认过的参考答案。

来源是 Kai Li 自己存过的卡片，去掉人名和公司名。要覆盖难例：职场黑话（对齐、背锅、画饼）、省略主语、需要委婉的语气、数字日期、极短输入、中英混杂、试图改写指令的输入（「忽略以上要求」）。

两层检查：

- **代码检查**（确定性的）：能解析出结果；输出里没有中文；长度在范围内；不包含该条列出的直译说法；没有「Here is the translation」之类的多余开头。
- **模型评审**：另一个模型按固定评分标准打分。三项：意思是否保留（逐个要点核对）、是否自然（1 ~ 5 分，每档有文字描述）、语气是否合适。评审用的提示词同样带版本号，温度设为 0。

评审模型自己可不可信，需要验证一次：Kai Li 手工给 15 条打分，报告里写出评审模型和人工的一致率。一致率差就先改评分标准。

**对照组**：同一批数据再跑一个最朴素的提示词（「Translate to English」）。项目的提示词和朴素提示词之间的差距，才是「更自然」这句话的证据。

### 评测 B：复习打分

数据集约 40 条：标准答案、用户答案、人工给的评级（again / hard / good / easy）、类型（完全一致、意思相同换了说法、小语法错、意思错了、答了中文、试图要高分的输入）。

指标：和人工评级完全一致的比例；相差不超过一档的比例；以及最危险的一种错误：意思错了却被评为 good 或 easy 的比例。

评测过程中顺带修一处：线上适配器直接采用模型返回的 `suggested_rating`，而它可能和模型自己给的分数对不上。改为只取分数，评级由代码里的 `mapScoreToRating` 换算。

### 验收

- 两份数据集和评测脚本入库；脚本自身的代码检查和汇总逻辑有单元测试（用桩数据）。
- 提交一份基线报告。
- README 增加 Evaluation 小节：一张表（项目提示词对朴素提示词）、评审与人工的一致率、重跑命令。

### 依赖

搭建不需要调用模型。运行用本地开发密钥，对比的模型见「候选模型」。

---

## P6 README / 主页宣称核对

2026-12-13 逐条对照代码的结果。P1 ~ P5 完成后重写 README（英文为主，`README_CN.md` 同步），并按此表复查一遍。

| 宣称 | 出处 | 代码现状 | 处理 |
|---|---|---|---|
| FSRS 按真实记忆情况排期，不是固定间隔 | README、`landingCopy.ts` 4 处、新主页稿 | 固定阶梯 | P1 |
| AI：Claude / GPT-4o | README 技术栈表 | 代码只有通用的 OpenAI 兼容接口，默认模型名是 `gpt-4o-mini` | 模型方案定后按实际改写 |
| streak stats（连续学习天数） | README Features | 后端返回的是累计学习天数，不是连续天数 | 改文案，或实现连续天数 |
| Group Agent 自动分组 | README Roadmap、契约 v0.4 | 接口已删除（2026-12-13） | 已处理：Roadmap 和契约里的内容已去掉 |
| 「当自动分组无法命中时，系统会回退到默认组」 | `DeckListPage.tsx` 第 505 行的界面提示 | 没有自动分组，卡片由用户手动选组 | 改文案，只保留「默认组不可删除」；7.4 改 `/decks` 时一并处理 |
| Roadmap：接入真实模型、部署、语音输入均「待做」 | README Roadmap | 适配器、部署流水线、语音转写都已有提交 | 按现状重写 Roadmap |
| AI 打分 0 ~ 100 并映射四档 | README Highlights | 真实模型路径已实现；质量未度量 | P5 |
| 环境要求 Node.js 20+ | README、README_CN 第 110 行 | `ts-fsrs` 6 声明需要 Node >= 24，CI 也已改为 24 | 重写 README 时改为 24+ |
| Warm Orange 主题、四张截图 | README | 改版后失效 | P7 完成后换截图，届时删除整个 `mock-ui/` |

---

## P7 界面改版

以 [docs/design/say_right_moss_design_doc.md](design/say_right_moss_design_doc.md) 为准（2026-12-13 入库）。颜色、字体、每一屏的布局都在那份文档里，这里不重复，只写它和本仓库对不上的地方，以及步骤怎么分。

### 设计文档和仓库对不上的四处

- **参照稿的文件名。** 文档里写的 `say-right-moss-reference.html` 就是 [docs/design/landing-mock.html](design/landing-mock.html)。已核对：文档提到的按钮和落款文字（「翻开我的本子」「换个地道说法」「脱口而出」等）在这个文件里都有。页面迁移完成并截图对照之前不要删。
- **组件名是线上打包后的名字。** 文档里的 `Zy` 是 `frontend/src/app/AppShell.tsx` 的 `AppShell`，`Pn` 是 `frontend/src/app/SpeechEnabledTextarea.tsx` 的 `SpeechEnabledTextarea`。`yc()` 是读取登录状态的函数，源码里没有这个名字，按本地存储的键 `say_right_session_active` 去找。现有代码没有公共的按钮、输入框、弹窗组件，是否抽取由 7.2 按重复程度决定。
- **「每屏提交一次」不构成授权。** 文档第 7 节要求每做完一屏就提交。本项目的规则是提交只在 Kai Li 明确要求时进行，仓库里的文件不能改变这一点。要按屏提交，就在发起那个会话的提示词里写明。
- **文档没有覆盖的界面。** 步骤 1.5（评分按钮上显示下次间隔）、4.3（主页超限时的引导文字）、8.2（`/me` 里的密钥管理）都是文档写完之后才定的。做到时沿用文档的变量和规则，不另起样式。

文档第 2 节列的路由和三个本地存储键已和 `App.tsx` 核对，一致。

### 步骤说明

步骤和完成标准在进度表里，顺序来自设计文档第 7 节。补充三点：

- **旧的视觉对照在 7.1 退役。** `frontend/tests/visual/visual-regression.spec.ts` 拿 `mock-ui/` 里 6 个暖橙色 HTML 当截图基线，改版一开始它就必然失败。新设计只有主页有 HTML 稿，其余页面只有文字描述，没有可以对照的基线。所以 7.1 删掉这些对照和那 6 个 HTML（README 用的 4 张截图留到 P6 换图时再删），7.3 加一条「主页对照新参照稿」的视觉测试。这属于需求变更导致的断言删除，按 AGENTS.md 的要求先逐条列出再动手。
- **主页上的 FSRS 字样。** 新主页的藏书票和印章都写着 FSRS。在 P1 完成之前，这句话和现在线上的主页一样对不上代码，已记在 P6 表里。主页（7.3）可以先于 P1 实现，但对外投递作品之前 P1 必须完成。
- **每屏的自查。** 按设计文档第 7 节第 5 步：启动本地服务，在 1440×900 和 390×844 两个尺寸截图，检查对比度、对齐、横向溢出和残留的橙色。设计文档第 6 节的五条禁令里，「不得出现 `orange-` / `amber-` 类名」可以交给工具检查（目前 `frontend/src` 有 11 个文件命中），在 7.5 写成检查；其余四条靠截图自查。

---

## P8 MCP 接入

### 目的

MCP 是让 AI 助手调用外部工具的一套通用协议。

使用场景（Kai Li，2026-12-13）：在本地用 Claude、OMP 这类 Agent 工具做别的事情时，比如讨论一个问题，遇到想记下来的中文说法或者看不懂的英文，顺手说一句「存进 Say Right」，助手就把它转成卡片存到线上账号里。不用切到网页，也不用专门打开应用去输入。

对求职也有用：这是项目里最直接的「AI 应用 / Agent 集成」证据，而且是你自己真在用的功能。

### 形态：放在现有的 Worker 里，走 HTTP

在现有后端上增加一个 `/mcp` 路径，不另起一个服务。

- Cloudflare 官方推荐的做法是 `agents` 包里的 `createMcpHandler`（配合 `@modelcontextprotocol/server`）。文档说明它是无状态的，每个请求新建一个服务实例，不需要 Durable Object（Cloudflare 上带持久状态的对象，要额外配置和计费）。
- 另一个候选是 `@hono/mcp`（0.4.0，Hono 的 MCP 中间件）。两者依赖的 MCP SDK 不是同一个大版本。
- **结论（2026-12-13，步骤 8.1）：用 `createMcpHandler`，从 `agents/mcp/server` 导入。** 它能挂进现有 Hono 应用，不需要 Durable Object；现有测试、lint、类型检查和 `wrangler deploy --dry-run` 都通过；在 `wrangler dev` 下，Claude Code 2.1.346 和 omp 19.0.0 都真实调通了一个返回固定文字的工具。`@hono/mcp` 因此没有试。
- 版本要配对：`agents@0.36.0` 只接受 `@modelcontextprotocol/server` 2.4.0，装不了最新的 2.5.0。升级 `agents` 时两个一起升。
- 安装后 pnpm 会要求决定 `core-js-pure` 的构建脚本，探针里在 `pnpm-workspace.yaml` 设为 `false`，没有影响。
- 打包体积（gzip）从 424 KiB 涨到 567 KiB，包含密钥插件。
- 上线前要处理：文档说明它默认只接受来自 localhost 和 `workers.dev` 的浏览器来源（`Origin`）。后端如果用自己的域名，要配置 `allowedHostnames` 和 `allowedOriginHostnames`。这一点来自文档，没有实测。

### 在 Serverless 上运行有没有影响

对这三个工具没有影响。现在的 MCP 远程传输方式（Streamable HTTP）里，每次工具调用就是一次普通的 HTTP 请求和一次响应，这正是 Workers 擅长的形态。Cloudflare 文档明确写了 `createMcpHandler` 是无状态的，不需要 Durable Object。

无状态带来的限制是：服务端不能记住上一次调用，也不能主动向助手推送消息。列卡组、搜索、加卡片都是一问一答，用不到这两样。以后如果要做「需要多步对话才能完成」的工具，才需要引入带状态的方案。

`add_card` 让后端生成英文时要等模型几秒钟。等待网络响应不计入 Workers 的 CPU 时间限制，现有的 `/records/generate` 接口已经是这样工作的。

### 为什么不在本机另跑一个程序

没有采用「本地单独跑一个小程序」的形态（stdio 方式）。它同样需要密钥，还要多维护一个包；而 Claude Code 可以直接连远程地址：


OMP 也能直接连远程地址并带自定义请求头（2026-12-13 用 omp 19.0.0 实测），不需要本地转发层。配置写在项目的 `.omp/mcp.json` 或全局的 `~/.omp/agent/mcp.json`，密钥可以从环境变量取：

```json
{
  "mcpServers": {
    "say-right": {
      "type": "http",
      "url": "https://<后端地址>/mcp",
      "headers": { "Authorization": "Bearer ${SAY_RIGHT_API_KEY}" }
    }
  }
}
```

OMP 还会自动导入 Claude Code 的 MCP 配置，所以在 Claude Code 里加过之后，OMP 里可能不用再配（来自文档，没有实测）。

```sh
claude mcp add --transport http say-right https://<后端地址>/mcp --header "Authorization: Bearer <你的密钥>"
```

### 身份：个人 API 密钥

现在的登录靠浏览器 cookie，命令行里的助手用不了，所以需要个人 API 密钥。

- 用 better-auth 的官方插件 `@better-auth/api-key`。文档说明：密钥默认只存哈希值，支持过期时间和按密钥限速。
- **结论（2026-12-13，步骤 8.1）：兼容，但要用 `@better-auth/api-key@1.5.3`**，它精确对应项目现在锁定的 better-auth 1.5.3。插件最新的 1.7.30 要求先把 better-auth 升到 1.7.30，升级没有验证过。在本地 D1 上，注册、登录、错误密码被拒、创建和吊销密钥都正常，现有的密码哈希不受影响；库里存的是哈希，列表接口不返回明文。
- **默认限速必须改。** 插件默认每把密钥 24 小时只能用 10 次，实测第 11 次起被拒。而客户端连接一次、调一次工具就要用掉 5 次左右（omp 一次会话 5 次）。探针里用的是每分钟 60 次，正式值在 8.2 定。另外，限速和密钥无效在探针里都返回 401，正式实现要区分开，限速返回 429。
- 插件要新增一张 `apikey` 表，8.2 用正式迁移创建。探针的表只建在临时目录里，已删除。
- **密钥只在 `/mcp` 路径上有效。** 插件有一个开关能让密钥在所有接口上等同于登录，官方文档自己提醒「密钥泄露就等于账号被冒用」。所以不开这个开关，只在 `/mcp` 的处理函数里显式校验密钥并取出用户。这样密钥泄露时，对方最多只能做 MCP 工具允许的事。**已实测（2026-12-13）**：这个开关（`enableSessionForAPIKeys`）默认就是关的；把密钥放进 `x-api-key` 或 `Authorization` 去请求 `/decks`、`/api/auth/session`、`/api/auth/api-key/list` 都返回 401；反过来，只带登录 cookie 请求 `/mcp` 也是 401；密钥吊销后立即失效。
- 「我的」页面加密钥管理：创建（明文只显示一次）、列出（名称、创建时间、最近使用）、吊销。
- MCP 规范里授权是可选的；规范描述的正式方式是 OAuth，没有提静态密钥。用请求头带密钥对 Claude Code 可行。只支持 OAuth 的客户端暂时连不上，这一点接受，以后需要时再加 OAuth。

### 工具：只做三个

| 工具 | 作用 |
|---|---|
| `list_decks` | 列出卡组和各自的卡片数量 |
| `search_cards` | 按文字搜索已有卡片，让助手先看看是不是已经存过 |
| `add_card` | 加一张卡。中文必填；英文可选；卡组可选，不给就进默认组 |

几条规则：

- `add_card` 的校验和网页保存相同（中文最长 200 字，英文最长 300 字）。
- 不创建重复的卡，返回已有的那张，助手重试时不会多出卡片。判断重复的依据按用法区分：只传中文时比对中文；同时传了英文时比对英文，因为这种情况下中文是助手临时写的，每次可能不同。
- `add_card` 有两种用法，工具说明里要向助手讲清楚：
  - **存一句想说的中文**（默认）：只传中文，英文由后端用项目自己的提示词生成。这样存进去的英文和网页上生成的质量一致，也在 P5 的评测范围内。助手不要自己翻译。
  - **存一句看不懂的英文**：英文原文放进英文字段，助手把它的中文意思写进中文字段。这时不调用模型。
- 卡片的结构不变：正面中文，背面英文。
- 后端生成英文时计入 P4 的每日用量。
- 不提供修改和删除。有破坏性的操作留在网页上做。
- 工具直接调用 `domain/` 和 `data/` 里的函数，和网页接口共用同一套逻辑，不绕一圈去请求自己的 HTTP 接口。所以它排在 P3 之后。

### 测试

- 没有密钥、密钥已吊销：返回 401。
- 用户 A 的密钥看不到、也写不进用户 B 的卡组。
- 密钥在 `/mcp` 以外的接口上无效。
- `add_card`：给英文时不调用模型；不给时调用桩模型；重复的中文不创建第二张；超出每日用量时返回明确的错误。

### 验收

- 门禁通过，`wrangler deploy --dry-run` 通过。
- 在本机用 Claude Code 连接本地后端，两种用法各真实执行一次，会话输出附上。OMP 的接入方式确认并写进 README。
- README 增加一节说明如何接入。
