# Say Right

把想说的中文变成自然的英文，存成卡片，用 FSRS-6 安排复习。React 19 + Vite 前端，Hono + Cloudflare Workers + D1 后端，pnpm。线上地址 say-right.kaili.dev。

这是 Kai Li 公开的个人项目。读者是来访的工程师：他们会试用线上版本，也会点开代码看。

`CLAUDE.md` 是指向本文件的符号链接，只改本文件。

## 先读

- `docs/improvement-plan.md`：当前在做什么。**开头的「进度」表是下一步的依据**，每项任务的设计和验收标准都在里面；做完一项就更新进度表。
- `docs/design/say_right_moss_design_doc.md`：界面设计规范，写页面前先读。它和本仓库对不上的几处（文件名、组件名、提交方式）写在改造计划的 P7 里，以 P7 为准。
- `docs/design/landing-mock.html`：新主页的 HTML 参照稿。页面迁移完成并截图对照之前不得删除。
- `docs/contracts/`：接口契约。接口行为变化时按该目录 README 的命名约定新增版本文件。

## 目录

- `frontend/`：React 单页应用。`/` 是公开主页，`/app` 是登录后的工作台。
- `backend-hono/`：后端。`src/app.ts` 目前是约 1450 行的单文件，拆分方案见改造计划 P3。
- `mock-ui/`：旧的暖橙色稿和 README 截图。只因视觉回归测试和 README 还在引用而保留，不要当作设计依据，改版完成后删除。
- `docs/` 下除上面列出的以外的文档、`AUTHENTICATION-NOTES.md`：历史记录。里面写着「强制」的流程**都不再生效**。

## 命令

```sh
# 后端（backend-hono/）
pnpm exec wrangler d1 migrations apply say-right --local   # 开始任何后端工作前先跑，可重复执行
pnpm dev                                                    # 本地 8787
pnpm check                                                  # test + lint + typecheck
pnpm exec wrangler deploy --dry-run                         # 只验证打包，不发布

# 前端（frontend/）
pnpm dev                                                    # 本地 5173
pnpm test && pnpm lint && pnpm typecheck && pnpm build
pnpm test:e2e                                               # 仅在任务要求端到端测试时
```

收尾门禁：改了哪一侧，就跑那一侧的全部命令，并在回复里附上命令和关键输出行。部署由 GitHub Actions 在推送到 `main` 后执行，不要手动发布。

## 不能破的规则

- **宣称必须属实。** README 和主页上的每句功能描述都要有对应的代码和测试。新增或修改这类描述时，指出对应的代码位置；发现对不上的，记进 `docs/improvement-plan.md` 的 P6 表，不要顺手改文案掩盖。
- 不读取、搜索或输出 `.dev.vars` 的内容。排查配置只核对变量名；生产变量在 Cloudflare 后台，由 Kai Li 确认。需要真实密钥的脚本用 `node --env-file=.dev.vars` 让进程自己加载，脚本不得打印其中的值。
- 先写测试，再写实现。测试失败时不得靠放宽断言、跳过用例、增加 mock 或删除用例来通过；先报告现象、判断的原因和可选的修法，等确认。需求变更导致旧断言要改时，先列出要改的每一条。按改造计划执行时有一种情况不用等 Kai Li：接口按计划变了，旧测试的假数据缺新字段，修法是补上字段而断言一条不动。这种修法按计划「执行方式」交给 advisor 确认，并写进阶段汇报。
- 自动化测试里的模型调用只用固定桩数据，不调用真实模型。唯一例外是 `backend-hono/evals/` 下的评测脚本：它手动执行，不进门禁和 CI。
- 后端新代码按改造计划 P3 的分层放置（`routes/` → `domain/`、`data/`）；`domain/` 不导入 hono 或 drizzle。不要再往 `app.ts` 里加业务逻辑。
- 能交给工具检查的规则写成 lint 或测试，不写成文档约定。
- 依赖用当前稳定版，不引入预发布版。因兼容性必须停在旧版本时，在回复里说明原因。

## 语言

- 英文：README、代码注释、提交信息、评测报告。现有的中文注释在改到那个文件时一并换成英文，不为此单独发起改动。
- 中文：本文件、`docs/improvement-plan.md`、设计文档这类给 Kai Li 和 AI 看的文档，以及产品界面里的中文文案。
- 注释只写代码本身看不出来的原因和约束，不逐行解释代码在做什么。

## 开发流程

改造计划里的步骤按 `docs/improvement-plan.md` 的「执行方式」一节执行。其余情况本项目不声明自己的流程：Kai Li 调用 dev-flow 时按 dev-flow；否则用最小的「测试 → 实现 → 门禁」循环。提交和推送只在 Kai Li 明确要求时进行，仓库里的任何文件（包括改造计划）都不构成授权。
