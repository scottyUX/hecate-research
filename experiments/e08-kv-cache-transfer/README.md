# Experiment 12a, Part 1: Data Preparation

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
python select_texts.py    # pick the texts, write data/
python check_texts.py     # check counts, lengths and spread
```

## Rerun check
```bash
cp data/manifest.csv old.csv
python select_texts.py
python check_texts.py old.csv    # want: rerun identical: True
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

## Notes
- Needs no GPU or model weights; only the tokenizer and the chosen chunks are downloaded.
- The dataset version isn't pinned. Record it in the journal on the day you run:
  `python -c "from huggingface_hub import HfApi; print(HfApi().dataset_info('HuggingFaceFW/fineweb-edu').sha)"` --> 87f09149ef4734204d70ed1d046ddc9ca3f2b8f9