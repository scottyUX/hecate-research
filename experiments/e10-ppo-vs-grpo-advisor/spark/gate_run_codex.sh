#!/usr/bin/env bash
# E10 Codex harness copy of gate_run.sh: G1 and G2 for the GRPO arm with the
# Codex student. NOT authorized by A4 (that covers the mini-swe-agent gates
# only); run it only once an amendment does.
#
#   gate_run_codex.sh g1codex <advisor_vllm_mem>    one training step (memory)
#   gate_run_codex.sh g2codex <advisor_vllm_mem>    three training steps (smoke)
#   gate_run_codex.sh fullcodex <advisor_vllm_mem> <295|150>
#                                                   arm G's full run (Krishna, 23 Nov 2026:
#                                                   full permission from Scott and Sanath);
#                                                   the step count is the one fixed at G2
#
# Identical to gate_run.sh except for names, ports and paths, so it can never
# touch the mini-swe-agent setup: containers e10cx-* (not e10-*), ports
# 8110/8091/8092 (not 8100/8081/8082), ~/e10-cx-work and ~/e10-cx-logs (not
# ~/e10-work, ~/e10-logs), venvs ~/venvs/e10cx-*, advisor-models at
# ~/e10-cx/advisor-models, and codex_agent_server instead of agent_server.
# It also stops any e10cx-sess-* (Codex session) container on exit, and
# calls serve_student_codex.sh and trim_weight_cache.py from this directory.
# It refuses to start while any e10-* or e10cx-* container runs (the Spark
# holds one student and one trainer).
#
# Run inside tmux, e.g.
#   tmux new -d -s e10cx-g1 'bash gate_run_codex.sh g1codex 0.20 > ~/e10-cx-logs/g1codex.log 2>&1'
#
# Starts, in order: a memory log (free -b every 10 s), the student
# (serve_student_codex.sh), the eval server and the Codex agent server
# (~/e10-cx/advisor-models, venvs ~/venvs/e10cx-eval and ~/venvs/e10cx-agent),
# then the trainer container running scripts/e10_train_swe_smith_grpo.sh with
# E10_GATE set. Everything it started is stopped on exit, whatever happens.
# Writes <run dir>/manifest.json and prints the peak memory. No sudo, nothing
# outside ~/e10-cx-work, ~/e10-cx-logs and the e10-hf volume (read-only).
set -euo pipefail

USAGE="usage: gate_run_codex.sh g1codex|g2codex <advisor_vllm_mem>, or fullcodex <advisor_vllm_mem> <295|150>"
GATE="${1:?$USAGE}"
ADVISOR_VLLM_MEM="${2:?$USAGE}"
E10_TOTAL_STEPS=""
case "$GATE" in
    g1codex|g2codex) ;;
    fullcodex)
        E10_TOTAL_STEPS="${3:?$USAGE}"
        case "$E10_TOTAL_STEPS" in 295|150) ;; *) echo "fullcodex steps must be 295 or 150" >&2; exit 2 ;; esac ;;
    *) echo "$USAGE" >&2; exit 2 ;;
esac
SPARK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

AM="${AM:-$HOME/e10-cx/advisor-models}"
AM_SHA_EXPECTED="${AM_SHA_EXPECTED:?set AM_SHA_EXPECTED to the advisor-models commit to run}"
CODEX_PKG="${CODEX_PKG:-$HOME/e10-cx/codex-pkg}"
WORK="$HOME/e10-cx-work"
LOGS="$HOME/e10-cx-logs/$GATE"
RUNS="$WORK/runs"
AGENT_LOGS="$LOGS/agent-sessions"
SWESMITH_WORK="$WORK/swesmith-eval-$GATE"
TRAINER_IMAGE=hecate/skyrl-upstream-e10:3e8700f
ARM_IMAGE=hecate/swesmith.arm64.jd_1776_tenacity.0d40e76f:e10
STUDENT_IMAGE=vllm/vllm-openai:v0.20.0

