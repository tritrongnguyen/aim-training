#!/usr/bin/env bash
# Validate the environment name, then hand over to the project's ./deploy.sh.
# Exit 1 with "REJECT: ..." when the call must not deploy.
set -euo pipefail

reject() {
  echo "REJECT: $1 Valid environments: dev, staging, prod."
  exit 1
}

[ "$#" -eq 1 ] || reject "expected exactly one environment name, got $#."

# Exact, case-sensitive match: no aliases, no trimming.
case "$1" in
  dev | staging | prod) ;;
  *) reject "'$1' is not a valid environment." ;;
esac

[ -x ./deploy.sh ] || reject "./deploy.sh not found; run from the project root."

exec ./deploy.sh "$1"
