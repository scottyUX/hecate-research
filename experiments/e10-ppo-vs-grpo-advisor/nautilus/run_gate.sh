#!/usr/bin/env bash
# E10 on Nautilus: the trainer container's half of spark/gate_run_codex.sh.
#
#   run_gate.sh g1codex|g2codex <advisor_vllm_mem> -
#   run_gate.sh fullcodex <advisor_vllm_mem> <295|150>
#
# Runs in the e10cx-main Job (k8s/gate-job.yaml). The Spark script started the
# student, eval server and agent server itself; here they are the pod's sidecar
# containers (same ports 8110/8092/8091 on the pod's localhost), so this script
# waits for them, runs the same preflight, runs scripts/e10_train_swe_smith_grpo.sh
# with the same environment, and writes the same manifest.json. Differences:
# no weight-cache trimming (discrete GPU), GPU memory logged with nvidia-smi,
# and E10_PLATFORM=nautilus (upstream offload and vLLM sleep stay on).
set -euo pipefail

USAGE="usage: run_gate.sh g1codex|g2codex <advisor_vllm_mem> -, or fullcodex <advisor_vllm_mem> <295|150>"
GATE="${1:?$USAGE}"
ADVISOR_VLLM_MEM="${2:?$USAGE}"
E10_TOTAL_STEPS="${3:--}"
[ "$E10_TOTAL_STEPS" = "-" ] && E10_TOTAL_STEPS=""
case "$GATE" in
    g1codex|g2codex) [ -z "$E10_TOTAL_STEPS" ] || { echo "$USAGE" >&2; exit 2; } ;;
    fullcodex) case "$E10_TOTAL_STEPS" in 295|150) ;; *) echo "fullcodex steps must be 295 or 150" >&2; exit 2 ;; esac ;;
    *) echo "$USAGE" >&2; exit 2 ;;
esac

AM=/w/advisor-models
WORK=/w/work
LOGS="$WORK/logs/$GATE"
RUNS="$WORK/runs"
AGENT_LOGS="$LOGS/agent-sessions"   # the agent-server sidecar writes here (same PVC)
mkdir -p "$LOGS" "$RUNS"

# The Mem line of `free -b` from /proc/meminfo (procps may be missing in the image):
# "Mem: total used free shared buff/cache available", as in the Spark's memory.log.
memline() {
    awk '/^MemTotal/{t=$2}/^MemFree/{f=$2}/^MemAvailable/{a=$2}/^Buffers/{b=$2}/^Cached/{c=$2}/^Shmem:/{s=$2}
         END{k=1024; printf "Mem: %d %d %d %d %d %d", t*k, (t-a)*k, f*k, s*k, (b+c)*k, a*k}' /proc/meminfo
}

# --- Preflight ---------------------------------------------------------------
echo "== preflight $(date -Is) pod $(hostname)"
df -h "$WORK" | tail -1
memline; echo
nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader
AM_SHA="$(git -C "$AM" rev-parse HEAD)"
if [ "$AM_SHA" != "$(git -C "$AM" rev-parse "${AM_SHA_EXPECTED:?set AM_SHA_EXPECTED}")" ] || [ -n "$(git -C "$AM" status --porcelain)" ]; then
    echo "advisor-models at $AM is not a clean checkout of $AM_SHA_EXPECTED" >&2; exit 1
fi
RUN_ID="exp-10_arm-${GATE%codex}smokegrpocodex_split-tenacitytrain_seed-0"
[ "$GATE" = fullcodex ] && RUN_ID=exp-10_arm-grpoloracodex_split-tenacitytrain_seed-0
RUN_DIR="$RUNS/exports/$RUN_ID"
if [ "$GATE" != fullcodex ] && [ -e "$RUN_DIR/manifest.json" ]; then
    echo "$RUN_DIR already has a manifest: a gate runs once; move it aside by hand" >&2; exit 1
fi

