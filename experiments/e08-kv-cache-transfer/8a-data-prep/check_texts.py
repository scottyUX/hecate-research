"""Checks for part 1 (Table 4 of the plan).

    python check_texts.py                      # check data/
    python check_texts.py --rerun data_rerun   # also compare against a rerun

Exits non-zero if any hard check fails.
"""
import argparse, csv, json, os, sys, torch
from collections import Counter
from pathlib import Path

SEQ_LEN, N_TOTAL, N_CALIB, N_FILES = 1024, 520, 500, 14
ROOT = Path(__file__).resolve().parents[1]  # experiments/e08-kv-cache-transfer

ap = argparse.ArgumentParser()
ap.add_argument("--data", default=str(ROOT / "data"))
ap.add_argument("--rerun", help="dir written by a second run of select_texts.py --out DIR")
a = ap.parse_args()

failures = []
def check(name, ok, detail=""):
    print(f"[{'ok' if ok else 'FAIL'}] {name}" + (f": {detail}" if detail else ""))
    if not ok:
        failures.append(name)

rows = list(csv.DictReader(open(f"{a.data}/manifest.csv", encoding="utf-8")))
ids = torch.load(f"{a.data}/input_ids.pt")
texts = [json.loads(l) for l in open(f"{a.data}/texts.jsonl", encoding="utf-8")]

# Manifest
check("lines", len(rows) == N_TOTAL, f"{len(rows)} (want {N_TOTAL})")
check("distinct ids", len({r["id"] for r in rows}) == N_TOTAL, str(len({r["id"] for r in rows})))
check("index is 0..519 in order", [int(r["index"]) for r in rows] == list(range(N_TOTAL)))
splits = Counter(r["split"] for r in rows)
check("splits", splits == {"calibrate": N_CALIB, "held_out": N_TOTAL - N_CALIB}, dict(splits).__repr__())
check("calibrate is exactly 0-499",
      all((r["split"] == "calibrate") == (int(r["index"]) < N_CALIB) for r in rows))

# Lengths
check("input_ids shape", tuple(ids.shape) == (N_TOTAL, SEQ_LEN), str(tuple(ids.shape)))
check("original Qwen3 length >= 1024 for every text",
      all(int(r["qwen3_tokens"]) >= SEQ_LEN for r in rows),
      f"min {min(int(r['qwen3_tokens']) for r in rows)}")
check("no duplicate token rows", len({tuple(x.tolist()) for x in ids}) == N_TOTAL)
check("texts.jsonl lines up with manifest",
      len(texts) == N_TOTAL and all(t["index"] == i and t["id"] == rows[i]["id"] for i, t in enumerate(texts)))

# Spread
per_file = Counter(r["file"] for r in rows)
check("files represented", len(per_file) == N_FILES, f"{len(per_file)} (want {N_FILES})")
print("    per file:", ", ".join(f"{f[:3]}={n}" for f, n in sorted(per_file.items())))
dumps = Counter(r["dump"] for r in rows)
top2 = sum(n for _, n in dumps.most_common(2))
check("spread across crawls", top2 < N_TOTAL / 2, f"{len(dumps)} distinct; top 2 hold {top2}/{N_TOTAL}")
print("    top crawls:", dumps.most_common(3))

# Counts written by select_texts.py (Table 5)
sp = f"{a.data}/select_stats.json"
if os.path.exists(sp):
    s = json.load(open(sp, encoding="utf-8"))
    print("\nTable 5:")
    print(f"    candidate rows read        {s['rows_read']:,}")
    print(f"    rows passing pre-screen    {s['rows_passing_prescreen']:,}"
          f" ({s['rows_passing_prescreen'] / s['rows_read']:.1%}; want about 1 in 4)")
    print(f"    pages skipped at Qwen3     {s['pages_skipped_qwen3']:,} of {s['pages_tokenized']:,} tokenized")
    print(f"    files represented          {len(per_file)}")
    print(f"    distinct crawls            {len(dumps)}")
    print(f"    wall time                  {s['wall_time_s']} s")
    check("Qwen3 check skips almost nothing",
          s["pages_skipped_qwen3"] <= 0.05 * s["pages_tokenized"],
          f"{s['pages_skipped_qwen3']}/{s['pages_tokenized']}")
else:
    print(f"\n(no {sp}; rerun select_texts.py to get the Table 5 counts)")

# Rerun
if a.rerun:
    same_manifest = open(f"{a.rerun}/manifest.csv", "rb").read() == open(f"{a.data}/manifest.csv", "rb").read()
    same_ids = torch.equal(torch.load(f"{a.rerun}/input_ids.pt"), ids)
    same_texts = open(f"{a.rerun}/texts.jsonl", "rb").read() == open(f"{a.data}/texts.jsonl", "rb").read()
    check("rerun identical: manifest.csv", same_manifest)
    check("rerun identical: input_ids.pt", same_ids)
    check("rerun identical: texts.jsonl", same_texts)

print("\nALL CHECKS PASS" if not failures else f"\n{len(failures)} FAILED: {failures}")
sys.exit(1 if failures else 0)
