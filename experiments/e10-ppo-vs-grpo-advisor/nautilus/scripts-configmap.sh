#!/usr/bin/env bash
# (Re)create ConfigMap e10cx-scripts: the scripts and Spark reference results the
# Nautilus pods read at /scripts. Run from this directory after `source env.sh`.
set -euo pipefail
S=../spark
kubectl -n "$NS" create configmap e10cx-scripts --dry-run=client -o yaml \
  --from-file=run_gate.sh --from-file=g0b_check_k8s.py --from-file=compare_checks.py --from-file=c1_vllm_check.py \
  --from-file=$S/make_instances.py --from-file=$S/g0b_x86_64.jsonl --from-file=$S/w_swesmith_arm_check.jsonl \
  | kubectl apply -f -
