import csv, sys, torch
from collections import Counter

rows = list(csv.DictReader(open("data/manifest.csv", encoding="utf-8")))
ids = torch.load("data/input_ids.pt")

print("lines:", len(rows), "(want 520)")
print("distinct ids:", len({r["id"] for r in rows}), "(want 520)")
print("splits:", Counter(r["split"] for r in rows), "(want 500 / 20)")
print("input_ids shape:", tuple(ids.shape), "(want (520, 1024))")
print("files:", len({r["file"] for r in rows}), "(want 14)")
print("distinct crawls:", len({r["dump"] for r in rows}), "(want many)")
print("top crawls:", Counter(r["dump"] for r in rows).most_common(3))

# rerun check: python check_texts.py old_manifest.csv
if len(sys.argv) > 1:
    same = open(sys.argv[1], encoding="utf-8").read() == open("data/manifest.csv", encoding="utf-8").read()
    print("rerun identical:", same)