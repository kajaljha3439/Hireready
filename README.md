# HireReady — AI Resume Builder + ATS Score Checker

Build an ATS-friendly resume, check it against a real job description, and improve weak bullet points with AI.

![ATS check](docs/ats-check.png)

| AI bullet rewriter | Templates + dark mode | Dashboard |
| --- | --- | --- |
| ![AI rewrite](docs/ai-rewrite.png) | ![Design tab in dark mode](docs/design-dark.png) | ![Dashboard with resume thumbnails](docs/dashboard.png) |

## Features

| # | Feature | Where |
| --- | --- | --- |
| 1 | **Guided editor with live A4 preview**: personal details, links, summary, experience, projects, education, skills, achievements, certifications | `src/components/editor/` |
| 2 | **Drag and drop** to reorder sections and items (mouse, touch and keyboard), plus show/hide any section | `Sortable.tsx`, `ContentPanel.tsx` |
| 3 | **4 ATS-safe templates** (Classic, Modern, Minimal, Compact) with accent colour and text size; live thumbnails show *your* resume | `templates/Templates.tsx`, `DesignPanel.tsx` |
| 4 | **PDF export**: one click; real selectable text on A4, which is what ATS software reads | `Preview.tsx`, `globals.css` |
| 5 | **ATS score (0–100)** against a pasted job description: keyword match, sections, bullet quality, length. Shows missing keywords (click to add) and ranked suggestions | `src/lib/ats/` |
| 6 | **AI rewriter** (✨ Improve) for weak bullets, plus an **AI deep review** (verdict, gaps, tailored summary, bullet fixes). The AI never invents numbers: it writes `[placeholders]` for you to fill in | `src/lib/ai/` |
| 7 | **Accounts**: sign up / log in, multiple resumes, duplicate per company, **version history** with restore | `src/lib/auth/`, `src/app/api/` |
| 8 | **Autosave**, **undo/redo** (Ctrl+Z / Ctrl+Shift+Z), Ctrl+S, Ctrl+P, **dark mode**, guest mode (no signup), mobile layout | `Editor.tsx`, `useHistory.ts` |

Also: a landing page with a live "fix my bullet" demo, notifications with Undo, styled confirmation dialogs, preview zoom with a page counter, a keyboard-shortcuts panel (`?`), first-visit tips, resume thumbnails on the dashboard, and a custom 404 page. Animations respect the "reduce motion" setting.

Live hints appear under every bullet while you type, for example "Start with a strong action verb" or "Add a number: how many, how much, how fast?".

## Tech stack

- **Next.js 16** (App Router, Server Components, Server Actions), **React 19**, **TypeScript**
- **Tailwind CSS v4**
- **Drizzle ORM** + **SQLite / libSQL** (a local file in development, [Turso](https://turso.tech) in production)
- **Claude API** (`@anthropic-ai/sdk`, model `claude-opus-5-6`) with structured outputs validated by **Zod**
- **jose** (JWT sessions in httpOnly cookies) + **bcryptjs** (password hashing)
- **dnd-kit** (drag and drop), **Vitest** (tests), **GitHub Actions** (CI)

## Run it locally

You need Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
# open .env.local and set SESSION_SECRET to a long random string:
#   openssl rand -base64 48
npm run dev
```

Open http://localhost:3000. The database file `data/app.db` is created automatically on first use.

### Turn on the Claude AI features (optional)

Without credentials the app still works fully: the ATS score is computed locally and ✨ Improve uses a built-in offline rewriter. To use Claude:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

Then restart `npm run dev`. If you signed in with `ant` rather than setting a key, also add `AI_MODE=claude` to `.env.local`. API usage is billed to your Claude Console organization. Claude Opus 5.6 requires 30-day data retention, so it isn't available to organizations on zero data retention.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Unit tests (ATS scoring, offline rewriter, undo history, schema, sessions) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm run build && npm start` | Production build |

## How it works

```
Browser ──────────────────────────────────────────────────────────────
  Editor (client)  ── resume JSON in state + undo history
    ├─ ATS score computed in the browser on every change (src/lib/ats)
    ├─ autosave (debounced 1 s) ──► PUT /api/resumes/:id   (or localStorage for guests)
    └─ ✨ Improve / AI review ────► POST /api/ai/rewrite | /api/ai/review
Server ───────────────────────────────────────────────────────────────
  proxy.ts            redirects logged-out users away from /dashboard and /editor
  Server Actions      signup / login / logout (Zod-validated, rate-limited)
  Data access layer   every query is scoped to the logged-in user (src/lib/auth/dal.ts)
  AI layer            Claude structured output → Zod; falls back to the offline rewriter
  Drizzle + libSQL    users, resumes (JSON), resume_versions
```

**How the ATS score works:** it extracts skills from the job description using a dictionary of about 75 common tech skills and their aliases ("JS" counts as "JavaScript"), plus words the JD repeats. A skill counts double when it appears in a "must have / required" sentence. Then it checks whether your *visible* resume text contains each one (hidden sections don't count, just like a real ATS). Final score = keywords 50 + sections 15 + bullet quality 20 + length/format 15.

### Design decisions

- **Drizzle + SQLite/Turso instead of Prisma + PostgreSQL.** The current Prisma CLI (v8) has moved to a hosted-platform workflow, and its client and CLI versions didn't match. Drizzle is lightweight and type-safe, needs no generate step, and runs on a local SQLite file with zero setup. In production the same code runs on Turso (hosted libSQL), which has a free tier and works on Vercel. The schema is in `src/lib/db/schema.ts`.
- **Browser print-to-PDF instead of react-pdf.** react-pdf would need a second copy of every template written in its own layout system, and the preview and PDF could drift apart. Printing the same HTML gives an exact match with what you see, real selectable text (critical for ATS parsing), and a much smaller bundle.
- **AI that cannot lie on your resume.** Both the prompt and the offline rewriter refuse to invent metrics. Suggestions use `[N]`, `[X]%` placeholders, and the UI reminds you to fill them in with real numbers.
- **AI cost protection.** The AI routes are rate-limited (per user, stricter for guests), inputs are size-limited by Zod, and if Claude refuses or fails, the app falls back to the local rewriter.

## Deploy (Vercel + Turso)

1. Create a free database at [turso.tech](https://turso.tech) and copy its URL (`libsql://...`) and auth token.
2. Import the GitHub repo into [Vercel](https://vercel.com/new).
3. In Vercel → Project → Settings → Environment Variables, add:
   - `SESSION_SECRET`: a long random string
   - `DATABASE_URL` and `DATABASE_AUTH_TOKEN`: from Turso
   - `ANTHROPIC_API_KEY` (optional): create one in the Claude Console. A deployed server needs a key; `ant auth login` is only for your own machine.
4. Deploy. Tables are created automatically on the first request.

## Limitations / future work

- The rate limiter is in-memory, so it resets on restart and is per-instance on serverless. Use Redis/Upstash for production scale.
- The ATS score is a well-reasoned approximation. Every company's ATS is different.
- No password reset or email verification yet.
- Possible next steps: cover-letter generator, sharing a public link to a resume, import from an existing PDF.
