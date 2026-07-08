# Dependency Audit — Rolling State

Last full audit: 2026-07-08

## Active Advisories

_None — all known advisories resolved as of 2026-07-08._

## Resolved

| Advisory | CVE | Package | Severity | Disposition | Resolved |
|---|---|---|---|---|---|
| GHSA-fx2h-pf6j-xcff | CVE-2026-53571 | vite | high | P2 — dev-server-only, Windows-only `server.fs.deny` bypass via NTFS ADS / 8.3 short names. Not reachable in production; `vite.config.ts` does not use `--host`. Fixed by lockfile refresh (8.0.14 → 8.1.3). | 2026-07-08 |
| GHSA-v6wh-96g9-6wx3 | CVE-2026-53632 | vite | moderate | P2 — dev-server-only, Windows-only NTLMv2 hash disclosure via `launch-editor` UNC path handling. Requires Windows + NTLM enabled + attacker-controlled request to `/__open-in-editor`. Fixed by lockfile refresh (8.0.14 → 8.1.3). | 2026-07-08 |

## Deferred / Major Upgrades

_None._

## Ignored (P3)

_None._

## Notes

- This is a single-package Vite + React + TypeScript client-side demo app (no monorepo, no `pnpm-workspace.yaml`).
- No server-side code; all API calls proxy through Vite dev server to `https://app.gc.ai`.
- Production dependencies: react, react-dom, react-pdf, tailwindcss, @tailwindcss/vite.
- Dev dependencies: vite, typescript, eslint, and related plugins.
