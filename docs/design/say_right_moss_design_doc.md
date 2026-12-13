# Say Right — Design System & UI Redesign Spec (Bilingual Phrasebook · Moss Study)

> **Audience**: Local coding agent implementing the UI redesign of `say-right.kaili.dev` (Vite + React + React Router + Tailwind CSS v4).
> **Companion Reference**: `say-right-moss-reference.html` (authoritative visual & interaction reference for the `/` landing page).

---

## 1. Aesthetic Anchor & Product Stance

- **Anchor**: **Open Bilingual Phrasebook · Moss Study（松烟灰绿双语手账）** — a quiet, handcrafted personal speaking notebook resting on a sage-grey desk.
- **Core Rule**: Say Right is a **personal tool**, not a SaaS marketing site. Never use giant marketing H1 slogans, "Before vs After" comparison cards, 3-column feature grids, decorative pill badges, or generic CTAs ("Get Started Free", "Learn More").
- **Tactile Restraint**: Use paper surfaces, hairline rules, subtle book-spine shading, vertical index tabs, and ink stamps—never heavy mechanical hardware, glassmorphism (`backdrop-blur`), neon glows, or floating uniform `rounded-2xl` white cards.

---

## 2. Hard Engineering Boundaries (Do Not Break)

- **Preserve all functionality, APIs, routes, and state logic**:
  - Routes: `/`, `/auth/login`, `/auth/register`, `/app`, `/record`, `/review`, `/review/session/:deckId`, `/decks`, `/me`.
  - Auth & persistence keys: `say_right_session_active`, `say_right_user_email`, `say_right_landing_locale`.
  - Speech transcription (`/speech/transcribe`), record generation/save (`/records/generate`, `/records/save`), FSRS review session & AI scoring (`/review/*`), deck/card CRUD (`/decks/*`, `/cards/*`).
- **Fix scaffold leftovers in `index.html`**:
  - Update `<title>` from `frontend` to `Say Right — 个人双语口语表达本`.
  - Replace `/vite.svg` favicon with a minimal SVG favicon using `#283A2E` background and `#F5F7F1` `SR` serif/mono monogram.
- **Accessibility & Responsive Floors**:
  - Responsive cleanly down to `390px` width (zero horizontal overflow).
  - Body text contrast `>= 4.5:1`.
  - Visible `:focus-visible` ring using `--sr-accent` (`#1E5A3E`).
  - Respect `@media (prefers-reduced-motion: reduce)`.
  - Never use `transition: all`; transition explicit properties (`background-color`, `border-color`, `color`, `transform`, `opacity`).

---

## 3. Design Tokens (Moss Study Palette & Typography)

Add these tokens to your root CSS (e.g., `src/index.css`) and map them into Tailwind v4 `@theme` so every screen consumes shared tokens instead of hardcoded `orange-*` / `amber-*` / `stone-*` classes.

```css
:root {
  /* Surfaces */
  --sr-desk: #C3CCC1;              /* Outer desk / app canvas */
  --sr-desk-ink: #242E25;          /* Quiet metadata & links resting on desk */
  --sr-cover: #283A2E;             /* Hardcover board / primary solid button */
  --sr-cover-hover: #1B2820;       /* Primary button hover / deep edge */
  --sr-paper-left: #F0F3EC;        /* Secondary paper (flyleaf, sidebar, inset) */
  --sr-paper-right: #F5F7F1;       /* Primary paper (main writing/reading sheet) */
  --sr-paper-soft: rgba(255, 255, 252, 0.78);

  /* Rules & Lines */
  --sr-line: rgba(98, 118, 102, 0.24);     /* Horizontal notebook rules & dividers */
  --sr-border: rgba(40, 58, 46, 0.22);     /* Subtle control borders */
  --sr-margin-line: rgba(154, 91, 26, 0.24); /* Vertical left notebook margin rule */

  /* Ink & Semantic Accents */
  --sr-ink: #1C261F;               /* Primary body text (contrast > 11:1 on paper) */
  --sr-muted: #4E5E53;             /* Secondary labels & captions (contrast > 5.8:1) */
  --sr-accent: #1E5A3E;            /* Pine-ink green: English expressions, active states, links */
  --sr-proof-red: #9E4229;         /* Terracotta-rust proof pen: literal strikethrough, Again, destructive */
  --sr-ochre: #8C5818;             /* Warm ochre: Hard rating, gentle warnings */
  --sr-highlight: rgba(178, 204, 152, 0.44); /* Subtle text highlighter stroke */

  /* Index Tabs */
  --sr-tab-0: #D4E1D2;
  --sr-tab-1: #E5E0CC;
  --sr-tab-2: #D5E0E0;
  --sr-tab-3: #E8D9D0;

  /* Typography */
  --sr-font-en-serif: 'Cormorant Garamond', Georgia, serif;
  --sr-font-zh-hand: 'LXGW WenKai TC', 'Noto Serif SC', serif;
  --sr-font-ui: 'IBM Plex Sans', 'Noto Sans SC', sans-serif;
  --sr-font-mono: 'IBM Plex Mono', monospace;

  /* Shape Hierarchy (no uniform rounded-2xl everywhere) */
  --sr-radius-control: 4px;        /* Buttons, inputs, stamp keys */
  --sr-radius-sheet: 6px;          /* Inner paper sheets & dialogs */
  --sr-radius-cover: 10px;         /* Outer notebook cover board */
}
```

