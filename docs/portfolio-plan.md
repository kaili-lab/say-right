# 作品化改造计划

> 建立日期：2026-12-13。每个新会话先读「进度」表，做完一项就更新它。
> 本计划取代 `tasks/hono-migration-tasks/` 里的 HONO-014 ~ HONO-026（原 `app.ts` 拆分任务包）。

## 目标

把 Say Right 整理成可以放进求职材料的作品。读者是海外招聘方和技术面试官，他们会做两件事：花一分钟试用线上版本，然后点开代码看。

目标岗位里，这个项目负责证明三件事：Web 全栈、后端工程质量、AI 应用。金融 / 支付方向不由它承担，不为此硬加功能。

一条贯穿所有任务的原则：**README 和主页上写的每一句功能描述，都必须有对应的代码和测试。** 目前不满足的地方列在 P6 的核对表里。

## 进度

| 编号 | 任务 | 状态 | 依赖 |
|---|---|---|---|
| P0 | 清理旧目录、重写 AGENTS.md、主页稿入库 | 已完成（2026-12-13） | - |
| P1 | 换成真正的 FSRS | 未开始 | - |
| P2 | 复习相关的数据正确性修复 | 未开始 | P1 |
| P3 | `app.ts` 分层拆分 | 未开始 | P1、P2 |
| P4 | 主页免登录试用接口 | 未开始 | P3；上线前需确认线上模型 |
| P5 | 模型输出评测集 | 未开始 | 搭建无依赖；运行需要模型方案 |
| P6 | README / 主页宣称核对与英文化 | 未开始 | P1 ~ P5 |
| P7 | 界面改版 | 未开始 | `docs/design/design.md` 入库 |
| P8 | MCP 接入：让本地的 AI 助手直接往自己的账号里加卡片 | 未开始 | P3、P4 |

顺序的理由：P1、P2 会改变接口行为，先做并用测试钉住；P3 只搬代码不改行为，放在后面才不会把即将删除的旧逻辑也搬一遍。P1 新写的代码直接放进 P3 规定的目录，P3 只需要搬剩下的部分。

## 已定的事（2026-12-13，Kai Li 确认）

- 实现真正的 FSRS，不改成「间隔复习」的文案。
- 加评测集；不为了贴 Agent 标签加 Agent。
- 主页提供免登录的真实生成，带限额。
- 删除 `backend/`（FastAPI）、`learn/`、`mock-ui/` 里的旧暖橙色稿。前两项已删。`mock-ui/` 的 6 个 HTML 暂时保留：`frontend/tests/visual/visual-regression.spec.ts` 把它们当作截图基线，要等 P7 重写视觉测试时一起删。
- 不再使用 `tasks/` 那套任务卡和审阅包流程。
- 对外内容（README、代码注释、提交信息、评测报告）用英文；给自己和 AI 看的文档用中文。
- 模型提供方准备换成 OpenRouter，具体方案 Kai Li 还在看。它对本计划的影响见下面的「OpenRouter 带来的变化」。
- 增加 MCP 接入（P8）。

## 待 Kai Li 确认

1. 线上演示目前接的是真实模型还是固定桩数据？生产变量在 Cloudflare 后台，仓库里看不到。P4 上线依赖这一点。
2. Postgres → D1 的一次性迁移工具还留不留？范围：`backend-hono/scripts/migration/`、`backend-hono/src/migration/snapshot.ts`、`backend-hono/tests/migration-tools.test.ts`、`package.json` 里三条 `migration:*` 脚本、`docs/HONO-009*.md`、`docs/HONO-010*.md`。迁移已完成，它们现在只是历史记录。
3. `tasks/` 和 `docs/` 下的旧流程文档（约 3000 行）是否移到 `docs/archive/`。目前原地保留，AGENTS.md 已声明它们不再生效。
4. 是否删除 `POST /records/save-with-agent`（自动分组）。它名义上是 Agent，实际是 `decideDeckName` 里的关键词匹配，生产代码里还带着 `__AGENT_ERROR__` 这类测试暗号。不区分大小写搜索 `frontend/src`、`frontend/tests`、`backend-hono/tests`，除 `recordApi.ts` 里的 `saveRecordWithAgent` 函数本身外没有任何调用。README 的 Roadmap 写的是「重新评估后再决定去留」，所以这里不替你定。建议删除；保留的话就不能再叫 Agent。
5. 本机的 pnpm 是 11.6，CI 固定用 10。在本机执行 `pnpm lint` 时，pnpm 先自动做依赖检查，然后因为 esbuild 的构建脚本未被批准而中止（`ERR_PNPM_IGNORED_BUILDS`），lint 本身没有跑到。这意味着 AGENTS.md 里的门禁命令目前在本机跑不通。两种修法：执行 `pnpm approve-builds` 批准 esbuild，或在 `package.json` 里用 `packageManager` 字段把 pnpm 固定到和 CI 相同的版本。只在 `frontend/` 观察到，`backend-hono/` 没有试。

