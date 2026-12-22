# Architecture Decision Records — CPCCU

This document records the most important architectural decisions made in the CPCCU project. Each ADR explains **why** the project is built this way, not just **how** it works.

> **Rule of thumb:** every decision below was verified against the current frontend codebase. Nothing here is hypothetical — decisions marked **Accepted** are implemented in production. Decisions marked **Planned** are not yet implemented.

Related documentation: [README](../README.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) · [DEPLOYMENT.md](./DEPLOYMENT.md) · [CLAUDE.md](./CLAUDE.md)

---

## ADR-001 — Frontend Deployment (Vercel) + Backend Deployment (Render)

### Status

Accepted

### Context

The CPCCU platform is split into two applications: the Next.js frontend (`cpccu-client`) and an Express/MongoDB backend (`cpccu-server`). Both need to be hosted, and each has different operational needs (the frontend is mostly static/CSR; the backend needs a long-running Node process and a database).

### Decision

- **Frontend** is deployed on **Vercel** (production: https://cpccu.club/).
- **Backend** is deployed on **Render** as a web service (`cpccu-server`).
- The frontend communicates with the backend through the **`NEXT_PUBLIC_API_BASE_URL`** environment variable (default `http://localhost:5000/api/v1`), used by `src/services/baseApi.js` (`fetchBaseQuery`), the public certificate API, and the certificate metadata fetcher.

```mermaid
flowchart LR
    U[Browser] --> V[Vercel - Next.js frontend]
    V -->|NEXT_PUBLIC_API_BASE_URL /api/v1/*| R[Render - Express backend]
    R --> M[(MongoDB)]
```

### Why

- **Independent scaling & release cycles** — frontend and backend can deploy, roll back, and scale separately.
- **Static/CDN delivery** — Vercel serves the client-rendered app globally with automatic caching and HTTPS; no need for a self-managed Node server.
- **Backend needs a persistent runtime** — Render hosts the long-running API process and its database connection.
- **Operational separation** — API keys, DB credentials, and rate-limit-sensitive concerns stay server-side.

### Consequences

**Pros**

- Zero-downtime frontend releases; fast global delivery.
- Backend can be scaled/monitored independently.
- No shared infrastructure lock-in.

**Cons**

- CORS must be configured on the backend to accept the deployed origin.
- `NEXT_PUBLIC_*` variables are inlined at build time — changing them requires a redeploy.
- Every API call crosses the network to Render (no Vercel-side API proxying).

**Future considerations**

- Vercel Edge/Server Functions could proxy API calls if CORS or token handling ever becomes a problem.
- The legacy `render.yaml` / `_render.yaml` have been **deleted** (they were abandoned config, not the live deploy path). If the frontend ever returns to Render hosting, write a new blueprint from scratch — do not assume the old one exists or that it was correct; it built with `bun install`, which did not match this project's npm-based lockfile.

---

## ADR-002 — Certificates Are Not Stored in the User Profile

### Status

Accepted

### Context

Members earn certificates (contests, workshops, hackathons). Earlier designs risked duplicating certificate data inside each user's profile document, which would drift out of sync whenever certificates were issued, edited, or revoked.

### Decision

Certificates are **not stored inside the User model/profile document**. The certificate system (backend `Certificate` collection) is the **single source of truth**. The profile fetches them dynamically:

```mermaid
flowchart LR
    A[User Profile] -->|own profile| B[Certificate API - GET /certificates/me]
    A -->|another member| E[Certificate API - GET /certificates/verify?recipientId=]
    B --> C[Certificate Database]
    E --> C
    C --> D[CertificatesSection renders badges]
```

Implementation: `src/components/Layout/Profile.jsx` calls `useGetMyCertificatesQuery()` for the **own** profile and `useLazyVerifyCertificateQuery({ recipientId: user.uniID })` for **another member's** profile, and maps the response with `getCertificatesFromResponse` (`src/lib/certificates/parser.js`).

### Why

- **Single source of truth** — one canonical certificate record, never duplicated.
- **No duplicate data** — nothing to reconcile between profiles and certificates.
- **Automatic synchronization** — any issue/edit/delete in the admin certificate module is reflected instantly on profiles.
- **Lower maintenance** — no sync jobs or dual-writes.
- **Certificates appear automatically** after issuance — no per-user profile update required.
- **The download button follows the server's own answer** — only `GET /certificates/me` carries the `canDownload` flag, so the own profile can offer a download and another member's profile (a public, read-only view) cannot.

### Consequences

**Pros**

- Profile data stays small and certificate-accurate.
- Admin certificate CRUD is the one place that manages certificate truth.
- Easy to extend (stats, verification logs, bulk issue) without touching user records.

**Cons**

- Profile rendering depends on a second API request (mitigated with skeleton loading).
- Lookup requires a stable student ID shared by both systems.

**Future considerations**

- The download check is implemented and **server-driven**: `canDownloadCertificate` reads the `canDownload` flag the server stamps on `GET /certificates/me`. Share/edit/delete remain stubs.

---

## ADR-003 — Student ID (`uniID`) as the Primary Certificate Lookup

### Status

Accepted

### Context

Certificates are issued to students by their university student ID, while users in the database are identified by a MongoDB `_id`. The profile page needed a key to fetch a member's certificates.

### Decision

The profile uses the member's **student ID (`uniID`)** — not the MongoDB `_id` — as `recipientId` when querying certificates (`GET /certificates/verify?recipientId=<uniID>`). ⚠️ This lookup is the **public, read-only** view of another member's certificates; the member's own list comes from `GET /certificates/me`, which the server scopes to the caller. The student-id lookup is never used to decide who may download anything.

### Why

- **Stability** — `uniID` is a stable, human-meaningful identifier independent of the database row.
- **Cross-system compatibility** — certificates and profiles are managed by separate systems; the student ID is the common key between them.
- **Independence from database implementation** — a `_id` is an implementation detail of MongoDB; `uniID` survives migrations, re-imports, and future backends.
- **Easier integration with external systems** — universities, organizers, and recruiters already reference students by ID.
- **Validation is centralized** — `src/lib/id-validation.js` guards the format (digits only, 6–20 chars, no scientific notation) at signup and profile edit.

### Consequences

**Pros**

- Lookups are deterministic and portable.
- No coupling between the profile document and certificate records.

**Cons**

- The `uniID` must be identical in both the user record and the certificate record — typos silently produce an empty certificate section.
- Changing a student ID (rare) requires updating both systems.
- ⚠️ The student id is **self-asserted and mutable**, so it can never stand in for an ownership check. It identifies a certificate record; it does not prove who holds it.

**Future considerations**

- Consider a fallback lookup by email for edge cases where the ID format differs between systems.

---

## ADR-004 — Contributor Data via GitHub Action + `contributors.json` (Not Direct GitHub API)

### Status

Accepted

### Context

The site displays contributors with commit counts and ranks. Calling the GitHub API directly from the frontend would expose rate limits, require a token, and slow down page loads.

### Decision

Contributor data is produced **off the critical path** by an automated pipeline and consumed as a static asset:

```mermaid
flowchart LR
    A[GitHub Action - daily 19:05 UTC on release] --> B[scripts/update_contributors.py]
    B --> C[Fetch commits cpccu/cpccu-client + cpccu/cpccu-server]
    C --> D[Exclude bots, merge by login]
    D --> E[data/contributors.json]
    E --> F[Profile ContributionsSection]
    E --> G[Contributors page + homepage carousel]
```

- `.github/workflows/update-contributors.yml` runs daily on the `release` branch.
- `scripts/update_contributors.py` merges commit counts from both repositories and preserves manually curated fields (name, role, department, batch, LinkedIn).
- The frontend reads `data/contributors.json` via `src/lib/public-content.js` helpers (`extractGithubUsername`, `findContributorByGithub`, `parseContributionInfo`).

### Why

- **No API rate limits** — GitHub's REST API is never called from the browser or at render time.
- **Faster page loads** — contributor data is a small static JSON file, cached like any other asset.
- **No GitHub token exposure** — the token used by the workflow lives only in GitHub Actions secrets.
- **Static asset caching** — the JSON is served from the CDN; no dynamic fetch cost.
- **Simpler frontend** — no fetch logic, error states, or API keys in the client.

### Consequences

**Pros**

- Zero client-side cost; fully offline-able data.
- Bots and automated users are filtered once, in the pipeline.

**Cons**

- Data freshness lags by up to a day (daily schedule).
- The workflow must run against the correct branch (`release`) to stay current.

**Future considerations**

- Add a build-time metadata endpoint or trigger the workflow on push if fresher data is ever needed.

---

## ADR-005 — Dynamic Role Management (Official Roles Stored Separately)

### Status

Accepted

### Context

The club needs two very different kinds of roles: **system permissions** that control who can access what, and **official position titles** (President, Vice President, General Secretary…) that are displayed on profiles. Hardcoding the official titles in the UI would require a code deploy every time the committee changes.

### Decision

- **Panel / system roles** (`admin`, `moderator`, `mentor`, `member`) are backend permissions, enforced by the backend and the client-side admin guard (`src/components/admin-layout.jsx`, imported by every `/admin/*` page).
- **Official CPCCU roles** are stored as records in the `Role` collection and managed dynamically by admins through `/admin/roles` endpoints (`GET/POST /admin/roles`, `PATCH /admin/roles/:id`, `PATCH /admin/roles/:id/toggle`), with the management UI inside the Members module.
- Display logic is centralized in `src/lib/roles.js` (`normalizeRole`, `isOfficialRole`, `getDisplayRole`, `roleIcon`, `roleBadgeColor`, `sortRoles`), and `getDisplayRole` maps system roles back to "Member" so permissions are never displayed as titles.

### Why

- **Committees change every term** — admins can add/rename/toggle roles without a deploy.
- **Separation of concerns** — permissions (what you can do) are decoupled from titles (what you're called).
- **Consistent display** — one utility module drives badge color, icon, and display name everywhere.
- **Self-service** — the panel UI (role dropdown + creation) lives where admins already manage members.

### Consequences

**Pros**

- Role changes are data-driven and instantly reflected on profiles.
- System security model stays small and auditable.

**Cons**

- Two role systems can confuse newcomers (mitigated by documentation).
- Role records must be seeded/kept in sync with the club structure.
- Official role display depends on the `active` flag.

**Future considerations**

- Consider deriving profile badges from role IDs instead of names to avoid rename drift.

---

## ADR-006 — Profile Page Divided into Independent Sections

### Status

Accepted

### Context

A profile must show many different kinds of data (identity, bio, skills, certificates, projects, contributions, contact). A single monolithic component became hard to maintain as each section gained its own loading, empty, and edit states.

### Decision

The profile page (`src/components/Layout/Profile.jsx`) is composed of independent section components in `src/components/PROFILE/`:

| Section | Component |
| --- | --- |
| Hero | `ProfileHero.jsx` |
| About | `AboutSection.jsx` |
| Member Info | `MemberInfoSection.jsx` |
| Quick Stats | `QuickStats.jsx` |
| Skills | `SkillsSection.jsx` |
| Certificates | `CertificatesSection.jsx` |
| Projects | `ProjectsSection.jsx` |
| Contact | `ContactSection.jsx` |
| Contributions | `ContributionsSection.jsx` |

Shared building blocks: `SectionCard.jsx`, `EmptyState.jsx`, `AnimatedCounter.jsx`, `BrandIcons.jsx`.

### Why

- **Easier maintenance** — each section can be changed without touching the others.
- **Better code organization** — one component per concern, clear file names.
- **Independent loading** — sections render their own skeletons/empty states (e.g., certificates load lazily while the hero is already visible).
- **Component reusability** — sections are plain presentational components; the same patterns serve admin and public views.

### Consequences

**Pros**

- Small, focused files; parallel development.
- Owner-vs-public permissions apply per section (edit mode, job pipeline, project CRUD).

**Cons**

- Sections receive many props from the parent and must agree on the member data shape.
- Legacy unused profile components remain in the folder (documented in [ARCHITECTURE.md](./ARCHITECTURE.md) §18).

**Future considerations**

- Extract each section's data fetching into hooks if the parent `Profile.jsx` grows further.

---

## ADR-007 — Job Pipeline Approval Workflow

### Status

Accepted

### Context

The public job pipeline showcases members to recruiters. If members could publish directly, the page could contain outdated, incomplete, or low-quality profiles with no moderation.

### Decision

Publishing is gated by an admin approval workflow:

```mermaid
flowchart TD
    H[Hidden] --> R[Request - 'Show in Job Pipeline']
    R --> P[Pending]
    P -->|Admin approves| A[Approved - visible on /job-pipeline]
    P -->|Admin rejects| J[Rejected - request button returns]
    A --> X[Remove from Job Pipeline]
    X --> H
    J --> R
```

- Member side: `ProfileHero.jsx` + `src/components/Layout/Profile.jsx` (request modal, status badges) using `POST/DELETE /users/job-pipeline-request`.
- Admin side: `/admin/jobs` (`jobs-content.jsx`) supports **approve**, **reject**, **revert to pending**, and **remove** on `DeveloperProfile` records.
- Public side: `/job-pipeline` renders only approved profiles from `GET /content/profiles` (fallback to `data/job-pipeline/Info.json`).

### Why

- **Quality control** — only complete, curated profiles reach recruiters.
- **Club brand protection** — public showcase reflects the club's standards.
- **Prevents spam/abuse** — approval stops irrelevant or duplicate submissions.
- **Clear lifecycle** — every profile has an explicit, auditable state (`hidden`, `pending`, `approved`, `rejected`).

### Consequences

**Pros**

- Safe public surface with a full audit trail.
- Members get feedback (rejection reason stored) and can re-request.

**Cons**

- Adds friction for members and review workload for admins.
- Approved profiles only appear after review (delay between request and visibility).

**Future considerations**

- Add approval notifications (see ADR-012) so members know when their profile is live.

---

## ADR-008 — RTK Query for Server State

### Status

Accepted

### Context

The app performs many API calls (auth, users, content, admin, certificates) that need consistent loading/error states and cache invalidation. Hand-writing `fetch` + Redux action/selector boilerplate per feature would be repetitive and error-prone.

### Decision

All API access uses **RTK Query** (`@reduxjs/toolkit/query`):

- A single `baseApi` (`src/services/baseApi.js`) with centralized tag types, auth header injection, and `credentials: 'include'`.
- Feature modules register endpoints via `baseApi.injectEndpoints()` (`authApi`, `userApi`, `memberApi`, `certificateApi`, `contentApi`, `contactApi`, `adminApi`).
- A separate `publicApi` instance handles unauthenticated certificate verification.
- Cache invalidation is driven by tag types (`Auth`, `Users`, `Posts`, `Projects`, `PublicContent`, `AdminOverview`, `AdminMembers`, `AdminContent`, `AdminStatistics`, `AdminCertificates`, `AdminSystemSettings`, `AdminRoles`).

### Why

- **Automatic caching** — identical queries are deduplicated and cached automatically.
- **Cache invalidation** — mutations invalidate tags so dependent queries refetch (e.g., admin content updates refresh the public page).
- **Loading & error states** — every hook exposes `isLoading`, `isError`, `data`, `refetch` without extra code.
- **Reduced boilerplate** — no manual request state management per feature.

### Consequences

**Pros**

- Consistent data flow across public and admin areas.
- Less code, fewer hand-rolled state bugs.

**Cons**

- Learning curve for RTK Query concepts (tags, injectEndpoints, lazy queries).
- Cache freshness depends on correct tag wiring; the `serializableCheck` is disabled for the store.
- A few direct `fetch` calls remain intentionally (visitor counter, bootcamp leaderboard, server-side certificate metadata).

**Future considerations**

- Register stray slices (`userSlice`, `memberSlice`, `postSlice`) or remove them (see [ARCHITECTURE.md](./ARCHITECTURE.md) §18).

---

## ADR-009 — Shared Utility Modules

### Status

Accepted

### Context

The same logic — role display, certificate parsing/sorting, public content mapping, ID validation, password rules — is needed in many components across public and admin areas.

### Decision

Reusable logic lives in centralized modules under `src/lib/`:

- `src/lib/roles.js` — official role normalization, detection, icons, badge colors.
- `src/lib/certificates/` — parsing (`parser.js`), sorting (`sorting.js`), badges (`badges.js`), permission stubs (`permissions.js`), re-exports (`index.js`).
- `src/lib/public-content.js` — API→view mappers (`toPublicContributor`, `toPublicEvent`, `toPublicDeveloperProfile`, …) and GitHub helpers.
- Also: `id-validation.js`, `password-validation.js`, `format-date.js`, `alerts.js`, `cropImage.js`.

### Why

- **Centralized logic** — one implementation, one place to fix bugs.
- **Avoid duplicated code** — no copy-pasted parsing/formatting across components.
- **Easier maintenance** — behavior changes in one file and propagates everywhere.
- **Consistent behavior** — public, profile, and admin views render data the same way.

### Consequences

**Pros**

- Smaller components; predictable output shapes.
- Utilities are unit-testable in isolation.

**Cons**

- Utility modules must stay in sync with API response shapes.
- Modules can become grab-bags if new helpers aren't grouped well.

**Future considerations**

- Add unit tests for parsers and validators as the test suite grows.

---

## ADR-010 — Security Headers via `proxy.ts`

### Status

Accepted

### Context

The deployed site needed defense-in-depth HTTP security headers without relying on infrastructure-level configuration.

### Decision

`src/proxy.ts` (Next.js 16 proxy/middleware) applies security headers to every route except `_next/static` and `_next/image`:

- **Content-Security-Policy** (production only) — restricts script/style/img/connect/font sources, `frame-ancestors 'none'`, `form-action 'self'`.
- **X-Content-Type-Options** — `nosniff`
- **Referrer-Policy** — `strict-origin-when-cross-origin`
- **Permissions-Policy** — disables camera, microphone, geolocation, usb, payment, and more.
- **X-Frame-Options** — `DENY`
- **Cross-Origin-Embedder/Opener/Resource-Policy** — hardening against embedding/cross-origin leaks.
- **Strict-Transport-Security (HSTS)** — applied when the host is not localhost.

External scan results (as reported): **SecurityHeaders → Grade A**, **MDN Observatory → B+** (current status — re-validate after any header changes).

### Why

- Headers travel with the app — no host-specific configuration needed.
- CSP + HSTS + frame/embedding restrictions raise the cost of XSS, clickjacking, and downgrade attacks.
- Production-only CSP avoids breaking local development.

### Consequences

**Pros**

- Strong baseline security posture on every response.
- Easy to inspect and change in one file.

**Cons**

- CSP `connect-src` must be updated when new external origins (fonts, CDNs, APIs) are added, or requests will be blocked.
- Headers protect the transport/browser layer only — application-level authorization is still required.

**Future considerations**

- Move the CSP to a strict, hash-based policy if inline styles/scripts are ever reduced.

---

## ADR-011 — Authentication Architecture

### Status

Superseded (migrated from `localStorage` JWT + Bearer headers to `httpOnly` cookie sessions)

### Context

Users need to log in, maintain sessions across page loads, and access role-restricted admin areas.

### Decision

Originally verified as a `localStorage`-backed JWT flow (`token` and `user` persisted in `localStorage` and attached as `Authorization: Bearer <token>`). **Current codebase (`src/features/auth/authSlice.js`, `src/services/baseApi.js`, `src/app/redux/ProviderWrapper.js`):**

- **Cookie-backed sessions (`httpOnly`)** — `POST /auth/login` establishes `httpOnly` session cookies managed by the backend; `authSlice` stores `{ user, loading, error, hydrated }` only (no `token`, no `localStorage` persistence).
- **Credentials mode** — `baseApi` uses `credentials: 'include'` on every request without attaching an `Authorization: Bearer` header.
- **Session hydration** — on app mount, `AuthHydrator` (`ProviderWrapper.js`) explicitly clears any legacy `localStorage` `token`/`user` items and calls `GET /users/user` unconditionally, dispatching `setCredentials` / `clearCredentials` / `setHydrated`.
- **Protected routes** — `/admin` is guarded client-side for roles `admin`, `moderator`, `mentor`; unauthenticated users are redirected to `/login`.
- **Registration & OTP** — numeric-only `uniID` and `batch` inputs (`Signup.jsx`), email OTP flow (`POST /auth/send-otp` → `POST /auth/verify-registration`) rendered via `OtpVerifyPopup` (`otp-twofold`), followed by **automatic login** (`useLoginMutation` → `LoginSuccessPopup`) into `/profile/[id]`.
- **Password reset** — `GET /auth/reset-link/:email` + `PATCH /auth/reset-password`.
- **Google authentication** — **not implemented** on the frontend. There is no Google OAuth / Firebase code, and **no client-side refresh-token call** exists (`GET /auth/refresh-token` is never called by this app).

### Why

- Moving tokens into `httpOnly` cookies eliminates XSS token theft via Web Storage while preserving stateless RTK Query ergonomics through `credentials: 'include'`.
- Hydration on startup keeps auth-aware UI consistent across refreshes without trusting client storage.
- Automatic login right after OTP verification removes redundant credential entry while maintaining server-enforced `isValid` gating.

### Consequences

**Pros**

- Tokens are inaccessible to JavaScript (`httpOnly`), reducing XSS blast radius compared to `localStorage`.
- Admin access gating is centralized in `admin-layout.jsx` while API authorization stays enforced on the backend.

**Cons**

- Cross-origin deployment (Vercel frontend → Render API) requires `SameSite=None; Secure` cookies and strict `Origin` / `Sec-Fetch-Site` enforcement on the backend (`csrfGuard`).
- Google OAuth is **not present** — do not document or assume it exists.

---

## ADR-013 — GitHub-Synced Contributors as Single Source of Truth

### Status

Accepted

### Context

Contributors needed to be shown on the public site and editable by admins. Earlier designs treated contributors as a generic MongoDB content resource, which risked drifting from the commit data generated by the GitHub Action.

### Decision

`data/contributors.json` in `cpccu-client` (`release` branch) is the **single source of truth** for contributor data:

- A daily GitHub Action regenerates it from commits in `cpccu/cpccu-client` **and** `cpccu/cpccu-server`, excluding bots and preserving manually-managed fields (`batch`, `linkedin`).
- The admin page (`/admin/contributors`, `src/components/contributors-content.jsx`) does **not** use generic content CRUD. It reads the file live through the backend's GitHub Contents API (`GET /admin/contributors`) and writes back **only `batch` and `linkedin`** (`PATCH /admin/contributors/:githubUsername`), so admin edits are never overwritten by the next workflow run.
- Role is fixed as `Contributor` — admins cannot change it.

### Why

- One canonical file; no second database copy to reconcile.
- Admin edits and the automation write to the same document.
- Read-only GitHub fields can never be corrupted by manual edits.

### Consequences

**Pros:** no drift between the pipeline and admin edits; the public page and profile contributions widget read the same data.

**Cons:** the backend needs `CONTRIBUTOR_GITHUB_TOKEN` (write access to `cpccu-client` contents) for the feature to work; edits appear on the public site only after a redeploy.

---

## ADR-014 — Site Statistics Are Derived, Not Manually Entered

### Status

Accepted

### Context

The site displays statistics (members, gallery photos, events, visitors, certificates, verification counts, contests, winners). A manually-edited counters collection could show numbers that contradict the real data.

### Decision

All statistics are **computed live** by the backend's `statistics.service.js` (`getSiteStatistics`) using `countDocuments()`/`findOne()` against the real collections (`User`, `GalleryItem`, `Event`, `Certificate`, `CertificateVerificationLog`, `Visitor`, `Project`, `Post`). The admin (`GET /admin/statistics`) and public (`GET /content/statistics`) endpoints return the **same** derived values, and the admin page is read-only — there is no `PATCH /admin/statistics` route and no `SiteStatistics` model anymore.

Additionally, verification log stats (`certificateVerifications` and `failedCertificateVerifications`) accurately measure true verification portal and certificate-view queries: automated lookups from member profile pages (`Profile.jsx`) include `source=profile`, which the backend filters out to avoid artificially inflating verification counters or logging false failures for members without certificates.

### Why

- Numbers always reflect the actual database.
- No editing UI to maintain, no stale counters.
- One implementation serves both public and admin consumers.

### Consequences

**Pros:** consistent, honest, zero-maintenance statistics.

**Cons:** counts are as good as the underlying data (e.g. empty collections show zeros locally); "Contests Held" depends on events carrying `type: "contest"`.

---

## ADR-015 — Backend-Enforced Email Verification

### Status

Accepted

### Context

The account lifecycle allows registration without verification. Previously the frontend could gate verification, which is not a security boundary — a crafted client could skip it.

### Decision

The **backend is the security authority** for email verification:

- `POST /auth/login` validates credentials first, then rejects unverified accounts with **`403` + error code `EMAIL_NOT_VERIFIED`** — no JWT, no cookies, no refresh-token persistence.
- `verifyToken` rejects any `isValid: false` user even with a valid access token.
- Both refresh paths (standalone endpoint and inline renewal) validate the refresh token against the user's persisted `refreshTokens[]` **and** require `isValid: true` — an unverified account cannot renew a session.
- The Google sign-in path applies the same `isValid` check as defense-in-depth.
- The frontend (`Login.jsx`) detects `EMAIL_NOT_VERIFIED`, opens `OtpVerifyPopup` without storing any unverified credentials, and automatically logs the user in once `POST /auth/verify-registration` succeeds (matching `Signup.jsx`'s post-OTP auto-login flow).

### Why

- Verification is a server-side property of the account, not a UI state.
- Closes the bypass where a client could obtain a session without verifying.

### Consequences

**Pros:** enforcement is uniform across login, token validation, refresh, and Google paths; covered by the backend auth regression tests.

**Cons:** the frontend must handle the `403 EMAIL_NOT_VERIFIED` contract (it does); `/auth/verify-registration` itself remains unthrottled (documented in the backend [SECURITY.md](https://github.com/cpccu/cpccu-server/blob/dev/docs/SECURITY.md)).

---

## ADR-016 — Hackathon Reuses the `Event` Model, With Dedicated Public Routes and a Per-Record Toggle

### Status

Accepted

### Context

The hackathon needs its own public page: a countdown, a registration CTA, a rule book, and a problem set that must not be readable before the event starts. The obvious first move is a new `Hackathon` collection with its own admin CRUD, its own public route, and its own visibility flag.

That was rejected, but the naive alternative — treating the hackathon as an ordinary event and serving it from the generic events list — fails in a specific, demonstrable way.

### Decision

A hackathon is an **ordinary `Event` document with `type: 'hackathon'`**, carrying four extra fields (`hackathonEnabled`, `hackathonRuleBookUrl`, `hackathonProblemSetUrl`, `hackathonCtaLabel`). It is published over **two dedicated public routes** and edited through the **existing** generic admin content route.

| Decision | Detail |
| --- | --- |
| Reuse `Event`, not a new collection | The toggle, the URLs, the CTA label and the schedule are per-event data that belong to the same document and are edited together. A `SystemSettings` entry would need its own admin route and could drift out of sync with the event it refers to. |
| The **toggle lives on the record**, not in settings | It is a per-event publication switch. `default: false` means adding the field publishes nothing — and since this repo has **no migration system**, the default is what makes "no migration needed" true. |
| The toggle is **date-independent** | The product owner requires the hackathon to stay visible after it ends until an admin turns it off. So `hackathonEnabled` is never inferred from the clock; the dates drive only the lifecycle `phase` and the problem-set gate. |
| Two dedicated public routes | `GET /content/hackathon` (anonymous) and `GET /content/hackathon/problem-set` (gated). Not `:resource` values — a dedicated route can carry a different auth level and a deliberately different payload shape. |
| **Exclude hackathons from the generic events list** | `publicEventFilter()` drops `type: 'hackathon'` rows whether or not the toggle is on. |
| **No new admin route** | Writes go through `POST/PATCH /admin/content/events`. `admin.route.js` and `authorizeAdminAction` are unchanged, so the admin page inherits the `events` authorisation — there is no second place to get the role matrix wrong. |

### Why

- **One record cannot contradict itself.** The generic event card is phase-blind: it renders whatever the hand-set free-text `status` says and keeps showing a "Register" button after the event ends. The hackathon page renders a server-derived `phase`. Serving the same row under two different lifecycle rules, with nothing forcing them to agree, is why the hackathon gets exactly one publication surface.
- **A toggle that actually gates.** Because the hackathon is removed from the events list entirely, there is no state in which a disabled hackathon's title, venue, image or registration link still leaks to anonymous callers through `/content/events`. Treating the toggle as a master switch over every read path is what previously let a disabled hackathon keep flowing.
- **`phase` is authoritative, so `status` was removed from the public payload** rather than exposed as a convenience alias. It is never derived from the dates and never reconciled, so an admin-set "upcoming" on an ended hackathon would contradict the countdown in the same response indefinitely.
- **One predicate, not two.** The advisory `problemSetAvailable` flag and the endpoint's 200/403 both call the same `isProblemSetReleased()`. Recomputing it locally is how the UI once advertised a button the endpoint would refuse — a permanently dead button on a page that looked live.
- **Gating on the start time only.** Participants often start reviewing the set after the closing ceremony, so `eventEndAt` is deliberately not consulted. A missing or unparseable `eventStartAt` fails **closed**.

### Consequences

**Pros:** one document to edit; one lifecycle signal; a problem set that is unreachable to anonymous callers; the admin UI cannot drift out of authorisation with the data.

**Cons:** the hackathon's rules are partly duplicated between the server's `resolveHackathonPhase` / `isProblemSetReleased` and the client mirrors in `lib/countdown.js` and the admin page. That duplication is deliberate and bounded, and the admin page's lookup rule is documented as a mirror that must be changed in the same commit.

**Future considerations:** A `type` index plus a compound `{ type, hackathonEnabled, date, _id }` index serves the hot anonymous lookup. A separate collection becomes justified only if hackathons need fields no event has (multi-track, per-track problem sets, team registration).

---

## ADR-017 — Fixed `frame-src` Allowlist, Coupled to the Embeddable Host List

### Status

Accepted

### Context

The hackathon rule book is an admin-supplied document URL — in practice a Google Drive or Google Docs link. Rendering it in-page means an `<iframe>` pointed at a host chosen by whoever filled in the admin form.

Two obvious CSP options both fail:

- **Omit `frame-src` entirely.** `default-src 'self'` then governs `<iframe>` targets, so a Drive frame is **blocked in production** — and works under `next dev`, because the whole CSP block in `src/proxy.ts` is `NODE_ENV === 'production'` only. That is a silent, production-only breakage that local testing cannot catch.
- **`frame-src https:`.** Functionally it works, and it is a phishing / UI-redressing surface: a framed page inherits our address bar, our TLS indicator and our layout, so **any** admin-supplied URL can be made to look like it is ours. Most document hosts send `X-Frame-Options: DENY` anyway, so a blanket allow-list buys nothing legitimate.

### Decision

`frame-src 'self' https://drive.google.com https://docs.google.com` — a **fixed two-host list**, coupled by contract to `EMBED_ALLOWED_HOSTS` in `src/lib/hackathon.js`.

| Property | Detail |
| --- | --- |
| Two mechanisms, one allow-list | `deriveEmbeddableUrl` decides *which* URLs may be framed and rewrites them into embeddable preview forms; the CSP decides whether the frame loads. |
| **They must not diverge** | Add a host to one without the other and the rule book renders correctly under `next dev` and as a silently blank frame in production. |
| Every returned URL is **rebuilt**, never passed through | CSP host matching is **exact** and the list has no `www.`, so a `www.docs.google.com` input must be normalised to `docs.google.com` *in the emitted `src`*, not only for the comparison. Passing the admin's href through verbatim works in dev and breaks in prod. |
| `null` is a meaningful return | Any unrecognised host yields `null`, and the component must then render an **"open in a new tab" card** — never `<iframe src={originalUrl}>`. A dead iframe looks broken; a link card does not. |

### Why

- **Host allow-listing beats scheme allow-listing here**, because the only legitimate hosts are two well-known document providers and everything else genuinely is a redrressing risk.
- **Rebuilding is what makes the rewrite idempotent.** `deriveEmbeddableUrl` always returns the canonical preview form, so running it on its own output is a no-op — and the emitted host is guaranteed to be inside the CSP list.
- **The explicit list is also self-documenting.** The next reader sees exactly which two hosts are framed and why, instead of inheriting an invisible `default-src` decision.

### Consequences

**Pros:** a framed page is always a Google preview, and the page degrades to a link for everything else. No dependence on an implicit `default-src` fallback.

**Cons:** a new document provider requires editing **two** files in the same commit, and the failure mode of getting it wrong is production-only. ⚠️ The Drive embed is therefore **not verifiable in `next dev`** — check it against production response headers (`npm run build && npm run start`, then inspect the CSP header on `/hackathon`).

**Future considerations:** If a wider set of embeddable hosts is ever needed, both lists still have to be updated together; the coupling comment in `proxy.ts` is the thing to grep for. `X-Frame-Options: DENY` and `frame-ancestors 'none'` govern whether *we* may be framed and are unrelated — they must not be relaxed to make an embed work.

---

## ADR-018 — Dynamic Certificate Placement and Contest Type Options Persisted in MongoDB

### Status

Accepted

### Context

When issuing certificates, club administrators and event organizers require diverse placement roles (such as Organizer, Co-organizer, Volunteer, Mentor, Top Performer) and contest categories (such as Bootcamp, Ideathon, Workshop, Webinar). Previously, rigid Mongoose schema enums restricted accepted values on the backend, and dropdown selections were fixed. An initial client-side `localStorage` caching approach prevented new types from being shared with other administrators.

### Decision

1. **Schema Relaxed to Validated Trimmed Strings**: In `cpccu-server/src/models/certificate.model.js`, `certificateType` and `contestType` enums were replaced with trimmed strings (`type: String, required: true, trim: true`).
2. **Dedicated MongoDB Storage for Options**: Created the `CertificateOption` model (`cpccu-server/src/models/certificateOption.model.js`) with `category` (`'placement'` | `'contestType'`), `value` (slugified key), `label` (display name), and `createdBy` admin reference.
3. **Admin Options Endpoints**: Added `GET /api/v1/admin/certificates/options`, `POST /api/v1/admin/certificates/options`, and `DELETE /api/v1/admin/certificates/options/:id` with admin audit logging. `GET` aggregates options from the `CertificateOption` collection merged with distinct historical types from the `Certificate` collection.
4. **Real-Time Multi-Admin Synchronization**: Frontend manages options via RTK Query (`AdminCertificateOptions` tag). Adding a new placement or contest type sends an immediate `POST` mutation to MongoDB, keeping all admins' dropdown menus synchronized across devices and sessions.
5. **Excel Bulk Issue Compatibility**: In `src/components/certificates-content.jsx`, bulk issue preserves custom placement and contest type values rather than forcing them to default values, and novel types discovered in uploads are automatically registered in the database.

### Consequences

**Pros:**
- All administrators share a unified, persistent set of placements and contest types stored in the database.
- Completely backwards-compatible: historical certificates with non-standard types are automatically surfaced in dropdown lists.
- Full auditability: creation and removal of options are recorded in `AdminAuditLog`.
- Future placements and event formats require zero schema changes or backend redeployments.

**Cons:**
- Requires network connectivity to create new options (handled with optimistic UI updates in the dialog).

---

## ADR-019 — Committee Tenures and Event-Date-Based Automatic Signatory Selection

### Status

Accepted

### Context

Certificates issued for past contests or events require the signatures of the President and Vice President who were active during that committee's tenure. Manually choosing signatories for every certificate was error-prone, while hardcoding current leaders caused past event certificates to show incorrect signatures.

### Decision

1. **Committee Tenure Storage**: The `Committee` model in MongoDB stores `startDate` and `endDate` for each committee registry key (`cpccu-server/src/models/committee.model.js`).
2. **Tenure Management API**: Administrators can configure and adjust committee tenure dates via `PATCH /api/v1/admin/committees/:key/tenure`.
3. **Event-Date-Based Automatic Signatories**: Each certificate includes an `eventDate` field. When issuing or bulk-updating certificates, the backend compares `eventDate` with committee tenures (`startDate <= eventDate <= endDate`). The President and Vice President of the matching committee are automatically resolved and attached as the default signatories.
4. **Historical Backfill**: Historical certificates have their `eventDate` synchronized with their corresponding event's `eventStartAt`, ensuring accurate retroactive presidential signatures.

### Consequences

**Pros:**
- Complete accuracy of historical certificates: certificates always display the executive signatories from the tenure when the event actually took place.
- Eliminates manual signatory input for admins during single or bulk certificate generation.
- Full flexibility: admins can adjust committee dates directly from the admin panel if club records are revised.

**Cons:**
- Requires events to have an established date and committees to have valid tenure date ranges recorded.

---

## ADR-020 — Event Chronological Sorting by Start Date Over Manual Display Order

### Status

Accepted

### Context

Events and contests historically depended on a manual integer `order` field to determine listing hierarchy across public and admin pages. Managing this order manually created friction for administrators and led to outdated events remaining prominently placed if their order was not manually adjusted.

### Decision

1. **Date-Based Automatic Sorting**: Both the public events feed (`GET /api/v1/content/events`) and admin event lists are sorted chronologically by `eventStartAt` descending (`sort({ eventStartAt: -1 })`).
2. **Deprecation of Manual Display Order**: Manual input for event display order is removed from the admin interface. Newest events appear first automatically, while older events naturally move down the page.
3. **Dhaka Timezone Preserved**: Admin event date-time inputs use Dhaka time utilities (`src/lib/dhaka-time.js`), ensuring accurate ISO timestamps without local device timezone drift.

### Consequences

**Pros:**
- Zero maintenance: events are automatically organized in intuitive chronological order.
- Eliminates sorting inconsistencies between public pages and admin management.
- Streamlines the event creation form by removing unnecessary order inputs.

---

## ADR-012 — Future Decisions (Planned, Not Implemented)

> The following are **Planned** directions. None of them are implemented in the current codebase — treat them as proposals, not facts. **Exception: item 2 is implemented**; it stays in place so the numbering does not shift.

### 1. Notification System

**Planned.** Notification *preference toggles* already exist in the admin System Settings (`system-settings-content.jsx`: `emailNewPost`, `emailProfileSubmission`, `browserNotifications`), but there is **no notification delivery engine** (no in-app inbox, no push/email sending) on the frontend.

### 2. Certificate PDF Download — IMPLEMENTED

**Implemented.** A member downloads their own participation certificate as a PDF rendered in the browser (`DownloadCertificateButton` → `GET /certificates/:certificateId/download` → html2canvas + pdf-lib). The **button's visibility is the server's decision**: `canDownloadCertificate` (`src/lib/certificates/permissions.js`) reads the `canDownload` flag that `GET /certificates/me` stamps on each of the caller's own certificates — the client makes no ownership comparison of its own. See ARCHITECTURE.md §8.4 for the export flow.

### 3. Share Certificates

**Planned.** The same `permissions.js` stubs prepare share checks; no share implementation exists yet.

### 4. QR Verification

**Planned.** Certificates currently verify by ID/name/student ID search. A QR-code verification flow (scan → `/certificate/[certificateId]`) is a natural extension of the existing detail page.

### 5. Print Certificates

**Planned.** No print stylesheet or print action exists for certificate cards.

### 6. Email Service

**Planned.** Email is currently limited to password-reset links and OTP via the backend. A general email service (newsletters, notifications) is not implemented.

### 7. WebSocket / Real-Time Notifications

**Planned.** All current data flow is request/response via RTK Query. Real-time updates (e.g., live dashboard signals, in-app notifications) would require a WebSocket/SSE layer and are not implemented.

### 8. Google OAuth / Refresh Tokens

**Planned.** Not implemented (see ADR-011). If adopted, would replace or complement the current `httpOnly` cookie session.

---

## Document History

- ADR-001 to ADR-012 created during the documentation audit (August 2026).
- ADR-013 to ADR-015 added in September 2026 (GitHub-synced contributors, derived statistics, backend-enforced email verification).
- ADR-016 and ADR-017 added in September 2026 (hackathon reuses the `Event` model with dedicated public routes; fixed `frame-src` allowlist coupled to the embeddable host list).
- ADR-018 added in November 2026 (dynamic certificate placement and contest type options persisted in MongoDB for multi-admin sync).
- ADR-019 and ADR-020 added in November 2026 (committee tenures and event-date-based automatic signatory selection; event chronological sorting by start date over manual display order).
- Updated ADR-011, ADR-012 §8, and ADR-015 to reflect the `httpOnly` cookie session migration, `otp-twofold` verification UI, and automatic post-OTP login flow.
- All "Accepted" / active ADRs verified against the current `cpccu-client` and `cpccu-server` codebases.
