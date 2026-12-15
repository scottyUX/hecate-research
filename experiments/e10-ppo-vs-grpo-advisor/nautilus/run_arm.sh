#!/usr/bin/env bash
# E10 on Nautilus: launch one step with every render variable fixed here.
#
#   ./run_arm.sh checks     G0b' + W' (CPU)               k8s/check-job.yaml
#   ./run_arm.sh c          C1 (in every eval job) + C2   k8s/eval-job.yaml, arm gusmokeuntrainedcodex
#   ./run_arm.sh g1 | g2    training gates                k8s/gate-job.yaml
#   ./run_arm.sh a          arm A, passes 1-3             k8s/eval-alone-job.yaml
#   ./run_arm.sh u          arm U, passes 1-3             k8s/eval-job.yaml
#   ./run_arm.sh g          arm G training (fullcodex)    k8s/gate-job.yaml
#   ./run_arm.sh geval      G's eval on its last export   k8s/eval-job.yaml
#
# Add --dry-run to print the rendered manifest and check it with the server
# without creating anything. Follow logs with the command printed at the end.
set -euo pipefail
cd "$(dirname "$0")"
step="${1:?usage: run_arm.sh checks|c|g1|g2|a|u|g|geval [--dry-run]}"
dry="${2:-}"
source ./env.sh

# Time limits (seconds), estimated from the Spark's projection of about 42 min per
# training step (295 steps = 8.5 days); correct them from G1 and G2's real times.
#   C1/C2 3 h, G1 6 h, G2 12 h, each eval (3 passes) 24 h, G 7 days (150 steps) or 12 days (295).
export JOB_DEADLINE=86400
# Shared by the eval jobs (U, C2, G eval use the advisor sidecar).
export PASSES="1 2 3" ADVISOR_EVAL_MEM=0.90 ADVISOR_EXTRA=" " EVAL_EXTRA=" " ADVISOR_BASE_NAME=advisor
export ADVISOR_HEALTH=8101/v1/models
G_RUN=exp-10_arm-grpoloracodex_split-tenacitytrain_seed-0
# The highest global_step export of G, resolved inside the pod (both images have sh + sort -V).
G_EXPORT='$(ls -d /w/work/runs/exports/'"$G_RUN"'/global_step_*/policy | sort -V | tail -1)'

case "$step" in
  checks) tpl=k8s/check-job.yaml; job=e10cx-checks; c=checks ;;
  c)      tpl=k8s/eval-job.yaml; export RUN_TAG=c2-gusmokecodex ARM=gusmokeuntrainedcodex PASSES=1 JOB_DEADLINE=10800
          job=e10cx-$RUN_TAG; c=eval ;;
  g1|g2)  tpl=k8s/gate-job.yaml
          export GATE=${step}codex ADVISOR_VLLM_MEM="${G1_ADVISOR_VLLM_MEM:-0.30}" E10_TOTAL_STEPS=-
          export JOB_DEADLINE=21600; [ "$step" = g2 ] && export JOB_DEADLINE=43200
          [ "$step" = g2 ] && export ADVISOR_VLLM_MEM="$E10_ADVISOR_VLLM_MEM"
          job=e10cx-$GATE; c=trainer ;;
  a)      tpl=k8s/eval-alone-job.yaml; export RUN_TAG=eval-alonecodex ARM=alonecodex ADVISOR_HEALTH=8110/v1/models
          job=e10cx-$RUN_TAG; c=eval ;;
  u)      tpl=k8s/eval-job.yaml; export RUN_TAG=eval-untrainedcodex ARM=untrainedcodex
          job=e10cx-$RUN_TAG; c=eval ;;
  g)      tpl=k8s/gate-job.yaml
          export GATE=fullcodex ADVISOR_VLLM_MEM="$E10_ADVISOR_VLLM_MEM" E10_TOTAL_STEPS="$E10_STEPS"
          # Not retried: after a failure, run this step again by hand and it resumes.
          case "$E10_STEPS" in 150) export JOB_DEADLINE=604800 ;; 295) export JOB_DEADLINE=1036800 ;; *) export JOB_DEADLINE=TODO-needs-E10_STEPS ;; esac
          job=e10cx-$GATE; c=trainer ;;
  geval)  tpl=k8s/eval-job.yaml; export RUN_TAG=eval-grpoloracodex ARM=grpoloracodex ADVISOR_BASE_NAME=advisor-base
          export ADVISOR_EXTRA="--enable-lora --max-lora-rank 32 --lora-modules advisor=$G_EXPORT"
          export EVAL_EXTRA="--export $G_EXPORT"
          job=e10cx-$RUN_TAG; c=eval ;;
  *) echo "unknown step $step" >&2; exit 2 ;;
esac

if [ "$dry" = "--dry-run" ]; then
  ./render.sh "$tpl" | kubectl apply --dry-run=server -f -
  exit 0
fi
./render.sh "$tpl" | kubectl apply -f -
echo "started $job; logs: kubectl -n $NS logs -f job/$job -c $c"