## OpenRouter 带来的变化

以下来自 OpenRouter 官方文档（2026-12-13 核实），具体选哪个模型不在这里定。

- **文字生成不用改代码。** OpenRouter 兼容 OpenAI 的接口，官方说明可以直接用 `openai` SDK，只换地址和密钥。项目的适配器正是这种写法，所以把 `LLM_BASE_URL` 设为 `https://openrouter.ai/api/v1`、`LLM_MODEL` 换成 OpenRouter 的模型名即可。
- **语音转写会被一起带过去。** 语音转写默认复用 `LLM_API_KEY` 和 `LLM_BASE_URL`（见 `speech/runtime.ts`）。OpenRouter 有 `/audio/transcriptions` 接口，接受和 OpenAI 相同的表单上传格式，文档示例模型是 `openai/whisper-large-v3`。切换时要同时改 `STT_MODEL`，并实际录一段音验证；现有适配器是按 AIHubMix 写的，返回字段是否完全一致没有验证。
- **密钥可以设每日花费上限。** 通过 OpenRouter 的管理接口给密钥设置 `limit`（额度）和 `limit_reset: 'daily'`。这是服务商一侧的硬上限，比我们自己数请求次数更可靠，P4 把它作为花费的最后一道防线。额度用完时的状态码，文档里一处写 402、一处写 403，代码里两种都要按「额度用完」处理。
- **可以要求模型按固定结构输出。** 支持 `response_format: { type: 'json_schema' }`，但只有部分模型支持，需要加 `require_parameters: true` 确保请求只发给支持的模型。选定模型后，如果它支持，就用这个替换现在「从回复里抠出第一个 JSON」的做法。
- **评测更容易做对比。** 一个密钥能调多家模型，P5 的评测可以把「换模型」也作为一个对比维度，评审模型也可以选一个和生成模型不同的。

---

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
- `DefaultScheduler()` 返回 Promise；`defineScheduler(...).create(...)` 是同步的。

**算法版本显式写死为 FSRS-6**，不依赖默认值。理由：FSRS-7 的卡片多一个 `stabilityFast` 字段，并使用另一套参数，它的完整字段表这次没有核实到。先用字段已确认的版本，以后升级是一次有意识的迁移。

没有核实到的事，所以第一步是探针：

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

- 库在 `ts-fsrs/reschedule` 子路径下自带重放功能（迁移指南提到 `Reschedule.replay()`，具体签名没有核实）。先评估它；不合用再用自己的 `rate()` 逐条重放。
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

[app.ts](../backend-hono/src/app.ts) 一个文件 1600 行，里面同时有：请求校验、登录检查、数据库查询、业务规则、约 20 个路由。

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

### 验收

`app.ts` 不超过 150 行；lint 规则存在，并有一个故意违规的例子证明它会报错；门禁通过；三次搬代码的提交里接口行为没有变化（测试断言除导入路径外不改）。`save-with-agent` 的去留见「待 Kai Li 确认」第 4 条，确认删除后作为又一次单独提交。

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
4. **服务商一侧的每日花费上限**：给线上用的 OpenRouter 密钥设置每日额度（见「OpenRouter 带来的变化」）。前三层限制的是请求次数，这一层限制的是钱；即使前面的计数有漏洞，当天的花费也不会超过这个数。额度用完时接口返回 503，前端的表现和超限相同。由 Kai Li 在 OpenRouter 一侧设置。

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

线上必须接真实模型（见「待 Kai Li 确认」第 1 条）。接口针对现有的 `LLMAdapter` 接口设计，不依赖具体模型。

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

搭建不依赖模型方案；运行并产出基线报告需要先定模型。

---

## P6 README / 主页宣称核对

2026-12-13 逐条对照代码的结果。P1 ~ P5 完成后重写 README（英文为主，`README_CN.md` 同步），并按此表复查一遍。

| 宣称 | 出处 | 代码现状 | 处理 |
|---|---|---|---|
| FSRS 按真实记忆情况排期，不是固定间隔 | README、`landingCopy.ts` 4 处、新主页稿 | 固定阶梯 | P1 |
| AI：Claude / GPT-4o | README 技术栈表 | 代码只有通用的 OpenAI 兼容接口，默认模型名是 `gpt-4o-mini` | 模型方案定后按实际改写 |
| streak stats（连续学习天数） | README Features | 后端返回的是累计学习天数，不是连续天数 | 改文案，或实现连续天数 |
| Group Agent 自动分组 | README Roadmap、契约 v0.4 | 关键词匹配 | P3 删除，Roadmap 去掉 |
| Roadmap：接入真实模型、部署、语音输入均「待做」 | README Roadmap | 适配器、部署流水线、语音转写都已有提交 | 按现状重写 Roadmap |
| AI 打分 0 ~ 100 并映射四档 | README Highlights | 真实模型路径已实现；质量未度量 | P5 |
| Warm Orange 主题、四张截图 | README | 改版后失效 | P7 完成后换截图，届时删除整个 `mock-ui/` |