mkdir -p "$LOGS" "$RUNS" "$AGENT_LOGS" "$SWESMITH_WORK"
PIDS=()
cleanup() {
    set +e
    docker stop e10cx-trainer >/dev/null 2>&1
    docker stop e10cx-student >/dev/null 2>&1
    docker stop e10cx-cachetrim >/dev/null 2>&1
    docker ps -q --filter name=e10cx-sess- | xargs -r docker rm -f >/dev/null 2>&1
    for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null; done
    echo "cleanup done: $(docker ps --format '{{.Names}}' | tr '\n' ' ')"
}
trap cleanup EXIT

# --- Preflight ---------------------------------------------------------------
echo "== preflight $(date -Is)"
df -h / | tail -1
free -h | sed -n 2p
if docker ps --format '{{.Names}}' | grep -qE '^e10(cx)?-'; then
    echo "an e10-* or e10cx-* container is already running; stop it first" >&2; exit 1
fi
for img in "$TRAINER_IMAGE" "$ARM_IMAGE" "$STUDENT_IMAGE"; do
    docker image inspect "$img" >/dev/null || { echo "missing image $img" >&2; exit 1; }
done
AM_SHA="$(git -C "$AM" rev-parse HEAD)"
if [ "$AM_SHA" != "$(git -C "$AM" rev-parse "$AM_SHA_EXPECTED")" ] || [ -n "$(git -C "$AM" status --porcelain)" ]; then
    echo "advisor-models at $AM is not a clean checkout of $AM_SHA_EXPECTED" >&2; exit 1
fi
[ -x "$CODEX_PKG/bin/codex" ] || { echo "missing Codex at $CODEX_PKG/bin/codex" >&2; exit 1; }
for port in 8110 8091 8092; do
    if curl -s -m 2 "127.0.0.1:$port" >/dev/null; then echo "port $port is in use" >&2; exit 1; fi
done

# --- Weight-file cache trimming ----------------------------------------------------
# CUDA on the GB10 can use only free memory, not Linux's file cache, and the
# loaded weights otherwise sit in that cache (G1 attempt 6). Drop it for the
# e10-hf weight files now and every 10 s during the run (trim_weight_cache.py).
docker run -d --rm --name e10cx-cachetrim -v e10-hf:/hf:ro -v "$SPARK_DIR":/w:ro --entrypoint python \
    "$TRAINER_IMAGE" /w/trim_weight_cache.py /hf --every 10 >/dev/null

# --- Memory log ----------------------------------------------------------------
( while true; do echo "$(date +%s) $(free -b | sed -n 2p)"; sleep 10; done ) > "$LOGS/memory.log" &
PIDS+=($!)

# --- Student ---------------------------------------------------------------------
bash "$SPARK_DIR/serve_student_codex.sh" > "$LOGS/student.log" 2>&1 &
PIDS+=($!)

# --- Eval and agent servers ------------------------------------------------------
export SWESMITH_IMAGE_OVERRIDE="$ARM_IMAGE"
( cd "$SWESMITH_WORK" && PYTHONPATH="$AM" exec ~/venvs/e10cx-eval/bin/python -m advisor_models.swe_smith.eval_server \
      --host 127.0.0.1 --port 8092 ) > "$LOGS/eval-server.log" 2>&1 &
