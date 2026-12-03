# Experiment 8a: Data Preparation (stages 1–3)

Status: **done, 2 December 2026.** All three parts pass; 8b can start.

| Part | Stage | Scripts | Plan / results | Outcome |
|---|---|---|---|---|
| 1 | Select texts | `select_texts.py`, `check_texts.py` | this README | 520 texts × 1,024 tokens; identical on rerun |
| 2 | Capture K and V | `capture.py`, `check_cache.py` | `part2_capture_plan.md` | 520 cache files; RoPE round trip and V exact; rerun byte-identical |
| 3 | Identity tests (gate) | `identity_test.py` (+ `../common/mapped_cache.py`) | `part3_identity_plan.md` | Cache change 0; greedy 50/50 both ways; HellaSwag 57.0% all three |

Run the commands below from **this folder** (`8a-data-prep/`). The scripts find
`data/`, `cache/` and `common/` in the experiment folder themselves, so they
also work from anywhere else.

Outputs are written one level up, in the experiment folder, because 8b and 8c
read them too: `../data/`, `../cache/`, `../identity/`.

---

## Part 1: Select texts

Picks 520 FineWeb-Edu (sample-10BT) pages of exactly 1,024 Qwen3 tokens.
Texts 0–499 are for calibration; 500–519 are held out. Needs no GPU.

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install --index-url https://download.pytorch.org/whl/cpu torch
pip install pyarrow huggingface_hub "transformers>=4.51"

python select_texts.py                          # writes ../data/ (incl. select_stats.json)
python check_texts.py                           # counts, lengths, spread; prints Table 5
python select_texts.py --out data_rerun         # rerun check
python check_texts.py --rerun data_rerun && rm -r data_rerun
```

What it does:
1. Picks 5 random chunks (row groups) from each of the 14 parquet files (seed 0).
2. Keeps rows with `token_count` ≥ 1,100 (GPT-2 count).
3. Shuffles them (same seed).
4. Tokenizes with Qwen3. Keeps pages with ≥ 1,024 tokens, cut to exactly 1,024. Stops at 520.

Outputs (`../data/`):

| File | Holds |
|---|---|
| `manifest.csv` | One line per text: index, split, id, url, file, chunk, dump, gpt2_tokens, qwen3_tokens |
| `input_ids.pt` | Token IDs, 520 × 1,024. **Part 2 reads this.** |
| `texts.jsonl` | The same tokens as text, for reading only |
| `select_stats.json` | Rows read, rows passing the pre-screen, Qwen3 skips, wall time |

The dataset is pinned to revision `87f09149ef4734204d70ed1d046ddc9ca3f2b8f9`
(`REVISION` in `select_texts.py`), recorded on the day of the first run.

**Results (checked 2026-12-01).** Rerun on WSL (CPU), seed 0. `check_texts.py --rerun`: all checks pass.

| Measurement | Value |
|---|---|
| Candidate rows read | 70,000 (70 chunks × 1,000 rows) |
| Rows passing the pre-screen | 17,429 (24.9%) |
| Pages skipped at the Qwen3 check | 1 of 521 tokenized |
| Files represented | 14 of 14 (30–46 texts each) |
| Distinct crawls (dump values) | 58; largest holds 22 texts |
| Identical on rerun | Yes (manifest.csv, input_ids.pt and texts.jsonl byte-identical) |
| Wall time | 103 s |

Shortest original page: 1,052 Qwen3 tokens.

---

## Spark setup (parts 2 and 3)

Parts 2 and 3 run on the lab DGX Spark's GPU, inside the NGC PyTorch container, in tmux:

```bash
cd ~/hecate-research/experiments/e08-kv-cache-transfer
docker run --gpus all -it --rm --ipc=host -e TORCH_ALLOW_TF32_CUBLAS_OVERRIDE=0 \
  -v ~/hecate-research:/work \
  -v ~/.cache/huggingface:/root/.cache/huggingface \
  -w /work/experiments/e08-kv-cache-transfer/8a-data-prep \
  nvcr.io/nvidia/pytorch:26.04-py3 bash

pip install "transformers==5.20.2" accelerate huggingface_hub pyarrow   # don't reinstall torch
```

Check `free -h` and `nvidia-smi` first: the Spark is shared. Files written in
the container are owned by root; delete them from inside a container.

---

## Part 2: Capture K and V

Plan and results: `part2_capture_plan.md`. Qwen3-8B, bf16; ~19 GB of memory, ~20 GB of output.

```bash
python capture.py --only 0-4                        # smoke test: 5 texts, all checks
python check_cache.py --partial
python capture.py                                   # all 520 texts; resumes if interrupted
python check_cache.py                               # prints Table 4
python capture.py --only 0-4 --out cache_rerun      # rerun check
python check_cache.py --rerun cache_rerun && rm -r cache_rerun
```

Outputs (`../cache/`): `seq_0000.pt` … `seq_0519.pt`. Each is a dict:
- `k`, `v`: shape (36, 8, 256, 128), bf16. K has RoPE removed.
- `positions`: 0, 4, …, 1020.
- `index`, `id`.

Alongside them: `index.csv` (loss and sha256 per file), `progress.jsonl` and
`capture_stats.json`. The `.pt` files are git-ignored; the rest go in git.
`capture.py` stops on any text where re-applying RoPE to K, or V, doesn't
exactly match the model's own cache, and saves nothing for that text.

---

## Part 3: Identity tests (the gate before 8b)

Plan and results: `part3_identity_plan.md`. Qwen3-8B in **fp32**; ~40 GB of
memory, ~23 min. Checks that a cache can be loaded back into the model, and sent
through the mapping path (`../common/mapped_cache.py`) with an identity mapper,
without changing what the model does.

```bash
python identity_test.py --smoke                     # 3 prompts, 10 HellaSwag items
mkdir -p ../identity && time python identity_test.py 2>&1 | tee ../identity/identity_test.log
```

It passes if:
- the identity mapper changes the cache by exactly 0;
- greedy output from the model's own cache and from the mapped cache matches a normal run on all 50 prompts;
- HellaSwag (200 items) agrees within 0.1 pp.

The script stops at once if `TORCH_ALLOW_TF32_CUBLAS_OVERRIDE=1`, which the NGC
container may set; the `docker run` line above sets it to 0.