---

## P7 界面改版

以 `docs/design/design.md` 为准（**尚未放入仓库**，由 Kai Li 放入）。主页参照稿是 [docs/design/landing-mock.html](design/landing-mock.html)，页面迁移完成并截图对照之前不要删。范围和细节在 design doc 的会话里定，本计划不展开。

和其他任务的三个交接点：主页的试用按钮接 P4 的接口；评分按钮的间隔来自 P1；`frontend/tests/visual/visual-regression.spec.ts` 以 `mock-ui/` 里 6 个暖橙色 HTML 为截图基线，改版时改为以新参照稿为基线，然后删除 `mock-ui/`。

---

## P8 MCP 接入

### 目的

MCP 是让 AI 助手调用外部工具的一套通用协议。目标是：在本地用 Claude Code 之类的助手工作时，说一句「把这句话存进 Say Right」，它就能直接往你的账号里加卡片，不用打开网页。

对求职也有用：这是项目里最直接的「AI 应用 / Agent 集成」证据，而且是你自己真在用的功能。

### 形态：放在现有的 Worker 里，走 HTTP

在现有后端上增加一个 `/mcp` 路径，不另起一个服务。

- Cloudflare 官方推荐的做法是 `agents` 包里的 `createMcpHandler`（配合 `@modelcontextprotocol/server`）。文档说明它是无状态的，每个请求新建一个服务实例，不需要 Durable Object（Cloudflare 上带持久状态的对象，要额外配置和计费）。
- 另一个候选是 `@hono/mcp`（0.4.0，Hono 的 MCP 中间件）。两者依赖的 MCP SDK 不是同一个大版本。
- 用哪个由探针决定：把 `/mcp` 挂进现有 Hono 应用，跑通一个最小工具，`wrangler deploy --dry-run` 通过。两个包和现有应用能否共存都没有验证过。

没有采用「本地单独跑一个小程序」的形态（stdio 方式）。它同样需要密钥，还要多维护一个包；而 Claude Code 可以直接连远程地址：

```sh
claude mcp add --transport http say-right https://<后端地址>/mcp --header "Authorization: Bearer <你的密钥>"
```

### 身份：个人 API 密钥

现在的登录靠浏览器 cookie，命令行里的助手用不了，所以需要个人 API 密钥。

- 用 better-auth 的官方插件 `@better-auth/api-key`。文档说明：密钥默认只存哈希值，支持过期时间和按密钥限速。它和项目现用的 better-auth 版本、D1 是否兼容，探针时确认。
- **密钥只在 `/mcp` 路径上有效。** 插件有一个开关能让密钥在所有接口上等同于登录，官方文档自己提醒「密钥泄露就等于账号被冒用」。所以不开这个开关，只在 `/mcp` 的处理函数里显式校验密钥并取出用户。这样密钥泄露时，对方最多只能做 MCP 工具允许的事。
- 「我的」页面加密钥管理：创建（明文只显示一次）、列出（名称、创建时间、最近使用）、吊销。
- MCP 规范里授权是可选的；规范描述的正式方式是 OAuth，没有提静态密钥。用请求头带密钥对 Claude Code 可行。只支持 OAuth 的客户端暂时连不上，这一点接受，以后需要时再加 OAuth。

### 工具：只做三个

| 工具 | 作用 |
|---|---|
| `list_decks` | 列出卡组和各自的卡片数量 |
| `search_cards` | 按文字搜索已有卡片，让助手先看看是不是已经存过 |
| `add_card` | 加一张卡。必填中文；英文可选，不给就由后端生成；卡组可选，不给就进默认组 |

几条规则：

- `add_card` 的校验和网页保存相同（中文最长 200 字，英文最长 300 字）。
- 同一个账号里中文完全相同的卡已存在时，不重复创建，返回已有的那张。助手重试时不会产生重复卡片。
- 英文由后端生成时，计入 P4 的每日用量；助手自己给出英文时不调用模型。
- 不提供修改和删除。有破坏性的操作留在网页上做。
- 工具直接调用 `domain/` 和 `data/` 里的函数，和网页接口共用同一套逻辑，不绕一圈去请求自己的 HTTP 接口。所以它排在 P3 之后。

### 测试

- 没有密钥、密钥已吊销：返回 401。
- 用户 A 的密钥看不到、也写不进用户 B 的卡组。
- 密钥在 `/mcp` 以外的接口上无效。
- `add_card`：给英文时不调用模型；不给时调用桩模型；重复的中文不创建第二张；超出每日用量时返回明确的错误。

### 验收

- 门禁通过，`wrangler deploy --dry-run` 通过。
- 在本机用 Claude Code 连接本地后端，真实执行一次「加一张卡」，会话输出附上。
- README 增加一节说明如何接入。