### Font Loading (`index.html`)
Load from Google Fonts:
- `Cormorant Garamond` (500, 600, italic 500) — English calibrated expressions & bookplate wordmark.
- `LXGW WenKai TC` (400, 700) + fallback `Noto Serif SC` — Chinese author note, spoken Chinese drafts, and margin notes.
- `IBM Plex Sans` + `Noto Sans SC` (400, 500, 600) — UI controls, navigation, tables, forms.
- `IBM Plex Mono` (400, 500) — FSRS intervals, page codes, timestamps, counters (always pair with `font-variant-numeric: tabular-nums`).

---

## 4. Landing Page (`/`) Blueprint

Refer to `say-right-moss-reference.html` for exact visual execution.

1. **Desk Header (outside the book)**:
   - Left: quiet domain marker (`● say-right.kaili.dev`).
   - Right: dashed postage-stamp `中 / EN` language toggle (persisted in `say_right_landing_locale`) + understated underlined `已有账号，登录` (`/auth/login`, or `进入应用` `/app` if authenticated).
2. **Open Notebook Spread (single-viewport hero on desktop `1440×900`)**:
   - Outer `#283A2E` hardcover board (`padding: 8px`, `border-radius: 10px`) with a `#9E4229` bookmark ribbon at top-left.
   - Right-edge protruding vertical colored paper tabs (`开会 / 评审 / 闲聊 / 迟回`, collapsing into a horizontal tab strip above the book below `860px`).
   - Center binding gutter shadow separating Left Page (`0.88fr`) and Right Page (`1.12fr`).
3. **Left Page (Flyleaf)**:
   - Framed bookplate (`Say Right` / `PERSONAL PHRASEBOOK · FSRS`).
   - 3-paragraph personal letter (zero SaaS buzzwords; highlight only the final line with `--sr-highlight`).
   - Primary solid `#283A2E` button: `翻开我的本子` (`/auth/register`, or `/app` when signed in) + underlined link `直接登录` (`/auth/login`).
   - Bottom colophon hairline: `支持语音转写 · 手动改写 · 间隔复习` / `No. 01`.
4. **Right Page (Ruled Interactive Sample Page)**:
   - Lined notebook background (`repeating-linear-gradient` every `32px`) + vertical left margin line (`--sr-margin-line`).
   - Editable Chinese spoken draft (`textarea`) + `模拟口述一句` & `换个地道说法` buttons.
   - Crossed-out stiff literal translation (`line-through` in `--sr-proof-red`) + calibrated natural English in `--sr-font-en-serif` (`--sr-accent`).
   - Bottom 4-button FSRS stamp pad (`卡壳了 / 想了会儿 / 说顺了 / 脱口而出` -> stamps a tilted rubber seal onto the page).
5. **Desk Footer**: Single quiet colophon line below the notebook (`Made by Kai Li · 一个自己每天在用的英文表达小本子` / `免费开放 · 你的卡片只属于你`). No additional marketing sections below the fold.

---

## 5. Extending the System to All Authenticated Screens

Keep the **same Moss Study desk + cotton paper + hairline rule** grammar across the entire app, while prioritizing task speed and clarity (do NOT force a decorative 2-page book cover onto dense workspaces).

