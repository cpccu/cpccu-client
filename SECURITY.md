# Security Policy

## Reporting a Security Issue

Please report security vulnerabilities privately to **security@cpccu.club**.
Do not open a public GitHub issue for a vulnerability.

Include what you found, how to reproduce it, and the possible impact.
We will reply as soon as we can.

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| `dev`   | :white_check_mark: |
| `main`  | :white_check_mark: |
| older branches | :x:        |

## Security Update Policy

- Critical: patched within 24 hours.
- High: patched within 7 days.
- Medium and Low: patched in the next release.

## Dependency Security

- `package-lock.json` is committed for reproducible installs.
- CI runs `npm audit --audit-level=moderate` on pushes, pull requests and weekly.
- Dependabot checks npm dependencies and GitHub Actions every week.

For architecture and known security tradeoffs, see
[DOCUMENTATION/SECURITY.md](./DOCUMENTATION/SECURITY.md) and the backend
[security docs](https://github.com/cpccu/cpccu-server/blob/dev/docs/SECURITY.md).
