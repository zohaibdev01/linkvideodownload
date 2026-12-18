#!/usr/bin/env bash
set -euo pipefail

echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Updating yt-dlp..."
if command -v pip3 >/dev/null 2>&1; then
  pip3 install -U yt-dlp
elif command -v python3 >/dev/null 2>&1; then
  python3 -m pip install -U yt-dlp
else
  echo "python3/pip3 not found." >&2
  exit 1
fi

echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Active yt-dlp version: $(yt-dlp --version)"