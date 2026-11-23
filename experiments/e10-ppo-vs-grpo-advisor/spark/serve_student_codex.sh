#!/usr/bin/env bash
# E10 Codex harness copy: the same FP8 student as serve_student.sh, for Codex.
# Differences, all so the mini-swe-agent setup is never touched: container
# e10cx-student, port 8110 (not e10-student / 8100), and tool calling on
# (--enable-auto-tool-choice --tool-call-parser qwen3_coder), which Codex's
# Responses requests need. Model, weights, context, memory share and seed are
# serve_student.sh's. Only one student fits on the Spark: never run both.
exec docker run --rm --name e10cx-student --gpus all --ipc=host -p 127.0.0.1:8110:8000 \
  -v e10-hf:/root/.cache/huggingface \
  vllm/vllm-openai:v0.20.0 \
  Qwen/Qwen3-Coder-30B-A3B-Instruct-FP8 \
  --served-model-name student --max-model-len 65536 \
  --gpu-memory-utilization 0.40 --seed 0 \
  --enable-auto-tool-choice --tool-call-parser qwen3_coder
