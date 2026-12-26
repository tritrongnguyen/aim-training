#!/usr/bin/env bash
# Accept (exit 0) only if mock_server/.env has an uncommented line PORT=<digits>.
# Reject (exit 1) if the file is missing or the PORT line is absent, commented, or empty.
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../../../../mock_server/.env"

if [ ! -f "$ENV_FILE" ]; then
  echo "REJECT: mock_server/.env not found"
  exit 1
fi

if grep -Eq '^[[:space:]]*PORT=[0-9]+[[:space:]]*$' "$ENV_FILE"; then
  echo "OK: PORT is set in mock_server/.env"
  exit 0
fi

echo "REJECT: mock_server/.env has no PORT=<number> line. Add e.g. PORT=3000"
exit 1
