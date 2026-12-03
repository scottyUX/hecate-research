# Experiment 8a, Part 1: Data Preparation

Picks 520 FineWeb-Edu (sample-10BT) pages of exactly 1,024 Qwen3 tokens.
Texts 0–499 are for calibration; 500–519 are held out.

## Setup
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install --index-url https://download.pytorch.org/whl/cpu torch
pip install pyarrow huggingface_hub "transformers>=4.51"
```

## Run
```bash
python select_texts.py    # pick the texts, write data/ (incl. select_stats.json)
python check_texts.py     # check counts, lengths and spread; prints Table 5
```

## Rerun check
```bash
python select_texts.py --out data_rerun
python check_texts.py --rerun data_rerun   # want: ALL CHECKS PASS
rm -r data_rerun
```

## What it does
1. Picks 5 random chunks (row groups) from each of the 14 parquet files (seed 0).
2. Keeps rows with `token_count` ≥ 1,100 (GPT-2 count).
3. Shuffles them (same seed).
4. Tokenizes with Qwen3; keeps pages with ≥ 1,024 tokens, cut to exactly 1,024. Stops at 520.

## Outputs (`data/`)
| File | Holds |
|---|---|
| `manifest.csv` | One line per text: index, split, id, url, file, chunk, dump, gpt2_tokens, qwen3_tokens |
| `input_ids.pt` | Token IDs, 520 × 1,024. **Part 2 reads this.** |
| `texts.jsonl` | The same tokens as text, for reading only |
| `select_stats.json` | Rows read, rows passing the pre-screen, Qwen3 skips, wall time (Table 5) |

## Notes
- Needs no GPU or model weights; only the tokenizer and the chosen chunks are downloaded.
- The dataset is pinned to the revision below (`REVISION` in `select_texts.py`), recorded on the day of the first run:
  `python -c "from huggingface_hub import HfApi; print(HfApi().dataset_info('HuggingFaceFW/fineweb-edu').sha)"` --> 87f09149ef4734204d70ed1d046ddc9ca3f2b8f9

## Results (part 1, checked 2026-12-01)
Rerun on WSL (CPU), dataset revision `87f0914`, seed 0. `check_texts.py --rerun`: all checks pass.

| Measurement | Value |
|---|---|
| Candidate rows read | 70,000 (70 chunks × 1,000 rows) |
| Rows passing the pre-screen | 17,429 (24.9%) |
| Pages skipped at the Qwen3 check | 1 of 521 tokenized |
| Files represented | 14 of 14 (30–46 texts each) |
| Distinct crawls (dump values) | 58; largest holds 22 texts |
| Manifest identical on rerun | Yes (manifest.csv, input_ids.pt and texts.jsonl byte-identical) |
| Wall time | 103 s |

Shortest original page: 1,052 Qwen3 tokens. All Table 4 checks pass, so the 520 texts are fixed and part 2 (`capture.py`) can start.

# Part 2: Capturing K and V

Plan: `part2_capture_plan.md`. Runs on the Spark's GPU (Qwen3-8B, 16.4 GB of bf16 weights; ~20 GB of output).

```bash
pip install "transformers==5.20.2" accelerate huggingface_hub   # inside the NGC PyTorch container; don't reinstall torch
python capture.py --only 0-4                       # smoke test: 5 texts, all checks
python check_cache.py --partial
python capture.py                                  # all 520 texts, in tmux; resumes if interrupted
python check_cache.py                              # prints Table 4
python capture.py --only 0-4 --out cache_rerun     # rerun check
python check_cache.py --rerun cache_rerun && rm -r cache_rerun
```

Outputs (`cache/`): `seq_0000.pt` … `seq_0519.pt` (dict with `k`, `v` of shape
(36, 8, 256, 128) bf16, K with RoPE removed; `positions` = 0, 4, …, 1020; `index`; `id`),
`index.csv` (loss and sha256 per file), `progress.jsonl`, `capture_stats.json`.
The `.pt` files are git-ignored; the rest go in git.

`capture.py` stops on any text where re-applying RoPE to K, or V, doesn't exactly
match the model's own cache, and saves nothing for that text.

# Part 3: Identity tests (the gate before 8b)
 
Plan: `part3_identity_plan.md`. Runs on the Spark's GPU in **fp32** (~40 GB of memory; ~20–30 min).
Checks that a cache can be loaded back into the model, and sent through the
mapping path (`mapped_cache.py`) with an identity mapper, without changing what
the model does.
 
```bash
free -h; echo "TF32 override: ${TORCH_ALLOW_TF32_CUBLAS_OVERRIDE:-unset}"   # want ~45 GB free; unset
mkdir -p identity && time python identity_test.py 2>&1 | tee identity/identity_test.log   # in tmux
```
Smoke test first: set `N_PROMPTS, N_HS = 3, 10` at the top of `identity_test.py`.
 
Passes if the identity mapper changes the cache by exactly 0, greedy output
from the model's own cache and from the mapped cache matches a normal run on
all 50 prompts, and HellaSwag (200 items) agrees within 0.1 pp.
`mapped_cache.py` is reused in 8b.