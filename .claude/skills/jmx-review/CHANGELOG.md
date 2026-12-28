# Changelog: jmx-review

## 1.1.0 (2026-12-26)
- Fixed nested-element lookup in `scripts/check_jmx.py`: timers and assertions inside nested thread groups were missed.
- Added `allowed-tools` for the script and `Read`, and a Permissions table.
- Added governance metadata: owner, version, sunset.

## 1.0.0 (2026-12-26)
- First version: `scripts/check_jmx.py` checks thread groups, ramp-up, infinite loops, timers, assertions, hardcoded hosts, literal secrets and debug listeners.
