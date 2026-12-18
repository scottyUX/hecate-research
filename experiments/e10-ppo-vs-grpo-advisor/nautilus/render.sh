#!/usr/bin/env bash
# Render a manifest template with env.sh's values; fails on any unset or TODO value.
set -euo pipefail
f="${1:?usage: render.sh <template.yaml>}"
vars=$(grep -o '\${[A-Z_][A-Z0-9_]*}' "$f" | sort -u | tr -d '${}')
for v in $vars; do
  val="${!v:-}"
  [ -n "$val" ] || { echo "render: $v is unset (source env.sh)" >&2; exit 1; }
  case "$val" in *TODO*) echo "render: $v is still TODO" >&2; exit 1 ;; esac
done
envsubst "$(printf '${%s} ' $vars)" < "$f"
