# Changelog: mock-server-test

## 1.1.0 (2026-12-26)
- Commands changed to `npm --prefix mock_server ...` so they run from the repository root and match the `allowed-tools` entries.
- Added `allowed-tools` with four exact commands and a Permissions table.
- Added governance metadata: owner, version, sunset.

## 1.0.0 (2026-12-26)
- First version: checks `PORT` in `mock_server/.env` with `scripts/check-env.sh`, rejects the run if it is missing, otherwise runs `npm test`.
