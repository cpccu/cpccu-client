# Deployment Guide

This document describes how the CPCCU platform is deployed in production.

| App | Repository | Host | Production URL |
| --- | --- | --- | --- |
| Frontend | `cpccu/cpccu-client` | **Vercel** | https://cpccu.club/ |
| Backend | `cpccu/cpccu-server` | **Render** | e.g. `https://cpccu-server.onrender.com` |

---

## 1. Frontend — Vercel

The Next.js frontend is deployed on Vercel with automatic deployments from the git provider (push to `main`/`release` triggers production).

### 1.1 Project Configuration

| Setting | Value |
| --- | --- |
| Framework Preset | Next.js (auto-detected from `package.json`) |
| Build Command | `npm run build` (or `bun run build`) |
| Output Directory | `.next` (default; `output: "export"` is commented out in `next.config.mjs`) |
| Install Command | `npm install` or `npm ci` (`.npmrc` sets `allow-remote=root` for SheetJS `xlsx`) |
| Node Version | 20.9+ (Next.js 16 `engines` requirement; CI `security-audit.yml` runs Node 26) |

`next.config.mjs` sets `reactStrictMode: true` and allows image optimization for any remote hostname (Cloudinary, ui-avatars, etc.) via `images.remotePatterns`.

### 1.2 Environment Variables (Vercel)

Set these in the Vercel project dashboard (**Settings → Environment Variables**):

| Variable | Required | Value (production) | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | ✅ | `https://cpccu-server.onrender.com/api/v1` | Base URL of the backend API. Must be publicly reachable. |

> ⚠️ `NEXT_PUBLIC_*` variables are inlined at build time on Vercel — a redeploy is required after changing them. Do **not** prefix backend-only secrets with `NEXT_PUBLIC_`.

### 1.3 Security Headers

- `src/proxy.ts` (Next.js 16 proxy) applies CSP (production only), `X-Frame-Options: DENY`, HSTS, `Referrer-Policy`, `Permissions-Policy`, and COOP/COEP/CORP headers on every route except `_next/static` and `_next/image`.
- HSTS is applied automatically because the Vercel hostname is not `localhost`.
- CORS for the deployed site is configured on the **backend** (Render) to allow `https://cpccu.club`.

### 1.4 Redirects

- `public/_redirects` exists for static-hosting redirects; on Vercel, use the `vercel.json`/framework redirects instead.
- Legacy certificate route: `/verify/[certificateId]` redirects to `/certificate/[certificateId]` (handled in the app router, no config needed).

### 1.5 Legacy Files (can be ignored on Vercel)

- `.htaccess` — Apache rewrite rules from the even older static/`out` deployment; unused by Vercel and Render.
- `public/_redirects` — Netlify-style redirects; unused by Vercel.

> ℹ️ `render.yaml` and `_render.yaml` **used to** sit in this repo as leftovers from a previous Render frontend hosting. They have been **deleted** — the frontend is on Vercel and nothing reads them. Do not reintroduce them; if a Render frontend is ever needed again, write the blueprint fresh rather than trusting the old one, whose build command was `bun install; bun run build` and therefore did not match this project's npm-based `package-lock.json`.

---

## 2. Backend — Render

The backend (`cpccu-server`) is a separate repository deployed on Render as a web service.

### 2.1 Where the Backend's Render Configuration Lives

**There is no `render.yaml` or `Procfile` in `cpccu-server` — there never has been, at any commit.** The service is configured entirely in the **Render dashboard** (Settings → Environment, and the service's build/start settings). This section previously showed an illustrative `render.yaml` snippet titled "Reference Configuration (from `render.yaml`)", which was misleading: the file it claimed to quote did not exist, and its build/start values were placeholders.

What matters functionally:

| Concern | Where it is set |
| --- | --- |
| Build / start commands | Render dashboard, per service — Render's Node default is `npm install` + the service start command |
| Environment variables | Render dashboard (see §2.2) |
| Auto-deploy trigger | Render dashboard (branch / deploy hooks) |

> If a Render **Blueprint** is ever adopted for the backend, the blueprint becomes the source of truth and this section should be rewritten to quote it. Until then, do not look for an in-repo deploy descriptor.

### 2.2 Backend Environment Variables (server-side only)

Variables the frontend references indirectly or that the backend needs:

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | MongoDB connection string (used by the seed/migration scripts) |
| `GOOGLE_SHEETS_API_KEY` | Google Sheets API key used by the bootcamp leaderboard data source |
| `BOOTCAMP_SHEET_ID` | Google Sheets ID for the bootcamp leaderboard |
| `CONTRIBUTOR_GITHUB_TOKEN` | GitHub PAT used by `GET/PATCH /admin/contributors` to read/write `data/contributors.json` on the `release` branch. Same secret name as the `update-contributors.yml` workflow. |

> `GOOGLE_SHEETS_API_KEY` and `BOOTCAMP_SHEET_ID` are **backend-only**; the frontend leaderboard page shows a hint to add them when the leaderboard API errors.

### 2.3 CORS

The backend must allow:

- `Origin`: `https://cpccu.club` (and `http://localhost:3000` in development)
- `Credentials`: cookies/session headers as needed

---

## 3. Development / Local Setup

1. Clone the frontend repo and install dependencies (`npm install` or `bun install`).
2. Create `.env`:
   ```env
   NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
   ```
3. Run the backend locally on port 5000 (or point `NEXT_PUBLIC_API_BASE_URL` at a deployed instance).
4. Start the frontend: `npm run dev`.

---

## 4. Production URLs

| Purpose | URL |
| --- | --- |
| Production site | https://cpccu.club/ |
| Frontend metadata base | https://www.cpccu.club (set in `src/app/layout.jsx`) |
| Backend API (reference) | `https://cpccu-server.onrender.com/api/v1` |
