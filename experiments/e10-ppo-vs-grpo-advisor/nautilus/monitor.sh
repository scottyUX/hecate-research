#!/usr/bin/env bash
# E10 Nautilus monitor: local repos, remote branch heads, namespace pods. Read-only.
AM="${AM:-$HOME/advisor-models}"
HR="${HR:-$HOME/Hecate/hecate-router-e10-codex}"
NS="${NS:-ucsc-nath-lab}"
while true; do
  clear
  echo "== E10 monitor $(date '+%F %T')"
  for d in "$AM" "$HR"; do
    echo "-- $(basename "$d") [$(git -C "$d" branch --show-current)]"
    git -C "$d" log --oneline -3
    git -C "$d" status --short | head -8
  done
  echo "-- remote krishna/e10-codex / krishna/e10-nautilus heads"
  for r in advisor-models hecate-router; do
    for b in krishna/e10-codex krishna/e10-nautilus; do
      printf '%-15s %-22s ' "$r" "$b"
      gh api "repos/KKasturi-Coder/$r/commits/$b" --jq '"\(.sha[0:7]) \(.commit.committer.date)"' 2>/dev/null || echo "(not pushed)"
    done
  done
  echo "-- pods in $NS"
  timeout 20 kubectl get pods -n "$NS" -o wide 2>&1 | head -40
  sleep "${INTERVAL:-60}"
done