wait_for() {  # name url seconds
    for _ in $(seq 1 $(( $3 / 5 ))); do curl -s -m 5 "$2" >/dev/null && { echo "$1 up"; return 0; }; sleep 5; done
    echo "$1 did not come up at $2" >&2; return 1
}
wait_for student http://127.0.0.1:8110/v1/models 1800
wait_for eval-server http://127.0.0.1:8092/health 300
wait_for agent-server http://127.0.0.1:8091/health 300
curl -s -m 5 http://127.0.0.1:8091/health | grep -q '"harness": *"codex"' || { echo "the server on 8091 is not the Codex agent server" >&2; exit 1; }

# --- Memory log (host + this container's GPU) ---------------------------------
( while true; do
    echo "$(date +%s) $(memline) gpu_used_mib $(nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits | head -1)"
    sleep 10
  done ) > "$LOGS/memory.log" &
MEMLOG=$!
trap 'kill $MEMLOG 2>/dev/null || true' EXIT

# --- Trainer -------------------------------------------------------------------
mkdir -p "$RUN_DIR"
START="$(date -Is)"
set +e
( cd "$AM" && env \
    HF_HUB_OFFLINE=1 RAY_DEDUP_LOGS=0 E10_PLATFORM=nautilus \
    E10_GATE="$GATE" ADVISOR_VLLM_MEM="$ADVISOR_VLLM_MEM" E10_TOTAL_STEPS="$E10_TOTAL_STEPS" \
    CKPT_ROOT="$RUNS/ckpts" EXPORT_ROOT="$RUNS/exports" E10_AGENT_LOG_DIR="$AGENT_LOGS" \
    AGENT_SERVER_URL=http://127.0.0.1:8091 EVAL_SERVER_URL=http://127.0.0.1:8092 \
    AGENT_MODEL=hosted_vllm/student \
    bash scripts/e10_train_swe_smith_grpo.sh ) > "$LOGS/trainer.log" 2>&1
TRAINER_EXIT=$?
set -e
END="$(date -Is)"
cp -r /tmp/ray/session_latest/logs "$LOGS/ray" 2>/dev/null || true

# --- Manifest --------------------------------------------------------------------
PEAK_USED=$(awk '{print $4}' "$LOGS/memory.log" | sort -n | tail -1)
MIN_AVAIL=$(awk '{print $8}' "$LOGS/memory.log" | sort -n | head -1)
PEAK_GPU=$(awk '{print $NF}' "$LOGS/memory.log" | sort -n | tail -1)
cat > "$RUN_DIR/manifest.json" <<JSON
{
  "run_id": "$RUN_ID",
  "gate": "$GATE",
  "amendment": "A6",
  "platform": "nautilus",
  "pod": "$(hostname)",
  "node": "${NODE_NAME:-unknown}",
  "gpu": "$(nvidia-smi --query-gpu=name,driver_version --format=csv,noheader | head -1)",
  "harness": "codex",
  "advisor_models_sha": "$AM_SHA",
  "trainer_image": "${TRAINER_IMAGE_REF:-unknown}",
  "student_image": "${STUDENT_IMAGE_REF:-unknown}",
  "tenacity_image": "${SWESMITH_IMAGE_OVERRIDE:-unknown}",
  "codex_image": "${E10_CODEX_IMAGE:-unknown}",
  "student": "Qwen/Qwen3-Coder-30B-A3B-Instruct-FP8, own GPU (--gpu-memory-utilization ${STUDENT_GPU_MEM:-?}, --max-model-len 65536, --seed 0, qwen3_coder tool calling), vLLM default sampling",
  "advisor_vllm_mem": $ADVISOR_VLLM_MEM,
  "total_steps": "${E10_TOTAL_STEPS:-gate}",
  "start": "$START",
  "end": "$END",
  "trainer_exit": $TRAINER_EXIT,
  "peak_used_bytes": ${PEAK_USED:-0},
  "min_available_bytes": ${MIN_AVAIL:-0},
  "peak_gpu_used_mib": ${PEAK_GPU:-0}
}
JSON
cp "$LOGS/memory.log" "$LOGS/trainer.log" "$RUN_DIR/" 2>/dev/null || true
echo "== $GATE done: trainer exit $TRAINER_EXIT, peak host used $(( ${PEAK_USED:-0} / 1024**3 )) GiB, peak GPU ${PEAK_GPU:-?} MiB"
echo "== run dir $RUN_DIR"
exit "$TRAINER_EXIT"
