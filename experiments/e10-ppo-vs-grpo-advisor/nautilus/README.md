# E10 on Nautilus (amendment A6 draft)

Port of the Spark setup (`../spark/`) to the NRP Nautilus cluster, namespace
`ucsc-nath-lab`. **Nothing here has run on the cluster.** Only local tests and
`kubectl apply --dry-run=server` checks have run. Each gate below needs
explicit permission before anything is applied.

## Layout

| Spark | Nautilus |
|---|---|
| `serve_student_codex.sh` (docker, :8110, 0.40 of GB10) | `student` sidecar in the run pod, own GPU, 0.90 |
| eval / agent servers in venvs (:8092 / :8091) | `eval-server` / `agent-server` sidecars (`images/servers.Dockerfile`) |
| `docker run hecate/skyrl-upstream-e10` | `trainer` container (same Dockerfile, amd64) running `run_gate.sh` |
| `docker run` per Codex session / grading | CPU pod per session / grading (advisor-models `container_backend.py`, `swesmith_k8s.py`) |
| Docker volume `e10-hf` | PVC `e10-hf` (`k8s/download-weights-job.yaml`) |
| `~/e10-cx-work`, `~/e10-cx-logs` | PVC `e10cx-work` at `/w/work` |
| `trim_weight_cache.py`, `spark_resident` | not used (discrete GPU) |

The sidecars share the pod's localhost, so the ports and URLs are the Spark's.
Codex in a session pod reaches its proxy at the run pod's IP (`E10_PROXY_HOST`).
Session and grading pods carry an ownerReference to the run pod, so they are
removed with it.

## Files

- `env.sh`: every setting; `render.sh` fills a template from it and refuses unset or TODO values.
- `k8s/rbac.yaml`: ServiceAccount `e10cx-runner` + Role/RoleBinding (pods, pods/exec).
- `k8s/pvc.yaml`, `k8s/download-weights-job.yaml`: storage and weights (N0).
- `k8s/check-job.yaml`: G0b' and W' (CPU only), compared with the Spark's results by `compare_checks.py`.
- `k8s/gate-job.yaml`: G1, G2, G (`run_gate.sh` = `spark/gate_run_codex.sh`'s trainer half).
- `k8s/eval-job.yaml` (U, G eval; advisor vLLM sidecar on :8101), `k8s/eval-alone-job.yaml` (A).
- `scripts-configmap.sh`: ConfigMap `e10cx-scripts` (run_gate.sh, check scripts, Spark reference jsonl).
- `images/`: Dockerfiles and `.gitlab-ci.yml` for the five images.
- `monitor.sh`: read-only status loop (open in cmux).

## Status 2026-12-03

Done on the cluster: ServiceAccount `e10cx-runner`; PVCs `e10-hf` and `e10cx-work` on
`rook-cephfs`, ReadWriteMany (`ceph-rbd` never provisioned); weights Job; ConfigMap
`e10cx-scripts`. L40/L40S nodes run driver 615 (>= 580). GPU type: L40/L40S only
(Krishna, 3 Dec: no A100 quota request).

Still open:
1. **RBAC.** A namespace admin applies `k8s/e10cx-rbac.rendered.yaml`
   (message in `admin-request.md`).
2. **Registry.** The NRP GitLab project builds the images (`images/.gitlab-ci.yml`).
   Then set `REGISTRY`, pin digests and create the pull Secret `e10cx-registry`.
3. Gates, all through `run_arm.sh`: `checks`, `c` (C1 runs at the start of every eval job;
   C2 = advisor-models arm `gusmokeuntrainedcodex`), `g1`, `g2`. Then write
   `E10_ADVISOR_VLLM_MEM` and `E10_STEPS` in `env.sh`.

Then: `./run_arm.sh a`, `./run_arm.sh u`, `./run_arm.sh g`, and `./run_arm.sh geval` once G ends.
The G eval serves the base advisor as `advisor-base` and the LoRA export as `advisor`.

## Blockers found 2026-11-30 (history) (need a namespace admin or NRP support)

1. **GPU quota.** `ucsc-nath-lab` has ResourceQuotas of 0 for `nvidia.com/a100`,
   `h100`, `h200` and `gh200`. A100/H100/H200/GH200 nodes cannot be used until
   NRP grants quota. Without it, the run pod uses generic `nvidia.com/gpu` on
   48 GB L40/L40S nodes (`env.sh` default). The student fits on one L40 (FP8 weights
   ~31 GB). The trainer on 48 GB is untested: Qwen2.5-7B policy, advisor vLLM and a
   27k-token forward on one 48 GB GPU, with upstream offload and sleep. G1 decides,
   and the fallback is A100 quota.
2. **RBAC.** Members cannot create Roles or RoleBindings
   (`kubectl auth can-i create roles` = no). The agent and eval servers
   need `k8s/rbac.yaml` applied by a namespace admin.
3. **Registry.** `images/` needs an NRP GitLab project for
   `REGISTRY` and a pull Secret `e10cx-registry`.
4. **C1 / C2.** A5 names them, but neither branch has a script for them yet.
   They will run in the gate pod shape before G1.

## Order (each step needs a go-ahead)

1. N0: admin applies `k8s/rbac.yaml`, then build the images and fill `env.sh` with digests.
   Then `k8s/pvc.yaml`, `k8s/download-weights-job.yaml` and `./scripts-configmap.sh`,
   plus a one-minute `nvidia-smi` pod on the target GPU type (driver >= 580).
2. G0b' + W': `k8s/check-job.yaml`. Both comparisons must report 0 differences.
3. C1, C2.
4. G1, G2: `k8s/gate-job.yaml`, one attempt each. Write ADVISOR_VLLM_MEM and the step count into A6.
   G1 must also show both GPUs above 40% busy on average
   (`logs/g1codex/gpu-util-{student,trainer}.csv`, sampled every 30 s).
   After G1 and G2, copy their run dirs to the bucket (G3) with `./copy_off.sh` from Scott's Mac.
5. G (`GATE=fullcodex`, one attempt; rerun by hand after a failure and it resumes from the last checkpoint), A, U, G eval.

Admission check, 2026-12-17 (`kubectl apply --dry-run=server`, placeholder image names, nothing
created): check, download-weights, gate (g1codex and fullcodex), eval and eval-alone Jobs, their pod
specs, and a session and a grading sandbox pod are all accepted. NRP caps pods without a controller
at 16 cores / 32 GB: the sandbox pods (2 CPU, 8 GiB by default) are under it; the Job pods have a
controller. The live PVCs carry `purpose=e10`, `delete-after=2027-01-31` (labelled 2026-12-17).

Example render and apply (only once authorized):

```bash
source env.sh
GATE=g1codex ADVISOR_VLLM_MEM=0.30 E10_TOTAL_STEPS=- JOB_DEADLINE=21600 ./render.sh k8s/gate-job.yaml | kubectl apply -f -
kubectl -n $NS logs -f job/e10cx-g1codex -c trainer
```
