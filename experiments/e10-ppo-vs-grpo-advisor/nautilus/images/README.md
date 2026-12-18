# E10 images for Nautilus

| Image (env.sh) | Built from | Notes |
|---|---|---|
| `STUDENT_IMAGE` | mirror of `vllm/vllm-openai:v0.20.0` | student and advisor-eval vLLM, as on the Spark |
| `TRAINER_IMAGE` | `../../spark/skyrl-upstream.Dockerfile`, built for `linux/amd64` | context: SkyRL at `3e8700f` + `../../spark/flash_attn_2_cuda.py`; same lockfile, same `flash_attn=false` path as the Spark |
| `SERVERS_IMAGE` | `servers.Dockerfile` | context needs advisor-models `configs/e10_eval_requirements.txt` |
| `CODEX_IMAGE` | `codex.Dockerfile` | Codex 0.164.0 release package, sha256-checked |
| `TENACITY_IMAGE` | mirror of `jyangballin/swesmith.x86_64.jd_1776_tenacity.0d40e76f:latest` | E7's image; A3 graded it 105/105 equal to the ARM build (image id `sha256:7ec64b27…`) |

Build and mirror in an NRP GitLab project (`.gitlab-ci.yml` here; kaniko and
crane, no Docker daemon). Mirroring keeps Docker Hub rate limits away from the
~32 session pods a training step starts. The last CI job (`digests`) writes
`digests.txt`: five `export ...@sha256:...` lines to paste over the image lines in
`env.sh`; record the digests in `../README.md` too. kaniko has no git, so the
`skyrl-src` job clones SkyRL at `3e8700f` and hands it to the trainer build.

CUDA 13 images (`STUDENT_IMAGE`, `TRAINER_IMAGE`) need NVIDIA driver >= 580 on the
GPU node: N0 checks `nvidia-smi` on the target nodes before anything else.
