# Coding Guidelines & Standards

This guide documents the coding conventions, project organization rules, and verification practices used in `cpccu-client`.

> For Git branching, branch naming, and Pull Request rules, see [CONTRIBUTION.md](./CONTRIBUTION.md).

---

## 1. Naming Conventions

| Artifact | Convention | Examples |
| :--- | :--- | :--- |
| React components | `PascalCase.jsx` (or `.js` for legacy alerts) | `AuthShell.jsx`, `ProfileHero.jsx`, `LoginSuccessPopup.jsx` |
| UI primitives & admin content views | `kebab-case.jsx` | `admin-layout.jsx`, `verify-form.jsx`, `events-content.jsx` |
| Feature domain folders | `UPPERCASE` under `src/components/` | `LOGINSIGNUP/`, `ALERT/`, `PROFILE/`, `CERTIFICATE/` |
| Shared UI primitives | `src/components/ui/` | `button.jsx`, `dialog.jsx`, `table.jsx` |
| Utilities & hooks | `kebab-case.js` or `camelCase.js` | `id-validation.js`, `password-validation.js`, `use-mobile.js` |
| Redux / RTK Query modules | `<feature>Api.js`, `<feature>Slice.js` | `authApi.js`, `authSlice.js`, `participationApi.js` |
| Variables & functions | `camelCase` | `isValidStudentId`, `handleSubmit`, `resolveWindowAction` |
| Constants | `UPPER_SNAKE_CASE` | `PASSWORD_RULES`, `EMBED_ALLOWED_HOSTS` |

> **Known legacy quirk:** `src/features/certificate/certificateSlise.js` keeps its historical filename spelling; keep existing imports working unless migrating all references together.

---

## 2. Folder Organization (`src/`)

- **`src/app/`** — Next.js App Router pages, route groups (`(main)/`), layouts, global styles (`globals.css`), and `redux/` (`store.js`, `ProviderWrapper.js`).
- **`src/components/`** — Feature components grouped by domain (`LOGINSIGNUP/`, `PROFILE/`, `CERTIFICATE/`, `PARTICIPATION/`, `ADMIN/`, etc.), global chrome (`Global/`), page shells (`Layout/`), and shared Radix/shadcn-style primitives (`ui/`).
- **`src/features/`** — Redux slices and RTK Query endpoint injections (`auth/`, `users/`, `members/`, `certificate/`, `content/`, `contact/`, `admin/`, `participation/`).
- **`src/services/`** — Single RTK Query base configuration (`baseApi.js`). Do not create extra `createApi` instances unless unauthenticated isolation is required (like `publicApi`).
- **`src/hooks/`** — Reusable client hooks (`use-admin-content.js`, `use-mobile.js`, `use-toast.js`, `use-hackathon-phase.js`).
- **`src/lib/`** — Pure helpers, mappers, validators, and PDF utilities (`roles.js`, `public-content.js`, `id-validation.js`, `password-validation.js`, `dhaka-time.js`, `hackathon.js`, `participation.js`, `certificates/`).
- **`src/proxy.ts`** — Next.js 16 proxy applying production CSP and security headers.

---

## 3. React, Next.js & State Best Practices

- **Client vs. Server boundaries:** Only add `"use client"` to modules that use browser APIs, React state/effects, Framer Motion/GSAP, or Redux hooks. Keep pure helpers (`src/lib/*`) framework-free when possible so they remain easy to verify.
- **Data fetching:** Add API endpoints using `baseApi.injectEndpoints()` and declare explicit `providesTags` / `invalidatesTags` matching `baseApi.tagTypes`. Avoid ad-hoc `fetch` calls when an RTK Query endpoint belongs in `src/features/`.
- **Styling:** Use Tailwind CSS utility classes combined with `@/lib/utils` (`cn`) rather than duplicating inline CSS blocks. Follow the established color tokens (`#0B63F6`, `#0F172A`, `#475569`, `#64748B`, `#E2E8F0` on auth surfaces).
- **Portals for modals & alerts:** Render full-screen overlays (`ErrorAlert`, `SuccessAlert`, `LoginSuccessPopup`, `OtpVerifyPopup`, `ImageUploadModal`, `ProfileImageCropModal`) via `createPortal(..., document.body)` so `backdrop-blur` or `transform` ancestors do not trap `fixed` positioning.
- **Heavy export libraries:** Dynamically import `html2canvas` and `@cantoo/pdf-lib` inside click handlers (`await import(...)`) rather than top-level imports to avoid bloating initial bundles or breaking SSR.
- **Small, focused functions:** Keep event handlers and helper functions single-purpose with shallow nesting and early returns; extract shared validation/mapping helpers instead of duplicating logic across components.

---

## 4. Security Rules

- **No `localStorage` tokens:** Sessions use backend-managed `httpOnly` cookies via `credentials: 'include'` (`src/services/baseApi.js`). Never persist auth tokens or credentials in Web Storage.
- **External links:** Always sanitize admin- or user-supplied URLs through `toSafeHref` (`src/lib/hackathon.js`) and render external links as `<a target="_blank" rel="noopener noreferrer">`, never `next/link`.
- **HTML & XSS safety:** Rely on React's default JSX escaping; never pass user-controlled strings into `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.
- **Environment variables:** Never store secrets in `NEXT_PUBLIC_*` variables (they are inlined into the client bundle at build time).

---

## 5. Linting, Dependencies & Commits

- **ESLint config:** `.eslintrc.cjs` enables `next/core-web-vitals`, `next/react`, and `"react/jsx-no-target-blank": "error"`.
  > ⚠️ `npm run lint` is currently broken because `next lint` was removed in Next.js 16 and ESLint 10 expects a flat config (`eslint.config.js`). Always verify changes with `npm run build` before committing.
- **Dependency lockfile (`npm ci`):** `.github/workflows/security-audit.yml` runs `npm ci` + `npm audit --audit-level=moderate` on Node 26. Whenever `package.json` changes, regenerate `package-lock.json` via `npm install --package-lock-only` **without** `--legacy-peer-deps` and verify `npm ci --dry-run` passes.
- **Commit format:** Follow [CONTRIBUTION.md](./CONTRIBUTION.md):

  ```text
  type: short description
  ```

  Common types: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `build:`.
