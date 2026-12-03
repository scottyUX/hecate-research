import argparse, csv, json, random, os, time
from pathlib import Path
import torch, pyarrow.parquet as pq
from huggingface_hub import HfFileSystem
from transformers import AutoTokenizer

SEED, CHUNKS, MIN_GPT2, SEQ_LEN, N_TOTAL, N_CALIB = 0, 5, 1100, 1024, 520, 500
COLS = ["id", "url", "dump", "text", "token_count"]
# Dataset revision recorded on the day of the first run (see README). Pinned so
# a rerun reads exactly the same parquet files even if the dataset is updated.
DATASET, REVISION = "HuggingFaceFW/fineweb-edu", "87f09149ef4734204d70ed1d046ddc9ca3f2b8f9"
TOKENIZER = "Qwen/Qwen3-8B"
ROOT = Path(__file__).resolve().parents[1]  # experiments/e08-kv-cache-transfer

ap = argparse.ArgumentParser()
ap.add_argument("--out", default=str(ROOT / "data"), help="output dir (use another dir for the rerun check)")
out = ap.parse_args().out

t0 = time.time()
fs = HfFileSystem()
files = sorted(fs.glob(f"datasets/{DATASET}@{REVISION}/sample/10BT/*.parquet"))
tok = AutoTokenizer.from_pretrained(TOKENIZER)
rng = random.Random(SEED)

#pick 5 chunks per file, keep rows with token_count >= 1100
candidates, n_read = [], 0
for path in files:
    pf = pq.ParquetFile(fs.open(path))
    for g in rng.sample(range(pf.num_row_groups), CHUNKS):
        print("reading", path.split("/")[-1], "chunk", g, flush=True)
        #fetches & decompresses the 5 columns of row grroup g
        for r in pf.read_row_group(g, columns=COLS).to_pylist(): #returns pyarrow table which is converted to list with .to_pylist() with one dict per page
            n_read += 1
            if r["token_count"] >= MIN_GPT2:
                candidates.append(dict(r, file=path.split("/")[-1], chunk=g))

#shuffle
rng.shuffle(candidates)

#tokenize with Qwen3, keep pages with >= 1024 tokens, cut to 1024
chosen, n_tokenized = [], 0
for r in candidates:
    n_tokenized += 1
    ids = tok(r["text"], add_special_tokens=False)["input_ids"]
    if len(ids) >= SEQ_LEN:
        chosen.append((r, len(ids), ids[:SEQ_LEN]))
    if len(chosen) == N_TOTAL:
        break
assert len(chosen) == N_TOTAL, f"only {len(chosen)} texts found; read more chunks"

#save
os.makedirs(out, exist_ok=True)
with open(f"{out}/manifest.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["index", "split", "id", "url", "file", "chunk", "dump", "gpt2_tokens", "qwen3_tokens"])
    for i, (r, n, _) in enumerate(chosen):
        split = "calibrate" if i < N_CALIB else "held_out"
        w.writerow([i, split, r["id"], r["url"], r["file"], r["chunk"], r["dump"], r["token_count"], n])

torch.save(torch.tensor([ids for _, _, ids in chosen]), f"{out}/input_ids.pt")

with open(f"{out}/texts.jsonl", "w", encoding="utf-8") as f:
    for i, (r, _, ids) in enumerate(chosen):
        f.write(json.dumps({"index": i, "id": r["id"], "text": tok.decode(ids)}) + "\n")

#counts for Table 5 of the plan; check_texts.py prints them
stats = {
    "dataset": DATASET, "revision": REVISION, "tokenizer": TOKENIZER, "seed": SEED,
    "files_listed": len(files),
    "chunks_read": len(files) * CHUNKS,
    "rows_read": n_read,
    "rows_passing_prescreen": len(candidates),
    "pages_tokenized": n_tokenized,
    "pages_skipped_qwen3": n_tokenized - len(chosen),
    "texts_kept": len(chosen),
    "wall_time_s": round(time.time() - t0, 1),
}
with open(f"{out}/select_stats.json", "w", encoding="utf-8") as f:
    json.dump(stats, f, indent=2)

print(json.dumps(stats, indent=2))
print(f"{len(candidates)} candidates, {len(chosen)} texts saved to {out}/")