| Screen / Component | Layout & Visual Translation |
| :--- | :--- |
| **App Shell (`Zy` / Nav)** | Canvas background `--sr-desk`. Replace sticky `backdrop-blur` orange header with a crisp opaque `--sr-paper-left` bar (`border-bottom: 1px solid var(--sr-border)`). Replace orange `SR` rounded-square logo with a `28×28` framed stamp (`border: 1.5px solid var(--sr-accent)`). Active nav item uses bottom ink underline or subtle `--sr-tab-0` fill (no orange pills). Mobile bottom nav: opaque `--sr-paper-left` with top hairline. |
| **Auth (`/auth/login`, `/auth/register`)** | Single centered flyleaf sheet (`max-width: 440px`, `--sr-paper-right`) framed inside a thin `--sr-cover` top border (`border-top: 4px solid var(--sr-cover)`), using the same bookplate header, `4px` inputs with dashed/solid `--sr-border`, and `#283A2E` submit button. |
| **Home Dashboard (`/app`)** | Replace 4 identical white orange-bordered cards with a **2-column desk spread** (`grid-cols-12`): Left paper sheet (`col-span-7`) holds quiet greeting (remove `👋` emoji!), inline tabular stats (`已学习天数` / `已掌握卡片数` separated by hairlines, not nested sub-cards), and recent decks list; Right paper slip (`col-span-5`) highlights `今日待复习` count in `--sr-accent` serif/mono + primary `开始复习` (`--sr-cover`) and secondary `去记录新内容` buttons. |
| **Record (`/record`)** | Direct cousin of the landing page's right-hand ruled page: single centered lined paper sheet (`max-width: 680px`, `--sr-paper-right` with left margin rule). Top: Chinese input + `SpeechTextarea` voice button (`--sr-proof-red` dot when recording). Bottom: AI-generated English output editable in `--sr-font-en-serif` / `--sr-accent`, plus deck selector & save action. |
| **Review Overview (`/review`)** | Left slip: due count summary. Right sheet: Deck list styled as clean hairline rows (not nested rounded cards), highlighting the top recommended deck with a `--sr-tab-0` left accent bar (`3px solid var(--sr-accent)`). |
| **Review Session (`/review/session/:deckId`)** | Left narrow progress column (`--sr-paper-left`): progress counter (`tabular-nums`), hairline progress bar (`--sr-accent` fill on `--sr-line` track), and quiet rating tally. Right main ruled study sheet (`--sr-paper-right`): Front (Chinese) in `--sr-font-zh-hand`, English answer textarea + voice button, collapsible Back (Natural English) in `--sr-font-en-serif`, and bottom **4-button FSRS stamp pad** (replace bright `bg-red-500 / bg-orange-500 / bg-green-500 / bg-blue-500` buttons with restrained paper stamp buttons colored by semantic borders/accents: Again `--sr-proof-red`, Hard `--sr-ochre`, Good `--sr-accent`, Easy `--sr-cover`). |
| **Decks (`/decks`)** | Left column (`--sr-paper-left`): stacked deck tabs with active `--sr-tab-0` indicator. Right column (`--sr-paper-right`): clean hairline table (header `--sr-paper-left`, no `bg-orange-50`), compact `4px` action buttons. Modals: `--sr-paper-right` sheet with `1px solid var(--sr-cover)` border and subtle backdrop (`rgba(27, 40, 32, 0.45)`). |
| **Profile (`/me`)** | Single quiet colophon sheet (`max-width: 460px`, `--sr-paper-right`) with hairline-separated fields (`邮箱`, `昵称`) and an understated `--sr-proof-red` sign-out button. |

---

## 6. Anti-Default Blacklist (Enforce on Every PR)

- **Zero** `orange-*` or `amber-*` Tailwind classes left in the codebase.
- **Zero** `backdrop-blur` glassmorphism on headers or navbars.
- **Zero** emoji in UI headings/buttons (remove `👋` from `/app`).
- **Zero** nested cards-in-cards or uniform `rounded-2xl shadow-sm` containers.
- **Zero** SaaS filler copy or unrequested marketing sections.

---

## 7. Agent Execution Order & Verification Loop

Execute incrementally; do not rewrite the whole app in one blind pass:

1. **Step 1 — Tokens & Base**: Update `index.html` (title, favicon, Google Fonts) and `src/index.css` (CSS variables + Tailwind v4 `@theme` tokens).
2. **Step 2 — Shared Primitives**: Restyle `AppShell` (`Zy`), `SpeechTextarea` (`Pn`), shared Button/Input/Modal primitives.
3. **Step 3 — Landing Page (`/`)**: Implement the Moss Study Open Bilingual Phrasebook matching `say-right-moss-reference.html`, wired to real auth state (`yc()`) and `localStorage` locale.
4. **Step 4 — Core Loop Screens**: Restyle `/record` → `/review` & `/review/session/:deckId` → `/app` → `/decks` → `/auth/*` & `/me`.
5. **Step 5 — Visual Self-Critique**: After each screen, run the dev server, capture screenshots at `1440×900` and `390×844`, inspect the actual rendered pixels for contrast, alignment, overflow, and leftover orange/SaaS artifacts, fix any issues, and commit per screen so every step is cleanly revertible via `git`.
