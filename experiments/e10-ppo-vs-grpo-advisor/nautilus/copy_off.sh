#!/usr/bin/env bash
# G3 durability: copy one gate's run dir and logs from the e10cx-work PVC to
#   gs://hecate-506120-artifacts/runs/<run_id>/
# Run on a machine with bucket access (Scott's Mac, per A6 G3) and kubectl for ucsc-nath-lab.
#   ./copy_off.sh <gate>            e.g. ./copy_off.sh g1codex
# Starts one small CPU pod (no GPU) that mounts the PVC read-only, copies out
# through it, deletes it, uploads with gsutil, then compares the file lists.
set -euo pipefail
cd "$(dirname "$0")"
source ./env.sh
GATE="${1:?usage: copy_off.sh <gate: g1codex|g2codex|fullcodex>}"
case "$GATE" in
  fullcodex) RUN_ID=exp-10_arm-grpoloracodex_split-tenacitytrain_seed-0 ;;
  g1codex|g2codex) RUN_ID="exp-10_arm-${GATE%codex}smokegrpocodex_split-tenacitytrain_seed-0" ;;
  *) echo "unknown gate $GATE" >&2; exit 1 ;;
esac
BUCKET="gs://hecate-506120-artifacts/runs/$RUN_ID"
POD="e10cx-copyoff-${GATE}"
DEST="${DEST:-$HOME/e10cx-copyoff/$RUN_ID}"
command -v gsutil >/dev/null || { echo "gsutil not found" >&2; exit 1; }
gsutil ls gs://hecate-506120-artifacts/ >/dev/null   # bucket access check before touching the cluster

trap 'kubectl -n "$NS" delete pod "$POD" --ignore-not-found --wait=false >/dev/null' EXIT
kubectl -n "$NS" apply -f - <<EOF
apiVersion: v1
kind: Pod
metadata:
  name: $POD
  namespace: $NS
  labels: {purpose: e10, delete-after: "$DELETE_AFTER", app: e10cx, e10cx-role: copyoff}
spec:
  restartPolicy: Never
  activeDeadlineSeconds: 7200
  imagePullSecrets: [{name: $PULL_SECRET}]
  containers:
    - name: c
      image: $SERVERS_IMAGE
      command: ["sleep", "7000"]
      resources: {requests: {cpu: "1", memory: 2Gi}, limits: {cpu: "1", memory: 2Gi}}
      volumeMounts: [{name: work, mountPath: /w/work, readOnly: true}]
  volumes:
    - {name: work, persistentVolumeClaim: {claimName: $WORK_PVC, readOnly: true}}
EOF
kubectl -n "$NS" wait --for=condition=Ready "pod/$POD" --timeout=900s

mkdir -p "$DEST"
kubectl -n "$NS" exec "$POD" -- test -d "/w/work/runs/exports/$RUN_ID"
kubectl -n "$NS" exec "$POD" -- tar -C /w/work -cf - "runs/exports/$RUN_ID" "logs/$GATE" | tar -C "$DEST" -xf -
kubectl -n "$NS" exec "$POD" -- sh -c "cd /w/work && find runs/exports/$RUN_ID logs/$GATE -type f | sort" > "$DEST.pvc-files.txt"

gsutil -m rsync -r "$DEST" "$BUCKET"

# Check: every file on the PVC is in the bucket, with the local size.
( cd "$DEST" && find . -type f | sed 's|^\./||' | sort ) > "$DEST.local-files.txt"
gsutil ls -r "$BUCKET/**" | sed "s|^$BUCKET/||" | sort > "$DEST.bucket-files.txt"
diff "$DEST.pvc-files.txt" "$DEST.local-files.txt" && diff "$DEST.local-files.txt" "$DEST.bucket-files.txt" \
  && echo "copy-off OK: $(wc -l < "$DEST.local-files.txt") files in $BUCKET" \
  || { echo "copy-off MISMATCH: see $DEST.*-files.txt" >&2; exit 1; }
