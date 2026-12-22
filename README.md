# DevTrack — Developer Issue Tracking & Project Management Platform

**Live Demo:** [dev-7m9d-gamma.vercel.app](https://dev-7m9d-gamma.vercel.app) · **API Health:** [devtrack-y71h.onrender.com/api/health](https://devtrack-y71h.onrender.com/api/health)  
**Demo Login:** `pratik@devtrack.io` / `devtrack123` *(or register a new account directly — note Render free tier may take ~30–50s to wake up on the first request after idle).*

DevTrack is a lightweight, full-stack **MERN** issue tracking and project management platform built for small software development teams. It centralizes projects, bug/task reporting, workflow tracking (`Todo` → `In Progress` → `In Review` → `Done`), developer workload visibility, and transparent priority recommendations.

---

## Problem Statement

Small development teams (such as college project groups or early-stage squads) often rely on chat messages, spreadsheets, and scattered notes to coordinate work. This makes it difficult to know who owns a task, which bugs are overdue, or what needs attention first.

**DevTrack** provides a single centralized workspace with project-scoped access control, structured issue lifecycles, live analytics, and a transparent **rule-based Smart Priority Engine**.

---

## Core Features

- **Authentication & Accounts:** Registration, login, logout, profile editing, `bcryptjs` password hashing (cost 10), JWT (`7d`) protected endpoints, and Zod request validation.
- **Project Management:** Create, view, update, and delete projects (owner-only delete with cascading cleanup of issues, comments, and activities), plus team member management and automatic project health indicators (`On Track`, `At Risk`, `Needs Attention`).
- **Issue Management & Workflow:**
  - Auto-incremented project-prefix issue keys (e.g., `DT-101`, `CG-101`).
  - Dense searchable/filterable **List View** and drag-and-drop 4-column **Kanban Board** (`Todo`, `In Progress`, `In Review`, `Done`).
  - Issue Details view with inline editing, **comments thread**, and automatic **activity log**.
- **Smart Priority Engine (Rule-Based Differentiator):**
  - Calculates an explainable urgency score (`0–100`) from transparent rules — never a black-box ML model.
  - Suggests `Low`, `Medium`, `High`, or `Critical` priority and highlights escalations while letting developers keep final manual control.
- **Dashboard & Analytics:** Live KPIs (Total/Active Projects, Open/Overdue Issues, Completion Rate), workflow status breakdown donut chart, priority escalation queue with one-click `Apply`, developer workload meters, and recent issues table.
- **Keyboard-Friendly UX:** Global **`Ctrl+K`** command palette for jumping across issues, projects, and pages.

### Smart Priority Engine Scoring Rules

| Code | Condition | Weight |
| --- | --- | --- |
| `SEV-BASE` | Severity baseline (`Low`, `Medium`, `High`, `Critical`) | `+15`, `+30`, `+45`, `+65` |
| `DUE-OVD` | Open issue past its due date | `+25` |
| `AGE-3D` | Open for at least 3 days | `+15` |
| `AGE-7D` | Open for 7+ days (stale bonus) | `+10` |
| `BUG-UNASG` | Unassigned open bug report | `+5` |

Score is capped at `100` (`0–29`: Low, `30–49`: Medium, `50–74`: High, `75–100`: Critical). Issues marked **`Done`** score `0` and are excluded from escalations.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Recharts, Lucide React |
| **Backend** | Node.js (ES Modules), Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, Zod v4, CORS, dotenv |
| **Database** | MongoDB Atlas |
| **Testing** | Vitest, Supertest |
| **AI Workflow** | Code0 VS Code Extension (`frigga.code0`) |

---

## Application Architecture

```mermaid
flowchart LR
    U["Browser (React + TS + Vite)"] -->|"/api + Bearer JWT"| E["Express 5 REST API"]
    E --> M["Middleware (CORS, Auth, Zod Validate, Error Handler)"]
    M --> C["Controllers (Auth, Projects, Issues, Comments, Dashboard)"]
    C --> S["Smart Priority Engine Service"]
    C --> D["Mongoose Models (MongoDB Atlas)"]
```

### Repository Structure

```text
Devtrack/
├── client/                     # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/         # AppShell (sidebar, topbar, alerts)
│   │   │   └── ui/             # Badges, Modal, CommandPalette, Toasts, Forms
│   │   ├── context/            # AppContext (API sync, JWT session, CRUD)
│   │   ├── data/               # Weekly throughput baseline series
│   │   ├── pages/              # Dashboard, Projects, Issues, Details, Engine, Profile, Auth
│   │   ├── services/           # Axios client & error extractor
│   │   ├── types/              # Shared TypeScript interfaces
│   │   └── utils/              # Client-side priority engine preview helpers
│   ├── .env.example
│   ├── vercel.json             # SPA route fallback rewrite
│   └── vite.config.ts          # Dev proxy (/api -> http://localhost:5000)
├── server/                     # Node.js + Express 5 + Mongoose backend
│   ├── src/
│   │   ├── config/             # db.js (MongoDB Atlas connection)
│   │   ├── controllers/        # Auth, Project, Issue, Comment, Dashboard
│   │   ├── middleware/         # requireAuth, validate (Zod), errorHandler
│   │   ├── models/             # User, Project, Issue, Comment, Activity
│   │   ├── routes/             # REST route definitions
│   │   ├── scripts/            # Idempotent demo seed script
│   │   ├── services/           # Rule-based priorityEngine.js
│   │   ├── utils/              # JWT helpers
│   │   ├── validators/         # Zod v4 request schemas
│   │   ├── app.js              # Express app setup
│   │   └── server.js           # DB connect + HTTP startup + graceful shutdown
│   ├── tests/                  # Vitest + Supertest suites (50 tests)
│   └── .env.example
├── CODE0_LOG.md                # Documented Code0 VS Code activities
└── .gitignore
```

---

## REST API Reference

| Module | Method & Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Public | Server & MongoDB readiness check |
| Auth | `POST /api/auth/register` | Public | Create account, hash password, return JWT |
| Auth | `POST /api/auth/login` | Public | Verify credentials, return JWT |
| Auth | `GET /api/auth/me` | Protected | Fetch logged-in user |
| Auth | `PUT /api/auth/me` | Protected | Update profile name/title/role |
| Auth | `GET /api/auth/users` | Protected | List team members for assignment |
| Projects | `POST /api/projects` | Protected | Create project |
| Projects | `GET /api/projects` | Protected | List user's projects (`?status=&search=`) |
| Projects | `GET /api/projects/:id` | Member | Project details |
| Projects | `PUT /api/projects/:id` | Member | Update project |
| Projects | `DELETE /api/projects/:id` | Owner | Delete project & cascade issues/comments |
| Projects | `POST /api/projects/:id/members` | Member | Add project member |
| Projects | `DELETE /api/projects/:id/members/:userId` | Member | Remove non-owner member |
| Issues | `POST /api/issues` | Member | Create issue with auto-key & priority score |
| Issues | `GET /api/issues` | Protected | List/filter issues (`projectId`, `status`, `priority`, `severity`, `assigneeId`, `overdue`, `flagged`, `search`) |
| Issues | `GET /api/issues/:id` | Member | Issue details + activity log |
| Issues | `PUT /api/issues/:id` | Member | Update issue & log activity |
| Issues | `DELETE /api/issues/:id` | Member | Delete issue & cascade comments/activities |
| Comments | `GET /api/issues/:id/comments` | Member | List issue comments |
| Comments | `POST /api/issues/:id/comments` | Member | Post comment |
| Comments | `DELETE /api/issues/:id/comments/:commentId` | Author / Owner | Delete comment |
| Dashboard | `GET /api/dashboard/stats` | Protected | KPIs, status breakdown, escalations, workload, health |
| Dashboard | `GET /api/dashboard/recent-issues` | Protected | Latest updated issues (`?limit=6`) |

---

## Local Setup & Installation

### Prerequisites
- Node.js 20+
- MongoDB Atlas cluster (or local MongoDB instance)

### 1. Clone & install dependencies

```bash
git clone <your-public-repo-url>
cd Devtrack

# Backend dependencies
cd server
npm install

# Frontend dependencies
cd ../client
npm install
```

### 2. Configure environment variables

Copy `server/.env.example` to `server/.env` and fill in your values:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/devtrack?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

> **Windows / Node.js v25 DNS Note:** If `mongodb+srv://` fails with `querySrv ECONNREFUSED`, switch `MONGO_URI` in `server/.env` to MongoDB Atlas's standard non-SRV connection string (`mongodb://...`) from *Atlas → Connect → Drivers*.

*(Optional)* For production builds or custom backend URLs, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

### 3. Seed demo workspace (optional)

```bash
cd server
npm run seed
```

Creates 4 team members, 3 projects, 7 issues, comments, and activities:
- **Demo login:** `pratik@devtrack.io` / `devtrack123`

### 4. Run the application

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend UI (http://localhost:5173)
cd client
npm run dev
```

---

## Testing & Verification

Run the automated backend test suite (**Vitest + Supertest**):

```bash
cd server
npm test
```

Latest verified run: **7 test files passed, 50/50 tests passed**.

| Test Suite | Coverage | Result |
| --- | --- | --- |
| `tests/health.test.js` | Service metadata, `/api/health`, `404`, malformed JSON `400` | 4/4 passed |
| `tests/priorityEngine.test.js` | Thresholds, severity baselines, overdue/aging/stale/bug rules, cap `100`, `Done` = `0`, project health | 7/7 passed |
| `tests/auth.test.js` | Register/login, bcrypt hash check, duplicate `409`, wrong password `401`, invalid JWT `401`, `/me`, `/users` | 11/11 passed |
| `tests/projects.test.js` | CRUD, validation `400`, scoped listing, non-member `403`, member add/remove, owner-only delete | 9/9 passed |
| `tests/issues.test.js` | Auto-key, `priorityEvaluation`, filters, non-member `403`, activity logs, cascade delete | 9/9 passed |
| `tests/comments.test.js` | Non-member `403`, post/list, non-author delete `403`, author delete `200`, cascade cleanup | 6/6 passed |
| `tests/dashboard.test.js` | KPI math, breakdown, escalations, workload, project health, outsider isolation, `limit` | 4/4 passed |

Frontend verification (`client/`):
- `npm run lint` (`oxlint`): **0 errors**, 1 warning (Fast Refresh export notice on `useApp`).
- `npm run build` (`tsc -b && vite build`): **Passed cleanly**.

---

## Bugs Identified & Fixed During Development

1. **Module system & directory typo (`server/`):** `server/package.json` was set to `"type": "commonjs"` and initial subfolders had trailing comma typos (`srcconfig,`, etc.). Fixed to ES modules (`"type": "module"`) and clean `src/` subdirectories.
2. **MongoDB Atlas SRV DNS refusal (Node.js v25 on Windows):** `mongodb+srv://` threw `querySrv ECONNREFUSED`. Diagnosed via `nslookup` and switched to the standard non-SRV `mongodb://` replica-set URI in `server/.env`.
3. **Duplicate `MONGO_URI=` prefix in `.env`:** Caught `MongoParseError` safely without exposing secrets and fixed the prefix.
4. **Auth UX & password verification:** Removed forced redirect blocking direct visits to `/login` and `/register`, moved toast notifications to the root router, and replaced placeholder local password checks with real backend `bcryptjs` + JWT verification.
5. **Express 5 compatibility:** Avoided deprecated wildcard route syntax (`app.all('*')`) and stored Zod-validated query params on `req.validated` to avoid Express 5's read-only `req.query` getter.

---

## Known Limitations

- The 6-week **Issue Throughput** bar chart on the Dashboard currently uses a static baseline series (`VELOCITY_SERIES` in `client/src/data/seedData.ts`); all KPI cards, workflow breakdown, escalations queue, developer workload, and recent issues are live from MongoDB.
- Issue key generation queries existing keys per project (`maxNum + 1`). Under heavy concurrent writes, a dedicated atomic counter collection would further prevent rare race conditions.
- No password reset emails, file attachments, or real-time WebSocket updates are included yet (intentionally deferred to keep the core platform stable and well-tested).
- Tests currently run against the configured MongoDB Atlas database (cleaning up their own test documents in `afterAll`).

---

## AI Development Experience — Code0 (`frigga.code0`)

I used the **Code0 (CodeZero) VS Code extension** (`frigga.code0`) as part of my engineering workflow and independently verified generated logic and fixes through automated tests, API checks, and local runtime debugging. Full session notes are tracked in [`CODE0_LOG.md`](./CODE0_LOG.md).

### Documented Activities

1. **Extension Setup & Provider Troubleshooting (`Cursor ACP`)**
   - *Issue encountered:* CodeZero displayed `Cursor ACP connection closed. It last said: Node.js v24.18.1` when configured with the Cursor provider.
   - *Independent verification:* Checked local `PATH` (`Get-Command cursor-agent, cursor, claude, codex, copilot`) and confirmed only `cursor.cmd` (the editor launcher) was installed, not the standalone `cursor-agent` CLI.
   - *Outcome:* Diagnosed root cause and switched to a working provider setup (e.g., OpenRouter / standalone CLI) so CodeZero could run against the `Devtrack` workspace graph.

2. **Module 4 — Smart Priority Engine (`server/src/services/priorityEngine.js` & tests)**
   - *Scope tested in Code0:* Reviewed and tested the rule-based priority scoring engine (`evaluateIssuePriority`, `scoreToPriority`, `computeProjectHealth`) and its Vitest suite (`server/tests/priorityEngine.test.js`).
   - *Independent verification:* Executed `npm test` inside `server/` — all **7/7** unit tests passed covering severity baselines, overdue (`+25`), aging `≥ 3d` (`+15`), stale `≥ 7d` (`+10`), unassigned bug (`+5`), score cap (`100`), `Done` exclusion (`0`), and project health bands.
   - *Notes to finalize before submission:* Add the exact prompt asked and any specific edits/refinements from your Code0 session inside [`CODE0_LOG.md`](./CODE0_LOG.md).



## Screenshots & Demo

- **Live Frontend (Vercel):** https://dev-7m9d-gamma.vercel.app
- **Live Backend API (Render):** https://devtrack-y71h.onrender.com/api/health
- **Demo Credentials:** `pratik@devtrack.io` / `devtrack123` *(you can also register a new account)*
- **Note:** The Render backend runs on the free tier, so the very first request after ~15 minutes of inactivity may take 30–50 seconds to wake up.

---

## Deployment Guide

### Backend (Render)
1. Create a new **Web Service** pointing to `server/` (Root Directory: `server`).
2. Build Command: `npm install` · Start Command: `npm start`.
3. Environment Variables: `PORT`, `MONGO_URI` (use Atlas URI), `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), `NODE_ENV=production`.
4. Verify `GET https://<render-url>/api/health` returns `200 OK` with `"database": "connected"`.

### Frontend (Vercel)
1. Import the repository with Root Directory set to `client`.
2. Build Command: `npm run build` · Output Directory: `dist`.
3. Environment Variable: `VITE_API_URL=https://<render-url>/api`.
4. [`client/vercel.json`](./client/vercel.json) is already configured to rewrite SPA routes to `index.html`.
