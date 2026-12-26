#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${MANGA_API_KEY:-}" ]]; then
  echo "Please export MANGA_API_KEY before running this script." >&2
  exit 1
fi

claude mcp add --transport http manga-translator \
  https://www.mangatranslate.com/api/v3/mcp \
  --header "Authorization: Bearer ${MANGA_API_KEY}"
