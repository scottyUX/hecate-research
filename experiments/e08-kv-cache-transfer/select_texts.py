import csv, json, random, os
import torch, pyarrow.parquet as pq
from huggingface_hub import HfFileSystem
from transformers import AutoTokenizer

SEED, CHUNKS, MIN_GPT2, SEQ_LEN, N_TOTAL, N_CALIB = 0, 5, 1100, 1024, 520, 500
COLS = ["id", "url", "dump", "text", "token_count"]

fs = HfFileSystem()
files = sorted(fs.glob("datasets/HuggingFaceFW/fineweb-edu/sample/10BT/*.parquet"))
tok = AutoTokenizer.from_pretrained("Qwen/Qwen3-8B")
rng = random.Random(SEED)

#pick 5 chunks per file, keep rows with token_count >= 1100
candidates = []
for path in files:
    pf = pq.ParquetFile(fs.open(path))
    for g in rng.sample(range(pf.num_row_groups), CHUNKS):
        print("reading", path.split("/")[-1], "chunk", g)
        #fetches & decompresses the 5 columns of row grroup g
        for r in pf.read_row_group(g, columns=COLS).to_pylist(): #returns pyarrow table which is converted to list with .to_pylist() with one dict per page
            if r["token_count"] >= MIN_GPT2:
                candidates.append(dict(r, file=path.split("/")[-1], chunk=g))

#shuffle
rng.shuffle(candidates)

#tokenize with Qwen3, keep pages with >= 1024 tokens, cut to 1024
chosen = []
for r in candidates:
    ids = tok(r["text"], add_special_tokens=False)["input_ids"]
    if len(ids) >= SEQ_LEN:
        chosen.append((r, len(ids), ids[:SEQ_LEN]))
    if len(chosen) == N_TOTAL:
        break

#save
os.makedirs("data", exist_ok=True)
with open("data/manifest.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["index", "split", "id", "url", "file", "chunk", "dump", "gpt2_tokens", "qwen3_tokens"])
    for i, (r, n, _) in enumerate(chosen):
        split = "calibrate" if i < N_CALIB else "held_out"
        w.writerow([i, split, r["id"], r["url"], r["file"], r["chunk"], r["dump"], r["token_count"], n])

torch.save(torch.tensor([ids for _, _, ids in chosen]), "data/input_ids.pt")

with open("data/texts.jsonl", "w", encoding="utf-8") as f:
    for i, (r, _, ids) in enumerate(chosen):
        f.write(json.dumps({"index": i, "id": r["id"], "text": tok.decode(ids)}) + "\n")

print(f"{len(candidates)} candidates, {len(chosen)} texts saved to data/")