PIDS+=($!)
( cd "$AM" && exec ~/venvs/e10cx-agent/bin/python -m advisor_models.swe_smith.codex_agent_server \
      --host 127.0.0.1 --port 8091 --log-dir "$AGENT_LOGS" \
      --codex-pkg "$CODEX_PKG" --student-url http://127.0.0.1:8110/v1 ) > "$LOGS/agent-server.log" 2>&1 &
PIDS+=($!)

wait_for() {  # name url seconds
    for _ in $(seq 1 $(( $3 / 5 ))); do curl -s -m 5 "$2" >/dev/null && { echo "$1 up"; return 0; }; sleep 5; done
    echo "$1 did not come up at $2" >&2; return 1
}
wait_for student http://127.0.0.1:8110/v1/models 900
wait_for eval-server http://127.0.0.1:8092/health 120
wait_for agent-server http://127.0.0.1:8091/health 120
curl -s -m 5 http://127.0.0.1:8091/health | grep -q '"harness": *"codex"' || { echo "the server on 8091 is not the Codex agent server" >&2; exit 1; }

# --- Trainer ---------------------------------------------------------------------
RUN_ID="exp-10_arm-${GATE%codex}smokegrpocodex_split-tenacitytrain_seed-0"
RUN_DIR="$RUNS/exports/$RUN_ID"
mkdir -p "$RUN_DIR"
START="$(date -Is)"
set +e
mkdir -p "$LOGS/ray"
# Ray's worker logs (vLLM engine cores, FSDP workers) are kept on the host: the
# trainer log does not always carry a worker's own error.
docker run --rm --name e10cx-trainer --gpus all --ipc=host --network host --shm-size=16g \
    -v "$AM":/w/advisor-models -v "$RUNS":/w/runs -v "$AGENT_LOGS":"$AGENT_LOGS" \
    -v e10-hf:/root/.cache/huggingface -v "$LOGS/ray":/tmp/ray \
    -e HF_HUB_OFFLINE=1 -e RAY_DEDUP_LOGS=0 \
    -e E10_GATE="$GATE" -e ADVISOR_VLLM_MEM="$ADVISOR_VLLM_MEM" -e E10_TOTAL_STEPS="$E10_TOTAL_STEPS" \
    -e CKPT_ROOT=/w/runs/ckpts -e EXPORT_ROOT=/w/runs/exports \
    -e E10_AGENT_LOG_DIR="$AGENT_LOGS" \
    -e AGENT_SERVER_URL=http://127.0.0.1:8091 -e EVAL_SERVER_URL=http://127.0.0.1:8092 \
    -e AGENT_MODEL=hosted_vllm/student \
    "$TRAINER_IMAGE" bash -c "cd /w/advisor-models && bash scripts/e10_train_swe_smith_grpo.sh" \
    > "$LOGS/trainer.log" 2>&1
TRAINER_EXIT=$?
set -e
END="$(date -Is)"
# The trainer runs as root; hand its files back so they can be copied and removed without sudo.
docker run --rm -v "$RUNS":/w/runs -v "$LOGS/ray":/w/ray --entrypoint chown "$TRAINER_IMAGE" -R "$(id -u):$(id -g)" /w/runs /w/ray

# --- Manifest and peak memory ------------------------------------------------------
PEAK_USED=$(awk '{print $4}' "$LOGS/memory.log" | sort -n | tail -1)
MIN_AVAIL=$(awk '{print $8}' "$LOGS/memory.log" | sort -n | head -1)
MIN_FREE=$(awk '{print $5}' "$LOGS/memory.log" | sort -n | head -1)
cat > "$RUN_DIR/manifest.json" <<EOF
{
  "run_id": "$RUN_ID",
  "gate": "$GATE",
  "amendment": null,
  "harness": "codex",
  "codex": "$("$CODEX_PKG/bin/codex" --version 2>/dev/null | tail -1)",
  "advisor_models_sha": "$AM_SHA",
  "trainer_image": "$(docker image inspect -f '{{.Id}}' $TRAINER_IMAGE)",
  "student_image": "$(docker image inspect -f '{{.Id}}' $STUDENT_IMAGE)",
  "arm_image": "$(docker image inspect -f '{{.Id}}' $ARM_IMAGE)",
  "student": "Qwen/Qwen3-Coder-30B-A3B-Instruct-FP8, serve_student_codex.sh (--gpu-memory-utilization 0.40, --max-model-len 65536, --seed 0, qwen3_coder tool calling), vLLM default sampling",
  "advisor_vllm_mem": $ADVISOR_VLLM_MEM,
  "start": "$START",
  "end": "$END",
  "trainer_exit": $TRAINER_EXIT,
  "peak_used_bytes": $PEAK_USED,
  "min_available_bytes": $MIN_AVAIL,
  "min_free_bytes": $MIN_FREE
}
EOF
cp "$LOGS/memory.log" "$LOGS/trainer.log" "$RUN_DIR/" 2>/dev/null || true
echo "== $GATE done: trainer exit $TRAINER_EXIT, peak used $((PEAK_USED / 1024**3)) GiB, min available $((MIN_AVAIL / 1024**3)) GiB, min free $((MIN_FREE / 1024**3)) GiB"
echo "== run dir $RUN_DIR"
exit "$TRAINER_EXIT"
