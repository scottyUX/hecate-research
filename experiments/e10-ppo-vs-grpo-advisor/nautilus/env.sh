# E10 on Nautilus: every setting the manifests use. `source env.sh` then
# `./render.sh k8s/<file>.yaml | kubectl apply -f -`. Values marked TODO must be
# filled before N0. Nothing here is a spec quantity; A6 records the choices.
export NS=ucsc-nath-lab
# Registry for the four E10 images (NRP GitLab project, see images/README.md).
export REGISTRY=gitlab-registry.nrp-nautilus.io/TODO-group/e10cx
export PULL_SECRET=e10cx-registry          # docker-registry Secret for $REGISTRY
# Pinned images. Replace :tags with @sha256 digests once built/mirrored (N0).
export STUDENT_IMAGE=$REGISTRY/vllm-openai:v0.20.0             # mirror of vllm/vllm-openai:v0.20.0
export TRAINER_IMAGE=$REGISTRY/skyrl-upstream-e10:3e8700f-amd64 # spark/skyrl-upstream.Dockerfile, x86
export SERVERS_IMAGE=$REGISTRY/e10cx-servers:1                 # images/servers.Dockerfile
export CODEX_IMAGE=$REGISTRY/e10cx-codex:0.164.0               # images/codex.Dockerfile
export TENACITY_IMAGE=$REGISTRY/swesmith.x86_64.jd_1776_tenacity.0d40e76f:e10  # mirror of E7's image
# Code: advisor-models commit the run uses (clean checkout, as AM_SHA_EXPECTED on the Spark).
export AM_REPO=https://github.com/KKasturi-Coder/advisor-models.git
export AM_SHA=2b1a1915db3aad8604b1442293b237e324a920b2
# GPUs. Default: generic nvidia.com/gpu on 48 GB L40/L40S nodes (what the
# namespace can schedule today). With A100 quota: GPU_RESOURCE=nvidia.com/a100,
# GPU_PRODUCTS=NVIDIA-A100-SXM4-80GB,NVIDIA-A100-80GB-PCIe.
export GPU_RESOURCE=nvidia.com/gpu
export GPU_PRODUCTS=NVIDIA-L40,NVIDIA-L40S
export STUDENT_GPU_MEM=0.90        # student has its own GPU (Spark: 0.40 of the shared GB10)
# Storage
export STORAGE_CLASS=rook-cephfs     # ReadWriteMany: A, U and G can run at once (ceph-rbd did not provision, 3 Dec)
export HF_PVC=e10-hf               # 100Gi, both models
export WORK_PVC=e10cx-work         # 500Gi, runs/ckpts/exports/logs
# Labels on every object (lab rule). Proposed date; move it if E10 runs longer.
export DELETE_AFTER=2027-01-31
# Fixed by the gates (run_arm.sh reads them): G1 -> advisor vLLM memory share, G2 -> step count (295 or 150).
export E10_ADVISOR_VLLM_MEM=TODO-set-by-G1
export E10_STEPS=TODO-set-by-G2
