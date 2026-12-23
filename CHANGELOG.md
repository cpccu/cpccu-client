# Changelog

All notable milestones and changes to `cpccu-client` are documented in this file, grounded in repository history on `dev`.

---

## [Unreleased] / Recent Updates (December 2026)

### Added
- Redesigned `/login` and `/signup` experience (`AuthShell.jsx`, `Login.jsx`, `Signup.jsx`, `InputBox.jsx`, `PasswordStrength.jsx`) with responsive WebP hero assets (`/assets/auth/hero-bg-desktop.webp`, `/assets/auth/hero-mobile.webp`), expanded navigation/logo, and Framer Motion transitions.
- Integrated GSAP split-pill 6-digit numeric OTP verification modal (`src/components/ALERT/otp-twofold/` + `OtpVerifyPopup.js`) with attempt tracking and 60s resend countdown.
- Added animated `LoginSuccessPopup.jsx` and automatic post-OTP login into `/profile/[id]` for both registration and unverified-login OTP flows.
- Upgraded avatar upload UI (`ImageUploadModal.jsx` with GSAP/Motion glossy cloud drop-well and `ProfileImageCropModal.jsx` with live upload progress).
- Updated `DOCUMENTATION/` (`ARCHITECTURE.md`, `SECURITY.md`, `API_DOCUMENTATION.md`, `ADR.md`, `DEVELOPER_ONBOARDING.md`, `TROUBLESHOOTING.md`, `CLAUDE.md`, `DEPLOYMENT.md`, `README.md`) to reflect `httpOnly` cookie sessions and redesigned auth flows.
- Added `DOCUMENTATION/CODING_GUIDELINES.md` and `CHANGELOG.md` to complete documentation coverage.

### Security & Build
- Migrated authentication state off `localStorage` tokens to `httpOnly` cookie sessions (`credentials: 'include'`), clearing legacy `localStorage` `token`/`user` keys during `AuthHydrator` startup.
- Added `toSafeHref` URL sanitization (`src/lib/hackathon.js`) for admin- and user-supplied external links.
- Enforced numeric-only input on `uniID` and `batch` registration fields and unified portal `ErrorAlert`/`SuccessAlert` feedback.
- Updated `Dockerfile` to `node:26-alpine`, synced `package-lock.json` for `npm ci`, and updated GitHub Actions security audit workflow to Node 26.

---

## November 2026

### Added & Changed
- **Certificate System Enhancements:**
  - Added bulk edit (`PATCH /admin/certificates/bulk-update`) and bulk delete (`POST /admin/certificates/bulk-delete`) admin workflows.
  - Added committee tenure configuration (`/admin/committees`) and automatic signatory committee matching by `eventDate`, defaulting to President & Vice-President signatories.
  - Added Platinum Achievement and Participation certificate overlays with client-side PDF download (`html2canvas` + `@cantoo/pdf-lib`).
  - Added dynamic placement and contest type option management (`CertificateOption`) persisted across admins.
- **Events & Statistics:**
  - Ordered public and admin event listings chronologically by start date descending, enabled hackathon visibility on event pages, and added `totalParticipants` support.
  - Decoupled profile background certificate lookups from public verification counts (`source=profile`) and added `Certificates Downloaded` statistics.
  - Fixed Dhaka timezone handling for event/hackathon date-time inputs (`src/lib/dhaka-time.js`).
- **UI & Security:**
  - Added `/assets/avatar/default-avatar.png` fallback across profile/member views and improved mobile responsiveness across public pages.
  - Upgraded Next.js to `16.4.6` (subsequently `16.5.3` on `dev`).

---

## August – October 2026

### Added & Changed
- **Event Participation (PR #338):** Added `/event/[eventId]/register` (solo/team registration), `/event/[eventId]/submit`, `MemberPicker`, `EventWinnersGallery`, and `/admin/participation` review console.
- **Hackathon Surface:** Added `/hackathon` countdown/rule book/problem-set flow, `/admin/hackathon` management, and coupled CSP `frame-src` allowlist in `src/proxy.ts`.
- **Platform Architecture & Docs:** Documented ADRs (`ADR-001` through `ADR-020`), `DEVELOPER_ONBOARDING.md`, `SECURITY.md`, `TROUBLESHOOTING.md`, `DEPLOYMENT.md`, and GitHub-synced contributor workflows (`scripts/update_contributors.py`).
